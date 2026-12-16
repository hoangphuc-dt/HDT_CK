<?php
// Cấu hình kết nối MySQL/MariaDB (XAMPP). Không đẩy file này lên GitHub.
const DB_HOST = 'localhost';
const DB_PORT = 3306;
const DB_NAME = 'VuiVeHandmade';
const DB_USER = 'root';
const DB_PASS = '';  // điền mật khẩu thật vào file database.php

function getDB(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', DB_HOST, DB_PORT, DB_NAME);
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    }
    return $pdo;
}
