(function () {
  'use strict';
  const rows = document.getElementById('accountRows');
  if (!rows) return;

  window.loadAccounts = async function () {
    if (window.currentUser?.vaiTro !== 'Admin') return;
    const message = document.getElementById('accountsMessage');
    rows.innerHTML = '<tr><td colspan="4">Đang tải tài khoản...</td></tr>';
    message.textContent = '';
    try {
      const result = await window.api('accounts/list.php');
      if (!result.success) throw new Error(result.message || 'Không tải được tài khoản');
      rows.replaceChildren();
      if (!result.data.length) {
        const tr = document.createElement('tr'); tr.innerHTML = '<td colspan="4">Chưa có tài khoản</td>'; rows.appendChild(tr); return;
      }
      result.data.forEach(account => {
        const tr = document.createElement('tr');
        for (const value of [account.hoTen || '—', account.tenDangNhap]) {
          const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
        }
        const role = document.createElement('td'); role.textContent = account.vaiTro; tr.appendChild(role);
        const action = document.createElement('td');
        if (['Admin', 'KhachHang'].includes(account.vaiTro) && account.maTaiKhoan !== window.currentUser.maTaiKhoan) {
          const select = document.createElement('select');
          [['Admin', 'Quản trị'], ['KhachHang', 'Khách hàng']].forEach(([value, label]) => {
            const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = account.vaiTro === value; select.appendChild(option);
          });
          select.setAttribute('aria-label', `Vai trò của ${account.tenDangNhap}`);
          select.addEventListener('change', async () => {
            select.disabled = true; message.textContent = '';
            try {
              const changed = await window.api('accounts/role.php', 'POST', { maTaiKhoan: account.maTaiKhoan, vaiTro: select.value });
              if (!changed.success) throw new Error(changed.message || 'Không cập nhật được vai trò');
              message.textContent = 'Đã cập nhật vai trò tài khoản.';
              await window.loadAccounts();
            } catch (error) { message.textContent = error.message; select.value = account.vaiTro; select.disabled = false; }
          });
          action.appendChild(select);
        } else action.textContent = account.vaiTro === 'Admin' ? 'Tài khoản của bạn' : '—';
        tr.appendChild(action); rows.appendChild(tr);
      });
    } catch (error) { rows.innerHTML = ''; message.textContent = error.message; }
  };
  window.addEventListener('auth:changed', () => { if (window.currentUser?.vaiTro === 'Admin') window.loadAccounts(); });
})();
