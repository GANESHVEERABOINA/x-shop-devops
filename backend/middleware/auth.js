import jwt from 'jsonwebtoken';
import { extractRequestToken, getJwtSecret } from '../utils/security.js';

const authUser = async (req, res, next) => {
  const rawToken = extractRequestToken(req);
  if (!rawToken) {
    return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
  }

  try {
    const decoded = jwt.verify(rawToken, getJwtSecret());
    if (!decoded || typeof decoded !== 'object' || typeof decoded.id !== 'string' || !decoded.id) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    req.userId = decoded.id;
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      req.body.userId = decoded.id;
    } else if (req.body === undefined) {
      req.body = { userId: decoded.id };
    }
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid Token' });
  }
};

export default authUser;
