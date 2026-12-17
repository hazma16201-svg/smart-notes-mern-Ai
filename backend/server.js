const express = require('express');
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// 1. MongoDB Atlas Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Atlas se connection kamyab ho gaya!'))
  .catch((err) => console.log('MongoDB connection error:', err));


// Google GenAI client initialize karna
const ai = new GoogleGenAI();

// User Schema & Model
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});
const User = mongoose.model('User', userSchema);

// Note Schema mein userId add karein
const noteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalText: { type: String, required: true },
  summary: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Note = mongoose.model('Note', noteSchema);

// Auth Middleware
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Login zaroori hai!' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalid ya expire ho gaya hai' });
  }
};

// Register Route
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email aur password zaroori hain' });
    }
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Yeh email pehle se registered hai' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'Register karne mein masla aaya' });
  }
});

// Login Route
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Email ya password ghalat hai' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'Login karne mein masla aaya' });
  }
});

// Create & Summarize Note (Protected)
app.post('/api/notes', protect, async (req, res) => {
  try {
    const { noteText } = req.body;
    if (!noteText) {
      return res.status(400).json({ error: 'Note text zaroori hai!' });
    }
    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `Summarize this note in 2 short bullet points: ${noteText}`,
    });
    const newNote = new Note({
      userId: req.userId,
      originalText: noteText,
      summary: aiResponse.text,
    });
    await newNote.save();
    res.status(201).json({ message: 'Note kamyabi se summarize aur save ho gaya!', note: newNote });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server mein masla ho gaya!' });
  }
});

// Get All Notes of Logged-in User (Protected)
app.get('/api/notes', protect, async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Notes fetch karne mein masla ho gaya!' });
  }
});

// Delete Note of Logged-in User (Protected)
app.delete('/api/notes/:id', protect, async (req, res) => {
  try {
    const deletedNote = await Note.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deletedNote) {
      return res.status(404).json({ error: 'Note nahi mila' });
    }
    res.json({ message: 'Note delete ho gaya!' });
  } catch (err) {
    res.status(500).json({ error: 'Note delete karne mein masla aaya' });
  }
});

app.use((req, res) => { res.status(404).json({ error: "Route nahi mila: " + req.method + " " + req.originalUrl }); });

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});