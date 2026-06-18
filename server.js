const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize file paths and directories
const dbPath = path.join(__dirname, 'data', 'db.json');
const uploadsDir = path.join(__dirname, 'uploads');
const dataDir = path.join(__dirname, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Helper functions for DB access
function readDB() {
  try {
    const rawData = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error("Error reading database:", error);
    return {};
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error("Error writing database:", error);
    return false;
  }
}

// Multer storage configuration for speaker profile uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'speaker-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Express Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session middleware configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'iecs2026_super_secret_session_key_987654321',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 // 24 hours
  }
}));

// Serves Static Files
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use('/uploads', express.static(uploadsDir));

// Admin authentication gate middleware
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ error: 'Unauthorized: Admin session required' });
}

// PUBLIC API: Get public conference content (exclude admin credentials)
app.get('/api/content', (req, res) => {
  const db = readDB();
  const { admin, ...publicData } = db;
  res.json(publicData);
});

// ADMIN AUTHENTICATION API
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = readDB();
  if (db.admin && db.admin.username === username) {
    const match = await bcrypt.compare(password, db.admin.passwordHash);
    if (match) {
      req.session.isAdmin = true;
      return res.json({ success: true, message: 'Logged in successfully' });
    }
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

app.get('/api/admin/check', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ loggedIn: true });
  }
  return res.json({ loggedIn: false });
});

// ADMIN CRUD APIS (Protected)

// Update general conference settings
app.put('/api/admin/general', requireAdmin, (req, res) => {
  const { title, acronym, dates, venue, countdownDate, contactEmail, contactPhone, submissionUrl, aboutText } = req.body;
  const db = readDB();
  
  db.general = {
    ...db.general,
    title: title || db.general.title,
    acronym: acronym || db.general.acronym,
    dates: dates || db.general.dates,
    venue: venue || db.general.venue,
    countdownDate: countdownDate || db.general.countdownDate,
    contactEmail: contactEmail || db.general.contactEmail,
    contactPhone: contactPhone || db.general.contactPhone,
    submissionUrl: submissionUrl || db.general.submissionUrl,
    aboutText: aboutText || db.general.aboutText
  };

  if (writeDB(db)) {
    res.json({ success: true, general: db.general });
  } else {
    res.status(500).json({ error: 'Failed to save changes' });
  }
});

// Update admin credentials
app.put('/api/admin/password', requireAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required' });
  }

  const db = readDB();
  const match = await bcrypt.compare(currentPassword, db.admin.passwordHash);
  if (!match) {
    return res.status(400).json({ error: 'Incorrect current password' });
  }

  const salt = await bcrypt.genSalt(10);
  db.admin.passwordHash = await bcrypt.hash(newPassword, salt);

  if (writeDB(db)) {
    res.json({ success: true, message: 'Password updated successfully' });
  } else {
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// --- TRACKS API ---
app.post('/api/admin/tracks', requireAdmin, (req, res) => {
  const { title, topics } = req.body;
  if (!title) return res.status(400).json({ error: 'Track title is required' });
  
  const db = readDB();
  const newTrack = {
    id: Date.now().toString(),
    title,
    topics: Array.isArray(topics) ? topics : (topics ? topics.split(',').map(t => t.trim()) : [])
  };
  
  db.tracks = db.tracks || [];
  db.tracks.push(newTrack);
  
  if (writeDB(db)) {
    res.status(201).json(newTrack);
  } else {
    res.status(500).json({ error: 'Failed to save track' });
  }
});

app.put('/api/admin/tracks/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { title, topics } = req.body;
  
  const db = readDB();
  db.tracks = db.tracks || [];
  const index = db.tracks.findIndex(t => t.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Track not found' });
  
  db.tracks[index] = {
    id,
    title: title || db.tracks[index].title,
    topics: Array.isArray(topics) ? topics : (topics ? topics.split(',').map(t => t.trim()) : db.tracks[index].topics)
  };
  
  if (writeDB(db)) {
    res.json(db.tracks[index]);
  } else {
    res.status(500).json({ error: 'Failed to update track' });
  }
});

app.delete('/api/admin/tracks/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.tracks = db.tracks || [];
  const filtered = db.tracks.filter(t => t.id !== id);
  
  if (filtered.length === db.tracks.length) {
    return res.status(404).json({ error: 'Track not found' });
  }
  
  db.tracks = filtered;
  if (writeDB(db)) {
    res.json({ success: true, message: 'Track deleted successfully' });
  } else {
    res.status(500).json({ error: 'Failed to delete track' });
  }
});

// --- IMPORTANT DATES API ---
app.post('/api/admin/dates', requireAdmin, (req, res) => {
  const { event, date, passed } = req.body;
  if (!event || !date) return res.status(400).json({ error: 'Event and date are required' });
  
  const db = readDB();
  const newDate = {
    id: Date.now().toString(),
    event,
    date,
    passed: passed === true || passed === 'true'
  };
  
  db.importantDates = db.importantDates || [];
  db.importantDates.push(newDate);
  
  if (writeDB(db)) {
    res.status(201).json(newDate);
  } else {
    res.status(500).json({ error: 'Failed to save date' });
  }
});

app.put('/api/admin/dates/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { event, date, passed } = req.body;
  
  const db = readDB();
  db.importantDates = db.importantDates || [];
  const index = db.importantDates.findIndex(d => d.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Date entry not found' });
  
  db.importantDates[index] = {
    id,
    event: event || db.importantDates[index].event,
    date: date || db.importantDates[index].date,
    passed: passed !== undefined ? (passed === true || passed === 'true') : db.importantDates[index].passed
  };
  
  if (writeDB(db)) {
    res.json(db.importantDates[index]);
  } else {
    res.status(500).json({ error: 'Failed to update date' });
  }
});

app.delete('/api/admin/dates/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.importantDates = db.importantDates || [];
  const filtered = db.importantDates.filter(d => d.id !== id);
  
  if (filtered.length === db.importantDates.length) {
    return res.status(404).json({ error: 'Date entry not found' });
  }
  
  db.importantDates = filtered;
  if (writeDB(db)) {
    res.json({ success: true, message: 'Date entry deleted' });
  } else {
    res.status(500).json({ error: 'Failed to delete date' });
  }
});

// --- COMMITTEE MEMBERS API ---
app.post('/api/admin/committee', requireAdmin, (req, res) => {
  const { name, affiliation, role, category } = req.body;
  if (!name || !role || !category) return res.status(400).json({ error: 'Name, Role, and Category are required' });
  
  const db = readDB();
  const newMember = {
    id: Date.now().toString(),
    name,
    affiliation: affiliation || '',
    role,
    category
  };
  
  db.committee = db.committee || [];
  db.committee.push(newMember);
  
  if (writeDB(db)) {
    res.status(201).json(newMember);
  } else {
    res.status(500).json({ error: 'Failed to save committee member' });
  }
});

app.put('/api/admin/committee/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, affiliation, role, category } = req.body;
  
  const db = readDB();
  db.committee = db.committee || [];
  const index = db.committee.findIndex(m => m.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Committee member not found' });
  
  db.committee[index] = {
    id,
    name: name || db.committee[index].name,
    affiliation: affiliation !== undefined ? affiliation : db.committee[index].affiliation,
    role: role || db.committee[index].role,
    category: category || db.committee[index].category
  };
  
  if (writeDB(db)) {
    res.json(db.committee[index]);
  } else {
    res.status(500).json({ error: 'Failed to update committee member' });
  }
});

app.delete('/api/admin/committee/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.committee = db.committee || [];
  const filtered = db.committee.filter(m => m.id !== id);
  
  if (filtered.length === db.committee.length) {
    return res.status(404).json({ error: 'Committee member not found' });
  }
  
  db.committee = filtered;
  if (writeDB(db)) {
    res.json({ success: true, message: 'Committee member deleted successfully' });
  } else {
    res.status(500).json({ error: 'Failed to delete committee member' });
  }
});

// --- REGISTRATION FEES API ---
app.post('/api/admin/registration', requireAdmin, (req, res) => {
  const { category, national, international } = req.body;
  if (!category || !national || !international) return res.status(400).json({ error: 'Category, national fee, and international fee are required' });
  
  const db = readDB();
  const newFee = {
    id: Date.now().toString(),
    category,
    national,
    international
  };
  
  db.registration = db.registration || [];
  db.registration.push(newFee);
  
  if (writeDB(db)) {
    res.status(201).json(newFee);
  } else {
    res.status(500).json({ error: 'Failed to save fee category' });
  }
});

app.put('/api/admin/registration/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { category, national, international } = req.body;
  
  const db = readDB();
  db.registration = db.registration || [];
  const index = db.registration.findIndex(r => r.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Registration category not found' });
  
  db.registration[index] = {
    id,
    category: category || db.registration[index].category,
    national: national || db.registration[index].national,
    international: international || db.registration[index].international
  };
  
  if (writeDB(db)) {
    res.json(db.registration[index]);
  } else {
    res.status(500).json({ error: 'Failed to update registration category' });
  }
});

app.delete('/api/admin/registration/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.registration = db.registration || [];
  const filtered = db.registration.filter(r => r.id !== id);
  
  if (filtered.length === db.registration.length) {
    return res.status(404).json({ error: 'Registration category not found' });
  }
  
  db.registration = filtered;
  if (writeDB(db)) {
    res.json({ success: true, message: 'Registration category deleted' });
  } else {
    res.status(500).json({ error: 'Failed to delete registration category' });
  }
});

// --- KEYNOTE SPEAKERS API (With Image Uploads) ---
app.post('/api/admin/speakers', requireAdmin, upload.single('imageFile'), (req, res) => {
  const { name, affiliation, bio } = req.body;
  if (!name || !affiliation) {
    return res.status(400).json({ error: 'Name and Affiliation are required' });
  }
  
  let imageUrl = '/uploads/speaker_placeholder.jpg';
  if (req.file) {
    imageUrl = '/uploads/' + req.file.filename;
  }
  
  const db = readDB();
  const newSpeaker = {
    id: Date.now().toString(),
    name,
    affiliation,
    bio: bio || '',
    image: imageUrl
  };
  
  db.speakers = db.speakers || [];
  db.speakers.push(newSpeaker);
  
  if (writeDB(db)) {
    res.status(201).json(newSpeaker);
  } else {
    res.status(500).json({ error: 'Failed to save speaker' });
  }
});

app.put('/api/admin/speakers/:id', requireAdmin, upload.single('imageFile'), (req, res) => {
  const { id } = req.params;
  const { name, affiliation, bio } = req.body;
  
  const db = readDB();
  db.speakers = db.speakers || [];
  const index = db.speakers.findIndex(s => s.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Speaker not found' });
  
  let imageUrl = db.speakers[index].image;
  if (req.file) {
    // Optionally delete old file if not placeholder
    const oldPath = db.speakers[index].image;
    if (oldPath && oldPath !== '/uploads/speaker_placeholder.jpg' && oldPath.startsWith('/uploads/')) {
      const fullOldPath = path.join(__dirname, oldPath);
      if (fs.existsSync(fullOldPath)) {
        try { fs.unlinkSync(fullOldPath); } catch(e) { console.error("Error deleting old file:", e); }
      }
    }
    imageUrl = '/uploads/' + req.file.filename;
  }
  
  db.speakers[index] = {
    id,
    name: name || db.speakers[index].name,
    affiliation: affiliation || db.speakers[index].affiliation,
    bio: bio !== undefined ? bio : db.speakers[index].bio,
    image: imageUrl
  };
  
  if (writeDB(db)) {
    res.json(db.speakers[index]);
  } else {
    res.status(500).json({ error: 'Failed to update speaker' });
  }
});

app.delete('/api/admin/speakers/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.speakers = db.speakers || [];
  const index = db.speakers.findIndex(s => s.id === id);
  
  if (index === -1) return res.status(404).json({ error: 'Speaker not found' });
  
  // Delete image file from server if it is not a placeholder
  const imgPath = db.speakers[index].image;
  if (imgPath && imgPath !== '/uploads/speaker_placeholder.jpg' && imgPath.startsWith('/uploads/')) {
    const fullImgPath = path.join(__dirname, imgPath);
    if (fs.existsSync(fullImgPath)) {
      try { fs.unlinkSync(fullImgPath); } catch(e) { console.error("Error deleting speaker image:", e); }
    }
  }
  
  db.speakers = db.speakers.filter(s => s.id !== id);
  if (writeDB(db)) {
    res.json({ success: true, message: 'Speaker deleted successfully' });
  } else {
    res.status(500).json({ error: 'Failed to delete speaker' });
  }
});

// Fallback to serving public/index.html for frontend routing (if any)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`Server started on http://localhost:${PORT}`);
  console.log(`=========================================`);
});
