<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
require_role(['Admin']);
$input = get_input();
$id = trim((string)($input['maDonHang'] ?? ''));
$reason = trim((string)($input['lyDo'] ?? ''));
if ($id === '') json_error('Thiếu mã đơn hàng', 422);
if ($reason === '' || mb_strlen($reason) > 1000) json_error('Vui lòng nhập lý do hủy (tối đa 1000 ký tự)', 422);
$stmt = getDB()->prepare("UPDATE DonHang SET trangThaiDon = 'Đã hủy', ghiChu = :reason WHERE maDonHang = :id AND loaiDon = 'Đặt làm' AND trangThaiDon = 'Chờ xác nhận'");
$stmt->execute([':reason' => 'Yêu cầu bị từ chối: ' . $reason, ':id' => $id]);
if (!$stmt->rowCount()) json_error('Yêu cầu không còn ở trạng thái chờ xác nhận', 409);
json_ok(['maDonHang' => $id, 'trangThaiDon' => 'Đã hủy'], 'Đã hủy yêu cầu và lưu lý do để khách hàng xem');
