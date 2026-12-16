<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['KhachHang']);
if (empty($user['maKhachHang'])) {
    json_error('Tài khoản khách hàng chưa được liên kết với hồ sơ khách hàng', 422);
}

$input = get_input();
$productName = trim((string) ($input['tenSanPham'] ?? ''));
$description = trim((string) ($input['moTa'] ?? ''));
$color = trim((string) ($input['mauSac'] ?? ''));
$size = trim((string) ($input['kichThuoc'] ?? ''));
$quantity = filter_var($input['soLuong'] ?? 1, FILTER_VALIDATE_INT);
$dueDate = trim((string) ($input['ngayHen'] ?? ''));

if ($productName === '' || mb_strlen($productName) > 200 || $description === '' || mb_strlen($description) > 5000) {
    json_error('Vui lòng nhập tên sản phẩm và mô tả yêu cầu (tối đa 5000 ký tự)', 422);
}
if (mb_strlen($color) > 100 || mb_strlen($size) > 100 || $quantity === false || $quantity < 1 || $quantity > 999) {
    json_error('Màu sắc, kích thước hoặc số lượng không hợp lệ', 422);
}
if ($dueDate !== '') {
    $date = DateTime::createFromFormat('!Y-m-d', $dueDate);
    if (!$date || $date->format('Y-m-d') !== $dueDate) {
        json_error('Ngày hẹn không hợp lệ', 422);
    }
}

$pdo = getDB();
$orderId = 'DH' . strtoupper(bin2hex(random_bytes(8)));
$requestId = 'YC' . strtoupper(bin2hex(random_bytes(8)));
$requestDetails = "Sản phẩm: $productName\nSố lượng: $quantity\n\n$description";
$pdo->beginTransaction();
try {
    $pdo->prepare(
        "INSERT INTO DonHang (maDonHang, loaiDon, tongTien, tienCoc, trangThaiDon, ghiChu, maTaiKhoan, maKhachHang)
         VALUES (:id, 'Đặt làm', 0, 0, 'Chờ xử lý', NULL, NULL, :customer)"
    )->execute([':id' => $orderId, ':customer' => $user['maKhachHang']]);
    $pdo->prepare(
        'INSERT INTO YeuCauCheTac (maYeuCau, moTa, mauSac, kichThuoc, yeuCauTuyChinh, ngayHen, maDonHang)
         VALUES (:requestId, :description, :color, :size, :details, :dueDate, :orderId)'
    )->execute([
        ':requestId' => $requestId,
        ':description' => $requestDetails,
        ':color' => $color === '' ? null : $color,
        ':size' => $size === '' ? null : $size,
        ':details' => $description,
        ':dueDate' => $dueDate === '' ? null : $dueDate,
        ':orderId' => $orderId,
    ]);
    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}

json_response(true, ['maDonHang' => $orderId, 'trangThaiDon' => 'Chờ xử lý'], 'Đã gửi yêu cầu đặt làm', 201);
