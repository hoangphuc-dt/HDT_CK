// ---------- Điều hướng ----------
const ADMIN_PAGES = ['dashboard','orders','custom','products','inventory','tasks','reports'];

function go(id){
  const page = document.getElementById(id);
  if(!page) return;
  const standalone = page.classList.contains('standalone');
  document.getElementById('shell').hidden = standalone;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p === page));
  document.querySelectorAll('[data-go]').forEach(n => n.classList.toggle('active', n.dataset.go === id));
  window.scrollTo(0,0);
  if(id === 'reports') drawChart();
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

// ---------- Tìm kiếm bảng ----------
function filterTable(inputId, tableId){
  const q = document.getElementById(inputId).value.trim().toLowerCase();
  const statusEl = document.getElementById('orderStatus');
  const status = (tableId === 'orderTable' && statusEl) ? statusEl.value : '';
  document.querySelectorAll('#' + tableId + ' tbody tr').forEach(tr => {
    const text = (tableId === 'orderTable' && tr.dataset.search ? tr.dataset.search : tr.innerText).toLowerCase();
    const okText = !q || text.includes(q);
    const okStatus = !status || (tr.dataset.status ? tr.dataset.status === status : text.includes(status.toLowerCase()));
    tr.style.display = (okText && okStatus) ? '' : 'none';
  });
}

// ---------- Biểu đồ doanh thu (đơn vị: nghìn đồng) ----------
const MAX = 500;
const ready = [196,216,246,206,234,223,223,246,234,234,246,234];
const custom = [96,96,120,110,120,100,120,126,126,126,136,146];

function drawChart(){
  const plot = document.getElementById('plot');
  const xaxis = document.getElementById('xaxis');
  if(plot.children.length) return;
  for(let i=0;i<12;i++){
    const m = document.createElement('div');
    m.className = 'month';
    m.innerHTML =
      '<div class="bars">' +
        '<div class="bar g" title="Hàng có sẵn: ' + ready[i] + 'k" style="height:' + (ready[i]/MAX*100) + '%"></div>' +
        '<div class="bar o" title="Đặt làm riêng: ' + custom[i] + 'k" style="height:' + (custom[i]/MAX*100) + '%"></div>' +
      '</div>';
    plot.appendChild(m);
    const lbl = document.createElement('div');
    lbl.className = 'month-label';
    lbl.textContent = 'T' + (i+1);
    xaxis.appendChild(lbl);
  }
}

// Khởi động ở trang đăng nhập
go('login');
