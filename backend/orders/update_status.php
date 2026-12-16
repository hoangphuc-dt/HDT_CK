<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
require_role(['Admin']);
$input = get_input();
$orderId = trim((string) ($input['maDonHang'] ?? ''));
$nextStatus = trim((string) ($input['trangThaiDon'] ?? ''));
if ($orderId === '' || $nextStatus === '') {
    json_error('Thiếu mã đơn hoặc trạng thái mới', 422);
}

$pdo = getDB();
$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare('SELECT loaiDon, trangThaiDon, tongTien FROM DonHang WHERE maDonHang = :id FOR UPDATE');
    $stmt->execute([':id' => $orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        $pdo->rollBack();
        json_error('Không tìm thấy đơn hàng', 404);
    }

    $flows = [
        'Bán sẵn' => [
            'Chờ xử lý' => ['Đã xác nhận', 'Đã hủy'],
            'Đã xác nhận' => ['Đang giao', 'Đã hủy'],
            'Đang giao' => ['Hoàn tất'],
            'Hoàn tất' => [], 'Đã hủy' => [],
        ],
        'Đặt làm' => [
            'Chờ xử lý' => ['Đã xác nhận', 'Đã hủy'],
            'Đã xác nhận' => ['Đang chế tác', 'Đã hủy'],
            'Đang chế tác' => ['Chờ giao hàng', 'Đã hủy'],
            'Chờ giao hàng' => ['Đang giao', 'Đã hủy'],
            'Đang giao' => ['Hoàn tất'],
            'Hoàn tất' => [], 'Đã hủy' => [],
        ],
    ];
    $flow = $flows[$order['loaiDon']] ?? null;
    if (!$flow || !in_array($nextStatus, $flow[$order['trangThaiDon']] ?? [], true)) {
        throw new DomainException('Không thể chuyển đơn từ "' . $order['trangThaiDon'] . '" sang "' . $nextStatus . '"');
    }

    $params = [':status' => $nextStatus, ':id' => $orderId];
    $set = 'trangThaiDon = :status';
    if ($order['loaiDon'] === 'Đặt làm' && $nextStatus === 'Đã xác nhận') {
        $amount = $input['tongTien'] ?? null;
        $deposit = $input['tienCoc'] ?? 0;
        if (!is_numeric($amount) || !is_numeric($deposit) || $amount <= 0 || $amount > 1e12 || $deposit < 0 || $deposit > $amount) {
            throw new DomainException('Khi xác nhận đơn đặt làm, hãy nhập tổng tiền hợp lệ và tiền cọc không vượt quá tổng tiền');
        }
        $set .= ', tongTien = :total, tienCoc = :deposit';
        $params[':total'] = $amount;
        $params[':deposit'] = $deposit;
    }

    if ($nextStatus === 'Đã hủy' && $order['loaiDon'] === 'Bán sẵn') {
        $lines = $pdo->prepare('SELECT maSanPham, soLuong FROM ChiTietDonHang WHERE maDonHang = :id');
        $lines->execute([':id' => $orderId]);
        $restore = $pdo->prepare('UPDATE SanPham SET soLuongTon = soLuongTon + :quantity WHERE maSanPham = :product');
        foreach ($lines->fetchAll() as $line) {
            $restore->execute([':quantity' => $line['soLuong'], ':product' => $line['maSanPham']]);
        }
    }

    $pdo->prepare("UPDATE DonHang SET $set WHERE maDonHang = :id")->execute($params);
    $pdo->commit();
    json_ok(['maDonHang' => $orderId, 'trangThaiDon' => $nextStatus], 'Đã cập nhật trạng thái đơn hàng');
} catch (DomainException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_error($e->getMessage(), 422);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}
