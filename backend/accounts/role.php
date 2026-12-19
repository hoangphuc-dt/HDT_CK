<?php
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../config/database.php';
require_method('POST');
$user = require_role(['Admin']);
$input = get_input();
$accountId = trim((string)($input['maTaiKhoan'] ?? ''));
$role = (string)($input['vaiTro'] ?? '');
if ($accountId === '' || !in_array($role, ['Admin', 'KhachHang'], true)) {
    json_error('Thông tin tài khoản hoặc vai trò không hợp lệ', 422);
}
if ($accountId === $user['maTaiKhoan']) {
    json_error('Không thể tự thay đổi vai trò của tài khoản đang đăng nhập', 422);
}
$pdo = getDB();
$stmt = $pdo->prepare("UPDATE TaiKhoan SET vaiTro = :role WHERE maTaiKhoan = :id AND vaiTro IN ('Admin', 'KhachHang')");
$stmt->execute([':role' => $role, ':id' => $accountId]);
if ($stmt->rowCount() === 0) {
    $check = $pdo->prepare("SELECT 1 FROM TaiKhoan WHERE maTaiKhoan = :id AND vaiTro = :role");
    $check->execute([':id' => $accountId, ':role' => $role]);
    if (!$check->fetchColumn()) json_error('Không tìm thấy tài khoản phù hợp để phân quyền', 404);
}
json_ok(null, 'Đã cập nhật vai trò tài khoản');
