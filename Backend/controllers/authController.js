const jwt = require('jsonwebtoken');
const { sendEmail } = require('../config/mailer');
const Donor = require('../models/Donor');
const Volunteer = require('../models/Volunteer');
const Beneficiary = require('../models/Beneficiary');
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const { getToken } = require('../utils/token');
const { verifyToken, getJwtSecret, JWT_ALGORITHMS } = require('../utils/auth');

const authCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
});

exports.login = async (req, res) => {
    try {
        const { email, password, userType } = req.body;

        // Validate user type
        const validTypes = ['donor', 'volunteer', 'beneficiary', 'admin'];
        if (!validTypes.includes(userType)) {
            return res.status(400).json({ 
                status: 'error',
                message: 'Invalid user type. Must be one of: donor, volunteer, beneficiary, admin' 
            });
        }

        const safeEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (!safeEmail || typeof password !== 'string' || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide both email and password'
            });
        }

        // Model selection
        const Model = {
            donor: Donor,
            volunteer: Volunteer,
            beneficiary: Beneficiary,
            admin: Admin
        }[userType];

        if (!Model) {
            return res.status(500).json({
                status: 'error',
                message: 'Internal server error: Invalid model configuration'
            });
        }

        // Find user with password
        const user = await Model.findOne({ email: { $eq: safeEmail } }).select('+password');
        if (!user) {
            return res.status(401).json({
                status: 'fail',
                message: `${userType} not found with this email address`
            });
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                status: 'fail',
                message: 'Incorrect password'
            });
        }

        // Create token payload
        const tokenPayload = {
            id: user._id,
            email: user.email,
            userType,
            role: user.role || (userType === 'admin' ? 'admin' : 'user')
        };

        // Generate token
        const token = jwt.sign(
            tokenPayload,
            getJwtSecret(),
            { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
        );

        res.cookie('authToken', token, authCookieOptions());

        // Prepare user data for response
        const userData = user.toObject();
        delete userData.password;

        res.status(200).json({
          status: 'success',
          expiresIn: process.env.JWT_EXPIRES_IN || '1d',
          data: {
            user: userData,
            userType: userType
          }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            status: 'error',
            message: 'An error occurred during login',
            error: process.env.NODE_ENV === 'development' ? error : undefined
        });
    }
};

exports.registerAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const safeEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (!safeEmail || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Check if admin already exists
        const existingAdmin = await Admin.findOne({ email: { $eq: safeEmail } });
        if (existingAdmin) {
            return res.status(400).json({ message: 'Admin already exists' });
        }

        // Create new admin
        const newAdmin = new Admin({ email: safeEmail, password });
        await newAdmin.save();

        res.status(201).json({ message: 'Admin registered successfully' });
    } catch (error) {
        console.error('Admin registration error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};




exports.forgotPassword = async (req, res) => {
  const { email, userType } = req.body;

  const JWT_EXPIRES_IN = '1h';

  try {
    const validTypes = [
      'admin',
      'beneficiary',
      'volunteer',
      'donor'
    ];

    if (!validTypes.includes(userType)) {
      return res.status(400).json({
        message: "Type d'utilisateur invalide."
      });
    }

    const safeEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!safeEmail) {
      return res.status(400).json({
        message: 'Email invalide.'
      });
    }

    const Models = {
      admin: Admin,
      beneficiary: Beneficiary,
      volunteer: Volunteer,
      donor: Donor
    };

    const Model = Models[userType];
    if (!Model) {
      return res.status(400).json({
        message: "Type d'utilisateur invalide."
      });
    }

    const user = await Model.findOne({ email: { $eq: safeEmail } });

    // For admin password reset, only send the email when the address matches the real admin account.
    // Return a generic success response otherwise to avoid account enumeration.
    if (!user) {
      if (userType === 'admin') {
        return res.status(200).json({
          message: 'Si cet email correspond au compte administrateur, un lien de réinitialisation a été envoyé.'
        });
      }

      return res.status(404).json({
        message: 'Utilisateur non trouvé.'
      });
    }

    if (userType === 'admin' && user.email.toLowerCase() !== safeEmail) {
      return res.status(200).json({
        message: 'Si cet email correspond au compte administrateur, un lien de réinitialisation a été envoyé.'
      });
    }

    const token = jwt.sign(
      {
        email: user.email,
        userType,
        id: user._id,
        purpose: 'password_reset'
      },
      getJwtSecret(),
      {
        algorithm: 'HS256',
        expiresIn: JWT_EXPIRES_IN
      }
    );

    const encodedToken = encodeURIComponent(token);

    const resetUrl =
      `${process.env.FRONTEND_URL}/reset-password?token=${encodedToken}`;

    await sendEmail({
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Réinitialisation du mot de passe</h2>

          <p>
            Vous avez demandé la réinitialisation de votre mot de passe.
          </p>

          <p>
            Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe.
            Ce lien est valable pendant une heure.
          </p>

          <p style="margin: 30px 0;">
            <a
              href="${resetUrl}"
              style="
                display: inline-block;
                padding: 12px 20px;
                background-color: #1677ff;
                color: #ffffff;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
              "
            >
              Réinitialiser mon mot de passe
            </a>
          </p>

          <p>
            Si vous n'avez pas demandé cette réinitialisation,
            vous pouvez ignorer cet email.
          </p>

          <p>
            Si le bouton ne fonctionne pas, copiez ce lien :
          </p>

          <p style="word-break: break-all;">
            ${resetUrl}
          </p>
        </div>
      `
    });

    return res.status(200).json({
      message:
        userType === 'admin'
          ? 'Si cet email correspond au compte administrateur, un lien de réinitialisation a été envoyé.'
          : 'Email envoyé avec les instructions.'
    });
  } catch (error) {
    console.error('Forgot Password Error:', {
      message: error.message,
      code: error.code,
      command: error.command,
      response: error.response
    });

    return res.status(500).json({
      message: "Impossible d'envoyer l'email de réinitialisation."
    });
  }
};
exports.resetPassword = async (req, res) => {
  // Get token from request body only (avoid leaking tokens in URLs/logs)
  const { token, newPassword } = req.body;

  try {
    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token et nouveau mot de passe requis.' });
    }

    // Verify token
    const decoded = verifyToken(token);

    // Additional security check
    if (decoded.purpose !== 'password_reset') {
      return res.status(400).json({ message: 'Token invalide.' });
    }

    // Get correct model based on token contents
    const Models = {
      admin: Admin,
      beneficiary: Beneficiary,
      volunteer: Volunteer,
      donor: Donor
    };
    const Model = Models[decoded.userType];

    if (!Model) {
      return res.status(400).json({ message: 'Type d\'utilisateur invalide.' });
    }

    // Find user
    const user = await Model.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Update password (model pre-save hook handles hashing)
    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: 'Mot de passe mis à jour avec succès.' });
  } catch (error) {
    console.error('Reset Password Error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(400).json({ message: 'Le lien a expiré. Veuillez faire une nouvelle demande.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(400).json({ message: 'Lien de réinitialisation invalide.' });
    }
    
    res.status(500).json({ message: 'Erreur du serveur.' });
  }
};

exports.getCurrentUser = async (req, res) => {
  try {
    const token = getToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = verifyToken(token);
    const Models = {
      donor: Donor,
      volunteer: Volunteer,
      beneficiary: Beneficiary,
      admin: Admin
    };
    const Model = Models[decoded.userType];

    if (!Model) {
      return res.status(401).json({ message: 'Invalid user type' });
    }

    const user = await Model.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    const userData = user.toObject();
    delete userData.password;

    return res.status(200).json({
      status: 'success',
      data: { user: userData, userType: decoded.userType }
    });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
};

exports.logout = (req, res) => {
  res.clearCookie('authToken', authCookieOptions());
  return res.status(204).end();
};
