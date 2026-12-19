(function () {
  'use strict';
  const rows = document.getElementById('inventoryRows');
  const dialog = document.getElementById('materialDialog');
  const form = document.getElementById('materialForm');
  const error = document.getElementById('materialFormError');
  if (!rows || !dialog || !form) return;

  const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
  const api = window.api;

  function addCell(row, value) {
    const cell = document.createElement('td');
    cell.textContent = value == null || value === '' ? '—' : String(value);
    row.appendChild(cell);
    return cell;
  }

  function openMaterial(item = null) {
    form.reset();
    error.textContent = '';
    form.elements.maNguyenLieu.value = item?.maNguyenLieu || '';
    form.elements.tenNguyenLieu.value = item?.tenNguyenLieu || '';
    form.elements.loaiNguyenLieu.value = item?.loaiNguyenLieu || '';
    form.elements.donViTinh.value = item?.donViTinh || '';
    form.elements.soLuongTon.value = item?.soLuongTon ?? '0';
    form.elements.donGia.value = item?.donGia ?? '0';
    form.elements.nguongCanhBao.value = item?.nguongCanhBao ?? '0';
    form.elements.ghiChu.value = item?.ghiChu || '';
    document.getElementById('materialDialogTitle').textContent = item ? 'Cập nhật nguyên liệu' : 'Thêm nguyên liệu';
    dialog.showModal();
  }

  async function loadInventory() {
    rows.innerHTML = '<tr><td colspan="9">Đang tải kho...</td></tr>';
    try {
      const [materialsResponse, productsResponse] = await Promise.all([
        api('inventory/materials.php'),
        api('products/get.php?limit=100'),
      ]);
      if (!materialsResponse.success) throw new Error(materialsResponse.message || 'Không tải được nguyên liệu');
      if (!productsResponse.success) throw new Error(productsResponse.message || 'Không tải được sản phẩm');
      rows.replaceChildren();
      const materials = materialsResponse.data || [];
      const products = productsResponse.data?.items || [];
      if (!materials.length && !products.length) {
        const tr = document.createElement('tr'); const td = addCell(tr, 'Kho chưa có dữ liệu'); td.colSpan = 9; rows.appendChild(tr); return;
      }
      products.forEach(product => {
        const tr = document.createElement('tr');
        addCell(tr, product.maSanPham); addCell(tr, product.tenSanPham); addCell(tr, 'Sản phẩm');
        addCell(tr, product.soLuongTon); addCell(tr, 'cái'); addCell(tr, money.format(Number(product.giaBan || 0)));
        addCell(tr, '—'); addCell(tr, Number(product.soLuongTon) > 0 ? 'Còn hàng' : 'Hết hàng');
        addCell(tr, 'Quản lý tại mục Sản phẩm');
        rows.appendChild(tr);
      });
      materials.forEach(item => {
        const tr = document.createElement('tr');
        tr.dataset.search = [item.maNguyenLieu, item.tenNguyenLieu, item.loaiNguyenLieu, item.donViTinh].join(' ').toLocaleLowerCase('vi');
        addCell(tr, item.maNguyenLieu); addCell(tr, item.tenNguyenLieu); addCell(tr, item.loaiNguyenLieu || 'Nguyên liệu');
        addCell(tr, item.soLuongTon); addCell(tr, item.donViTinh); addCell(tr, money.format(Number(item.donGia || 0)));
        addCell(tr, item.nguongCanhBao);
        const status = addCell(tr, Number(item.soLuongTon) <= Number(item.nguongCanhBao) ? 'Cần nhập thêm' : 'Đủ tồn kho');
        if (Number(item.soLuongTon) <= Number(item.nguongCanhBao)) status.className = 'badge b-warn';
        const actions = document.createElement('td');
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'btn btn-soft product-action'; edit.textContent = 'Sửa';
        edit.addEventListener('click', () => openMaterial(item));
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-danger product-action'; remove.textContent = 'Xóa';
        remove.addEventListener('click', async () => {
          if (!window.confirm(`Xóa nguyên liệu “${item.tenNguyenLieu}” (${item.maNguyenLieu})?`)) return;
          const result = await api('inventory/delete_material.php', 'POST', {maNguyenLieu: item.maNguyenLieu});
          if (!result.success) { window.alert(result.message || 'Không xóa được nguyên liệu'); return; }
          await loadInventory();
        });
        actions.append(edit, remove); tr.appendChild(actions); rows.appendChild(tr);
      });
      if (typeof window.filterTable === 'function') window.filterTable('invSearch', 'invTable');
    } catch (e) {
      rows.replaceChildren(); const tr = document.createElement('tr'); const td = addCell(tr, e.message || 'Không tải được kho'); td.colSpan = 9; rows.appendChild(tr);
    }
  }

  document.getElementById('addMaterialBtn')?.addEventListener('click', () => openMaterial());
  document.getElementById('cancelMaterialBtn')?.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault(); error.textContent = '';
    const button = form.querySelector('[type="submit"]'); button.disabled = true;
    try {
      const result = await api('inventory/save_material.php', 'POST', Object.fromEntries(new FormData(form).entries()));
      if (!result.success) throw new Error(result.message || 'Không lưu được nguyên liệu');
      dialog.close(); await loadInventory();
    } catch (e) { error.textContent = e.message || 'Không lưu được nguyên liệu'; }
    finally { button.disabled = false; }
  });
  document.querySelector('[data-go="inventory"]')?.addEventListener('click', loadInventory);
  window.addEventListener('auth:changed', event => { if (event.detail?.vaiTro === 'Admin') loadInventory(); });
  if (window.currentUser?.vaiTro === 'Admin') loadInventory();
})();
