const express = require('express');
const router = express.Router();
const uploadImage = require('../utils/uploadImage');
const imgurUpload = require('../utils/imgurUpload');
const projetController = require('../controllers/projectController');
const { adminAuth } = require('../utils/auth');

router.post('/saveprojets',
  adminAuth,
  uploadImage.single('image'),
  imgurUpload,
  projetController.ajouterProjet
);

router.get('/getProject', projetController.getProjets);
router.delete('/deleteProject/:id', adminAuth, projetController.supprimerProjet);

router.put('/modifyPorject/:id',
  adminAuth,
  uploadImage.single('image'),
  imgurUpload,
  projetController.modifierProjet
);

module.exports = router;