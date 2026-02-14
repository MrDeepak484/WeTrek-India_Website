const express = require('express');
const router = express.Router();
const db = require('../models');
const nodemailer = require('nodemailer');
const { Op } = require('sequelize');
const multer = require('multer');
const path = require('path');
const fs = require('fs');


// Email Transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Multer Configuration for Profile Picture Upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = 'public/uploads/profiles';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'profile-' + req.session.user.id + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|gif/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Only image files are allowed!'));
    }
});

// New route for package details page
router.get('/package/:id', async (req, res) => {
    try {
        const packageId = req.params.id;
        const pkg = await db.Package.findByPk(packageId);

        if (!pkg) {
            return res.status(404).send('Package not found');
        }

        if (pkg.inclusions && typeof pkg.inclusions === 'string') {
            try {
                pkg.inclusions = JSON.parse(pkg.inclusions);
            } catch (e) {
                console.error('Error parsing inclusions JSON:', e);
                pkg.inclusions = {};
            }
        }

        res.render('package_details', { package: pkg, user: req.session.user });
    } catch (error) {
        console.error('Error fetching package details:', error);
        res.status(500).send('Server Error');
    }
});

// Booking Success Page - Shows QR code after payment
router.get('/booking-success', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login/user');
    }

    try {
        const packageId = req.query.packageId;
        
        if (!packageId) {
            return res.status(400).send('Package ID is required');
        }

        // Get the most recent booking for this user and package
        const booking = await db.Booking.findOne({
            where: {
                userId: req.session.user.id,
                packageId: parseInt(packageId, 10)
            },
            include: [{
                model: db.Package,
                required: false // Left join in case package was deleted
            }],
            order: [['booking_date', 'DESC']]
        });

        if (!booking) {
            return res.status(404).send('Booking not found. Please try booking again.');
        }

        // Generate QR code for the booking
        const QRCode = require('qrcode');
        const packageTitle = booking.Package ? booking.Package.title : booking.package_title;
        const qrData = `Booking ID: ${booking.id}\nPackage: ${packageTitle}\nUser: ${req.session.user.email}\nDate: ${new Date(booking.booking_date).toLocaleDateString()}`;
        const qrCodeUrl = await QRCode.toDataURL(qrData);

        res.render('booking_success', {
            user: req.session.user,
            pkg: booking.Package || { title: booking.package_title || 'Package' },
            qrCodeUrl: qrCodeUrl
        });
    } catch (error) {
        console.error('Error loading booking success:', error);
        res.status(500).send('Server Error: ' + error.message);
    }
});



// Home Page
router.get('/', async (req, res) => {
    try {
        const packages = await db.Package.findAll({ order: [['id', 'DESC']] });
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.render('index', { packages, user: req.session.user });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Login/Register Page
router.get('/login/user', (req, res) => {
    try {
        const mode = req.query.mode || 'login';
        res.render('user_login', { error: null, success: null, mode });
    } catch (error) {
        console.error('Error rendering user_login:', error);
        res.status(500).send(`Error: ${error.message}`);
    }
});

// Register - Step 1: Send OTP
router.post('/register/send-otp', async (req, res) => {
    const { username, email, phone, password } = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(new Date().getTime() + 10 * 60000); // 10 mins

    try {
        // Check if email or phone already exists
        const existingUser = await db.User.findOne({
            where: {
                [Op.or]: [{ email }, { phone }]
            }
        });

        if (existingUser) {
            let errorMsg = 'User with this ';
            if (existingUser.email === email) {
                errorMsg += 'email';
            }
            if (existingUser.phone === phone) {
                if (existingUser.email === email) {
                    errorMsg += ' and phone number';
                } else {
                    errorMsg += 'phone number';
                }
            }
            errorMsg += ' already exists.';
            return res.render('user_login', { error: errorMsg, success: null, mode: 'register' });
        }

        // Store registration data in session temporarily (or use a temp table, but session is easier for now)
        // NOTE: In a real app, don't store plain password in session. Hash it here or later.
        // We'll hash it before saving to DB.
        req.session.tempUser = { username, email, phone, password, otp, otp_expires: expires };

        // Send Email
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Verify your We Trek India Account',
            text: `Your verification OTP is ${otp}. It expires in 10 minutes.`
        };

        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.log(error);
                return res.render('user_login', { error: 'Failed to send email', success: null, mode: 'register' });
            }
            res.render('user_login', { error: null, success: 'OTP sent to your email.', mode: 'verify-otp' });
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Register - Step 2: Verify OTP & Create User
router.post('/register/verify', async (req, res) => {
    const { otp } = req.body;
    const tempUser = req.session.tempUser;

    if (!tempUser || tempUser.otp !== otp || new Date() > new Date(tempUser.otp_expires)) {
        return res.render('user_login', { error: 'Invalid or expired OTP.', success: null, mode: 'verify-otp' });
    }

    try {
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(tempUser.password, 10);

        // Generate unique username from email (use email prefix + random number if needed)
        let username = tempUser.email.split('@')[0];

        // Check if username exists, if so, append timestamp
        const existingUsername = await db.User.findOne({ where: { username } });
        if (existingUsername) {
            username = `${username}_${Date.now()}`;
        }

        const user = await db.User.create({
            username: username,
            email: tempUser.email,
            phone: tempUser.phone,
            password: hashedPassword,
            name: tempUser.username, // Use the entered username as display name
            membership_tier: 'Silver'
        });

        req.session.user = user;
        req.session.tempUser = null; // Clear temp data

        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.redirect('/');
        });

    } catch (error) {
        console.error(error);
        res.render('user_login', { error: 'Registration failed.', success: null, mode: 'register' });
    }
});

// Login
router.post('/login/user', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await db.User.findOne({
            where: { email }
        });

        if (!user) {
            return res.render('user_login', { error: 'Invalid credentials.', success: null, mode: 'login' });
        }

        const bcrypt = require('bcryptjs');
        const isMatch = await bcrypt.compare(password, user.password);

        if (isMatch) {
            req.session.user = user;
            req.session.save((err) => {
                if (err) console.error('Session save error:', err);
                res.redirect('/');
            });
        } else {
            res.render('user_login', { error: 'Invalid credentials.', success: null, mode: 'login' });
        }

    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Booking
// Update phone number and send OTP
router.post('/profile/update-phone', async (req, res) => {
    const { phone } = req.body;
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60000); // 10 minutes
    // Store OTP info in session
    req.session.phoneOtp = { phone, otp, expires };
    // Send OTP via email
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: req.session.user.email,
        subject: 'Phone verification OTP',
        text: `Your OTP for phone verification is ${otp}. It expires in 10 minutes.`
    };
    try {
        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: 'OTP sent to your email' });
    } catch (error) {
        console.error('OTP email error:', error);
        res.json({ success: false, message: 'Failed to send OTP' });
    }
});

// Booking Route
router.post('/book/:packageId', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    const user = req.session.user;

    // Ensure phone number is present
    if (!user.phone) {
        return res.status(400).send('Phone number required');
    }

    try {
        console.log('Booking Request - User:', user.id, 'Package:', req.params.packageId);

        // Get package details
        const pkg = await db.Package.findByPk(req.params.packageId);
        if (!pkg) {
            return res.status(404).json({ success: false, message: 'Package not found' });
        }

        const bookingDate = new Date();
        const packageIdInt = parseInt(req.params.packageId, 10);

        // Create booking record with package details
        const booking = await db.Booking.create({
            userId: user.id,
            packageId: packageIdInt,
            status: 'Confirmed',
            booking_date: bookingDate,
            package_title: pkg.title,
            package_price: pkg.price
        });

        // Set membership_registered_at if this is first booking
        const userRecord = await db.User.findByPk(user.id);
        if (!userRecord.membership_registered_at) {
            await db.User.update(
                { membership_registered_at: bookingDate },
                { where: { id: user.id } }
            );
            req.session.user.membership_registered_at = bookingDate;
        }

        // Generate QR code
        const QRCode = require('qrcode');
        const qrData = `Booking ID: ${booking.id}\nPackage: ${pkg.title}\nUser: ${user.email}\nDate: ${bookingDate.toLocaleDateString()}`;
        const qrImageDataUrl = await QRCode.toDataURL(qrData);

        // Send email with booking details
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Your Booking Confirmation - We Trek India',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Booking Confirmed!</h2>
                    <p>Dear ${user.name},</p>
                    <p>Thank you for booking with We Trek India! Your booking has been confirmed.</p>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0;">Booking Details:</h3>
                        <p><strong>Package:</strong> ${pkg.title}</p>
                        <p><strong>Location:</strong> ${pkg.location}</p>
                        <p><strong>Duration:</strong> ${pkg.duration}</p>
                        <p><strong>Price:</strong> ₹${pkg.price}</p>
                        <p><strong>Booking Date:</strong> ${bookingDate.toLocaleDateString()}</p>
                        <p><strong>Booking ID:</strong> ${booking.id}</p>
                    </div>
                    <h3>Your QR Code:</h3>
                    <p>Please show this QR code at the venue:</p>
                    <img src="${qrImageDataUrl}" alt="Booking QR Code" style="max-width: 300px; display: block; margin: 20px 0;" />
                    <p style="color: #666; font-size: 14px;">We look forward to seeing you!</p>
                    <p style="color: #666; font-size: 14px;">- We Trek India Team</p>
                </div>
            `
        };

        transporter.sendMail(mailOptions, (err, info) => {
            if (err) console.error('Email error:', err);
        });

        res.json({
            success: true,
            message: `QR code has been sent to ${user.email}`,
            userEmail: user.email,
            qrCodeUrl: qrImageDataUrl
        });

    } catch (error) {
        console.error('Booking error:', error);
        res.status(500).json({ success: false, message: 'Booking Failed' });
    }
});

// Membership Subscription Route
router.post('/subscribe/:plan', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    const plan = req.params.plan; // Silver, Gold, Elite
    const user = req.session.user;

    try {
        const registrationDate = new Date();

        // Calculate membership expiry based on plan
        let expiryDate;
        if (plan === 'Silver') {
            expiryDate = new Date(registrationDate);
            expiryDate.setFullYear(expiryDate.getFullYear() + 2); // 2 years
        } else if (plan === 'Gold') {
            expiryDate = new Date(registrationDate);
            expiryDate.setFullYear(expiryDate.getFullYear() + 5); // 5 years
        } else if (plan === 'Elite') {
            expiryDate = new Date(registrationDate);
            expiryDate.setFullYear(expiryDate.getFullYear() + 100); // Lifetime
        }

        // Get current user data
        const userRecord = await db.User.findByPk(user.id);
        const updateData = {
            membership_tier: plan,
            membership_expiry: expiryDate
        };

        // Set membership_registered_at if not already set
        if (!userRecord.membership_registered_at) {
            updateData.membership_registered_at = registrationDate;
        }

        // Update user membership
        await db.User.update(updateData, { where: { id: user.id } });

        // Update session user
        req.session.user.membership_tier = plan;
        req.session.user.membership_expiry = expiryDate;
        if (!req.session.user.membership_registered_at) {
            req.session.user.membership_registered_at = registrationDate;
        }

        // Generate QR Code for Membership
        const QRCode = require('qrcode');
        const qrData = `Membership: ${plan}\nUser: ${user.name}\nEmail: ${user.email}\nValid Until: ${plan === 'Elite' ? 'Lifetime' : expiryDate.toLocaleDateString()}`;
        const qrImageDataUrl = await QRCode.toDataURL(qrData);

        // Send Email with membership details
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: `Welcome to ${plan} Membership - We Trek India`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Welcome to ${plan} Membership!</h2>
                    <p>Dear ${user.name},</p>
                    <p>Congratulations! You are now a proud ${plan} member of We Trek India.</p>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0;">Membership Details:</h3>
                        <p><strong>Plan:</strong> ${plan}</p>
                        <p><strong>Registration Date:</strong> ${registrationDate.toLocaleDateString()}</p>
                        <p><strong>Valid Until:</strong> ${plan === 'Elite' ? 'Lifetime' : expiryDate.toLocaleDateString()}</p>
                    </div>
                    <h3>Your Membership QR Code:</h3>
                    <p>Show this QR code to enjoy your membership benefits:</p>
                    <img src="${qrImageDataUrl}" alt="Membership QR Code" style="max-width: 300px; display: block; margin: 20px 0;" />
                    <p style="color: #666; font-size: 14px;">Thank you for being part of the We Trek India family!</p>
                    <p style="color: #666; font-size: 14px;">- We Trek India Team</p>
                </div>
            `
        };

        transporter.sendMail(mailOptions, (err, info) => {
            if (err) console.error('Email error:', err);
        });

        res.json({
            success: true,
            message: `QR code has been sent to ${user.email}`,
            userEmail: user.email
        });

    } catch (error) {
        console.error('Subscription error:', error);
        res.status(500).json({ success: false, message: 'Subscription Failed' });
    }
});

// Profile Page
router.get('/profile', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login/user');
    }

    try {
        // Get fresh user data
        const user = await db.User.findByPk(req.session.user.id);

        // Get user's bookings with package details
        const bookings = await db.Booking.findAll({
            where: { userId: user.id },
            include: [{
                model: db.Package,
                attributes: ['title', 'location', 'duration', 'price']
            }],
            order: [['booking_date', 'DESC']]
        });

        res.render('profile', { user, bookings });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).send('Error loading profile');
    }
});

// Upload Profile Picture
router.post('/profile/upload-picture', upload.single('profilePicture'), async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }

        // Delete old profile picture if exists
        const user = await db.User.findByPk(req.session.user.id);
        if (user.profile_picture) {
            const oldPath = path.join('public/uploads/profiles', user.profile_picture);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        // Update user with new profile picture filename
        const filename = req.file.filename;
        await db.User.update(
            { profile_picture: filename },
            { where: { id: req.session.user.id } }
        );

        req.session.user.profile_picture = filename;

        res.json({
            success: true,
            message: 'Profile picture updated successfully',
            filename: filename,
            url: `/uploads/profiles/${filename}`
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ success: false, message: 'Upload failed' });
    }
});

// Delete Profile Picture
router.delete('/profile/delete-picture', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    try {
        const user = await db.User.findByPk(req.session.user.id);

        if (user.profile_picture) {
            const filePath = path.join('public/uploads/profiles', user.profile_picture);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            await db.User.update(
                { profile_picture: null },
                { where: { id: req.session.user.id } }
            );

            req.session.user.profile_picture = null;
        }

        res.json({ success: true, message: 'Profile picture deleted successfully' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ success: false, message: 'Delete failed' });
    }
});

// Send OTP for Password Change
router.post('/profile/send-password-otp', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    try {
        const user = await db.User.findByPk(req.session.user.id);

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = new Date(Date.now() + 10 * 60000); // 10 minutes

        // Store OTP in database
        await db.User.update(
            { otp: otp, otp_expires: expires },
            { where: { id: user.id } }
        );

        // Send OTP via email
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Password Change OTP - We Trek India',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Password Change Request</h2>
                    <p>Dear ${user.name},</p>
                    <p>You have requested to change your password. Please use the following OTP to verify:</p>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                        <h1 style="color: #0e94c9; margin: 0; letter-spacing: 5px;">${otp}</h1>
                    </div>
                    <p>This OTP will expire in 10 minutes.</p>
                    <p style="color: #e74c3c;">If you did not request this change, please ignore this email or contact support.</p>
                    <p style="color: #666; font-size: 14px;">- We Trek India Team</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: 'OTP sent to your email' });
    } catch (error) {
        console.error('Send OTP error:', error);
        res.status(500).json({ success: false, message: 'Failed to send OTP' });
    }
});

// Update Profile (Name and Phone)
router.post('/profile/update', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    try {
        const { name, phone } = req.body;
        const userId = req.session.user.id;

        const updateData = {};
        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;

        await db.User.update(updateData, { where: { id: userId } });

        // Update session
        if (name) req.session.user.name = name;
        if (phone) req.session.user.phone = phone;

        res.json({ success: true, message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ success: false, message: 'Failed to update profile' });
    }
});

// Verify OTP and Change Password
router.post('/profile/change-password', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    try {
        const { otp, newPassword } = req.body;
        const user = await db.User.findByPk(req.session.user.id);

        // Verify OTP
        if (!user.otp || user.otp !== otp || new Date() > new Date(user.otp_expires)) {
            return res.json({ success: false, message: 'Invalid or expired OTP' });
        }

        // Hash new password
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password and clear OTP
        await db.User.update(
            {
                password: hashedPassword,
                otp: null,
                otp_expires: null
            },
            { where: { id: user.id } }
        );

        res.json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ success: false, message: 'Failed to change password' });
    }
});

// Logout
router.get('/logout/user', (req, res) => {
    req.session.user = null;
    req.session.save((err) => {
        if (err) console.error('Session save error:', err);
        res.redirect('/');
    });
});

module.exports = router;
