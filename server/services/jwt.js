// JWT token signing and verification using jsonwebtoken
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';

export function signToken(user) {
  const payload = {
    sub: String(user._id || user.id),
    email: user.email,
  };
  return jwt.sign(payload, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '8h',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ['HS256'],
  });
}
