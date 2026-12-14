/**
 * Enforce role-based authorization after adminAuth populates req.admin.
 * Primary Admin always passes allowed-role checks.
 */
const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.admin) {
    return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
  }
  if (req.admin.isPrimary || allowedRoles.includes(req.admin.role)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Insufficient administrator role permissions for this action',
  });
};

export default requireRole;
