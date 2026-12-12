const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { getToken } = require('./token');

const JWT_ALGORITHMS = ['HS256'];

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
};

const verifyToken = (token) =>
  jwt.verify(token, getJwtSecret(), { algorithms: JWT_ALGORITHMS });

const auth = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = verifyToken(token);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      userType: decoded.userType
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    if (err.message === 'JWT_SECRET is not configured') {
      return res.status(500).json({ message: 'Server authentication is not configured' });
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const adminAuth = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = verifyToken(token);
    if (decoded.role !== 'admin' || decoded.userType !== 'admin') {
      return res.status(403).json({ message: 'Access denied, admin only' });
    }

    const admin = await Admin.findById(decoded.id).select('_id email');
    if (!admin) {
      return res.status(401).json({ message: 'Admin not found' });
    }

    req.user = {
      id: admin._id,
      email: admin.email,
      role: 'admin',
      userType: 'admin'
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    if (err.message === 'JWT_SECRET is not configured') {
      return res.status(500).json({ message: 'Server authentication is not configured' });
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
};

module.exports = { auth, adminAuth, verifyToken, getJwtSecret, JWT_ALGORITHMS };