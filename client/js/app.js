(function () {
  const { esc, logoSvg, money, mediaUrl, timeAgo, statusBadge, toast, openModal, closeModal, initials } = window.UI;

  const state = {
    view: 'discover',
    user: window.API.storage.getUser(),
    filters: {
      location: '',
      intent: '',
      propertyType: '',
      style: '',
      bedrooms: '',
      minPrice: '',
      maxPrice: '',
      furnishing: '',
      verifiedOnly: false,
      sort: 'newest',
    },
    properties: [],
    smartResult: null,
    ads: [],
    unreadNotifs: 0,
    otpPending: null, // { email, purpose, devOtp }
    activeConversationId: null,
    uploadedListingImages: [],
    listingMode: null, // 'new' | 'existing'
  };

  function renderNavbar() {
    const u = state.user;
    const isAdminOrStaff = u && ['admin', 'staff'].includes(u.role);
    const isAgent = u && u.role === 'agent';

    const nav = document.getElementById('navbar');
    nav.innerHTML = `<div class="container nav-inner">
      <div class="brand-link" onclick="APP.navigate('discover')">
        ${logoSvg()}
        <div class="brand-wordmark">RENT<span>PRO</span></div>
      </div>
      <nav class="nav-links" aria-label="Primary navigation">
        <button class="nav-btn ${state.view === 'discover' ? 'active' : ''}" onclick="APP.navigate('discover')">Discover</button>
        <button class="nav-btn ${state.view === 'list' ? 'active' : ''}" onclick="APP.navigate('list')">List Property</button>
        ${u ? `<button class="nav-btn ${state.view === 'bookings' ? 'active' : ''}" onclick="APP.navigate('bookings')">Bookings</button>` : ''}
        ${u ? `<button class="nav-btn ${state.view === 'requests' ? 'active' : ''}" onclick="APP.navigate('requests')">My Requests</button>` : ''}
        ${u ? `<button class="nav-btn ${state.view === 'chat' ? 'active' : ''}" onclick="APP.navigate('chat')">Messages</button>` : ''}
        <button class="nav-btn ${state.view === 'management' ? 'active' : ''}" onclick="APP.navigate('management')">Management</button>
        ${isAgent ? `<button class="nav-btn ${state.view === 'agent' ? 'active' : ''}" onclick="APP.navigate('agent')">Agent Hub</button>` : ''}
        ${isAdminOrStaff ? `<button class="nav-btn ${state.view === 'admin' ? 'active' : ''}" onclick="APP.navigate('admin')">Admin</button>` : ''}
      </nav>
      <div class="nav-actions">
        ${
          u
            ? `<button class="icon-btn" title="Notifications" onclick="APP.openNotifications()">🔔${state.unreadNotifs ? `<span class="notif-badge">${state.unreadNotifs}</span>` : ''}</button>
               <button class="user-chip" onclick="APP.navigate('profile')">
                 <span class="avatar">${esc(initials(u.fullName))}</span>
                 <span class="user-chip-name">${esc(u.fullName.split(' ')[0])}</span>
               </button>`
            : `<button class="btn btn-outline btn-sm" onclick="APP.navigate('auth','login')">Sign In</button>
               <button class="btn btn-primary btn-sm" onclick="APP.navigate('auth','register')">Get Started</button>`
        }
      </div>
    </div>`;
  }

  function renderFooter() {
    document.getElementById('footer').innerHTML = `<div class="container">
      <div class="footer-grid">
        <div>
          <div class="brand-link" onclick="APP.navigate('discover')">
            ${logoSvg()}
            <div class="brand-wordmark">RENT<span>PRO</span></div>
          </div>
          <p class="muted mt-2" style="max-width:300px">Smart, verified real estate discovery, field-agent vetting, automated wallets, and end-to-end landlord & renter relationship management.</p>
        </div>
        <div><h4>Platform</h4><ul>
          <li><a href="javascript:void(0)" onclick="APP.navigate('discover')">Search Properties</a></li>
          <li><a href="javascript:void(0)" onclick="APP.navigate('list')">List a Property</a></li>
          <li><a href="javascript:void(0)" onclick="APP.navigate('management')">Property Management</a></li>
        </ul></div>
        <div><h4>Roles</h4><ul>
          <li><a href="javascript:void(0)" onclick="APP.navigate('auth','register')">Renters & Buyers</a></li>
          <li><a href="javascript:void(0)" onclick="APP.navigate('auth','register')">Verified Landlords</a></li>
          <li><a href="javascript:void(0)" onclick="APP.navigate('auth','register')">Verifying Agents</a></li>
        </ul></div>
        <div><h4>Trust & Scale</h4><ul>
          <li>Seller Contact Protection</li>
          <li>Exact Location Privacy</li>
          <li>OTP Login & JWT Persistence</li>
        </ul></div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} RENTPRO Technologies. All rights reserved.</span>
        <span>Built for 1M+ concurrent users · White & Orange Design System</span>
      </div>
    </div>`;
  }

  function navigate(view, sub) {
    state.view = view;
    if (view === 'list') {
      state.listingMode = sub || null;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderNavbar();
    renderCurrentView(sub);
  }

  async function renderCurrentView(sub) {
    const main = document.getElementById('main-content');
    switch (state.view) {
      case 'discover':
        await renderDiscover();
        break;
      case 'auth':
        renderAuth(sub || 'login');
        break;
      case 'list':
        if (!requireLogin()) return;
        await renderListProperty();
        break;
      case 'bookings':
        if (!requireLogin()) return;
        await renderBookings();
        break;
      case 'requests':
        if (!requireLogin()) return;
        await renderRequests();
        break;
      case 'chat':
        if (!requireLogin()) return;
        await renderChat();
        break;
      case 'management':
        await renderManagement();
        break;
      case 'agent':
        if (!requireLogin()) return;
        await renderAgentHub();
        break;
      case 'profile':
        if (!requireLogin()) return;
        await renderProfile();
        break;
      case 'admin':
        if (!requireLogin()) return;
        await window.AdminUI.render(sub);
        break;
      default:
        main.innerHTML = '';
        await renderDiscover();
    }
  }

  function requireLogin() {
    if (!state.user) {
      toast('Please sign in with OTP verification to continue.', 'info');
      state.view = 'auth';
      renderNavbar();
      renderAuth('login');
      return false;
    }
    return true;
  }

  /* ==================== 1. DISCOVER & SMART MATCHER ==================== */
  async function renderDiscover() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
      <section class="hero view-enter">
        <div class="container">
          <div class="hero-eyebrow"><span class="pulse-dot"></span> Verified Real Estate Platform · 1M+ Ready</div>
          <h1 class="hero-title">Find Your Next <span class="accent">Verified Space</span> in Seconds.</h1>
          <p class="hero-subtitle">Rent, buy, or list apartments, duplexes, shops, lands, and uncompleted houses with physical agent verification, private seller protection, and smart natural-language search.</p>

          <div class="smart-search-card">
            <div class="smart-label">
              <span>✨ Smart Property Matcher — Describe what you need in plain English</span>
              <span class="muted">Auto-filters & alerts RENTPRO Admin</span>
            </div>
            <div class="smart-input-row">
              <textarea id="smart-query-input" class="smart-textarea" rows="2" placeholder="e.g. I need an ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool in it">${esc(state.smartResult?.queryText || '')}</textarea>
              <button class="btn btn-primary btn-lg" onclick="APP.runSmartMatch()">Match & Request</button>
            </div>
            <div class="smart-examples">
              <button class="example-chip" onclick="APP.fillSmartExample(this.textContent)">I need an ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool</button>
              <button class="example-chip" onclick="APP.fillSmartExample(this.textContent)">Modern 4 bedroom duplex for sale in chevron with pool</button>
              <button class="example-chip" onclick="APP.fillSmartExample(this.textContent)">Uncompleted 5 bedroom house for sale in gwarinpa abuja</button>
              <button class="example-chip" onclick="APP.fillSmartExample(this.textContent)">Retail shop for rent in ikeja with parking</button>
            </div>
          </div>

          <div class="hero-stats">
            <div class="hero-stat"><strong>100%</strong><span>Protected Seller Privacy</span></div>
            <div class="hero-stat"><strong>Field Verified</strong><span>Photo-Evidence Inspections</span></div>
            <div class="hero-stat"><strong>24/7</strong><span>Managed Landlord-Renter Desk</span></div>
          </div>
        </div>
      </section>

      <section class="container" style="padding:20px 24px 64px">
        <div id="ads-strip"></div>

        ${
          state.smartResult
            ? `<div class="card mb-3" style="border:1.5px solid var(--brand);background:var(--brand-soft)">
                <div class="between">
                  <div>
                    <span class="badge badge-orange">Smart Match Results</span>
                    <h3 class="mt-1">"${esc(state.smartResult.queryText)}"</h3>
                    <div class="row mt-1">
                      ${(state.smartResult.parsedCriteria.locations || []).map((l) => `<span class="badge badge-white">📍 ${esc(l)}</span>`).join('')}
                      ${state.smartResult.parsedCriteria.bedrooms ? `<span class="badge badge-white">🛏 ${state.smartResult.parsedCriteria.bedrooms} beds</span>` : ''}
                      ${state.smartResult.parsedCriteria.propertyType ? `<span class="badge badge-white">🏠 ${esc(state.smartResult.parsedCriteria.propertyType.replace('_', ' '))}</span>` : ''}
                      ${(state.smartResult.parsedCriteria.amenities || []).map((a) => `<span class="badge badge-blue">✓ ${esc(a)}</span>`).join('')}
                    </div>
                  </div>
                  <div class="row">
                    ${state.user ? `<button class="btn btn-soft btn-sm" onclick="APP.navigate('requests')">Track in My Requests →</button>` : ''}
                    <button class="btn btn-outline btn-sm" onclick="APP.clearSmartMatch()">Clear</button>
                  </div>
                </div>
              </div>`
            : ''
        }

        <div class="filter-shell">
          <div class="filter-row">
            <div class="field"><label>Location / Area</label><input id="f-location" class="input" placeholder="Lekki, Ajah, Abuja..." value="${esc(state.filters.location)}" /></div>
            <div class="field"><label>Listing Intent</label>
              <select id="f-intent" class="select">
                <option value="">All (Rent / Sale / Shortlet)</option>
                <option value="rent" ${state.filters.intent === 'rent' ? 'selected' : ''}>For Rent</option>
                <option value="sale" ${state.filters.intent === 'sale' ? 'selected' : ''}>For Sale</option>
                <option value="shortlet" ${state.filters.intent === 'shortlet' ? 'selected' : ''}>Shortlet</option>
                <option value="lease" ${state.filters.intent === 'lease' ? 'selected' : ''}>Lease</option>
              </select>
            </div>
            <div class="field"><label>Property Type</label>
              <select id="f-type" class="select">
                <option value="">All Property Types</option>
                <option value="apartment">Apartment / Flat</option>
                <option value="house">House</option>
                <option value="duplex">Duplex</option>
                <option value="bungalow">Bungalow</option>
                <option value="penthouse">Penthouse</option>
                <option value="terrace">Terrace</option>
                <option value="shop">Shop / Retail</option>
                <option value="office">Office</option>
                <option value="warehouse">Warehouse</option>
                <option value="land">Land / Plot</option>
                <option value="uncompleted_house">Uncompleted House</option>
                <option value="commercial">Commercial</option>
              </select>
            </div>
            <div class="field"><label>Style</label>
              <select id="f-style" class="select">
                <option value="">Any Style</option>
                <option value="modern">Modern</option>
                <option value="luxury">Luxury</option>
                <option value="waterfront">Waterfront / Ocean View</option>
                <option value="minimalist">Minimalist</option>
                <option value="contemporary">Contemporary</option>
                <option value="smart_home">Smart Home</option>
                <option value="classic">Classic</option>
              </select>
            </div>
            <div class="field"><label>Min Beds</label>
              <select id="f-beds" class="select">
                <option value="">Any</option>
                <option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option><option value="5">5+</option>
              </select>
            </div>
            <div class="field"><label>Max Price</label><input id="f-max" class="input" type="number" placeholder="e.g. 5000000" value="${esc(state.filters.maxPrice)}" /></div>
            <div class="field"><label>Sort</label>
              <select id="f-sort" class="select">
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="popular">Most Viewed</option>
              </select>
            </div>
            <div><button class="btn btn-primary" style="width:100%" onclick="APP.applyFilters()">Apply Filters</button></div>
          </div>
          <div class="pill-bar">
            <button class="filter-pill ${state.filters.propertyType === '' ? 'active' : ''}" onclick="APP.quickType('')">All</button>
            <button class="filter-pill ${state.filters.propertyType === 'apartment' ? 'active' : ''}" onclick="APP.quickType('apartment')">Apartments</button>
            <button class="filter-pill ${state.filters.propertyType === 'duplex' ? 'active' : ''}" onclick="APP.quickType('duplex')">Duplexes</button>
            <button class="filter-pill ${state.filters.propertyType === 'shop' ? 'active' : ''}" onclick="APP.quickType('shop')">Shops</button>
            <button class="filter-pill ${state.filters.propertyType === 'land' ? 'active' : ''}" onclick="APP.quickType('land')">Land</button>
            <button class="filter-pill ${state.filters.propertyType === 'uncompleted_house' ? 'active' : ''}" onclick="APP.quickType('uncompleted_house')">Uncompleted Houses</button>
            <button class="filter-pill ${state.filters.intent === 'rent' ? 'active' : ''}" onclick="APP.quickIntent('rent')">For Rent</button>
            <button class="filter-pill ${state.filters.intent === 'sale' ? 'active' : ''}" onclick="APP.quickIntent('sale')">For Sale</button>
            <button class="filter-pill ${state.filters.verifiedOnly ? 'active' : ''}" onclick="APP.toggleVerifiedFilter()">✓ Verified Only</button>
          </div>
        </div>

        <div class="section-head">
          <h2 class="section-title" id="results-heading">${state.smartResult ? `Matched Properties (${state.smartResult.matches.length})` : 'Featured Verified Properties'}</h2>
          <button class="btn btn-soft btn-sm" onclick="APP.navigate('list')">+ List Your Property</button>
        </div>
        <div id="property-grid" class="property-grid">
          ${[1, 2, 3, 4].map(() => `<div class="skeleton" style="height:330px"></div>`).join('')}
        </div>
      </section>
    `;

    // Sync select values
    ['f-type', 'f-style', 'f-beds', 'f-sort'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        const key = { 'f-type': 'propertyType', 'f-style': 'style', 'f-beds': 'bedrooms', 'f-sort': 'sort' }[id];
        el.value = state.filters[key] || (key === 'sort' ? 'newest' : '');
      }
    });

    loadAdsStrip();
    if (state.smartResult) {
      renderPropertyCards(state.smartResult.matches);
    } else {
      await fetchAndRenderProperties();
    }
  }

  async function loadAdsStrip() {
    try {
      const { ads } = await window.API.get('/marketing/ads/active');
      state.ads = ads || [];
      const strip = document.getElementById('ads-strip');
      if (!strip || !ads.length) return;
      const ad = ads[0];
      strip.innerHTML = `<div class="ad-banner">
        <div>
          <span class="ad-tag">Sponsored · ${esc(ad.title)}</span>
          <h3 style="font-size:1.1rem">${esc(ad.headline)}</h3>
          <p class="muted mt-1" style="max-width:680px">${esc(ad.bodyText)}</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="APP.handleAdClick('${ad._id}','${esc(ad.ctaUrl || '#discover')}')">${esc(ad.ctaLabel || 'Explore')}</button>
      </div>`;
    } catch {
      // silent
    }
  }

  async function handleAdClick(id, url) {
    window.API.post(`/marketing/ads/${id}/click`).catch(() => {});
    if (url.includes('management')) navigate('management');
    else if (url.includes('agent')) navigate('agent');
    else navigate('discover');
  }

  async function fetchAndRenderProperties() {
    const params = new URLSearchParams();
    Object.entries(state.filters).forEach(([k, v]) => {
      if (v !== '' && v !== false && v !== null) params.set(k, v);
    });
    try {
      const { properties, pagination } = await window.API.get(`/properties?${params.toString()}`);
      state.properties = properties;
      const heading = document.getElementById('results-heading');
      if (heading) heading.textContent = `Available Properties (${pagination.total})`;
      renderPropertyCards(properties);
    } catch (err) {
      const grid = document.getElementById('property-grid');
      if (grid) grid.innerHTML = `<div class="card"><p class="muted">${esc(err.message)}</p></div>`;
    }
  }

  function renderPropertyCards(list) {
    const grid = document.getElementById('property-grid');
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:42px">
        <h3>No exact properties matched those filters yet</h3>
        <p class="muted mt-1">Try our Smart Property Matcher above — RENTPRO will notify our team and source options for you!</p>
      </div>`;
      return;
    }
    grid.innerHTML = list
      .map((p) => {
        const img = mediaUrl(p.images?.[0]?.url);
        const periodLabel = p.pricePeriod === 'one_time' ? '' : ` / ${p.pricePeriod.replace('ly', '')}`;
        return `<article class="prop-card" onclick="APP.openPropertyDetail('${p.id}')">
          <div class="prop-media">
            <img src="${img}" alt="${esc(p.title)}" loading="lazy" />
            <div class="prop-badges">
              <span class="badge badge-orange">${esc(p.intent)}</span>
              <span class="badge badge-white">${esc(p.propertyType.replace('_', ' '))}</span>
              ${p.isVerified ? '<span class="badge badge-green">✓ Verified</span>' : ''}
            </div>
            <button class="save-btn ${p.isSaved ? 'saved' : ''}" title="Save property" onclick="event.stopPropagation();APP.toggleSave('${p.id}',this)">${p.isSaved ? '♥' : '♡'}</button>
            ${typeof p.matchScore === 'number' ? `<div class="match-chip">Match: <span>${p.matchScore}%</span></div>` : ''}
          </div>
          <div class="prop-body">
            <div class="prop-price">${money(p.price, p.currency)}<small>${esc(periodLabel)}</small></div>
            <h3 class="prop-title">${esc(p.title)}</h3>
            <div class="prop-loc">📍 ${esc(p.location?.area || '')}, ${esc(p.location?.city || '')}, ${esc(p.location?.state || '')}</div>
            <div class="prop-specs">
              ${p.specs?.bedrooms ? `<span>🛏 ${p.specs.bedrooms} Bed</span>` : ''}
              ${p.specs?.bathrooms ? `<span>🛁 ${p.specs.bathrooms} Bath</span>` : ''}
              ${p.specs?.areaSqm ? `<span>📐 ${p.specs.areaSqm} sqm</span>` : ''}
              ${p.isManagedByRentPro ? `<span style="color:var(--brand-hover)">★ Managed</span>` : ''}
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  function applyFilters() {
    state.smartResult = null;
    state.filters.location = document.getElementById('f-location')?.value.trim() || '';
    state.filters.intent = document.getElementById('f-intent')?.value || '';
    state.filters.propertyType = document.getElementById('f-type')?.value || '';
    state.filters.style = document.getElementById('f-style')?.value || '';
    state.filters.bedrooms = document.getElementById('f-beds')?.value || '';
    state.filters.maxPrice = document.getElementById('f-max')?.value || '';
    state.filters.sort = document.getElementById('f-sort')?.value || 'newest';
    fetchAndRenderProperties();
  }

  function quickType(type) {
    state.smartResult = null;
    state.filters.propertyType = type;
    renderDiscover();
  }
  function quickIntent(intent) {
    state.smartResult = null;
    state.filters.intent = state.filters.intent === intent ? '' : intent;
    renderDiscover();
  }
  function toggleVerifiedFilter() {
    state.smartResult = null;
    state.filters.verifiedOnly = !state.filters.verifiedOnly;
    renderDiscover();
  }
  function fillSmartExample(text) {
    const el = document.getElementById('smart-query-input');
    if (el) el.value = text;
  }
  function clearSmartMatch() {
    state.smartResult = null;
    renderDiscover();
  }

  async function runSmartMatch() {
    const queryText = document.getElementById('smart-query-input')?.value.trim();
    if (!queryText || queryText.length < 4) {
      toast('Please describe the property you are searching for.', 'error');
      return;
    }
    try {
      if (state.user) {
        // Logged in: creates a Special Request, alerts Admin, and adds to My Requests!
        const res = await window.API.post('/requests', { queryText });
        state.smartResult = { queryText, parsedCriteria: res.parsedCriteria, matches: res.matches };
        toast(res.message, 'success');
      } else {
        // Guest: live preview matching immediately
        const res = await window.API.post('/properties/smart-search', { queryText });
        state.smartResult = { queryText, parsedCriteria: res.parsedCriteria, matches: res.matches };
        toast(`Found ${res.matches.length} smart match(es)! Sign in to send this request to Admin for follow-up.`, 'info');
      }
      renderDiscover();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleSave(id, btn) {
    if (!state.user) {
      toast('Sign in to save favorite properties.', 'info');
      return;
    }
    try {
      const res = await window.API.post(`/properties/${id}/save`);
      btn.classList.toggle('saved', res.saved);
      btn.textContent = res.saved ? '♥' : '♡';
      toast(res.saved ? 'Saved to favorites!' : 'Removed from favorites.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function openPropertyDetail(id) {
    try {
      const { property: p } = await window.API.get(`/properties/${id}`);
      const imgs = p.images?.length ? p.images : [{ url: '' }];
      const periodLabel = p.pricePeriod === 'one_time' ? 'One-time purchase' : `per ${p.pricePeriod.replace('ly', '')}`;

      openModal(
        `<div class="grid-2" style="gap:24px;align-items:start">
          <div class="detail-gallery">
            <img id="detail-main-photo" class="detail-main-img" src="${mediaUrl(imgs[0].url)}" alt="${esc(p.title)}" />
            <div class="detail-thumbs">
              ${imgs.map((img, i) => `<img class="detail-thumb ${i === 0 ? 'active' : ''}" src="${mediaUrl(img.url)}" onclick="document.getElementById('detail-main-photo').src=this.src;this.parentElement.querySelectorAll('.detail-thumb').forEach(t=>t.classList.remove('active'));this.classList.add('active')" />`).join('')}
            </div>
            <div class="privacy-shield mt-2">
              <span style="font-size:1.3rem">🛡️</span>
              <div>
                <strong>Seller Info & Exact Location Protected</strong><br>
                For your safety, the poster's personal phone/email and exact house address are hidden until an inspection is booked and confirmed through RENTPRO.
              </div>
            </div>
          </div>
          <div class="stack">
            <div class="row">
              <span class="badge badge-orange">${esc(p.intent)}</span>
              <span class="badge badge-slate">${esc(p.propertyType.replace('_', ' '))}</span>
              <span class="badge badge-white" style="border:1px solid var(--border)">${esc(p.style)}</span>
              ${p.isVerified ? '<span class="badge badge-green">✓ Field Verified</span>' : ''}
            </div>
            <h2 style="font-size:1.5rem">${esc(p.title)}</h2>
            <div class="prop-price" style="font-size:1.6rem">${money(p.price, p.currency)} <small>${esc(periodLabel)}</small></div>
            <p class="muted">📍 Approximate Area: <strong>${esc(p.location?.area)}, ${esc(p.location?.city)}, ${esc(p.location?.state)}</strong> ${p.location?.landmark ? `(${esc(p.location.landmark)})` : ''}</p>
            <p style="font-size:0.92rem;color:var(--ink-secondary);line-height:1.6">${esc(p.description)}</p>
            <div class="grid-3" style="gap:10px;background:var(--bg-subtle);padding:12px;border-radius:12px;font-size:0.84rem">
              <div><strong>${p.specs?.bedrooms || 0}</strong><br><span class="muted">Bedrooms</span></div>
              <div><strong>${p.specs?.bathrooms || 0}</strong><br><span class="muted">Bathrooms</span></div>
              <div><strong>${p.specs?.parkingSpaces || 0}</strong><br><span class="muted">Parking</span></div>
              <div><strong>${p.specs?.areaSqm || 0} sqm</strong><br><span class="muted">Size</span></div>
              <div><strong>${esc((p.specs?.furnishing || 'N/A').replace('_', ' '))}</strong><br><span class="muted">Furnishing</span></div>
              <div><strong>${esc(p.posterDisplayName)}</strong><br><span class="muted">Poster</span></div>
            </div>
            ${p.amenities?.length ? `<div class="row">${p.amenities.map((a) => `<span class="badge badge-blue">✓ ${esc(a)}</span>`).join('')}</div>` : ''}
            ${
              p.cautionFee || p.serviceCharge
                ? `<div class="muted">Caution Fee: <strong>${money(p.cautionFee)}</strong> · Service Charge: <strong>${money(p.serviceCharge)}</strong></div>`
                : ''
            }
            <div class="card" style="background:var(--bg-subtle);padding:14px">
              <strong style="font-size:0.88rem">Book Inspection / Visit</strong>
              <form class="stack mt-1" onsubmit="APP.submitBooking(event,'${p.id}')">
                <div class="grid-2">
                  <input class="input" type="date" name="scheduledDate" required min="${new Date().toISOString().slice(0, 10)}" />
                  <select class="select" name="timeSlot" required>
                    <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                    <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                    <option value="12:00 PM - 01:00 PM">12:00 PM - 01:00 PM</option>
                    <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM</option>
                    <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM</option>
                  </select>
                </div>
                <div class="grid-2">
                  <select class="select" name="visitType"><option value="physical">Physical Inspection</option><option value="virtual">Virtual Video Tour</option></select>
                  <input class="input" name="notes" placeholder="Optional note..." />
                </div>
                <div class="row">
                  <button class="btn btn-primary" style="flex:1" type="submit">📅 Book Inspection</button>
                  <button class="btn btn-outline" type="button" onclick="APP.startPropertyChat('${p.id}')">💬 Chat Poster</button>
                </div>
              </form>
            </div>
            <button class="btn btn-soft btn-sm" onclick="UI.closeModal();APP.navigate('management')">🤝 Assign RENTPRO to Manage Landlord Relationship</button>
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
      navigate('auth', 'login');
      return;
    }
    const payload = { propertyId, ...Object.fromEntries(new FormData(e.target).entries()) };
    try {
      const res = await window.API.post('/bookings', payload);
      toast(res.message, 'success');
      closeModal();
      navigate('bookings');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function startPropertyChat(propertyId) {
    if (!state.user) {
      closeModal();
      navigate('auth', 'login');
      return;
    }
    try {
      const { conversation } = await window.API.post(`/chats/property/${propertyId}`);
      state.activeConversationId = conversation._id;
      closeModal();
      navigate('chat');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 2. AUTH (LOGIN, DETAILED REGISTER, OTP) ==================== */
  function renderAuth(mode = 'login') {
    const main = document.getElementById('main-content');
    if (state.otpPending) {
      main.innerHTML = `<section class="auth-shell view-enter">
        <div class="auth-card">
          <div class="row mb-2">${logoSvg()}<span class="brand-wordmark">RENT<span>PRO</span></span></div>
          <h2>Verify Your Email OTP</h2>
          <p class="muted mt-1">We sent a 6-digit one-time verification code to <strong>${esc(state.otpPending.email)}</strong> for ${esc(state.otpPending.purpose)}.</p>
          ${state.otpPending.devOtp ? `<div class="otp-banner mt-2">🔧 <strong>DEV OTP PREVIEW:</strong> <code style="font-size:1.15rem;color:var(--brand-hover);font-weight:800">${esc(state.otpPending.devOtp)}</code></div>` : ''}
          <form class="stack mt-3" onsubmit="APP.submitOtp(event)">
            <div class="field">
              <label>6-Digit Verification Code</label>
              <input class="input otp-code-input" name="code" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" placeholder="000000" required autofocus />
            </div>
            <button class="btn btn-primary btn-lg" type="submit">Verify & Continue</button>
            <div class="between">
              <button class="btn btn-outline btn-sm" type="button" onclick="APP.resendOtp()">Resend OTP</button>
              <button class="btn btn-outline btn-sm" type="button" onclick="APP.cancelOtp()">Use another email</button>
            </div>
          </form>
        </div>
      </section>`;
      return;
    }

    main.innerHTML = `<section class="auth-shell view-enter">
      <div class="auth-card">
        <div class="between mb-3">
          <div class="row">${logoSvg()}<span class="brand-wordmark">RENT<span>PRO</span></span></div>
          <div class="row">
            <button class="btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}" onclick="APP.renderAuth('login')">Sign In</button>
            <button class="btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}" onclick="APP.renderAuth('register')">Register</button>
          </div>
        </div>
        ${
          mode === 'login'
            ? `<h2>Welcome Back</h2>
               <p class="muted mt-1">Sign in securely with email OTP verification for persistent cross-platform access.</p>
               <form class="stack mt-3" onsubmit="APP.submitLogin(event)">
                 <div class="field"><label>Email Address</label><input class="input" type="email" name="email" required placeholder="you@example.com" /></div>
                 <div class="field"><label>Password</label><input class="input" type="password" name="password" required placeholder="••••••••" /></div>
                 <button class="btn btn-primary btn-lg" type="submit">Continue to Email OTP →</button>
               </form>
               <div class="mt-3" style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:14px;padding:12px">
                 <div class="muted" style="font-weight:700;font-size:0.75rem;margin-bottom:6px">DEMO SEED ACCOUNTS (Password: RentPro123!)</div>
                 <div class="row">
                   <button class="example-chip" onclick="APP.quickFillLogin('admin@rentpro.app')">Super Admin</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('renter@rentpro.app')">Renter</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('landlord@rentpro.app')">Verified Landlord</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('newlandlord@rentpro.app')">Unverified Landlord</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('agent@rentpro.app')">Verifying Agent</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('finance@rentpro.app')">Finance</button>
                   <button class="example-chip" onclick="APP.quickFillLogin('marketing@rentpro.app')">Marketing</button>
                 </div>
               </div>`
            : `<h2>Create Your RENTPRO Account</h2>
               <p class="muted mt-1">Register as a Renter, Buyer, Landlord, or Location-Based Verifying Agent.</p>
               <form class="stack mt-3" onsubmit="APP.submitRegister(event)">
                 <div class="grid-2">
                   <div class="field"><label>Full Name</label><input class="input" name="fullName" required /></div>
                   <div class="field"><label>Account Role</label>
                     <select class="select" name="role" onchange="document.getElementById('agent-cov-box').classList.toggle('hidden', this.value !== 'agent')">
                       <option value="renter">Renter</option>
                       <option value="buyer">Buyer</option>
                       <option value="landlord">Landlord / Lister</option>
                       <option value="agent">Field Verifying Agent</option>
                     </select>
                   </div>
                   <div class="field"><label>Email</label><input class="input" type="email" name="email" required /></div>
                   <div class="field"><label>Phone Number</label><input class="input" name="phone" required placeholder="+23480..." /></div>
                   <div class="field"><label>Password</label><input class="input" type="password" name="password" required minlength="6" /></div>
                   <div class="field"><label>Occupation</label><input class="input" name="occupation" placeholder="e.g. Architect" /></div>
                   <div class="field"><label>State</label><input class="input" name="state" required placeholder="e.g. Lagos" /></div>
                   <div class="field"><label>City / Area</label><input class="input" name="city" required placeholder="e.g. Lekki" /></div>
                 </div>
                 <div class="field"><label>Neighborhood / Street Area</label><input class="input" name="area" placeholder="e.g. Ajah" /></div>
                 <div id="agent-cov-box" class="hidden card" style="padding:14px;background:var(--brand-soft);border-color:var(--brand-border)">
                   <strong>Verifying Agent Coverage Area</strong>
                   <p class="muted">Admin dispatches verification jobs based on the areas you list here.</p>
                   <div class="grid-2 mt-2">
                     <div class="field"><label>States Covered (comma sep)</label><input class="input" name="coverageStates" placeholder="Lagos, Ogun" /></div>
                     <div class="field"><label>Cities / Areas Covered</label><input class="input" name="coverageAreas" placeholder="Lekki, Ajah, Ikate, VI" /></div>
                   </div>
                 </div>
                 <button class="btn btn-primary btn-lg" type="submit">Create Account & Send Email OTP →</button>
               </form>`
        }
      </div>
    </section>`;
  }

  function quickFillLogin(email) {
    const eInput = document.querySelector('input[name="email"]');
    const pInput = document.querySelector('input[name="password"]');
    if (eInput && pInput) {
      eInput.value = email;
      pInput.value = 'RentPro123!';
    }
  }

  async function submitLogin(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await window.API.post('/auth/login', payload);
      state.otpPending = { email: res.email, purpose: res.purpose, devOtp: res.devOtp };
      toast(res.message, 'success');
      renderAuth();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function submitRegister(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await window.API.post('/auth/register', payload);
      state.otpPending = { email: res.email, purpose: res.purpose, devOtp: res.devOtp };
      toast(res.message, 'success');
      renderAuth();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function submitOtp(e) {
    e.preventDefault();
    const code = new FormData(e.target).get('code');
    try {
      const res = await window.API.post('/auth/verify-otp', {
        email: state.otpPending.email,
        purpose: state.otpPending.purpose,
        code,
        device: 'web',
      });
      window.API.storage.setTokens(res.accessToken, res.refreshToken);
      window.API.storage.setUser(res.user);
      state.user = res.user;
      state.otpPending = null;
      toast(res.message, 'success');
      refreshNotificationsCount();
      if (['admin', 'staff'].includes(res.user.role)) navigate('admin');
      else if (res.user.role === 'agent') navigate('agent');
      else navigate('discover');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function resendOtp() {
    try {
      const res = await window.API.post('/auth/resend-otp', { email: state.otpPending.email, purpose: state.otpPending.purpose });
      state.otpPending.devOtp = res.devOtp;
      toast(res.message, 'success');
      renderAuth();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function cancelOtp() {
    state.otpPending = null;
    renderAuth('login');
  }

  async function logout() {
    await window.API.post('/auth/logout', { refreshToken: window.API.storage.getRefresh() }).catch(() => {});
    window.API.storage.clear();
    state.user = null;
    state.unreadNotifs = 0;
    toast('Signed out safely.', 'info');
    navigate('discover');
  }

  /* ==================== 3. LIST A PROPERTY (NEW vs EXISTING) ==================== */
  async function renderListProperty() {
    const main = document.getElementById('main-content');
    const isAutoVerified = Boolean(state.user.isVerifiedForAutoListing || state.user.role === 'admin');
    const { properties: myProps } = await window.API.get('/properties/mine');

    main.innerHTML = `<section class="page-wrap view-enter">
      <div class="container" style="max-width:1040px">
        <div class="between mb-3">
          <div>
            <span class="badge ${isAutoVerified ? 'badge-green' : 'badge-yellow'}">${isAutoVerified ? '✓ Verified for Instant Auto-Listing' : 'Standard Admin & Field Agent Vetting'}</span>
            <h1 style="font-size:1.9rem;margin-top:6px">List a Property</h1>
            <p class="muted">Choose whether you are listing a brand-new property or re-opening an existing previously rented property.</p>
          </div>
        </div>

        <div class="grid-2 mb-3">
          <div class="choice-card ${state.listingMode === 'new' ? 'selected' : ''}" onclick="APP.setListingMode('new')">
            <div class="choice-icon">➕</div>
            <h3>New Listing</h3>
            <p class="muted mt-1">A property that has never been listed by you before. ${isAutoVerified ? 'Your verified status publishes it instantly.' : 'Unverified accounts go through Admin vetting & location-matched agent inspection.'}</p>
          </div>
          <div class="choice-card ${state.listingMode === 'existing' ? 'selected' : ''}" onclick="APP.setListingMode('existing')">
            <div class="choice-icon">🔄</div>
            <h3>Existing Listing (${myProps.length})</h3>
            <p class="muted mt-1">Previously rented-out or listed property now open again. Click <strong>Mark as Open</strong> and it automatically displays on the main properties page for all users.</p>
          </div>
        </div>

        ${state.listingMode === 'new' ? renderNewListingForm(isAutoVerified) : ''}
        ${state.listingMode === 'existing' || !state.listingMode ? renderExistingListings(myProps) : ''}
      </div>
    </section>`;
  }

  function setListingMode(mode) {
    state.listingMode = mode;
    state.uploadedListingImages = [];
    renderListProperty();
  }

  function renderNewListingForm(isAutoVerified) {
    return `<div class="card">
      <h3>New Property Listing Form</h3>
      <p class="muted mt-1">${isAutoVerified ? 'As a verified lister, this property will go LIVE immediately.' : 'After submission, Admin assigns a verifying agent in your location to inspect and upload photo evidence.'}</p>
      <form class="stack mt-3" onsubmit="APP.submitNewProperty(event)">
        <div class="grid-2">
          <div class="field"><label>Property Title</label><input class="input" name="title" required placeholder="e.g. Ocean View 3 Bedroom Apartment" /></div>
          <div class="field"><label>Intent</label>
            <select class="select" name="intent"><option value="rent">Rent</option><option value="sale">Sale</option><option value="shortlet">Shortlet</option><option value="lease">Lease</option></select>
          </div>
          <div class="field"><label>Property Type</label>
            <select class="select" name="propertyType">
              <option value="apartment">Apartment</option><option value="house">House</option><option value="duplex">Duplex</option>
              <option value="bungalow">Bungalow</option><option value="penthouse">Penthouse</option><option value="terrace">Terrace</option>
              <option value="shop">Shop</option><option value="office">Office</option><option value="warehouse">Warehouse</option>
              <option value="land">Land</option><option value="uncompleted_house">Uncompleted House</option><option value="commercial">Commercial</option>
            </select>
          </div>
          <div class="field"><label>Architectural Style</label>
            <select class="select" name="style">
              <option value="modern">Modern</option><option value="luxury">Luxury</option><option value="waterfront">Waterfront / Ocean View</option>
              <option value="minimalist">Minimalist</option><option value="contemporary">Contemporary</option><option value="smart_home">Smart Home</option>
              <option value="classic">Classic</option><option value="standard">Standard</option>
            </select>
          </div>
          <div class="field"><label>Price (NGN)</label><input class="input" type="number" name="price" required min="100" /></div>
          <div class="field"><label>Price Period</label>
            <select class="select" name="pricePeriod"><option value="yearly">Yearly</option><option value="monthly">Monthly</option><option value="nightly">Nightly</option><option value="one_time">One-Time (Sale)</option></select>
          </div>
          <div class="field"><label>Bedrooms</label><input class="input" type="number" name="bedrooms" value="3" min="0" /></div>
          <div class="field"><label>Bathrooms</label><input class="input" type="number" name="bathrooms" value="3" min="0" /></div>
          <div class="field"><label>Size (sqm)</label><input class="input" type="number" name="areaSqm" value="160" min="0" /></div>
          <div class="field"><label>Furnishing</label>
            <select class="select" name="furnishing"><option value="unfurnished">Unfurnished</option><option value="semi_furnished">Semi-Furnished</option><option value="furnished">Furnished</option><option value="not_applicable">N/A (Land/Shop)</option></select>
          </div>
        </div>
        <div class="field"><label>Description</label><textarea class="textarea" name="description" required placeholder="Highlight unique features, views, neighborhood perks, power, water, etc."></textarea></div>
        <div class="field"><label>Amenities (comma separated)</label><input class="input" name="amenities" placeholder="ocean view, swimming pool, 24/7 power, security, gym" /></div>
        <div class="grid-3">
          <div class="field"><label>State (Public)</label><input class="input" name="state" required placeholder="Lagos" /></div>
          <div class="field"><label>City (Public)</label><input class="input" name="city" required placeholder="Lekki" /></div>
          <div class="field"><label>Approximate Area (Public)</label><input class="input" name="area" required placeholder="Ajah" /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Public Landmark</label><input class="input" name="landmark" placeholder="Near Ajah Bus Stop" /></div>
          <div class="field"><label>🔒 Exact Street Address (HIDDEN from Public!)</label><input class="input" name="exactAddress" placeholder="Plot 12, Private Street — only Admin & Verifying Agent see this" /></div>
        </div>
        <div class="field">
          <label>Property Photos (Upload to Cloudinary)</label>
          <input class="input" type="file" multiple accept="image/*" onchange="APP.uploadListingPhotos(event)" />
          <div id="uploaded-thumbs" class="row mt-2"></div>
        </div>
        <label style="display:flex;align-items:center;gap:10px;background:var(--brand-soft);padding:12px 14px;border-radius:12px;border:1px solid var(--brand-border);cursor:pointer">
          <input type="checkbox" name="assignRentProManager" />
          <span><strong>Assign RENTPRO as Property Manager</strong> — Let our team handle tenant screening, rent collection, and maintenance.</span>
        </label>
        <button class="btn btn-primary btn-lg" type="submit">${isAutoVerified ? 'Publish Property LIVE →' : 'Submit for Admin Vetting →'}</button>
      </form>
    </div>`;
  }

  async function uploadListingPhotos(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    try {
      toast('Uploading photos...', 'info');
      const res = await window.API.upload('/properties/upload-images', fd);
      state.uploadedListingImages.push(...res.images);
      const wrap = document.getElementById('uploaded-thumbs');
      if (wrap) {
        wrap.innerHTML = state.uploadedListingImages
          .map((img) => `<img src="${mediaUrl(img.url)}" style="width:82px;height:62px;object-fit:cover;border-radius:8px;border:1px solid var(--border)" />`)
          .join('');
      }
      toast(`${res.images.length} photo(s) uploaded!`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function submitNewProperty(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      title: fd.get('title'),
      description: fd.get('description'),
      intent: fd.get('intent'),
      propertyType: fd.get('propertyType'),
      style: fd.get('style'),
      price: Number(fd.get('price')),
      pricePeriod: fd.get('pricePeriod'),
      specs: {
        bedrooms: Number(fd.get('bedrooms') || 0),
        bathrooms: Number(fd.get('bathrooms') || 0),
        areaSqm: Number(fd.get('areaSqm') || 0),
        furnishing: fd.get('furnishing'),
      },
      amenities: fd.get('amenities'),
      location: { state: fd.get('state'), city: fd.get('city'), area: fd.get('area'), landmark: fd.get('landmark') },
      privateDetails: { exactAddress: fd.get('exactAddress') },
      images: state.uploadedListingImages.length
        ? state.uploadedListingImages
        : [{ url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80' }],
      assignRentProManager: Boolean(fd.get('assignRentProManager')),
    };
    try {
      const res = await window.API.post('/properties', payload);
      toast(res.message, 'success');
      state.listingMode = 'existing';
      renderListProperty();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function renderExistingListings(myProps) {
    return `<div class="card">
      <h3>Your Existing Listings (${myProps.length})</h3>
      <p class="muted mt-1">Re-open previously rented-out properties with one click, or update & resubmit rejected listings.</p>
      <div class="stack mt-3">
        ${
          !myProps.length
            ? `<p class="muted">You haven't listed any properties yet. Click "New Listing" above to create your first one!</p>`
            : myProps
                .map(
                  (p) => `<div class="card" style="padding:16px;background:var(--bg-subtle)">
                    <div class="between">
                      <div class="row">
                        <img src="${mediaUrl(p.images?.[0]?.url)}" style="width:90px;height:68px;object-fit:cover;border-radius:10px" />
                        <div>
                          <strong>${esc(p.title)}</strong>
                          <div class="muted">${money(p.price)} · ${esc(p.location?.area)}, ${esc(p.location?.city)}</div>
                          <div class="mt-1">${statusBadge(p.status)} ${p.isVerified ? '<span class="badge badge-green">✓ Verified</span>' : ''}</div>
                        </div>
                      </div>
                      <div class="row">
                        ${
                          ['rented_out', 'closed', 'sold'].includes(p.status)
                            ? `<button class="btn btn-primary btn-sm" onclick="APP.reopenListing('${p.id}')">Mark as Open (Go Live)</button>`
                            : ''
                        }
                        ${
                          p.status === 'live'
                            ? `<button class="btn btn-outline btn-sm" onclick="APP.markListingStatus('${p.id}','rented_out')">Mark Rented Out</button>`
                            : ''
                        }
                        ${
                          p.status === 'rejected'
                            ? `<button class="btn btn-primary btn-sm" onclick="APP.openResubmitModal('${p.id}','${esc(p.title)}','${esc(p.description)}',${p.price})">Fix & Resubmit</button>`
                            : ''
                        }
                      </div>
                    </div>
                    ${
                      p.status === 'rejected'
                        ? `<div class="mt-2" style="background:var(--danger-soft);border:1px solid #fecaca;padding:10px 12px;border-radius:10px;font-size:0.85rem">
                            <strong>Admin Feedback:</strong> ${esc(p.adminRejectionReason)}
                            ${p.adminRejectionFixes?.length ? `<ul style="margin:6px 0 0 18px">${p.adminRejectionFixes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
                          </div>`
                        : ''
                    }
                  </div>`
                )
                .join('')
        }
      </div>
    </div>`;
  }

  async function reopenListing(id) {
    try {
      const res = await window.API.post(`/properties/${id}/reopen`, {});
      toast(res.message, 'success');
      renderListProperty();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function markListingStatus(id, status) {
    try {
      const res = await window.API.patch(`/properties/${id}/status`, { status });
      toast(res.message, 'success');
      renderListProperty();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openResubmitModal(id, title, description, price) {
    openModal(`
      <h2>Fix & Resubmit Listing</h2>
      <form class="stack mt-2" onsubmit="APP.submitResubmit(event,'${id}')">
        <div class="field"><label>Title</label><input class="input" name="title" value="${esc(title)}" required /></div>
        <div class="field"><label>Price</label><input class="input" type="number" name="price" value="${price}" required /></div>
        <div class="field"><label>Updated Description</label><textarea class="textarea" name="description" required>${esc(description)}</textarea></div>
        <button class="btn btn-primary" type="submit">Resubmit for Verification</button>
      </form>
    `);
  }

  async function submitResubmit(e, id) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.price = Number(payload.price);
    try {
      const res = await window.API.put(`/properties/${id}/resubmit`, payload);
      toast(res.message, 'success');
      closeModal();
      renderListProperty();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 4. BOOKINGS HUB ==================== */
  async function renderBookings() {
    const { asRequester, asLister } = await window.API.get('/bookings/mine');
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <h1 style="font-size:1.85rem">Bookings & Inspections</h1>
      <p class="muted mb-3">Schedule, confirm, reschedule, or complete property inspections — coordinated by both listers and RENTPRO.</p>
      <div class="grid-2">
        <div class="card">
          <h3>My Scheduled Inspections (${asRequester.length})</h3>
          <div class="stack mt-2">
            ${asRequester
              .map(
                (b) => `<div style="border:1px solid var(--border);border-radius:12px;padding:12px">
                  <div class="between"><strong>${esc(b.property?.title || 'Property')}</strong>${statusBadge(b.status)}</div>
                  <div class="muted mt-1">📅 ${esc(b.scheduledDate)} · ${esc(b.timeSlot)} (${esc(b.visitType)})</div>
                  <div class="row mt-2">
                    ${b.status !== 'cancelled' && b.status !== 'completed' ? `<button class="btn btn-outline btn-sm" onclick="APP.updateBooking('${b._id}','cancelled')">Cancel</button>` : ''}
                  </div>
                </div>`
              )
              .join('') || '<p class="muted">No scheduled inspections yet.</p>'}
          </div>
        </div>
        <div class="card">
          <h3>Incoming Requests on My Properties (${asLister.length})</h3>
          <div class="stack mt-2">
            ${asLister
              .map(
                (b) => `<div style="border:1px solid var(--border);border-radius:12px;padding:12px">
                  <div class="between"><strong>${esc(b.property?.title || 'Property')}</strong>${statusBadge(b.status)}</div>
                  <div class="muted mt-1">📅 ${esc(b.scheduledDate)} · ${esc(b.timeSlot)} · ${esc(b.visitType)}</div>
                  <p class="muted mt-1">${esc(b.notes || '')}</p>
                  <div class="row mt-2">
                    <button class="btn btn-success btn-sm" onclick="APP.updateBooking('${b._id}','confirmed')">Confirm</button>
                    <button class="btn btn-soft btn-sm" onclick="APP.updateBooking('${b._id}','completed')">Complete</button>
                    <button class="btn btn-outline btn-sm" onclick="APP.updateBooking('${b._id}','cancelled')">Decline</button>
                  </div>
                </div>`
              )
              .join('') || '<p class="muted">No incoming inspection requests.</p>'}
          </div>
        </div>
      </div>
    </div></section>`;
  }

  async function updateBooking(id, status) {
    try {
      await window.API.patch(`/bookings/${id}`, { status, note: `Updated to ${status}` });
      toast(`Booking ${status}`, 'success');
      renderBookings();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 5. SPECIAL REQUESTS & FOLLOW-UP ==================== */
  async function renderRequests() {
    const { requests } = await window.API.get('/requests/mine');
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="between mb-3">
        <div>
          <h1 style="font-size:1.85rem">My Special Property Requests</h1>
          <p class="muted">Follow up directly with RENTPRO Admin on your natural-language property requests.</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="APP.navigate('discover')">+ New Smart Request</button>
      </div>
      <div class="stack">
        ${requests
          .map(
            (r) => `<div class="card">
              <div class="between">
                <div>
                  <h3>"${esc(r.queryText)}"</h3>
                  <div class="row mt-1">
                    ${(r.parsedCriteria?.locations || []).map((l) => `<span class="badge badge-orange">📍 ${esc(l)}</span>`).join('')}
                    ${(r.parsedCriteria?.amenities || []).map((a) => `<span class="badge badge-blue">✓ ${esc(a)}</span>`).join('')}
                    <span class="badge badge-slate">${r.matchCount} auto-match(es)</span>
                  </div>
                </div>
                ${statusBadge(r.status)}
              </div>
              <div class="stack mt-3" style="background:var(--bg-subtle);padding:12px;border-radius:12px">
                ${(r.followUps || [])
                  .map(
                    (f) => `<div style="font-size:0.86rem">
                      <strong style="color:${f.senderRole === 'admin' || f.senderRole === 'staff' ? 'var(--brand-hover)' : 'var(--ink)'}">${esc(f.senderName)}:</strong>
                      ${esc(f.message)} <span class="muted">· ${timeAgo(f.at)}</span>
                    </div>`
                  )
                  .join('')}
              </div>
              <form class="row mt-2" onsubmit="APP.sendRequestFollowup(event,'${r._id}')">
                <input class="input" style="flex:1" name="message" placeholder="Reply to RENTPRO Admin about this request..." required />
                <button class="btn btn-primary btn-sm" type="submit">Send Follow-Up</button>
              </form>
            </div>`
          )
          .join('') || '<div class="card"><p class="muted">You have no special requests yet. Use the Smart Property Matcher on the Discover page!</p></div>'}
      </div>
    </div></section>`;
  }

  async function sendRequestFollowup(e, id) {
    e.preventDefault();
    const message = new FormData(e.target).get('message');
    try {
      await window.API.post(`/requests/${id}/followup`, { message });
      toast('Follow-up sent to Admin!', 'success');
      renderRequests();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 6. ANONYMIZED CHAT ==================== */
  async function renderChat() {
    const { conversations } = await window.API.get('/chats');
    if (!state.activeConversationId && conversations.length) {
      state.activeConversationId = conversations[0]._id;
    }

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <h1 style="font-size:1.85rem" class="mb-2">Protected Messages</h1>
      <p class="muted mb-3">Phone numbers & emails are automatically masked in property inquiries to protect both parties until inspection approval.</p>
      <div class="chat-shell">
        <div class="chat-list">
          ${
            conversations.length
              ? conversations
                  .map(
                    (c) => `<div class="chat-item ${state.activeConversationId === c._id ? 'active' : ''}" onclick="APP.selectConversation('${c._id}')">
                      <strong style="font-size:0.88rem">${esc(c.subject || c.property?.title || 'Inquiry')}</strong>
                      <div class="muted mt-1" style="font-size:0.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.lastMessageText || '')}</div>
                    </div>`
                  )
                  .join('')
              : `<div style="padding:20px" class="muted">No conversations yet. Click "Chat Poster" on any property!</div>`
          }
        </div>
        <div class="chat-pane" id="chat-pane">
          <div style="padding:24px" class="muted">Select a conversation to view messages.</div>
        </div>
      </div>
    </div></section>`;

    if (state.activeConversationId) {
      await loadConversationMessages(state.activeConversationId);
    }
  }

  async function selectConversation(id) {
    state.activeConversationId = id;
    renderChat();
  }

  async function loadConversationMessages(id) {
    const { conversation, messages } = await window.API.get(`/chats/${id}/messages`);
    const pane = document.getElementById('chat-pane');
    if (!pane) return;
    pane.innerHTML = `
      <div style="padding:14px 16px;border-bottom:1px solid var(--border)">
        <strong>${esc(conversation.subject || 'Conversation')}</strong>
        ${conversation.hideIdentities ? '<span class="badge badge-orange" style="margin-left:8px">Identity Protected</span>' : ''}
      </div>
      <div class="chat-messages" id="chat-scroll">
        ${messages
          .map(
            (m) => `<div class="msg-bubble ${m.isMine ? 'mine' : ''}">
              <div class="msg-meta">${esc(m.senderAlias)} · ${timeAgo(m.createdAt)}</div>
              <div>${esc(m.body)}</div>
            </div>`
          )
          .join('') || '<p class="muted">Say hello to start the inquiry!</p>'}
      </div>
      <form class="chat-input-bar" onsubmit="APP.sendChatMessage(event,'${id}')">
        <input class="input" name="body" placeholder="Write a message (phone/email auto-hidden for safety)..." required />
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
    `;
    const scroll = document.getElementById('chat-scroll');
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }

  async function sendChatMessage(e, convId) {
    e.preventDefault();
    const input = e.target.body;
    const body = input.value.trim();
    if (!body) return;
    try {
      const res = await window.API.post(`/chats/${convId}/messages`, { body });
      if (res.warning) toast(res.warning, 'info');
      input.value = '';
      await loadConversationMessages(convId);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 7. PROPERTY & RELATIONSHIP MANAGEMENT ==================== */
  async function renderManagement() {
    let myMandates = [];
    if (state.user) {
      const res = await window.API.get('/management/mine');
      myMandates = res.mandates || [];
    }
    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="mb-3">
        <span class="badge badge-orange">End-to-End Concierge</span>
        <h1 style="font-size:1.9rem;margin-top:6px">RENTPRO Property & Relationship Management</h1>
        <p class="muted">Landlords can assign us to manage their property. Renters can assign us to professionally manage their relationship with their landlord.</p>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🏠 For Landlords — Manage My Property</h3>
          <p class="muted mt-1">Tenant vetting, rent collection, maintenance oversight, and quarterly reporting.</p>
          <form class="stack mt-2" onsubmit="APP.submitMandate(event,'landlord_property_management')">
            <div class="field"><label>Management Plan</label>
              <select class="select" name="plan">
                <option value="full_management">Full Property Management (10%)</option>
                <option value="rent_collection">Rent Collection & Reminders</option>
                <option value="maintenance_only">Maintenance Coordination</option>
                <option value="tenant_vetting">Tenant Screening & Vetting</option>
              </select>
            </div>
            <div class="field"><label>Property Summary / Address</label><input class="input" name="externalPropertySummary" required placeholder="e.g. 3 Bedroom Flat, Lekki Phase 1" /></div>
            <div class="field"><label>Instructions / Notes</label><textarea class="textarea" name="notes" placeholder="Tell us how you'd like us to manage your property..."></textarea></div>
            <button class="btn btn-primary" type="submit">Assign RENTPRO as Property Manager</button>
          </form>
        </div>
        <div class="card">
          <h3>🤝 For Renters — Manage Landlord Relationship</h3>
          <p class="muted mt-1">Neutral mediation, renewal negotiations, maintenance escalation, and lease documentation.</p>
          <form class="stack mt-2" onsubmit="APP.submitMandate(event,'renter_landlord_relations')">
            <div class="field"><label>Support Plan</label>
              <select class="select" name="plan">
                <option value="mediation_and_relations">Full Landlord-Renter Relations (5%)</option>
                <option value="renewal_negotiation">Rent Renewal Negotiation</option>
                <option value="maintenance_only">Maintenance Escalation Desk</option>
              </select>
            </div>
            <div class="field"><label>Current Property Summary</label><input class="input" name="externalPropertySummary" required placeholder="e.g. 2 Bed Apartment, Yaba" /></div>
            <div class="field"><label>Landlord Context / Notes</label><textarea class="textarea" name="notes" placeholder="Describe what you'd like RENTPRO to handle with your landlord..."></textarea></div>
            <button class="btn btn-dark" type="submit">Assign RENTPRO to Represent Me</button>
          </form>
        </div>
      </div>

      ${
        myMandates.length
          ? `<div class="card mt-3">
              <h3>My Active Management Mandates (${myMandates.length})</h3>
              <div class="stack mt-2">
                ${myMandates
                  .map(
                    (m) => `<div class="between" style="border:1px solid var(--border);border-radius:12px;padding:12px">
                      <div>
                        <strong>${esc(m.mandateType === 'landlord_property_management' ? 'Property Management' : 'Landlord Relations')} · ${esc(m.plan.replace(/_/g, ' '))}</strong>
                        <div class="muted">${esc(m.property?.title || m.externalPropertySummary)}</div>
                      </div>
                      ${statusBadge(m.status)}
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </div></section>`;
  }

  async function submitMandate(e, mandateType) {
    e.preventDefault();
    if (!requireLogin()) return;
    const payload = { mandateType, ...Object.fromEntries(new FormData(e.target).entries()) };
    try {
      const res = await window.API.post('/management', payload);
      toast(res.message, 'success');
      renderManagement();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 8. VERIFYING AGENT HUB & WALLET ==================== */
  async function renderAgentHub() {
    const [{ pendingOffers, activeJobs, completedJobs }, { wallet, transactions, withdrawals }] = await Promise.all([
      window.API.get('/verifications/agent/jobs'),
      window.API.get('/wallet/me'),
    ]);

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container">
      <div class="between mb-3">
        <div>
          <span class="badge badge-orange">Field Verification Ops</span>
          <h1 style="font-size:1.85rem;margin-top:6px">Verifying Agent Hub & Wallet</h1>
          <p class="muted">Accept location-matched inspection offers, upload photo evidence, earn credits, and withdraw anytime.</p>
        </div>
        <button class="btn btn-primary" onclick="APP.openWithdrawModal(${wallet.balance})">💸 Withdraw Funds</button>
      </div>

      <div class="grid-4 mb-3">
        <div class="kpi-card orange"><div class="kpi-label">Available Balance</div><div class="kpi-value">${money(wallet.balance, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pending Payout</div><div class="kpi-value">${money(wallet.pendingWithdrawal, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Earned</div><div class="kpi-value">${money(wallet.totalEarned, wallet.currency)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Withdrawn</div><div class="kpi-value">${money(wallet.totalWithdrawn, wallet.currency)}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Incoming Verification Offers (${pendingOffers.length})</h3>
          <p class="muted mt-1">If declined, the job remains pending until another agent accepts it.</p>
          <div class="stack mt-2">
            ${pendingOffers
              .map(
                (j) => `<div style="border:1.5px solid var(--brand-border);background:var(--brand-soft);border-radius:14px;padding:14px">
                  <div class="between"><strong>${esc(j.property?.title)}</strong><span class="badge badge-orange">${money(j.feeAmount, j.currency)}</span></div>
                  <div class="muted mt-1">📍 ${esc(j.targetLocation?.area)}, ${esc(j.targetLocation?.city)}, ${esc(j.targetLocation?.state)}</div>
                  <div class="row mt-2">
                    <button class="btn btn-success btn-sm" onclick="APP.acceptJob('${j._id}')">Accept Job</button>
                    <button class="btn btn-outline btn-sm" onclick="APP.declineJob('${j._id}')">Decline</button>
                  </div>
                </div>`
              )
              .join('') || '<p class="muted">No new pending offers in your coverage area right now.</p>'}
          </div>
        </div>

        <div class="card">
          <h3>My Accepted Jobs (${activeJobs.length})</h3>
          <div class="stack mt-2">
            ${activeJobs
              .map(
                (j) => `<div style="border:1px solid var(--border);border-radius:14px;padding:14px">
                  <div class="between"><strong>${esc(j.property?.title)}</strong>${statusBadge(j.status)}</div>
                  <div class="muted mt-1">📍 Exact Address: <strong>${esc(j.targetLocation?.exactAddressForAgent || j.targetLocation?.area)}</strong></div>
                  <div class="muted">Fee: <strong>${money(j.feeAmount, j.currency)}</strong></div>
                  ${
                    j.status === 'assigned'
                      ? `<button class="btn btn-primary btn-sm mt-2" onclick="APP.openEvidenceModal('${j._id}','${esc(j.property?.title)}')">📸 Upload Evidence & Submit Report</button>`
                      : '<span class="badge badge-blue mt-2">Awaiting Admin Final Approval</span>'
                  }
                </div>`
              )
              .join('') || '<p class="muted">No active assigned jobs.</p>'}
          </div>
        </div>
      </div>

      <div class="grid-2 mt-3">
        <div class="card">
          <h3>Withdrawal Requests (${withdrawals.length})</h3>
          <div class="stack mt-2">
            ${withdrawals
              .map(
                (w) => `<div class="between" style="border:1px solid var(--border);border-radius:12px;padding:12px">
                  <div>
                    <strong>${money(w.amount, w.currency)}</strong> · ${esc(w.bankDetails?.bankName)} (${esc(w.bankDetails?.accountNumber)})
                    ${w.declineReason ? `<div class="muted" style="color:var(--danger)">Declined reason: ${esc(w.declineReason)}</div>` : ''}
                  </div>
                  ${statusBadge(w.status)}
                </div>`
              )
              .join('') || '<p class="muted">No withdrawal history yet.</p>'}
          </div>
        </div>
        <div class="card">
          <h3>Completed Inspections & Wallet Ledger</h3>
          <div class="stack mt-2">
            ${transactions
              .slice(0, 8)
              .map(
                (t) => `<div class="between" style="font-size:0.86rem;border-bottom:1px solid var(--border);padding-bottom:8px">
                  <div><strong>${esc(t.description)}</strong><br><span class="muted">${esc(t.reference)}</span></div>
                  <strong style="color:${t.direction === 'credit' ? 'var(--success)' : 'var(--danger)'}">${t.direction === 'credit' ? '+' : '-'}${money(t.amount, t.currency)}</strong>
                </div>`
              )
              .join('') || '<p class="muted">No transactions yet.</p>'}
          </div>
          ${completedJobs.length ? `<div class="muted mt-2">Completed verified inspections: <strong>${completedJobs.length}</strong></div>` : ''}
        </div>
      </div>
    </div></section>`;
  }

  async function acceptJob(id) {
    try {
      const res = await window.API.post(`/verifications/agent/${id}/accept`);
      toast(res.message, 'success');
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }
  async function declineJob(id) {
    try {
      const res = await window.API.post(`/verifications/agent/${id}/decline`, { reason: 'Schedule conflict' });
      toast(res.message, 'info');
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openEvidenceModal(jobId, title) {
    openModal(`
      <h2>Submit Verification Evidence Report</h2>
      <p class="muted mt-1">Property: <strong>${esc(title)}</strong></p>
      <form class="stack mt-2" onsubmit="APP.submitEvidenceReport(event,'${jobId}')">
        <div class="field"><label>Upload Picture Evidence (Proof of Visit — Required)</label><input class="input" type="file" name="evidence" multiple accept="image/*" required /></div>
        <div class="grid-2">
          <div class="field"><label>Does Property Match What User Listed?</label>
            <select class="select" name="matchesListing"><option value="true">Yes — Matches Listing</option><option value="false">No — Discrepancies Found</option></select>
          </div>
          <div class="field"><label>Condition Rating (1-5)</label>
            <select class="select" name="conditionRating"><option value="5">5 - Excellent</option><option value="4" selected>4 - Good</option><option value="3">3 - Fair</option><option value="2">2 - Needs Work</option><option value="1">1 - Poor</option></select>
          </div>
        </div>
        <div class="field"><label>GPS / Timestamp Note</label><input class="input" name="gpsNote" placeholder="e.g. Verified on-site 11:30 AM" /></div>
        <div class="field"><label>Agent Inspection Notes</label><textarea class="textarea" name="agentNotes" placeholder="Confirm room count, amenities, surroundings, and any issues..."></textarea></div>
        <button class="btn btn-primary" type="submit">Submit Evidence to Admin →</button>
      </form>
    `);
  }

  async function submitEvidenceReport(e, jobId) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await window.API.upload(`/verifications/agent/${jobId}/report`, fd);
      toast(res.message, 'success');
      closeModal();
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openWithdrawModal(balance) {
    openModal(`
      <h2>Request Wallet Withdrawal</h2>
      <p class="muted mt-1">Available balance: <strong>${money(balance)}</strong></p>
      <form class="stack mt-2" onsubmit="APP.submitWithdraw(event)">
        <div class="field"><label>Amount</label><input class="input" type="number" name="amount" min="100" max="${balance}" required /></div>
        <div class="field"><label>Bank Name</label><input class="input" name="bankName" required placeholder="e.g. GTBank" /></div>
        <div class="field"><label>Account Number</label><input class="input" name="accountNumber" required placeholder="0123456789" /></div>
        <div class="field"><label>Account Name</label><input class="input" name="accountName" required value="${esc(state.user?.fullName || '')}" /></div>
        <button class="btn btn-primary" type="submit">Initiate Withdrawal</button>
      </form>
    `, { size: 'narrow' });
  }

  async function submitWithdraw(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await window.API.post('/wallet/withdraw', payload);
      toast(res.message, 'success');
      closeModal();
      renderAgentHub();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== 9. PROFILE & TARGETED SURVEYS ==================== */
  async function renderProfile() {
    const [{ user }, { surveys }] = await Promise.all([
      window.API.get('/auth/me'),
      window.API.get('/marketing/surveys/available'),
    ]);
    state.user = user;
    window.API.storage.setUser(user);

    document.getElementById('main-content').innerHTML = `<section class="page-wrap view-enter"><div class="container" style="max-width:960px">
      <div class="between mb-3">
        <div class="row">
          <div class="avatar" style="width:54px;height:54px;font-size:1.25rem">${esc(initials(user.fullName))}</div>
          <div>
            <h1 style="font-size:1.65rem">${esc(user.fullName)}</h1>
            <div class="row"><span class="badge badge-orange">${esc(user.role)}</span>${user.emailVerified ? '<span class="badge badge-green">✓ Email Verified</span>' : ''}${user.isVerifiedForAutoListing ? '<span class="badge badge-blue">✓ Auto-List Trusted</span>' : ''}</div>
          </div>
        </div>
        <button class="btn btn-danger btn-sm" onclick="APP.logout()">Sign Out</button>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Account Information</h3>
          <div class="stack mt-2" style="font-size:0.9rem">
            <div class="between"><span class="muted">Email</span><strong>${esc(user.email)}</strong></div>
            <div class="between"><span class="muted">Phone</span><strong>${esc(user.phone)}</strong></div>
            <div class="between"><span class="muted">Location</span><strong>${esc(user.location?.area || '')} ${esc(user.location?.city || '')}, ${esc(user.location?.state || '')}</strong></div>
            <div class="between"><span class="muted">Status</span>${statusBadge(user.status)}</div>
          </div>
        </div>
        <div class="card">
          <h3>Targeted Surveys (${surveys.length})</h3>
          <div class="stack mt-2">
            ${surveys
              .map(
                (s) => `<div style="border:1px solid var(--border);border-radius:12px;padding:12px">
                  <strong>${esc(s.title)}</strong>
                  <p class="muted mt-1">${esc(s.description)}</p>
                  ${
                    s.alreadySubmitted
                      ? '<span class="badge badge-green mt-2">✓ Submitted</span>'
                      : `<button class="btn btn-soft btn-sm mt-2" onclick='APP.openSurveyAnswer(${JSON.stringify(s).replace(/'/g, "&#39;")})'>Take Quick Survey</button>`
                  }
                </div>`
              )
              .join('') || '<p class="muted">No active surveys for you right now.</p>'}
          </div>
        </div>
      </div>
    </div></section>`;
  }

  function openSurveyAnswer(survey) {
    openModal(`
      <h2>${esc(survey.title)}</h2>
      <p class="muted mt-1">${esc(survey.description)}</p>
      <form class="stack mt-3" onsubmit="APP.submitSurveyAnswer(event,'${survey._id}')">
        ${survey.questions
          .map(
            (q) => `<div class="field"><label>${esc(q.text)}</label>
              ${
                q.type === 'text'
                  ? `<input class="input" name="${q.questionId}" required />`
                  : `<select class="select" name="${q.questionId}" required>${(q.options || []).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`
              }
            </div>`
          )
          .join('')}
        <button class="btn btn-primary" type="submit">Submit Feedback</button>
      </form>
    `, { size: 'narrow' });
  }

  async function submitSurveyAnswer(e, id) {
    e.preventDefault();
    const answers = Array.from(new FormData(e.target).entries()).map(([questionId, value]) => ({ questionId, value }));
    try {
      const res = await window.API.post(`/marketing/surveys/${id}/respond`, { answers });
      toast(res.message, 'success');
      closeModal();
      renderProfile();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== NOTIFICATIONS DRAWER ==================== */
  async function refreshNotificationsCount() {
    if (!state.user) return;
    try {
      const { unreadCount } = await window.API.get('/admin/notifications');
      state.unreadNotifs = unreadCount || 0;
      renderNavbar();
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
    drawer.innerHTML = `
      <div style="padding:18px;border-bottom:1px solid var(--border)" class="between">
        <h3>Notifications</h3>
        <div class="row">
          <button class="btn btn-outline btn-sm" onclick="APP.markAllRead()">Read all</button>
          <button class="icon-btn" onclick="APP.closeNotifications()">✕</button>
        </div>
      </div>
      <div style="padding:14px;overflow-y:auto;flex:1" class="stack">
        ${notifications
          .map(
            (n) => `<div style="padding:12px;border-radius:12px;border:1px solid ${n.isRead ? 'var(--border)' : 'var(--brand-border)'};background:${n.isRead ? '#fff' : 'var(--brand-soft)'}">
              <div class="between"><strong style="font-size:0.86rem">${esc(n.title)}</strong><span class="muted" style="font-size:0.74rem">${timeAgo(n.createdAt)}</span></div>
              <p class="muted mt-1" style="font-size:0.82rem">${esc(n.message)}</p>
            </div>`
          )
          .join('') || '<p class="muted">You are all caught up!</p>'}
      </div>
    `;
  }

  function closeNotifications() {
    document.getElementById('notif-drawer').classList.remove('open');
    document.getElementById('drawer-backdrop').classList.add('hidden');
  }

  async function markAllRead() {
    await window.API.post('/admin/notifications/read-all');
    state.unreadNotifs = 0;
    renderNavbar();
    openNotifications();
  }

  async function bootstrap() {
    renderNavbar();
    renderFooter();
    // Restore persistent session across page reloads
    if (window.API.storage.getAccess() || window.API.storage.getRefresh()) {
      try {
        const { user } = await window.API.get('/auth/me');
        state.user = user;
        window.API.storage.setUser(user);
        refreshNotificationsCount();
      } catch {
        const refreshed = await window.API.tryRefresh();
        if (refreshed) {
          state.user = window.API.storage.getUser();
          refreshNotificationsCount();
        } else {
          state.user = null;
        }
      }
      renderNavbar();
    }
    await renderDiscover();
  }

  window.APP = {
    state,
    navigate,
    renderAuth,
    applyFilters,
    quickType,
    quickIntent,
    toggleVerifiedFilter,
    fillSmartExample,
    clearSmartMatch,
    runSmartMatch,
    toggleSave,
    openPropertyDetail,
    submitBooking,
    startPropertyChat,
    handleAdClick,
    quickFillLogin,
    submitLogin,
    submitRegister,
    submitOtp,
    resendOtp,
    cancelOtp,
    logout,
    setListingMode,
    uploadListingPhotos,
    submitNewProperty,
    reopenListing,
    markListingStatus,
    openResubmitModal,
    submitResubmit,
    updateBooking,
    sendRequestFollowup,
    selectConversation,
    sendChatMessage,
    submitMandate,
    acceptJob,
    declineJob,
    openEvidenceModal,
    submitEvidenceReport,
    openWithdrawModal,
    submitWithdraw,
    openSurveyAnswer,
    submitSurveyAnswer,
    openNotifications,
    closeNotifications,
    markAllRead,
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
