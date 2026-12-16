<?php
// POST multipart/form-data hoặc JSON: tenSanPham*, giaBan, soLuongTon, loaiSanPham, chatLieu,
// hinhThucBan, moTa, trangThai, và file ảnh "hinhAnh"
require_once __DIR__ . '/_common.php';

require_method('POST');
require_role(['Admin']);

$fields = parse_product_input(get_input(), false);
$fields += ['giaBan' => 0, 'soLuongTon' => 0, 'trangThai' => TT_SANPHAM_DANG_BAN];

$imagePath = null;
if (has_uploaded_file('hinhAnh')) {
    $imagePath = save_uploaded_image($_FILES['hinhAnh']);
    $fields['hinhAnh'] = $imagePath;
}

$pdo = getDB();
try {
    $fields = ['maSanPham' => generate_id($pdo, 'SanPham', 'maSanPham', 'SP')] + $fields;
    $cols = array_keys($fields); // đã được lọc whitelist trong parse_product_input
    $sql = 'INSERT INTO SanPham (' . implode(',', $cols) . ') VALUES (:' . implode(',:', $cols) . ')';
    $pdo->prepare($sql)->execute($fields);
} catch (Throwable $e) {
    delete_uploaded_file($imagePath);
    throw $e;
}

$stmt = $pdo->prepare('SELECT * FROM SanPham WHERE maSanPham = :id');
$stmt->execute([':id' => $fields['maSanPham']]);
json_response(true, $stmt->fetch(), 'Đã thêm sản phẩm', 201);
