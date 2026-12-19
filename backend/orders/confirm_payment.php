<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['KhachHang']);
$input = get_input();
$orderId = trim((string)($input['maDonHang'] ?? ''));
if ($orderId === '') json_error('Thiếu mã đơn hàng', 422);

$pdo = getDB();
$stmt = $pdo->prepare("UPDATE DonHang SET trangThaiDon = 'Chờ xác nhận thanh toán' WHERE maDonHang = :id AND maKhachHang = :customer AND loaiDon = 'Đặt làm' AND trangThaiDon = 'Chờ khách thanh toán' AND tienCoc > 0");
$stmt->execute([':id' => $orderId, ':customer' => $user['maKhachHang']]);
if (!$stmt->rowCount()) json_error('Đơn không còn chờ xác nhận thanh toán hoặc chưa có tiền cọc', 422);
json_ok(['maDonHang' => $orderId, 'trangThaiDon' => 'Chờ xác nhận thanh toán'], 'Đã gửi thông báo thanh toán cho cửa hàng');
