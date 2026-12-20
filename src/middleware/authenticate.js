const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('../errors');

function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Authentication required'));
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: Number(payload.sub) };
    next();
  } catch (err) {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

module.exports = authenticate;