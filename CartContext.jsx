import { createContext, useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);

  // Lấy thông tin user từ localStorage
  const getUserId = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.id;
  };

  // 1. TẢI GIỎ HÀNG TỪ SERVER
  const loadCart = async () => {
    const userId = getUserId();
    if (!userId) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/cart/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setCart(data);
      }
    } catch (error) {
      console.error('Lỗi tải giỏ hàng:', error);
    } finally {
      setLoading(false);
    }
  };

  // 2. THÊM VÀO GIỎ HÀNG
  const addToCart = async (product) => {
    const userId = getUserId();
    if (!userId) {
      alert('Vui lòng đăng nhập để thêm vào giỏ hàng!');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/cart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          productId: product.id,
          quantity: 1
        })
      });

      if (response.ok) {
        alert(`Đã thêm "${product.name}" vào giỏ hàng thành công! 🛒`);
        await loadCart(); // Tải lại giỏ hàng
      } else {
        const error = await response.json();
        alert(error.error || 'Lỗi thêm vào giỏ hàng');
      }
    } catch (error) {
      console.error('Lỗi thêm giỏ hàng:', error);
    }
  };

  // 3. CẬP NHẬT SỐ LƯỢNG
  const updateQuantity = async (cartItemId, quantity) => {
    try {
      const response = await fetch(`${API_URL}/cart/${cartItemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });

      if (response.ok) {
        await loadCart();
      } else {
        alert('Lỗi cập nhật số lượng');
      }
    } catch (error) {
      console.error('Lỗi cập nhật giỏ hàng:', error);
    }
  };

  // 4. XÓA KHỎI GIỎ HÀNG
  const removeFromCart = async (cartItemId) => {
    try {
      const response = await fetch(`${API_URL}/cart/${cartItemId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await loadCart();
      } else {
        alert('Lỗi xóa khỏi giỏ hàng');
      }
    } catch (error) {
      console.error('Lỗi xóa giỏ hàng:', error);
    }
  };

  // 5. XÓA TOÀN BỘ GIỎ HÀNG
  const clearCart = async () => {
    const userId = getUserId();
    if (!userId) return;

    try {
      const response = await fetch(`${API_URL}/cart/user/${userId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setCart([]);
      }
    } catch (error) {
      console.error('Lỗi xóa giỏ hàng:', error);
    }
  };

  // Tải giỏ hàng khi component mount hoặc user thay đổi
  useEffect(() => {
    loadCart();
  }, []);

  // Hàm helper cho CartPage để tăng/giảm số lượng
  const handleQuantityChange = (cartItemId, currentQuantity, change) => {
    const newQuantity = currentQuantity + change;
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
    } else {
      updateQuantity(cartItemId, newQuantity);
    }
  };

  return (
    <CartContext.Provider 
      value={{ 
        cart, 
        addToCart, 
        removeFromCart, 
        updateQuantity,
        handleQuantityChange,
        clearCart,
        loading,
        loadCart 
      }}
    >
      {children}
    </CartContext.Provider>
  );
};