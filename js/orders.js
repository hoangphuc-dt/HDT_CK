(function () {
  'use strict';
  const container = document.getElementById('customerOrderList');
  const adminRows = document.getElementById('adminOrderRows');
  const customRequestList = document.getElementById('customRequestList');
  const craftTaskList = document.getElementById('craftTaskList');
  const dashboardRecent = document.getElementById('dashboardRecentOrders');
  if (!container && !adminRows) return;

  const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
  const statusClass = status => ({
    'Chờ xử lý': 'b-gray', 'Chờ xác nhận': 'b-gray', 'Đã xác nhận': 'b-blue',
    'Chờ khách thanh toán': 'b-gold', 'Chờ xác nhận thanh toán': 'b-gold',
    'Đang làm': 'b-blue', 'Đang chế tác': 'b-blue', 'Chờ giao hàng': 'b-gold',
    'Đang giao': 'b-blue', 'Hoàn tất': 'b-green', 'Đã hủy': 'b-red'
  }[status] || 'b-gray');
  const statusBadge = status => { const badge = document.createElement('span'); badge.className = `badge ${statusClass(status)}`; badge.textContent = status || '—'; return badge; };
  const dateTime = value => {
    const date = new Date(String(value).replace(' ', 'T'));
    return Number.isNaN(date.getTime()) ? String(value || '') : date.toLocaleString('vi-VN');
  };
  async function loadDashboard() {
    if (!dashboardRecent) return;
    try {
      const response = await window.api('dashboard/summary.php');
      if (!response.success) throw new Error(response.message || 'Không tải được dashboard');
      const data = response.data || {};
      document.getElementById('dashPending').textContent = data.donCanXuLy ?? 0;
      document.getElementById('dashCrafting').textContent = data.donDangCheTac ?? 0;
      document.getElementById('dashDelivery').textContent = data.donChoGiao ?? 0;
      document.getElementById('dashDeposits').textContent = money.format(Number(data.tienCocThuThangNay || 0));
      document.getElementById('dashCompletedPayments').textContent = money.format(Number(data.tienThanhToanDonHoanTatThangNay || 0));
      document.getElementById('dashLowStock').textContent = `${data.nguyenLieuCanChuY ?? 0} nguyên liệu`;
      dashboardRecent.replaceChildren();
      const orders = data.donGanDay || [];
      if (!orders.length) { const row=document.createElement('tr'); const cell=document.createElement('td'); cell.colSpan=4; cell.textContent='Chưa có đơn hàng.'; row.appendChild(cell); dashboardRecent.appendChild(row); return; }
      orders.forEach(order => {
        const row=document.createElement('tr');
        [order.maDonHang, order.hoTen, order.loaiDon, order.trangThaiDon].forEach(value => { const cell=document.createElement('td'); cell.textContent=value || ''; row.appendChild(cell); });
        row.title = dateTime(order.ngayTao); dashboardRecent.appendChild(row);
      });
    } catch (error) {
      dashboardRecent.replaceChildren(); const row=document.createElement('tr'); const cell=document.createElement('td'); cell.colSpan=4; cell.textContent=error.message || 'Không tải được dashboard'; row.appendChild(cell); dashboardRecent.appendChild(row);
    }
  }

  const customForm = document.getElementById('customOrderForm');
  const customProductSelect = document.getElementById('customProductName');
  const customColor = document.getElementById('customColor');
  const customColorSwatch = document.getElementById('customColorSwatch');
  
  const colorSwatches = { 'Đỏ':'#e53935', 'Xanh lá':'#43a047', 'Xanh rêu':'#556b2f',
     'Vàng':'#fdd835', 'Cam':'#fb8c00', 'Xanh dương':'#1e88e5', 'Xanh aqua':'#26c6da',
      'Đen':'#212121', 'Trắng':'#ffffff', 'Nâu':'#795548', 'Hồng':'#ec407a', 'Tím':'#8e24aa' };
  
      function updateCustomColorSwatch() {
    if (!customColorSwatch) return;
    const color = colorSwatches[customColor?.value];
    customColorSwatch.style.backgroundColor = color || 'transparent';
    customColorSwatch.style.borderColor = customColor?.value === 'Trắng' ? '#9aa39d' : '#b8c0ba';
    customColorSwatch.title = customColor?.value || 'Chưa chọn màu';
  }
  customColor?.addEventListener('change', updateCustomColorSwatch);
  updateCustomColorSwatch();
  async function loadCustomProductOptions() {
    if (!customProductSelect) return;
    customProductSelect.replaceChildren(new Option('Đang tải danh sách sản phẩm...', ''));
    try {
      const response = await window.api('products/get.php?limit=100');
      if (!response.success) throw new Error(response.message || 'Không tải được sản phẩm');
      const products = response.data?.items || [];
      customProductSelect.replaceChildren(new Option(products.length ? 'Chọn sản phẩm' : 'Chưa có sản phẩm đang bán', ''));
      products.forEach(product => customProductSelect.add(new Option(product.tenSanPham, product.tenSanPham)));
      customProductSelect.disabled = products.length === 0;
    } catch (error) {
      customProductSelect.replaceChildren(new Option(error.message || 'Không tải được sản phẩm', ''));
      customProductSelect.disabled = true;
    }
  }
  if (customForm) {
    const due = customForm.querySelector('[name="ngayHen"]');
    const minDue = new Date(); minDue.setDate(minDue.getDate() + 3);
    const dateMin = `${minDue.getFullYear()}-${String(minDue.getMonth()+1).padStart(2,'0')}-${String(minDue.getDate()).padStart(2,'0')}`;
    due.min = dateMin;
    const customer = document.getElementById('customCustomer');
    if (customer) customer.value = window.currentUser?.hoTen || '';
    const deposit = customForm.querySelector('[name="tienCoc"]');
    deposit?.addEventListener('input', () => {
      const formatted = document.getElementById('customDepositFormatted');
      if (formatted) formatted.textContent = deposit.value === '' ? '' : new Intl.NumberFormat('vi-VN', {style:'currency',currency:'VND',maximumFractionDigits:0}).format(Number(deposit.value));
    });
    customForm.querySelectorAll('input,textarea').forEach(field => field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid'); field.style.borderColor = '';
      field.parentElement.querySelector('.field-error')?.remove();
    }));
  }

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
        const status = statusBadge(order.trangThaiDon);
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
        deposit.textContent = `Tiền cọc cần thu: ${money.format(Number(order.tienCoc))} · Đã nhận: ${money.format(Number(order.tienCocDaNhan || 0))}`;
        card.append(header, date, type);
        if (order.yeuCauCheTac) {
          const request = order.yeuCauCheTac;
          const details = document.createElement('p'); details.className = 'customer-order-date';
          details.textContent = `${request.moTa || ''}${request.mauSac ? ` · Màu: ${request.mauSac}` : ''}${request.kichThuoc ? ` · Kích thước: ${request.kichThuoc}` : ''}${request.ngayHen ? ` · Hẹn: ${request.ngayHen}` : ''}`;
          card.appendChild(details);
        }
        if (list.children.length) card.appendChild(list);
        card.append(amount, deposit);
        if (order.loaiDon === 'Đặt làm' && order.trangThaiDon === 'Chờ xác nhận') {
          const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn btn-soft'; cancel.textContent = 'Hủy yêu cầu';
          cancel.addEventListener('click', async () => {
            if (!window.confirm(`Hủy đơn ${order.maDonHang}?`)) return;
            const result = await window.api('orders/cancel_mine.php', 'POST', { maDonHang: order.maDonHang });
            if (!result.success) window.alert(result.message || 'Không hủy được đơn');
            await loadOrders();
          }); card.appendChild(cancel);
        } else if (order.loaiDon === 'Đặt làm' && order.trangThaiDon === 'Chờ khách thanh toán') {
          const paymentPrompt = document.createElement('p'); paymentPrompt.className = 'customer-order-date';
          paymentPrompt.textContent = `Vui lòng thanh toán tiền cọc ${money.format(Number(order.tienCoc))}, sau đó xác nhận bên dưới.`;
          const confirmPayment = document.createElement('button'); confirmPayment.type = 'button'; confirmPayment.className = 'btn'; confirmPayment.textContent = 'Xác nhận thanh toán';
          confirmPayment.addEventListener('click', async () => {
            if (!window.confirm(`Xác nhận bạn đã thanh toán ${money.format(Number(order.tienCoc))} tiền cọc?`)) return;
            confirmPayment.disabled = true;
            try {
              const result = await window.api('orders/confirm_payment.php', 'POST', {maDonHang: order.maDonHang});
              if (!result.success) throw new Error(result.message || 'Không gửi được xác nhận');
              await loadOrders();
            } catch (error) { window.alert(error.message); confirmPayment.disabled = false; }
          });
          card.append(paymentPrompt, confirmPayment);
        } else if (order.loaiDon === 'Đặt làm' && order.trangThaiDon === 'Chờ xác nhận thanh toán') {
          const awaiting = document.createElement('p'); awaiting.className = 'customer-order-date'; awaiting.textContent = 'Đã báo thanh toán; cửa hàng đang xác nhận đã nhận tiền.'; card.appendChild(awaiting);
        } else if (order.loaiDon === 'Đặt làm' && order.trangThaiDon === 'Đang làm') {
          const contact = document.createElement('p'); contact.className = 'customer-order-date'; contact.textContent = 'Muốn hủy đơn, vui lòng liên hệ cửa hàng.'; card.appendChild(contact);
        }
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
        const statusCell = document.createElement('td'); statusCell.appendChild(statusBadge(order.trangThaiDon)); row.appendChild(statusCell);
        const actionCell = document.createElement('td');
        const statusSelect = document.createElement('select'); statusSelect.className = 'order-status-select'; statusSelect.setAttribute('aria-label', 'Trạng thái mới');
        const transitions = order.loaiDon === 'Đặt làm'
          ? { 'Chờ xác nhận': ['Chờ khách thanh toán', 'Đã hủy'], 'Chờ khách thanh toán': ['Đã hủy'], 'Chờ xác nhận thanh toán': ['Đang làm', 'Đã hủy'], 'Đã xác nhận': ['Đang làm', 'Đã hủy'], 'Đang làm': ['Chờ giao hàng', 'Đã hủy'], 'Chờ xử lý': ['Đã xác nhận', 'Đã hủy'], 'Đang chế tác': ['Chờ giao hàng', 'Đã hủy'], 'Chờ giao hàng': ['Đang giao', 'Đã hủy'], 'Đang giao': ['Hoàn tất'] }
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
            await loadAdminOrders(); await loadDashboard();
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

  async function loadCustomWorkflow() {
    if (!customRequestList) return;
    if (customRequestList) customRequestList.textContent = 'Đang tải yêu cầu...';
    try {
      const response = await Promise.race([
        window.api('orders/list.php'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Máy chủ không phản hồi khi tải yêu cầu.')), 12000))
      ]);
      if (!response.success) throw new Error(response.message || 'Không tải được yêu cầu');
      const orders = response.data || [];
      if (customRequestList) {
        customRequestList.replaceChildren();
        const requests = orders.filter(o => o.loaiDon === 'Đặt làm' && ['Chờ xác nhận', 'Chờ xác nhận thanh toán'].includes(o.trangThaiDon));
        if (!requests.length) customRequestList.textContent = 'Hiện không có yêu cầu đặt làm đang chờ.';
        requests.forEach(order => {
          const card = document.createElement('article'); card.className = 'card task';
          const info = document.createElement('div');
          const heading = document.createElement('h3'); heading.textContent = `${order.maDonHang} · ${order.hoTen}`; info.appendChild(heading);
          const product = (order.yeuCau || '').match(/^Sản phẩm:\s*(.+)$/m)?.[1];
          const quantity = (order.yeuCau || '').match(/^Số lượng:\s*(.+)$/m)?.[1];
          const detail = document.createElement('p'); detail.className = 'meta'; detail.textContent = `Sản phẩm: ${product || '—'} · Số lượng: ${quantity || '—'}`; info.appendChild(detail);
          const description = document.createElement('p'); description.className = 'meta'; description.textContent = `Mô tả: ${order.yeuCauTuyChinh || order.yeuCau || '—'}`; info.appendChild(description);
          const specs = document.createElement('p'); specs.className = 'meta'; specs.textContent = `Màu sắc: ${order.mauSac || '—'} · Kích thước: ${order.kichThuoc || '—'} · Ngày hẹn: ${order.ngayHen || '—'}`; info.appendChild(specs);
          const id = document.createElement('label'); id.textContent = 'Mã đơn '; const code = document.createElement('input'); code.value = order.maDonHang; code.readOnly = true; id.appendChild(code); info.appendChild(id);
          const controls = document.createElement('div'); controls.className = 'task-actions';
          if (order.trangThaiDon === 'Chờ xác nhận') {
            const total = document.createElement('input'); total.type = 'number'; total.min = '1'; total.placeholder = 'Tổng thanh toán'; total.setAttribute('aria-label','Tổng thanh toán');
            const depositPreview = document.createElement('span'); depositPreview.textContent = 'Tiền cọc (20%): 0₫';
            total.addEventListener('input', () => { depositPreview.textContent = `Tiền cọc (20%): ${money.format(Math.round(Number(total.value || 0) * 0.2))}`; });
            const send = document.createElement('button'); send.type = 'button'; send.className = 'btn'; send.textContent = 'Gửi yêu cầu thanh toán';
            send.addEventListener('click', async () => {
              if (!total.value || Number(total.value) <= 0) { window.alert('Vui lòng nhập tổng thanh toán hợp lệ'); return; }
              send.disabled = true;
              try {
                const result = await window.api('orders/update_status.php','POST',{maDonHang:order.maDonHang,trangThaiDon:'Chờ khách thanh toán',tongTien:total.value});
                if (!result.success) throw new Error(result.message || 'Không gửi được yêu cầu thanh toán');
                await loadCustomWorkflow(); await loadAdminOrders(); await loadDashboard();
              } catch (error) { window.alert(error.message); send.disabled = false; }
            });
            const reason = document.createElement('textarea'); reason.maxLength = 1000; reason.placeholder = 'Lý do không thể nhận yêu cầu (nếu hủy)'; reason.setAttribute('aria-label', 'Lý do hủy yêu cầu');
            const reject = document.createElement('button'); reject.type = 'button'; reject.className = 'btn btn-danger'; reject.textContent = 'Hủy yêu cầu';
            reject.addEventListener('click', async () => {
              const explanation = reason.value.trim();
              if (!explanation) { window.alert('Vui lòng nhập lý do hủy để khách hàng được biết'); reason.focus(); return; }
              if (!window.confirm(`Hủy yêu cầu ${order.maDonHang} và gửi lý do này cho khách?`)) return;
              reject.disabled = true;
              try {
                const result = await window.api('orders/reject_custom.php', 'POST', {maDonHang: order.maDonHang, lyDo: explanation});
                if (!result.success) throw new Error(result.message || 'Không hủy được yêu cầu');
                await loadCustomWorkflow(); await loadAdminOrders(); await loadDashboard();
              } catch (error) { window.alert(error.message); reject.disabled = false; }
            });
            controls.append(total, depositPreview, send, reason, reject);
          } else {
            const amount = document.createElement('p'); amount.textContent = `Khách báo đã thanh toán cọc ${money.format(Number(order.tienCoc))}.`;
            const confirm = document.createElement('button'); confirm.type = 'button'; confirm.className = 'btn'; confirm.textContent = 'Xác nhận đã nhận cọc và chuyển chế tác';
            confirm.addEventListener('click', async () => {
              if (!window.confirm(`Đã kiểm tra và xác nhận cửa hàng nhận ${money.format(Number(order.tienCoc))} từ khách cho đơn ${order.maDonHang}?`)) return;
              confirm.disabled = true;
              try {
                const result = await window.api('orders/update_status.php','POST',{maDonHang:order.maDonHang,trangThaiDon:'Đang làm'});
                if (!result.success) throw new Error(result.message || 'Không xác nhận được thanh toán');
                await loadCustomWorkflow(); await loadAdminOrders(); await loadCraftTasks(); await loadDashboard();
              } catch (error) { window.alert(error.message); confirm.disabled = false; }
            });
            controls.append(amount, confirm);
          }
          card.append(info,controls); customRequestList.appendChild(card);
        });
      }
    } catch (error) {
      if (customRequestList) customRequestList.textContent=error.message || 'Không tải được yêu cầu';
    }
  }
  window.loadCustomWorkflow = loadCustomWorkflow;

  async function loadCraftTasks() {
    if (!craftTaskList) return;
    craftTaskList.textContent = 'Đang tải đơn chế tác...';
    try {
      const response = await window.api('tasks/list.php');
      if (!response.success) throw new Error(response.message || 'Không tải được công việc chế tác');
      const tasks = response.data || [];
      craftTaskList.replaceChildren();
      if (!tasks.length) { craftTaskList.textContent = 'Chưa có đơn cần chế tác.'; return; }
      tasks.forEach(task => {
        const card = document.createElement('article'); card.className = 'card task';
        const content = document.createElement('div');
        const title = document.createElement('h3'); title.textContent = `${task.maDonHang} · ${task.hoTen}`;
        const desc = document.createElement('p'); desc.className = 'meta'; desc.textContent = task.yeuCau || task.moTaYeuCau || '';
        const due = document.createElement('p'); due.textContent = `Hạn hoàn thành: ${task.hanHoanThanh || 'Chưa có hạn'}`;
        const status = document.createElement('p'); status.textContent = `Trạng thái: ${task.trangThaiCongViec}`;
        content.append(title, desc, due, status); card.appendChild(content);
        const actions = document.createElement('div'); actions.className = 'task-actions';
        const done = document.createElement('button'); done.type = 'button'; done.className = 'btn'; done.textContent = 'Xong';
        done.addEventListener('click', async () => {
          if (!window.confirm(`Đánh dấu ${task.maDonHang} đã chế tác xong và chuyển đơn sang Chờ giao hàng?`)) return;
          done.disabled = true;
          try {
            const result = await window.api('tasks/complete.php', 'POST', {maCongViec: task.maCongViec});
            if (!result.success) throw new Error(result.message || 'Không cập nhật được công việc');
            await loadCraftTasks();
            if (adminRows) { await loadAdminOrders(); await loadDashboard(); }
          } catch (error) { window.alert(error.message); done.disabled = false; }
        });
        actions.appendChild(done); card.appendChild(actions); craftTaskList.appendChild(card);
      });
    } catch (error) { craftTaskList.textContent = error.message || 'Không tải được công việc chế tác'; }
  }

  window.addEventListener('auth:changed', event => {
    if (event.detail?.vaiTro === 'KhachHang') { loadOrders(); loadCustomProductOptions(); }
    if (event.detail?.vaiTro === 'Admin') { loadDashboard(); loadAdminOrders(); loadCustomWorkflow(); loadCraftTasks(); }
    if (event.detail?.vaiTro === 'ThoLam') loadCraftTasks();
  });
  window.addEventListener('orders:refresh', () => { loadOrders(); loadAdminOrders(); loadCustomWorkflow(); loadCraftTasks(); });
  document.querySelector('[data-go="tracking"]')?.addEventListener('click', loadOrders);
  document.querySelector('[data-go="dashboard"]')?.addEventListener('click', loadDashboard);
  document.querySelector('[data-go="orders"]')?.addEventListener('click', loadAdminOrders);
  document.querySelector('[data-go="custom"]')?.addEventListener('click', loadCustomWorkflow);
  document.querySelector('[data-go="tasks"]')?.addEventListener('click', loadCraftTasks);
  customForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const error = document.getElementById('customOrderError');
    error.textContent = '';
    let invalid = false;
    customForm.querySelectorAll('.field-error').forEach(node => node.remove());
    customForm.querySelectorAll('input,textarea,select').forEach(field => {
      if ((field.required && !field.value.trim()) || (field.name === 'soLuong' && (!Number.isInteger(Number(field.value)) || Number(field.value)<1 || Number(field.value)>50)) || (field.name === 'ngayHen' && field.value < field.min) || (field.name === 'tienCoc' && field.value !== '' && Number(field.value)<0)) {
        invalid = true; field.setAttribute('aria-invalid','true'); field.style.borderColor = '#c0392b';
        const msg = document.createElement('small'); msg.className='field-error'; msg.style.color='#c0392b';
        msg.textContent = field.name === 'ngayHen' && field.value && field.value < field.min ? 'Ngày hẹn cần cách hôm nay ít nhất 3 ngày' : 'Vui lòng kiểm tra trường này';
        field.parentElement.appendChild(msg);
      }
    });
    if (invalid) return;
    button.disabled = true;
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await window.api('orders/custom.php', 'POST', payload);
      if (!response.success) throw new Error(response.message || 'Không gửi được yêu cầu');
      form.reset();
      if (window.currentUser?.vaiTro === 'Admin') window.alert(`Đã ghi nhận yêu cầu. Mã đơn: ${response.data.maDonHang}`);
      else window.alert(`Đã ghi nhận yêu cầu. Mã đơn của bạn là ${response.data.maDonHang}`);
      window.dispatchEvent(new Event('orders:refresh'));
      window.go(window.currentUser?.vaiTro === 'Admin' ? 'orders' : 'tracking');
    } catch (e) { error.textContent = e.message || 'Không kết nối được máy chủ'; }
    finally { button.disabled = false; }
  });
  if (window.currentUser?.vaiTro === 'KhachHang') { loadOrders(); loadCustomProductOptions(); }
  if (window.currentUser?.vaiTro === 'Admin') { loadDashboard(); loadAdminOrders(); loadCustomWorkflow(); loadCraftTasks(); }
  if (window.currentUser?.vaiTro === 'ThoLam') loadCraftTasks();
})();
