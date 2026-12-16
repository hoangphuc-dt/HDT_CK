<?php
// Tạo tài khoản đầu tiên. CHỈ chạy bằng dòng lệnh (CMD), không chạy qua trình duyệt:
//   C:\xampp\php\php.exe backend\setup\create_admin.php <tenDangNhap> <matKhau> [vaiTro]
// vaiTro mặc định là Admin (các vai trò: Admin, NhanVien, ThoLam, KhachHang)
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Chỉ chạy bằng dòng lệnh.');
}
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/helpers.php';

$user = $argv[1] ?? '';
$pass = $argv[2] ?? '';
$role = $argv[3] ?? 'Admin';
if ($user === '' || strlen($pass) < 8) {
    exit("Cách dùng: php create_admin.php <tenDangNhap> <matKhau (>= 8 ký tự)> [vaiTro]\n");
}

$pdo = getDB();
$id = generate_id($pdo, 'TaiKhoan', 'maTaiKhoan', 'TK');
$pdo->prepare('INSERT INTO TaiKhoan (maTaiKhoan, tenDangNhap, matKhau, vaiTro) VALUES (:id, :u, :p, :r)')
    ->execute([':id' => $id, ':u' => $user, ':p' => password_hash($pass, PASSWORD_DEFAULT), ':r' => $role]);
echo "Đã tạo tài khoản $user ($role) với mã $id\n";

// PS D:\PTTKHDT\HDT_CK> C:\xampp\php\php.exe backend\setup\create_admin.php admin Admin12345 Admin
// >> 
// Đã tạo tài khoản admin (Admin) với mã TK001
// PS D:\PTTKHDT\HDT_CK> C:\xampp\php\php.exe backend\setup\create_admin.php nhanvien1 Nhanvien123 NhanVien
// >> 
// Đã tạo tài khoản nhanvien1 (NhanVien) với mã TK002
// PS D:\PTTKHDT\HDT_CK> C:\xampp\php\php.exe backend\setup\create_admin.php khach1 Khach12345 KhachHang