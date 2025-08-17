const express = require('express');
const router = express.Router();

// Product detail page
router.get('/:id', (req, res) => {
    const db = req.app.locals.db;
    const productId = req.params.id;

    // Get product details with UMKM info
    const productQuery = `
        SELECT p.*, u.nama_umkm, u.alamat, u.nomor_telepon, u.email
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE p.id = ? AND p.is_active = 1 AND u.status = 'approved'
    `;

    db.query(productQuery, [productId], (err, productResults) => {
        if (err || productResults.length === 0) {
            req.flash('error', 'Product not found');
            return res.redirect('/');
        }

        const product = productResults[0];

        // Get recommendations (other products from different UMKM, excluding current product)
        const recommendationQuery = `
            SELECT p.*, u.nama_umkm 
            FROM products p 
            JOIN umkm u ON p.umkm_id = u.id 
            WHERE p.id != ? AND p.is_active = 1 AND u.status = 'approved'
            ORDER BY RAND() 
            LIMIT 6
        `;

        db.query(recommendationQuery, [productId], (err, recommendations) => {
            if (err) {
                console.error('Error fetching recommendations:', err);
                recommendations = [];
            }

            res.render('products/detail', { 
                product, 
                recommendations: recommendations || [] 
            });
        });
    });
});

// UMKM store page - show all products from specific UMKM
router.get('/store/:umkmId', (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.params.umkmId;

    // Get UMKM info
    const umkmQuery = 'SELECT * FROM umkm WHERE id = ? AND status = "approved"';

    db.query(umkmQuery, [umkmId], (err, umkmResults) => {
        if (err || umkmResults.length === 0) {
            req.flash('error', 'Store not found');
            return res.redirect('/');
        }

        const umkm = umkmResults[0];

        // Get all products from this UMKM
        const productsQuery = `
            SELECT * FROM products 
            WHERE umkm_id = ? AND is_active = 1 
            ORDER BY created_at DESC
        `;

        db.query(productsQuery, [umkmId], (err, products) => {
            if (err) {
                console.error('Error fetching store products:', err);
                products = [];
            }

            res.render('products/store', { 
                umkm, 
                products: products || [] 
            });
        });
    });
});

// Search products
router.get('/search', (req, res) => {
    const db = req.app.locals.db;
    const searchTerm = req.query.q || '';
    const page = parseInt(req.query.page) || 1;
    const limit = 12;
    const offset = (page - 1) * limit;

    if (!searchTerm.trim()) {
        return res.redirect('/');
    }

    // Search products by name or description
    const searchQuery = `
        SELECT p.*, u.nama_umkm, u.alamat as umkm_alamat 
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE (p.nama_produk LIKE ? OR p.deskripsi LIKE ? OR u.nama_umkm LIKE ?)
        AND p.is_active = 1 AND u.status = 'approved'
        ORDER BY p.created_at DESC 
        LIMIT ? OFFSET ?
    `;

    // Count total results for pagination
    const countQuery = `
        SELECT COUNT(*) as total
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE (p.nama_produk LIKE ? OR p.deskripsi LIKE ? OR u.nama_umkm LIKE ?)
        AND p.is_active = 1 AND u.status = 'approved'
    `;

    const searchPattern = `%${searchTerm}%`;

    db.query(countQuery, [searchPattern, searchPattern, searchPattern], (err, countResult) => {
        if (err) {
            console.error('Error counting search results:', err);
            return res.render('products/search', { 
                products: [], 
                searchTerm, 
                pagination: { currentPage: 1, totalPages: 0, hasNext: false, hasPrev: false }
            });
        }

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        db.query(searchQuery, [searchPattern, searchPattern, searchPattern, limit, offset], (err, products) => {
            if (err) {
                console.error('Error searching products:', err);
                products = [];
            }

            const pagination = {
                currentPage: page,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
                total
            };

            res.render('products/search', { 
                products: products || [], 
                searchTerm,
                pagination
            });
        });
    });
});

// Category/filter products (optional feature)
router.get('/category/:category', (req, res) => {
    const db = req.app.locals.db;
    const category = req.params.category;
    const page = parseInt(req.query.page) || 1;
    const limit = 12;
    const offset = (page - 1) * limit;

    // For now, we'll filter by satuan (unit) as a simple category system
    const categoryQuery = `
        SELECT p.*, u.nama_umkm, u.alamat as umkm_alamat 
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE p.satuan LIKE ? AND p.is_active = 1 AND u.status = 'approved'
        ORDER BY p.created_at DESC 
        LIMIT ? OFFSET ?
    `;

    const countQuery = `
        SELECT COUNT(*) as total
        FROM products p 
        JOIN umkm u ON p.umkm_id = u.id 
        WHERE p.satuan LIKE ? AND p.is_active = 1 AND u.status = 'approved'
    `;

    const categoryPattern = `%${category}%`;

    db.query(countQuery, [categoryPattern], (err, countResult) => {
        if (err) {
            console.error('Error counting category results:', err);
            return res.render('products/category', { 
                products: [], 
                category, 
                pagination: { currentPage: 1, totalPages: 0, hasNext: false, hasPrev: false }
            });
        }

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        db.query(categoryQuery, [categoryPattern, limit, offset], (err, products) => {
            if (err) {
                console.error('Error fetching category products:', err);
                products = [];
            }

            const pagination = {
                currentPage: page,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
                total
            };

            res.render('products/category', { 
                products: products || [], 
                category,
                pagination
            });
        });
    });
});

module.exports = router;