const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

// Get database from app.locals
const getDb = () => require('../app').locals.db;

// Login page
router.get('/login', (req, res) => {
    res.render('auth/login');
});

// Login process
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const db = req.app.locals.db;

    try {
        // First, try to find user in admin table
        db.query('SELECT * FROM admin WHERE username = ?', [username], async (err, adminResults) => {
            if (err) {
                req.flash('error', 'Database error');
                return res.redirect('/auth/login');
            }

            if (adminResults.length > 0) {
                // Found in admin table
                const admin = adminResults[0];
                const isMatch = await bcrypt.compare(password, admin.password);

                if (!isMatch) {
                    req.flash('error', 'Invalid credentials');
                    return res.redirect('/auth/login');
                }

                req.session.user = {
                    id: admin.id,
                    username: admin.username,
                    email: admin.email,
                    role: 'admin'
                };

                req.flash('success', 'Login successful');
                return res.redirect('/admin/dashboard');
            }

            // If not found in admin, try UMKM table
            db.query('SELECT * FROM umkm WHERE username = ?', [username], async (err, umkmResults) => {
                if (err) {
                    req.flash('error', 'Database error');
                    return res.redirect('/auth/login');
                }

                if (umkmResults.length === 0) {
                    req.flash('error', 'Invalid credentials');
                    return res.redirect('/auth/login');
                }

                const umkm = umkmResults[0];
                
                // Check if account is approved
                if (umkm.status !== 'approved') {
                    req.flash('error', 'Account not yet approved by admin');
                    return res.redirect('/auth/login');
                }

                const isMatch = await bcrypt.compare(password, umkm.password);

                if (!isMatch) {
                    req.flash('error', 'Invalid credentials');
                    return res.redirect('/auth/login');
                }

                req.session.user = {
                    id: umkm.id,
                    username: umkm.username,
                    nama_umkm: umkm.nama_umkm,
                    email: umkm.email,
                    role: 'umkm'
                };

                req.flash('success', 'Login successful');
                res.redirect('/umkm/dashboard');
            });
        });
    } catch (error) {
        console.error('Login error:', error);
        req.flash('error', 'Server error');
        res.redirect('/auth/login');
    }
});

// Register page
router.get('/register', (req, res) => {
    res.render('auth/register');
});

// Register process
router.post('/register', async (req, res) => {
    const upload = req.app.locals.upload;
    
    upload.fields([
        { name: 'sk', maxCount: 1 },
        { name: 'nib', maxCount: 1 }
    ])(req, res, async (err) => {
        if (err) {
            req.flash('error', err.message);
            return res.redirect('/auth/register');
        }

        const {
            nama_umkm,
            alamat,
            email,
            nomor_telepon,
            username,
            password,
            confirm_password
        } = req.body;

        // Validation
        if (password !== confirm_password) {
            req.flash('error', 'Passwords do not match');
            return res.redirect('/auth/register');
        }

        if (!req.files || !req.files.sk || !req.files.nib) {
            req.flash('error', 'SK and NIB files are required');
            return res.redirect('/auth/register');
        }

        const db = req.app.locals.db;

        try {
            // Check if username or email already exists
            db.query('SELECT * FROM umkm WHERE username = ? OR email = ?', [username, email], async (err, results) => {
                if (err) {
                    req.flash('error', 'Database error');
                    return res.redirect('/auth/register');
                }

                if (results.length > 0) {
                    req.flash('error', 'Username or email already exists');
                    return res.redirect('/auth/register');
                }

                // Hash password
                const hashedPassword = await bcrypt.hash(password, 10);

                // Insert new UMKM
                const insertQuery = `
                    INSERT INTO umkm (nama_umkm, alamat, email, nomor_telepon, sk_file, nib_file, username, password) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `;

                const values = [
                    nama_umkm,
                    alamat,
                    email,
                    nomor_telepon,
                    req.files.sk[0].filename,
                    req.files.nib[0].filename,
                    username,
                    hashedPassword
                ];

                db.query(insertQuery, values, (err, result) => {
                    if (err) {
                        console.error('Registration error:', err);
                        req.flash('error', 'Registration failed');
                        return res.redirect('/auth/register');
                    }

                    req.flash('success', 'Registration successful! Please wait for admin approval.');
                    res.redirect('/auth/login');
                });
            });
        } catch (error) {
            console.error('Registration error:', error);
            req.flash('error', 'Server error');
            res.redirect('/auth/register');
        }
    });
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
        }
        res.redirect('/');
    });
});

module.exports = router;