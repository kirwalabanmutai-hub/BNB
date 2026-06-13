const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// Ensure dirs exist
['data', 'uploads'].forEach(d => {
  const p = path.join(ROOT, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(ROOT));
app.use('/uploads', express.static(path.join(ROOT, 'uploads')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(ROOT, 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|jpg|png|gif|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Images only'));
  }
});

const dataFile = (f) => path.join(ROOT, 'data', f);
const read = (f) => {
  try { return JSON.parse(fs.readFileSync(dataFile(f), 'utf8')); }
  catch { return null; }
};
const write = (f, d) => fs.writeFileSync(dataFile(f), JSON.stringify(d, null, 2));

const DEFAULT_LISTINGS = [
  { id: 1, name: "Maple Garden Suite", location: "Nakuru Town Centre", area: "nakuru-town", type: "Entire Apartment", guests: 4, beds: 2, baths: 1, rating: 4.8, reviews: 47, priceNight: 3500, priceWeek: 21000, priceMonth: 70000, priceYear: 750000, image: "https://picsum.photos/seed/bnb1/800/600", images: ["https://picsum.photos/seed/bnb1/800/600","https://picsum.photos/seed/bnb1b/800/600","https://picsum.photos/seed/bnb1c/800/600"], amenities: ["WiFi","Kitchen","Parking","TV","AC"], description: "A beautifully designed apartment in the heart of Nakuru Town Centre. Enjoy modern amenities with stunning city views and easy access to all attractions.", featured: true, new: false, status: "active" },
  { id: 2, name: "Lakeview Villa", location: "Lake Nakuru Area", area: "lake-nakuru", type: "Entire Villa", guests: 8, beds: 4, baths: 3, rating: 4.9, reviews: 31, priceNight: 5500, priceWeek: 33000, priceMonth: 110000, priceYear: 1200000, image: "https://picsum.photos/seed/bnb2/800/600", images: ["https://picsum.photos/seed/bnb2/800/600","https://picsum.photos/seed/bnb2b/800/600","https://picsum.photos/seed/bnb2c/800/600"], amenities: ["WiFi","Pool","Kitchen","Parking","TV","AC","Garden"], description: "Stunning villa with panoramic lake views. Perfect for families and large groups seeking luxury accommodation near Lake Nakuru National Park.", featured: true, new: false, status: "active" },
  { id: 3, name: "Cozy Corner BnB", location: "Milimani Estate", area: "milimani", type: "Private Room", guests: 2, beds: 1, baths: 1, rating: 4.6, reviews: 89, priceNight: 2800, priceWeek: 16800, priceMonth: 56000, priceYear: 600000, image: "https://picsum.photos/seed/bnb3/800/600", images: ["https://picsum.photos/seed/bnb3/800/600","https://picsum.photos/seed/bnb3b/800/600"], amenities: ["WiFi","Kitchen","TV","AC"], description: "A cozy and comfortable private room in the upscale Milimani Estate. Ideal for couples or solo travellers.", featured: false, new: true, status: "active" },
  { id: 4, name: "Sunrise Ridge Retreat", location: "Bahati Hills", area: "bahati", type: "Entire House", guests: 6, beds: 3, baths: 2, rating: 4.7, reviews: 22, priceNight: 4200, priceWeek: 25200, priceMonth: 85000, priceYear: 900000, image: "https://picsum.photos/seed/bnb4/800/600", images: ["https://picsum.photos/seed/bnb4/800/600","https://picsum.photos/seed/bnb4b/800/600"], amenities: ["WiFi","Kitchen","Parking","TV","Garden","BBQ"], description: "Perched on the scenic Bahati Hills, this retreat offers breathtaking sunrise views and a tranquil escape from city life.", featured: false, new: false, status: "active" },
  { id: 5, name: "The Homestead", location: "Naivasha Road", area: "naivasha", type: "Entire House", guests: 5, beds: 3, baths: 2, rating: 4.5, reviews: 63, priceNight: 3800, priceWeek: 22800, priceMonth: 76000, priceYear: 820000, image: "https://picsum.photos/seed/bnb5/800/600", images: ["https://picsum.photos/seed/bnb5/800/600","https://picsum.photos/seed/bnb5b/800/600"], amenities: ["WiFi","Kitchen","Parking","TV","Garden"], description: "A charming homestead along the scenic Naivasha Road, surrounded by lush gardens and beautiful countryside.", featured: true, new: false, status: "active" },
  { id: 6, name: "Urban Studio", location: "CBD Nakuru", area: "cbd", type: "Studio", guests: 2, beds: 1, baths: 1, rating: 4.4, reviews: 115, priceNight: 2200, priceWeek: 13200, priceMonth: 44000, priceYear: 480000, image: "https://picsum.photos/seed/bnb6/800/600", images: ["https://picsum.photos/seed/bnb6/800/600","https://picsum.photos/seed/bnb6b/800/600"], amenities: ["WiFi","Kitchen","TV","AC"], description: "Modern urban studio in the heart of Nakuru CBD. Great for business travellers and short stays.", featured: false, new: false, status: "active" },
  { id: 7, name: "Green Hills Cottage", location: "Subukia Valley", area: "subukia", type: "Entire Cottage", guests: 4, beds: 2, baths: 1, rating: 4.8, reviews: 38, priceNight: 3000, priceWeek: 18000, priceMonth: 60000, priceYear: 650000, image: "https://picsum.photos/seed/bnb7/800/600", images: ["https://picsum.photos/seed/bnb7/800/600","https://picsum.photos/seed/bnb7b/800/600"], amenities: ["WiFi","Kitchen","Garden","BBQ","Fireplace"], description: "A rustic cottage nestled in the lush Subukia Valley. Enjoy cozy evenings by the fireplace and morning walks through the valley.", featured: false, new: true, status: "active" },
  { id: 8, name: "Lakeside Manor", location: "Lake Elementaita", area: "elementaita", type: "Entire Villa", guests: 10, beds: 5, baths: 4, rating: 5.0, reviews: 14, priceNight: 6000, priceWeek: 36000, priceMonth: 120000, priceYear: 1300000, image: "https://picsum.photos/seed/bnb8/800/600", images: ["https://picsum.photos/seed/bnb8/800/600","https://picsum.photos/seed/bnb8b/800/600","https://picsum.photos/seed/bnb8c/800/600"], amenities: ["WiFi","Pool","Kitchen","Parking","TV","AC","Garden","Lake View"], description: "An exclusive manor on the shores of Lake Elementaita. The ultimate luxury experience with private pool and stunning lake views.", featured: true, new: false, status: "active" }
];

const DEFAULT_CONTENT = {
  hero: { title: "Find Your Perfect Home Away From Home", subtitle: "Kenya's Trusted Real Estate Agency", ctaText: "Explore Properties", ctaLink: "listings.html", image: "" },
  stats: [
    { value: "320", suffix: "+", label: "Listings" },
    { value: "4800", suffix: "+", label: "Happy Guests" },
    { value: "18", suffix: "", label: "Locations" },
    { value: "98", suffix: "%", label: "Satisfaction" }
  ],
  testimonials: [
    { id: 1, name: "Sarah K.", role: "Verified Guest", text: "Incredible experience! The Lakeview Villa was even better than the photos. The team at Sakito Homes made everything seamless.", rating: 5, avatar: "" },
    { id: 2, name: "James M.", role: "Property Host", text: "Listing my property with Sakito Homes was the best decision. They handle everything professionally and my bookings increased 3x.", rating: 5, avatar: "" },
    { id: 3, name: "Amara N.", role: "Verified Guest", text: "Perfect for our family vacation. Clean, beautiful, exactly as described. Will definitely book again!", rating: 5, avatar: "" }
  ],
  contact: { phone: "+254726451414", email: "info@sakitohomes.co.ke", address: "Nakuru, Kenya", whatsapp: "254726451414" },
  site: { name: "Sakito Homes", tagline: "Kenya's Trusted Real Estate Agency", logo: "" }
};

if (!read('listings.json')) write('listings.json', DEFAULT_LISTINGS);
if (!read('content.json')) write('content.json', DEFAULT_CONTENT);
if (!read('bookings.json')) write('bookings.json', []);

// ===== Auth =====
const sessions = new Set();
let adminPassword = 'admin123';

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === adminPassword) {
    const token = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
    sessions.add(token);
    return res.json({ success: true, token });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

app.post('/api/auth/logout', (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  sessions.delete(token);
  res.json({ success: true });
});

app.post('/api/auth/change-password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (currentPassword !== adminPassword) return res.status(401).json({ error: 'Wrong current password' });
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  adminPassword = newPassword;
  res.json({ success: true });
});

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token || !sessions.has(token)) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

function normalizeItem(d) {
  return {
    ...d,
    guests: +d.guests || 1,
    beds: +d.beds || 1,
    baths: +d.baths || 1,
    priceNight: +d.priceNight || 0,
    priceWeek: +d.priceWeek || 0,
    priceMonth: +d.priceMonth || 0,
    priceYear: +d.priceYear || 0,
    rating: +d.rating || 4.5,
    reviews: +d.reviews || 0,
    featured: d.featured === true || d.featured === 'true',
    new: d.new === true || d.new === 'true',
    amenities: Array.isArray(d.amenities) ? d.amenities : (d.amenities ? d.amenities.split(',').map(s => s.trim()).filter(Boolean) : []),
    status: d.status || 'active'
  };
}

function nextId(arr) {
  return arr.length ? Math.max(...arr.map(i => i.id)) + 1 : 1;
}

function deepMerge(target, source) {
  const result = { ...target };
  for (const key in source) {
    if (source[key] !== null && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

// ===== Listings API =====
app.get('/api/listings', (req, res) => res.json(read('listings.json') || []));

app.get('/api/listings/:id', (req, res) => {
  const data = read('listings.json') || [];
  const item = data.find(l => l.id === +req.params.id);
  item ? res.json(item) : res.status(404).json({ error: 'Not found' });
});

app.post('/api/listings', auth, upload.array('images', 10), (req, res) => {
  const data = read('listings.json') || [];
  const body = req.body.data ? JSON.parse(req.body.data) : req.body;
  const imgs = (req.files || []).map(f => `/uploads/${f.filename}`);
  const allImgs = [...(Array.isArray(body.images) ? body.images : []), ...imgs];
  const item = normalizeItem({
    ...body,
    id: nextId(data),
    images: allImgs,
    image: body.image || allImgs[0] || `https://picsum.photos/seed/prop${Date.now()}/800/600`
  });
  data.push(item);
  write('listings.json', data);
  res.json(item);
});

app.put('/api/listings/:id', auth, upload.array('images', 10), (req, res) => {
  const data = read('listings.json') || [];
  const idx = data.findIndex(l => l.id === +req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  const body = req.body.data ? JSON.parse(req.body.data) : req.body;
  const newImgs = (req.files || []).map(f => `/uploads/${f.filename}`);
  const keepImgs = Array.isArray(body.keepImages) ? body.keepImages : (body.keepImages ? [body.keepImages] : (data[idx].images || []));
  const allImgs = [...keepImgs, ...newImgs];
  data[idx] = normalizeItem({
    ...data[idx],
    ...body,
    id: +req.params.id,
    images: allImgs,
    image: body.image || allImgs[0] || data[idx].image
  });
  write('listings.json', data);
  res.json(data[idx]);
});

app.delete('/api/listings/:id', auth, (req, res) => {
  const data = (read('listings.json') || []).filter(l => l.id !== +req.params.id);
  write('listings.json', data);
  res.json({ success: true });
});

// ===== Content API =====
app.get('/api/content', (req, res) => res.json(read('content.json') || {}));

app.put('/api/content', auth, upload.single('image'), (req, res) => {
  const existing = read('content.json') || {};
  const updates = req.body.data ? JSON.parse(req.body.data) : req.body;
  if (req.file) updates._lastUpload = `/uploads/${req.file.filename}`;
  const updated = deepMerge(existing, updates);
  write('content.json', updated);
  res.json({ success: true, data: updated });
});

// ===== Bookings API =====
app.get('/api/bookings', auth, (req, res) => res.json(read('bookings.json') || []));

app.post('/api/bookings', (req, res) => {
  const data = read('bookings.json') || [];
  const booking = { ...req.body, id: Date.now(), status: 'pending', createdAt: new Date().toISOString() };
  data.unshift(booking);
  write('bookings.json', data);
  res.json(booking);
});

app.put('/api/bookings/:id', auth, (req, res) => {
  const data = read('bookings.json') || [];
  const idx = data.findIndex(b => b.id === +req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  data[idx] = { ...data[idx], ...req.body };
  write('bookings.json', data);
  res.json(data[idx]);
});

app.delete('/api/bookings/:id', auth, (req, res) => {
  const data = (read('bookings.json') || []).filter(b => b.id !== +req.params.id);
  write('bookings.json', data);
  res.json({ success: true });
});

// ===== Media API =====
app.post('/api/upload', auth, upload.array('files', 20), (req, res) => {
  const urls = (req.files || []).map(f => `/uploads/${f.filename}`);
  res.json({ success: true, urls });
});

app.get('/api/images', auth, (req, res) => {
  try {
    const dir = path.join(ROOT, 'uploads');
    const files = fs.readdirSync(dir)
      .filter(f => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
      .map(f => {
        const stat = fs.statSync(path.join(dir, f));
        return { filename: f, url: `/uploads/${f}`, size: stat.size, createdAt: stat.mtime };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(files);
  } catch { res.json([]); }
});

app.delete('/api/images/:filename', auth, (req, res) => {
  const fp = path.join(ROOT, 'uploads', path.basename(req.params.filename));
  try {
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ===== Settings =====
app.put('/api/settings', auth, upload.single('logo'), (req, res) => {
  const existing = read('content.json') || {};
  const updates = req.body.data ? JSON.parse(req.body.data) : req.body;
  if (req.file) {
    if (!updates.site) updates.site = {};
    updates.site.logo = `/uploads/${req.file.filename}`;
  }
  const updated = deepMerge(existing, updates);
  write('content.json', updated);
  res.json({ success: true, data: updated });
});

app.get('/admin', (req, res) => res.redirect('/admin/'));
app.get('/admin/', (req, res) => res.sendFile(path.join(ROOT, 'admin', 'index.html')));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`\n✅  Sakito Homes is running!`);
  console.log(`🌐  Website:    http://localhost:${PORT}`);
  console.log(`🔧  Admin:      http://localhost:${PORT}/admin`);
  console.log(`👤  Login:      admin / admin123\n`);
});
