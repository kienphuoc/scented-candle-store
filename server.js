const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise'); // Dùng phiên bản promise hiện đại
require('dotenv').config();
const crypto = require('crypto');
const qs = require('qs');
const moment = require('moment');

const app = express();

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

// ==========================================
// MIDDLEWARE (CẤU HÌNH CỬA NHẬN HÀNG)
// ==========================================
app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json({ limit: '50mb' })); // Cho phép nhận ảnh lên tới 50MB
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ==========================================
// CẤU HÌNH KẾT NỐI DATABASE
// ==========================================
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'doan_nenthom',
});

const initializeDatabase = async () => {
  try {
    await db.query("ALTER TABLE coupons ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1");
  } catch (error) {
    if (error.code !== 'ER_DUP_FIELDNAME') {
      console.error('Lỗi khởi tạo database coupons:', error);
    }
  }

  try {
    await db.query("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'");
  } catch (error) {
    if (error.code !== 'ER_DUP_FIELDNAME') {
      console.error('Lỗi khởi tạo database users:', error);
    }
  }
};

initializeDatabase();

// ==========================================
// DANH SÁCH API CỦA HỆ THỐNG
// ==========================================

// 1. Lấy danh sách tất cả nến thơm
app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products');
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy sản phẩm:", error);
    res.status(500).json({ message: "Lỗi Server" });
  }
});

// 1.5. Lấy chi tiết một sản phẩm theo ID
app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Lỗi lấy chi tiết sản phẩm:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

// 2. Thêm sản phẩm mới từ ADMIN
app.post('/api/products', async (req, res) => {
  const { productCode, name, price, image, description, category_id, stock } = req.body;
  
  try {
    const sql = "INSERT INTO products (product_code, name, price, image, description, category_id, stock) VALUES (?, ?, ?, ?, ?, ?, ?)";
    const [result] = await db.query(sql, [productCode, name, price, image, description, category_id || null, stock || 0]);
    res.json({ message: "Đã thêm nến thơm thành công!", id: result.insertId });
  } catch (error) {
    console.error("Lỗi MySQL khi thêm sản phẩm:", error);
    res.status(500).json({ error: "Lỗi Database" });
  }
});

// 2.5. Cập nhật sản phẩm (UPDATE)
app.put('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  const { productCode, name, price, image, description, category_id, stock } = req.body;
  
  try {
    const sql = "UPDATE products SET product_code = ?, name = ?, price = ?, image = ?, description = ?, category_id = ?, stock = ? WHERE id = ?";
    await db.query(sql, [productCode, name, price, image, description, category_id || null, stock || 0, id]);
    res.json({ message: "Cập nhật sản phẩm thành công!" });
  } catch (error) {
    console.error("Lỗi MySQL khi cập nhật sản phẩm:", error);
    res.status(500).json({ error: "Lỗi Database" });
  }
});

// 2.6. Xóa sản phẩm (DELETE)
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    const sql = "DELETE FROM products WHERE id = ?";
    await db.query(sql, [id]);
    res.json({ message: "Xóa sản phẩm thành công!" });
  } catch (error) {
    console.error("Lỗi MySQL khi xóa sản phẩm:", error);
    res.status(500).json({ error: "Lỗi Database" });
  }
});


// 3. Xử lý đặt hàng (Checkout) và Tự động trừ kho (Đã đồng bộ ID)
app.post('/api/orders', async (req, res) => {
  const { customer_name, customer_phone, customer_address, total_amount, cartItems, userId, coupon_id } = req.body;
  
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();



    // TIẾN HÀNH TẠO ĐƠN HÀNG
    const columns = ['customer_name', 'customer_phone', 'customer_address', 'total_amount', 'user_id', 'status'];
    const placeholders = ['?', '?', '?', '?', '?', '?'];
    const values = [customer_name, customer_phone, customer_address, total_amount, userId || null, 'pending'];

    if (coupon_id) {
      columns.push('coupon_id');
      placeholders.push('?');
      values.push(coupon_id);
    }

    const sqlOrder = `INSERT INTO orders (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`;
    const [orderResult] = await connection.query(sqlOrder, values);
    const newOrderId = orderResult.insertId;

    const sqlItems = "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ?";
    // 💡 SỬA TẠI ĐÂY: Đồng bộ ID cho bảng chi tiết đơn hàng
    const valuesItems = cartItems.map(item => [newOrderId, item._id || item.id, item.quantity, item.price]);
    await connection.query(sqlItems, [valuesItems]);

    await connection.commit();
    res.json({ message: "Đặt hàng thành công và kho đã tự động cập nhật!", orderId: newOrderId });

  } catch (error) {
    await connection.rollback();
    console.error("Lỗi đặt hàng & trừ kho:", error);
    res.status(500).json({ error: "Lỗi Hệ thống khi xử lý đơn hàng" });
  } finally {
    connection.release();
  }
});

// 3.5. Lấy lịch sử đơn hàng của khách hàng
app.get('/api/orders/user/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const sql = `
      SELECT o.*, oi.product_id, oi.quantity, oi.price, p.name as product_name, p.image as product_image
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `;
    const [rows] = await db.query(sql, [userId]);
    
    // Nhóm dữ liệu theo đơn hàng
    const ordersMap = new Map();
    rows.forEach(row => {
      if (!ordersMap.has(row.id)) {
        ordersMap.set(row.id, {
          id: row.id,
          customer_name: row.customer_name,
          customer_phone: row.customer_phone,
          customer_address: row.customer_address,
          total_amount: row.total_amount,
          created_at: row.created_at,
          status: row.status,
          cartItems: []
        });
      }
      
      if (row.product_id) {
        ordersMap.get(row.id).cartItems.push({
          id: row.product_id,
          name: row.product_name,
          image: row.product_image,
          quantity: row.quantity,
          price: row.price
        });
      }
    });
    
    res.json(Array.from(ordersMap.values()));
  } catch (error) {
    console.error("Lỗi lấy lịch sử đơn hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// 3.6. Cập nhật trạng thái đơn hàng (Admin)
app.put('/api/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  try {
    const sql = "UPDATE orders SET status = ? WHERE id = ?";
    await db.query(sql, [status, id]);
    res.json({ message: "Cập nhật trạng thái đơn hàng thành công!" });
  } catch (error) {
    console.error("Lỗi cập nhật trạng thái đơn hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// 3.7. Hủy đơn hàng bởi khách hàng trước khi giao
app.put('/api/orders/:id/cancel', async (req, res) => {
  const { id } = req.params;
  try {
    const sqlCheck = "SELECT status FROM orders WHERE id = ?";
    const [rows] = await db.query(sqlCheck, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy đơn hàng" });
    }

    const currentStatus = rows[0].status;
    if (currentStatus === 'completed' || currentStatus === 'cancelled') {
      return res.status(400).json({ error: "Đơn hàng đã không thể hủy" });
    }

    const sql = "UPDATE orders SET status = 'cancelled' WHERE id = ?";
    await db.query(sql, [id]);
    res.json({ message: "Đơn hàng đã được hủy thành công" });
  } catch (error) {
    console.error("Lỗi hủy đơn hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// 4. Lấy danh sách đơn hàng cho ADMIN
app.get('/api/admin/orders', async (req, res) => {
  try {
    const sql = `
      SELECT 
        o.*, 
        COALESCE(t.total_quantity, 0) AS item_count
      FROM orders o
      LEFT JOIN (
        SELECT order_id, SUM(quantity) AS total_quantity
        FROM order_items
        GROUP BY order_id
      ) t ON o.id = t.order_id
      ORDER BY o.created_at DESC
    `;
    const [orders] = await db.query(sql);
    res.json(orders);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách đơn hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// 4.1. Lấy chi tiết đơn hàng cho ADMIN
app.get('/api/admin/orders/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const sql = `
      SELECT o.*, oi.product_id, oi.quantity, oi.price, p.name as product_name, p.image as product_image
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ?
    `;
    const [rows] = await db.query(sql, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    }

    const orderData = rows[0];
    const orderDetail = {
      id: orderData.id,
      customer_name: orderData.customer_name,
      customer_phone: orderData.customer_phone,
      customer_address: orderData.customer_address,
      total_amount: orderData.total_amount,
      status: orderData.status,
      created_at: orderData.created_at,
      user_id: orderData.user_id,
      coupon_id: orderData.coupon_id,
      cartItems: []
    };

    rows.forEach((row) => {
      if (row.product_id) {
        orderDetail.cartItems.push({
          id: row.product_id,
          name: row.product_name,
          image: row.product_image,
          quantity: row.quantity,
          price: row.price
        });
      }
    });

    res.json(orderDetail);
  } catch (error) {
    console.error('Lỗi khi lấy chi tiết đơn hàng:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

// 4.5. Lấy danh sách khách hàng cho ADMIN
app.get('/api/admin/customers', async (req, res) => {
  try {
    const sqlUsers = `
      SELECT id, username, email, NULL AS phone, created_at, 'user' AS source
      FROM users
      WHERE role <> 'admin'
    `;

    const sqlGuestCustomers = `
      SELECT NULL AS id, customer_name AS username, NULL AS email, customer_phone AS phone, MAX(created_at) AS created_at, 'guest' AS source
      FROM orders
      WHERE user_id IS NULL AND customer_name IS NOT NULL AND customer_name != ''
      GROUP BY customer_name, customer_phone
    `;

    const [users] = await db.query(sqlUsers);
    const [guestCustomers] = await db.query(sqlGuestCustomers);

    const customers = [...users, ...guestCustomers].sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
      const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
      return dateB - dateA;
    });

    res.json(customers);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách khách hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const validatePassword = (value) => /^(?=.*[A-Z])(?=.*\d).{8,}$/.test(value);
const validateUsername = (value) => value.trim().length >= 3;

// 5. Đăng Ký Tài Khoản
app.post('/api/register', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!validateUsername(username)) {
    return res.status(400).json({ error: 'Tên đăng nhập phải từ 3 ký tự trở lên.' });
  }
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Email không hợp lệ.' });
  }
  if (!validatePassword(password)) {
    return res.status(400).json({ error: 'Mật khẩu phải tối thiểu 8 ký tự, gồm chữ hoa và số.' });
  }

  try {
    // Hash mật khẩu trước khi lưu
    const hash = await bcrypt.hash(password, 10);
    const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
    await db.query(sql, [username, email, hash]);
    res.json({ message: "Đăng ký thành công!" });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Tên đăng nhập hoặc email đã tồn tại!" });
    }
    console.error('Lỗi đăng ký:', error);
    res.status(500).json({ error: "Lỗi Server khi đăng ký" });
  }
});

// 6. Đăng Nhập
app.post('/api/login', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
  }

  try {
    const sql = "SELECT * FROM users WHERE username = ?";
    const [results] = await db.query(sql, [username]);

    if (results.length === 0) {
      return res.status(401).json({ error: "Sai tên đăng nhập hoặc mật khẩu!" });
    }

    const user = results[0];
    let passwordMatches = false;
    // Nếu password trong DB là bcrypt hash thì so sánh bằng bcrypt
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(user.password)) {
      passwordMatches = await bcrypt.compare(password, user.password);
    } else {
      // Nếu phát hiện mật khẩu lưu dưới dạng plaintext, so sánh trực tiếp
      // và nếu đúng thì re-hash và cập nhật bản ghi để an toàn hơn
      passwordMatches = password === user.password;
      if (passwordMatches) {
        const newHash = await bcrypt.hash(password, 10);
        await db.query('UPDATE users SET password = ? WHERE id = ?', [newHash, user.id]);
      }
    }

    if (!passwordMatches) {
      return res.status(401).json({ error: "Sai tên đăng nhập hoặc mật khẩu!" });
    }

    delete user.password;
    user.role = user.role || (user.username === 'admin' ? 'admin' : 'user');
    res.json({ message: "Đăng nhập thành công!", user });
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// 6.5. Cập nhật thông tin khách hàng
app.put('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const { username, email } = req.body;
  const password = req.body.password ? String(req.body.password).trim() : '';

  try {
    const updates = [];
    const params = [];

    if (username) {
      updates.push('username = ?');
      params.push(username);
    }
    if (email) {
      updates.push('email = ?');
      params.push(email);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      params.push(hashedPassword);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Không có thông tin cập nhật.' });
    }

    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    params.push(id);
    await db.query(sql, params);

    res.json({ message: 'Cập nhật thông tin khách hàng thành công!' });
  } catch (error) {
    console.error('Lỗi cập nhật thông tin khách hàng:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

// ==========================================
// DANH MỤC SẢN PHẨM (CATEGORIES)
// ==========================================

// Lấy tất cả danh mục
app.get('/api/categories', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM categories');
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy danh mục:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Thêm danh mục (Admin)
app.post('/api/categories', async (req, res) => {
  const { name, description } = req.body;
  try {
    const sql = "INSERT INTO categories (name, description) VALUES (?, ?)";
    const [result] = await db.query(sql, [name, description]);
    res.json({ message: "Thêm danh mục thành công!", id: result.insertId });
  } catch (error) {
    console.error("Lỗi thêm danh mục:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// ==========================================
// ĐÁNH GIÁ & BÌNH LUẬN (REVIEWS)
// ==========================================

// Lấy đánh giá của sản phẩm
app.get('/api/products/:productId/reviews', async (req, res) => {
  const { productId } = req.params;
  try {
    const sql = `
      SELECT r.*, u.username, u.email
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.product_id = ?
      ORDER BY r.created_at DESC
    `;
    const [rows] = await db.query(sql, [productId]);
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy đánh giá:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Thêm đánh giá mới
app.post('/api/reviews', async (req, res) => {
  const { userId, productId, rating, comment } = req.body;
  try {
    const sql = "INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)";
    const [result] = await db.query(sql, [userId, productId, rating, comment]);
    res.json({ message: "Đánh giá thành công!", id: result.insertId });
  } catch (error) {
    console.error("Lỗi thêm đánh giá:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Lấy tất cả đánh giá cho Admin
app.get('/api/admin/reviews', async (req, res) => {
  try {
    const sql = `
      SELECT r.id, r.product_id, r.user_id, r.rating, r.comment, r.created_at,
             p.name AS product_name,
             u.username,
             u.email
      FROM reviews r
      LEFT JOIN products p ON r.product_id = p.id
      LEFT JOIN users u ON r.user_id = u.id
      ORDER BY r.created_at DESC
    `;
    const [rows] = await db.query(sql);
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy đánh giá cho admin:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Xóa đánh giá
app.delete('/api/reviews/:reviewId', async (req, res) => {
  const { reviewId } = req.params;
  try {
    const sql = "DELETE FROM reviews WHERE id = ?";
    await db.query(sql, [reviewId]);
    res.json({ message: "Xóa đánh giá thành công!" });
  } catch (error) {
    console.error("Lỗi xóa đánh giá:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// ==========================================
// YÊU THÍCH / WISHLIST
// ==========================================

// Lấy wishlist của user
app.get('/api/wishlist/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const sql = `
      SELECT p.*, w.id as wishlist_id
      FROM wishlist w
      LEFT JOIN products p ON w.product_id = p.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `;
    const [rows] = await db.query(sql, [userId]);
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy wishlist:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Thêm vào wishlist
app.post('/api/wishlist', async (req, res) => {
  const { userId, productId } = req.body;
  try {
    const sqlCheck = "SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?";
    const [existing] = await db.query(sqlCheck, [userId, productId]);
    
    if (existing.length > 0) {
      return res.status(400).json({ error: "Sản phẩm đã có trong wishlist" });
    }
    
    const sql = "INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)";
    const [result] = await db.query(sql, [userId, productId]);
    res.json({ message: "Thêm vào yêu thích thành công!", id: result.insertId });
  } catch (error) {
    console.error("Lỗi thêm wishlist:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Xóa khỏi wishlist
app.delete('/api/wishlist/:wishlistId', async (req, res) => {
  const { wishlistId } = req.params;
  try {
    const sql = "DELETE FROM wishlist WHERE id = ?";
    await db.query(sql, [wishlistId]);
    res.json({ message: "Xóa khỏi yêu thích thành công!" });
  } catch (error) {
    console.error("Lỗi xóa wishlist:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// ==========================================
// GIỎ HÀNG SERVER-SIDE (CART ITEMS)
// ==========================================

// Lấy giỏ hàng của user
app.get('/api/cart/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const sql = `
      SELECT c.id as cart_item_id, c.product_id, c.quantity, p.* 
      FROM cart_items c
      LEFT JOIN products p ON c.product_id = p.id
      WHERE c.user_id = ?
    `;
    const [rows] = await db.query(sql, [userId]);
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy giỏ hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Thêm vào giỏ hàng
app.post('/api/cart', async (req, res) => {
  const { userId, productId, quantity } = req.body;
  try {
    const sqlCheck = "SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?";
    const [existing] = await db.query(sqlCheck, [userId, productId]);
    
    if (existing.length > 0) {
      const newQty = existing[0].quantity + quantity;
      const sql = "UPDATE cart_items SET quantity = ? WHERE id = ?";
      await db.query(sql, [newQty, existing[0].id]);
      res.json({ message: "Cập nhật giỏ hàng thành công!" });
    } else {
      const sql = "INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)";
      const [result] = await db.query(sql, [userId, productId, quantity]);
      res.json({ message: "Thêm vào giỏ hàng thành công!", id: result.insertId });
    }
  } catch (error) {
    console.error("Lỗi thêm giỏ hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Cập nhật số lượng giỏ hàng
app.put('/api/cart/:cartItemId', async (req, res) => {
  const { cartItemId } = req.params;
  const { quantity } = req.body;
  try {
    if (quantity <= 0) {
      const sql = "DELETE FROM cart_items WHERE id = ?";
      await db.query(sql, [cartItemId]);
      res.json({ message: "Xóa khỏi giỏ hàng thành công!" });
    } else {
      const sql = "UPDATE cart_items SET quantity = ? WHERE id = ?";
      await db.query(sql, [quantity, cartItemId]);
      res.json({ message: "Cập nhật giỏ hàng thành công!" });
    }
  } catch (error) {
    console.error("Lỗi cập nhật giỏ hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Xóa khỏi giỏ hàng
app.delete('/api/cart/:cartItemId', async (req, res) => {
  const { cartItemId } = req.params;
  try {
    const sql = "DELETE FROM cart_items WHERE id = ?";
    await db.query(sql, [cartItemId]);
    res.json({ message: "Xóa khỏi giỏ hàng thành công!" });
  } catch (error) {
    console.error("Lỗi xóa giỏ hàng:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Xóa toàn bộ giỏ hàng (sau checkout)
app.delete('/api/cart/user/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const sql = "DELETE FROM cart_items WHERE user_id = ?";
    await db.query(sql, [userId]);
    res.json({ message: "Xóa giỏ hàng thành công!" });
  } catch (error) {
    console.error("Lỗi xóa giỏ hàng:", error);
    
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// ==========================================
// MÃ GIẢM GIÁ (COUPONS)
// ==========================================

// Kiểm tra & lấy mã giảm giá
app.post('/api/coupons/validate', async (req, res) => {
  const { code } = req.body;
  try {
    const sql = "SELECT * FROM coupons WHERE code = ? AND valid_until >= CURDATE() AND usage_limit > 0 AND is_active = 1";
    const [rows] = await db.query(sql, [code]);
    
    if (rows.length === 0) {
      return res.status(400).json({ error: "Mã giảm giá không hợp lệ hoặc đã hết hạn" });
    }
    
    res.json({ message: "Mã giảm giá hợp lệ!", discount: rows[0] });
  } catch (error) {
    console.error("Lỗi kiểm tra coupon:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Giảm usage_limit khi sử dụng coupon
app.put('/api/coupons/:couponId/use', async (req, res) => {
  const { couponId } = req.params;
  try {
    const sql = "UPDATE coupons SET usage_limit = usage_limit - 1 WHERE id = ? AND usage_limit > 0";
    const [result] = await db.query(sql, [couponId]);
    
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: "Không thể sử dụng mã giảm giá này" });
    }
    
    res.json({ message: "Sử dụng mã giảm giá thành công!" });
  } catch (error) {
    console.error("Lỗi sử dụng coupon:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// Quản lý mã giảm giá (Admin)
app.get('/api/admin/coupons', async (req, res) => {
  try {
    const sql = `
      SELECT 
        c.id,
        c.code,
        c.discount_amount,
        c.valid_until,
        c.usage_limit,
        c.is_active,
        c.created_at,
        COUNT(o.id) AS used_count,
        COALESCE(COUNT(o.id) * c.discount_amount, 0) AS total_discount_saved
      FROM coupons c
      LEFT JOIN orders o ON o.coupon_id = c.id
      GROUP BY c.id, c.code, c.discount_amount, c.valid_until, c.usage_limit, c.is_active, c.created_at
      ORDER BY c.id DESC
    `;
    const [rows] = await db.query(sql);
    res.json(rows);
  } catch (error) {
    console.error('Lỗi lấy coupon:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

app.post('/api/coupons', async (req, res) => {
  const { code, discount_amount, usage_limit, valid_until, is_active } = req.body;
  try {
    const sql = "INSERT INTO coupons (code, discount_amount, usage_limit, valid_until, is_active) VALUES (?, ?, ?, ?, ?)";
    const [result] = await db.query(sql, [code, discount_amount, usage_limit, valid_until, is_active ? 1 : 0]);
    res.json({ message: 'Tạo mã giảm giá thành công!', id: result.insertId });
  } catch (error) {
    console.error('Lỗi tạo coupon:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

app.put('/api/coupons/:couponId', async (req, res) => {
  const { couponId } = req.params;
  const { code, discount_amount, usage_limit, valid_until, is_active } = req.body;
  try {
    const sql = "UPDATE coupons SET code = ?, discount_amount = ?, usage_limit = ?, valid_until = ?, is_active = ? WHERE id = ?";
    await db.query(sql, [code, discount_amount, usage_limit, valid_until, is_active ? 1 : 0, couponId]);
    res.json({ message: 'Cập nhật mã giảm giá thành công!' });
  } catch (error) {
    console.error('Lỗi cập nhật coupon:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

app.delete('/api/coupons/:couponId', async (req, res) => {
  const { couponId } = req.params;
  try {
    const sql = 'DELETE FROM coupons WHERE id = ?';
    await db.query(sql, [couponId]);
    res.json({ message: 'Xóa mã giảm giá thành công!' });
  } catch (error) {
    console.error('Lỗi xóa coupon:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

// Lấy lịch sử sử dụng mã giảm giá
app.get('/api/admin/coupons/history', async (req, res) => {
  try {
    const sql = `
      SELECT
        o.id AS order_id,
        o.customer_name,
        o.customer_phone,
        o.total_amount,
        o.created_at,
        c.code AS coupon_code,
        c.discount_amount,
        c.id AS coupon_id
      FROM orders o
      LEFT JOIN coupons c ON o.coupon_id = c.id
      WHERE o.coupon_id IS NOT NULL
      ORDER BY o.created_at DESC
    `;
    const [rows] = await db.query(sql);
    res.json(rows);
  } catch (error) {
    console.error('Lỗi lấy lịch sử coupon:', error);
    res.status(500).json({ error: 'Lỗi Server' });
  }
});

// ==========================================
// THANH TOÁN (PAYMENTS)
// ==========================================

// Lưu thông tin thanh toán
app.post('/api/payments', async (req, res) => {
  const { orderId, vnpayTranId, amount, status } = req.body;
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const paymentStatus = status || 'success';

    // Lưu thông tin thanh toán
    const sqlInsertPayment = "INSERT INTO payments (order_id, vnpay_tran_id, amount, status) VALUES (?, ?, ?, ?)";
    const [result] = await connection.query(sqlInsertPayment, [orderId, vnpayTranId || null, amount, paymentStatus]);

    // Chỉ trừ kho khi thanh toán thành công
    if (paymentStatus === 'success' || paymentStatus === 'paid') {
      // Cập nhật trạng thái order
      await connection.query("UPDATE orders SET status = ? WHERE id = ?", ['paid', orderId]);

      // Lấy các món trong order để trừ stock
      const [items] = await connection.query(
        `SELECT oi.product_id, oi.quantity
         FROM order_items oi
         WHERE oi.order_id = ?`,
        [orderId]
      );

      for (const item of items) {
        const productId = item.product_id;
        const buyQuantity = Number(item.quantity || 1);

        const [productRows] = await connection.query(
          "SELECT name, stock FROM products WHERE id = ? FOR UPDATE",
          [productId]
        );

        if (productRows.length === 0) {
          throw new Error(`Không tìm thấy sản phẩm có ID ${productId}`);
        }

        const currentStock = Number(productRows[0].stock || 0);
        if (currentStock < buyQuantity) {
          throw new Error(`Sản phẩm "${productRows[0].name}" chỉ còn ${currentStock} hũ trong kho, không đủ số lượng bạn đặt!`);
        }

        await connection.query(
          "UPDATE products SET stock = stock - ? WHERE id = ?",
          [buyQuantity, productId]
        );
      }
    }

    await connection.commit();
    res.json({ message: "Lưu thông tin thanh toán thành công!", id: result.insertId });
  } catch (error) {
    await connection.rollback();
    console.error("Lỗi lưu thanh toán:", error);
    res.status(500).json({ error: "Lỗi Server" });
  } finally {
    connection.release();
  }
});

// Lấy lịch sử thanh toán của order
app.get('/api/payments/order/:orderId', async (req, res) => {
  const { orderId } = req.params;
  try {
    const sql = "SELECT * FROM payments WHERE order_id = ? ORDER BY payment_date DESC";
    const [rows] = await db.query(sql, [orderId]);
    res.json(rows);
  } catch (error) {
    console.error("Lỗi lấy lịch sử thanh toán:", error);
    res.status(500).json({ error: "Lỗi Server" });
  }
});

// ==========================================
// VNPAY: TẠO LINK THANH TOÁN
// ==========================================
function sortObject(obj) {
  let sorted = {};
  let str = [];
  let key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();
  for (key = 0; key < str.length; key++) {
    sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
  }
  return sorted;
}

app.post('/api/create_payment_url', (req, res) => {
  const { amount, orderInfo } = req.body;
  
  let date = new Date();
  let createDate = moment(date).format('YYYYMMDDHHmmss');
  let expireDate = moment(date).add(15, 'minutes').format('YYYYMMDDHHmmss'); 
  let orderId = moment(date).format('DDHHmmss') + Math.floor(1000 + Math.random() * 9000); 

  const tmnCode = process.env.VNPAY_TMN_CODE;
  const secretKey = process.env.VNPAY_HASH_SECRET;
  if (!tmnCode || !secretKey) {
    return res.status(503).json({ message: 'VNPay Sandbox chưa được cấu hình.' });
  }
  let vnpUrl = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
  const returnUrl = process.env.VNPAY_RETURN_URL || 'http://localhost:5173/vnpay_return';

  let vnp_Params = {};
  vnp_Params['vnp_Version'] = '2.1.0';
  vnp_Params['vnp_Command'] = 'pay';
  vnp_Params['vnp_TmnCode'] = tmnCode;
  vnp_Params['vnp_Locale'] = 'vn';
  vnp_Params['vnp_CurrCode'] = 'VND';
  vnp_Params['vnp_TxnRef'] = orderId;
  vnp_Params['vnp_OrderInfo'] = orderInfo || 'Thanh_toan_don_hang_Nen_Thom';
  vnp_Params['vnp_OrderType'] = 'other';
  vnp_Params['vnp_Amount'] = amount * 100;
  vnp_Params['vnp_ReturnUrl'] = returnUrl;
  vnp_Params['vnp_IpAddr'] = '127.0.0.1';
  vnp_Params['vnp_CreateDate'] = createDate;
  vnp_Params['vnp_ExpireDate'] = expireDate;

  vnp_Params = sortObject(vnp_Params);
  let signData = qs.stringify(vnp_Params, { encode: false });
  let hmac = crypto.createHmac("sha512", secretKey);
  let signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex"); 
  
  vnp_Params['vnp_SecureHash'] = signed;
  vnpUrl += '?' + qs.stringify(vnp_Params, { encode: false });

  res.json({ url: vnpUrl });
});

// ==========================================
// KHỞI ĐỘNG SERVER 
// ==========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});
