/**
 * NotificationService & Dispatcher — Unit Tests
 */

const mockBulkWrite = jest.fn();
const mockUpdateOne = jest.fn();
const mockFindById = jest.fn();
const mockSubscribeToTopic = jest.fn();
const mockSendEachForMulticast = jest.fn();
const mockMessaging = jest.fn(() => ({
    subscribeToTopic: mockSubscribeToTopic,
    sendEachForMulticast: mockSendEachForMulticast,
}));
const mockGetSystemConfigDoc = jest.fn();
const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
};

const mockReserveIdempotencySlot = jest.fn();
const mockReleaseIdempotencySlot = jest.fn();
const mockAddJobWithTrace = jest.fn();
const mockIncrementVersion = jest.fn();
const mockGetIO = jest.fn(() => ({
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
}));

jest.mock("../../models/User", () => ({
    __esModule: true,
    default: {
        bulkWrite: mockBulkWrite,
        updateOne: mockUpdateOne,
        findById: mockFindById,
    },
}));

jest.mock("../../models/Notification", () => {
    return jest.fn().mockImplementation((data) => ({
        ...data,
        save: jest.fn().mockResolvedValue({ _id: 'notif_123' }),
        _id: 'notif_123'
    }));
});

jest.mock("../../config/firebaseAdmin", () => ({
    __esModule: true,
    default: { messaging: mockMessaging },
}));

jest.mock("../../utils/logger", () => ({
    __esModule: true,
    default: mockLogger,
}));

jest.mock("../../utils/systemConfigHelper", () => ({
    __esModule: true,
    getSystemConfigDoc: mockGetSystemConfigDoc,
}));

jest.mock("../../queues/queueIdempotency", () => ({
    reserveQueueIdempotencySlot: mockReserveIdempotencySlot,
    releaseQueueIdempotencySlot: mockReleaseIdempotencySlot,
}));

jest.mock("../../utils/queueWrapper", () => ({
    addJobWithTrace: mockAddJobWithTrace,
}));

jest.mock("../../domains/notifications/application/NotificationVersionService", () => ({
    NotificationVersionService: {
        incrementVersion: mockIncrementVersion,
    },
}));

jest.mock("../../queues/redisConnection", () => ({
    isQueueConnectionAvailable: jest.fn().mockReturnValue(true),
}));

jest.mock("../../config/socket", () => ({
    getIO: mockGetIO,
}));

jest.mock("../../domains/notifications/application/NotificationPreferenceService", () => ({
    resolveNotificationDeliveryPlan: jest.fn().mockResolvedValue({
        suppress: false,
        channels: ['in-app', 'push']
    }),
}));

import User from "../../models/User";
import Notification from "../../models/Notification";
import { NotificationDispatcher } from "../../domains/notifications/application/NotificationDispatcher";
import { NotificationIntent } from "../../domains/notifications";
import {
    registerToken,
    sendNotification,
    createInAppNotification,
    dispatchTemplatedNotification
} from "../../domains/notifications/application/NotificationService";

export {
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
};
