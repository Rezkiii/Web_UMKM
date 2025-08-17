const express = require('express');
const router = express.Router();

// Middleware to check UMKM authentication
const requireUmkm = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'umkm') {
        req.flash('error', 'Access denied. UMKM login required.');
        return res.redirect('/auth/login');
    }
    next();
};

// UMKM dashboard
router.get('/dashboard', requireUmkm, (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.session.user.id;

    // Get UMKM products and stats
    const productsQuery = 'SELECT * FROM products WHERE umkm_id = ? ORDER BY created_at DESC';
    const statsQuery = `
        SELECT
            COUNT(*) as total_products,
            SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_products,
            SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_products,
            SUM(CASE WHEN stok < 10 AND is_active = 1 THEN 1 ELSE 0 END) as low_stock_products,
            SUM(CASE WHEN stok = 0 THEN 1 ELSE 0 END) as out_of_stock_products,
            SUM(stok) as total_stock,
            AVG(harga) as avg_price,
            MIN(harga) as min_price,
            MAX(harga) as max_price
        FROM products
        WHERE umkm_id = ?
    `;

    db.query(productsQuery, [umkmId], (err, products) => {
        if (err) {
            console.error('Error fetching products:', err);
            return res.render('umkm/dashboard', { products: [], stats: {} });
        }

        db.query(statsQuery, [umkmId], (err, statsResult) => {
            if (err) {
                console.error('Error fetching stats:', err);
                return res.render('umkm/dashboard', { products, stats: {} });
            }

            const stats = statsResult[0] || {
                total_products: 0,
                active_products: 0,
                inactive_products: 0,
                low_stock_products: 0,
                out_of_stock_products: 0,
                total_stock: 0,
                avg_price: 0,
                min_price: 0,
                max_price: 0
            };
            res.render('umkm/dashboard', { products, stats });
        });
    });
});

// Add product form
router.get('/products/add', requireUmkm, (req, res) => {
    res.render('umkm/add-product');
});

// Add product process
router.post('/products/add', requireUmkm, (req, res) => {
    const upload = req.app.locals.upload;
    
    upload.single('product_image')(req, res, (err) => {
        if (err) {
            req.flash('error', err.message);
            return res.redirect('/umkm/products/add');
        }

        if (!req.file) {
            req.flash('error', 'Product image is required');
            return res.redirect('/umkm/products/add');
        }

        const {
            nama_produk,
            harga,
            satuan,
            stok,
            dikirim_dari,
            deskripsi
        } = req.body;

        const db = req.app.locals.db;
        const umkmId = req.session.user.id;

        const insertQuery = `
            INSERT INTO products (umkm_id, nama_produk, foto_produk, harga, satuan, stok, dikirim_dari, deskripsi) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            umkmId,
            nama_produk,
            req.file.filename,
            parseFloat(harga),
            satuan,
            parseInt(stok),
            dikirim_dari,
            deskripsi
        ];

        db.query(insertQuery, values, (err, result) => {
            if (err) {
                console.error('Error adding product:', err);
                req.flash('error', 'Failed to add product');
                return res.redirect('/umkm/products/add');
            }

            req.flash('success', 'Product added successfully');
            res.redirect('/umkm/dashboard');
        });
    });
});

// Edit product form
router.get('/products/:id/edit', requireUmkm, (req, res) => {
    const db = req.app.locals.db;
    const productId = req.params.id;
    const umkmId = req.session.user.id;

    db.query('SELECT * FROM products WHERE id = ? AND umkm_id = ?', [productId, umkmId], (err, results) => {
        if (err || results.length === 0) {
            req.flash('error', 'Product not found');
            return res.redirect('/umkm/dashboard');
        }

        res.render('umkm/edit-product', { product: results[0] });
    });
});

// Edit product process
router.post('/products/:id/edit', requireUmkm, (req, res) => {
    const upload = req.app.locals.upload;
    
    upload.single('product_image')(req, res, (err) => {
        if (err) {
            req.flash('error', err.message);
            return res.redirect('/umkm/products/' + req.params.id + '/edit');
        }

        const {
            nama_produk,
            harga,
            satuan,
            stok,
            dikirim_dari,
            deskripsi
        } = req.body;

        const db = req.app.locals.db;
        const productId = req.params.id;
        const umkmId = req.session.user.id;

        let updateQuery, values;

        if (req.file) {
            // Update with new image
            updateQuery = `
                UPDATE products 
                SET nama_produk = ?, foto_produk = ?, harga = ?, satuan = ?, stok = ?, dikirim_dari = ?, deskripsi = ?
                WHERE id = ? AND umkm_id = ?
            `;
            values = [
                nama_produk,
                req.file.filename,
                parseFloat(harga),
                satuan,
                parseInt(stok),
                dikirim_dari,
                deskripsi,
                productId,
                umkmId
            ];
        } else {
            // Update without changing image
            updateQuery = `
                UPDATE products 
                SET nama_produk = ?, harga = ?, satuan = ?, stok = ?, dikirim_dari = ?, deskripsi = ?
                WHERE id = ? AND umkm_id = ?
            `;
            values = [
                nama_produk,
                parseFloat(harga),
                satuan,
                parseInt(stok),
                dikirim_dari,
                deskripsi,
                productId,
                umkmId
            ];
        }

        db.query(updateQuery, values, (err, result) => {
            if (err) {
                console.error('Error updating product:', err);
                req.flash('error', 'Failed to update product');
                return res.redirect('/umkm/products/' + productId + '/edit');
            }

            req.flash('success', 'Product updated successfully');
            res.redirect('/umkm/dashboard');
        });
    });
});

// Toggle product active status
router.post('/products/:id/toggle', requireUmkm, (req, res) => {
    const db = req.app.locals.db;
    const productId = req.params.id;
    const umkmId = req.session.user.id;

    db.query('UPDATE products SET is_active = NOT is_active WHERE id = ? AND umkm_id = ?', 
             [productId, umkmId], (err, result) => {
        if (err) {
            console.error('Error toggling product status:', err);
            req.flash('error', 'Failed to update product status');
        } else {
            req.flash('success', 'Product status updated');
        }
        res.redirect('/umkm/dashboard');
    });
});

// Delete product
router.delete('/products/:id', requireUmkm, (req, res) => {
    const db = req.app.locals.db;
    const productId = req.params.id;
    const umkmId = req.session.user.id;

    db.query('DELETE FROM products WHERE id = ? AND umkm_id = ?', [productId, umkmId], (err, result) => {
        if (err) {
            console.error('Error deleting product:', err);
            req.flash('error', 'Failed to delete product');
        } else {
            req.flash('success', 'Product deleted successfully');
        }
        res.redirect('/umkm/dashboard');
    });
});

// UMKM profile
router.get('/profile', requireUmkm, (req, res) => {
    const db = req.app.locals.db;
    const umkmId = req.session.user.id;

    db.query('SELECT * FROM umkm WHERE id = ?', [umkmId], (err, results) => {
        if (err || results.length === 0) {
            req.flash('error', 'Profile not found');
            return res.redirect('/umkm/dashboard');
        }

        res.render('umkm/profile', { umkm: results[0] });
    });
});

module.exports = router;