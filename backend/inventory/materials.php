<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_check.php';
require_once __DIR__ . '/../includes/helpers.php';

require_method('GET');
require_role(['Admin']);
$items = getDB()->query('SELECT maNguyenLieu, tenNguyenLieu, loaiNguyenLieu, donViTinh, soLuongTon, donGia, nguongCanhBao, ghiChu FROM NguyenVatLieu ORDER BY tenNguyenLieu, maNguyenLieu')->fetchAll();
json_ok($items);
