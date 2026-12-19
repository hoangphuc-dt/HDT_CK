<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['Admin', 'ThoLam']);
$input = get_input();
$taskId = trim((string)($input['maCongViec'] ?? ''));
if ($taskId === '') json_error('Thiếu mã công việc', 422);

$pdo = getDB();
$pdo->beginTransaction();
try {
    $sql = "SELECT c.maCongViec, c.maTaiKhoan, c.trangThai, d.maDonHang, d.trangThaiDon
            FROM CongViecCheTac c
            JOIN YeuCauCheTac r ON r.maYeuCau = c.maYeuCau
            JOIN DonHang d ON d.maDonHang = r.maDonHang
            WHERE c.maCongViec = :task FOR UPDATE";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':task' => $taskId]);
    $task = $stmt->fetch();
    if (!$task) throw new DomainException('Không tìm thấy công việc');
    if ($user['vaiTro'] === 'ThoLam' && $task['maTaiKhoan'] !== $user['maTaiKhoan']) {
        throw new DomainException('Công việc này không được giao cho tài khoản của bạn');
    }
    if ($task['trangThai'] === 'Hoàn thành' || $task['trangThaiDon'] !== 'Đang làm') {
        throw new DomainException('Đơn không còn ở trạng thái chế tác');
    }
    $pdo->prepare("UPDATE CongViecCheTac SET trangThai = 'Hoàn thành' WHERE maCongViec = :task")
        ->execute([':task' => $taskId]);
    $pdo->prepare("UPDATE DonHang SET trangThaiDon = 'Chờ giao hàng' WHERE maDonHang = :orderId")
        ->execute([':orderId' => $task['maDonHang']]);
    $pdo->commit();
    json_ok(['maCongViec' => $taskId, 'maDonHang' => $task['maDonHang'], 'trangThaiDon' => 'Chờ giao hàng'], 'Đã hoàn thành chế tác; đơn chuyển sang Chờ giao hàng');
} catch (DomainException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_error($e->getMessage(), 422);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}
