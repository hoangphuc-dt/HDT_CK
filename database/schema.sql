-- =====================================================================
-- VuiVeHandmade - Schema MySQL v2 (da chinh sua thiet ke)
-- Yeu cau: MySQL 8.0.16+ hoac MariaDB 10.2.1+ (de CHECK co hieu luc)
-- =====================================================================
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS VuiVeHandmade
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE VuiVeHandmade;

-- ---------------------------------------------------------------------
-- KhachHang
-- ---------------------------------------------------------------------
CREATE TABLE KhachHang (
    maKhachHang VARCHAR(50)   NOT NULL,
    hoTen       VARCHAR(200)  NOT NULL,
    soDienThoai VARCHAR(30)   NULL,
    diaChi      VARCHAR(500)  NULL,
    ghiChu      VARCHAR(1000) NULL,
    ngayTao     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT PK_KhachHang PRIMARY KEY (maKhachHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- SanPham (them hinhAnh)
-- ---------------------------------------------------------------------
CREATE TABLE SanPham (
    maSanPham   VARCHAR(50)   NOT NULL,
    tenSanPham  VARCHAR(200)  NOT NULL,
    loaiSanPham VARCHAR(100)  NULL,
    chatLieu    VARCHAR(100)  NULL,
    hinhThucBan VARCHAR(100)  NULL,                -- vd: Ban san / Dat lam
    giaBan      DECIMAL(18,2) NOT NULL DEFAULT 0,
    soLuongTon  INT           NOT NULL DEFAULT 0,
    hinhAnh     VARCHAR(500)  NULL,                -- duong dan, vd: uploads/products/sp001.jpg
    moTa        TEXT          NULL,
    trangThai   VARCHAR(50)   NOT NULL DEFAULT 'Đang bán',
    CONSTRAINT PK_SanPham PRIMARY KEY (maSanPham),
    CONSTRAINT CK_SanPham_giaBan     CHECK (giaBan >= 0),
    CONSTRAINT CK_SanPham_soLuongTon CHECK (soLuongTon >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- NguyenVatLieu (so luong dung DECIMAL thay cho FLOAT/DOUBLE)
-- ---------------------------------------------------------------------
CREATE TABLE NguyenVatLieu (
    maNguyenLieu   VARCHAR(50)    NOT NULL,
    tenNguyenLieu  VARCHAR(200)   NOT NULL,
    loaiNguyenLieu VARCHAR(100)   NULL,
    donViTinh      VARCHAR(50)    NOT NULL,
    soLuongTon     DECIMAL(18,3)  NOT NULL DEFAULT 0,
    donGia         DECIMAL(18,2)  NOT NULL DEFAULT 0,
    nguongCanhBao  DECIMAL(18,3)  NOT NULL DEFAULT 0,
    ghiChu         VARCHAR(1000)  NULL,
    CONSTRAINT PK_NguyenVatLieu PRIMARY KEY (maNguyenLieu),
    CONSTRAINT CK_NVL_soLuongTon    CHECK (soLuongTon >= 0),
    CONSTRAINT CK_NVL_donGia        CHECK (donGia >= 0),
    CONSTRAINT CK_NVL_nguongCanhBao CHECK (nguongCanhBao >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- TaiKhoan
-- maKhachHang cho phep NULL: admin / tho lam khong can ho so khach hang.
-- UNIQUE trong MySQL cho phep nhieu NULL nen khong can filtered index.
-- matKhau luu chuoi hash tu password_hash() trong PHP.
-- ---------------------------------------------------------------------
CREATE TABLE TaiKhoan (
    maTaiKhoan  VARCHAR(50)  NOT NULL,
    tenDangNhap VARCHAR(100) NOT NULL,
    matKhau     VARCHAR(255) NOT NULL,
    vaiTro      VARCHAR(50)  NOT NULL DEFAULT 'KhachHang',   -- Admin / NhanVien / ThoLam / KhachHang
    trangThai   VARCHAR(50)  NOT NULL DEFAULT 'Hoạt động',
    maKhachHang VARCHAR(50)  NULL,
    CONSTRAINT PK_TaiKhoan PRIMARY KEY (maTaiKhoan),
    CONSTRAINT UQ_TaiKhoan_TenDangNhap UNIQUE (tenDangNhap),
    CONSTRAINT UQ_TaiKhoan_maKhachHang UNIQUE (maKhachHang),
    CONSTRAINT FK_TaiKhoan_KhachHang FOREIGN KEY (maKhachHang)
        REFERENCES KhachHang(maKhachHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- DonHang
-- maKhachHang : nguoi dat hang
-- maTaiKhoan  : nhan vien lap don (NULL neu khach tu dat online)
-- ---------------------------------------------------------------------
CREATE TABLE DonHang (
    maDonHang    VARCHAR(50)   NOT NULL,
    ngayTao      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    loaiDon      VARCHAR(50)   NOT NULL DEFAULT 'Bán sẵn',   -- Ban san / Dat lam
    tongTien     DECIMAL(18,2) NOT NULL DEFAULT 0,
    tienCoc      DECIMAL(18,2) NOT NULL DEFAULT 0,
    trangThaiDon VARCHAR(50)   NOT NULL DEFAULT 'Chờ xử lý',
    ghiChu       VARCHAR(1000) NULL,
    maTaiKhoan   VARCHAR(50)   NULL,
    maKhachHang  VARCHAR(50)   NOT NULL,
    CONSTRAINT PK_DonHang PRIMARY KEY (maDonHang),
    CONSTRAINT CK_DonHang_tongTien CHECK (tongTien >= 0),
    CONSTRAINT CK_DonHang_tienCoc  CHECK (tienCoc >= 0 AND tienCoc <= tongTien),
    CONSTRAINT FK_DonHang_TaiKhoan FOREIGN KEY (maTaiKhoan)
        REFERENCES TaiKhoan(maTaiKhoan),
    CONSTRAINT FK_DonHang_KhachHang FOREIGN KEY (maKhachHang)
        REFERENCES KhachHang(maKhachHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- YeuCauCheTac (1 don dat lam - 1 yeu cau)
-- ---------------------------------------------------------------------
CREATE TABLE YeuCauCheTac (
    maYeuCau       VARCHAR(50)  NOT NULL,
    moTa           TEXT         NULL,
    mauSac         VARCHAR(100) NULL,
    kichThuoc      VARCHAR(100) NULL,
    yeuCauTuyChinh TEXT         NULL,
    ngayHen        DATE         NULL,
    maDonHang      VARCHAR(50)  NOT NULL,
    CONSTRAINT PK_YeuCauCheTac PRIMARY KEY (maYeuCau),
    CONSTRAINT UQ_YeuCauCheTac_maDonHang UNIQUE (maDonHang),
    CONSTRAINT FK_YeuCauCheTac_DonHang FOREIGN KEY (maDonHang)
        REFERENCES DonHang(maDonHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- CongViecCheTac
-- ---------------------------------------------------------------------
CREATE TABLE CongViecCheTac (
    maCongViec   VARCHAR(50)   NOT NULL,
    ngayGiao     DATE          NOT NULL DEFAULT (CURRENT_DATE),
    hanHoanThanh DATE          NULL,
    trangThai    VARCHAR(50)   NOT NULL DEFAULT 'Chưa bắt đầu',
    ghiChu       VARCHAR(1000) NULL,
    maTaiKhoan   VARCHAR(50)   NOT NULL,
    maYeuCau     VARCHAR(50)   NOT NULL,
    CONSTRAINT PK_CongViecCheTac PRIMARY KEY (maCongViec),
    CONSTRAINT CK_CongViec_han CHECK (hanHoanThanh IS NULL OR hanHoanThanh >= ngayGiao),
    CONSTRAINT FK_CongViecCheTac_TaiKhoan FOREIGN KEY (maTaiKhoan)
        REFERENCES TaiKhoan(maTaiKhoan),
    CONSTRAINT FK_CongViecCheTac_YeuCauCheTac FOREIGN KEY (maYeuCau)
        REFERENCES YeuCauCheTac(maYeuCau)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- ThanhToan
-- ---------------------------------------------------------------------
CREATE TABLE ThanhToan (
    maThanhToan   VARCHAR(50)   NOT NULL,
    ngayThanhToan DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    soTien        DECIMAL(18,2) NOT NULL,
    phuongThuc    VARCHAR(100)  NOT NULL DEFAULT 'Tiền mặt',
    loaiKhoan     VARCHAR(100)  NULL,                          -- Dat coc / Thanh toan du ...
    trangThai     VARCHAR(50)   NOT NULL DEFAULT 'Thành công',
    maThamChieu   VARCHAR(100)  NULL,
    maDonHang     VARCHAR(50)   NOT NULL,
    CONSTRAINT PK_ThanhToan PRIMARY KEY (maThanhToan),
    CONSTRAINT CK_ThanhToan_soTien CHECK (soTien > 0),
    CONSTRAINT FK_ThanhToan_DonHang FOREIGN KEY (maDonHang)
        REFERENCES DonHang(maDonHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- ChiTietDonHang
-- Xoa don hang thi xoa luon cac dong chi tiet (ON DELETE CASCADE)
-- ---------------------------------------------------------------------
CREATE TABLE ChiTietDonHang (
    maChiTiet VARCHAR(50)   NOT NULL,
    soLuong   INT           NOT NULL DEFAULT 1,
    donGia    DECIMAL(18,2) NOT NULL,
    thanhTien DECIMAL(18,2) NOT NULL,
    maDonHang VARCHAR(50)   NOT NULL,
    maSanPham VARCHAR(50)   NOT NULL,
    CONSTRAINT PK_ChiTietDonHang PRIMARY KEY (maChiTiet),
    CONSTRAINT CK_CTDH_soLuong  CHECK (soLuong > 0),
    CONSTRAINT CK_CTDH_donGia   CHECK (donGia >= 0),
    CONSTRAINT CK_CTDH_thanhTien CHECK (thanhTien = soLuong * donGia),
    CONSTRAINT FK_ChiTietDonHang_DonHang FOREIGN KEY (maDonHang)
        REFERENCES DonHang(maDonHang) ON DELETE CASCADE,
    CONSTRAINT FK_ChiTietDonHang_SanPham FOREIGN KEY (maSanPham)
        REFERENCES SanPham(maSanPham)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- PhieuKho
-- ---------------------------------------------------------------------
CREATE TABLE PhieuKho (
    maPhieu       VARCHAR(50)   NOT NULL,
    loaiPhieu     VARCHAR(50)   NOT NULL,                      -- Nhap / Xuat
    ngayLap       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    lyDo          VARCHAR(500)  NULL,
    ghiChu        VARCHAR(1000) NULL,
    nguoiThucHien VARCHAR(100)  NULL,
    maDonHang     VARCHAR(50)   NULL,
    CONSTRAINT PK_PhieuKho PRIMARY KEY (maPhieu),
    CONSTRAINT FK_PhieuKho_DonHang FOREIGN KEY (maDonHang)
        REFERENCES DonHang(maDonHang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- ChiTietPhieuKho
-- Moi dong chi thuoc ve 1 san pham HOAC 1 nguyen lieu (khong ca hai, khong rong)
-- ---------------------------------------------------------------------
CREATE TABLE ChiTietPhieuKho (
    maChiTietPhieu VARCHAR(50)   NOT NULL,
    doiTuong       VARCHAR(100)  NULL,                         -- SanPham / NguyenLieu (co the suy ra tu 2 cot ma)
    soLuong        DECIMAL(18,3) NOT NULL,
    donGia         DECIMAL(18,2) NOT NULL DEFAULT 0,
    maPhieu        VARCHAR(50)   NOT NULL,
    maSanPham      VARCHAR(50)   NULL,
    maNguyenLieu   VARCHAR(50)   NULL,
    CONSTRAINT PK_ChiTietPhieuKho PRIMARY KEY (maChiTietPhieu),
    CONSTRAINT CK_CTPK_soLuong CHECK (soLuong > 0),
    CONSTRAINT CK_CTPK_donGia  CHECK (donGia >= 0),
    CONSTRAINT CK_CTPK_doiTuong CHECK (
        (maSanPham IS NOT NULL AND maNguyenLieu IS NULL)
        OR (maSanPham IS NULL AND maNguyenLieu IS NOT NULL)
    ),
    CONSTRAINT FK_ChiTietPhieuKho_PhieuKho FOREIGN KEY (maPhieu)
        REFERENCES PhieuKho(maPhieu) ON DELETE CASCADE,
    CONSTRAINT FK_ChiTietPhieuKho_SanPham FOREIGN KEY (maSanPham)
        REFERENCES SanPham(maSanPham),
    CONSTRAINT FK_ChiTietPhieuKho_NguyenVatLieu FOREIGN KEY (maNguyenLieu)
        REFERENCES NguyenVatLieu(maNguyenLieu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- BaoCaoDoanhThu
-- ---------------------------------------------------------------------
CREATE TABLE BaoCaoDoanhThu (
    maBaoCao       VARCHAR(50)   NOT NULL,
    tuNgay         DATE          NOT NULL,
    denNgay        DATE          NOT NULL,
    tongDoanhThu   DECIMAL(18,2) NOT NULL DEFAULT 0,
    doanhThuBanSan DECIMAL(18,2) NOT NULL DEFAULT 0,
    doanhThuDatLam DECIMAL(18,2) NOT NULL DEFAULT 0,
    CONSTRAINT PK_BaoCaoDoanhThu PRIMARY KEY (maBaoCao),
    CONSTRAINT CK_BaoCao_ngay  CHECK (denNgay >= tuNgay),
    CONSTRAINT CK_BaoCao_tong  CHECK (tongDoanhThu = doanhThuBanSan + doanhThuDatLam),
    CONSTRAINT CK_BaoCao_duong CHECK (doanhThuBanSan >= 0 AND doanhThuDatLam >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Index
-- MySQL tu dong tao index cho moi cot khoa ngoai, nen khong khai bao lai.
-- Duoi day la cac index phuc vu tim kiem / loc / bao cao.
-- ---------------------------------------------------------------------
CREATE INDEX IX_KhachHang_soDienThoai   ON KhachHang(soDienThoai);
CREATE INDEX IX_SanPham_trangThai       ON SanPham(trangThai);
CREATE INDEX IX_SanPham_loaiSanPham     ON SanPham(loaiSanPham);
CREATE INDEX IX_DonHang_ngayTao         ON DonHang(ngayTao);
CREATE INDEX IX_DonHang_trangThaiDon    ON DonHang(trangThaiDon);
CREATE INDEX IX_ThanhToan_ngayThanhToan ON ThanhToan(ngayThanhToan);
CREATE INDEX IX_PhieuKho_ngayLap        ON PhieuKho(ngayLap);
