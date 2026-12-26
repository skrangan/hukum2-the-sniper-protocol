import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import playerRoutes from './routes/player.js';
import leaderboardRoutes from './routes/leaderboard.js';
import analyticsRoutes from './routes/analytics.js';
import outreachRoutes from './routes/outreach.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Redirect old Render domain permanently to kash.sh/hukum2/
app.use((req, res, next) => {
  const explicitRedirect = process.env.REDIRECT_TO_URL;
  if (explicitRedirect) {
    return res.redirect(301, explicitRedirect);
  }
  const host = (req.headers.host || '').toLowerCase();
  if (host.endsWith('.onrender.com')) {
    return res.redirect(301, 'https://kash.sh/hukum2/');
  }
  next();
});

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    game: "HUKUM 2: The Jailer's Creed",
    database: 'Self-Hosted PostgreSQL (kash.sh)',
    timestamp: new Date().toISOString()
  });
});

// Mount Game & Site API Routes
app.use('/api/auth', authRoutes);
app.use('/api/player', playerRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/outreach', outreachRoutes);

// In production, serve the built static Vite frontend
const distPath = path.join(__dirname, '../../dist');
app.use(express.static(distPath));

app.get('*', (_req, res, next) => {
  // If request starts with /api, pass to 404 handler
  if (_req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      next();
    }
  });
});

const HOST = process.env.HOST || '0.0.0.0';
app.listen(Number(PORT), HOST, () => {
  console.log(`=======================================================`);
  console.log(`🔥 HUKUM 2: The Jailer's Creed - API Server Active 🔥`);
  console.log(`🌐 Bind: ${HOST}:${PORT}`);
  console.log(`💾 Database: Self-Hosted PostgreSQL (kash.sh)`);
  console.log(`🕶️  "Alapara Kelapparom!"`);
  console.log(`=======================================================`);
});
