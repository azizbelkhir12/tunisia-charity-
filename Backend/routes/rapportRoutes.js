const express = require('express');
const router = express.Router();
const rapportController = require('../controllers/rapportController');
const { adminAuth } = require('../utils/auth');

router.post('/rapports', adminAuth, rapportController.upload.single('file'), rapportController.ajouterRapport);
router.get('/getRapports', rapportController.getRapports);
router.delete('/deleteRapport/:id', adminAuth, rapportController.supprimerRapport);
router.get('/downloadRapport/:id', rapportController.telechargerRapport);

module.exports = router;
