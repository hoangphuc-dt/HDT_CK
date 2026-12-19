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
    $stmt = $pdo->prepare('SELECT loaiDon, trangThaiDon, tongTien, tienCoc FROM DonHang WHERE maDonHang = :id FOR UPDATE');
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
            'Chờ xác nhận' => ['Chờ khách thanh toán', 'Đã hủy'],
            'Chờ khách thanh toán' => ['Đã hủy'],
            'Chờ xác nhận thanh toán' => ['Đang làm', 'Đã hủy'],
            'Đã xác nhận' => ['Đang làm', 'Đã hủy'],
            'Đang làm' => ['Chờ giao hàng', 'Đã hủy'],
            'Chờ xử lý' => ['Đã xác nhận', 'Đã hủy'],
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
    if ($order['loaiDon'] === 'Đặt làm' && $nextStatus === 'Chờ khách thanh toán') {
        $amount = $input['tongTien'] ?? null;
        if (!is_numeric($amount) || $amount <= 0 || $amount > 1e12) {
            throw new DomainException('Tổng thanh toán không hợp lệ');
        }
        $deposit = round((float)$amount * 0.2, 2);
        $set .= ', tongTien = :total, tienCoc = :deposit';
        $params[':total'] = $amount;
        $params[':deposit'] = $deposit;
    }
    if ($order['loaiDon'] === 'Đặt làm' && $nextStatus === 'Đang làm') {
        if ($order['trangThaiDon'] !== 'Chờ xác nhận thanh toán') {
            throw new DomainException('Khách chưa xác nhận đã thanh toán tiền cọc');
        }
        if ((float)$order['tienCoc'] <= 0) throw new DomainException('Đơn chưa có tiền cọc cần thu');
        $payment = $pdo->prepare("INSERT INTO ThanhToan (maThanhToan, soTien, phuongThuc, loaiKhoan, trangThai, maThamChieu, maDonHang) VALUES (:id, :amount, 'Admin xác nhận tại cửa hàng', 'Đặt cọc', 'Thành công', NULL, :orderId)");
        $payment->execute([
            ':id' => 'TT' . strtoupper(bin2hex(random_bytes(7))),
            ':amount' => $order['tienCoc'],
            ':orderId' => $orderId,
        ]);
    }

    if ($nextStatus === 'Hoàn tất' && (float)$order['tongTien'] > 0) {
        $paidStmt = $pdo->prepare("SELECT COALESCE(SUM(soTien), 0) FROM ThanhToan WHERE maDonHang = :id AND trangThai = 'Thành công'");
        $paidStmt->execute([':id' => $orderId]);
        $balance = max(0, (float)$order['tongTien'] - (float)$paidStmt->fetchColumn());
        if ($balance > 0) {
            $pdo->prepare("INSERT INTO ThanhToan (maThanhToan, soTien, phuongThuc, loaiKhoan, trangThai, maThamChieu, maDonHang) VALUES (:id, :amount, 'Admin xác nhận hoàn tất đơn', 'Thanh toán sau hoàn tất', 'Thành công', NULL, :orderId)")
                ->execute([
                    ':id' => 'TT' . strtoupper(bin2hex(random_bytes(7))),
                    ':amount' => $balance,
                    ':orderId' => $orderId,
                ]);
        }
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
    if ($order['loaiDon'] === 'Đặt làm' && $nextStatus === 'Đang làm') {
        $request = $pdo->prepare('SELECT maYeuCau, ngayHen FROM YeuCauCheTac WHERE maDonHang = :id');
        $request->execute([':id' => $orderId]);
        $custom = $request->fetch();
        if ($custom) {
            // Tạm giao công việc cho admin xác nhận đơn; có thể tách phân công ThoLam sau.
            $assignee = current_user()['maTaiKhoan'];
            $taskId = 'CV' . strtoupper(bin2hex(random_bytes(6)));
            $pdo->prepare("INSERT INTO CongViecCheTac (maCongViec, ngayGiao, hanHoanThanh, trangThai, ghiChu, maTaiKhoan, maYeuCau) VALUES (:task, CURRENT_DATE, :due, 'Chưa bắt đầu', NULL, :account, :request)")
                ->execute([':task' => $taskId, ':due' => $custom['ngayHen'], ':account' => $assignee, ':request' => $custom['maYeuCau']]);
        }
    }
    $pdo->commit();
    json_ok(['maDonHang' => $orderId, 'trangThaiDon' => $nextStatus], 'Đã cập nhật trạng thái đơn hàng');
} catch (DomainException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_error($e->getMessage(), 422);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}
