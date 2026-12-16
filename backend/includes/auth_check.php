<?php
require_once __DIR__ . '/response.php';

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function current_user(): ?array
{
    return $_SESSION['user'] ?? null;
}

function require_login(): array
{
    $user = current_user();
    if (!$user) {
        json_error('Bạn chưa đăng nhập', 401);
    }
    return $user;
}

function require_role(array $roles): array
{
    $user = require_login();
    if (!in_array($user['vaiTro'], $roles, true)) {
        json_error('Bạn không có quyền thực hiện thao tác này', 403);
    }
    return $user;
}

function is_staff(): bool
{
    $user = current_user();
    return $user !== null && in_array($user['vaiTro'], ['Admin', 'NhanVien'], true);
}
