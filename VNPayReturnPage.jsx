import { Link, useLocation } from 'react-router-dom';

const VNPayReturnPage = () => {
  // Lấy đường link hiện tại (chứa các thông số VNPay trả về)
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  
  // Lấy mã phản hồi (00 nghĩa là thành công) và số tiền
  const responseCode = queryParams.get('vnp_ResponseCode');
  const amount = queryParams.get('vnp_Amount');

  const isSuccess = responseCode === '00';

  return (
    <div style={{ padding: '50px 20px', textAlign: 'center', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', maxWidth: '600px', width: '100%' }}>
        
        {isSuccess ? (
          <div>
            <div style={{ fontSize: '60px', marginBottom: '20px' }}>✅</div>
            <h1 style={{ color: '#28a745', fontSize: '32px', marginBottom: '15px' }}>Thanh Toán Thành Công!</h1>
            <p style={{ fontSize: '18px', color: '#555', lineHeight: '1.6' }}>
              Cảm ơn bạn đã mua sắm tại Tiệm Nến Thơm.<br/>
              Số tiền <strong>{(amount / 100).toLocaleString()} VNĐ</strong> đã được thanh toán qua hệ thống VNPay.
            </p>
            <Link to="/" style={{ display: 'inline-block', marginTop: '30px', padding: '12px 30px', backgroundColor: '#ff69b4', color: 'white', textDecoration: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '16px' }}>
              Quay về Trang Chủ
            </Link>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '60px', marginBottom: '20px' }}>❌</div>
            <h1 style={{ color: '#dc3545', fontSize: '32px', marginBottom: '15px' }}>Thanh Toán Thất Bại!</h1>
            <p style={{ fontSize: '18px', color: '#555', lineHeight: '1.6' }}>
              Giao dịch đã bị hủy hoặc có lỗi xảy ra trong quá trình xử lý.<br/>
              Vui lòng kiểm tra lại số dư hoặc thử thanh toán lại.
            </p>
            <Link to="/cart" style={{ display: 'inline-block', marginTop: '30px', padding: '12px 30px', backgroundColor: '#6c757d', color: 'white', textDecoration: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '16px' }}>
              Quay lại Giỏ Hàng
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};

export default VNPayReturnPage;