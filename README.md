# Vui Vẻ Handmade – Hệ thống quản lý cửa hàng

Hệ thống cửa hàng handmade Vui Vẻ có giao diện riêng cho quản trị viên và khách hàng.

## Các màn hình

- **Đăng nhập/đăng ký** (`index.html`): đăng ký khách hàng tạo đồng thời hồ sơ và tài khoản liên kết, sau đó tự đăng nhập.
- **Quản trị** (`admin.html`): bảng điều khiển, đơn hàng, đặt làm, sản phẩm, kho, chế tác và báo cáo.
- **Khách hàng** (`customer.html`): xem sản phẩm, gửi yêu cầu đặt làm, theo dõi đơn và tài khoản cá nhân.
- **Bảng điều khiển**: tổng quan đơn mới, đơn đang chế tác, nguyên liệu cần chú ý.
- **Đơn hàng**: tìm kiếm và lọc đơn theo trạng thái.
- **Đặt làm riêng**: ghi nhận yêu cầu sản phẩm theo ý tưởng của khách.
- **Sản phẩm**: danh sách sản phẩm có sẵn.
- **Kho & nguyên liệu**: theo dõi số lượng hàng hóa và nguyên vật liệu.
- **Chế tác**: công việc được giao cho thợ thủ công.
- **Báo cáo**: doanh thu theo tháng, tách theo hàng có sẵn và đặt làm riêng.
- **Khách hàng theo dõi đơn**: tiến trình xử lý đơn của khách.



1. Clone repo:
   ```bash
   git clone https://github.com/hoangphuc-dt/HDT_CK.git
   ```
2. Cấu hình MySQL theo `backend/config/database.example.php` và nạp `database/schema.sql`.
3. Chạy dự án qua PHP server hoặc Apache, sau đó mở `index.html` qua `http://localhost`.

## Ghi chú
Đăng nhập/đăng ký, quản lý sản phẩm, đặt đơn bán sẵn, yêu cầu đặt làm riêng và tra cứu đơn dùng backend PHP/MySQL. Đơn bán sẵn trừ tồn kho trong transaction; đơn đặt làm được báo giá trước khi chuyển sang chế tác. Admin cập nhật trạng thái theo đúng luồng đơn. Thanh toán online chưa được tích hợp.
