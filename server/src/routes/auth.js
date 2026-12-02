import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../config/db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { setTokenCookie, clearTokenCookie } from '../utils/token.js';
import { mapUser, ah } from '../utils/serialize.js';

const router = Router();
// Only failed logins count; the message is JSON so the login page can show it.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: true, message: { message: 'Too many failed login attempts. Please wait 15 minutes and try again.' } });
const safeUser = u => ({ id: u._id, username: u.username, email: u.email, role: u.role, avatar: u.avatar });
const str = v => (typeof v === 'string' ? v : '');

router.post('/signup', ah(async (req, res) => {
  const username = str(req.body.username).trim(), email = str(req.body.email).toLowerCase().trim();
  const password = str(req.body.password), confirmPassword = str(req.body.confirmPassword);
  if (!username || !email || !password) return res.status(400).json({ message: 'All fields are required' });
  if (username.length < 3 || username.length > 30) return res.status(400).json({ message: 'Username must be 3-30 characters' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
  const exists = await query('select 1 from users where username = $1 or email = $2', [username, email]);
  if (exists.rowCount) return res.status(409).json({ message: 'Username or email already exists' });
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await query('insert into users (username, email, password_hash) values ($1,$2,$3) returning *', [username, email, passwordHash]);
    const user = mapUser(rows[0]);
    setTokenCookie(res, user, false);
    res.status(201).json({ user: safeUser(user) });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ message: 'Username or email already exists' });
    throw e;
  }
}));

router.post('/login', loginLimiter, ah(async (req, res) => {
  const identifier = str(req.body.identifier).trim(), password = str(req.body.password);
  const { rows } = await query('select * from users where email = $1 or username = $2 limit 1', [identifier.toLowerCase(), identifier]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(password, row.password_hash))) return res.status(401).json({ message: 'Invalid credentials' });
  if (row.blocked) return res.status(403).json({ message: 'This account is blocked' });
  if (row.role !== 'user') return res.status(403).json({ message: 'Use Admin Login for this account' });
  const user = mapUser(row);
  setTokenCookie(res, user, !!req.body.remember);
  res.json({ user: safeUser(user) });
}));

router.post('/admin-login', loginLimiter, ah(async (req, res) => {
  const username = str(req.body.username).trim(), password = str(req.body.password);
  const { rows } = await query("select * from users where username = $1 and role = 'admin'", [username]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(password, row.password_hash))) return res.status(401).json({ message: 'Invalid admin credentials' });
  const user = mapUser(row);
  setTokenCookie(res, user, !!req.body.remember);
  res.json({ user: safeUser(user) });
}));

router.post('/logout', (req, res) => { clearTokenCookie(res); res.json({ message: 'Logged out' }); });
router.get('/me', optionalAuth, (req, res) => res.json({ user: req.user ? safeUser(req.user) : null }));
export default router;
