<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$in = get_input();
$username = trim((string) ($in['tenDangNhap'] ?? ''));
$password = (string) ($in['matKhau'] ?? '');

if ($username === '' || $password === '') {
    json_error('Vui lòng nhập tên đăng nhập và mật khẩu', 422);
}

$stmt = getDB()->prepare(
    'SELECT t.maTaiKhoan, t.tenDangNhap, t.matKhau, t.vaiTro, t.trangThai, t.maKhachHang, k.hoTen
     FROM TaiKhoan t
     LEFT JOIN KhachHang k ON k.maKhachHang = t.maKhachHang
     WHERE t.tenDangNhap = :u'
);
$stmt->execute([':u' => $username]);
$row = $stmt->fetch();

if (!$row || !password_verify($password, $row['matKhau'])) {
    json_error('Sai tên đăng nhập hoặc mật khẩu', 401);
}
if ($row['trangThai'] !== TT_TAIKHOAN_HOAT_DONG) {
    json_error('Tài khoản đã bị khóa', 403);
}

session_regenerate_id(true);
$_SESSION['user'] = [
    'maTaiKhoan'  => $row['maTaiKhoan'],
    'tenDangNhap' => $row['tenDangNhap'],
    'vaiTro'      => $row['vaiTro'],
    'maKhachHang' => $row['maKhachHang'],
    'hoTen'       => $row['hoTen'],
];

json_ok($_SESSION['user'], 'Đăng nhập thành công');
