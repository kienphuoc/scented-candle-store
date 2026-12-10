import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaBox, FaMoneyBillWave, FaUser, FaSignOutAlt, FaFire, FaPlus, FaTimes, FaEdit, FaTrash, FaTags, FaStar } from 'react-icons/fa';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders'); 
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]); // Chứa danh sách nến
  const [customers, setCustomers] = useState([]); // Chứa danh sách khách hàng
  const [coupons, setCoupons] = useState([]); // Chứa danh sách coupon
  const [couponHistory, setCouponHistory] = useState([]); // Lịch sử sử dụng mã giảm giá
  const [reviews, setReviews] = useState([]); // Chứa đánh giá sản phẩm
  
  // State cho thống kê
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalProductsSold: 0,
    pendingOrders: 0,
    totalCoupons: 0,
    totalCouponSaved: 0,
    totalCouponUses: 0,
    totalReviews: 0
  });
  
  // State cho Form thêm/sửa sản phẩm
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  
  const [newProduct, setNewProduct] = useState({ productCode: '', name: '', price: '', image: '', description: '', stock: '' });
  const [editingProduct, setEditingProduct] = useState(null);
  
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [isCouponEditMode, setIsCouponEditMode] = useState(false);
  const [couponForm, setCouponForm] = useState({ code: '', discount_amount: '', usage_limit: '', valid_until: '', is_active: true });
  const [editingCoupon, setEditingCoupon] = useState(null);
  
  // State cho chi tiết đơn hàng
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetail, setShowOrderDetail] = useState(false);
  
  const navigate = useNavigate();

  // Tự động tải dữ liệu khi chuyển Tab
  const normalizeOrders = (ordersData) => {
    return ordersData.map(order => ({
      ...order,
      status: order.status || 'pending'
    }));
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/orders');
      const normalized = normalizeOrders(response.data);
      setOrders(normalized);
      calculateStats(normalized);
    } catch (error) {
      console.error('Lỗi tải đơn hàng:', error);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    } else if (activeTab === 'products') {
      fetchProducts();
    } else if (activeTab === 'customers') {
      fetchCustomers();
    } else if (activeTab === 'coupons') {
      fetchCoupons();
      fetchCouponHistory();
    } else if (activeTab === 'reviews') {
      fetchReviews();
    }
  }, [activeTab]);

  // Hàm tính toán thống kê
  const calculateStats = (ordersData) => {
    const totalOrders = ordersData.length;
    const completedOrPaid = ['completed', 'paid'];
    const totalRevenue = ordersData
      .filter(order => completedOrPaid.includes(order.status || 'pending'))
      .reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    const pendingOrders = ordersData.filter(order => !['completed', 'cancelled'].includes(order.status || 'pending')).length;
    const totalProductsSold = ordersData
      .filter(order => completedOrPaid.includes(order.status || 'pending'))
      .reduce((sum, order) => sum + Number(order.item_count || 0), 0);

    setStats(prev => ({
      ...prev,
      totalOrders,
      totalRevenue,
      totalProductsSold,
      pendingOrders
    }));
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/products');
      setProducts(response.data);
    } catch (error) {
      console.error("Lỗi tải sản phẩm:", error);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/customers');
      setCustomers(response.data);
    } catch (error) {
      console.error("Lỗi tải danh sách khách hàng:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
    window.location.reload();
  };


  // Hàm cập nhật trạng thái đơn hàng trong AdminDashboard.jsx
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`http://localhost:5000/api/orders/${orderId}/status`, { status: newStatus });
      alert('Cập nhật trạng thái đơn hàng thành công!');
      
      const response = await axios.get('http://localhost:5000/api/admin/orders');
      const normalized = normalizeOrders(response.data);
      setOrders(normalized);
      calculateStats(normalized);

      // 💡 THÊM DÒNG NÀY VÀO ĐÂY: Ép giao diện đồng bộ, lấy số lượng tồn kho mới nhất từ MySQL lên màn hình
      fetchProducts(); 

    } catch (error) {
      console.error('Lỗi cập nhật trạng thái:', error);
      alert('Có lỗi xảy ra khi cập nhật trạng thái!');
    }
  };

  // Hàm xem chi tiết đơn hàng
  const viewOrderDetail = async (orderId) => {
    try {
    
      const response = await axios.get(`http://localhost:5000/api/admin/orders/${orderId}`);
      setSelectedOrder(response.data);
      setShowOrderDetail(true);
    } catch (error) {
      console.error('Lỗi tải chi tiết đơn hàng:', error);
      alert('Không thể tải chi tiết đơn hàng.');
    }
  };

  // HÀM: MỞ FORM THÊM SẢN PHẨM MỚI
  const openAddModal = () => {
    setIsEditMode(false);
    setNewProduct({ productCode: '', name: '', price: '', image: '', description: '' });
    setShowModal(true);
  };

  // HÀM: MỞ FORM CHỈNH SỬA SẢN PHẨM
  const openEditModal = (product) => {
    setIsEditMode(true);
    setEditingProduct(product);
    setNewProduct({
      productCode: product.product_code,
      name: product.name,
      price: product.price,
      image: product.image,
      description: product.description,
      stock: product.stock || ''
    });
    setShowModal(true);
  };

  // HÀM: ĐỌC FILE ẢNH VÀ CHUYỂN THÀNH MÃ BASE64
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct({ ...newProduct, image: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  // HÀM: XỬ LÝ LƯU SẢN PHẨM MỚI VÀO DATABASE
  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/products', newProduct);
      alert("Thêm nến thơm thành công!");
      setShowModal(false);
      setNewProduct({ productCode: '', name: '', price: '', image: '', description: '' });
      fetchProducts();
    } catch (error) {
      alert("Có lỗi xảy ra khi thêm sản phẩm!");
      console.error(error);
    }
  };

  // HÀM: XỬ LÝ CẬP NHẬT SẢN PHẨM
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:5000/api/products/${editingProduct.id}`, newProduct);
      alert("Cập nhật sản phẩm thành công!");
      setShowModal(false);
      setNewProduct({ productCode: '', name: '', price: '', image: '', description: '' });
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      alert("Có lỗi xảy ra khi cập nhật sản phẩm!");
      console.error(error);
    }
  };

  // HÀM: XỬ LÝ XÓA SẢN PHẨM
  const handleDeleteProduct = async (productId) => {
    if (window.confirm("Bạn chắc chắn muốn xóa sản phẩm này?")) {
      try {
        await axios.delete(`http://localhost:5000/api/products/${productId}`);
        alert("Xóa sản phẩm thành công!");
        fetchProducts();
      } catch (error) {
        alert("Có lỗi xảy ra khi xóa sản phẩm!");
        console.error(error);
      }
    }
  };

  const fetchCoupons = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/coupons');
      setCoupons(response.data);
      const totalSaved = response.data.reduce((sum, coupon) => sum + Number(coupon.total_discount_saved || 0), 0);
      setStats(prev => ({ ...prev, totalCoupons: response.data.length, totalCouponSaved: totalSaved }));
    } catch (error) {
      console.error('Lỗi tải danh sách coupon:', error);
    }
  };

  const fetchCouponHistory = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/coupons/history');
      setCouponHistory(response.data);
      setStats(prev => ({ ...prev, totalCouponUses: response.data.length }));
    } catch (error) {
      console.error('Lỗi tải lịch sử coupon:', error);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/reviews');
      setReviews(response.data);
      setStats(prev => ({ ...prev, totalReviews: response.data.length }));
    } catch (error) {
      console.error('Lỗi tải danh sách đánh giá:', error);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đánh giá này không?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/reviews/${reviewId}`);
      setReviews(prev => prev.filter(review => review.id !== reviewId));
      setStats(prev => ({ ...prev, totalReviews: prev.totalReviews - 1 }));
      alert('Xóa đánh giá thành công!');
    } catch (error) {
      console.error('Lỗi xóa đánh giá:', error);
      alert('Xóa đánh giá thất bại.');
    }
  };

  const openAddCouponModal = () => {
    setIsCouponEditMode(false);
    setCouponForm({ code: '', discount_amount: '', usage_limit: '', valid_until: '', is_active: true });
    setShowCouponModal(true);
  };

  const openEditCouponModal = (coupon) => {
    setIsCouponEditMode(true);
    setEditingCoupon(coupon);
    setCouponForm({
      code: coupon.code,
      discount_amount: coupon.discount_amount,
      usage_limit: coupon.usage_limit,
      valid_until: coupon.valid_until ? coupon.valid_until.slice(0, 10) : '',
      is_active: Boolean(coupon.is_active)
    });
    setShowCouponModal(true);
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/coupons', couponForm);
      alert('Tạo mã giảm giá thành công!');
      setShowCouponModal(false);
      fetchCoupons();
    } catch (error) {
      console.error('Lỗi tạo coupon:', error);
      alert('Không thể tạo mã giảm giá. Vui lòng thử lại.');
    }
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!editingCoupon) return;
    try {
      await axios.put(`http://localhost:5000/api/coupons/${editingCoupon.id}`, couponForm);
      alert('Cập nhật mã giảm giá thành công!');
      setShowCouponModal(false);
      setEditingCoupon(null);
      fetchCoupons();
    } catch (error) {
      console.error('Lỗi cập nhật coupon:', error);
      alert('Không thể cập nhật mã giảm giá. Vui lòng thử lại.');
    }
  };

  const handleDeleteCoupon = async (couponId) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa mã giảm giá này?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/coupons/${couponId}`);
      alert('Xóa mã giảm giá thành công!');
      fetchCoupons();
    } catch (error) {
      console.error('Lỗi xóa coupon:', error);
      alert('Không thể xóa mã giảm giá. Vui lòng thử lại.');
    }
  };

  const handleToggleCouponActive = async (coupon) => {
    try {
      await axios.put(`http://localhost:5000/api/coupons/${coupon.id}`, {
        code: coupon.code,
        discount_amount: coupon.discount_amount,
        usage_limit: coupon.usage_limit,
        valid_until: coupon.valid_until ? coupon.valid_until.slice(0, 10) : '',
        is_active: coupon.is_active ? 0 : 1
      });
      fetchCoupons();
    } catch (error) {
      console.error('Lỗi cập nhật trạng thái coupon:', error);
      alert('Không thể cập nhật trạng thái mã giảm giá. Vui lòng thử lại.');
    }
  };

  // HÀM: ĐÓNG MODAL VÀ RESET FORM
  const closeModal = () => {
    setShowModal(false);
    setNewProduct({ productCode: '', name: '', price: '', image: '', description: '' });
    setEditingProduct(null);
    setIsEditMode(false);
  };

  const closeCouponModal = () => {
    setShowCouponModal(false);
    setCouponForm({ code: '', discount_amount: '', usage_limit: '', valid_until: '', is_active: true });
    setEditingCoupon(null);
    setIsCouponEditMode(false);
  };

  // ==========================================
  // KHU VỰC: CÁC MÀN HÌNH CHỨC NĂNG
  // ==========================================

  const renderOrdersTab = () => (
    <>
      <div style={{ backgroundColor: 'white', borderRadius: '5px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <div style={{ padding: '15px 20px', borderBottom: '1px solid #eee', backgroundColor: '#f8f9fa' }}>
          <h3 style={{ margin: 0, color: '#333', fontSize: '18px' }}>📦 Danh sách Đơn đặt hàng</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: 'white', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '15px 20px' }}>Mã ĐH</th>
              <th style={{ padding: '15px 20px' }}>Khách hàng</th>
              <th style={{ padding: '15px 20px' }}>Số lượng</th>
              <th style={{ padding: '15px 20px' }}>Tổng tiền</th>
              <th style={{ padding: '15px 20px' }}>Trạng thái</th>
              <th style={{ padding: '15px 20px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px' }}>Chưa có đơn hàng nào.</td></tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '15px 20px', fontWeight: 'bold', color: '#007bff' }}>#{order.id}</td>
                  <td style={{ padding: '15px 20px' }}>
                    <div>{order.customer_name}</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>{order.customer_phone}</div>
                  </td>
                  <td style={{ padding: '15px 20px' }}>{order.item_count ?? 0} sản phẩm</td>
                  <td style={{ padding: '15px 20px', color: '#dc3545', fontWeight: 'bold' }}>{order.total_amount.toLocaleString()} đ</td>
                  <td style={{ padding: '15px 20px' }}>
                    <select 
                      value={order.status || 'pending'} 
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '4px',
                        border: '1px solid #ccc',
                        backgroundColor:
                          order.status === 'completed' ? '#d4edda' :
                          order.status === 'delivering' ? '#fff3cd' :
                          order.status === 'processing' ? '#cfe2ff' :
                          order.status === 'paid' ? '#e2e3ff' :
                          order.status === 'cancelled' ? '#f8d7da' :
                          '#fff3cd',
                        color:
                          order.status === 'completed' ? '#155724' :
                          order.status === 'delivering' ? '#856404' :
                          order.status === 'processing' ? '#084298' :
                          order.status === 'paid' ? '#383d7a' :
                          order.status === 'cancelled' ? '#721c24' :
                          '#856404'
                      }}
                    >
                      <option value="pending">⏳ Chờ xử lý</option>
                      <option value="processing">⚙️ Đang chuẩn bị</option>
                      <option value="paid">💳 Đã thanh toán</option>
                      <option value="delivering">🚚 Đang giao</option>
                      <option value="completed">✅ Giao thành công</option>
                      <option value="cancelled">❌ Đã hủy</option>
                    </select>
                  </td>
                  <td style={{ padding: '15px 20px' }}>
                    <button 
                      onClick={() => viewOrderDetail(order.id)}
                      style={{ 
                        backgroundColor: '#17a2b8', 
                        color: 'white', 
                        border: 'none', 
                        padding: '6px 12px', 
                        borderRadius: '4px', 
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderProductsTab = () => (
    <div style={{ backgroundColor: 'white', borderRadius: '5px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0 }}>Kho Nến Thơm</h3>
        <button onClick={openAddModal} style={{ backgroundColor: '#ff69b4', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', fontWeight: 'bold' }}>
          <FaPlus style={{ marginRight: '5px' }} /> Thêm Sản Phẩm Mới
        </button>
      </div>
      
      {/* Bảng hiển thị nến */}
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
            <th style={{ padding: '15px' }}>Hình ảnh</th>
            <th style={{ padding: '15px' }}>Tên Nến Thơm</th>
            <th style={{ padding: '15px' }}>Kho</th>
            <th style={{ padding: '15px' }}>Mức Giá</th>
            <th style={{ padding: '15px' }}>Mô tả ngắn</th>
            <th style={{ padding: '15px', textAlign: 'center' }}>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {products.length === 0 ? (
            <tr><td colSpan="5" style={{ textAlign: 'center', padding: '30px' }}>Kho chưa có hàng.</td></tr>
          ) : (
            products.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '15px' }}><img src={p.image} alt={p.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '5px' }} /></td>
                <td style={{ padding: '15px', fontWeight: 'bold', color: '#333' }}>{p.name}</td>
                <td style={{ padding: '15px', color: '#333', fontWeight: 'bold' }}>{p.stock ?? 0}</td>
                <td style={{ padding: '15px', color: '#ff69b4', fontWeight: 'bold' }}>{p.price.toLocaleString()} đ</td>
                <td style={{ padding: '15px', color: '#777', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.description}</td>
                <td style={{ padding: '15px', textAlign: 'center' }}>
                  <button onClick={() => openEditModal(p)} style={{ backgroundColor: '#17a2b8', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', marginRight: '8px', display: 'inline-flex', alignItems: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                    <FaEdit style={{ marginRight: '4px' }} /> Sửa
                  </button>
                  <button onClick={() => handleDeleteProduct(p.id)} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                    <FaTrash style={{ marginRight: '4px' }} /> Xóa
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderCouponsTab = () => (
    <div style={{ backgroundColor: 'white', borderRadius: '5px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Quản lý Mã Giảm Giá</h3>
          <p style={{ margin: '8px 0 0 0', color: '#666' }}>Tạo, sửa, xóa, bật/tắt và theo dõi mã giảm giá.</p>
        </div>
        <button onClick={openAddCouponModal} style={{ backgroundColor: '#ff69b4', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', fontWeight: 'bold' }}>
          <FaPlus style={{ marginRight: '5px' }} /> Thêm mã giảm giá
        </button>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 250px', backgroundColor: '#f8f9fa', borderRadius: '12px', padding: '15px' }}>
          <strong>Tổng mã giảm giá</strong>
          <div style={{ marginTop: '10px', fontSize: '24px', fontWeight: 'bold' }}>{coupons.length}</div>
        </div>
        <div style={{ flex: '1 1 250px', backgroundColor: '#f8f9fa', borderRadius: '12px', padding: '15px' }}>
          <strong>Tổng số tiền đã tiết kiệm</strong>
          <div style={{ marginTop: '10px', fontSize: '24px', fontWeight: 'bold', color: '#ff69b4' }}>{stats.totalCouponSaved.toLocaleString()} đ</div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
            <th style={{ padding: '15px' }}>Mã</th>
            <th style={{ padding: '15px' }}>Giảm</th>
            <th style={{ padding: '15px' }}>Số lần</th>
            <th style={{ padding: '15px' }}>Đã sử dụng</th>
            <th style={{ padding: '15px' }}>Tiết kiệm</th>
            <th style={{ padding: '15px' }}>Hạn dùng</th>
            <th style={{ padding: '15px' }}>Trạng thái</th>
            <th style={{ padding: '15px', textAlign: 'center' }}>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {coupons.length === 0 ? (
            <tr><td colSpan="8" style={{ textAlign: 'center', padding: '30px' }}>Chưa có mã giảm giá.</td></tr>
          ) : (
            coupons.map((coupon) => (
              <tr key={coupon.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '15px', fontWeight: 'bold' }}>{coupon.code}</td>
                <td style={{ padding: '15px', color: '#ff69b4' }}>{Number(coupon.discount_amount).toLocaleString()} đ</td>
                <td style={{ padding: '15px' }}>{coupon.usage_limit}</td>
                <td style={{ padding: '15px' }}>{coupon.used_count || 0}</td>
                <td style={{ padding: '15px', color: '#28a745', fontWeight: 'bold' }}>{Number(coupon.total_discount_saved || 0).toLocaleString()} đ</td>
                <td style={{ padding: '15px' }}>{coupon.valid_until ? new Date(coupon.valid_until).toLocaleDateString('vi-VN') : '---'}</td>
                <td style={{ padding: '15px' }}>{coupon.is_active ? 'Hoạt động' : 'Ngưng hoạt động'}</td>
                <td style={{ padding: '15px', textAlign: 'center' }}>
                  <button onClick={() => handleToggleCouponActive(coupon)} style={{ backgroundColor: coupon.is_active ? '#ffc107' : '#28a745', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', marginRight: '6px', fontSize: '12px' }}>
                    {coupon.is_active ? 'Tắt' : 'Bật'}
                  </button>
                  <button onClick={() => openEditCouponModal(coupon)} style={{ backgroundColor: '#17a2b8', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', marginRight: '6px', fontSize: '12px' }}>
                    Sửa
                  </button>
                  <button onClick={() => handleDeleteCoupon(coupon.id)} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                    Xóa
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div style={{ marginTop: '30px' }}>
        <h3 style={{ marginBottom: '15px', color: '#333' }}>📜 Lịch sử sử dụng mã giảm giá</h3>
        <div style={{ backgroundColor: '#f8f9fa', borderRadius: '12px', padding: '15px', marginBottom: '20px' }}>
          <strong>Tổng đơn sử dụng coupon:</strong> {stats.totalCouponUses}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '12px' }}>Mã ĐH</th>
              <th style={{ padding: '12px' }}>Khách hàng</th>
              <th style={{ padding: '12px' }}>Coupon</th>
              <th style={{ padding: '12px' }}>Giảm</th>
              <th style={{ padding: '12px' }}>Tổng đơn</th>
              <th style={{ padding: '12px' }}>Ngày</th>
            </tr>
          </thead>
          <tbody>
            {couponHistory.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px' }}>Chưa có lịch sử sử dụng coupon.</td></tr>
            ) : (
              couponHistory.map((item) => (
                <tr key={`${item.order_id}-${item.coupon_id}`} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>#{item.order_id}</td>
                  <td style={{ padding: '12px' }}>
                    <div>{item.customer_name}</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>{item.customer_phone}</div>
                  </td>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{item.coupon_code}</td>
                  <td style={{ padding: '12px', color: '#ff69b4' }}>{Number(item.discount_amount || 0).toLocaleString()} đ</td>
                  <td style={{ padding: '12px', color: '#333', fontWeight: 'bold' }}>{Number(item.total_amount).toLocaleString()} đ</td>
                  <td style={{ padding: '12px' }}>{item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : '---'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReviewsTab = () => (
    <div style={{ backgroundColor: 'white', borderRadius: '5px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Quản lý Đánh giá</h3>
          <p style={{ margin: '8px 0 0 0', color: '#666' }}>Xem nội dung đánh giá, số sao và xóa bình luận không phù hợp.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 250px', backgroundColor: '#f8f9fa', borderRadius: '12px', padding: '15px' }}>
          <strong>Tổng đánh giá</strong>
          <div style={{ marginTop: '10px', fontSize: '24px', fontWeight: 'bold' }}>{stats.totalReviews}</div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
            <th style={{ padding: '15px' }}>Sản phẩm</th>
            <th style={{ padding: '15px' }}>Người đánh giá</th>
            <th style={{ padding: '15px' }}>Sao</th>
            <th style={{ padding: '15px' }}>Nội dung</th>
            <th style={{ padding: '15px' }}>Ngày</th>
            <th style={{ padding: '15px', textAlign: 'center' }}>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {reviews.length === 0 ? (
            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px' }}>Chưa có đánh giá nào.</td></tr>
          ) : (
            reviews.map((review) => (
              <tr key={review.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '15px', fontWeight: 'bold' }}>{review.product_name || 'Không rõ'}</td>
                <td style={{ padding: '15px' }}>
                  <div>{review.username || 'Khách hàng'}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>{review.email || '---'}</div>
                </td>
                <td style={{ padding: '15px', color: '#ffb400', fontWeight: 'bold' }}>{'★'.repeat(review.rating) + '☆'.repeat(5 - review.rating)}</td>
                <td style={{ padding: '15px', maxWidth: '420px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{review.comment || '---'}</td>
                <td style={{ padding: '15px' }}>{review.created_at ? new Date(review.created_at).toLocaleDateString('vi-VN') : '---'}</td>
                <td style={{ padding: '15px', textAlign: 'center' }}>
                  <button onClick={() => handleDeleteReview(review.id)} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                    <FaTrash style={{ marginRight: '5px' }} /> Xóa
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderCustomersTab = () => (
    <div style={{ backgroundColor: 'white', borderRadius: '5px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
      <div style={{ padding: '15px 20px', borderBottom: '1px solid #eee', backgroundColor: '#f8f9fa' }}>
        <h3 style={{ margin: 0, color: '#333', fontSize: '18px' }}>👥 Danh sách Khách Hàng</h3>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: 'white', borderBottom: '2px solid #dee2e6' }}>
            <th style={{ padding: '15px 20px' }}>ID</th>
            <th style={{ padding: '15px 20px' }}>Tên Khách Hàng</th>
            <th style={{ padding: '15px 20px' }}>Email / SĐT</th>
            <th style={{ padding: '15px 20px' }}>Ngày Tạo</th>
          </tr>
        </thead>
        <tbody>
          {customers.length === 0 ? (
            <tr><td colSpan="4" style={{ textAlign: 'center', padding: '30px' }}>Chưa có khách hàng nào.</td></tr>
          ) : (
            customers.map((customer, index) => (
              <tr key={`${customer.id || customer.phone || customer.username}-${index}`} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '15px 20px', fontWeight: 'bold', color: '#007bff' }}>
                  {customer.id ? `#${customer.id}` : 'Khách lẻ'}
                </td>
                <td style={{ padding: '15px 20px' }}>{customer.username || 'Khách hàng'}</td>
                <td style={{ padding: '15px 20px', color: '#666' }}>
                  {customer.email ? `${customer.email}${customer.phone ? ` / ${customer.phone}` : ''}` : customer.phone || '---'}
                </td>
                <td style={{ padding: '15px 20px', color: '#999', fontSize: '14px' }}>{customer.created_at ? new Date(customer.created_at).toLocaleDateString('vi-VN') : '---'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f4f6f9', fontFamily: 'Arial, sans-serif' }}>
      
      {/* SIDEBAR */}
      <div style={{ width: '250px', backgroundColor: '#343a40', color: 'white', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px', textAlign: 'center', borderBottom: '1px solid #4b545c' }}>
          <h2 style={{ color: '#ff69b4', margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px' }}>
            <FaFire style={{ marginRight: '10px' }}/> Admin Panel
          </h2>
        </div>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          <li onClick={() => setActiveTab('orders')} style={{ padding: '15px 20px', backgroundColor: activeTab === 'orders' ? '#007bff' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', borderLeft: activeTab === 'orders' ? '4px solid #fff' : '4px solid transparent', transition: '0.3s' }}>
            <FaBox style={{ marginRight: '10px' }}/> Quản lý đơn hàng
          </li>
          <li onClick={() => setActiveTab('products')} style={{ padding: '15px 20px', backgroundColor: activeTab === 'products' ? '#007bff' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', borderLeft: activeTab === 'products' ? '4px solid #fff' : '4px solid transparent', transition: '0.3s' }}>
            <FaFire style={{ marginRight: '10px' }}/> Quản lý sản phẩm
          </li>
          <li onClick={() => setActiveTab('customers')} style={{ padding: '15px 20px', backgroundColor: activeTab === 'customers' ? '#007bff' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', borderLeft: activeTab === 'customers' ? '4px solid #fff' : '4px solid transparent', transition: '0.3s' }}>
            <FaUser style={{ marginRight: '10px' }}/> Quản lý khách hàng
          </li>
          <li onClick={() => setActiveTab('reviews')} style={{ padding: '15px 20px', backgroundColor: activeTab === 'reviews' ? '#007bff' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', borderLeft: activeTab === 'reviews' ? '4px solid #fff' : '4px solid transparent', transition: '0.3s' }}>
            <FaStar style={{ marginRight: '10px' }}/> Quản lý đánh giá
          </li>
          <li onClick={() => setActiveTab('coupons')} style={{ padding: '15px 20px', backgroundColor: activeTab === 'coupons' ? '#007bff' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', borderLeft: activeTab === 'coupons' ? '4px solid #fff' : '4px solid transparent', transition: '0.3s' }}>
            <FaTags style={{ marginRight: '10px' }}/> Quản lý mã giảm giá
          </li>
        </ul>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <div style={{ backgroundColor: 'white', padding: '15px 30px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', borderBottom: '1px solid #dee2e6' }}>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', display: 'flex', alignItems: 'center', fontSize: '16px', fontWeight: 'bold' }}>
            <FaSignOutAlt style={{ marginRight: '5px' }} /> Đăng xuất Admin
          </button>
        </div>

        {/* THỐNG KÊ TỔNG QUAN */}
        <div style={{ padding: '20px 30px', backgroundColor: '#f8f9fa', borderBottom: '1px solid #dee2e6' }}>
          <h2 style={{ margin: '0 0 20px 0', color: '#333', fontSize: '24px' }}>📊 Thống Kê Tổng Quan</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            <div style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '25px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 15px rgba(102,126,234,0.3)',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
            onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '36px', fontWeight: 'bold' }}>{stats.totalOrders}</h3>
                <p style={{ margin: 0, fontSize: '16px', opacity: '0.9' }}>Tổng Đơn Hàng</p>
              </div>
              <FaBox style={{ fontSize: '48px', opacity: '0.7' }} />
            </div>
            
            <div style={{
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              color: 'white',
              padding: '25px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 15px rgba(245,87,108,0.3)',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
            onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '36px', fontWeight: 'bold' }}>{stats.totalRevenue.toLocaleString()} đ</h3>
                <p style={{ margin: 0, fontSize: '16px', opacity: '0.9' }}>Tổng Doanh Thu</p>
              </div>
              <FaMoneyBillWave style={{ fontSize: '48px', opacity: '0.7' }} />
            </div>
            
            <div style={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              color: 'white',
              padding: '25px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 15px rgba(79,172,254,0.3)',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
            onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '36px', fontWeight: 'bold' }}>{stats.totalProductsSold}</h3>
                <p style={{ margin: 0, fontSize: '16px', opacity: '0.9' }}>Tổng Sản Phẩm Đã Bán</p>
              </div>
              <FaFire style={{ fontSize: '48px', opacity: '0.7' }} />
            </div>
            
            <div style={{
              background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
              color: 'white',
              padding: '25px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 15px rgba(67,233,123,0.3)',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
            onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '36px', fontWeight: 'bold' }}>{stats.pendingOrders}</h3>
                <p style={{ margin: 0, fontSize: '16px', opacity: '0.9' }}>Đơn Chờ Xử Lý</p>
              </div>
              <FaUser style={{ fontSize: '48px', opacity: '0.7' }} />
            </div>
          </div>
        </div>

        <div style={{ padding: '30px' }}>
          {activeTab === 'orders' && renderOrdersTab()}
          {activeTab === 'products' && renderProductsTab()}
          {activeTab === 'customers' && renderCustomersTab()}
          {activeTab === 'reviews' && renderReviewsTab()}
          {activeTab === 'coupons' && renderCouponsTab()}
        </div>

        {/* MODAL (CỬA SỔ HIỆN LÊN ĐỂ NHẬP SẢN PHẨM) */}
        {showModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '700px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f0f0f0', paddingBottom: '15px', marginBottom: '20px' }}>
                <h2 style={{ margin: 0, color: '#333' }}>{isEditMode ? '✏️ Chỉnh Sửa Nến Thơm' : '✨ Thêm Nến Thơm Mới'}</h2>
                <FaTimes style={{ cursor: 'pointer', color: '#999', fontSize: '24px' }} onClick={closeModal} />
              </div>
              
              <form onSubmit={isEditMode ? handleSaveEdit : handleAddProduct}>
                <div style={{ display: 'flex', gap: '20px' }}>
                  
                  {/* CỘT TRÁI: THÔNG TIN CHỮ */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Mã sản phẩm:</label>
                      <input required type="text" placeholder="VD: NEN-001" value={newProduct.productCode} onChange={(e) => setNewProduct({...newProduct, productCode: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }} />
                    </div>
                    
                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Tên sản phẩm:</label>
                      <input required type="text" placeholder="Tên nến thơm..." value={newProduct.name} onChange={(e) => setNewProduct({...newProduct, name: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }} />
                    </div>

                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Giá tiền (VNĐ):</label>
                      <input required type="number" placeholder="VD: 150000" value={newProduct.price} onChange={(e) => setNewProduct({...newProduct, price: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }} />
                    </div>

                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Số lượng tồn kho:</label>
                      <input required type="number" placeholder="VD: 50" value={newProduct.stock} onChange={(e) => setNewProduct({...newProduct, stock: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }} />
                    </div>

                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Mô tả sản phẩm:</label>
                      <textarea required placeholder="Mùi hương, công dụng..." value={newProduct.description} onChange={(e) => setNewProduct({...newProduct, description: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', minHeight: '100px', marginTop: '5px' }} />
                    </div>
                  </div>

                  {/* CỘT PHẢI: UPLOAD HÌNH ẢNH */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Hình ảnh sản phẩm:</label>
                    
                    {/* KHUNG HIỂN THỊ ẢNH XEM TRƯỚC */}
                    <div style={{ width: '100%', height: '220px', border: '2px dashed #ccc', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9', overflow: 'hidden' }}>
                      {newProduct.image ? (
                        <img src={newProduct.image} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ color: '#aaa' }}>Chưa chọn ảnh nào</span>
                      )}
                    </div>

                    {/* NÚT CHỌN FILE TỪ MÁY TÍNH */}
                    <input 
                      required={!newProduct.image} 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      style={{ padding: '5px', marginTop: '10px' }}
                    />
                  </div>

                </div>
                
                <div style={{ borderTop: '2px solid #f0f0f0', marginTop: '20px', paddingTop: '20px', textAlign: 'right' }}>
                  <button type="button" onClick={closeModal} style={{ backgroundColor: '#f1f1f1', color: '#333', border: 'none', padding: '12px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginRight: '10px' }}>HỦY BỎ</button>
                  <button type="submit" style={{ backgroundColor: '#007bff', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>{isEditMode ? 'CẬP NHẬT' : 'LƯU VÀO KHO'}</button>
                </div>
              </form>

            </div>
          </div>
        )}

        {showCouponModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '600px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f0f0f0', paddingBottom: '15px', marginBottom: '20px' }}>
                <h2 style={{ margin: 0, color: '#333' }}>{isCouponEditMode ? '✏️ Chỉnh Sửa Mã Giảm Giá' : '✨ Thêm Mã Giảm Giá Mới'}</h2>
                <FaTimes style={{ cursor: 'pointer', color: '#999', fontSize: '24px' }} onClick={closeCouponModal} />
              </div>
              <form onSubmit={isCouponEditMode ? handleSaveCoupon : handleAddCoupon}>
                <div style={{ display: 'grid', gap: '15px' }}>
                  <div>
                    <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Mã giảm giá:</label>
                    <input
                      required
                      type="text"
                      placeholder="VD: SALE10"
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                      style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Giảm (VNĐ):</label>
                      <input
                        required
                        type="number"
                        min="0"
                        placeholder="VD: 50000"
                        value={couponForm.discount_amount}
                        onChange={(e) => setCouponForm({ ...couponForm, discount_amount: e.target.value })}
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Số lần sử dụng:</label>
                      <input
                        required
                        type="number"
                        min="1"
                        placeholder="VD: 10"
                        value={couponForm.usage_limit}
                        onChange={(e) => setCouponForm({ ...couponForm, usage_limit: e.target.value })}
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', alignItems: 'flex-end' }}>
                    <div>
                      <label style={{ fontWeight: 'bold', fontSize: '14px', color: '#555' }}>Ngày hết hạn:</label>
                      <input
                        required
                        type="date"
                        value={couponForm.valid_until}
                        onChange={(e) => setCouponForm({ ...couponForm, valid_until: e.target.value })}
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', marginTop: '5px' }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        id="coupon-active"
                        type="checkbox"
                        checked={couponForm.is_active}
                        onChange={(e) => setCouponForm({ ...couponForm, is_active: e.target.checked })}
                      />
                      <label htmlFor="coupon-active" style={{ fontWeight: 'bold', color: '#555' }}>Đang kích hoạt</label>
                    </div>
                  </div>
                </div>
                <div style={{ borderTop: '2px solid #f0f0f0', marginTop: '20px', paddingTop: '20px', textAlign: 'right' }}>
                  <button type="button" onClick={closeCouponModal} style={{ backgroundColor: '#f1f1f1', color: '#333', border: 'none', padding: '12px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginRight: '10px' }}>HỦY BỎ</button>
                  <button type="submit" style={{ backgroundColor: '#007bff', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>{isCouponEditMode ? 'CẬP NHẬT' : 'LƯU MÃ'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL CHI TIẾT ĐƠN HÀNG */}
        {showOrderDetail && selectedOrder && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '800px', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f0f0f0', paddingBottom: '15px', marginBottom: '20px' }}>
                <h2 style={{ margin: 0, color: '#333' }}>📋 Chi tiết đơn hàng #{selectedOrder.id}</h2>
                <FaTimes style={{ cursor: 'pointer', color: '#999', fontSize: '24px' }} onClick={() => setShowOrderDetail(false)} />
              </div>

              <div style={{ display: 'grid', gap: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <h3 style={{ marginBottom: '10px', color: '#555' }}>Thông tin khách hàng</h3>
                    <p><strong>Tên:</strong> {selectedOrder.customer_name}</p>
                    <p><strong>SĐT:</strong> {selectedOrder.customer_phone}</p>
                    <p><strong>Địa chỉ:</strong> {selectedOrder.customer_address}</p>
                  </div>
                  <div>
                    <h3 style={{ marginBottom: '10px', color: '#555' }}>Thông tin đơn hàng</h3>
                    <p><strong>Ngày đặt:</strong> {new Date(selectedOrder.created_at).toLocaleString('vi-VN')}</p>
                    <p><strong>Số sản phẩm:</strong> {selectedOrder.cartItems?.reduce((sum, it) => sum + Number(it.quantity || 0), 0) ?? 0}</p>
                    <p><strong>Trạng thái:</strong> 
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        marginLeft: '8px',
                        backgroundColor: selectedOrder.status === 'completed' ? '#d4edda' : selectedOrder.status === 'delivering' ? '#fff3cd' : selectedOrder.status === 'paid' ? '#e2e3ff' : selectedOrder.status === 'frozen' ? '#f8d7da' : '#f8d7da',
                        color: selectedOrder.status === 'completed' ? '#155724' : selectedOrder.status === 'delivering' ? '#856404' : selectedOrder.status === 'paid' ? '#383d7a' : '#721c24'
                      }}>
                        {selectedOrder.status === 'completed' ? '✅ Hoàn thành' : selectedOrder.status === 'delivering' ? '🚚 Đang giao' : selectedOrder.status === 'paid' ? '💳 Đã thanh toán' : selectedOrder.status === 'pending' ? '⏳ Chờ xử lý' : selectedOrder.status}
                      </span>
                    </p>
                    <p><strong>Tổng tiền:</strong> <span style={{ color: '#ff69b4', fontWeight: 'bold', fontSize: '18px' }}>{selectedOrder.total_amount.toLocaleString()} đ</span></p>
                  </div>
                </div>

                <div>
                  <h3 style={{ marginBottom: '15px', color: '#555' }}>Danh sách sản phẩm</h3>
                  {selectedOrder.cartItems && selectedOrder.cartItems.length > 0 ? (
                    <div style={{ display: 'grid', gap: '10px' }}>
                      {selectedOrder.cartItems.map((item, index) => (
                        <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
                          <img src={item.image} alt={item.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '5px' }} />
                          <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 5px 0', color: '#333' }}>{item.name}</h4>
                            <p style={{ margin: 0, color: '#666' }}>
                              Số lượng: {item.quantity} | Đơn giá: {item.price.toLocaleString()} đ
                            </p>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ margin: 0, color: '#ff69b4', fontWeight: 'bold', fontSize: '16px' }}>
                              {(item.quantity * item.price).toLocaleString()} đ
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '15px', backgroundColor: '#fff3cd', borderRadius: '8px', color: '#856404' }}>
                      Không có sản phẩm trong đơn hàng.
                    </div>
                  )}
                </div>
              </div>

              <div style={{ borderTop: '2px solid #f0f0f0', marginTop: '20px', paddingTop: '20px', textAlign: 'right' }}>
                <button onClick={() => setShowOrderDetail(false)} style={{ backgroundColor: '#6c757d', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;