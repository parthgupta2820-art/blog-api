const authService = require('../services/authService');
const { registerSchema, loginSchema } = require('../validators/schemas');

async function register(req, res) {
  const data = registerSchema.parse(req.body);
  const user = await authService.register(data);
  res.status(201).json(user);
}

async function login(req, res) {
  const data = loginSchema.parse(req.body);
  res.json(await authService.login(data));
}

async function me(req, res) {
  res.json(await authService.getUserById(req.user.id));
}

module.exports = { register, login, me };