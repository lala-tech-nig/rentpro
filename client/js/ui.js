(function () {
  const { FILE_BASE } = window.RENTPRO_CONFIG;

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    spark: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    bed: '<path d="M2 18v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M2 14h20M6 10V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>',
    bath: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/>',
    area: '<path d="M3 7V3h4M21 7V3h-4M3 17v4h4M21 17v4h-4"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
    heart: '<path d="M12 20.5s-7.5-4.7-9.5-9.2C1 7.6 3.5 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.7 0 6.2 3.6 4.7 7.3-2 4.5-9.5 9.2-9.5 9.2z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    checkShield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 14h2"/>',
    megaphone: '<path d="M3 11l18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    scale: '<path d="M12 3v18M3 7h18M6 7l-3 7a3 3 0 0 0 6 0L6 7zM18 7l-3 7a3 3 0 0 0 6 0l-3-7zM8 21h8"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.9 17.9A10 10 0 0 1 12 19c-7 0-10-7-10-7a18 18 0 0 1 5.1-5.9M9.9 4.2A10 10 0 0 1 12 4c7 0 10 7 10 7a18 18 0 0 1-2.1 3.2M1 1l22 22"/>',
    arrowRight: '<path d="M5 12h14M13 5l7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5M11 19l-7-7 7-7"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    store: '<path d="M3 9l2-5h14l2 5M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
    land: '<path d="M2 18l6-6 4 4 5-7 5 9H2z"/>',
    hammer: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    warehouse: '<path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35z"/><path d="M6 18h12M6 14h12"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    switch: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  };

  function icon(name, cls = '') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.home}</svg>`;
  }

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function logoSvg(cls = 'brand-mark', accent = '#F97316') {
    return `<svg class="${cls}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="${accent}"/>
      <path d="M14 31.5L32 16L50 31.5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M21 29.5V46C21 47.6569 22.3431 49 24 49H40C41.6569 49 43 47.6569 43 46V29.5" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M28 49V39C28 37.3431 29.3431 36 31 36H33C34.6569 36 36 37.3431 36 39V49" fill="#FFFFFF"/>
      <circle cx="44" cy="20" r="4" fill="#FFF7ED"/>
    </svg>`;
  }

  // Honest neutral SVG placeholder — zero fake stock property photography!
  const NO_IMAGE_SVG =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" fill="none">
        <rect width="640" height="480" fill="#F1F5F9"/>
        <path d="M240 270L320 205L400 270V340H240V270Z" stroke="#CBD5E1" stroke-width="10" stroke-linejoin="round"/>
        <rect x="298" y="295" width="44" height="45" fill="#CBD5E1" rx="4"/>
        <text x="320" y="388" text-anchor="middle" fill="#94A3B8" font-family="Arial,sans-serif" font-size="22" font-weight="600">No Photo Uploaded</text>
      </svg>`
    );

  function mediaUrl(url) {
    if (!url) return NO_IMAGE_SVG;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    return `${FILE_BASE}${url}`;
  }

  function money(amount, currency = 'NGN') {
    const n = Number(amount || 0);
    const sym = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '₦';
    return `${sym}${n.toLocaleString('en-US')}`;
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
      under_review: 'badge-blue',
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

  function initials(name = 'R') {
    return String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
  }

  function applyDeptTheme(deptKey) {
    const meta = window.PORTAL_REGISTRY[deptKey] || window.PORTAL_REGISTRY.executive;
    const root = document.documentElement;
    root.style.setProperty('--dept', meta.accent);
    root.style.setProperty('--dept-hover', meta.hover);
    root.style.setProperty('--dept-deep', meta.deep);
    root.style.setProperty('--dept-soft', meta.soft);
    root.style.setProperty('--dept-border', meta.border);
    root.style.setProperty('--dept-ring', meta.ring);
  }

  function toast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(28px)';
      el.style.transition = 'all 220ms ease';
      setTimeout(() => el.remove(), 250);
    }, 4000);
  }

  function openModal(html, { size = '' } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-dialog ${size}">
      <button class="modal-close" type="button" aria-label="Close dialog" onclick="UI.closeModal()">${icon('x')}</button>
      ${html}
    </div>`;
    root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
    document.body.style.overflow = '';
  }

  function emptyState({ iconName = 'search', title, message, ctaHtml = '' }) {
    return `<div class="empty-state">
      <div class="empty-icon">${icon(iconName)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
      ${ctaHtml ? `<div class="mt-3">${ctaHtml}</div>` : ''}
    </div>`;
  }

  // Segmented 6-box OTP markup + keyboard/paste wiring
  function renderOtpBoxes() {
    return `<div class="otp-grid" id="otp-boxes">
      ${[0, 1, 2, 3, 4, 5]
        .map(
          (i) =>
            `<input type="text" inputmode="numeric" maxlength="1" class="otp-digit" data-idx="${i}" aria-label="Digit ${i + 1}" autocomplete="one-time-code" />`
        )
        .join('')}
    </div>`;
  }

  function wireOtpBoxes() {
    const wrap = document.getElementById('otp-boxes');
    if (!wrap) return;
    const inputs = Array.from(wrap.querySelectorAll('.otp-digit'));
    inputs[0]?.focus();
    inputs.forEach((inp, idx) => {
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
        if (inp.value && idx < inputs.length - 1) inputs[idx + 1].focus();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !inp.value && idx > 0) inputs[idx - 1].focus();
      });
      inp.addEventListener('paste', (e) => {
        e.preventDefault();
        const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        paste.split('').forEach((ch, i) => {
          if (inputs[i]) inputs[i].value = ch;
        });
        inputs[Math.min(paste.length, 5)]?.focus();
      });
    });
  }

  function readOtpValue() {
    return Array.from(document.querySelectorAll('#otp-boxes .otp-digit'))
      .map((i) => i.value)
      .join('');
  }

  function togglePw(btn) {
    const input = btn.parentElement.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.innerHTML = icon(show ? 'eyeOff' : 'eye');
  }

  // Global clean click ripple effect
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
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  });

  window.UI = {
    esc: escapeHtml,
    icon,
    logoSvg,
    mediaUrl,
    money,
    timeAgo,
    statusBadge,
    initials,
    applyDeptTheme,
    toast,
    openModal,
    closeModal,
    emptyState,
    renderOtpBoxes,
    wireOtpBoxes,
    readOtpValue,
    togglePw,
  };
})();
