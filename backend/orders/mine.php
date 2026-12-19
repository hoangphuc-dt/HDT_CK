<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
$user = require_role(['KhachHang']);
if (empty($user['maKhachHang'])) {
    json_error('Tài khoản khách hàng chưa được liên kết với hồ sơ khách hàng', 422);
}

$pdo = getDB();
$ordersStmt = $pdo->prepare(
    "SELECT d.maDonHang, d.ngayTao, d.loaiDon, d.tongTien, d.tienCoc, d.trangThaiDon, d.ghiChu,
            COALESCE((SELECT SUM(t.soTien) FROM ThanhToan t WHERE t.maDonHang = d.maDonHang AND t.loaiKhoan = 'Đặt cọc' AND t.trangThai = 'Thành công'), 0) AS tienCocDaNhan
     FROM DonHang d WHERE d.maKhachHang = :customer ORDER BY d.ngayTao DESC, d.maDonHang DESC"
);
$ordersStmt->execute([':customer' => $user['maKhachHang']]);
$orders = $ordersStmt->fetchAll();
$linesStmt = $pdo->prepare(
    'SELECT c.soLuong, c.donGia, c.thanhTien, p.maSanPham, p.tenSanPham, p.hinhAnh
     FROM ChiTietDonHang c JOIN SanPham p ON p.maSanPham = c.maSanPham
     WHERE c.maDonHang = :orderId'
);
$customStmt = $pdo->prepare(
    'SELECT moTa, mauSac, kichThuoc, yeuCauTuyChinh, ngayHen
     FROM YeuCauCheTac WHERE maDonHang = :orderId'
);
foreach ($orders as &$order) {
    $linesStmt->execute([':orderId' => $order['maDonHang']]);
    $order['items'] = $linesStmt->fetchAll();
    $customStmt->execute([':orderId' => $order['maDonHang']]);
    $order['yeuCauCheTac'] = $customStmt->fetch() ?: null;
}
unset($order);

json_ok($orders);
