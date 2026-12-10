import { useContext, useState, useEffect } from 'react';
import { CartContext } from '../context/CartContext.jsx';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/Cart.css';

const API_URL = 'http://localhost:5000/api';

const CartPage = () => {
  const { cart, removeFromCart, handleQuantityChange, clearCart } = useContext(CartContext);
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponId, setCouponId] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loadingCoupon, setLoadingCoupon] = useState(false);

  const user = JSON.parse(localStorage.getItem('user'));

  // State lưu thông tin khách hàng nhập vào form
  const [customerInfo, setCustomerInfo] = useState({
    name: user?.username || '',
    phone: '',
    address: ''
  });

  const totalPrice = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  const finalPrice = Math.max(0, totalPrice - couponDiscount);

  // Hàm xử lý khi người dùng gõ vào ô input
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '');
      setCustomerInfo({ ...customerInfo, phone: digitsOnly.slice(0, 10) });
      return;
    }
    setCustomerInfo({ ...customerInfo, [name]: value });
  };

  // Hàm áp dụng coupon
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      alert('Vui lòng nhập mã giảm giá!');
      return;
    }

    try {
      setLoadingCoupon(true);
      const response = await axios.post(`${API_URL}/coupons/validate`, {
        code: couponCode
      });

      const coupon = response.data.discount;
      setCouponDiscount(coupon.discount_amount);
      setCouponId(coupon.id);
      setAppliedCoupon(coupon.code);
      alert(`✅ Áp dụng mã "${coupon.code}" thành công! Giảm ${coupon.discount_amount.toLocaleString()}đ`);
      setCouponCode('');
    } catch (error) {
      const message = error.response?.data?.error || 'Mã giảm giá không hợp lệ';
      alert(message);
      setCouponCode('');
    } finally {
      setLoadingCoupon(false);
    }
  };

  // Hàm bỏ coupon
  const handleRemoveCoupon = () => {
    setCouponDiscount(0);
    setCouponId(null);
    setAppliedCoupon(null);
    alert('Đã bỏ mã giảm giá');
  };

  // Hàm GỬI ĐƠN HÀNG xuống Backend
  const handleCheckout = async () => {
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.address) {
      alert("Vui lòng điền đầy đủ Tên, Số điện thoại và Địa chỉ giao hàng!");
      return;
    }

    if (customerInfo.phone.length !== 10) {
      alert("Số điện thoại phải gồm đúng 10 chữ số!");
      return;
    }

    if (cart.length === 0) {
      alert("Giỏ hàng đang trống!");
      return;
    }

    try {
      // Chuyển đổi cart data từ API format sang format cho order
      const cartItems = cart.map(item => ({
        id: item.product_id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image
      }));

      if (paymentMethod === 'VNPAY') {
        const response = await axios.post(`${API_URL}/create_payment_url`, { 
          amount: finalPrice,
          orderInfo: `Thanh toan don hang cua ${customerInfo.name}`
        });
        window.location.href = response.data.url;
      } else {
        // Tạo đơn hàng
        const orderResponse = await axios.post(`${API_URL}/orders`, {
          customer_name: customerInfo.name,
          customer_phone: customerInfo.phone,
          customer_address: customerInfo.address,
          total_amount: finalPrice,
          cartItems: cartItems,
          userId: user?.id || null,
          coupon_id: couponId || null
        });

        const orderId = orderResponse.data.orderId;

        // Nếu có coupon, giảm usage_limit
        if (couponId) {
          await axios.put(`${API_URL}/coupons/${couponId}/use`);
        }

        // Lưu thông tin thanh toán
        await axios.post(`${API_URL}/payments`, {
          orderId: orderId,
          amount: finalPrice,
          status: 'success'
        });

        alert("🎉 Đặt hàng thành công! Chúng tôi sẽ sớm liên hệ với bạn.");
        
        // Xóa giỏ hàng server-side
        await clearCart();
        
        navigate('/account');
      }
    } catch (error) {
      console.error("Lỗi đặt hàng:", error);
      alert("Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại!");
    }
  };

  return (
    <div className="cart-page">
      <div className="container">
        <h2 style={{ color: '#ff69b4', marginBottom: '30px' }}>🛒 Giỏ Hàng Của Bạn</h2>
        
        <div className="cart-content">
          {/* CỘT TRÁI: HIỂN THỊ GIỎ HÀNG */}
          <div className="cart-items-section">
            {cart.length === 0 ? (
              <div className="empty-cart">
                <p>Giỏ hàng đang trống.</p>
                <Link to="/products" className="continue-shopping-link">Quay lại mua sắm</Link>
              </div>
            ) : (
              <div className="cart-items-list">
                {cart.map((item) => (
                  <div key={item.cart_item_id} className="cart-item">
                    <div className="item-image-section">
                      <img src={item.image} alt={item.name} className="item-image" />
                    </div>

                    <div className="item-info-section">
                      <Link to={`/product/${item.product_id}`} className="item-name">
                        {item.name}
                      </Link>
                      <p className="item-price">{item.price.toLocaleString()} đ</p>
                    </div>

                    <div className="item-quantity-section">
                      <button 
                        onClick={() => handleQuantityChange(item.cart_item_id, item.quantity, -1)}
                        className="qty-btn"
                      >
                        −
                      </button>
                      <span className="qty-value">{item.quantity}</span>
                      <button 
                        onClick={() => handleQuantityChange(item.cart_item_id, item.quantity, 1)}
                        className="qty-btn"
                      >
                        +
                      </button>
                    </div>

                    <div className="item-total-section">
                      <p className="item-total">{(item.price * item.quantity).toLocaleString()} đ</p>
                      <button 
                        onClick={() => removeFromCart(item.cart_item_id)}
                        className="remove-btn"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CỘT PHẢI: FORM THANH TOÁN */}
          {cart.length > 0 && (
            <div className="checkout-section">
              <div className="checkout-box">
                <h3>Thông Tin Giao Hàng</h3>
                
                <input 
                  type="text" 
                  name="name" 
                  placeholder="Họ và tên người nhận" 
                  value={customerInfo.name} 
                  onChange={handleInputChange}
                  className="input-field"
                />
                
                <input 
                  type="tel" 
                  name="phone" 
                  placeholder="Số điện thoại (10 chữ số)" 
                  value={customerInfo.phone} 
                  onChange={handleInputChange}
                  inputMode="numeric"
                  maxLength={10}
                  className="input-field"
                />
                
                <textarea 
                  name="address" 
                  placeholder="Địa chỉ giao hàng chi tiết" 
                  value={customerInfo.address} 
                  onChange={handleInputChange}
                  rows="3"
                  className="input-field"
                />

                {/* Mã giảm giá */}
                <div className="coupon-section">
                  <h3>Mã Giảm Giá</h3>
                  {appliedCoupon ? (
                    <div className="coupon-applied">
                      <span>✅ Đã áp dụng: <strong>{appliedCoupon}</strong></span>
                      <span className="discount-amount">-{couponDiscount.toLocaleString()}đ</span>
                      <button onClick={handleRemoveCoupon} className="remove-coupon-btn">
                        Bỏ mã
                      </button>
                    </div>
                  ) : (
                    <div className="coupon-input-group">
                      <input 
                        type="text" 
                        placeholder="Nhập mã giảm giá..." 
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        className="coupon-input"
                      />
                      <button 
                        onClick={handleApplyCoupon}
                        disabled={loadingCoupon}
                        className="apply-coupon-btn"
                      >
                        {loadingCoupon ? '...' : 'Áp dụng'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Tính toán tổng cộng */}
                <div className="price-summary">
                  <div className="price-row">
                    <span>Tổng sản phẩm:</span>
                    <span className="price-value">{totalPrice.toLocaleString()}đ</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="price-row discount">
                      <span>Giảm giá:</span>
                      <span className="price-value">-{couponDiscount.toLocaleString()}đ</span>
                    </div>
                  )}
                  <div className="price-row total">
                    <span>Tổng thanh toán:</span>
                    <span className="final-price">{finalPrice.toLocaleString()}đ</span>
                  </div>
                </div>

                {/* Phương thức thanh toán */}
                <h3>Phương Thức Thanh Toán</h3>
                <div className="payment-methods">
                  <label className="payment-option">
                    <input 
                      type="radio" 
                      name="payment" 
                      value="COD" 
                      checked={paymentMethod === 'COD'} 
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span>💵 Thanh toán khi nhận hàng (COD)</span>
                  </label>
                  <label className="payment-option">
                    <input 
                      type="radio" 
                      name="payment" 
                      value="VNPAY" 
                      checked={paymentMethod === 'VNPAY'} 
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span>💳 Thanh toán qua thẻ ATM / VNPay</span>
                  </label>
                </div>

                {/* Nút đặt hàng */}
                <button onClick={handleCheckout} className="checkout-btn">
                  ĐẶT HÀNG NGAY
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CartPage;