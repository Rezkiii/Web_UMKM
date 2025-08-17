const express = require('express');
const router = express.Router();

// Middleware to check admin authentication
const requireAdmin = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        req.flash('error', 'Access denied. Admin login required.');
        return res.redirect('/auth/login');
    }
    next();
};

// Admin dashboard
router.get('/dashboard', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    
    // Get pending UMKM registrations
    const pendingQuery = 'SELECT * FROM umkm WHERE status = "pending" ORDER BY created_at DESC';
    
    // Get all statistics in one query
    const statsQuery = `
        SELECT
            (SELECT COUNT(*) FROM umkm WHERE status = 'approved') as approved,
            (SELECT COUNT(*) FROM umkm WHERE status = 'denied') as denied,
            (SELECT COUNT(*) FROM umkm WHERE status = 'pending') as pending,
            (SELECT COUNT(*) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.is_active = 1) as totalProducts,
            (SELECT COUNT(*) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.is_active = 0) as inactiveProducts,
            (SELECT COUNT(*) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.stok < 10 AND p.is_active = 1) as lowStock,
            (SELECT COUNT(*) FROM products p JOIN umkm u ON p.umkm_id = u.id WHERE u.status = 'approved' AND p.stok = 0) as outOfStock
    `;

    db.query(pendingQuery, (err, pendingUmkm) => {
        if (err) {
            console.error('Error fetching pending UMKM:', err);
            return res.render('admin/dashboard', {
                pendingUmkm: [],
                stats: { approved: 0, denied: 0, pending: 0, totalProducts: 0, inactiveProducts: 0, lowStock: 0, outOfStock: 0 }
            });
        }

        db.query(statsQuery, (err, statsResult) => {
            if (err) {
                console.error('Error fetching stats:', err);
                return res.render('admin/dashboard', {
                    pendingUmkm,
                    stats: { approved: 0, denied: 0, pending: 0, totalProducts: 0, inactiveProducts: 0, lowStock: 0, outOfStock: 0 }
                });
            }

            const stats = statsResult[0] || { approved: 0, denied: 0, pending: 0, totalProducts: 0, inactiveProducts: 0, lowStock: 0, outOfStock: 0 };
            res.render('admin/dashboard', {
                pendingUmkm,
                stats
            });
        });
    });
});

// View UMKM details
router.get('/umkm/:id', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.params.id;

    db.query('SELECT * FROM umkm WHERE id = ?', [umkmId], (err, results) => {
        if (err || results.length === 0) {
            req.flash('error', 'UMKM not found');
            return res.redirect('/admin/dashboard');
        }

        res.render('admin/umkm-detail', { umkm: results[0] });
    });
});

// Approve UMKM
router.post('/umkm/:id/approve', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.params.id;
    const adminId = req.session.user.id;
    const { admin_notes } = req.body;

    const query = `
        UPDATE umkm 
        SET status = 'approved', 
            validated_by = ?, 
            validated_at = NOW(),
            admin_notes = ?
        WHERE id = ?
    `;

    db.query(query, [adminId, admin_notes || '', umkmId], (err, result) => {
        if (err) {
            console.error('Error approving UMKM:', err);
            req.flash('error', 'Error approving UMKM');
        } else {
            req.flash('success', 'UMKM approved successfully');
        }
        res.redirect('/admin/dashboard');
    });
});

// Deny UMKM
router.post('/umkm/:id/deny', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.params.id;
    const adminId = req.session.user.id;
    const { admin_notes } = req.body;

    const query = `
        UPDATE umkm 
        SET status = 'denied', 
            validated_by = ?, 
            validated_at = NOW(),
            admin_notes = ?
        WHERE id = ?
    `;

    db.query(query, [adminId, admin_notes || 'Application denied', umkmId], (err, result) => {
        if (err) {
            console.error('Error denying UMKM:', err);
            req.flash('error', 'Error denying UMKM');
        } else {
            req.flash('success', 'UMKM application denied');
        }
        res.redirect('/admin/dashboard');
    });
});

// View all approved UMKM
router.get('/umkm-list', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    
    const query = `
        SELECT u.*, 
               COUNT(p.id) as total_products,
               a.username as validated_by_username
        FROM umkm u 
        LEFT JOIN products p ON u.id = p.umkm_id 
        LEFT JOIN admin a ON u.validated_by = a.id
        WHERE u.status = 'approved'
        GROUP BY u.id 
        ORDER BY u.validated_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching UMKM list:', err);
            return res.render('admin/umkm-list', { umkmList: [] });
        }

        res.render('admin/umkm-list', { umkmList: results });
    });
});

// View all products
router.get('/products', requireAdmin, (req, res) => {
    const db = req.app.locals.db;
    
    const query = `
        SELECT p.*, u.nama_umkm, u.alamat as umkm_alamat
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE u.status = 'approved'
        ORDER BY p.created_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching products:', err);
            return res.render('admin/products', { products: [] });
        }

        res.render('admin/products', { products: results });
    });
});

module.exports = router;