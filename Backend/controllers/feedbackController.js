const Contact = require("../models/Feedback");

exports.submitFeedbackForm = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};
    const safeName = typeof name === 'string' ? name.trim() : '';
    const safeEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const safeSubject = typeof subject === 'string' ? subject.trim() : '';
    const safeMessage = typeof message === 'string' ? message.trim() : '';

    if (!safeName || !safeEmail || !safeSubject || !safeMessage) {
      return res.status(400).json({
        success: false,
        message: "Tous les champs sont requis.",
      });
    }

    const contact = new Contact({
      name: safeName,
      email: safeEmail,
      subject: safeSubject,
      message: safeMessage,
    });
    await contact.save();
    
    res.status(201).json({
      success: true,
      message: "Merci pour votre message!",
      data: contact,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getFeedbacks = async (req, res) => {
  try {
    const Feedbacks = await Contact.find({});
    res.status(200).json(Feedbacks);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des Feedbacks', error });
  }
};


exports.deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const feedback = await Contact.findByIdAndDelete(id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback non trouvé' });
    }
    res.status(200).json({ message: 'Feedback supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression du Feedback', error });
  }
}