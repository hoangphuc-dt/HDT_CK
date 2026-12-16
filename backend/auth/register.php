<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$input = get_input();
$username = trim((string) ($input['tenDangNhap'] ?? ''));
$password = (string) ($input['matKhau'] ?? '');
$fullName = trim((string) ($input['hoTen'] ?? ''));
$phone = trim((string) ($input['soDienThoai'] ?? ''));
$address = trim((string) ($input['diaChi'] ?? ''));

if (mb_strlen($username) < 3 || mb_strlen($username) > 100 || !preg_match('/^[\pL\pN_.-]+$/u', $username)) {
    json_error('Tên đăng nhập từ 3 đến 100 ký tự; chỉ dùng chữ, số, dấu chấm, gạch dưới hoặc gạch ngang', 422);
}
if (mb_strlen($fullName) < 2 || mb_strlen($fullName) > 200) {
    json_error('Vui lòng nhập họ tên từ 2 đến 200 ký tự', 422);
}
if (mb_strlen($password) < 8 || mb_strlen($password) > 200) {
    json_error('Mật khẩu cần có từ 8 đến 200 ký tự', 422);
}
if (mb_strlen($phone) > 30 || mb_strlen($address) > 500) {
    json_error('Số điện thoại tối đa 30 ký tự, địa chỉ tối đa 500 ký tự', 422);
}

$pdo = getDB();
$customerId = 'KH' . strtoupper(bin2hex(random_bytes(8)));
$accountId = 'TK' . strtoupper(bin2hex(random_bytes(8)));
$passwordHash = password_hash($password, PASSWORD_DEFAULT);

try {
    $pdo->beginTransaction();
    $pdo->prepare(
        'INSERT INTO KhachHang (maKhachHang, hoTen, soDienThoai, diaChi)
         VALUES (:id, :name, :phone, :address)'
    )->execute([
        ':id' => $customerId,
        ':name' => $fullName,
        ':phone' => $phone === '' ? null : $phone,
        ':address' => $address === '' ? null : $address,
    ]);
    $pdo->prepare(
        'INSERT INTO TaiKhoan (maTaiKhoan, tenDangNhap, matKhau, vaiTro, maKhachHang)
         VALUES (:id, :username, :password, :role, :customer)'
    )->execute([
        ':id' => $accountId,
        ':username' => $username,
        ':password' => $passwordHash,
        ':role' => 'KhachHang',
        ':customer' => $customerId,
    ]);
    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ($e->getCode() === '23000') {
        json_error('Tên đăng nhập này đã được sử dụng', 409);
    }
    throw $e;
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}

session_regenerate_id(true);
$_SESSION['user'] = [
    'maTaiKhoan' => $accountId,
    'tenDangNhap' => $username,
    'vaiTro' => 'KhachHang',
    'maKhachHang' => $customerId,
    'hoTen' => $fullName,
];
json_response(true, $_SESSION['user'], 'Đăng ký thành công', 201);
