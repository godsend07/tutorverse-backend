import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// simple logger
app.use((req, res, next) => {
  const t = new Date().toISOString();
  console.log(`[${t}] ${req.method} ${req.url}`);
  next();
});

// serve images
const imagesDir = path.join(__dirname, 'public', 'images');
app.use('/images', express.static(imagesDir));
app.use('/images', (req, res) => {
  res.status(404).json({ error: 'Image not found' });
});

// health
app.get('/health', (_req, res) => {
  res.json({ ok: true, message: 'TutorVerse API is running' });
});

// home + 404 fallback
app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'TutorVerse API', try: ['/health', '/images/<file>'] });
});
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// connect to Mongo first, then start server
const PORT = process.env.PORT || 8080;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`TutorVerse API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[startup] failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();
