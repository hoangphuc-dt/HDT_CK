<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['KhachHang', 'Admin']);
if ($user['vaiTro'] === 'KhachHang' && empty($user['maKhachHang'])) {
    json_error('Tài khoản khách hàng chưa được liên kết với hồ sơ khách hàng', 422);
}

$input = get_input();
$productName = trim((string) ($input['tenSanPham'] ?? ''));
$description = trim((string) ($input['moTa'] ?? ''));
$color = trim((string) ($input['mauSac'] ?? ''));
$size = trim((string) ($input['kichThuoc'] ?? ''));
$quantity = filter_var($input['soLuong'] ?? 1, FILTER_VALIDATE_INT);
$dueDate = trim((string) ($input['ngayHen'] ?? ''));
$customerId = $user['maKhachHang'] ?? null;
if ($user['vaiTro'] === 'Admin') {
    $customerName = trim((string)($input['tenKhachHang'] ?? ''));
    if ($customerName === '') json_error('Vui lòng nhập khách hàng', 422);
    $findCustomer = getDB()->prepare('SELECT maKhachHang FROM KhachHang WHERE hoTen = :name OR soDienThoai = :phone LIMIT 1');
    $findCustomer->execute([':name' => $customerName, ':phone' => $customerName]);
    $customerId = $findCustomer->fetchColumn() ?: null;
    if (!$customerId) json_error('Không tìm thấy khách hàng theo tên hoặc số điện thoại', 422);
}

if ($productName === '' || mb_strlen($productName) > 200 || $description === '' || mb_strlen($description) > 1000) {
    json_error('Vui lòng nhập tên sản phẩm và mô tả yêu cầu (tối đa 1000 ký tự)', 422);
}
$productCheck = getDB()->prepare("SELECT 1 FROM SanPham WHERE tenSanPham = :name AND trangThai = 'Đang bán' LIMIT 1");
$productCheck->execute([':name' => $productName]);
if (!$productCheck->fetchColumn()) json_error('Vui lòng chọn sản phẩm đang bán trong danh sách', 422);
if (mb_strlen($color) > 100 || mb_strlen($size) > 100 || $quantity === false || $quantity < 1 || $quantity > 50) {
    json_error('Màu sắc, kích thước hoặc số lượng không hợp lệ', 422);
}
if ($dueDate !== '') {
    $date = DateTime::createFromFormat('!Y-m-d', $dueDate);
    $minimumDate = new DateTimeImmutable('today +3 days');
    if (!$date || $date->format('Y-m-d') !== $dueDate || $date < $minimumDate) {
        json_error('Ngày hẹn cần cách hôm nay ít nhất 3 ngày', 422);
    }
} else { json_error('Vui lòng chọn ngày hẹn', 422); }
$pdo = getDB();
$orderId = 'VV-' . str_pad((string)random_int(1, 999), 3, '0', STR_PAD_LEFT);
$exists = $pdo->prepare('SELECT 1 FROM DonHang WHERE maDonHang = :id');
for ($attempt = 0; $attempt < 20; $attempt++) {
    $exists->execute([':id' => $orderId]);
    if (!$exists->fetchColumn()) break;
    $orderId = 'VV-' . str_pad((string)random_int(1, 999), 3, '0', STR_PAD_LEFT);
}
$requestId = 'YC' . strtoupper(bin2hex(random_bytes(8)));
$requestDetails = "Sản phẩm: $productName\nSố lượng: $quantity\n\n$description";
$pdo->beginTransaction();
try {
    $pdo->prepare(
        "INSERT INTO DonHang (maDonHang, loaiDon, tongTien, tienCoc, trangThaiDon, ghiChu, maTaiKhoan, maKhachHang)
         VALUES (:id, 'Đặt làm', 0, 0, 'Chờ xác nhận', NULL, :account, :customer)"
    )->execute([':id' => $orderId, ':account' => $user['vaiTro'] === 'Admin' ? $user['maTaiKhoan'] : null, ':customer' => $customerId]);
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

json_response(true, ['maDonHang' => $orderId, 'trangThaiDon' => 'Chờ xác nhận'], 'Đã ghi nhận yêu cầu', 201);
