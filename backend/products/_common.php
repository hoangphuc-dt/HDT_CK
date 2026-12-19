<?php
// Dùng chung cho add.php và update.php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

const PRODUCT_TEXT_FIELDS = [
    'tenSanPham'  => 200,
    'loaiSanPham' => 100,
    'chatLieu'    => 100,
    'hinhThucBan' => 100,
    'trangThai'   => 50,
];

/** Kiểm tra dữ liệu, chỉ trả về các cột hợp lệ có trong $in (khóa là tên cột trong DB) */
function parse_product_input(array $in, bool $partial): array
{
    // Sản phẩm trong mục này luôn được bán sẵn, kể cả khi client không gửi trường disabled.
    $out = ['hinhThucBan' => 'Bán sẵn'];

    foreach (PRODUCT_TEXT_FIELDS as $field => $max) {
        if (!array_key_exists($field, $in)) {
            continue;
        }
        $v = trim((string) $in[$field]);
        if (mb_strlen($v) > $max) {
            json_error("$field quá dài (tối đa $max ký tự)", 422);
        }
        if (($field === 'tenSanPham' || $field === 'trangThai') && $v === '') {
            json_error("$field không được để trống", 422);
        }
        $out[$field] = $v === '' ? null : $v;
    }

    if (array_key_exists('moTa', $in)) {
        $v = trim((string) $in['moTa']);
        $out['moTa'] = $v === '' ? null : $v;
    }

    if (array_key_exists('giaBan', $in)) {
        if (!is_numeric($in['giaBan']) || $in['giaBan'] < 0 || $in['giaBan'] > 1e12) {
            json_error('Giá bán không hợp lệ', 422);
        }
        $out['giaBan'] = $in['giaBan'];
    }

    if (array_key_exists('soLuongTon', $in)) {
        $n = filter_var($in['soLuongTon'], FILTER_VALIDATE_INT);
        if ($n === false || $n < 0) {
            json_error('Số lượng tồn không hợp lệ', 422);
        }
        $out['soLuongTon'] = $n;
    }

    if (!$partial && empty($out['tenSanPham'])) {
        json_error('Vui lòng nhập tên sản phẩm', 422);
    }
    return $out;
}
