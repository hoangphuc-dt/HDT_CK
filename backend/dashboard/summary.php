<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
require_role(['Admin']);
$pdo = getDB();

$pending = (int)$pdo->query("SELECT COUNT(*) FROM DonHang WHERE trangThaiDon IN ('Chờ xử lý', 'Chờ xác nhận', 'Chờ khách thanh toán', 'Chờ xác nhận thanh toán')")->fetchColumn();
$crafting = (int)$pdo->query("SELECT COUNT(*) FROM DonHang WHERE trangThaiDon IN ('Đang làm', 'Đang chế tác')")->fetchColumn();
$delivery = (int)$pdo->query("SELECT COUNT(*) FROM DonHang WHERE trangThaiDon = 'Chờ giao hàng'")->fetchColumn();
$depositThisMonth = (float)$pdo->query("SELECT COALESCE(SUM(soTien), 0) FROM ThanhToan WHERE trangThai = 'Thành công' AND loaiKhoan = 'Đặt cọc' AND ngayThanhToan >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND ngayThanhToan < DATE_ADD(DATE_FORMAT(CURRENT_DATE, '%Y-%m-01'), INTERVAL 1 MONTH)")->fetchColumn();
$completedPaymentsThisMonth = (float)$pdo->query("SELECT COALESCE(SUM(t.soTien), 0) FROM ThanhToan t JOIN DonHang d ON d.maDonHang = t.maDonHang WHERE t.trangThai = 'Thành công' AND t.loaiKhoan = 'Thanh toán sau hoàn tất' AND d.trangThaiDon = 'Hoàn tất' AND t.ngayThanhToan >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND t.ngayThanhToan < DATE_ADD(DATE_FORMAT(CURRENT_DATE, '%Y-%m-01'), INTERVAL 1 MONTH)")->fetchColumn();
$lowStock = (int)$pdo->query('SELECT COUNT(*) FROM NguyenVatLieu WHERE soLuongTon <= nguongCanhBao')->fetchColumn();
$recent = $pdo->query(
    'SELECT d.maDonHang, d.loaiDon, d.trangThaiDon, d.ngayTao, k.hoTen
     FROM DonHang d JOIN KhachHang k ON k.maKhachHang = d.maKhachHang
     ORDER BY d.ngayTao DESC LIMIT 8'
)->fetchAll();

json_ok([
    'donCanXuLy' => $pending,
    'donDangCheTac' => $crafting,
    'donChoGiao' => $delivery,
    'tienCocThuThangNay' => $depositThisMonth,
    'tienThanhToanDonHoanTatThangNay' => $completedPaymentsThisMonth,
    'nguyenLieuCanChuY' => $lowStock,
    'donGanDay' => $recent,
]);
