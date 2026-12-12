const express = require('express');
const router = express.Router();
const volunteerController = require('../controllers/volunteerController');
const uploadImage = require('../utils/uploadImage');
const imgurUpload = require('../utils/imgurUpload');
const { auth, adminAuth } = require('../utils/auth');

router.get('/volunteers', adminAuth, volunteerController.getAllVolunteers);
router.get('/getvolunteers/:id', auth, volunteerController.getVolunteerById);
router.put('/:id/status', adminAuth, volunteerController.changeVolunteerStatus);
router.put('/update/:id/', auth, volunteerController.updateVolunteer);
router.put('/admin-volunteer/:id', adminAuth, volunteerController.updateVolunteerByAdmin);
router.put(
  '/photo/:id',
  auth,
  uploadImage.single('photo'), // handles file upload
  imgurUpload, // uploads to Imgur
  volunteerController.updatePhoto // updates DB
);
module.exports = router;