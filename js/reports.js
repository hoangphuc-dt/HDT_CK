(function () {
  const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
  const fields = { purchases: 'reportPurchases', ready: 'reportReady', custom: 'reportCustom', revenue: 'reportRevenue', profit: 'reportProfit' };
  const from = document.getElementById('fromM');
  const to = document.getElementById('toM');
  const button = document.getElementById('runRevenueReport');
  if (!from || !to || !button) return;
  const monthNow = new Date().toISOString().slice(0, 7);
  from.value = monthNow; to.value = monthNow;
  async function load() {
    const values = Object.values(fields);
    values.forEach(id => { document.getElementById(id).textContent = 'Đang tải…'; });
    try {
      const result = await window.api(`reports/revenue.php?from=${encodeURIComponent(from.value)}&to=${encodeURIComponent(to.value)}`);
      if (!result.success) throw new Error(result.message || 'Không tải được báo cáo');
      const data = result.data;
      document.getElementById(fields.purchases).textContent = money.format(Number(data.giaNhap));
      document.getElementById(fields.ready).textContent = money.format(Number(data.banSan));
      document.getElementById(fields.custom).textContent = money.format(Number(data.datLam));
      document.getElementById(fields.revenue).textContent = money.format(Number(data.doanhThu));
      const profit = document.getElementById(fields.profit);
      profit.textContent = money.format(Number(data.lai));
      profit.style.color = Number(data.lai) < 0 ? 'var(--warn)' : '';
    } catch (error) {
      values.forEach(id => { document.getElementById(id).textContent = '—'; });
      document.getElementById('reportNote').textContent = error.message || 'Không tải được báo cáo';
    }
  }
  button.addEventListener('click', load);
  document.querySelector('[data-go="reports"]')?.addEventListener('click', load);
  window.addEventListener('auth:changed', event => { if (event.detail?.vaiTro === 'Admin') load(); });
  if (window.currentUser?.vaiTro === 'Admin') load();
})();
