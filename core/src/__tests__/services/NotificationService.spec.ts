import  {
    mockReserveIdempotencySlot,
    mockIncrementVersion,
    mockGetSystemConfigDoc,
    registerToken,
    mockBulkWrite,
    mockSubscribeToTopic,
    User,
    mockSendEachForMulticast,
    sendNotification,
    NotificationIntent,
    NotificationDispatcher,
    mockAddJobWithTrace,
    Notification,
    mockGetIO,
    mockFindById,
    createInAppNotification,
    dispatchTemplatedNotification
} from './NotificationService.fixtures';

describe("NotificationService & Dispatcher", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockReserveIdempotencySlot.mockResolvedValue(true);
        mockIncrementVersion.mockResolvedValue(10);
        mockGetSystemConfigDoc.mockResolvedValue({
            notifications: { push: { enabled: true, provider: "firebase" } },
        });
    });

    // ── Push Gateway Tests ───────────────────────────────────────────────────

    describe("PushGatewayService", () => {
        it("registers a device token and subscribes to topics", async () => {
            await registerToken("user-1", "token-1", "android");
            expect(mockBulkWrite).toHaveBeenCalled();
            expect(mockSubscribeToTopic).toHaveBeenCalledWith("token-1", "all_users");
        });

        it("sends a multicast push", async () => {
            const select = jest.fn().mockResolvedValue({ fcmTokens: [{ token: "token-1" }] });
            (User.findById as jest.Mock).mockReturnValue({ select });
            mockSendEachForMulticast.mockResolvedValue({ failureCount: 0, responses: [{ success: true }] });

            await sendNotification("user-1", "Title", "Body");
            expect(mockSendEachForMulticast).toHaveBeenCalledWith(expect.objectContaining({
                tokens: ["token-1"]
            }));
        });
    });

    // ── Dispatcher Tests ─────────────────────────────────────────────────────

    describe("NotificationDispatcher", () => {
        it("enqueues a notification intent with idempotency check", async () => {
            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "Hello", body: "World" }
            });

            const result = await NotificationDispatcher.dispatch(intent);

            expect(result.success).toBe(true);
            expect(mockReserveIdempotencySlot).toHaveBeenCalled();
            expect(mockAddJobWithTrace).toHaveBeenCalled();
        });

        it("skips enqueuing if dedupKey is already reserved", async () => {
            mockReserveIdempotencySlot.mockResolvedValue(false);
            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "Hello", body: "World" }
            });

            const result = await NotificationDispatcher.dispatch(intent);

            expect(result.skipped).toBe(true);
            expect(mockAddJobWithTrace).not.toHaveBeenCalled();
        });

        it("executes dispatch: saves to DB and emits via WebSocket", async () => {
            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "Hello", body: "World" },
                channels: ['in-app']
            });

            const result = await NotificationDispatcher.executeDispatch(intent);

            expect(result.success).toBe(true);
            expect(Notification).toHaveBeenCalled();
            expect(mockIncrementVersion).toHaveBeenCalledWith("user-1");
            expect(mockGetIO).toHaveBeenCalled();
        });

        it("suppresses notification if user preference says so", async () => {
            const { resolveNotificationDeliveryPlan } = require("../../domains/notifications/application/NotificationPreferenceService");
            resolveNotificationDeliveryPlan.mockResolvedValueOnce({ suppress: true });

            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "Hello", body: "World" }
            });

            const result = await NotificationDispatcher.executeDispatch(intent);

            expect(result.skipped).toBe(true);
            expect(Notification).not.toHaveBeenCalled();
        });

        it("dispatches email when email channel is requested and recipient email is present", async () => {
            const { resolveNotificationDeliveryPlan } = require("../../domains/notifications/application/NotificationPreferenceService");
            resolveNotificationDeliveryPlan.mockResolvedValueOnce({
                suppress: false,
                channels: ['email']
            });

            mockFindById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        email: "recipient@example.com",
                        name: "Karan Johar"
                    })
                })
            });

            const { emailService } = require("../../domains/notifications/application/EmailService");
            const emailSpy = jest.spyOn(emailService, 'send').mockResolvedValueOnce({
                success: true,
                provider: 'smtp',
                messageId: 'msg-123'
            });

            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "Order Update", body: "Your order is ready." },
                channels: ['email']
            });

            const result = await NotificationDispatcher.executeDispatch(intent);

            expect(result.success).toBe(true);
            expect(emailSpy).toHaveBeenCalledWith(expect.objectContaining({
                to: {
                    email: "recipient@example.com",
                    name: "Karan Johar"
                },
                subject: "Order Update",
                html: expect.stringContaining("Order Update")
            }));
        });

        it("marks email deliveryStatus as skipped if user has no registered email", async () => {
            const { resolveNotificationDeliveryPlan } = require("../../domains/notifications/application/NotificationPreferenceService");
            resolveNotificationDeliveryPlan.mockResolvedValueOnce({
                suppress: false,
                channels: ['email']
            });

            mockFindById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        email: undefined,
                        name: "No Email User"
                    })
                })
            });

            const { emailService } = require("../../domains/notifications/application/EmailService");
            const emailSpy = jest.spyOn(emailService, 'send');

            const intent = new NotificationIntent({
                userId: "user-1",
                type: "SYSTEM",
                entityRef: { domain: "test", id: "123" },
                message: { title: "No Email Alert", body: "Cannot send email." },
                channels: ['email']
            });

            const result = await NotificationDispatcher.executeDispatch(intent);

            expect(result.success).toBe(true);
            expect(emailSpy).not.toHaveBeenCalled();
        });
    });

    // ── Helper Service Tests ─────────────────────────────────────────────────

    describe("In-App and Templated Helpers", () => {
        it("createInAppNotification should route through dispatcher", async () => {
            const spy = jest.spyOn(NotificationDispatcher, 'dispatch').mockResolvedValue({ success: true });

            await createInAppNotification("user-1", "SYSTEM" as any, "Title", "Message");

            expect(spy).toHaveBeenCalledWith(expect.objectContaining({
                userId: "user-1",
                type: "SYSTEM"
            }));
        });

        it("dispatchTemplatedNotification should render and route", async () => {
            const spy = jest.spyOn(NotificationDispatcher, 'dispatch').mockResolvedValue({ success: true });

            await dispatchTemplatedNotification("user-1", "BUSINESS_APPROVED" as any, "BUSINESS_APPROVED", { name: "Store" });

            expect(spy).toHaveBeenCalledWith(expect.objectContaining({
                message: expect.objectContaining({
                    title: 'Business Profile Approved! 🏢'
                })
            }));
        });
    });
});
