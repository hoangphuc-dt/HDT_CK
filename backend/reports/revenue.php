<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
require_role(['Admin']);

$from = trim((string)($_GET['from'] ?? ''));
$to = trim((string)($_GET['to'] ?? ''));
if (!preg_match('/^\d{4}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}$/', $to) || $from > $to) {
    json_error('Khoảng tháng không hợp lệ', 422);
}
$start = $from . '-01';
$end = (new DateTimeImmutable($to . '-01'))->modify('+1 month')->format('Y-m-d');
$pdo = getDB();

$sales = $pdo->prepare("SELECT d.loaiDon, COALESCE(SUM(d.tongTien), 0) AS amount, COUNT(*) AS orderCount
    FROM DonHang d WHERE d.trangThaiDon = 'Hoàn tất' AND d.ngayTao >= :start AND d.ngayTao < :end GROUP BY d.loaiDon");
$sales->execute([':start' => $start, ':end' => $end]);
$available = 0.0; $custom = 0.0; $orders = 0;
foreach ($sales->fetchAll() as $row) {
    if ($row['loaiDon'] === 'Bán sẵn') $available = (float)$row['amount'];
    if ($row['loaiDon'] === 'Đặt làm') $custom = (float)$row['amount'];
    $orders += (int)$row['orderCount'];
}
$cost = (float)$pdo->query('SELECT COALESCE(SUM(soLuongTon * donGia), 0) FROM NguyenVatLieu')->fetchColumn();
$total = $available + $custom;
json_ok(['giaNhap' => $cost, 'banSan' => $available, 'datLam' => $custom, 'doanhThu' => $total, 'lai' => $total - $cost, 'soDon' => $orders, 'tuThang' => $from, 'denThang' => $to]);
