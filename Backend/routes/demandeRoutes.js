const express = require('express');
const router = express.Router();
const demandeController = require('../controllers/demandeController');
const { adminAuth } = require('../utils/auth');

router.post('/demande', demandeController.requestOtp);
router.post('/verify-otp', demandeController.verifyOTP);
router.get('/pending', adminAuth, demandeController.getAllDemandes);
router.put('/:id/accept', adminAuth, demandeController.acceptDemande);
router.put('/:id/reject', adminAuth, demandeController.rejectDemande);

module.exports = router;  