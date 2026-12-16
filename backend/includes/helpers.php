<?php
require_once __DIR__ . '/response.php';

// Các giá trị trạng thái dùng chung (khớp DEFAULT trong schema.sql)
const TT_TAIKHOAN_HOAT_DONG = 'Hoạt động';
const TT_SANPHAM_DANG_BAN   = 'Đang bán';

const UPLOAD_ROOT = __DIR__ . '/../../uploads/';

/**
 * Sinh mã tăng dần, ví dụ generate_id($pdo,'SanPham','maSanPham','SP') => SP001, SP002...
 * Chỉ truyền hằng số trong code vào $table/$column/$prefix, KHÔNG truyền dữ liệu người dùng.
 */
function generate_id(PDO $pdo, string $table, string $column, string $prefix, int $pad = 3): string
{
    $sql = "SELECT MAX(CAST(SUBSTRING($column, :start) AS UNSIGNED)) FROM $table WHERE $column LIKE :pattern";
    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':start', strlen($prefix) + 1, PDO::PARAM_INT);
    $stmt->bindValue(':pattern', $prefix . '%');
    $stmt->execute();
    $next = ((int) $stmt->fetchColumn()) + 1;
    return $prefix . str_pad((string) $next, $pad, '0', STR_PAD_LEFT);
}

/** Lưu ảnh upload, trả về đường dẫn tương đối (vd: uploads/products/ab12.jpg) */
function save_uploaded_image(array $file, string $subdir = 'products'): string
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        json_error('Upload ảnh thất bại (mã lỗi ' . $file['error'] . ')', 422);
    }
    if ($file['size'] > 2 * 1024 * 1024) {
        json_error('Ảnh tối đa 2MB', 422);
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($allowed[$mime])) {
        json_error('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP', 422);
    }
    $dir = UPLOAD_ROOT . $subdir . '/';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $name = bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
    if (!move_uploaded_file($file['tmp_name'], $dir . $name)) {
        json_error('Không lưu được ảnh', 500);
    }
    return 'uploads/' . $subdir . '/' . $name;
}

/** Xóa file ảnh, chỉ xóa file nằm trong thư mục uploads */
function delete_uploaded_file(?string $relativePath): void
{
    if (!$relativePath) {
        return;
    }
    $path = realpath(__DIR__ . '/../../' . $relativePath);
    $root = realpath(UPLOAD_ROOT);
    if ($path && $root && str_starts_with($path, $root) && is_file($path)) {
        @unlink($path);
    }
}

function has_uploaded_file(string $field): bool
{
    return isset($_FILES[$field]) && $_FILES[$field]['error'] !== UPLOAD_ERR_NO_FILE;
}
