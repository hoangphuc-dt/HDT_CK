<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('POST');
$user = require_role(['KhachHang']);
if (empty($user['maKhachHang'])) {
    json_error('Tài khoản khách hàng chưa được liên kết với hồ sơ khách hàng', 422);
}

$input = get_input();
$items = $input['items'] ?? null;
$note = trim((string) ($input['ghiChu'] ?? ''));
if (!is_array($items) || count($items) < 1 || count($items) > 50) {
    json_error('Giỏ hàng không hợp lệ hoặc đang trống', 422);
}
if (mb_strlen($note) > 1000) {
    json_error('Ghi chú tối đa 1000 ký tự', 422);
}

// Gộp sản phẩm trùng, đồng thời chỉ nhận mã và số lượng từ client.
$quantities = [];
foreach ($items as $item) {
    if (!is_array($item)) {
        json_error('Chi tiết giỏ hàng không hợp lệ', 422);
    }
    $id = trim((string) ($item['maSanPham'] ?? ''));
    $quantity = filter_var($item['soLuong'] ?? null, FILTER_VALIDATE_INT);
    if ($id === '' || strlen($id) > 50 || $quantity === false || $quantity < 1 || $quantity > 999) {
        json_error('Mã sản phẩm hoặc số lượng không hợp lệ', 422);
    }
    $quantities[$id] = ($quantities[$id] ?? 0) + $quantity;
    if ($quantities[$id] > 999) {
        json_error('Số lượng mỗi sản phẩm tối đa là 999', 422);
    }
}
ksort($quantities, SORT_STRING);

$pdo = getDB();
$pdo->beginTransaction();
try {
    $selectProduct = $pdo->prepare('SELECT maSanPham, tenSanPham, giaBan, soLuongTon, trangThai FROM SanPham WHERE maSanPham = :id FOR UPDATE');
    $products = [];
    $totalCents = 0;
    foreach ($quantities as $id => $quantity) {
        $selectProduct->execute([':id' => $id]);
        $product = $selectProduct->fetch();
        if (!$product || $product['trangThai'] !== TT_SANPHAM_DANG_BAN) {
            throw new DomainException('Sản phẩm ' . $id . ' không còn được bán');
        }
        if ((int) $product['soLuongTon'] < $quantity) {
            throw new DomainException('Sản phẩm "' . $product['tenSanPham'] . '" không đủ tồn kho');
        }
        $product['quantity'] = $quantity;
        $product['unitCents'] = (int) round((float) $product['giaBan'] * 100);
        $product['lineCents'] = $product['unitCents'] * $quantity;
        $totalCents += $product['lineCents'];
        $products[] = $product;
    }

    $orderId = 'DH' . strtoupper(bin2hex(random_bytes(8)));
    $insertOrder = $pdo->prepare(
        "INSERT INTO DonHang (maDonHang, loaiDon, tongTien, tienCoc, trangThaiDon, ghiChu, maTaiKhoan, maKhachHang)
         VALUES (:id, 'Bán sẵn', :total, 0, 'Chờ xử lý', :note, NULL, :customer)"
    );
    $insertOrder->execute([
        ':id' => $orderId,
        ':total' => number_format($totalCents / 100, 2, '.', ''),
        ':note' => $note === '' ? null : $note,
        ':customer' => $user['maKhachHang'],
    ]);

    $insertLine = $pdo->prepare(
        'INSERT INTO ChiTietDonHang (maChiTiet, soLuong, donGia, thanhTien, maDonHang, maSanPham)
         VALUES (:line, :quantity, :price, :lineTotal, :orderId, :productId)'
    );
    $decrementStock = $pdo->prepare('UPDATE SanPham SET soLuongTon = soLuongTon - :quantity WHERE maSanPham = :id AND soLuongTon >= :minimum');
    foreach ($products as $product) {
        $insertLine->execute([
            ':line' => 'CT' . strtoupper(bin2hex(random_bytes(8))),
            ':quantity' => $product['quantity'],
            ':price' => number_format($product['unitCents'] / 100, 2, '.', ''),
            ':lineTotal' => number_format($product['lineCents'] / 100, 2, '.', ''),
            ':orderId' => $orderId,
            ':productId' => $product['maSanPham'],
        ]);
        $decrementStock->execute([':quantity' => $product['quantity'], ':minimum' => $product['quantity'], ':id' => $product['maSanPham']]);
        if ($decrementStock->rowCount() !== 1) {
            throw new DomainException('Tồn kho vừa thay đổi, vui lòng kiểm tra giỏ hàng và thử lại');
        }
    }

    $pdo->commit();
    json_response(true, [
        'maDonHang' => $orderId,
        'tongTien' => number_format($totalCents / 100, 2, '.', ''),
        'trangThaiDon' => 'Chờ xử lý',
    ], 'Đặt hàng thành công', 201);
} catch (DomainException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_error($e->getMessage(), 409);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}
