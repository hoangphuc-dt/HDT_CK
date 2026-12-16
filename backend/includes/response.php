<?php
// Hàm trả JSON thống nhất: { "success": bool, "data": ..., "message": "..." }
header('Content-Type: application/json; charset=utf-8');

function json_response(bool $success, $data = null, string $message = '', int $code = 200): void
{
    http_response_code($code);
    echo json_encode(
        ['success' => $success, 'data' => $data, 'message' => $message],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

function json_ok($data = null, string $message = ''): void
{
    json_response(true, $data, $message, 200);
}

function json_error(string $message, int $code = 400): void
{
    json_response(false, null, $message, $code);
}

function require_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header('Allow: ' . $method);
        json_error('Phương thức không được hỗ trợ', 405);
    }
}

// Đọc dữ liệu gửi lên: JSON body hoặc form/multipart ($_POST)
function get_input(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'application/json') !== false) {
        $data = json_decode(file_get_contents('php://input'), true);
        return is_array($data) ? $data : [];
    }
    return $_POST;
}

// Mọi lỗi không lường trước: ghi log, không lộ chi tiết cho người dùng
set_exception_handler(function (Throwable $e) {
    error_log($e);
    json_error('Lỗi máy chủ', 500);
});
