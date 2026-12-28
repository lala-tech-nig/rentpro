(function () {
  const { FILE_BASE } = window.RENTPRO_CONFIG;

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function logoSvg(cls = 'brand-logo-svg') {
    return `<svg class="${cls}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#F97316"/>
      <path d="M14 31.5L32 16L50 31.5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M21 29.5V46C21 47.6569 22.3431 49 24 49H40C41.6569 49 43 47.6569 43 46V29.5" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M28 49V39C28 37.3431 29.3431 36 31 36H33C34.6569 36 36 37.3431 36 39V49" fill="#FFFFFF"/>
      <circle cx="44" cy="20" r="4" fill="#FFF7ED"/>
    </svg>`;
  }

  function money(amount, currency = 'NGN') {
    const n = Number(amount || 0);
    const sym = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '₦';
    return `${sym}${n.toLocaleString('en-US')}`;
  }

  function mediaUrl(url) {
    if (!url) return 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    return `${FILE_BASE}${url}`;
  }

  function timeAgo(iso) {
    if (!iso) return '';
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  }

  function statusBadge(status) {
    const s = String(status || '').toLowerCase();
    const map = {
      live: 'badge-green',
      active: 'badge-green',
      approved: 'badge-green',
      confirmed: 'badge-green',
      completed: 'badge-green',
      fulfilled: 'badge-green',
      resolved: 'badge-green',
      sent: 'badge-green',
      pending: 'badge-yellow',
      pending_admin_review: 'badge-yellow',
      pending_agent_acceptance: 'badge-yellow',
      pending_agent: 'badge-yellow',
      pending_verification: 'badge-yellow',
      agent_assigned: 'badge-blue',
      assigned: 'badge-blue',
      verification_submitted: 'badge-blue',
      in_review: 'badge-blue',
      in_progress: 'badge-blue',
      options_shared: 'badge-blue',
      rescheduled: 'badge-blue',
      rejected: 'badge-red',
      declined: 'badge-red',
      suspended: 'badge-red',
      cancelled: 'badge-red',
      no_show: 'badge-red',
      rented_out: 'badge-slate',
      sold: 'badge-slate',
      closed: 'badge-slate',
      paused: 'badge-slate',
    };
    return `<span class="badge ${map[s] || 'badge-slate'}">${escapeHtml(s.replace(/_/g, ' '))}</span>`;
  }

  function toast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(30px)';
      el.style.transition = 'all 220ms ease';
      setTimeout(() => el.remove(), 250);
    }, 3800);
  }

  function openModal(html, { size = '' } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-dialog ${size}">
      <button class="modal-close" type="button" aria-label="Close modal" onclick="UI.closeModal()">&times;</button>
      ${html}
    </div>`;
    root.classList.remove('hidden');
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function initials(name = 'R') {
    return String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
  }

  // Global clean click ripple effect on all buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const circle = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    circle.style.width = circle.style.height = `${size}px`;
    circle.style.left = `${e.clientX - rect.left - size / 2}px`;
    circle.style.top = `${e.clientY - rect.top - size / 2}px`;
    circle.className = 'ripple';
    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
  });

  window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 10);
  });

  window.UI = {
    esc: escapeHtml,
    logoSvg,
    money,
    mediaUrl,
    timeAgo,
    statusBadge,
    toast,
    openModal,
    closeModal,
    initials,
  };
})();
