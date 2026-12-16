<?php
// POST: maSanPham*   (chỉ Admin)
require_once __DIR__ . '/_common.php';

require_method('POST');
require_role(['Admin']);

$id = trim((string) (get_input()['maSanPham'] ?? ''));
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

try {
    $pdo->prepare('DELETE FROM SanPham WHERE maSanPham = :id')->execute([':id' => $id]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') { // vi phạm khóa ngoại
        json_error('Sản phẩm đã phát sinh đơn hàng hoặc phiếu kho nên không xóa được. Hãy chuyển trạng thái sang "Ngừng bán".', 409);
    }
    throw $e;
}

delete_uploaded_file($existing['hinhAnh']);
json_ok(null, 'Đã xóa sản phẩm');
