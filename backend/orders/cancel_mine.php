<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['KhachHang']);
$input = get_input();
$id = trim((string)($input['maDonHang'] ?? ''));
$pdo = getDB();
$stmt = $pdo->prepare("UPDATE DonHang SET trangThaiDon = 'Đã hủy' WHERE maDonHang = :id AND maKhachHang = :customer AND loaiDon = 'Đặt làm' AND trangThaiDon = 'Chờ xác nhận'");
$stmt->execute([':id' => $id, ':customer' => $user['maKhachHang']]);
if (!$stmt->rowCount()) json_error('Chỉ có thể hủy đơn ở trạng thái Chờ xác nhận', 422);
json_ok(['maDonHang' => $id, 'trangThaiDon' => 'Đã hủy'], 'Đã hủy yêu cầu');
