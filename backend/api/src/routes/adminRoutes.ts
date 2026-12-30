import { PartialPlanPayloadSchema, PlanPayloadSchema } from '@esparex/contracts';
import { validateRequest } from '../middleware/validateRequest';
import { NOTIFICATIONS_MANAGE } from '@esparex/shared';
import express from 'express';
import { requireAdmin, requireMutationPermission, requirePermission } from '../middleware/adminAuth';
import { setCsrfToken, getCsrfToken } from '../middleware/csrfProtection';
import { authLoginLimiter, authForgotPasswordLimiter, authResetPasswordLimiter } from '../middleware/rate-limiter/limiters';
import * as adminSystem from '../controllers/admin/system';
import * as adminAnalytics from '../controllers/admin/adminAnalyticsController';
import * as adminAudit from '../controllers/admin/adminAuditController';
import * as adminUsers from '../controllers/admin/adminUsersController';
import * as adminSessions from '../controllers/admin/adminSessionController';
import * as adminPlans from '../controllers/admin/plan';
import * as adminBusiness from '../controllers/admin/adminBusinessController';
import * as adminListings from '../controllers/admin/adminListingsController';
import * as adminReports from '../controllers/admin/adminReportsController';
import * as adminTransactions from '../controllers/admin/adminTransactionController';
import * as adminInvoices from '../controllers/admin/adminInvoiceController';
import * as adminNotifications from '../controllers/admin/adminNotificationController';
import * as adminAi from '../controllers/ai/aiController';
import * as adminApiKeys from '../controllers/admin/adminApiKeyController';
import * as adminLocations from '../controllers/admin/adminLocationController';
import * as adminSystemConfig from '../controllers/admin/systemConfigController';
import * as adminImportContent from '../controllers/admin/content/import.content.controller';
import * as adminSmartAlerts from '../controllers/admin/adminSmartAlertsController';
import * as adminGoogleAds from '../controllers/admin/adminGoogleAdsController';
import * as adminAiConfig from '../controllers/admin/adminAiConfigController';
import * as adminMonetization from '../controllers/admin/adminMonetizationController';
import * as adminEmailTemplates from '../controllers/admin/adminEmailTemplateController';

const router = express.Router();

// Public admin auth surface
router.get('/csrf-token', setCsrfToken, getCsrfToken);
router.post('/auth/login', authLoginLimiter, adminSystem.adminLogin);
router.post('/forgot-password', authForgotPasswordLimiter, adminSystem.forgotPassword);
router.post('/reset-password/:token', authResetPasswordLimiter, adminSystem.resetPassword);
// Protected admin surface
router.use(requireAdmin);
router.post('/auth/logout', adminSystem.adminLogout);
router.get('/me', adminSystem.getMe);

// Dashboard and analytics
router.get('/stats', requirePermission('finance:read'), adminSystem.getStats);
router.get('/dashboard/stats', requirePermission('finance:read'), adminSystem.getDashboardStats);
router.get('/analytics', adminSystem.getAnalytics);
router.get('/analytics/revenue/summary', requirePermission('finance:read'), adminAnalytics.getRevenueSummary);
router.get('/analytics/revenue/categories', requirePermission('finance:read'), adminAnalytics.getRevenueByCategory);
router.get('/security/audit', requirePermission('system:logs'), adminAudit.getAuditLogs);

// Users and sessions
router.get('/users', requirePermission('users:read'), adminUsers.getUsers);
router.get('/users/:id', requirePermission('users:read'), adminUsers.getUserById);
router.patch('/users/:id/status', requirePermission('users:write'), adminUsers.updateUserStatus);
router.patch('/users/:id/verify', requirePermission('users:write'), adminUsers.verifyUser);
router.get('/user-management/overview', requirePermission('users:read'), adminUsers.getUserManagementOverview);

router.get('/admin-users', requirePermission('system:config'), adminUsers.getAdmins);
router.post('/admin-users', requirePermission('system:config'), adminUsers.createAdmin);
router.get('/admin-users/:id', requirePermission('system:config'), adminUsers.getAdminById);
router.patch('/admin-users/:id', requirePermission('system:config'), adminUsers.updateAdmin);
router.delete('/admin-users/:id', requirePermission('system:config'), adminUsers.deleteAdmin);
router.patch('/admin-users/:id/deactivate', requirePermission('system:config'), adminUsers.deactivateAdmin);

router.get('/admin-sessions', requirePermission('system:config'), adminSessions.getAdminSessions);
router.post('/admin-sessions/:id/revoke', requirePermission('system:config'), adminSessions.revokeAdminSessionById);

// Plans
router.get('/plans', adminPlans.getPlans);
router.post('/plans', requirePermission('system:config'), validateRequest(PlanPayloadSchema), adminPlans.createPlan);
router.get('/plans/:id', adminPlans.getPlanById);
router.patch('/plans/:id', requirePermission('system:config'), validateRequest(PartialPlanPayloadSchema), adminPlans.updatePlan);
router.put('/plans/:id', requirePermission('system:config'), validateRequest(PartialPlanPayloadSchema), adminPlans.updatePlan);
router.patch('/plans/:id/toggle', requirePermission('system:config'), adminPlans.togglePlan);
router.post('/plans/:id/archive', requirePermission('system:config'), adminPlans.archivePlan);
router.post('/plans/:id/restore', requirePermission('system:config'), adminPlans.restorePlan);

// Businesses
router.get('/businesses/accounts', adminBusiness.getBusinessAccounts);
router.get('/businesses/overview', adminBusiness.getBusinessOverview);
router.get('/businesses/:id', adminBusiness.getBusinessAccountById);

router.patch('/businesses/:id/status', requirePermission('business:approve'), adminBusiness.updateBusinessStatus);
router.patch('/businesses/:id/approve', requirePermission('business:approve'), adminBusiness.approveBusinessAccount);
router.patch('/businesses/:id/reject', requirePermission('business:approve'), adminBusiness.rejectBusinessAccount);
router.patch('/businesses/:id/renew', requirePermission('business:approve'), adminBusiness.renewBusinessAccount);
router.patch('/businesses/:id/expire', requirePermission('business:approve'), adminBusiness.expireBusinessAccount);
router.patch('/businesses/:id', requirePermission('business:approve'), adminBusiness.updateBusinessByAdmin);
router.put('/businesses/:id', requirePermission('business:approve'), adminBusiness.updateBusinessByAdmin);

router.delete('/businesses/:id', requirePermission('business:approve'), adminBusiness.deleteBusinessAccount);
// Bulk Operations
router.post('/businesses/bulk/approve', requirePermission('business:approve'), adminBusiness.adminBulkApproveBusinesses);
router.post('/businesses/bulk/reject', requirePermission('business:approve'), adminBusiness.adminBulkRejectBusinesses);
router.post('/businesses/bulk/deactivate', requirePermission('business:approve'), adminBusiness.adminBulkDeactivateBusinesses);
router.post('/businesses/bulk/expire', requirePermission('business:approve'), adminBusiness.adminBulkExpireBusinesses);
router.post('/businesses/bulk/renew', requirePermission('business:approve'), adminBusiness.adminBulkRenewBusinesses);
router.post('/businesses/bulk/resend-warnings', requirePermission('business:approve'), adminBusiness.adminBulkResendBusinessWarnings);

// Listings and reports
router.get('/listings', adminListings.adminListListings);
router.get('/listings/counts', adminListings.adminGetListingCounts);
router.get('/listings/:id', adminListings.adminGetListingById);

// Bulk Operations (MUST be before parameterized :id routes to avoid Express route shadowing)
router.post('/listings/bulk/approve', requirePermission('ads:write'), adminListings.adminBulkApproveListings);
router.post('/listings/bulk/reject', requirePermission('ads:write'), adminListings.adminBulkRejectListings);
router.post('/listings/bulk/deactivate', requirePermission('ads:write'), adminListings.adminBulkDeactivateListings);
router.post('/listings/bulk/expire', requirePermission('ads:write'), adminListings.adminBulkExpireListings);
router.post('/listings/bulk/extend', requirePermission('ads:write'), adminListings.adminBulkExtendListings);
router.post('/listings/bulk/resend-warnings', requirePermission('ads:write'), adminListings.adminBulkResendListingWarnings);
router.post('/listings/bulk/resend-spotlight-warnings', requirePermission('ads:write'), adminListings.adminBulkResendSpotlightWarnings);

// Moderation Actions (Canonical POST handlers)
router.post('/listings/:id/approve', requirePermission('ads:write'), adminListings.adminApproveListing);
router.post('/listings/:id/reject', requirePermission('ads:write'), adminListings.adminRejectListing);
router.post('/listings/:id/deactivate', requirePermission('ads:write'), adminListings.adminDeactivateListing);
router.post('/listings/:id/expire', requirePermission('ads:write'), adminListings.adminExpireListing);
router.post('/listings/:id/extend', requirePermission('ads:write'), adminListings.adminExtendListing);
router.post('/listings/:id/report-resolve', requirePermission('ads:write'), adminListings.adminResolveListingReport);
router.delete('/listings/:id', requirePermission('ads:write'), adminListings.adminSoftDeleteListing);

router.get('/reports', adminReports.getReportedAds);
router.get('/reports/:id', adminReports.getReportedAdById);
router.patch('/reports/:id/resolve', requirePermission('ads:write'), adminReports.resolveReport);
router.patch('/reports/:id/status', requirePermission('ads:write'), adminReports.updateReportStatus);

// Finance
router.get('/finance/transactions', requirePermission('finance:read'), adminTransactions.getAllTransactions);
router.get('/finance/stats', requirePermission('finance:read'), adminTransactions.getTransactionStats);
router.get('/invoices', requirePermission('finance:read'), adminInvoices.getAllInvoices);
router.post('/invoices', requireMutationPermission('finance:manage'), adminInvoices.createInvoice);
router.get('/invoices/:id', requirePermission('finance:read'), adminInvoices.getInvoiceById);
router.get('/invoices/:id/print', requirePermission('finance:read'), adminInvoices.getPrintableInvoice);

// Notifications, AI, API keys
router.post('/notifications/send', requirePermission(NOTIFICATIONS_MANAGE), adminNotifications.sendNotification);
router.get('/notifications/history', requirePermission(NOTIFICATIONS_MANAGE), adminNotifications.getHistory);
router.get('/notifications/recipients', requirePermission(NOTIFICATIONS_MANAGE), adminNotifications.getRecipients);

// Email Templates
router.get('/notifications/email-templates', adminEmailTemplates.listEmailTemplates);
router.get('/notifications/email-templates/:key', adminEmailTemplates.getEmailTemplate);
router.post('/notifications/email-templates/:key/preview', adminEmailTemplates.getEmailTemplatePreview);
router.patch('/notifications/email-templates/:key', requirePermission('system:config'), adminEmailTemplates.updateEmailTemplate);
router.post('/notifications/email-templates/:key/reset', requirePermission('system:config'), adminEmailTemplates.resetEmailTemplate);
router.post('/notifications/email-templates/:key/test', requirePermission('system:config'), adminEmailTemplates.sendTestEmailTemplate);

router.post('/ai/generate', adminAi.generate);
router.get('/system/ai-config', requirePermission('system:config'), adminAiConfig.getAiConfig);
router.patch('/system/ai-config', requirePermission('system:config'), adminAiConfig.updateAiConfig);
router.post('/system/ai-config/test', requirePermission('system:config'), adminAiConfig.testAiProvider);

router.get('/api-keys', requirePermission('system:config'), adminApiKeys.getApiKeys);
router.post('/api-keys', requirePermission('system:config'), adminApiKeys.createApiKey);
router.patch('/api-keys/:id/revoke', requirePermission('system:config'), adminApiKeys.revokeApiKey);

// Locations and geofences
router.get('/locations', adminLocations.getAllLocations);
router.post('/locations', requireMutationPermission('system:config'), adminLocations.createLocation);
router.get('/locations/analytics', adminSystem.getLocationAnalytics);
router.get('/locations/states', adminLocations.getDistinctStates);
router.get('/locations/moderation-queue', adminLocations.getModerationQueue);
router.post('/locations/refresh-stats', requireMutationPermission('system:config'), adminLocations.refreshLocationStats);
router.patch('/locations/:id', requireMutationPermission('system:config'), adminLocations.updateLocation);
router.patch('/locations/:id/toggle', requireMutationPermission('system:config'), adminLocations.toggleLocationStatus);
router.patch('/locations/:id/review', requireMutationPermission('system:config'), adminLocations.approveRejectLocation);
router.delete('/locations/:id', requireMutationPermission('system:config'), adminLocations.deleteLocation);

router.get('/geofences', adminLocations.getGeofences);
router.post('/geofences', requireMutationPermission('system:config'), adminLocations.createGeofence);
router.get('/geofences/:id', adminLocations.getGeofenceById);
router.patch('/geofences/:id', requireMutationPermission('system:config'), adminLocations.updateGeofence);
router.delete('/geofences/:id', requireMutationPermission('system:config'), adminLocations.deleteGeofence);

// System
router.get('/system/health', adminSystem.getSystemHealth);
router.get('/system/scan', requirePermission('system:config'), adminSystem.runSystemScan);
router.post('/system/fix', requirePermission('system:config'), adminSystem.applySystemFix);
router.get('/cache/health', adminSystem.getCacheHealth);

router.get('/system/config', requirePermission('system:config'), adminSystemConfig.getSystemConfig);
router.patch('/system/config', requirePermission('system:config'), adminSystemConfig.updateSystemConfig);
router.post('/system/config/test-email', requirePermission('system:config'), adminSystemConfig.sendTestEmail);

router.get('/support/contact', adminSystem.getContactSubmissions);
router.patch('/support/contact/:id/status', adminSystem.updateContactSubmissionStatus);

// Admin operations
router.post('/import/bulk', requireMutationPermission('system:config'), requirePermission('catalog:write'), adminImportContent.bulkImport);
router.post('/import/seed-devices', requireMutationPermission('system:config'), requirePermission('catalog:write'), adminImportContent.seedDevices);

router.get('/smart-alerts', adminSmartAlerts.getAllSmartAlerts);
router.get('/smart-alerts/logs', adminSmartAlerts.getSmartAlertLogs);
router.delete('/smart-alerts/:id', requirePermission('ads:write'), adminSmartAlerts.deleteSmartAlertById);
router.post('/smart-alerts/bulk/resend-warnings', requirePermission('ads:write'), adminSmartAlerts.adminBulkResendAlertWarnings);

// Google Ads
router.get('/google-ads/placements', adminGoogleAds.getGoogleAdPlacements);
router.post('/google-ads/placements', requirePermission('system:config'), adminGoogleAds.createAdPlacement);
router.patch('/google-ads/placements/:id', requirePermission('system:config'), adminGoogleAds.updateAdPlacement);
router.patch('/google-ads/placements/:id/status', requirePermission('system:config'), adminGoogleAds.mutateAdPlacementStatus);
router.delete('/google-ads/placements/:id', requirePermission('system:config'), adminGoogleAds.removeAdPlacement);

// Monetization & Advertising Campaign Management
router.get('/monetization/campaigns', adminMonetization.getCampaigns);
router.post('/monetization/campaigns', requirePermission('system:config'), adminMonetization.createCampaign);
router.patch('/monetization/campaigns/:id', requirePermission('system:config'), adminMonetization.updateCampaign);
router.delete('/monetization/campaigns/:id', requirePermission('system:config'), adminMonetization.deleteCampaign);
router.get('/monetization/config', adminMonetization.getMonetizationConfig);
router.patch('/monetization/config', requirePermission('system:config'), adminMonetization.updateMonetizationConfig);

export default router;
