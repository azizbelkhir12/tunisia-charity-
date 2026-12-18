const Notification = require('../models/Notification');
const Beneficiary = require('../models/Beneficiary');
const Volunteer = require('../models/Volunteer');
const Donor = require('../models/Donor');
const { sendEmail } = require('../config/mailer');
const mongoose = require('mongoose');

// Send notification to beneficiary
exports.sendNotification = async (req, res) => {
    try {
        const { id, titre, contenu } = req.body;

        // Validate input
        if (!id || !titre || !contenu) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        /*
         * 1. Check if the ID belongs to a Beneficiary
         */
        const beneficiary = await Beneficiary.findById(id);

        if (beneficiary) {

            const notification = new Notification({
                idBeneficiaire: beneficiary._id,
                idVolunteer: null,
                titre,
                contenu,
                dateEnvoi: new Date()
            });

            const savedNotification = await notification.save();

            // Add notification reference to beneficiary
            beneficiary.notifications.push(savedNotification._id);
            await beneficiary.save();

            return res.status(201).json({
                success: true,
                message: "Notification sent successfully",
                userType: "beneficiary",

                data: {
                    notification: savedNotification,

                    user: {
                        id: beneficiary._id,
                        name: beneficiary.name,
                        lastname: beneficiary.lastname,
                        email: beneficiary.email
                    }
                }
            });
        }

        /*
         * 2. Check if the ID belongs to a Volunteer
         */
        const volunteer = await Volunteer.findById(id);

        if (volunteer) {

            const notification = new Notification({
                idBeneficiaire: null,
                idVolunteer: volunteer._id,
                titre,
                contenu,
                dateEnvoi: new Date()
            });

            const savedNotification = await notification.save();

            // Add notification reference to volunteer
            volunteer.notifications.push(savedNotification._id);
            await volunteer.save();

            return res.status(201).json({
                success: true,
                message: "Notification sent successfully",
                userType: "volunteer",

                data: {
                    notification: savedNotification,

                    user: {
                        id: volunteer._id,
                        name: volunteer.name,
                        lastName: volunteer.lastName,
                        email: volunteer.email
                    }
                }
            });
        }

        /*
         * 3. Check if the ID belongs to a Donor
         */
        const donor = await Donor.findById(id);

        if (donor) {

            const notification = new Notification({
                idBeneficiaire: null,
                idVolunteer: null,
                idDonateur: donor._id,
                titre,
                contenu,
                dateEnvoi: new Date()
            });

            const savedNotification = await notification.save();

            // Add notification reference to donor
            donor.notifications.push(savedNotification._id);
            await donor.save();

            return res.status(201).json({
                success: true,
                message: "Notification sent successfully",
                userType: "donor",

                data: {
                    notification: savedNotification,

                    user: {
                        id: donor._id,
                        name: donor.name,
                        email: donor.email
                    }
                }
            });
        }

        /*
         * 4. ID doesn't belong to anyone
         */
        return res.status(404).json({
            success: false,
            message: "Beneficiary, Volunteer or Donor not found"
        });

    } catch (error) {
        console.error("Error sending notification:", error);

        return res.status(500).json({
            success: false,
            message: "Error sending notification",
            error: error.message
        });
    }
};

exports.broadcastNotification = async (req, res) => {
    try {
        const { titre, contenu } = req.body;

        // Validate input
        if (!titre || !contenu) {
            return res.status(400).json({ 
                success: false,
                message: 'Title and content are required' 
            });
        }

        // Get all members: beneficiaries, donors and volunteers
        const [beneficiaries, donors, volunteers] = await Promise.all([
            Beneficiary.find(),
            Donor.find(),
            Volunteer.find()
        ]);

        const recipients = [
            ...beneficiaries.map((user) => ({ user, Model: Beneficiary, field: 'idBeneficiaire' })),
            ...donors.map((user) => ({ user, Model: Donor, field: 'idDonateur' })),
            ...volunteers.map((user) => ({ user, Model: Volunteer, field: 'idVolunteer' }))
        ];

        if (recipients.length === 0) {
            return res.status(404).json({ 
                success: false,
                message: 'No members found' 
            });
        }

        const broadcastDate = new Date();
        let notificationsCount = 0;

        // Create one notification per member and keep the reference on his profile
        for (const { user, Model, field } of recipients) {
            const notification = new Notification({
                [field]: user._id,
                titre,
                contenu,
                dateEnvoi: broadcastDate
            });

            const savedNotification = await notification.save();

            user.notifications.push(savedNotification._id);
            await user.save();

            notificationsCount++;
        }

        res.status(201).json({
            success: true,
            message: `Notification broadcasted successfully to ${notificationsCount} members`,
            data: {
                notificationsCount,
                beneficiariesCount: beneficiaries.length,
                donorsCount: donors.length,
                volunteersCount: volunteers.length,
                broadcastDate
            }
        });

    } catch (error) {
        console.error('Error broadcasting notification:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error broadcasting notification',
            error: error.message
        });
    }
};

exports.getAllNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find()
            .populate('idBeneficiaire', 'name lastname email phoneNumber')
            .populate('idVolunteer', 'name lastName email')
            .populate('idDonateur', 'name email phone')
            .sort({ dateEnvoi: -1 });

        res.status(200).json({
            success: true,
            count: notifications.length,
            data: notifications
        });

    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error fetching notifications',
            error: error.message
        });
    }
};

// Get all notifications for admin
exports.getNotificationsByUserId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        /*
         * 1. Check if ID belongs to a Beneficiary
         */
        const beneficiary = await Beneficiary.findById(id);

        if (beneficiary) {
            const notifications = await Notification.find({
                idBeneficiaire: id
            })
                .populate(
                    "idBeneficiaire",
                    "name lastname email phoneNumber"
                )
                .sort({ dateEnvoi: -1 });

            return res.status(200).json({
                success: true,
                userType: "beneficiary",
                count: notifications.length,
                user: {
                    id: beneficiary._id,
                    name: beneficiary.name,
                    lastname: beneficiary.lastname,
                    email: beneficiary.email
                },
                notifications
            });
        }

        /*
         * 2. Check if ID belongs to a Volunteer
         */
        const volunteer = await Volunteer.findById(id)
            .populate({
                path: "notifications",
                options: {
                    sort: { dateEnvoi: -1 }
                }
            });

        if (volunteer) {
            return res.status(200).json({
                success: true,
                userType: "volunteer",
                count: volunteer.notifications.length,
                user: {
                    id: volunteer._id,
                    name: volunteer.name,
                    lastName: volunteer.lastName,
                    email: volunteer.email
                },
                notifications: volunteer.notifications
            });
        }

        /*
         * 3. Check if ID belongs to a Donor
         */
        const donor = await Donor.findById(id);

        if (donor) {
            const notifications = await Notification.find({
                idDonateur: id
            })
                .populate("idDonateur", "name email phone")
                .sort({ dateEnvoi: -1 });

            return res.status(200).json({
                success: true,
                userType: "donor",
                count: notifications.length,
                user: {
                    id: donor._id,
                    name: donor.name,
                    email: donor.email
                },
                notifications
            });
        }

        return res.status(404).json({
            success: false,
            message: "Beneficiary, Volunteer or Donor not found"
        });

    } catch (error) {
        console.error("Error fetching notifications:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching notifications",
            error: error.message
        });
    }
};

// Get notification statistics
exports.getNotificationStats = async (req, res) => {
    try {
        const totalNotifications = await Notification.countDocuments();
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const notificationsToday = await Notification.countDocuments({
            dateEnvoi: { $gte: today }
        });
        
        const lastNotification = await Notification.findOne()
            .sort({ dateEnvoi: -1 })
            .populate('idBeneficiaire', 'name lastname');

        res.status(200).json({
            success: true,
            data: {
                totalNotifications,
                notificationsToday,
                lastNotification: lastNotification || null
            }
        });

    } catch (error) {
        console.error('Error fetching notification stats:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error fetching stats',
            error: error.message
        });
    }
};

// Search beneficiaries for notification
exports.searchBeneficiaries = async (req, res) => {
    try {
        const { searchTerm } = req.query;

        if (!searchTerm || searchTerm.length < 2) {
            return res.status(400).json({ 
                success: false,
                message: 'Search term must be at least 2 characters' 
            });
        }

        const beneficiaries = await Beneficiary.find({
            $or: [
                { name: { $regex: searchTerm, $options: 'i' } },
                { lastname: { $regex: searchTerm, $options: 'i' } },
                { email: { $regex: searchTerm, $options: 'i' } }
            ]
        }).select('name lastname email phoneNumber gouvernorat');

        res.status(200).json({
            success: true,
            count: beneficiaries.length,
            data: beneficiaries
        });

    } catch (error) {
        console.error('Error searching beneficiaries:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error searching beneficiaries',
            error: error.message
        });
    }
};


exports.markAllNotificationsAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const beneficiary = await Beneficiary.findById(id);

    if (beneficiary) {
      await Beneficiary.findByIdAndUpdate(
        id,
        {
          $addToSet: {
            readNotifications: {
              $each: beneficiary.notifications
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        userType: "beneficiary",
        message: "Toutes les notifications ont été marquées comme lues"
      });
    }

    const volunteer = await Volunteer.findById(id);

    if (volunteer) {
      await Volunteer.findByIdAndUpdate(
        id,
        {
          $addToSet: {
            readNotifications: {
              $each: volunteer.notifications
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        userType: "volunteer",
        message: "Toutes les notifications ont été marquées comme lues"
      });
    }

    const donor = await Donor.findById(id);

    if (donor) {
      await Donor.findByIdAndUpdate(
        id,
        {
          $addToSet: {
            readNotifications: {
              $each: donor.notifications
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        userType: "donor",
        message: "Toutes les notifications ont été marquées comme lues"
      });
    }

    return res.status(404).json({
      success: false,
      message: "Beneficiary, Volunteer or Donor not found"
    });

  } catch (error) {
    console.error("Error marking notifications as read:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


exports.markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { notificationId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID or notification ID"
      });
    }

    let Model = Beneficiary;
    let user = await Model.findById(id);
    let userType = "beneficiary";

    if (!user) {
      Model = Volunteer;
      user = await Model.findById(id);
      userType = "volunteer";
    }

    if (!user) {
      Model = Donor;
      user = await Model.findById(id);
      userType = "donor";
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Beneficiary, Volunteer or Donor not found"
      });
    }

    await Model.findByIdAndUpdate(
      id,
      { $addToSet: { readNotifications: notificationId } }
    );

    return res.status(200).json({
      success: true,
      userType,
      message: "Notification marquée comme lue"
    });

  } catch (error) {
    console.error("Error marking notification as read:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


exports.emailBeneficiary = async (req, res) => {
  const { email, broadcast } = req.body || {};

  try {
    let beneficiaries;

    if (broadcast) {
      // Fetch all beneficiaries
      beneficiaries = await Beneficiary.find({}, 'email firstName');
    } else {
      // Fetch a specific beneficiary
      const safeEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!safeEmail) {
        return res.status(400).json({ message: 'A valid email is required.' });
      }
      const single = await Beneficiary.findOne({ email: { $eq: safeEmail } }, 'email firstName');
      if (!single) {
        return res.status(404).json({ message: 'Bénéficiaire non trouvé.' });
      }
      beneficiaries = [single];
    }

    const results = [];
    const batchSize = 50;
    for (let offset = 0; offset < beneficiaries.length; offset += batchSize) {
      const batch = beneficiaries.slice(offset, offset + batchSize);
      const batchResults = await Promise.allSettled(batch.map(async (beneficiary) => {
        const htmlContent = `
        <p>Bonjour ${beneficiary.firstName || ''},</p>
        <p>Vous avez des nouveaux notification(s) disponible(s) dans votre compte sur la plateforme.</p>
        <p>Connectez-vous pour les consulter.</p>
        <br/>
        <p>Cordialement,<br/>L'équipe de la plateforme</p>
      `;

        return sendEmail({
          to: beneficiary.email,
          name: beneficiary.firstName || '',
          subject: '[- Nouvelles Notifications réçu ! Rendez-vous sur la plateforme -]',
          html: htmlContent
        });
      }));
      results.push(...batchResults);
    }
    const sent = results.filter((result) => result.status === 'fulfilled').length;
    const failed = results.length - sent;

    res.status(failed ? 207 : 200).json({
      sent,
      failed,
      message: broadcast
        ? `Emails envoyés à ${sent} bénéficiaire(s).`
        : (failed ? 'Échec de l’envoi de l’email.' : 'Email envoyé au bénéficiaire.')
    });
  } catch (error) {
    console.error('Erreur lors de l’envoi des notifications :', error);
    res.status(500).json({ message: 'Erreur du serveur.' });
  }
};
