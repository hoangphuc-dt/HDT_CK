# Vui Vẻ Handmade

Ứng dụng web quản lý cửa hàng handmade, gồm khu vực quản trị dành cho nhân viên và khu vực mua sắm, theo dõi đơn dành cho khách hàng. Giao diện được xây dựng bằng HTML, CSS và JavaScript; các chức năng dữ liệu sử dụng PHP và MySQL.

## Chức năng

### Khách hàng

- Đăng ký, đăng nhập và quản lý thông tin tài khoản.
- Xem sản phẩm đang bán và tạo đơn mua sản phẩm có sẵn.
- Gửi yêu cầu đặt làm riêng với tên sản phẩm, mô tả, màu sắc, kích thước, số lượng và ngày hẹn.
- Theo dõi trạng thái đơn, thông tin báo giá và tiền cọc; xác nhận đã thanh toán cọc hoặc hủy yêu cầu khi đơn còn chờ xác nhận.

### Quản trị viên

- Xem bảng điều khiển tổng quan và danh sách đơn hàng.
- Tiếp nhận yêu cầu đặt làm, xem thông tin khách và các thông số sản phẩm, báo giá và xác nhận tiền cọc.
- Quản lý sản phẩm, nguyên vật liệu, tài khoản và vai trò.
- Theo dõi, cập nhật công việc chế tác.
- Xem báo cáo doanh thu.

## Công nghệ

- Frontend: HTML, CSS, JavaScript thuần.
- Backend: PHP.
- Cơ sở dữ liệu: MySQL.

## Cài đặt và chạy

1. Clone dự án:

   ```bash
   git clone https://github.com/hoangphuc-dt/HDT_CK.git
   cd HDT_CK
   ```

2. Tạo cơ sở dữ liệu MySQL và nạp cấu trúc từ `database/schema.sql`.

3. Sao chép `backend/config/database.example.php` thành `backend/config/database.php`, sau đó điền thông tin máy chủ, tên cơ sở dữ liệu, tài khoản và mật khẩu MySQL.

4. Đặt dự án trong thư mục máy chủ web có hỗ trợ PHP (chẳng hạn Apache), hoặc chạy máy chủ PHP tích hợp từ thư mục dự án:

   ```bash
   php -S localhost:8000
   ```

5. Mở `http://localhost:8000` trên trình duyệt. Không mở trực tiếp các tệp HTML bằng đường dẫn `file://`, vì ứng dụng cần gọi các API PHP.

## Luồng đặt làm riêng

Khách gửi yêu cầu đặt làm và theo dõi đơn trong tài khoản. Quản trị viên xem chi tiết yêu cầu, nhập tổng giá để gửi báo giá; tiền cọc được tính bằng 20% tổng giá. Sau khi khách báo đã thanh toán và quản trị viên xác nhận đã nhận cọc, đơn được chuyển sang quy trình chế tác.

## Cấu trúc chính

- `index.html`: trang đăng nhập và đăng ký.
- `admin.html`: giao diện quản trị.
- `customer.html`: giao diện khách hàng.
- `js/`, `css/`: mã giao diện và xử lý phía trình duyệt.
- `backend/`: API PHP cho xác thực, đơn hàng, sản phẩm, kho, chế tác và báo cáo.
- `database/schema.sql`: cấu trúc cơ sở dữ liệu.

## Lưu ý

Thanh toán trực tuyến chưa được tích hợp; việc xác nhận tiền cọc được thực hiện qua trạng thái đơn trong hệ thống.
