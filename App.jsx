import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import CartPage from './pages/CartPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import { CartProvider } from './context/CartContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminRoute from './pages/AdminRoute.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import VNPayReturnPage from './pages/VNPayReturnPage.jsx';
import AccountPage from './pages/AccountPage.jsx';

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        {/* Header luôn nằm trên cùng */}
        <Header /> 
        
        {/* Phần nội dung thay đổi ở giữa */}
        <div style={{ minHeight: '80vh' }}>
          <Routes >
            <Route path="/vnpay_return" element={<VNPayReturnPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/cart" element={<CartPage />} />
          </Routes>
        </div>

        
        <Footer />
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;