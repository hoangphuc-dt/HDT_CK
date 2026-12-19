<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
require_role(['Admin']);

$pdo = getDB();
$orders = $pdo->query(
    "SELECT d.maDonHang, d.ngayTao, d.loaiDon, d.tongTien, d.tienCoc, d.trangThaiDon, d.ghiChu,
            COALESCE((SELECT SUM(t.soTien) FROM ThanhToan t WHERE t.maDonHang = d.maDonHang AND t.loaiKhoan = 'Đặt cọc' AND t.trangThai = 'Thành công'), 0) AS tienCocDaNhan,
            k.hoTen, k.soDienThoai, r.moTa AS yeuCau,
            r.mauSac, r.kichThuoc, r.yeuCauTuyChinh, r.ngayHen
     FROM DonHang d JOIN KhachHang k ON k.maKhachHang = d.maKhachHang
     LEFT JOIN YeuCauCheTac r ON r.maDonHang = d.maDonHang
     ORDER BY d.ngayTao DESC, d.maDonHang DESC"
)->fetchAll();
$lines = $pdo->prepare(
    'SELECT c.soLuong, c.donGia, c.thanhTien, p.maSanPham, p.tenSanPham
     FROM ChiTietDonHang c JOIN SanPham p ON p.maSanPham = c.maSanPham
     WHERE c.maDonHang = :orderId'
);
foreach ($orders as &$order) {
    $lines->execute([':orderId' => $order['maDonHang']]);
    $order['items'] = $lines->fetchAll();
}
unset($order);

json_ok($orders);
