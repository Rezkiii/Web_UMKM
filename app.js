const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const flash = require('express-flash');
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes (defined later to avoid circular dependency)
let authRoutes, adminRoutes, umkmRoutes, productRoutes;

// Database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: '',
    password: '',
    database: ''
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL database:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Session configuration
app.use(session({
    secret: 'umkm-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

app.use(flash());

// Set EJS as template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Use express-ejs-layouts
app.use(expressLayouts);
app.set('layout', 'layout');

// Global variables for templates
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    next();
});

// File upload configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'sk' || file.fieldname === 'nib') {
            cb(null, 'uploads/documents/');
        } else if (file.fieldname === 'product_image') {
            cb(null, 'uploads/products/');
        } else {
            cb(null, 'uploads/');
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'sk' || file.fieldname === 'nib') {
            // Allow documents (PDF, DOC, DOCX)
            const allowedTypes = /pdf|doc|docx|jpeg|jpg|png/;
            const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
            const mimetype = allowedTypes.test(file.mimetype);
            
            if (mimetype && extname) {
                return cb(null, true);
            } else {
                cb(new Error('Only PDF, DOC, DOCX, and image files are allowed for documents'));
            }
        } else if (file.fieldname === 'product_image') {
            // Allow images only
            const allowedTypes = /jpeg|jpg|png|gif/;
            const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
            const mimetype = allowedTypes.test(file.mimetype);
            
            if (mimetype && extname) {
                return cb(null, true);
            } else {
                cb(new Error('Only image files are allowed for products'));
            }
        }
    },
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Make db and upload available to routes
app.locals.db = db;
app.locals.upload = upload;

// Load and configure routes
authRoutes = require('./routes/auth');
adminRoutes = require('./routes/admin');
umkmRoutes = require('./routes/umkm');
productRoutes = require('./routes/products');

app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/umkm', umkmRoutes);
app.use('/products', productRoutes);

// Home route
app.get('/', (req, res) => {
    // Get all approved products for landing page
    const productsQuery = `
        SELECT p.*, u.nama_umkm, u.alamat as umkm_alamat
        FROM products p
        JOIN umkm u ON p.umkm_id = u.id
        WHERE u.status = 'approved' AND p.is_active = 1
        ORDER BY p.created_at DESC
        LIMIT 12
    `;
    
    // Get statistics
    const statsQuery = `
        SELECT
            (SELECT COUNT(*) FROM umkm WHERE status = 'approved') as totalUmkm,
            (SELECT COUNT(*) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.is_active = 1) as totalProducts,
            (SELECT COALESCE(SUM(p.stok), 0) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.is_active = 1) as totalStock
    `;
    
    db.query(productsQuery, (err, products) => {
        if (err) {
            console.error('Error fetching products:', err);
            return res.render('home', { products: [], stats: {} });
        }
        
        db.query(statsQuery, (err, statsResult) => {
            if (err) {
                console.error('Error fetching stats:', err);
                return res.render('home', { products, stats: {} });
            }
            
            const stats = statsResult[0] || { totalUmkm: 0, totalProducts: 0, totalStock: 0 };
            res.render('home', { products, stats });
        });
    });
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;