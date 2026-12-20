require('dotenv').config();

const config = {
  port: process.env.PORT || 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  saltRounds: 10,
};

if (!config.databaseUrl) throw new Error('DATABASE_URL is not set in .env');
if (!config.jwtSecret) throw new Error('JWT_SECRET is not set in .env');

module.exports = config;