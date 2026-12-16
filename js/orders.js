(function () {
  'use strict';
  const container = document.getElementById('customerOrderList');
  const adminRows = document.getElementById('adminOrderRows');
  if (!container && !adminRows) return;

  const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
  const dateTime = value => {
    const date = new Date(String(value).replace(' ', 'T'));
    return Number.isNaN(date.getTime()) ? String(value || '') : date.toLocaleString('vi-VN');
  };

  async function loadOrders() {
    if (!container) return;
    container.textContent = 'Đang tải đơn hàng...';
    try {
      const response = await window.api('orders/mine.php');
      if (!response.success) throw new Error(response.message || 'Không tải được đơn hàng');
      const orders = response.data || [];
      container.replaceChildren();
      if (!orders.length) {
        const empty = document.createElement('div'); empty.className = 'card order-card';
        const title = document.createElement('h2'); title.textContent = 'Bạn chưa có đơn hàng';
        const message = document.createElement('p'); message.className = 'desc'; message.textContent = 'Các đơn bạn đặt sẽ xuất hiện tại đây.';
        empty.append(title, message); container.appendChild(empty); return;
      }
      orders.forEach(order => {
        const card = document.createElement('article'); card.className = 'card customer-order-card';
        const header = document.createElement('div'); header.className = 'customer-order-header';
        const id = document.createElement('h2'); id.textContent = `Đơn ${order.maDonHang}`;
        const status = document.createElement('span'); status.className = 'badge b-gold'; status.textContent = order.trangThaiDon;
        header.append(id, status);
        const date = document.createElement('p'); date.className = 'customer-order-date'; date.textContent = `Ngày đặt: ${dateTime(order.ngayTao)}`;
        const type = document.createElement('p'); type.className = 'customer-order-date'; type.textContent = `Loại đơn: ${order.loaiDon}`;
        const list = document.createElement('ul'); list.className = 'customer-order-items';
        (order.items || []).forEach(item => {
          const line = document.createElement('li');
          const name = document.createElement('span'); name.textContent = `${item.tenSanPham} × ${item.soLuong}`;
          const total = document.createElement('strong'); total.textContent = money.format(Number(item.thanhTien));
          line.append(name, total); list.appendChild(line);
        });
        const amount = document.createElement('div'); amount.className = 'customer-order-total';
        amount.textContent = `Tổng cộng: ${money.format(Number(order.tongTien))}`;
        const deposit = document.createElement('p'); deposit.className = 'customer-order-date';
        deposit.textContent = `Đã cọc: ${money.format(Number(order.tienCoc))}`;
        card.append(header, date, type);
        if (order.yeuCauCheTac) {
          const request = order.yeuCauCheTac;
          const details = document.createElement('p'); details.className = 'customer-order-date';
          details.textContent = `${request.moTa || ''}${request.mauSac ? ` · Màu: ${request.mauSac}` : ''}${request.kichThuoc ? ` · Kích thước: ${request.kichThuoc}` : ''}${request.ngayHen ? ` · Hẹn: ${request.ngayHen}` : ''}`;
          card.appendChild(details);
        }
        if (list.children.length) card.appendChild(list);
        card.append(amount, deposit);
        if (order.ghiChu) { const note = document.createElement('p'); note.className = 'customer-order-date'; note.textContent = `Ghi chú: ${order.ghiChu}`; card.appendChild(note); }
        container.appendChild(card);
      });
    } catch (error) {
      container.textContent = error.message || 'Không tải được đơn hàng';
    }
  }

  async function loadAdminOrders() {
    if (!adminRows) return;
    adminRows.innerHTML = '<tr><td colspan="8">Đang tải đơn hàng...</td></tr>';
    try {
      const response = await window.api('orders/list.php');
      if (!response.success) throw new Error(response.message || 'Không tải được đơn hàng');
      adminRows.replaceChildren();
      const orders = response.data || [];
      if (!orders.length) {
        const row = document.createElement('tr'); const cell = document.createElement('td');
        cell.colSpan = 8; cell.textContent = 'Chưa có đơn hàng'; row.appendChild(cell); adminRows.appendChild(row); return;
      }
      orders.forEach(order => {
        const row = document.createElement('tr');
        row.dataset.status = order.trangThaiDon;
        row.dataset.search = [order.maDonHang, order.hoTen, order.soDienThoai, order.loaiDon, order.ghiChu, order.yeuCau].join(' ').toLocaleLowerCase('vi');
        [order.maDonHang, order.hoTen, order.soDienThoai || '—', order.loaiDon, dateTime(order.ngayTao), money.format(Number(order.tongTien))]
          .forEach(value => { const cell = document.createElement('td'); cell.textContent = value == null ? '' : String(value); row.appendChild(cell); });
        const statusCell = document.createElement('td'); statusCell.textContent = order.trangThaiDon; row.appendChild(statusCell);
        const actionCell = document.createElement('td');
        const statusSelect = document.createElement('select'); statusSelect.className = 'order-status-select'; statusSelect.setAttribute('aria-label', 'Trạng thái mới');
        const transitions = order.loaiDon === 'Đặt làm'
          ? { 'Chờ xử lý': ['Đã xác nhận', 'Đã hủy'], 'Đã xác nhận': ['Đang chế tác', 'Đã hủy'], 'Đang chế tác': ['Chờ giao hàng', 'Đã hủy'], 'Chờ giao hàng': ['Đang giao', 'Đã hủy'], 'Đang giao': ['Hoàn tất'] }
          : { 'Chờ xử lý': ['Đã xác nhận', 'Đã hủy'], 'Đã xác nhận': ['Đang giao', 'Đã hủy'], 'Đang giao': ['Hoàn tất'] };
        const statuses = [order.trangThaiDon, ...(transitions[order.trangThaiDon] || [])];
        statuses.forEach(status => { const option = document.createElement('option'); option.value = status; option.textContent = status; option.selected = status === order.trangThaiDon; statusSelect.appendChild(option); });
        if (!statuses.includes(order.trangThaiDon)) { const option = document.createElement('option'); option.value = order.trangThaiDon; option.textContent = order.trangThaiDon; option.selected = true; statusSelect.appendChild(option); }
        const updateButton = document.createElement('button'); updateButton.type = 'button'; updateButton.className = 'btn btn-soft product-action'; updateButton.textContent = 'Lưu';
        updateButton.addEventListener('click', async () => {
          const nextStatus = statusSelect.value;
          if (nextStatus === order.trangThaiDon) return;
          if (nextStatus === 'Đã hủy' && !window.confirm(`Xác nhận hủy đơn ${order.maDonHang}?`)) return;
          const payload = { maDonHang: order.maDonHang, trangThaiDon: nextStatus };
          if (order.loaiDon === 'Đặt làm' && nextStatus === 'Đã xác nhận') {
            const total = window.prompt('Nhập tổng tiền báo khách (VND):', String(order.tongTien || ''));
            if (total === null) return;
            const deposit = window.prompt('Nhập tiền cọc (VND), nhập 0 nếu không yêu cầu:', String(order.tienCoc || 0));
            if (deposit === null) return;
            payload.tongTien = total; payload.tienCoc = deposit;
          }
          updateButton.disabled = true;
          try {
            const result = await window.api('orders/update_status.php', 'POST', payload);
            if (!result.success) throw new Error(result.message || 'Không cập nhật được trạng thái');
            await loadAdminOrders();
          } catch (error) { window.alert(error.message); updateButton.disabled = false; }
        });
        actionCell.append(statusSelect, updateButton); row.appendChild(actionCell);
        row.title = order.yeuCau || (order.items || []).map(item => `${item.tenSanPham} × ${item.soLuong}`).join(', ');
        adminRows.appendChild(row);
      });
      if (typeof window.filterTable === 'function') window.filterTable('orderSearch', 'orderTable');
    } catch (error) {
      adminRows.replaceChildren();
      const row = document.createElement('tr'); const cell = document.createElement('td');
      cell.colSpan = 8; cell.textContent = error.message || 'Không tải được đơn hàng'; row.appendChild(cell); adminRows.appendChild(row);
    }
  }

  window.addEventListener('auth:changed', event => {
    if (event.detail?.vaiTro === 'KhachHang') loadOrders();
    if (event.detail?.vaiTro === 'Admin') loadAdminOrders();
  });
  window.addEventListener('orders:refresh', () => { loadOrders(); loadAdminOrders(); });
  document.querySelector('[data-go="tracking"]')?.addEventListener('click', loadOrders);
  document.querySelector('[data-go="orders"]')?.addEventListener('click', loadAdminOrders);
  document.getElementById('customOrderForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const error = document.getElementById('customOrderError');
    error.textContent = '';
    button.disabled = true;
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await window.api('orders/custom.php', 'POST', payload);
      if (!response.success) throw new Error(response.message || 'Không gửi được yêu cầu');
      form.reset();
      window.alert(`Đã gửi yêu cầu đặt làm. Mã đơn: ${response.data.maDonHang}`);
      window.dispatchEvent(new Event('orders:refresh'));
      window.go('tracking');
    } catch (e) { error.textContent = e.message || 'Không kết nối được máy chủ'; }
    finally { button.disabled = false; }
  });
  if (window.currentUser?.vaiTro === 'KhachHang') loadOrders();
  if (window.currentUser?.vaiTro === 'Admin') loadAdminOrders();
})();
