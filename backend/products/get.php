<?php
// GET /backend/products/get.php
//   ?id=SP001                       -> 1 sản phẩm
//   ?q=...&loai=...&hinhThucBan=... -> danh sách (có lọc)
//   &page=1&limit=20                -> phân trang
//   &trangThai=...                  -> chỉ nhân viên/admin mới lọc được; khách chỉ thấy "Đang bán"
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
$user = require_login();
if (!in_array($user['vaiTro'], ['Admin', 'NhanVien', 'KhachHang'], true)) {
    json_error('Bạn không có quyền xem danh sách sản phẩm', 403);
}
$pdo = getDB();

// --- Một sản phẩm ---
if (!empty($_GET['id'])) {
    $stmt = $pdo->prepare('SELECT * FROM SanPham WHERE maSanPham = :id');
    $stmt->execute([':id' => $_GET['id']]);
    $item = $stmt->fetch();
    if (!$item || ($user['vaiTro'] === 'KhachHang' && $item['trangThai'] !== TT_SANPHAM_DANG_BAN)) {
        json_error('Không tìm thấy sản phẩm', 404);
    }
    json_ok($item);
}

// --- Danh sách ---
$where = [];
$params = [];

if ($user['vaiTro'] === 'KhachHang') {
    $where[] = 'trangThai = :tt';
    $params[':tt'] = TT_SANPHAM_DANG_BAN;
} elseif (!empty($_GET['trangThai'])) {
    $where[] = 'trangThai = :tt';
    $params[':tt'] = $_GET['trangThai'];
}
if (!empty($_GET['q'])) {
    $where[] = '(tenSanPham LIKE :q1 OR maSanPham LIKE :q2)';
    $params[':q1'] = $params[':q2'] = '%' . $_GET['q'] . '%';
}
if (!empty($_GET['loai'])) {
    $where[] = 'loaiSanPham = :loai';
    $params[':loai'] = $_GET['loai'];
}
if (!empty($_GET['hinhThucBan'])) {
    $where[] = 'hinhThucBan = :ht';
    $params[':ht'] = $_GET['hinhThucBan'];
}
$whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$page  = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(100, max(1, (int) ($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;

$count = $pdo->prepare("SELECT COUNT(*) FROM SanPham $whereSql");
$count->execute($params);
$total = (int) $count->fetchColumn();

$stmt = $pdo->prepare("SELECT * FROM SanPham $whereSql ORDER BY maSanPham DESC LIMIT :lim OFFSET :off");
foreach ($params as $k => $v) {
    $stmt->bindValue($k, $v);
}
$stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
$stmt->bindValue(':off', $offset, PDO::PARAM_INT);
$stmt->execute();

json_ok([
    'items' => $stmt->fetchAll(),
    'page'  => $page,
    'limit' => $limit,
    'total' => $total,
]);
