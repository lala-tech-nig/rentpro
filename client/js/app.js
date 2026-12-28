(function () {
  const { esc, icon, logoSvg, money, mediaUrl, timeAgo, statusBadge, initials, applyDeptTheme, toast, openModal, closeModal, emptyState } = window.UI;

  const CATEGORIES = [
    { key: '', label: 'All Homes', icon: 'home' },
    { key: 'apartment', label: 'Apartments', icon: 'building' },
    { key: 'house', label: 'Houses', icon: 'home' },
    { key: 'duplex', label: 'Duplexes', icon: 'layers' },
    { key: 'penthouse', label: 'Penthouse', icon: 'spark' },
    { key: 'shop', label: 'Shops', icon: 'store' },
    { key: 'office', label: 'Offices', icon: 'briefcase' },
    { key: 'warehouse', label: 'Warehouses', icon: 'warehouse' },
    { key: 'land', label: 'Land', icon: 'land' },
    { key: 'uncompleted_house', label: 'Uncompleted', icon: 'hammer' },
  ];

  const state = {
    path: window.location.pathname || '/',
    user: window.API.storage.getUser(),
    searchMode: 'classic', // 'classic' | 'smart'
    filters: {
      location: '',
      intent: '',
      propertyType: '',
      style: '',
      bedrooms: '',
      maxPrice: '',
      verifiedOnly: false,
      sort: 'newest',
    },
    properties: [],
    smartResult: null,
    unreadNotifs: 0,
    activeConversationId: null,
    uploadedListingImages: [],
    listingMode: null,
  };

  function go(path, replace = false) {
    if (replace) window.history.replaceState({}, '', path);
    else if (window.location.pathname !== path) window.history.pushState({}, '', path);
    state.path = path;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    route(path);
  }

  function showConsumerChrome() {
    document.body.classList.remove('mode-workspace');
    applyDeptTheme('executive');
    const nav = document.getElementById('navbar');
    const foot = document.getElementById('footer');
    nav.classList.remove('hidden');
    foot.classList.remove('hidden');
    renderNavbar();
    renderFooter();
  }

  function renderNavbar() {
    const u = state.user;
    const isStaff = u && ['admin', 'staff'].includes(u.role);
    const isAgent = u && u.role === 'agent';
    const p = state.path;

    document.getElementById('navbar').innerHTML = `<div class="container nav-inner">
      <button class="brand" onclick="APP.go('/')">
        ${logoSvg()}
        <span class="wordmark">RENT<span>PRO</span></span>
      </button>

      <nav class="nav-center" aria-label="Main navigation">
        <button class="nav-link ${p === '/' ? 'active' : ''}" onclick="APP.go('/')">${icon('search')} Explore</button>
        <button class="nav-link ${p === '/list' ? 'active' : ''}" onclick="APP.go('/list')">${icon('plus')} List Property</button>
        <button class="nav-link ${p === '/management' ? 'active' : ''}" onclick="APP.go('/management')">${icon('building')} Management</button>
        ${u ? `<button class="nav-link ${p === '/bookings' ? 'active' : ''}" onclick="APP.go('/bookings')">${icon('calendar')} Bookings</button>` : ''}
        ${u ? `<button class="nav-link ${p === '/requests' ? 'active' : ''}" onclick="APP.go('/requests')">${icon('spark')} Requests</button>` : ''}
        ${u ? `<button class="nav-link ${p === '/messages' ? 'active' : ''}" onclick="APP.go('/messages')">${icon('message')} Messages</button>` : ''}
      </nav>

      <div class="nav-right">
        ${
          u
            ? `${isAgent ? `<button class="btn btn-soft btn-pill btn-sm" onclick="APP.go('/agent')">Agent Hub</button>` : ''}
               ${isStaff ? `<button class="btn btn-dark btn-pill btn-sm" onclick="APP.go('/workspace/${u.role === 'admin' ? 'executive' : u.department || 'executive'}')">Console</button>` : ''}
               <button class="icon-btn" title="Notifications" onclick="APP.openNotifications()">${icon('bell')}${state.unreadNotifs ? `<span class="notif-dot">${state.unreadNotifs}</span>` : ''}</button>
               <button class="user-menu-btn" onclick="APP.go('/profile')">
                 <span class="avatar">${esc(initials(u.fullName))}</span>
                 <span class="user-menu-name truncate">${esc(u.fullName.split(' ')[0])}</span>
               </button>`
            : `<button class="btn btn-ghost btn-sm" onclick="APP.go('/login')">Sign in</button>
               <button class="btn btn-primary btn-pill btn-sm" onclick="APP.go('/register')">Get started</button>`
        }
        <button class="icon-btn hamburger" aria-label="Menu" onclick="APP.openMobileMenu()">${icon('menu')}</button>
      </div>
    </div>`;
  }

  function openMobileMenu() {
    const u = state.user;
    openModal(`
      <div class="stack">
        <div class="row mb-2">${logoSvg()}<span class="wordmark">RENT<span>PRO</span></span></div>
        <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/')">${icon('search')} Explore Properties</button>
        <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/list')">${icon('plus')} List a Property</button>
        <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/management')">${icon('building')} Property Management</button>
        ${u ? `<button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/bookings')">${icon('calendar')} Bookings</button>
               <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/requests')">${icon('spark')} My Requests</button>
               <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/messages')">${icon('message')} Messages</button>
               <button class="btn btn-ghost btn-block" style="justify-content:flex-start" onclick="UI.closeModal();APP.go('/profile')">${icon('users')} Account</button>`
             : `<button class="btn btn-primary btn-block" onclick="UI.closeModal();APP.go('/login')">Sign In</button>`}
      </div>
    `, { size: 'narrow' });
  }

  function renderFooter() {
    const p = state.path;
    const u = state.user;
    document.getElementById('footer').innerHTML = `<div class="container">
      <div class="footer-grid">
        <div>
          <button class="brand" onclick="APP.go('/')">${logoSvg()}<span class="wordmark">RENT<span>PRO</span></span></button>
          <p class="muted mt-2" style="max-width:300px;line-height:1.6">Verified property discovery, field-agent inspection workflows, protected messaging, and full landlord–renter management built for scale.</p>
        </div>
        <div>
          <h4>Marketplace</h4>
          <ul>
            <li><a href="javascript:void(0)" onclick="APP.go('/')">Browse Properties</a></li>
            <li><a href="javascript:void(0)" onclick="APP.go('/list')">List a Property</a></li>
            <li><a href="javascript:void(0)" onclick="APP.go('/management')">Management Concierge</a></li>
          </ul>
        </div>
        <div>
          <h4>Trust & Safety</h4>
          <ul>
            <li>Protected Seller Privacy</li>
            <li>Hidden Exact Locations</li>
            <li>Mandatory Email OTP Sign-In</li>
          </ul>
        </div>
        <div>
          <h4>Partners & Operations</h4>
          <ul>
            <li><a href="javascript:void(0)" onclick="APP.go('/agent/login')">Field Agent Portal</a></li>
            <li><a href="javascript:void(0)" onclick="APP.go('/staff/login')">Staff & Department Portals</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} RENTPRO. All rights reserved.</span>
        <span>Verified Real Estate Platform</span>
      </div>
    </div>
    <nav class="mobile-bottom-nav" aria-label="Mobile quick navigation">
      <button class="mobile-bottom-btn ${p === '/' ? 'active' : ''}" onclick="APP.go('/')">${icon('search')}<span>Explore</span></button>
      <button class="mobile-bottom-btn ${p === '/list' ? 'active' : ''}" onclick="APP.go('/list')">${icon('plus')}<span>List</span></button>
      <button class="mobile-bottom-btn ${p === '/bookings' ? 'active' : ''}" onclick="APP.go('/bookings')">${icon('calendar')}<span>Bookings</span></button>
      <button class="mobile-bottom-btn ${p === '/messages' ? 'active' : ''}" onclick="APP.go('/messages')">${icon('message')}<span>Messages</span></button>
      <button class="mobile-bottom-btn ${p === '/profile' || p === '/login' ? 'active' : ''}" onclick="APP.go('${u ? '/profile' : '/login'}')">${icon('users')}<span>${u ? 'Account' : 'Sign In'}</span></button>
    </nav>`;
  }

  /* ==================== ROUTER ==================== */
  async function route(rawPath) {
    const path = (rawPath || '/').replace(/\/+$/, '') || '/';

    // Dedicated authentication portals (completely separate from consumer marketplace)
    if (path === '/login') return window.AuthPortals.renderConsumerAuth('login');
    if (path === '/register') return window.AuthPortals.renderConsumerAuth('register');
    if (path === '/agent/login') return window.AuthPortals.renderAgentAuth('login');
    if (path === '/agent/register') return window.AuthPortals.renderAgentAuth('register');
    if (path === '/admin/login') return window.AuthPortals.renderDeptAuth('executive');
    if (path === '/staff/login') return window.AuthPortals.renderStaffGateway();

    const deptLoginMatch = path.match(/^\/dept\/([a-z_]+)\/login$/);
    if (deptLoginMatch) return window.AuthPortals.renderDeptAuth(deptLoginMatch[1]);

    // Dedicated department workspaces (each department has its own UI & color theme)
    const wsMatch = path.match(/^\/workspace\/([a-z_]+)(?:\/([a-z_]+))?$/);
    if (wsMatch) return window.Workspaces.render(wsMatch[1], wsMatch[2]);

    // Legacy /admin shortcut routes cleanly
    if (path === '/admin') {
      if (state.user && ['admin', 'staff'].includes(state.user.role)) {
        return go(`/workspace/${state.user.role === 'admin' ? 'executive' : state.user.department || 'executive'}`, true);
      }
      return go('/admin/login', true);
    }

    // Consumer & Agent views
    showConsumerChrome();
    if (path === '/') return renderDiscover();
    if (path === '/management') return renderManagement();
    if (!requireConsumerAuth(path)) return;
    if (path === '/list') return renderListProperty();
    if (path === '/bookings') return renderBookings();
    if (path === '/requests') return renderRequests();
    if (path === '/messages') return renderMessages();
    if (path === '/agent') return renderAgentHub();
    if (path === '/profile') return renderProfile();
    return renderDiscover();
  }

  function requireConsumerAuth(path) {
    if (state.user) return true;
    toast('Sign in to continue.', 'info');
    if (path === '/agent') go('/agent/login', true);
    else go('/login', true);
    return false;
  }

  /* ==================== 1. DISCOVER (AIRBNB / ZILLOW INSPIRED) ==================== */
  async function renderDiscover() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
      <section class="hero view-enter">
        <div class="container">
          <div class="hero-grid">
            <div>
              <div class="hero-eyebrow"><span class="pulse-dot"></span> Field-Verified Real Estate Platform</div>
              <h1 class="hero-title">Discover <span class="accent">verified spaces</span> designed for how you live.</h1>
              <p class="hero-subtitle">Rent, buy, or list apartments, duplexes, shops, offices, land, and uncompleted properties — backed by on-site verification and complete seller privacy.</p>

              <div class="search-console">
                <div class="search-mode-tabs">
                  <button class="search-mode-btn ${state.searchMode === 'classic' ? 'active' : ''}" onclick="APP.setSearchMode('classic')">${icon('sliders')} Filter Search</button>
                  <button class="search-mode-btn smart ${state.searchMode === 'smart' ? 'active' : ''}" onclick="APP.setSearchMode('smart')">${icon('spark')} Smart Describe</button>
                </div>

                ${
                  state.searchMode === 'classic'
                    ? `<div class="classic-search-bar">
                        <div class="search-segment"><label>Location</label><input id="f-location" placeholder="City, area or landmark" value="${esc(state.filters.location)}" /></div>
                        <div class="search-segment"><label>Intent</label><select id="f-intent"><option value="">Any</option><option value="rent">For Rent</option><option value="sale">For Sale</option><option value="shortlet">Shortlet</option><option value="lease">Lease</option></select></div>
                        <div class="search-segment"><label>Style</label><select id="f-style"><option value="">Any style</option><option value="modern">Modern</option><option value="luxury">Luxury</option><option value="waterfront">Waterfront</option><option value="minimalist">Minimalist</option><option value="smart_home">Smart Home</option></select></div>
                        <div class="search-segment"><label>Beds</label><select id="f-beds"><option value="">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option><option value="5">5+</option></select></div>
                        <div class="search-segment"><label>Max Price</label><input id="f-max" type="number" placeholder="No limit" value="${esc(state.filters.maxPrice)}" /></div>
                        <button class="btn btn-primary btn-lg" onclick="APP.applyFilters()">${icon('search')} Search</button>
                      </div>`
                    : `<div class="smart-search-bar">
                        <textarea id="smart-query-input" placeholder="Describe the property you want in plain English — location, bedrooms, view, amenities, and budget...">${esc(state.smartResult?.queryText || '')}</textarea>
                        <button class="btn btn-primary btn-lg" onclick="APP.runSmartMatch()">${icon('spark')} Match & Request</button>
                      </div>`
                }
              </div>
            </div>

            <div class="hero-trust-card">
              <div class="badge badge-brand-soft mb-2">${icon('shield')} Built-in Buyer & Renter Protection</div>
              <div class="trust-step">
                <div class="trust-step-icon">${icon('checkShield')}</div>
                <div><h4>Physical Field Verification</h4><p>Unverified listings are inspected in person by location-matched agents with photographic evidence before going live.</p></div>
              </div>
              <div class="trust-step">
                <div class="trust-step-icon">${icon('lock')}</div>
                <div><h4>Hidden Seller & Exact Location</h4><p>Personal phone numbers, emails, and exact street addresses remain strictly private until inspection confirmation.</p></div>
              </div>
              <div class="trust-step">
                <div class="trust-step-icon">${icon('building')}</div>
                <div><h4>Full Relationship Management</h4><p>Landlords and renters can assign RENTPRO to manage properties, rent reminders, and landlord communications.</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="category-strip-wrap">
        <div class="container">
          <div class="between" style="flex-wrap:nowrap;gap:12px">
            <div class="category-strip" style="flex:1">
              ${CATEGORIES.map(
                (c) => `<button class="cat-btn ${state.filters.propertyType === c.key ? 'active' : ''}" onclick="APP.pickCategory('${c.key}')">
                  ${icon(c.icon)}<span>${c.label}</span>
                </button>`
              ).join('')}
            </div>
            <button class="btn btn-sm ${state.filters.verifiedOnly ? 'btn-primary' : 'btn-outline'} btn-pill" onclick="APP.toggleVerified()">${icon('checkShield')} Verified</button>
          </div>
        </div>
      </div>

      <section class="container" style="padding:26px 24px 72px">
        <div id="ads-strip"></div>

        ${
          state.smartResult
            ? `<div class="card mb-3" style="border-color:var(--brand);background:var(--brand-soft)">
                <div class="between">
                  <div>
                    <span class="badge badge-brand">${icon('spark')} Smart Match Active</span>
                    <h3 class="mt-1">"${esc(state.smartResult.queryText)}"</h3>
                    <div class="row mt-1">
                      ${(state.smartResult.parsedCriteria.locations || []).map((l) => `<span class="badge badge-glass">${icon('pin')} ${esc(l)}</span>`).join('')}
                      ${state.smartResult.parsedCriteria.bedrooms ? `<span class="badge badge-glass">${state.smartResult.parsedCriteria.bedrooms} beds</span>` : ''}
                      ${(state.smartResult.parsedCriteria.amenities || []).map((a) => `<span class="badge badge-blue">${esc(a)}</span>`).join('')}
                    </div>
                  </div>
                  <div class="row">
                    ${state.user ? `<button class="btn btn-soft btn-sm" onclick="APP.go('/requests')">Track Follow-up</button>` : ''}
                    <button class="btn btn-outline btn-sm" onclick="APP.clearSmart()">Clear</button>
                  </div>
                </div>
              </div>`
            : ''
        }

        <div class="between mb-3">
          <div>
            <h2 id="results-heading" style="font-size:1.5rem">Explore listings</h2>
            <p class="muted">Click any property card to view full details, book an inspection, or chat securely.</p>
          </div>
          <select class="select" style="width:190px" onchange="APP.setSort(this.value)">
            <option value="newest" ${state.filters.sort === 'newest' ? 'selected' : ''}>Newest first</option>
            <option value="price_asc" ${state.filters.sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price_desc" ${state.filters.sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
            <option value="popular" ${state.filters.sort === 'popular' ? 'selected' : ''}>Most viewed</option>
          </select>
        </div>

        <div id="property-grid" class="property-grid">
          ${[1, 2, 3, 4].map(() => `<div class="skeleton" style="height:340px"></div>`).join('')}
        </div>
      </section>
    `;

    ['f-intent', 'f-style', 'f-beds'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = state.filters[{ 'f-intent': 'intent', 'f-style': 'style', 'f-beds': 'bedrooms' }[id]] || '';
    });

    loadActiveAd();
    if (state.smartResult) renderPropertyCards(state.smartResult.matches);
    else await fetchListings();
  }

  function setSearchMode(mode) {
    state.searchMode = mode;
    renderDiscover();
  }
  function pickCategory(type) {
    state.smartResult = null;
    state.filters.propertyType = type;
    renderDiscover();
  }
  function toggleVerified() {
    state.smartResult = null;
    state.filters.verifiedOnly = !state.filters.verifiedOnly;
    renderDiscover();
  }
  function setSort(sort) {
    state.filters.sort = sort;
    fetchListings();
  }
  function clearSmart() {
    state.smartResult = null;
    renderDiscover();
  }

  function applyFilters() {
    state.smartResult = null;
    state.filters.location = document.getElementById('f-location')?.value.trim() || '';
    state.filters.intent = document.getElementById('f-intent')?.value || '';
    state.filters.style = document.getElementById('f-style')?.value || '';
    state.filters.bedrooms = document.getElementById('f-beds')?.value || '';
    state.filters.maxPrice = document.getElementById('f-max')?.value || '';
    fetchListings();
  }

  async function runSmartMatch() {
    const queryText = document.getElementById('smart-query-input')?.value.trim();
    if (!queryText || queryText.length < 4) return toast('Describe the property you are looking for.', 'error');
    try {
      const res = state.user
        ? await window.API.post('/requests', { queryText })
        : await window.API.post('/properties/smart-search', { queryText });
      state.smartResult = { queryText, parsedCriteria: res.parsedCriteria, matches: res.matches || [] };
      toast(res.message || `Found ${(res.matches || []).length} matching property option(s).`, 'success');
      renderDiscover();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadActiveAd() {
    try {
      const { ads } = await window.API.get('/marketing/ads/active');
      const wrap = document.getElementById('ads-strip');
      if (!wrap || !ads?.length) return;
      const ad = ads[0];
      wrap.innerHTML = `<div class="ad-strip">
        <div>
          <span class="badge badge-brand-soft mb-1">Sponsored · ${esc(ad.title)}</span>
          <h3>${esc(ad.headline)}</h3>
          <p class="muted mt-1">${esc(ad.bodyText)}</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="APP.clickAd('${ad._id}','${esc(ad.ctaUrl || '/')}')">${esc(ad.ctaLabel || 'Learn more')}</button>
      </div>`;
    } catch {
      // silent
    }
  }

  function clickAd(id, url) {
    window.API.post(`/marketing/ads/${id}/click`).catch(() => {});
    if (url.includes('management')) go('/management');
    else if (url.includes('agent')) go('/agent/login');
    else go('/');
  }

  async function fetchListings() {
    const params = new URLSearchParams();
    Object.entries(state.filters).forEach(([k, v]) => {
      if (v !== '' && v !== false && v !== null) params.set(k, v);
    });
    try {
      const { properties, pagination } = await window.API.get(`/properties?${params.toString()}`);
      state.properties = properties || [];
      const h = document.getElementById('results-heading');
      if (h) h.textContent = `${pagination.total} ${pagination.total === 1 ? 'Property' : 'Properties'} Available`;
      renderPropertyCards(state.properties);
    } catch (err) {
      const grid = document.getElementById('property-grid');
      if (grid) grid.innerHTML = `<div style="grid-column:1/-1">${emptyState({ iconName: 'shield', title: 'Could not reach server', message: err.message })}</div>`;
    }
  }

  function renderPropertyCards(list) {
    const grid = document.getElementById('property-grid');
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1">${emptyState({
        iconName: 'search',
        title: 'No properties match right now',
        message: 'Try adjusting your filters, or switch to Smart Describe to send a special request directly to our team.',
        ctaHtml: `<button class="btn btn-primary btn-sm" onclick="APP.setSearchMode('smart')">${icon('spark')} Try Smart Describe</button>`,
      })}</div>`;
      return;
    }

    grid.innerHTML = list
      .map((p) => {
        const period = p.pricePeriod === 'one_time' ? '' : `/ ${p.pricePeriod.replace('ly', '')}`;
        return `<article class="prop-card" onclick="APP.openDetail('${p.id}')">
          <div class="prop-media">
            <img src="${mediaUrl(p.images?.[0]?.url)}" alt="${esc(p.title)}" loading="lazy" />
            <div class="prop-media-overlay"></div>
            <div class="prop-badges-top">
              <span class="badge badge-brand">${esc(p.intent)}</span>
              <span class="badge badge-glass">${esc(p.propertyType.replace(/_/g, ' '))}</span>
              ${p.isVerified ? `<span class="badge badge-green">${icon('check')} Verified</span>` : ''}
            </div>
            <button class="prop-save-btn ${p.isSaved ? 'saved' : ''}" aria-label="Save property" onclick="event.stopPropagation();APP.toggleSave('${p.id}',this)">${icon('heart')}</button>
            ${typeof p.matchScore === 'number' ? `<span class="prop-match-pill">Match <b>${p.matchScore}%</b></span>` : ''}
          </div>
          <div class="prop-body">
            <div class="prop-price">${money(p.price, p.currency)} <small>${esc(period)}</small></div>
            <h3 class="prop-title">${esc(p.title)}</h3>
            <div class="prop-loc">${icon('pin')} <span class="truncate">${esc(p.location?.area || '')}, ${esc(p.location?.city || '')}, ${esc(p.location?.state || '')}</span></div>
            <div class="prop-meta">
              ${p.specs?.bedrooms ? `<span>${icon('bed')} ${p.specs.bedrooms} bed</span>` : ''}
              ${p.specs?.bathrooms ? `<span>${icon('bath')} ${p.specs.bathrooms} bath</span>` : ''}
              ${p.specs?.areaSqm ? `<span>${icon('area')} ${p.specs.areaSqm} sqm</span>` : ''}
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  async function toggleSave(id, btn) {
    if (!state.user) return toast('Sign in to save properties.', 'info');
    try {
      const res = await window.API.post(`/properties/${id}/save`);
      btn.classList.toggle('saved', res.saved);
      toast(res.saved ? 'Saved to favorites.' : 'Removed from favorites.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function openDetail(id) {
    try {
      const { property: p } = await window.API.get(`/properties/${id}`);
      const imgs = p.images?.length ? p.images : [{ url: '' }];
      const period = p.pricePeriod === 'one_time' ? 'One-time purchase' : `per ${p.pricePeriod.replace('ly', '')}`;

      openModal(
        `<div class="detail-layout">
          <div>
            <img id="dt-main" class="detail-gallery-main" src="${mediaUrl(imgs[0].url)}" alt="${esc(p.title)}" />
            ${
              imgs.length > 1
                ? `<div class="detail-thumbs">${imgs.map((img, i) => `<img class="detail-thumb ${i === 0 ? 'active' : ''}" src="${mediaUrl(img.url)}" onclick="document.getElementById('dt-main').src=this.src;this.parentElement.querySelectorAll('.detail-thumb').forEach(t=>t.classList.remove('active'));this.classList.add('active')" />`).join('')}</div>`
                : ''
            }
            <div class="row mt-3">
              <span class="badge badge-brand">${esc(p.intent)}</span>
              <span class="badge badge-slate">${esc(p.propertyType.replace(/_/g, ' '))}</span>
              <span class="badge badge-slate">${esc(p.style)}</span>
              ${p.isVerified ? `<span class="badge badge-green">${icon('checkShield')} Verified</span>` : ''}
            </div>
            <h2 class="mt-2" style="font-size:1.55rem">${esc(p.title)}</h2>
            <p class="prop-loc mt-1" style="font-size:0.9rem">${icon('pin')} ${esc(p.location?.area)}, ${esc(p.location?.city)}, ${esc(p.location?.state)} ${p.location?.landmark ? `· ${esc(p.location.landmark)}` : ''}</p>
            <p class="muted mt-3" style="font-size:0.94rem;line-height:1.7;color:var(--ink-secondary)">${esc(p.description)}</p>

            <div class="grid-3 mt-3" style="background:var(--bg-subtle);padding:16px;border-radius:14px;gap:12px">
              <div><div class="faint">Bedrooms</div><strong>${p.specs?.bedrooms || 0}</strong></div>
              <div><div class="faint">Bathrooms</div><strong>${p.specs?.bathrooms || 0}</strong></div>
              <div><div class="faint">Parking</div><strong>${p.specs?.parkingSpaces || 0}</strong></div>
              <div><div class="faint">Floor Area</div><strong>${p.specs?.areaSqm || 0} sqm</strong></div>
              <div><div class="faint">Furnishing</div><strong>${esc((p.specs?.furnishing || 'N/A').replace(/_/g, ' '))}</strong></div>
              <div><div class="faint">Posted by</div><strong>${esc(p.posterDisplayName)}</strong></div>
            </div>

            ${p.amenities?.length ? `<div class="mt-3"><strong style="font-size:0.84rem">Amenities</strong><div class="row mt-1">${p.amenities.map((a) => `<span class="badge badge-blue">${esc(a)}</span>`).join('')}</div></div>` : ''}

            <div class="privacy-banner mt-3">
              ${icon('shield')}
              <div><strong>Seller Identity & Exact Address Protected</strong><br>Direct contact info and exact street coordinates are withheld until your inspection request is confirmed through RENTPRO.</div>
            </div>
          </div>

          <div class="detail-sticky">
            <div class="prop-price" style="font-size:1.7rem">${money(p.price, p.currency)} <small>${esc(period)}</small></div>
            ${p.cautionFee || p.serviceCharge ? `<div class="faint mt-1">Caution: ${money(p.cautionFee)} · Service charge: ${money(p.serviceCharge)}</div>` : ''}

            <form class="stack mt-3" onsubmit="APP.submitBooking(event,'${p.id}')">
              <div class="field"><label>Preferred inspection date</label><input class="input" type="date" name="scheduledDate" required min="${new Date().toISOString().slice(0, 10)}" /></div>
              <div class="field"><label>Time slot</label>
                <select class="select" name="timeSlot" required>
                  <option value="09:00 AM - 10:00 AM">09:00 AM – 10:00 AM</option>
                  <option value="10:00 AM - 11:00 AM">10:00 AM – 11:00 AM</option>
                  <option value="12:00 PM - 01:00 PM">12:00 PM – 01:00 PM</option>
                  <option value="02:00 PM - 03:00 PM">02:00 PM – 03:00 PM</option>
                  <option value="04:00 PM - 05:00 PM">04:00 PM – 05:00 PM</option>
                </select>
              </div>
              <div class="field"><label>Visit format</label><select class="select" name="visitType"><option value="physical">Physical Inspection</option><option value="virtual">Virtual Video Walkthrough</option></select></div>
              <div class="field"><label>Note (optional)</label><input class="input" name="notes" placeholder="Any preferences or questions..." /></div>
              <button class="btn btn-primary btn-lg btn-block" type="submit">${icon('calendar')} Book Inspection</button>
            </form>

            <button class="btn btn-outline btn-block mt-2" onclick="APP.startChat('${p.id}')">${icon('message')} Chat Poster (Protected)</button>
            <button class="btn btn-soft btn-sm btn-block mt-2" onclick="UI.closeModal();APP.go('/management')">Assign RENTPRO Management</button>
          </div>
        </div>`,
        { size: 'wide' }
      );
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function submitBooking(e, propertyId) {
    e.preventDefault();
    if (!state.user) {
      closeModal();
      return go('/login');
    }
    try {
      const res = await window.API.post('/bookings', { propertyId, ...Object.fromEntries(new FormData(e.target).entries()) });
      toast(res.message, 'success');
      closeModal();
      go('/bookings');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function startChat(propertyId) {
    if (!state.user) {
      closeModal();
      return go('/login');
    }
    try {
      const { conversation } = await window.API.post(`/chats/property/${propertyId}`);
      state.activeConversationId = conversation._id;
      closeModal();
      go('/messages');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 2. LIST PROPERTY (NEW vs EXISTING) ==================== */
  async function renderListProperty() {
    const isVerified = Boolean(state.user.isVerifiedForAutoListing || state.user.role === 'admin');
    const { properties: myProps } = await window.API.get('/properties/mine');

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter">
      <div class="container" style="max-width:1040px">
        <div class="between mb-3">
          <div>
            <span class="badge ${isVerified ? 'badge-green' : 'badge-yellow'}">${isVerified ? 'Verified Auto-Listing Active' : 'Field Agent Vetting Required'}</span>
            <h1 style="font-size:2rem;margin-top:8px">List a Property</h1>
            <p class="muted mt-1">Post a brand-new property or re-open an existing previously rented listing with one click.</p>
          </div>
        </div>

        <div class="grid-2 mb-3">
          <div class="choice-card ${state.listingMode === 'new' ? 'selected' : ''}" onclick="APP.setListingMode('new')">
            <div class="choice-icon">${icon('plus')}</div>
            <h3>New Listing</h3>
            <p class="muted mt-1">${isVerified ? 'Never listed before — publishes directly to the marketplace.' : 'Never listed before — vetted by Admin and a location-matched verifying agent before going live.'}</p>
          </div>
          <div class="choice-card ${state.listingMode === 'existing' ? 'selected' : ''}" onclick="APP.setListingMode('existing')">
            <div class="choice-icon">${icon('refresh')}</div>
            <h3>Existing Listing (${myProps.length})</h3>
            <p class="muted mt-1">Previously rented-out or closed property now available again. Mark it open to re-publish instantly.</p>
          </div>
        </div>

        ${state.listingMode === 'new' ? renderNewForm(isVerified) : renderExistingList(myProps)}
      </div>
    </section>`;
  }

  function setListingMode(mode) {
    state.listingMode = mode;
    state.uploadedListingImages = [];
    renderListProperty();
  }

  function renderNewForm(isVerified) {
    return `<div class="card">
      <h3>Property Details</h3>
      <form class="stack mt-3" onsubmit="APP.submitNewListing(event)">
        <div class="grid-2">
          <div class="field"><label>Listing title</label><input class="input" name="title" required /></div>
          <div class="field"><label>Intent</label><select class="select" name="intent"><option value="rent">Rent</option><option value="sale">Sale</option><option value="shortlet">Shortlet</option><option value="lease">Lease</option></select></div>
          <div class="field"><label>Property type</label>
            <select class="select" name="propertyType">
              <option value="apartment">Apartment</option><option value="house">House</option><option value="duplex">Duplex</option>
              <option value="bungalow">Bungalow</option><option value="penthouse">Penthouse</option><option value="terrace">Terrace</option>
              <option value="shop">Shop</option><option value="office">Office</option><option value="warehouse">Warehouse</option>
              <option value="land">Land</option><option value="uncompleted_house">Uncompleted House</option><option value="commercial">Commercial</option>
            </select>
          </div>
          <div class="field"><label>Style</label><select class="select" name="style"><option value="modern">Modern</option><option value="luxury">Luxury</option><option value="waterfront">Waterfront</option><option value="minimalist">Minimalist</option><option value="contemporary">Contemporary</option><option value="smart_home">Smart Home</option><option value="classic">Classic</option></select></div>
          <div class="field"><label>Price (NGN)</label><input class="input" type="number" name="price" min="1" required /></div>
          <div class="field"><label>Billing period</label><select class="select" name="pricePeriod"><option value="yearly">Yearly</option><option value="monthly">Monthly</option><option value="nightly">Nightly</option><option value="one_time">One-time sale</option></select></div>
          <div class="field"><label>Bedrooms</label><input class="input" type="number" name="bedrooms" min="0" value="0" /></div>
          <div class="field"><label>Bathrooms</label><input class="input" type="number" name="bathrooms" min="0" value="0" /></div>
          <div class="field"><label>Area size (sqm)</label><input class="input" type="number" name="areaSqm" min="0" value="0" /></div>
          <div class="field"><label>Furnishing</label><select class="select" name="furnishing"><option value="unfurnished">Unfurnished</option><option value="semi_furnished">Semi-Furnished</option><option value="furnished">Furnished</option><option value="not_applicable">N/A</option></select></div>
        </div>
        <div class="field"><label>Description</label><textarea class="textarea" name="description" required></textarea></div>
        <div class="field"><label>Amenities (comma separated)</label><input class="input" name="amenities" /></div>
        <div class="grid-3">
          <div class="field"><label>State (public)</label><input class="input" name="state" required /></div>
          <div class="field"><label>City (public)</label><input class="input" name="city" required /></div>
          <div class="field"><label>Area / district (public)</label><input class="input" name="area" required /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Nearby landmark (public)</label><input class="input" name="landmark" /></div>
          <div class="field"><label>Exact street address (private — hidden from public)</label><input class="input" name="exactAddress" /></div>
        </div>
        <label class="dropzone">
          <input type="file" multiple accept="image/*" class="hidden" onchange="APP.uploadPhotos(event)" />
          <div style="color:var(--brand);margin-bottom:6px">${icon('upload')}</div>
          <strong>Click to upload property photos</strong>
          <div class="faint mt-1">JPG, PNG, or WEBP up to 8 MB each (stored on Cloudinary)</div>
          <div id="uploaded-thumbs" class="row mt-2" style="justify-content:center"></div>
        </label>
        <label style="display:flex;align-items:center;gap:10px;padding:14px;background:var(--brand-soft);border:1px solid var(--brand-border);border-radius:14px;cursor:pointer">
          <input type="checkbox" name="assignRentProManager" />
          <span><strong>Assign RENTPRO as Property Manager</strong> — We handle tenant vetting, rent collection & maintenance.</span>
        </label>
        <button class="btn btn-primary btn-lg" type="submit">${isVerified ? 'Publish property live' : 'Submit for admin vetting'} ${icon('arrowRight')}</button>
      </form>
    </div>`;
  }

  async function uploadPhotos(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    try {
      toast('Uploading images...', 'info');
      const res = await window.API.upload('/properties/upload-images', fd);
      state.uploadedListingImages.push(...res.images);
      const wrap = document.getElementById('uploaded-thumbs');
      if (wrap) wrap.innerHTML = state.uploadedListingImages.map((img) => `<img src="${mediaUrl(img.url)}" style="width:76px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--border)" />`).join('');
      toast(`${res.images.length} photo(s) uploaded.`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function submitNewListing(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await window.API.post('/properties', {
        title: fd.get('title'),
        description: fd.get('description'),
        intent: fd.get('intent'),
        propertyType: fd.get('propertyType'),
        style: fd.get('style'),
        price: Number(fd.get('price')),
        pricePeriod: fd.get('pricePeriod'),
        specs: { bedrooms: Number(fd.get('bedrooms')), bathrooms: Number(fd.get('bathrooms')), areaSqm: Number(fd.get('areaSqm')), furnishing: fd.get('furnishing') },
        amenities: fd.get('amenities'),
        location: { state: fd.get('state'), city: fd.get('city'), area: fd.get('area'), landmark: fd.get('landmark') },
        privateDetails: { exactAddress: fd.get('exactAddress') },
        images: state.uploadedListingImages,
        assignRentProManager: Boolean(fd.get('assignRentProManager')),
      });
      toast(res.message, 'success');
      state.listingMode = 'existing';
      renderListProperty();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function renderExistingList(myProps) {
    return `<div class="card">
      <h3>Your Properties (${myProps.length})</h3>
      ${
        !myProps.length
          ? emptyState({ iconName: 'home', title: 'No properties listed yet', message: 'Choose New Listing above to publish your first property.', ctaHtml: `<button class="btn btn-primary btn-sm" onclick="APP.setListingMode('new')">${icon('plus')} New Listing</button>` })
          : `<div class="stack mt-3">${myProps.map((p) => `<div class="card" style="padding:16px;background:var(--bg-subtle)">
              <div class="between">
                <div class="row-nowrap">
                  <img src="${mediaUrl(p.images?.[0]?.url)}" style="width:88px;height:66px;object-fit:cover;border-radius:10px" />
                  <div>
                    <strong>${esc(p.title)}</strong>
                    <div class="faint">${money(p.price)} · ${esc(p.location?.area)}, ${esc(p.location?.city)}</div>
                    <div class="mt-1">${statusBadge(p.status)}</div>
                  </div>
                </div>
                <div class="row">
                  ${['rented_out', 'closed', 'sold'].includes(p.status) ? `<button class="btn btn-primary btn-sm" onclick="APP.reopenListing('${p.id}')">Mark as Open</button>` : ''}
                  ${p.status === 'live' ? `<button class="btn btn-outline btn-sm" onclick="APP.setListingStatus('${p.id}','rented_out')">Mark Rented Out</button>` : ''}
                  ${p.status === 'rejected' ? `<button class="btn btn-primary btn-sm" onclick="APP.openResubmit('${p.id}','${esc(p.title)}','${esc(p.description)}',${p.price})">Fix & Resubmit</button>` : ''}
                </div>
              </div>
              ${p.status === 'rejected' ? `<div class="portal-err mt-2" style="margin-bottom:0"><strong>Admin Feedback:</strong> ${esc(p.adminRejectionReason)}${p.adminRejectionFixes?.length ? `<ul style="margin:6px 0 0 18px">${p.adminRejectionFixes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}</div>` : ''}
            </div>`).join('')}</div>`
      }
    </div>`;
  }

  async function reopenListing(id) {
    const res = await window.API.post(`/properties/${id}/reopen`, {});
    toast(res.message, 'success');
    renderListProperty();
  }
  async function setListingStatus(id, status) {
    const res = await window.API.patch(`/properties/${id}/status`, { status });
    toast(res.message, 'success');
    renderListProperty();
  }
  function openResubmit(id, title, description, price) {
    openModal(`<h2>Fix & Resubmit Listing</h2>
      <form class="stack mt-3" onsubmit="APP.submitResubmit(event,'${id}')">
        <div class="field"><label>Title</label><input class="input" name="title" value="${esc(title)}" required /></div>
        <div class="field"><label>Price</label><input class="input" type="number" name="price" value="${price}" required /></div>
        <div class="field"><label>Description</label><textarea class="textarea" name="description" required>${esc(description)}</textarea></div>
        <button class="btn btn-primary" type="submit">Resubmit for Verification</button>
      </form>`);
  }
  async function submitResubmit(e, id) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.price = Number(payload.price);
    const res = await window.API.put(`/properties/${id}/resubmit`, payload);
    toast(res.message, 'success');
    closeModal();
    renderListProperty();
  }

  /* ==================== 3. BOOKINGS, REQUESTS, MESSAGES, MANAGEMENT ==================== */
  async function renderBookings() {
    const { asRequester, asLister } = await window.API.get('/bookings/mine');
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <h1 style="font-size:1.9rem">Bookings & Inspections</h1>
      <p class="muted mt-1 mb-3">Track your scheduled visits and manage incoming requests on your listed properties.</p>
      <div class="grid-2">
        <div class="card"><h3>My Scheduled Visits (${asRequester.length})</h3>
          ${!asRequester.length ? emptyState({ iconName: 'calendar', title: 'No inspections booked', message: 'Open any property listing to request a visit or virtual tour.' }) : `<div class="stack mt-2">${asRequester.map((b) => `<div style="border:1px solid var(--border);border-radius:14px;padding:14px"><div class="between"><strong>${esc(b.property?.title || '')}</strong>${statusBadge(b.status)}</div><div class="faint mt-1">${esc(b.scheduledDate)} · ${esc(b.timeSlot)} (${esc(b.visitType)})</div>${!['cancelled', 'completed'].includes(b.status) ? `<button class="btn btn-outline btn-xs mt-2" onclick="APP.updateBooking('${b._id}','cancelled')">Cancel visit</button>` : ''}</div>`).join('')}</div>`}
        </div>
        <div class="card"><h3>Incoming on My Properties (${asLister.length})</h3>
          ${!asLister.length ? emptyState({ iconName: 'key', title: 'No incoming requests', message: 'When renters or buyers book inspections on your properties, they appear here.' }) : `<div class="stack mt-2">${asLister.map((b) => `<div style="border:1px solid var(--border);border-radius:14px;padding:14px"><div class="between"><strong>${esc(b.property?.title || '')}</strong>${statusBadge(b.status)}</div><div class="faint mt-1">${esc(b.scheduledDate)} · ${esc(b.timeSlot)} · ${esc(b.visitType)}</div><div class="row mt-2"><button class="btn btn-success btn-xs" onclick="APP.updateBooking('${b._id}','confirmed')">Confirm</button><button class="btn btn-soft btn-xs" onclick="APP.updateBooking('${b._id}','completed')">Complete</button><button class="btn btn-outline btn-xs" onclick="APP.updateBooking('${b._id}','cancelled')">Decline</button></div></div>`).join('')}</div>`}
        </div>
      </div>
    </div></section>`;
  }

  async function updateBooking(id, status) {
    await window.API.patch(`/bookings/${id}`, { status });
    toast(`Booking ${status}.`, 'success');
    renderBookings();
  }

  async function renderRequests() {
    const { requests } = await window.API.get('/requests/mine');
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="between mb-3">
        <div><h1 style="font-size:1.9rem">My Special Property Requests</h1><p class="muted mt-1">Direct follow-up threads with RENTPRO Admin for your custom searches.</p></div>
        <button class="btn btn-primary btn-sm" onclick="APP.setSearchMode('smart');APP.go('/')">${icon('spark')} New Smart Request</button>
      </div>
      ${
        !requests.length
          ? emptyState({ iconName: 'spark', title: 'No special requests yet', message: 'Use Smart Describe on the Explore page to request exactly what you need.' })
          : `<div class="stack">${requests.map((r) => `<div class="card">
              <div class="between"><div><h3>"${esc(r.queryText)}"</h3><div class="row mt-1">${(r.parsedCriteria?.locations || []).map((l) => `<span class="badge badge-brand-soft">${esc(l)}</span>`).join('')}<span class="badge badge-slate">${r.matchCount} match(es)</span></div></div>${statusBadge(r.status)}</div>
              <div class="stack-sm mt-3" style="background:var(--bg-subtle);padding:14px;border-radius:12px">${(r.followUps || []).map((f) => `<div style="font-size:0.86rem"><strong style="color:${['admin', 'staff'].includes(f.senderRole) ? 'var(--brand-hover)' : 'var(--ink)'}">${esc(f.senderName)}:</strong> ${esc(f.message)} <span class="faint">· ${timeAgo(f.at)}</span></div>`).join('')}</div>
              <form class="row mt-2" onsubmit="APP.replyRequest(event,'${r._id}')"><input class="input" style="flex:1" name="message" placeholder="Send a follow-up note..." required /><button class="btn btn-primary btn-sm" type="submit">Send</button></form>
            </div>`).join('')}</div>`
      }
    </div></section>`;
  }

  async function replyRequest(e, id) {
    e.preventDefault();
    await window.API.post(`/requests/${id}/followup`, { message: new FormData(e.target).get('message') });
    toast('Follow-up sent.', 'success');
    renderRequests();
  }

  async function renderMessages() {
    const { conversations } = await window.API.get('/chats');
    if (!state.activeConversationId && conversations.length) state.activeConversationId = conversations[0]._id;

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="between mb-3">
        <div><h1 style="font-size:1.9rem">Protected Messages</h1><p class="muted mt-1">Emails and phone numbers are automatically masked in property chats for your safety.</p></div>
      </div>
      ${
        !conversations.length
          ? emptyState({ iconName: 'message', title: 'No conversations yet', message: 'Open any property listing and select Chat Poster to start a private inquiry.' })
          : `<div class="chat-shell">
              <div class="chat-list">${conversations.map((c) => `<div class="chat-item ${state.activeConversationId === c._id ? 'active' : ''}" onclick="APP.selectConv('${c._id}')"><strong style="font-size:0.88rem">${esc(c.subject || 'Inquiry')}</strong><div class="faint truncate mt-1">${esc(c.lastMessageText || '')}</div></div>`).join('')}</div>
              <div class="chat-pane" id="chat-pane"></div>
            </div>`
      }
    </div></section>`;

    if (state.activeConversationId && conversations.length) await loadMessages(state.activeConversationId);
  }

  function selectConv(id) {
    state.activeConversationId = id;
    renderMessages();
  }

  async function loadMessages(id) {
    const { conversation, messages } = await window.API.get(`/chats/${id}/messages`);
    const pane = document.getElementById('chat-pane');
    if (!pane) return;
    pane.innerHTML = `<div class="chat-head"><strong>${esc(conversation.subject || 'Conversation')}</strong>${conversation.hideIdentities ? `<span class="badge badge-brand-soft">${icon('shield')} Identity protected</span>` : ''}</div>
      <div class="chat-messages" id="chat-scroll">${messages.map((m) => `<div class="msg-bubble ${m.isMine ? 'mine' : ''}"><div class="msg-meta">${esc(m.senderAlias)} · ${timeAgo(m.createdAt)}</div><div>${esc(m.body)}</div></div>`).join('') || '<p class="muted">Start the conversation below.</p>'}</div>
      <form class="chat-input-bar" onsubmit="APP.sendMsg(event,'${id}')"><input class="input" name="body" placeholder="Type your message..." required /><button class="btn btn-primary" type="submit">${icon('send')} Send</button></form>`;
    const s = document.getElementById('chat-scroll');
    if (s) s.scrollTop = s.scrollHeight;
  }

  async function sendMsg(e, id) {
    e.preventDefault();
    const res = await window.API.post(`/chats/${id}/messages`, { body: e.target.body.value });
    if (res.warning) toast(res.warning, 'info');
    e.target.body.value = '';
    loadMessages(id);
  }

  async function renderManagement() {
    let myMandates = [];
    if (state.user) {
      const res = await window.API.get('/management/mine');
      myMandates = res.mandates || [];
    }
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="mb-4">
        <span class="badge badge-brand-soft">${icon('building')} Property Concierge</span>
        <h1 style="font-size:2rem;margin-top:8px">Property & Relationship Management</h1>
        <p class="muted mt-1" style="max-width:650px">Landlords can delegate end-to-end property management. Renters can assign RENTPRO to represent and manage their relationship with their landlord.</p>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>For Landlords — Manage My Property</h3>
          <p class="muted mt-1">Tenant screening, rent collection, maintenance oversight, and periodic reporting.</p>
          <form class="stack mt-3" onsubmit="APP.submitMandate(event,'landlord_property_management')">
            <div class="field"><label>Management plan</label><select class="select" name="plan"><option value="full_management">Full Property Management (10%)</option><option value="rent_collection">Rent Collection & Reminders</option><option value="maintenance_only">Maintenance Coordination</option><option value="tenant_vetting">Tenant Screening & Vetting</option></select></div>
            <div class="field"><label>Property summary</label><input class="input" name="externalPropertySummary" required /></div>
            <div class="field"><label>Instructions / notes</label><textarea class="textarea" name="notes"></textarea></div>
            <button class="btn btn-primary btn-lg" type="submit">Assign RENTPRO as Manager</button>
          </form>
        </div>
        <div class="card">
          <h3>For Renters — Landlord Relationship Desk</h3>
          <p class="muted mt-1">Neutral mediation, renewal negotiations, maintenance escalation, and documentation.</p>
          <form class="stack mt-3" onsubmit="APP.submitMandate(event,'renter_landlord_relations')">
            <div class="field"><label>Representation plan</label><select class="select" name="plan"><option value="mediation_and_relations">Full Landlord–Renter Relations (5%)</option><option value="renewal_negotiation">Rent Renewal Negotiation</option><option value="maintenance_only">Maintenance Escalation Desk</option></select></div>
            <div class="field"><label>Current property summary</label><input class="input" name="externalPropertySummary" required /></div>
            <div class="field"><label>Context / notes</label><textarea class="textarea" name="notes"></textarea></div>
            <button class="btn btn-dark btn-lg" type="submit">Assign RENTPRO to Represent Me</button>
          </form>
        </div>
      </div>
      ${myMandates.length ? `<div class="card mt-4"><h3>My Mandates (${myMandates.length})</h3><div class="stack mt-2">${myMandates.map((m) => `<div class="between" style="padding:14px;border:1px solid var(--border);border-radius:12px"><div><strong>${esc(m.mandateType === 'landlord_property_management' ? 'Property Management' : 'Landlord Relations')} · ${esc(m.plan.replace(/_/g, ' '))}</strong><div class="faint">${esc(m.property?.title || m.externalPropertySummary)}</div></div>${statusBadge(m.status)}</div>`).join('')}</div></div>` : ''}
    </div></section>`;
  }

  async function submitMandate(e, mandateType) {
    e.preventDefault();
    if (!requireConsumerAuth('/management')) return;
    const res = await window.API.post('/management', { mandateType, ...Object.fromEntries(new FormData(e.target).entries()) });
    toast(res.message, 'success');
    renderManagement();
  }

  /* ==================== 4. VERIFYING AGENT HUB ==================== */
  async function renderAgentHub() {
    if (state.user?.role !== 'agent' && state.user?.role !== 'admin') return go('/agent/login', true);
    applyDeptTheme('verification_ops');
    const [{ pendingOffers, activeJobs, completedJobs }, { wallet, transactions, withdrawals }] = await Promise.all([
      window.API.get('/verifications/agent/jobs'),
      window.API.get('/wallet/me'),
    ]);

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="between mb-3">
        <div>
          <span class="badge badge-dept">${icon('camera')} Field Verification Partner</span>
          <h1 style="font-size:2rem;margin-top:6px">Agent Hub & Wallet</h1>
          <p class="muted">Accept nearby verification offers, submit photographic evidence, and withdraw earned funds anytime.</p>
        </div>
        <button class="btn btn-dept" onclick="APP.openWithdraw(${wallet.balance})">${icon('wallet')} Withdraw Funds</button>
      </div>
      <div class="grid-4 mb-3">
        <div class="kpi-card accent"><div class="kpi-label">Available Balance</div><div class="kpi-value">${money(wallet.balance, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pending Payout</div><div class="kpi-value">${money(wallet.pendingWithdrawal, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Earned</div><div class="kpi-value">${money(wallet.totalEarned, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Completed Jobs</div><div class="kpi-value">${completedJobs.length}</div></div>
      </div>
      <div class="grid-2">
        <div class="card"><h3>Pending Verification Offers (${pendingOffers.length})</h3>
          ${!pendingOffers.length ? emptyState({ iconName: 'camera', title: 'No offers in your area', message: 'When Verification Ops dispatches a job matching your coverage area, it appears here.' }) : `<div class="stack mt-2">${pendingOffers.map((j) => `<div class="card" style="background:var(--dept-soft);border-color:var(--dept-border);padding:16px"><div class="between"><strong>${esc(j.property?.title)}</strong><span class="badge badge-dept">${money(j.feeAmount, j.currency)}</span></div><div class="faint mt-1">${esc(j.targetLocation?.area)}, ${esc(j.targetLocation?.city)}, ${esc(j.targetLocation?.state)}</div><div class="row mt-2"><button class="btn btn-success btn-sm" onclick="APP.acceptJob('${j._id}')">Accept Job</button><button class="btn btn-outline btn-sm" onclick="APP.declineJob('${j._id}')">Decline</button></div></div>`).join('')}</div>`}
        </div>
        <div class="card"><h3>Accepted Active Jobs (${activeJobs.length})</h3>
          ${!activeJobs.length ? emptyState({ iconName: 'checkShield', title: 'No active jobs', message: 'Accepted jobs remain listed here until evidence is submitted and approved.' }) : `<div class="stack mt-2">${activeJobs.map((j) => `<div class="card" style="padding:16px"><div class="between"><strong>${esc(j.property?.title)}</strong>${statusBadge(j.status)}</div><div class="faint mt-1">Address: <strong>${esc(j.targetLocation?.exactAddressForAgent || j.targetLocation?.area)}</strong></div>${j.status === 'assigned' ? `<button class="btn btn-dept btn-sm mt-2" onclick="APP.openEvidence('${j._id}','${esc(j.property?.title)}')">${icon('camera')} Upload Evidence Report</button>` : '<span class="badge badge-blue mt-2">Under Admin Review</span>'}</div>`).join('')}</div>`}
        </div>
      </div>
      <div class="grid-2 mt-3">
        <div class="card"><h3>Withdrawal History (${withdrawals.length})</h3><div class="stack-sm mt-2">${withdrawals.map((w) => `<div class="between" style="padding:10px;border:1px solid var(--border);border-radius:10px"><div><strong>${money(w.amount)}</strong> <span class="faint">· ${esc(w.bankDetails?.bankName)}</span>${w.declineReason ? `<div class="faint" style="color:var(--danger)">${esc(w.declineReason)}</div>` : ''}</div>${statusBadge(w.status)}</div>`).join('') || '<p class="muted">No withdrawals requested yet.</p>'}</div></div>
        <div class="card"><h3>Wallet Ledger</h3><div class="stack-sm mt-2">${transactions.slice(0, 8).map((t) => `<div class="between" style="padding:8px 0;border-bottom:1px solid var(--border-subtle)"><div><strong style="font-size:0.86rem">${esc(t.description)}</strong><div class="faint">${esc(t.reference)}</div></div><strong style="color:${t.direction === 'credit' ? 'var(--success)' : 'var(--danger)'}">${t.direction === 'credit' ? '+' : '-'}${money(t.amount)}</strong></div>`).join('') || '<p class="muted">No transactions recorded yet.</p>'}</div></div>
      </div>
    </div></section>`;
  }

  async function acceptJob(id) {
    const res = await window.API.post(`/verifications/agent/${id}/accept`);
    toast(res.message, 'success');
    renderAgentHub();
  }
  async function declineJob(id) {
    const res = await window.API.post(`/verifications/agent/${id}/decline`, { reason: 'Unavailable' });
    toast(res.message, 'info');
    renderAgentHub();
  }
  function openEvidence(jobId, title) {
    openModal(`<h2>Submit Field Evidence</h2><p class="muted mt-1">${esc(title)}</p>
      <form class="stack mt-3" onsubmit="APP.submitEvidence(event,'${jobId}')">
        <div class="field"><label>On-site picture evidence (required)</label><input class="input" type="file" name="evidence" multiple accept="image/*" required /></div>
        <div class="grid-2">
          <div class="field"><label>Matches listing details?</label><select class="select" name="matchesListing"><option value="true">Yes — accurate</option><option value="false">No — discrepancies found</option></select></div>
          <div class="field"><label>Condition rating</label><select class="select" name="conditionRating"><option value="5">5 - Excellent</option><option value="4" selected>4 - Good</option><option value="3">3 - Fair</option><option value="2">2 - Needs Work</option><option value="1">1 - Poor</option></select></div>
        </div>
        <div class="field"><label>GPS / timestamp note</label><input class="input" name="gpsNote" /></div>
        <div class="field"><label>Inspection notes</label><textarea class="textarea" name="agentNotes"></textarea></div>
        <button class="btn btn-dept btn-lg" type="submit">Submit Report</button>
      </form>`);
  }
  async function submitEvidence(e, jobId) {
    e.preventDefault();
    try {
      const res = await window.API.upload(`/verifications/agent/${jobId}/report`, new FormData(e.target));
      toast(res.message, 'success');
      closeModal();
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }
  function openWithdraw(balance) {
    openModal(`<h2>Withdraw Wallet Balance</h2><p class="muted mt-1">Available: <strong>${money(balance)}</strong></p>
      <form class="stack mt-3" onsubmit="APP.submitWithdraw(event)">
        <div class="field"><label>Amount</label><input class="input" type="number" name="amount" min="100" max="${balance}" required /></div>
        <div class="field"><label>Bank name</label><input class="input" name="bankName" required /></div>
        <div class="field"><label>Account number</label><input class="input" name="accountNumber" required /></div>
        <div class="field"><label>Account name</label><input class="input" name="accountName" value="${esc(state.user?.fullName || '')}" required /></div>
        <button class="btn btn-dept btn-lg" type="submit">Request Payout</button>
      </form>`, { size: 'narrow' });
  }
  async function submitWithdraw(e) {
    e.preventDefault();
    try {
      const res = await window.API.post('/wallet/withdraw', Object.fromEntries(new FormData(e.target).entries()));
      toast(res.message, 'success');
      closeModal();
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 5. PROFILE & SURVEYS ==================== */
  async function renderProfile() {
    const [{ user }, { surveys }] = await Promise.all([window.API.get('/auth/me'), window.API.get('/marketing/surveys/available')]);
    state.user = user;
    window.API.storage.setUser(user);
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container" style="max-width:960px">
      <div class="between mb-3">
        <div class="row-nowrap"><div class="avatar lg">${esc(initials(user.fullName))}</div><div><h1 style="font-size:1.7rem">${esc(user.fullName)}</h1><div class="row mt-1"><span class="badge badge-brand-soft">${esc(user.role)}</span>${user.emailVerified ? '<span class="badge badge-green">Email Verified</span>' : ''}${user.isVerifiedForAutoListing ? '<span class="badge badge-blue">Auto-List Trusted</span>' : ''}</div></div></div>
        <button class="btn btn-danger-soft btn-sm" onclick="APP.logout()">${icon('logout')} Sign out</button>
      </div>
      <div class="grid-2">
        <div class="card"><h3>Account Details</h3>
          <div class="stack mt-2">
            <div class="between"><span class="muted">Email</span><strong>${esc(user.email)}</strong></div>
            <div class="between"><span class="muted">Phone</span><strong>${esc(user.phone)}</strong></div>
            <div class="between"><span class="muted">Location</span><strong>${esc(user.location?.city || '—')}${user.location?.state ? `, ${esc(user.location.state)}` : ''}</strong></div>
            <div class="between"><span class="muted">Status</span>${statusBadge(user.status)}</div>
          </div>
        </div>
        <div class="card"><h3>Available Surveys (${surveys.length})</h3>
          ${!surveys.length ? `<p class="muted mt-2">No active surveys targeted to your account right now.</p>` : `<div class="stack mt-2">${surveys.map((s) => `<div style="padding:12px;border:1px solid var(--border);border-radius:12px"><strong>${esc(s.title)}</strong><p class="faint mt-1">${esc(s.description)}</p>${s.alreadySubmitted ? '<span class="badge badge-green mt-2">Submitted</span>' : `<button class="btn btn-soft btn-xs mt-2" onclick='APP.openSurvey(${JSON.stringify(s).replace(/'/g, "&#39;")})'>Respond</button>`}</div>`).join('')}</div>`}
        </div>
      </div>
    </div></section>`;
  }

  function openSurvey(s) {
    openModal(`<h2>${esc(s.title)}</h2><p class="muted mt-1">${esc(s.description)}</p>
      <form class="stack mt-3" onsubmit="APP.submitSurvey(event,'${s._id}')">
        ${s.questions.map((q) => `<div class="field"><label>${esc(q.text)}</label>${q.type === 'text' ? `<input class="input" name="${q.questionId}" required />` : `<select class="select" name="${q.questionId}">${(q.options || []).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`}</div>`).join('')}
        <button class="btn btn-primary" type="submit">Submit Feedback</button>
      </form>`, { size: 'narrow' });
  }
  async function submitSurvey(e, id) {
    e.preventDefault();
    const answers = Array.from(new FormData(e.target).entries()).map(([questionId, value]) => ({ questionId, value }));
    const res = await window.API.post(`/marketing/surveys/${id}/respond`, { answers });
    toast(res.message, 'success');
    closeModal();
    renderProfile();
  }

  /* ==================== NOTIFICATIONS & LOGOUT ==================== */
  async function refreshNotificationsCount() {
    if (!state.user) return;
    try {
      const { unreadCount } = await window.API.get('/admin/notifications');
      state.unreadNotifs = unreadCount || 0;
      if (!document.body.classList.contains('mode-workspace') && !document.getElementById('navbar').classList.contains('hidden')) renderNavbar();
    } catch {
      // silent
    }
  }
  async function openNotifications() {
    const drawer = document.getElementById('notif-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    drawer.classList.add('open');
    backdrop.classList.remove('hidden');
    backdrop.onclick = closeNotifications;
    const { notifications } = await window.API.get('/admin/notifications');
    drawer.innerHTML = `<div class="between" style="padding:18px;border-bottom:1px solid var(--border)"><h3>Notifications</h3><div class="row"><button class="btn btn-outline btn-xs" onclick="APP.markAllRead()">Mark all read</button><button class="icon-btn" onclick="APP.closeNotifications()">${icon('x')}</button></div></div>
      <div class="stack" style="padding:14px;overflow-y:auto;flex:1">${notifications.map((n) => `<div style="padding:12px;border-radius:12px;border:1px solid ${n.isRead ? 'var(--border)' : 'var(--brand-border)'};background:${n.isRead ? '#fff' : 'var(--brand-soft)'}"><div class="between"><strong style="font-size:0.85rem">${esc(n.title)}</strong><span class="faint">${timeAgo(n.createdAt)}</span></div><p class="faint mt-1">${esc(n.message)}</p></div>`).join('') || '<p class="muted">No notifications yet.</p>'}</div>`;
  }
  function closeNotifications() {
    document.getElementById('notif-drawer').classList.remove('open');
    document.getElementById('drawer-backdrop').classList.add('hidden');
  }
  async function markAllRead() {
    await window.API.post('/admin/notifications/read-all');
    state.unreadNotifs = 0;
    openNotifications();
  }
  async function logout() {
    await window.API.post('/auth/logout', { refreshToken: window.API.storage.getRefresh() }).catch(() => {});
    window.API.storage.clear();
    state.user = null;
    state.unreadNotifs = 0;
    toast('Signed out safely.', 'info');
    go('/');
  }

  async function bootstrap() {
    if (window.API.storage.getAccess() || window.API.storage.getRefresh()) {
      try {
        const { user } = await window.API.get('/auth/me');
        state.user = user;
        window.API.storage.setUser(user);
        refreshNotificationsCount();
      } catch {
        const ok = await window.API.tryRefresh();
        state.user = ok ? window.API.storage.getUser() : null;
      }
    }
    window.addEventListener('popstate', () => {
      state.path = window.location.pathname || '/';
      route(state.path);
    });
    route(window.location.pathname || '/');
  }

  window.APP = {
    state,
    go,
    openMobileMenu,
    setSearchMode,
    pickCategory,
    toggleVerified,
    setSort,
    clearSmart,
    applyFilters,
    runSmartMatch,
    clickAd,
    toggleSave,
    openDetail,
    submitBooking,
    startChat,
    setListingMode,
    uploadPhotos,
    submitNewListing,
    reopenListing,
    setListingStatus,
    openResubmit,
    submitResubmit,
    updateBooking,
    replyRequest,
    selectConv,
    sendMsg,
    submitMandate,
    acceptJob,
    declineJob,
    openEvidence,
    submitEvidence,
    openWithdraw,
    submitWithdraw,
    openSurvey,
    submitSurvey,
    refreshNotificationsCount,
    openNotifications,
    closeNotifications,
    markAllRead,
    logout,
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
