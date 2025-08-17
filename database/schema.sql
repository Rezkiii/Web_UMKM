-- Create database
CREATE DATABASE IF NOT EXISTS umkm_platform;
USE umkm_platform;

-- Admin table
CREATE TABLE IF NOT EXISTS admin (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- UMKM table
CREATE TABLE IF NOT EXISTS umkm (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nama_umkm VARCHAR(200) NOT NULL,
    alamat TEXT NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    nomor_telepon VARCHAR(20) NOT NULL,
    sk_file VARCHAR(255) NOT NULL,
    nib_file VARCHAR(255) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    status ENUM('pending', 'approved', 'denied') DEFAULT 'pending',
    admin_notes TEXT,
    validated_by INT,
    validated_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (validated_by) REFERENCES admin(id)
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    umkm_id INT NOT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    foto_produk VARCHAR(255) NOT NULL,
    harga DECIMAL(12,2) NOT NULL,
    satuan VARCHAR(50) NOT NULL,
    stok INT NOT NULL,
    dikirim_dari VARCHAR(200) NOT NULL,
    deskripsi TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (umkm_id) REFERENCES umkm(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_umkm_status ON umkm(status);
CREATE INDEX idx_products_umkm ON products(umkm_id);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_created ON products(created_at);

-- Insert default admin account
INSERT INTO admin (username, email, password) VALUES 
('admin', 'admin@umkm.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi')
ON DUPLICATE KEY UPDATE username = username;
-- Default password is 'admin123' (hashed)