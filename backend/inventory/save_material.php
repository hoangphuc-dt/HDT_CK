<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
require_role(['Admin']);
$input = get_input();
$id = trim((string)($input['maNguyenLieu'] ?? ''));
$name = trim((string)($input['tenNguyenLieu'] ?? ''));
$type = trim((string)($input['loaiNguyenLieu'] ?? ''));
$unit = trim((string)($input['donViTinh'] ?? ''));
$quantity = $input['soLuongTon'] ?? null;
$price = $input['donGia'] ?? null;
$threshold = $input['nguongCanhBao'] ?? null;
$note = trim((string)($input['ghiChu'] ?? ''));

if ($name === '' || mb_strlen($name) > 200 || $unit === '' || mb_strlen($unit) > 50) json_error('Tên nguyên liệu và đơn vị tính là bắt buộc', 422);
if (mb_strlen($type) > 100 || mb_strlen($note) > 1000) json_error('Loại nguyên liệu hoặc ghi chú quá dài', 422);
foreach ([$quantity, $price, $threshold] as $number) {
    if (!is_numeric($number) || (float)$number < 0 || (float)$number > 1e12) json_error('Số lượng, đơn giá và ngưỡng cảnh báo phải là số không âm', 422);
}

$pdo = getDB();
if ($id === '') {
    $id = generate_id($pdo, 'NguyenVatLieu', 'maNguyenLieu', 'NL');
    $stmt = $pdo->prepare('INSERT INTO NguyenVatLieu (maNguyenLieu, tenNguyenLieu, loaiNguyenLieu, donViTinh, soLuongTon, donGia, nguongCanhBao, ghiChu) VALUES (:id, :name, :type, :unit, :quantity, :price, :threshold, :note)');
    $message = 'Đã thêm nguyên liệu';
} else {
    $stmt = $pdo->prepare('UPDATE NguyenVatLieu SET tenNguyenLieu = :name, loaiNguyenLieu = :type, donViTinh = :unit, soLuongTon = :quantity, donGia = :price, nguongCanhBao = :threshold, ghiChu = :note WHERE maNguyenLieu = :id');
    $message = 'Đã cập nhật nguyên liệu';
}
$stmt->execute([
    ':id' => $id, ':name' => $name, ':type' => $type === '' ? null : $type,
    ':unit' => $unit, ':quantity' => $quantity, ':price' => $price,
    ':threshold' => $threshold, ':note' => $note === '' ? null : $note,
]);
json_ok(['maNguyenLieu' => $id], $message);
