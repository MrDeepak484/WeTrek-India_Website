const express = require('express');
const router = express.Router();
const db = require('../models');
const multer = require('multer');
const path = require('path');
const { generateDOCXReport } = require('../utils/docxGenerator');

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname)); // Append extension
  }
});

const upload = multer({ storage: storage });

// Middleware to check if admin
const isAdmin = (req, res, next) => {
  if (req.session.isAdmin) {
    next();
  } else {
    res.redirect('/admin/login');
  }
};

// Redirect /admin to /admin/login
router.get('/', (req, res) => {
  res.redirect('/admin/login');
});

// Admin Login Page
router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// Admin Login Logic
router.post('/login', (req, res) => {
  console.log('Admin login attempt:', req.body);
  const { username, password } = req.body;
  if (username === 'Veera' && password === 'Veera@2025') {
    console.log('Credentials valid, setting session...');
    req.session.isAdmin = true;
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.status(500).send('Session error');
      }
      console.log('Session saved, redirecting to dashboard...');
      res.redirect('/admin/dashboard');
    });
  } else {
    console.log('Invalid credentials');
    res.render('login', { error: 'Invalid credentials' });
  }
});

// Admin Dashboard
router.get('/dashboard', isAdmin, async (req, res) => {
  try {
    const userCount = await db.User.count();
    const bookingCount = await db.Booking.count();
    const confirmedBookings = await db.Booking.findAll({
      where: { status: 'Confirmed' },
      include: [{ model: db.Package }]
    });

    let revenue = 0;
    confirmedBookings.forEach(booking => {
      if (booking.Package) {
        revenue += booking.Package.price;
      }
    });

    const packages = await db.Package.findAll({ order: [['id', 'DESC']] });
    const bookings = await db.Booking.findAll({
      include: [
        { model: db.User, attributes: ['name', 'email'] },
        { model: db.Package, attributes: ['title', 'location', 'price'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    const users = await db.User.findAll();

    res.render('admin/dashboard', {
      userCount,
      bookingCount,
      revenue,
      packages,
      bookings,
      users
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});



router.post('/add-package', isAdmin, upload.single('image'), async (req, res) => {
  try {
    console.log('Received package data:', req.body);
    console.log('Received file:', req.file);

    const {
      title,
      category,
      price,
      suitable_for,
      start_date,
      end_date,
      difficulty,
      location,
      description,
      nights,
      duration
    } = req.body;

    const packageData = {
      title,
      category,
      price: parseInt(price, 10),
      suitable_for,
      start_date: start_date || null,
      end_date: end_date || null,
      difficulty,
      location,
      description,
      nights: parseInt(nights, 10) || 0,
      duration,
      image_url: req.file ? `/uploads/${req.file.filename}` : null,
      inclusions: {
        stay: req.body.inclusions_stay,
        food: req.body.inclusions_food,
        riding_experience: req.body.inclusions_riding_experience,
        fuel: req.body.inclusions_fuel,
        guide_support: req.body.inclusions_guide_support
      }
    };
    console.log('Constructed inclusions:', packageData.inclusions);
    console.log('Constructed inclusions:', packageData.inclusions);

    const newPackage = await db.Package.create(packageData);
    console.log('Package created successfully:', newPackage.id);
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Error creating package:', error);
    console.error('Error details:', error.message);
    console.error('Request body:', req.body);
    res.status(500).send(`Error creating package: ${error.message}`);
  }
});

router.get('/edit-package/:id', isAdmin, async (req, res) => {
  try {
    const pkg = await db.Package.findByPk(req.params.id);
    if (!pkg) {
      return res.status(404).send('Package not found');
    }
    if (pkg.inclusions) {
      if (typeof pkg.inclusions === 'string') {
        try {
          console.log('Parsing inclusions string:', pkg.inclusions);
          pkg.inclusions = JSON.parse(pkg.inclusions);
        } catch (e) {
          console.error('Error parsing inclusions JSON:', e);
          pkg.inclusions = {};
        }
      } else {
        console.log('Inclusions is already an object:', pkg.inclusions);
      }
    } else {
      pkg.inclusions = {};
    }
    res.render('admin/edit_package', { package: pkg });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error fetching package');
  }
});

router.post('/edit-package/:id', isAdmin, upload.single('image'), async (req, res) => {
  try {
    const fs = require('fs');
    const logPath = path.join(process.cwd(), 'debug_log.txt');

    // Log request body
    const logData = `\n[${new Date().toISOString()}] Edit Package Request Body: ${JSON.stringify(req.body, null, 2)}\n`;
    fs.appendFileSync(logPath, logData);

    const pkg = await db.Package.findByPk(req.params.id);
    if (!pkg) {
      return res.status(404).send('Package not found');
    }

    const {
      title,
      category,
      price,
      suitable_for,
      start_date,
      end_date,
      difficulty,
      location,
      description,
      nights,
      duration,
      image_url
    } = req.body;

    const updateData = {
      title,
      category,
      price: parseInt(price, 10),
      suitable_for,
      start_date: start_date || null,
      end_date: end_date || null,
      difficulty,
      location,
      description,
      nights: parseInt(nights, 10) || 0,

      duration,
      inclusions: {
        stay: req.body.inclusions_stay,
        food: req.body.inclusions_food,
        riding_experience: req.body.inclusions_riding_experience,
        fuel: req.body.inclusions_fuel,
        guide_support: req.body.inclusions_guide_support
      }
    };
    console.log('Update data inclusions:', updateData.inclusions);

    if (req.file) {
      updateData.image_url = `/uploads/${req.file.filename}`;
    } else if (image_url) {
      updateData.image_url = image_url;
    }

    await db.Package.update(updateData, { where: { id: req.params.id } });
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error updating package');
  }
});

// Delete Package
router.get('/delete-package/:id', isAdmin, async (req, res) => {
  try {
    await db.Package.destroy({ where: { id: req.params.id } });
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting package');
  }
});

// Approve Booking
router.post('/bookings/approve/:id', isAdmin, async (req, res) => {
  try {
    await db.Booking.update({ status: 'Confirmed' }, { where: { id: req.params.id } });
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error approving booking');
  }
});

// Reports Page
router.get('/reports', isAdmin, (req, res) => {
  res.render('admin/reports');
});

// Trekking Reports
router.get('/reports/trekking', isAdmin, async (req, res) => {
  try {
    const packages = await db.Package.findAll({
      where: { category: 'Trekking' },
      order: [['id', 'DESC']]
    });
    res.render('admin/trekking-report', { packages, reportTitle: 'Trekking Report' });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// Biking Reports
router.get('/reports/biking', isAdmin, async (req, res) => {
  try {
    const packages = await db.Package.findAll({
      where: { category: 'Biking' },
      order: [['id', 'DESC']]
    });
    res.render('admin/biking-report', { packages, reportTitle: 'Biking Report' });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// Tourism Reports
router.get('/reports/tourism', isAdmin, async (req, res) => {
  try {
    const packages = await db.Package.findAll({
      where: { category: 'Tourism' },
      order: [['id', 'DESC']]
    });
    res.render('admin/tourism-report', { packages, reportTitle: 'Tourism Report' });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// Package Bookings Reports
router.get('/reports/:category/:packageId', isAdmin, async (req, res) => {
  try {
    const { category, packageId } = req.params;
    const pkg = await db.Package.findOne({
      where: { id: packageId, category: category.charAt(0).toUpperCase() + category.slice(1) }
    });
    if (!pkg) {
      return res.status(404).send('Package not found');
    }
    const bookings = await db.Booking.findAll({
      where: { packageId },
      include: [{ model: db.User, attributes: ['name', 'email', 'phone'] }]
    });
    res.render('admin/package-bookings', { package: pkg, bookings, category });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// View Report (HTML)
router.get('/reports/:category/:packageId/:bookingId/view', isAdmin, async (req, res) => {
  try {
    const { category, packageId, bookingId } = req.params;
    const booking = await db.Booking.findOne({
      where: { id: bookingId, packageId },
      include: [
        { model: db.User, attributes: ['name', 'email', 'phone'] },
        { model: db.Package }
      ]
    });
    if (!booking) {
      return res.status(404).send('Booking not found');
    }
    // Calculate total bookings and revenue for the package
    const totalBookings = await db.Booking.count({ where: { packageId } });
    const confirmedBookings = await db.Booking.findAll({
      where: { packageId, status: 'Confirmed' },
      include: [{ model: db.Package }]
    });
    const totalRevenue = confirmedBookings.reduce((sum, b) => {
      const price = b.Package && b.Package.price ? parseFloat(b.Package.price) : 0;
      return sum + (isNaN(price) ? 0 : price);
    }, 0);

    res.render('admin/report-detail', {
      user: booking.User,
      booking,
      package: booking.Package,
      category,
      totalBookings,
      totalRevenue
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// Download DOCX Report
router.get('/reports/:category/:packageId/:bookingId/download', async (req, res) => {
  try {
    const { category, packageId, bookingId } = req.params;
    const booking = await db.Booking.findOne({
      where: { id: bookingId, packageId },
      include: [
        { model: db.User, attributes: ['name', 'email', 'phone'] },
        { model: db.Package }
      ]
    });
    if (!booking) {
      return res.status(404).send('Booking not found');
    }
    const docxBuffer = await generateDOCXReport(booking);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const filename = (booking.User?.name || 'Unknown') + '-' + (booking.Package?.title || 'Unknown') + '-Report.docx';
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
    res.send(docxBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).send(`Server Error: ${error.message}`);
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('Session destroy error:', err);
    res.redirect('/admin/login');
  });
});

module.exports = router;
