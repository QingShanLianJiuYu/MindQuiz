/**
 * 管理后台逻辑
 */
import { initAuth, getCurrentUser, getAuthRevision, login as doLogin, logout, onAuthChange } from './auth.js';
import { adminApi, createOperationKey, retryNetwork } from './api.js';

let currentTab = 'stats';

// ===== 启动 =====
(async () => {
  await initAuth();
  checkAccess();
  if (getCurrentUser()?.role === 'admin') {
    const authRevision = getAuthRevision();
    onAuthChange(() => {
      if (authRevision === getAuthRevision()) return;
      document.getElementById('admin-shell')?.remove();
      window.location.reload();
    });
  }
})();

function checkAccess() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    showLoginGate();
  } else {
    showAdminShell();
  }
}

function showLoginGate() {
  const gate = document.getElementById('login-gate');
  const shell = document.getElementById('admin-shell');
  gate.style.display = 'flex';
  shell.style.display = 'none';

  const form = document.getElementById('admin-login-form');
  const errEl = document.getElementById('login-err');
  form.focus({ preventScroll: true });
  form.onsubmit = async (e) => {
    e.preventDefault();
    errEl.style.display = 'none';
    const fd = new FormData(form);
    try {
      await doLogin({
        email: fd.get('email'),
        password: fd.get('password'),
      });
      const user = getCurrentUser();
      if (!user || user.role !== 'admin') {
        await logout();
        throw new Error('当前账号非管理员');
      }
      window.location.reload();
    } catch (err) {
      errEl.textContent = err.message || '登录失败';
      errEl.style.display = 'block';
    }
  };
}

function showAdminShell() {
  document.getElementById('login-gate').style.display = 'none';
  document.getElementById('admin-shell').style.display = 'grid';

  // 导航切换
  const tabs = document.querySelectorAll('.admin-nav-item[data-tab]');
  tabs.forEach(button => {
    button.addEventListener('click', () => {
      currentTab = button.dataset.tab;
      tabs.forEach(item => {
        const active = item === button;
        item.classList.toggle('active', active);
        if (active) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
      renderTab();
    });
  });

  // 退出
  document.getElementById('btn-logout').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await logout();
    } catch {
      button.disabled = false;
      alert('退出失败，请检查网络后重试');
      button.focus();
    }
  });

  renderTab();
}

function renderTab() {
  ['stats', 'orders', 'users', 'alerts', 'audit'].forEach((t) => {
    document.getElementById('panel-' + t).style.display = t === currentTab ? 'block' : 'none';
  });
  if (currentTab === 'stats') renderStats();
  else if (currentTab === 'orders') renderOrders();
  else if (currentTab === 'users') renderUsers();
  else if (currentTab === 'alerts') renderAlerts();
  else if (currentTab === 'audit') renderAudit();
}

// ===== 数据概览 =====
async function renderStats() {
  const panel = document.getElementById('panel-stats');
  panel.innerHTML = '<div class="admin-title">数据概览</div><div>加载中...</div>';
  try {
    const data = await adminApi.stats();
    panel.innerHTML = `
      <div class="admin-title">数据概览</div>
      <p class="stat-sub" style="margin: 0 0 1rem; color: #374151;">今日按服务器本地日期零点起算。</p>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">累计用户</div>
          <div class="stat-value">${escapeHtml(data.totalUsers)}</div>
          <div class="stat-sub">今日 +${escapeHtml(data.todayUsers)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">累计测试扣积分笔数</div>
          <div class="stat-value">${escapeHtml(data.totalTests)}</div>
          <div class="stat-sub">今日 ${escapeHtml(data.todayTests)} 笔</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">累计消耗积分</div>
          <div class="stat-value">${escapeHtml(data.totalConsumedPoints)}</div>
          <div class="stat-sub">今日 ${escapeHtml(data.todayConsumedPoints)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">累计已通过订单金额</div>
          <div class="stat-value">¥${escapeHtml(data.totalRechargedAmount / 100)}</div>
          <div class="stat-sub">今日创建且已通过 ¥${escapeHtml(data.todayRechargedAmount / 100)}</div>
        </div>
      </div>
      <a href="${escapeHtml(adminApi.exportCsvUrl())}" class="btn btn-adjust" style="display:inline-block;text-decoration:none;">
        <i class="fas fa-download"></i> 导出用户 CSV
      </a>
    `;
  } catch (e) {
    panel.innerHTML = `<div class="admin-title">数据概览</div><div style="color:#dc2626;">加载失败：${escapeHtml(e.message)}</div>`;
  }
}

// ===== 订单审核 =====
let ordersFilter = '';
async function renderOrders() {
  const panel = document.getElementById('panel-orders');
  panel.innerHTML = `
    <div class="admin-title">订单审核</div>
    <div class="filter-row">
      <span>状态：</span>
      <select id="orders-status">
        <option value="">全部</option>
        <option value="claimed">待审核</option>
        <option value="pending">未付款</option>
        <option value="approved">已通过</option>
        <option value="rejected">已拒绝</option>
        <option value="cancelled">已过期</option>
      </select>
    </div>
    <div id="orders-table">加载中...</div>
  `;
  const sel = document.getElementById('orders-status');
  sel.value = ordersFilter;
  sel.onchange = () => {
    ordersFilter = sel.value;
    loadOrders();
  };
  loadOrders();
}

async function loadOrders() {
  const tableEl = document.getElementById('orders-table');
  if (!tableEl) return;
  try {
    const data = await adminApi.orders(ordersFilter);
    if (!data.items.length) {
      tableEl.innerHTML = '<div style="padding:2rem;text-align:center;color:#9ca3af;">无订单</div>';
      return;
    }
    tableEl.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>订单号</th><th>用户</th><th>金额</th><th>积分</th><th>方式</th><th>凭证</th><th>状态</th><th>时间</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${data.items.map((o) => `
            <tr>
              <td style="font-family:monospace;font-size:0.75rem;">${escapeHtml(o.id)}</td>
              <td>${escapeHtml(o.user?.email || '-')}</td>
              <td>¥${escapeHtml(o.amount / 100)}</td>
              <td>${escapeHtml(o.points)}</td>
              <td>${renderPayTag(o.payMethod)}</td>
              <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(o.payEvidence || '')}">${escapeHtml(o.payEvidence || '-')}</td>
              <td><span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(o.status)}</span></td>
              <td style="font-size:0.75rem;">${escapeHtml(formatTime(o.createdAt))}</td>
              <td>
                ${['pending','claimed'].includes(o.status) ? `
                  <button class="btn btn-approve" data-id="${escapeHtml(o.id)}" data-act="approve">通过</button>
                  <button class="btn btn-reject" data-id="${escapeHtml(o.id)}" data-act="reject">拒绝</button>
                ` : '-'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    tableEl.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        try {
          if (act === 'approve') {
            if (!confirm(`确认通过订单 ${id}？将立即入账积分`)) return;
            await adminApi.approveOrder(id);
          } else {
            const reason = prompt('拒绝理由（可选）：') || '';
            await adminApi.rejectOrder(id, reason);
          }
          loadOrders();
        } catch (e) {
          alert('操作失败：' + e.message);
        }
      });
    });
  } catch (e) {
    tableEl.innerHTML = `<div style="color:#dc2626;">加载失败：${escapeHtml(e.message)}</div>`;
  }
}

// ===== 用户管理 =====
let userKeyword = '';
async function renderUsers() {
  const panel = document.getElementById('panel-users');
  panel.innerHTML = `
    <div class="admin-title">用户管理</div>
    <div class="filter-row">
      <input type="text" id="users-keyword" placeholder="搜索邮箱..." />
      <button class="btn btn-adjust" id="users-search">搜索</button>
    </div>
    <div id="users-table">加载中...</div>
  `;
  document.getElementById('users-keyword').value = userKeyword;
  document.getElementById('users-search').onclick = () => {
    userKeyword = document.getElementById('users-keyword').value.trim();
    loadUsers();
  };
  loadUsers();
}

async function loadUsers() {
  const tableEl = document.getElementById('users-table');
  try {
    const data = await adminApi.users(userKeyword);
    tableEl.innerHTML = `
      <table>
        <thead>
          <tr><th>ID</th><th>邮箱</th><th>积分</th><th>角色</th><th>邀请人</th><th>注册时间</th><th>操作</th></tr>
        </thead>
        <tbody>
          ${data.items.map((u) => `
            <tr>
              <td>${escapeHtml(u.id)}</td>
              <td>${escapeHtml(u.email)}</td>
              <td style="font-weight:700;color:#7c3aed;">${escapeHtml(u.points)}</td>
              <td>${escapeHtml(u.role)}</td>
              <td>${escapeHtml(u.invitedById || '-')}</td>
              <td style="font-size:0.75rem;">${escapeHtml(formatTime(u.createdAt))}</td>
              <td>
                <button class="btn btn-adjust" data-id="${escapeHtml(u.id)}" data-act="adjust">±积分</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    tableEl.querySelectorAll('button[data-act="adjust"]').forEach((btn) => {
      let pendingAdjustment;
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.id);
        const deltaStr = prompt('积分变动（正数为加，负数为扣）：');
        if (!deltaStr) return;
        const delta = parseInt(deltaStr, 10);
        if (!Number.isInteger(delta) || delta === 0) {
          alert('请输入非零整数');
          return;
        }
        const reason = prompt('备注理由：') || '';
        const revision = getAuthRevision();
        const stillCurrent = () => getAuthRevision() === revision;
        if (pendingAdjustment?.delta !== delta || pendingAdjustment.reason !== reason || pendingAdjustment.revision !== revision) {
          pendingAdjustment = { delta, reason, revision, key: createOperationKey() };
        }
        const { key } = pendingAdjustment;
        btn.disabled = true;
        try {
          await retryNetwork(() => adminApi.adjustPoints(id, delta, reason, key), stillCurrent);
          if (!stillCurrent()) return;
          pendingAdjustment = null;
          await loadUsers();
        } catch (e) {
          if (stillCurrent()) alert('操作失败：' + e.message);
        } finally {
          btn.disabled = false;
        }
      });
    });
  } catch (e) {
    tableEl.innerHTML = `<div style="color:#dc2626;">加载失败：${escapeHtml(e.message)}</div>`;
  }
}

// ===== 告警 =====
async function renderAlerts() {
  const panel = document.getElementById('panel-alerts');
  panel.innerHTML = '<div class="admin-title">风控告警</div><div>加载中...</div>';
  try {
    const data = await adminApi.alerts();
    if (!data.items.length) {
      panel.innerHTML = '<div class="admin-title">风控告警</div><div style="color:#10b981;"><i class="fas fa-check-circle"></i> 目前无任何告警</div>';
      return;
    }
    panel.innerHTML = `
      <div class="admin-title">风控告警</div>
      <table>
        <thead><tr><th>类型</th><th>关联</th><th>详情</th><th>严重级</th><th>时间</th></tr></thead>
        <tbody>
          ${data.items.map((a) => `
            <tr>
              <td>${escapeHtml(a.type)}</td>
              <td>${escapeHtml(a.relatedId || '-')}</td>
              <td style="max-width:260px;word-break:break-all;">${escapeHtml(a.detail || '-')}</td>
              <td><span class="status-badge status-${a.severity === 'high' ? 'rejected' : 'pending'}">${escapeHtml(a.severity)}</span></td>
              <td style="font-size:0.75rem;">${escapeHtml(formatTime(a.createdAt))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    panel.innerHTML = `<div class="admin-title">风控告警</div><div style="color:#dc2626;">加载失败：${escapeHtml(e.message)}</div>`;
  }
}

// ===== 审计日志 =====
async function renderAudit() {
  const panel = document.getElementById('panel-audit');
  panel.innerHTML = '<div class="admin-title">审计日志</div><div>加载中...</div>';
  try {
    const data = await adminApi.audit();
    if (!data.items.length) {
      panel.innerHTML = '<div class="admin-title">审计日志</div><div style="color:#6b7280;">暂无日志</div>';
      return;
    }
    panel.innerHTML = `
      <div class="admin-title">审计日志</div>
      <table>
        <thead><tr><th>操作人</th><th>动作</th><th>目标</th><th>详情</th><th>时间</th></tr></thead>
        <tbody>
          ${data.items.map((l) => `
            <tr>
              <td>${escapeHtml(l.actorId || '-')}</td>
              <td>${escapeHtml(l.action)}</td>
              <td>${escapeHtml(l.target || '-')}</td>
              <td style="max-width:300px;word-break:break-all;font-family:monospace;font-size:0.72rem;">${escapeHtml(l.detail || '-')}</td>
              <td style="font-size:0.75rem;">${escapeHtml(formatTime(l.createdAt))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    panel.innerHTML = `<div class="admin-title">审计日志</div><div style="color:#dc2626;">加载失败：${escapeHtml(e.message)}</div>`;
  }
}

// ===== 工具 =====
function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderPayTag(ch) {
  if (ch === 'wechat') {
    return '<span class="pay-tag pay-tag-wechat"><i class="fab fa-weixin"></i>微信</span>';
  }
  if (ch === 'alipay') {
    return '<span class="pay-tag pay-tag-alipay"><i class="fab fa-alipay"></i>支付宝</span>';
  }
  return '<span class="pay-tag pay-tag-unknown"><i class="fas fa-question"></i>未知</span>';
}

function formatTime(s) {
  try {
    const d = new Date(s);
    const m = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${m(d.getMonth() + 1)}-${m(d.getDate())} ${m(d.getHours())}:${m(d.getMinutes())}`;
  } catch {
    return s;
  }
}
