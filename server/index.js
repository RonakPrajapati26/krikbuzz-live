import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import { balls, nextBall, resume } from './sim.js';
import { User, Ball, connectDb } from './db.js';
import { features, onBall } from './features.js';

if (fs.existsSync('.env')) process.loadEnvFile('.env');
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const app = express();
app.use(express.json({ limit: '10kb' }));
app.set('trust proxy', 1);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

let databaseReady = false;
try {
  await connectDb(process.env.MONGODB_URI);
  const saved = await Ball.find({}, { _id: 0, createdAt: 0 }).sort({ seq: -1 }).limit(2000).lean();
  resume(saved.reverse());
  databaseReady = true;
} catch (err) {
  console.error(`MongoDB unavailable: ${err.message}`);
  console.error('Grant the Atlas database user readWrite on the database named in MONGODB_URI, then restart.');
}

const publicUser = u => ({ id: String(u._id), email: u.email, name: u.name, role: u.role });
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD)
  if (databaseReady) {
    try {
      await User.updateOne({ email: ADMIN_EMAIL.toLowerCase() },
        { name: 'Admin', role: 'admin', hash: await bcrypt.hash(ADMIN_PASSWORD, 10) }, { upsert: true });
    } catch (err) {
      databaseReady = false;
      console.error(`MongoDB unavailable: ${err.message}`);
    }
  }
const session = user => ({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });

app.get('/api/health', (req, res) => res.json({
  status: databaseReady ? 'ok' : 'degraded',
  database: databaseReady ? 'connected' : 'disconnected'
}));

app.post('/api/auth/signup', async (req, res) => {
  const { email, password, name } = req.body || {};
  if (![email, password, name].every(v => typeof v === 'string' && v.trim()) || password.length < 6)
    return res.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  try {
    const user = await User.create({ email: email.trim().toLowerCase(), name: name.trim(), hash: await bcrypt.hash(password, 10) });
    res.status(201).json(session(publicUser(user)));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    console.error(err);
    res.status(500).json({ error: 'Could not sign up, try again' });
  }
});

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password), user.hash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json(session(publicUser(user)));
}));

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
  const event = nextBall();
  if (databaseReady) Ball.create(event).catch(err => console.error(err.message)); // never blocks the feed
  send(event);
  onBall(event, send, wss.clients.size);
}
function send(data) {
  const message = JSON.stringify(data);
  for (const ws of wss.clients) if (ws.ready && ws.readyState === 1) ws.send(message);
}
setInterval(publish, 3000);
app.post('/api/matches/:id/simulate', auth('admin'), (req, res) => { publish(); res.json({ ok: true }); });

features(app, { auth, wrap, send });
app.use((err, req, res, next) => { console.error(err.message); res.status(err.status || 500).json({ error: 'Something went wrong' }); });

const dist = path.resolve('client/dist');
app.use(express.static(dist));
server.listen(process.env.PORT || 4000, () => console.log('Krikbuzz Live running'));
