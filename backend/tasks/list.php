<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
$user = require_role(['Admin', 'ThoLam']);
$pdo = getDB();
$sql = "SELECT c.maCongViec, c.ngayGiao, c.hanHoanThanh, c.trangThai AS trangThaiCongViec,
               d.maDonHang, d.tongTien, d.tienCoc, d.trangThaiDon,
               k.hoTen, r.yeuCauTuyChinh AS yeuCau, r.moTa AS moTaYeuCau
        FROM CongViecCheTac c
        JOIN YeuCauCheTac r ON r.maYeuCau = c.maYeuCau
        JOIN DonHang d ON d.maDonHang = r.maDonHang
        JOIN KhachHang k ON k.maKhachHang = d.maKhachHang
        WHERE c.trangThai <> 'Hoàn thành'";
if ($user['vaiTro'] === 'ThoLam') $sql .= ' AND c.maTaiKhoan = :account';
$sql .= ' ORDER BY c.hanHoanThanh, c.ngayGiao, c.maCongViec';
$stmt = $pdo->prepare($sql);
if ($user['vaiTro'] === 'ThoLam') $stmt->execute([':account' => $user['maTaiKhoan']]);
else $stmt->execute();
json_ok($stmt->fetchAll());
