const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { adminAuth } = require('../utils/auth');

// login route
router.post('/login', authController.login);
router.get('/me', authController.getCurrentUser);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// Protected: only an existing admin can create another admin account
router.post('/register-admin', adminAuth, authController.registerAdmin);

module.exports = router;