import jwt from 'jsonwebtoken';
import adminModel from '../models/adminModel.js';
import { cleanString, extractRequestToken, getJwtSecret } from '../utils/security.js';

const adminAuth = async (req, res, next) => {
  try {
    const rawToken = extractRequestToken(req);
    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const decoded = jwt.verify(rawToken, getJwtSecret());
    if (!decoded || typeof decoded !== 'object') {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const envPrimaryEmail = cleanString(process.env.ADMIN_EMAIL).toLowerCase();
    if (
      decoded.isPrimary === true &&
      envPrimaryEmail &&
      cleanString(decoded.email).toLowerCase() === envPrimaryEmail
    ) {
      req.admin = {
        _id: 'primary-admin',
        name: 'Primary Admin',
        email: process.env.ADMIN_EMAIL,
        role: 'Primary Admin',
        isPrimary: true,
      };
      return next();
    }

    if (typeof decoded.id === 'string' && decoded.id) {
      const adminDoc = await adminModel.findById(decoded.id).select('-password');
      if (!adminDoc) {
        return res.status(401).json({ success: false, message: 'Admin access revoked. Login again.' });
      }
      req.admin = {
        _id: adminDoc._id,
        name: adminDoc.name,
        email: adminDoc.email,
        role: adminDoc.role,
        isPrimary: false,
      };
      return next();
    }

    return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
  } catch {
    return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
  }
};

export default adminAuth;
