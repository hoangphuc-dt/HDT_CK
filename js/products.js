(function () {
  'use strict';

  const rows = document.getElementById('productRows');
  const catalog = document.getElementById('productCatalog');
  const addButton = document.getElementById('addProductBtn');
  const dialog = document.getElementById('productDialog');
  const form = document.getElementById('productForm');
  const error = document.getElementById('productFormError');
  const actionsHead = document.getElementById('productActionsHead');
  const removeImageWrap = document.getElementById('removeImageWrap');
  const detailDialog = document.getElementById('productDetailDialog');
  if ((!rows && !catalog) || !form || !dialog) return;

  let isAdmin = false;
  let isCustomer = false;
  let products = [];
  let productsLoaded = false;
  let cart = [];
  let cartStorageKey = 'handmade-cart-anonymous';
  const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

  function setAdmin(user) {
    isAdmin = !!user && user.vaiTro === 'Admin';
    isCustomer = !!user && user.vaiTro === 'KhachHang';
    if (addButton) addButton.hidden = !isAdmin;
    if (actionsHead) actionsHead.hidden = !isAdmin;
    if (isCustomer) {
      cartStorageKey = `handmade-cart-${user.tenDangNhap}`;
      try { cart = JSON.parse(localStorage.getItem(cartStorageKey) || '[]'); } catch { cart = []; }
      renderCart();
    }
    if (user && ['Admin', 'KhachHang'].includes(user.vaiTro)) loadProducts();
  }

  function cell(row, value) {
    const td = document.createElement('td');
    td.textContent = value == null || value === '' ? '—' : String(value);
    row.appendChild(td);
    return td;
  }

  async function loadProducts() {
    if (rows) rows.replaceChildren(Object.assign(document.createElement('tr'), { innerHTML: '<td colspan="8">Đang tải sản phẩm...</td>' }));
    if (catalog) catalog.textContent = 'Đang tải sản phẩm...';
    try {
      const res = await window.api('products/get.php?limit=100');
      if (!res.success) throw new Error(res.message || 'Không tải được danh sách sản phẩm');
      products = res.data.items || [];
      productsLoaded = true;
      renderProducts();
      if (catalog) renderCart();
    } catch (e) {
      if (rows) rows.replaceChildren(Object.assign(document.createElement('tr'), { innerHTML: `<td colspan="8">${escapeHtml(e.message)}</td>` }));
      if (catalog) catalog.textContent = e.message;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function renderProducts() {
    if (catalog) {
      renderCustomerCatalog();
      return;
    }
    rows.replaceChildren();
    if (!products.length) {
      const tr = document.createElement('tr');
      const td = cell(tr, 'Chưa có sản phẩm'); td.colSpan = 8;
      rows.appendChild(tr); return;
    }
    products.forEach(product => {
      const tr = document.createElement('tr');
      const imageCell = document.createElement('td');
      if (product.hinhAnh) {
        const image = document.createElement('img');
        image.className = 'product-thumb';
        image.src = product.hinhAnh;
        image.alt = `Ảnh ${product.tenSanPham || 'sản phẩm'}`;
        image.loading = 'lazy';
        image.onerror = () => { image.hidden = true; imageCell.textContent = 'Không tải được ảnh'; };
        imageCell.appendChild(image);
      } else imageCell.textContent = 'Chưa có ảnh';
      tr.appendChild(imageCell);
      cell(tr, product.maSanPham);
      const name = cell(tr, product.tenSanPham);
      name.classList.add('code');
      cell(tr, money.format(Number(product.giaBan || 0)));
      cell(tr, product.soLuongTon);
      const status = cell(tr, product.trangThai);
      const detailCell = document.createElement('td');
      const detail = document.createElement('button');
      detail.type = 'button'; detail.className = 'btn btn-soft product-action'; detail.textContent = 'Xem chi tiết';
      detail.addEventListener('click', () => showDetails(product));
      detailCell.appendChild(detail); tr.appendChild(detailCell);
      if (isAdmin) {
        const actions = document.createElement('td');
        const edit = document.createElement('button');
        edit.type = 'button'; edit.className = 'btn btn-soft product-action'; edit.textContent = 'Sửa';
        edit.addEventListener('click', () => openForm(product));
        const remove = document.createElement('button');
        remove.type = 'button'; remove.className = 'btn btn-danger product-action'; remove.textContent = 'Xóa';
        remove.addEventListener('click', () => deleteProduct(product));
        actions.append(edit, remove); tr.appendChild(actions);
      }
      rows.appendChild(tr);
    });
    if (typeof window.filterTable === 'function') window.filterTable('prodSearch', 'prodTable');
  }

  function renderCustomerCatalog() {
    catalog.replaceChildren();
    const query = document.getElementById('prodSearch').value.trim().toLocaleLowerCase('vi');
    const visible = products.filter(p => [p.tenSanPham, p.loaiSanPham, p.chatLieu, p.moTa].join(' ').toLocaleLowerCase('vi').includes(query));
    if (!visible.length) {
      const empty = document.createElement('p'); empty.className = 'catalog-empty';
      empty.textContent = products.length ? 'Không tìm thấy sản phẩm phù hợp.' : 'Hiện chưa có sản phẩm đang bán.';
      catalog.appendChild(empty); return;
    }
    visible.forEach(product => {
      const card = document.createElement('article'); card.className = 'store-product-card';
      const media = document.createElement('div'); media.className = 'store-product-media';
      if (product.hinhAnh) {
        const image = document.createElement('img'); image.src = product.hinhAnh; image.alt = product.tenSanPham; image.loading = 'lazy';
        image.onerror = () => { image.hidden = true; media.classList.add('no-image'); media.textContent = 'Chưa có ảnh'; };
        media.appendChild(image);
      } else { media.classList.add('no-image'); media.textContent = 'Chưa có ảnh'; }
      const info = document.createElement('div'); info.className = 'store-product-info';
      const name = document.createElement('h3'); name.textContent = product.tenSanPham || 'Sản phẩm';
      const type = document.createElement('p'); type.className = 'store-product-type'; type.textContent = product.loaiSanPham || product.chatLieu || 'Handmade';
      const price = document.createElement('strong'); price.className = 'store-product-price'; price.textContent = money.format(Number(product.giaBan || 0));
      const stock = document.createElement('span'); stock.className = 'store-product-stock'; stock.textContent = `Còn ${product.soLuongTon} sản phẩm`;
      const detail = document.createElement('button'); detail.type = 'button'; detail.className = 'btn btn-soft'; detail.textContent = 'Chi tiết'; detail.addEventListener('click', () => showDetails(product));
      const add = document.createElement('button'); add.type = 'button'; add.className = 'btn'; add.textContent = 'Thêm vào giỏ'; 
      add.disabled = Number(product.soLuongTon) < 1; add.addEventListener('click', () => addToCart(product));
      
      const buy = document.createElement('button'); buy.type = 'button'; buy.className = 'store-buy-now'; buy.textContent = 'Mua ngay'; buy.disabled = Number(product.soLuongTon) < 1; buy.addEventListener('click', () => { addToCart(product); document.getElementById('cartDialog').showModal(); });
      const buttons = document.createElement('div'); buttons.className = 'store-product-actions'; buttons.append(detail, add, buy);
      info.append(name, type, price, stock, buttons); card.append(media, info); catalog.appendChild(card);
    });
  }

  function addToCart(product) {
    const item = cart.find(entry => entry.maSanPham === product.maSanPham);
    if (item) item.soLuong = Math.min(Number(product.soLuongTon), item.soLuong + 1);
    else cart.push({ maSanPham: product.maSanPham, soLuong: 1 });
    saveCart();
  }

  function saveCart() {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    renderCart();
  }

  function renderCart() {
    const list = document.getElementById('cartItems');
    if (!list) return;
    list.replaceChildren();
    let total = 0; let count = 0;
    if (productsLoaded) cart = cart.filter(entry => products.some(product => product.maSanPham === entry.maSanPham));
    cart.forEach(entry => {
      const product = products.find(p => p.maSanPham === entry.maSanPham);
      if (!product) return;
      count += entry.soLuong; total += Number(product.giaBan || 0) * entry.soLuong;
      const row = document.createElement('div'); row.className = 'cart-item';
      const title = document.createElement('strong'); title.textContent = product.tenSanPham;
      const qty = document.createElement('span'); qty.textContent = `${entry.soLuong} × ${money.format(Number(product.giaBan || 0))}`;
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-soft'; remove.textContent = 'Bỏ'; remove.addEventListener('click', () => { cart = cart.filter(item => item.maSanPham !== entry.maSanPham); saveCart(); });
      row.append(title, qty, remove); list.appendChild(row);
    });
    if (!cart.length) list.textContent = 'Giỏ hàng đang trống.';
    const countEl = document.getElementById('cartCount'); if (countEl) countEl.textContent = String(count);
    const totalEl = document.getElementById('cartTotal'); if (totalEl) totalEl.textContent = money.format(total);
    const checkout = document.getElementById('checkoutButton'); if (checkout) checkout.disabled = count === 0;
  }

  function showDetails(product) {
    document.getElementById('productDetailTitle').textContent = product.tenSanPham || 'Chi tiết sản phẩm';
    const image = document.getElementById('productDetailImage');
    image.hidden = !product.hinhAnh;
    image.onerror = () => { image.hidden = true; };
    image.src = product.hinhAnh || '';
    const fields = document.getElementById('productDetailFields');
    fields.replaceChildren();
    product.hinhThucBan = "Bán sẵn";
    [
      ['Mã sản phẩm', product.maSanPham], ['Loại sản phẩm', product.loaiSanPham],
      ['Chất liệu', product.chatLieu], ['Hình thức bán', product.hinhThucBan],
      ['Giá bán', money.format(Number(product.giaBan || 0))], ['Số lượng tồn', product.soLuongTon],
      ['Trạng thái', product.trangThai], ['Mô tả', product.moTa]
    ].forEach(([label, value]) => {
      const term = document.createElement('dt'); term.textContent = label;
      const description = document.createElement('dd'); description.textContent = value == null || value === '' ? 'Bán sẵn' : String(value);
      fields.append(term, description);
    });
    detailDialog.showModal();
  }

  function openForm(product) {
    if (!isAdmin) return;
    form.reset();
    error.textContent = '';
    form.elements.maSanPham.value = product?.maSanPham || '';
    form.elements.tenSanPham.value = product?.tenSanPham || '';
    form.elements.loaiSanPham.value = product?.loaiSanPham || '';
    form.elements.chatLieu.value = product?.chatLieu || '';
    form.elements.hinhThucBan.value = 'Bán sẵn';
    form.elements.giaBan.value = product?.giaBan ?? 0;
    form.elements.soLuongTon.value = product?.soLuongTon ?? 0;
    form.elements.trangThai.value = product?.trangThai || 'Đang bán';
    form.elements.moTa.value = product?.moTa || '';
    removeImageWrap.hidden = !product?.hinhAnh;
    form.elements.xoaHinhAnh.checked = false;
    document.getElementById('productDialogTitle').textContent = product ? 'Sửa sản phẩm' : 'Thêm sản phẩm';
    dialog.showModal();
  }

  async function deleteProduct(product) {
    if (!isAdmin || !window.confirm(`Xóa sản phẩm “${product.tenSanPham}” (${product.maSanPham})?`)) return;
    try {
      const res = await window.api('products/delete.php', 'POST', { maSanPham: product.maSanPham });
      if (!res.success) throw new Error(res.message || 'Không xóa được sản phẩm');
      await loadProducts();
    } catch (e) { window.alert(e.message); }
  }

  addButton?.addEventListener('click', () => openForm());
  document.getElementById('cancelProductBtn').addEventListener('click', () => dialog.close());
  document.getElementById('closeProductDetailBtn').addEventListener('click', () => detailDialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!isAdmin) return;
    error.textContent = '';
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const body = new FormData(form);
      // Trường disabled không được FormData gửi lên; hình thức bán luôn là bán sẵn.
      body.set('hinhThucBan', 'Bán sẵn');
      const id = body.get('maSanPham');
      const path = id ? 'products/update.php' : 'products/add.php';
      const res = await fetch('backend/' + path, { method: 'POST', body, credentials: 'same-origin' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Không lưu được sản phẩm');
      dialog.close();
      await loadProducts();
    } catch (e) { error.textContent = e.message || 'Không kết nối được máy chủ'; }
    finally { submit.disabled = false; }
  });

  addEventListener('auth:changed', event => setAdmin(event.detail));
  document.querySelector('[data-go="products"]')?.addEventListener('click', loadProducts);
  document.getElementById('prodSearch').addEventListener('input', () => {
    if (catalog) renderCustomerCatalog();
    else window.filterTable('prodSearch', 'prodTable');
  });
  document.getElementById('openCartButton')?.addEventListener('click', () => document.getElementById('cartDialog').showModal());
  document.getElementById('closeCartButton')?.addEventListener('click', () => document.getElementById('cartDialog').close());
  document.getElementById('checkoutButton')?.addEventListener('click', async event => {
    if (!cart.length) return;
    const button = event.currentTarget;
    const errorEl = document.getElementById('checkoutError');
    errorEl.textContent = '';
    button.disabled = true;
    button.textContent = 'Đang gửi đơn...';
    try {
      const result = await window.api('orders/create.php', 'POST', {
        items: cart.map(item => ({ maSanPham: item.maSanPham, soLuong: item.soLuong })),
        ghiChu: document.getElementById('orderNote').value.trim()
      });
      if (!result.success) throw new Error(result.message || 'Không đặt được hàng');
      cart = [];
      localStorage.removeItem(cartStorageKey);
      document.getElementById('orderNote').value = '';
      renderCart();
      document.getElementById('cartDialog').close();
      await loadProducts();
      window.alert(`Đặt hàng thành công. Mã đơn: ${result.data.maDonHang}`);
      window.go('tracking');
      window.dispatchEvent(new Event('orders:refresh'));
    } catch (e) {
      errorEl.textContent = e.message || 'Không kết nối được máy chủ';
    } finally {
      button.disabled = cart.length === 0;
      button.textContent = 'Đặt hàng';
    }
  });
  if (window.currentUser) setAdmin(window.currentUser);
})();
