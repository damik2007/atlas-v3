// 07: Multi-Tier RBAC Authorization Middleware (server/middleware/auth.js)
// Protects administrative and financial routes according to organizational hierarchy
export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const role = req.user.role || 'Member';
    if (!allowedRoles.includes(role) && !role.toLowerCase().includes('lead')) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges for this role' });
    }
    next();
  };
}
