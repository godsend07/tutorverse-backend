import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();
app.use(express.json());

// simple custom logger 
app.use((req, res, next) => {
  const t = new Date().toISOString();
  console.log(`[${t}] ${req.method} ${req.url}`);
  next();
});

// serve images from public/images folder
const imagesDir = path.join(__dirname, 'public', 'images');
app.use('/images', express.static(imagesDir));

// if an image is not found, show json message instead of 404 html
app.use('/images', (req, res) => {
  res.status(404).json({ error: 'Image not found' });
});


// health route to verify server runs
app.get('/health', (req, res) => {
  res.json({ ok: true, message: 'TutorVerse API is running' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`TutorVerse API listening on http://localhost:${PORT}`);
});
