import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB } from './db.js';
import { ObjectId } from 'mongodb';
import cors from 'cors';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(cors());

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


//SEED ROUTE
app.post('/seed', async (req, res) => {
  try {
    const db = await connectDB();
    const lessons = db.collection('lessons');

    // sample 10 lessons (same as frontend)
    const data = [
      { topic: 'Guitar Basics', location: 'Hendon', price: 55, spaces: 5, icon: 'fa-guitar' },
      { topic: 'French Language', location: 'Colindale', price: 60, spaces: 5, icon: 'fa-language' },
      { topic: 'Creative Writing', location: 'Brent Cross', price: 50, spaces: 5, icon: 'fa-pen-nib' },
      { topic: 'Basketball Coaching', location: 'Golders Green', price: 45, spaces: 5, icon: 'fa-basketball-ball' },
      { topic: 'Robotics Club', location: 'Camden', price: 75, spaces: 5, icon: 'fa-robot' },
      { topic: 'Painting Workshop', location: 'Kilburn', price: 40, spaces: 5, icon: 'fa-paint-brush' },
      { topic: 'Cooking Class', location: 'Wembley', price: 65, spaces: 5, icon: 'fa-utensils' },
      { topic: 'Photography 101', location: 'Euston', price: 70, spaces: 5, icon: 'fa-camera' },
      { topic: 'Drama & Acting', location: 'Barnet', price: 50, spaces: 5, icon: 'fa-theater-masks' },
      { topic: 'Football Skills', location: 'Edgware', price: 45, spaces: 5, icon: 'fa-futbol' }
    ];

    const result = await lessons.insertMany(data);
    res.json({ inserted: result.insertedCount });
  } catch (err) {
    console.error('Seed error:', err.message);
    res.status(500).json({ error: 'Failed to seed lessons' });
  }
});

// GET /lessons
app.get('/lessons', async (req, res) => {
  try {
    const db = await connectDB();
    const lessons = db.collection('lessons');
    const data = await lessons.find({}).toArray();
    res.json(data);
  } catch (err) {
    console.error('Get lessons error:', err.message);
    res.status(500).json({ error: 'Failed to get lessons' });
  }
});

//POST /orders
app.post('/orders', async (req, res) => {
  try {
    const db = await connectDB();
    const orders = db.collection('orders');
    const lessons = db.collection('lessons');

    const { name, phone, items } = req.body;

    
    if (!/^[A-Za-z\s]+$/.test(name || '')) {
      return res.status(400).json({ error: 'Invalid name. Only letters allowed.' });
    }
    if (!/^[0-9]+$/.test(phone || '')) {
      return res.status(400).json({ error: 'Invalid phone. Only numbers allowed.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No lessons in order.' });
    }

    // create order doc
    const order = { name, phone, items, createdAt: new Date() };
    const result = await orders.insertOne(order);

    // reduce spaces for each lesson
    for (const item of items) {
      await lessons.updateOne(
        { _id: item._id ? new ObjectId(item._id) : item.id },
        { $inc: { spaces: -item.qty } }
      );
    }

    res.json({ ok: true, insertedId: result.insertedId });
  } catch (err) {
    console.error('Order error:', err.message);
    res.status(500).json({ error: 'Failed to save order' });
  }
});

//PUT /lessons
app.put('/lessons/:id', async (req, res) => {
  try {
    const db = await connectDB();
    const lessons = db.collection('lessons');

    const lessonId = req.params.id;
    const updates = req.body;

    // Validate ID format
    if (!ObjectId.isValid(lessonId)) {
      return res.status(400).json({ error: 'Invalid lesson ID format' });
    }

    const result = await lessons.updateOne(
      { _id: new ObjectId(lessonId) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    res.json({ ok: true, updated: result.modifiedCount });
  } catch (err) {
    console.error('Update lesson error:', err.message);
    res.status(500).json({ error: 'Failed to update lesson' });
  }
});

//GET /search
app.get('/search', async (req, res) => {
  try {
    const db = await connectDB();
    const lessons = db.collection('lessons');
    const query = (req.query.q || '').trim();

    // if query empty,return
    if (!query) {
      const all = await lessons.find({}).toArray();
      return res.json(all);
    }

    // make case-insensitive regex search across fields
    const regex = new RegExp(query, 'i');
    const results = await lessons.find({
      $or: [
        { topic: regex },
        { location: regex },
        { price: { $regex: query } },
        { spaces: { $regex: query } }
      ]
    }).toArray();

    res.json(results);
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Search failed' });
  }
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
