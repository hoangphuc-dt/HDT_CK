<?php
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../config/database.php';
require_method('GET');
require_role(['Admin']);
$pdo = getDB();
$stmt = $pdo->query("SELECT t.maTaiKhoan, t.tenDangNhap, t.vaiTro, k.hoTen FROM TaiKhoan t LEFT JOIN KhachHang k ON k.maKhachHang = t.maKhachHang ORDER BY t.tenDangNhap");
json_ok($stmt->fetchAll());
