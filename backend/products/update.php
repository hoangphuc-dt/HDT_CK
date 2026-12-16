<?php
// POST: maSanPham* + các trường cần sửa (chỉ gửi trường nào muốn đổi)
//   hinhAnh (file)  -> thay ảnh mới
//   xoaHinhAnh=1    -> xóa ảnh hiện tại
// Dùng POST (không dùng PUT) vì PHP không đọc được multipart của PUT.
require_once __DIR__ . '/_common.php';

require_method('POST');
require_role(['Admin']);

$in = get_input();
$id = trim((string) ($in['maSanPham'] ?? ''));
if ($id === '') {
    json_error('Thiếu mã sản phẩm', 422);
}

$pdo = getDB();
$stmt = $pdo->prepare('SELECT hinhAnh FROM SanPham WHERE maSanPham = :id');
$stmt->execute([':id' => $id]);
$existing = $stmt->fetch();
if (!$existing) {
    json_error('Không tìm thấy sản phẩm', 404);
}

$fields = parse_product_input($in, true);

$newImage = null;
$removeOld = false;
if (has_uploaded_file('hinhAnh')) {
    $newImage = save_uploaded_image($_FILES['hinhAnh']);
    $fields['hinhAnh'] = $newImage;
    $removeOld = true;
} elseif (!empty($in['xoaHinhAnh'])) {
    $fields['hinhAnh'] = null;
    $removeOld = true;
}

if (!$fields) {
    json_error('Không có dữ liệu để cập nhật', 422);
}

try {
    $sets = [];
    foreach (array_keys($fields) as $col) {
        $sets[] = "$col = :$col"; // $col nằm trong whitelist
    }
    $params = $fields + ['maSanPham' => $id];
    $pdo->prepare('UPDATE SanPham SET ' . implode(', ', $sets) . ' WHERE maSanPham = :maSanPham')->execute($params);
} catch (Throwable $e) {
    delete_uploaded_file($newImage);
    throw $e;
}

if ($removeOld) {
    delete_uploaded_file($existing['hinhAnh']);
}

$stmt = $pdo->prepare('SELECT * FROM SanPham WHERE maSanPham = :id');
$stmt->execute([':id' => $id]);
json_ok($stmt->fetch(), 'Đã cập nhật sản phẩm');
