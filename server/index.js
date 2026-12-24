import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import { balls, nextBall } from './sim.js';

if (fs.existsSync('.env')) process.loadEnvFile('.env');
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const app = express();
app.use(express.json({ limit: '10kb' }));

const users = new Map();                       // TODO: move to MongoDB
async function addUser(email, password, name, role) {
  const user = { id: crypto.randomUUID(), email, name, role };
  users.set(email, { ...user, hash: null });
  users.get(email).hash = await bcrypt.hash(password, 10);
  return user;
}
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) await addUser(ADMIN_EMAIL.toLowerCase(), ADMIN_PASSWORD, 'Admin', 'admin');
const session = user => ({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/signup', async (req, res) => {
  const { email, password, name } = req.body || {};
  if (![email, password, name].every(v => typeof v === 'string' && v.trim()) || password.length < 6)
    return res.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  const key = email.trim().toLowerCase();
  if (users.has(key)) return res.status(409).json({ error: 'Email already registered' });
  res.status(201).json(session(await addUser(key, password, name.trim(), 'fan')));
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const found = users.get(String(email).trim().toLowerCase());
  if (!found?.hash || !(await bcrypt.compare(String(password), found.hash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  const { hash, ...user } = found;
  res.json(session(user));
});

const auth = role => (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); }
  catch { return res.status(401).json({ error: 'Please log in' }); }
  if (role && req.user.role !== role) return res.status(403).json({ error: 'Not allowed' });
  next();
};

const after = since => balls.filter(b => b.seq > (Number(since) || 0));
app.get('/api/matches', (req, res) => res.json({ matches: [{ id: 'demo', teams: ['India', 'Australia'], status: 'live' }] }));
app.get('/api/matches/:id/balls', (req, res) =>
  req.params.id === 'demo' ? res.json({ balls: after(req.query.since) }) : res.status(404).json({ error: 'Match not found' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams;
  if (q.get('matchId') !== 'demo') return ws.close(1008, 'Unknown match');
  // Synchronous replay: no new ball can slip in between these sends
  for (const b of after(q.get('since'))) ws.send(JSON.stringify(b));
  ws.ready = true;
});
function publish() {
  const message = JSON.stringify(nextBall());
  for (const ws of wss.clients) if (ws.ready && ws.readyState === 1) ws.send(message);
}
setInterval(publish, 3000);
app.post('/api/matches/:id/simulate', auth('admin'), (req, res) => { publish(); res.json({ ok: true }); });

const dist = path.resolve('client/dist');
app.use(express.static(dist));
server.listen(process.env.PORT || 4000, () => console.log('Krikbuzz Live running'));
