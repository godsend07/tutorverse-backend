import express from 'express';

const app = express();
app.use(express.json());

// simple custom logger 
app.use((req, res, next) => {
  const t = new Date().toISOString();
  console.log(`[${t}] ${req.method} ${req.url}`);
  next();
});

// health route to verify server runs
app.get('/health', (req, res) => {
  res.json({ ok: true, message: 'TutorVerse API is running' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`TutorVerse API listening on http://localhost:${PORT}`);
});
