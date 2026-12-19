<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
require_role(['Admin']);
$input = get_input();
$id = trim((string)($input['maNguyenLieu'] ?? ''));
if ($id === '') json_error('Thiếu mã nguyên liệu', 422);

$pdo = getDB();
$usage = $pdo->prepare('SELECT COUNT(*) FROM ChiTietPhieuKho WHERE maNguyenLieu = :id');
$usage->execute([':id' => $id]);
if ((int)$usage->fetchColumn() > 0) json_error('Nguyên liệu đã có phát sinh phiếu kho nên không thể xóa. Hãy chỉnh số lượng tồn hoặc ghi chú.', 409);
$delete = $pdo->prepare('DELETE FROM NguyenVatLieu WHERE maNguyenLieu = :id');
$delete->execute([':id' => $id]);
if (!$delete->rowCount()) json_error('Không tìm thấy nguyên liệu', 404);
json_ok(['maNguyenLieu' => $id], 'Đã xóa nguyên liệu');
