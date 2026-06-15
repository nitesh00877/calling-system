const express = require('express');
const router = express.Router();
const { auth, requireRole } = require('../middleware/auth');
const { uploadContacts, uploadAudio } = require('../middleware/upload');

const authCtrl = require('../controllers/authController');
const userCtrl = require('../controllers/userController');
const campaignCtrl = require('../controllers/campaignController');
const callLogCtrl = require('../controllers/callLogController');
const contactCtrl = require('../controllers/contactController');
const dialerCtrl = require('../controllers/dialerController');

// ==================== AUTH ====================
router.post('/auth/login', authCtrl.login);
router.post('/auth/register', authCtrl.register);
router.get('/auth/companies', authCtrl.getCompanies);
router.get('/auth/verify', authCtrl.verifyEmail);
router.get('/auth/profile', auth, authCtrl.getProfile);
router.put('/auth/change-password', auth, authCtrl.changePassword);

// User Management (Admin Only)
router.post('/auth/users', auth, requireRole('admin'), userCtrl.createUser);
router.get('/auth/users', auth, requireRole('admin'), userCtrl.getUsers);
router.delete('/auth/users/:id', auth, requireRole('admin'), userCtrl.deleteUser);

// ==================== DASHBOARD ====================
router.get('/dashboard/stats', auth, callLogCtrl.getDashboardStats);
router.get('/dashboard/analytics', auth, callLogCtrl.getAnalytics);

// ==================== CAMPAIGNS (Voice Broadcasting) ====================
router.get('/campaigns', auth, campaignCtrl.getCampaigns);
router.post('/campaigns', auth, campaignCtrl.createCampaign);
router.get('/campaigns/:id', auth, campaignCtrl.getCampaign);
router.put('/campaigns/:id', auth, campaignCtrl.updateCampaign);
router.post('/campaigns/:id/start', auth, campaignCtrl.startCampaign);
router.post('/campaigns/:id/stop', auth, campaignCtrl.stopCampaign);
router.post('/campaigns/:id/reset', auth, campaignCtrl.resetDialing);
router.get('/campaigns/:id/report', auth, campaignCtrl.getCampaignReport);

// Campaign Contacts
router.get('/campaigns/:id/contacts', auth, campaignCtrl.getCampaignContacts);
router.post('/campaigns/:id/contacts', auth, campaignCtrl.addContacts);
router.delete('/campaigns/:id/contacts', auth, campaignCtrl.deleteCampaignContacts);

// Audio upload
router.post('/campaigns/upload-audio', auth, uploadAudio.single('audio'), campaignCtrl.uploadAudio);

// ==================== AUTO-DIALER ====================
router.get('/dialer/contacts', auth, dialerCtrl.getDialerContacts);
router.get('/dialer/:campaignId/manage', auth, dialerCtrl.manageContacts);
router.post('/dialer/start', auth, dialerCtrl.startDialer);
router.post('/dialer/stop', auth, dialerCtrl.stopDialer);
router.post('/dialer/disposition', auth, dialerCtrl.updateDisposition);
router.get('/dialer/today', auth, dialerCtrl.getTodayDialerCalls);
router.get('/dialer/dispositions', auth, dialerCtrl.getDispositions);

// ==================== CALL LOGS ====================
router.get('/call-logs', auth, callLogCtrl.getCallLogs);
router.get('/call-logs/today', auth, callLogCtrl.getTodayCalls);
router.get('/call-logs/:id', auth, callLogCtrl.getCallLog);
router.post('/call-logs', auth, callLogCtrl.createCallLog);
router.put('/call-logs/:id', auth, callLogCtrl.updateCallLog);

// ==================== CONTACTS ====================
router.get('/contacts', auth, contactCtrl.getContacts);
router.post('/contacts', auth, contactCtrl.createContact);
router.put('/contacts/:id', auth, contactCtrl.updateContact);
router.delete('/contacts/:id', auth, contactCtrl.deleteContact);
router.post('/contacts/import', auth, uploadContacts.single('file'), contactCtrl.importContacts);

module.exports = router;
