<?php
// Trả về thông tin người đang đăng nhập (dùng để kiểm tra phiên khi tải trang)
require_once __DIR__ . '/../includes/auth_check.php';

require_method('GET');
json_ok(require_login());
