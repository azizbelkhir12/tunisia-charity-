const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');


router.post('/send', notificationController.sendNotification);
router.post('/sendmultiple', notificationController.broadcastNotification);
router.get('/getNotifications/:id', notificationController.getNotificationsByUserId);
router.get('/stats', notificationController.getNotificationStats);
router.get('/getall', notificationController.getAllNotifications);
router.put("/:id/read-all", notificationController.markAllNotificationsAsRead);
router.put("/:id/read-one", notificationController.markNotificationAsRead);
router.post('/emailBeneficiary', notificationController.emailBeneficiary);

module.exports = router;