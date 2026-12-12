import jwt from 'jsonwebtoken';
import { AppError } from './errors.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

// Reads "Authorization: Bearer <token>" and puts the logged-in user on req.user.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'UNAUTHORIZED', 'Please log in'));
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: claims.sub, name: claims.name, email: claims.email, role: claims.role, avatar: claims.avatar };
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Your session has expired, please log in again'));
  }
}

// Use after requireAuth: requireRole('Doctor', 'Admin')
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new AppError(403, 'FORBIDDEN', `Only ${roles.join(' or ')} can do this`));
    }
    next();
  };
}
