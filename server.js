
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

for (const dir of [PUBLIC_DIR, DATA_DIR, UPLOAD_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function dataFile(name) {
  return path.join(DATA_DIR, name);
}

function readData(name) {
  const file = dataFile(name);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

function writeData(name, data) {
  fs.writeFileSync(dataFile(name), JSON.stringify(data, null, 2));
}

for (const name of ['products.json', 'enquiries.json']) {
  if (!fs.existsSync(dataFile(name))) writeData(name, []);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  name: 'devkishin.sid',
  secret: process.env.SESSION_SECRET || 'change-this-secret-before-deployment',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

// Serve website files, product images and uploaded images
app.use(express.static(PUBLIC_DIR));

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: 'Please login as admin.' });
}

// Admin login
app.post('/api/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const adminEmail = process.env.ADMIN_EMAIL || '';
    const adminPassword = process.env.ADMIN_PASSWORD || '';
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || '';

    if (!adminEmail || (!adminPassword && !adminPasswordHash)) {
      return res.status(500).json({
        error: 'Admin login is not configured. Set credentials in the .env file.'
      });
    }

    const emailOK =
      String(email || '').trim().toLowerCase() === adminEmail.trim().toLowerCase();

    let passwordOK = false;

    if (adminPasswordHash) {
      passwordOK = await bcrypt.compare(String(password || ''), adminPasswordHash);
    } else {
      passwordOK = String(password || '') === adminPassword;
    }

    if (!emailOK || !passwordOK) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Could not start admin session.' });

      req.session.isAdmin = true;
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ error: 'Could not save admin session.' });
        res.json({ success: true });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed.' });
  }
});

// Admin logout
app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('devkishin.sid');
    res.json({ success: true });
  });
});

// Check admin session
app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ authenticated: true });
});

// Public product list
app.get('/api/products', (req, res) => {
  res.json(readData('products.json'));
});

// Admin: view enquiries
app.get('/api/admin/enquiries', requireAdmin, (req, res) => {
  res.json(readData('enquiries.json'));
});

// Public: submit an enquiry/contact form
app.post('/api/enquiries', (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};

  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }

  const enquiries = readData('enquiries.json');
  const enquiry = {
    id: Date.now().toString(),
    name: String(name).trim(),
    email: String(email || '').trim(),
    phone: String(phone || '').trim(),
    subject: String(subject || '').trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString()
  };

  enquiries.unshift(enquiry);
  writeData('enquiries.json', enquiries);
  res.json({ success: true, message: 'Enquiry submitted successfully.' });
});

// Admin: delete an enquiry
app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  const enquiries = readData('enquiries.json');
  writeData(
    'enquiries.json',
    enquiries.filter(item => item.id !== req.params.id)
  );
  res.json({ success: true });
});

// Image upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowed.includes(ext) && file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed.'));
  }
});

// Admin: upload product image
app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select an image.' });
  }
  res.json({ image: '/uploads/' + req.file.filename });
});

// Admin: add product
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const { name, category, description, image } = req.body || {};

  if (!name || !category || !description || !image) {
    return res.status(400).json({ error: 'Please fill all product fields.' });
  }

  const products = readData('products.json');
  const product = {
    id: Date.now().toString(),
    name: String(name).trim(),
    category: String(category).trim(),
    description: String(description).trim(),
    image: String(image).trim()
  };

  products.unshift(product);
  writeData('products.json', products);
  res.json(product);
});

// Admin: edit product
app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const products = readData('products.json');
  const index = products.findIndex(item => item.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const allowedFields = ['name', 'category', 'description', 'image'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      products[index][field] = String(req.body[field]).trim();
    }
  }

  writeData('products.json', products);
  res.json(products[index]);
});

// Admin: delete product
app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const products = readData('products.json');
  writeData(
    'products.json',
    products.filter(item => item.id !== req.params.id)
  );
  res.json({ success: true });
});

// Open admin panel
app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

// Handle upload and other server errors
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: 'Image upload failed. Maximum size is 5 MB.' });
  }
  if (err) {
    return res.status(400).json({ error: err.message || 'Something went wrong.' });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`Devkishin Hydraulics running at http://localhost:${PORT}`);
});
