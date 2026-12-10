import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { CartContext } from '../context/CartContext.jsx';

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  
  // Lấy hàm addToCart từ kho CartContext ra để xài
  const { addToCart } = useContext(CartContext); 

  // Danh sách 3 ảnh Banner cực đẹp
  const bannerImages = [
    '/images/banner1.png',
    '/images/banner2.png',
    '/images/banner3.png'
  ];

  // Hiệu ứng tự động chuyển banner sau mỗi 3 giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev === bannerImages.length - 1 ? 0 : prev + 1));
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  // Lấy dữ liệu sản phẩm từ Backend
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/products');
        // Lấy 6 sản phẩm đầu tiên làm sản phẩm nổi bật
        setProducts(response.data.slice(0, 6));
      } catch (error) {
        console.error("Lỗi khi lấy dữ liệu:", error);
      }
    };
    fetchProducts();
  }, []);

  return (
    <div style={{ padding: '20px' }}>
      
      {/* HERO SECTION - GIỚI THIỆU CỬA HÀNG */}
      <div style={{
        background: 'linear-gradient(135deg, #ffe4e1 0%, #ffb6c1 100%)',
        padding: '60px 20px',
        textAlign: 'center',
        marginBottom: '40px',
        borderRadius: '20px',
        boxShadow: '0 8px 25px rgba(255,105,180,0.2)'
      }}>
        <h1 style={{
          fontSize: '48px',
          color: '#333',
          marginBottom: '20px',
          fontWeight: 'bold',
          textShadow: '2px 2px 4px rgba(0,0,0,0.1)'
        }}>
          🌸 Chào Mừng Đến Với Cửa Hàng Nến Thơm 🌸
        </h1>
        <p style={{
          fontSize: '20px',
          color: '#555',
          marginBottom: '30px',
          maxWidth: '800px',
          margin: '0 auto 30px auto',
          lineHeight: '1.6'
        }}>
          Khám phá bộ sưu tập nến thơm tinh tế với hương thơm tự nhiên, 
          mang đến không gian ấm áp và thư giãn cho ngôi nhà của bạn.
        </p>
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/products" style={{
            display: 'inline-block',
            padding: '15px 30px',
            backgroundColor: '#ff69b4',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '25px',
            fontWeight: 'bold',
            fontSize: '18px',
            transition: 'all 0.3s',
            boxShadow: '0 4px 15px rgba(255,105,180,0.3)'
          }}
          onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
            🛍️ Mua Sắm Ngay
          </Link>
          <Link to="/about" style={{
            display: 'inline-block',
            padding: '15px 30px',
            backgroundColor: 'transparent',
            color: '#ff69b4',
            textDecoration: 'none',
            border: '2px solid #ff69b4',
            borderRadius: '25px',
            fontWeight: 'bold',
            fontSize: '18px',
            transition: 'all 0.3s'
          }}
          onMouseOver={(e) => {
            e.target.style.backgroundColor = '#ff69b4';
            e.target.style.color = 'white';
          }}
          onMouseOut={(e) => {
            e.target.style.backgroundColor = 'transparent';
            e.target.style.color = '#ff69b4';
          }}>
            📖 Tìm Hiểu Thêm
          </Link>
        </div>
      </div>
      
      {/* KHỐI SLIDER BANNER */}
      <div style={{
        width: '100%',
        maxWidth: '1200px', // Giới hạn độ rộng tối đa cho đẹp
        margin: '0 auto 40px auto', // Canh giữa
        height: '400px',
        backgroundImage: `url("${bannerImages[currentBanner]}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '12px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
        transition: 'background-image 0.5s ease-in-out' // Hiệu ứng chuyển mượt mà
      }}>
        
      </div>

      <h2 style={{ textAlign: 'center', color: '#555', marginBottom: '30px' }}>Sản Phẩm Nổi Bật</h2>
      
      {/* DANH SÁCH SẢN PHẨM */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px', justifyContent: 'center', maxWidth: '1200px', margin: '0 auto' }}>
        {products.map((product) => (
          <div key={product.id} style={{ backgroundColor: 'white', border: '1px solid #eee', padding: '20px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(0,0,0,0.08)', transition: 'transform 0.3s, box-shadow 0.3s', cursor: 'pointer' }}
               onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)'; }}
               onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.08)'; }}>
            <img src={product.image} alt={product.name} style={{width: '100%', height: '250px', objectFit: 'cover', borderRadius: '10px', marginBottom: '15px'}}/>
            <h3 style={{ fontSize: '20px', margin: '0 0 10px 0', color: '#333', textAlign: 'center' }}>{product.name}</h3>
            <p style={{ color: '#ff69b4', fontWeight: 'bold', fontSize: '24px', margin: '10px 0', textAlign: 'center' }}>{product.price.toLocaleString()} VNĐ</p>
            <p style={{ color: '#777', fontSize: '14px', height: '50px', overflow: 'hidden', marginBottom: '15px', lineHeight: '1.5', textAlign: 'center' }}>{product.description}</p>
            
            {/* NÚT THÊM VÀO GIỎ ĐÃ ĐƯỢC GẮN SỰ KIỆN onClick */}
            <button 
              onClick={() => addToCart(product)} 
              style={{ width: '100%', padding: '14px', background: 'linear-gradient(45deg, #ff69b4, #ff1493)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', transition: 'all 0.3s' }}
              onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
              onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
            >
              🛒 Thêm vào giỏ
            </button>
            
          </div>
        ))}
      </div>

      {/* NÚT XEM TẤT CẢ SẢN PHẨM */}
      <div style={{ textAlign: 'center', marginTop: '40px' }}>
        <Link to="/products" style={{ display: 'inline-block', padding: '15px 30px', backgroundColor: '#ff69b4', color: 'white', textDecoration: 'none', borderRadius: '25px', fontWeight: 'bold', fontSize: '18px', transition: 'all 0.3s' }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#ff1493'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#ff69b4'}>
          Xem Tất Cả Sản Phẩm →
        </Link>
      </div>

      {/* SECTION TÍNH NĂNG CỬA HÀNG */}
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '60px 20px',
        marginTop: '60px',
        borderRadius: '20px'
      }}>
        <h2 style={{
          textAlign: 'center',
          color: '#333',
          marginBottom: '50px',
          fontSize: '36px',
          fontWeight: 'bold'
        }}>
          Tại Sao Chọn Chúng Tôi?
        </h2>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '30px',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <div style={{
            textAlign: 'center',
            padding: '30px',
            backgroundColor: 'white',
            borderRadius: '15px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
            transition: 'transform 0.3s'
          }}
          onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🌿</div>
            <h3 style={{ fontSize: '24px', color: '#333', marginBottom: '15px' }}>Hương Thơm Tự Nhiên</h3>
            <p style={{ color: '#666', lineHeight: '1.6' }}>
              Sử dụng 100% tinh dầu tự nhiên, không chất bảo quản, 
              mang đến hương thơm tinh khiết và thư giãn.
            </p>
          </div>
          
          <div style={{
            textAlign: 'center',
            padding: '30px',
            backgroundColor: 'white',
            borderRadius: '15px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
            transition: 'transform 0.3s'
          }}
          onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🚚</div>
            <h3 style={{ fontSize: '24px', color: '#333', marginBottom: '15px' }}>Giao Hàng Nhanh</h3>
            <p style={{ color: '#666', lineHeight: '1.6' }}>
              Giao hàng tận nơi trong 24-48 giờ, 
              đóng gói cẩn thận đảm bảo sản phẩm luôn nguyên vẹn.
            </p>
          </div>
          
          <div style={{
            textAlign: 'center',
            padding: '30px',
            backgroundColor: 'white',
            borderRadius: '15px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
            transition: 'transform 0.3s'
          }}
          onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>💳</div>
            <h3 style={{ fontSize: '24px', color: '#333', marginBottom: '15px' }}>Thanh Toán An Toàn</h3>
            <p style={{ color: '#666', lineHeight: '1.6' }}>
              Hỗ trợ thanh toán qua VNPay, đảm bảo an toàn 
              và bảo mật thông tin khách hàng.
            </p>
          </div>
          
          <div style={{
            textAlign: 'center',
            padding: '30px',
            backgroundColor: 'white',
            borderRadius: '15px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
            transition: 'transform 0.3s'
          }}
          onMouseOver={(e) => e.target.style.transform = 'translateY(-5px)'}
          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>⭐</div>
            <h3 style={{ fontSize: '24px', color: '#333', marginBottom: '15px' }}>Chất Lượng Đảm Bảo</h3>
            <p style={{ color: '#666', lineHeight: '1.6' }}>
              Cam kết chất lượng sản phẩm, hỗ trợ đổi trả 
              trong 7 ngày nếu có lỗi từ nhà sản xuất.
            </p>
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default HomePage;