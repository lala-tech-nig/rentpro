(function () {
  const { esc, icon, logoSvg, money, mediaUrl, statusBadge, initials, applyDeptTheme, toast, openModal, closeModal, emptyState } = window.UI;

  const DEPT_NAVS = {
    executive: [
      { key: 'overview', label: 'Executive Overview', icon: 'chart' },
      { key: 'departments', label: 'All Departments', icon: 'grid' },
      { key: 'users', label: 'Users & Staff', icon: 'users' },
      { key: 'verifications', label: 'Verification Queue', icon: 'checkShield' },
      { key: 'bookings', label: 'Bookings', icon: 'calendar' },
      { key: 'requests', label: 'Special Requests', icon: 'spark' },
      { key: 'finance', label: 'Finance & Payouts', icon: 'wallet' },
      { key: 'marketing', label: 'Marketing & Ads', icon: 'megaphone' },
      { key: 'management', label: 'Property Mgmt', icon: 'building' },
      { key: 'charter', label: 'Dept Charter', icon: 'clipboard' },
    ],
    finance: [
      { key: 'finance', label: 'Treasury Overview', icon: 'wallet' },
      { key: 'withdrawals', label: 'Payout Requests', icon: 'send' },
      { key: 'ledger', label: 'Audit Ledger', icon: 'layers' },
      { key: 'tickets', label: 'Finance Tickets', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    marketing: [
      { key: 'marketing', label: 'Growth Overview', icon: 'chart' },
      { key: 'ads', label: 'Platform Ads', icon: 'megaphone' },
      { key: 'surveys', label: 'Targeted Surveys', icon: 'clipboard' },
      { key: 'email', label: 'Email Campaigns', icon: 'mail' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    verification_ops: [
      { key: 'verifications', label: 'Vetting Queue', icon: 'checkShield' },
      { key: 'jobs', label: 'Field Agent Jobs', icon: 'camera' },
      { key: 'agents', label: 'Agent Directory', icon: 'users' },
      { key: 'tickets', label: 'Ops Tickets', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    property_management: [
      { key: 'management', label: 'All Mandates', icon: 'building' },
      { key: 'landlord_mgmt', label: 'Landlord Portfolios', icon: 'key' },
      { key: 'renter_mgmt', label: 'Renter Mediation', icon: 'users' },
      { key: 'tickets', label: 'Mgmt Tickets', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    customer_support: [
      { key: 'requests', label: 'Special Requests', icon: 'spark' },
      { key: 'bookings', label: 'Booking Desk', icon: 'calendar' },
      { key: 'tickets', label: 'Support Tickets', icon: 'headphones' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    trust_legal: [
      { key: 'trust_users', label: 'KYC & Suspensions', icon: 'scale' },
      { key: 'verifications', label: 'Listing Audits', icon: 'checkShield' },
      { key: 'tickets', label: 'Compliance Tickets', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    sales_partnerships: [
      { key: 'sales_overview', label: 'Sales Pipeline', icon: 'briefcase' },
      { key: 'partners', label: 'Landlords & Buyers', icon: 'users' },
      { key: 'requests', label: 'Buyer Lead Requests', icon: 'spark' },
      { key: 'tickets', label: 'Partner Tickets', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
    product_engineering: [
      { key: 'eng_overview', label: 'System Telemetry', icon: 'cpu' },
      { key: 'scale', label: 'Scale Readiness', icon: 'layers' },
      { key: 'tickets', label: 'Engineering Backlog', icon: 'ticket' },
      { key: 'charter', label: 'Roles & Mandate', icon: 'clipboard' },
    ],
  };

  let currentDept = 'executive';
  let currentTab = 'overview';

  function hasAccess(user, deptKey) {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'staff' && user.department === 'executive') return true;
    return user.role === 'staff' && user.department === deptKey;
  }

  async function render(deptKey, tabKey) {
    const user = window.APP.state.user;
    const meta = window.PORTAL_REGISTRY[deptKey] || window.PORTAL_REGISTRY.executive;

    if (!user || !hasAccess(user, meta.key)) {
      window.APP.go(meta.loginPath);
      return;
    }

    currentDept = meta.key;
    applyDeptTheme(currentDept);
    const navItems = DEPT_NAVS[currentDept] || DEPT_NAVS.executive;
    currentTab = tabKey && navItems.some((n) => n.key === tabKey) ? tabKey : navItems[0].key;

    document.getElementById('navbar').innerHTML = '';
    document.getElementById('navbar').classList.add('hidden');
    document.getElementById('footer').innerHTML = '';
    document.getElementById('footer').classList.add('hidden');
    document.body.classList.add('mode-workspace');

    const activeLabel = navItems.find((n) => n.key === currentTab)?.label || meta.portalTitle;
    const canSwitchAll = user.role === 'admin' || user.department === 'executive';

    document.getElementById('main-content').innerHTML = `
      <div class="ws-shell view-enter">
        <div id="ws-drawer-backdrop" class="ws-drawer-backdrop" onclick="Workspaces.toggleMobileNav(false)"></div>
        <aside id="ws-sidebar" class="ws-sidebar">
          <div class="ws-brand">
            <div class="between" style="flex-wrap:nowrap">
              <button class="brand" onclick="Workspaces.switchTab('${navItems[0].key}')">
                ${logoSvg('brand-mark', meta.accent)}
                <span class="wordmark light">RENTPRO</span>
              </button>
              <button class="icon-btn ws-menu-btn" style="width:32px;height:32px;background:rgba(255,255,255,0.08);border-color:transparent;color:#fff" onclick="Workspaces.toggleMobileNav(false)" aria-label="Close menu">${icon('x')}</button>
            </div>
            <div class="ws-dept-pill">${icon(meta.icon)} ${esc(meta.shortName)}</div>
          </div>

          <div class="ws-nav-label">Pages</div>
          ${navItems
            .map(
              (n) => `<button class="ws-nav-btn ${currentTab === n.key ? 'active' : ''}" onclick="Workspaces.switchTab('${n.key}')">
                ${icon(n.icon)}<span>${esc(n.label)}</span>
              </button>`
            )
            .join('')}

          <div class="ws-sidebar-foot">
            ${canSwitchAll ? `<button class="ws-nav-btn" onclick="Workspaces.toggleMobileNav(false);Workspaces.openSwitcherModal()">${icon('switch')}<span>Switch Department</span></button>` : ''}
            <button class="ws-nav-btn" onclick="Workspaces.toggleMobileNav(false);APP.go('/')">${icon('home')}<span>View Public Site</span></button>
            <div class="ws-user-box">
              <span class="avatar dept">${esc(initials(user.fullName))}</span>
              <div style="min-width:0;flex:1">
                <strong class="truncate">${esc(user.fullName)}</strong>
                <span class="truncate">${esc(user.jobTitle || user.role)}</span>
              </div>
              <button class="icon-btn" style="width:32px;height:32px;background:rgba(255,255,255,0.08);border-color:transparent;color:#fff" title="Sign out" onclick="APP.logout()">${icon('logout')}</button>
            </div>
          </div>
        </aside>

        <div class="ws-main">
          <header class="ws-topbar">
            <div class="ws-topbar-left">
              <button class="icon-btn ws-menu-btn" onclick="Workspaces.toggleMobileNav(true)" aria-label="Open menu">${icon('menu')}</button>
              <div style="min-width:0">
                <div class="ws-breadcrumb"><span>${esc(meta.shortName)}</span> <span>/</span> <b>${esc(activeLabel)}</b></div>
                <h2 class="truncate">${esc(activeLabel)}</h2>
              </div>
            </div>
            <div class="row">
              <button class="btn btn-outline btn-sm" onclick="Workspaces.refreshCurrent()">${icon('refresh')} <span class="hide-xs">Refresh</span></button>
              <button class="icon-btn" title="Notifications" onclick="APP.openNotifications()">${icon('bell')}</button>
            </div>
          </header>
          <div class="ws-mobile-pills" aria-label="Department pages">
            ${navItems
              .map(
                (n) => `<button class="ws-mobile-pill ${currentTab === n.key ? 'active' : ''}" onclick="Workspaces.switchTab('${n.key}')">
                  ${icon(n.icon)}<span>${esc(n.label)}</span>
                </button>`
              )
              .join('')}
          </div>
          <div id="ws-body" class="ws-content stack-lg">
            <div class="skeleton" style="height:120px"></div>
            <div class="skeleton" style="height:260px"></div>
          </div>
        </div>
      </div>
    `;

    try {
      const html = await loadTabContent(currentTab);
      const body = document.getElementById('ws-body');
      if (body) body.innerHTML = html;
    } catch (err) {
      const body = document.getElementById('ws-body');
      if (body) body.innerHTML = emptyState({ iconName: 'shield', title: 'Could not load data', message: err.message });
    }
  }

  function openSwitcherModal() {
    const all = ['executive', ...window.DEPT_ORDER];
    openModal(`
      <h2>Switch Department Workspace</h2>
      <p class="muted mt-1">Executive access allows switching directly between all nine specialized department consoles.</p>
      <div class="grid-3 mt-3">
        ${all
          .map((k) => {
            const d = window.PORTAL_REGISTRY[k];
            return `<button class="card card-interactive" style="text-align:left;cursor:pointer;border-color:${k === currentDept ? d.accent : 'var(--border)'}" onclick="UI.closeModal();APP.go('${d.workspacePath}')">
              <div class="kpi-icon" style="background:${d.soft};color:${d.hover}">${icon(d.icon)}</div>
              <strong style="font-size:0.9rem">${esc(d.shortName)}</strong>
              <p class="faint mt-1">${esc(d.portalTitle)}</p>
            </button>`;
          })
          .join('')}
      </div>
    `);
  }

  async function loadTabContent(tab) {
    switch (tab) {
      case 'overview': return loadExecutiveOverview();
      case 'departments': return loadDepartmentsMatrix();
      case 'users': return loadUsersTable(true);
      case 'trust_users': return loadUsersTable(false);
      case 'verifications': return loadVerificationsView('all');
      case 'jobs': return loadVerificationsView('jobs');
      case 'agents': return loadAgentsDirectory();
      case 'bookings': return loadBookingsView();
      case 'requests': return loadRequestsView();
      case 'finance': return loadFinanceView('overview');
      case 'withdrawals': return loadFinanceView('withdrawals');
      case 'ledger': return loadFinanceView('ledger');
      case 'marketing': return loadMarketingView('overview');
      case 'ads': return loadMarketingView('ads');
      case 'surveys': return loadMarketingView('surveys');
      case 'email': return loadMarketingView('email');
      case 'management': return loadManagementView('all');
      case 'landlord_mgmt': return loadManagementView('landlord_property_management');
      case 'renter_mgmt': return loadManagementView('renter_landlord_relations');
      case 'sales_overview': return loadSalesOverview();
      case 'partners': return loadPartnersDirectory();
      case 'eng_overview': return loadEngineeringOverview();
      case 'scale': return loadScaleChecklist();
      case 'tickets': return loadDeptTickets(currentDept);
      case 'charter': return loadDeptCharter(currentDept);
      default: return loadExecutiveOverview();
    }
  }

  /* ==================== EXECUTIVE ==================== */
  async function loadExecutiveOverview() {
    const { kpis, health } = await window.API.get('/admin/overview');
    return `
      <div class="grid-4">
        <div class="kpi-card accent"><div class="kpi-icon">${icon('users')}</div><div class="kpi-label">Registered Users</div><div class="kpi-value">${kpis.totalUsers}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('home')}</div><div class="kpi-label">Live Properties</div><div class="kpi-value">${kpis.liveProperties}</div></div>
        <div class="kpi-card accent"><div class="kpi-icon">${icon('checkShield')}</div><div class="kpi-label">Pending Vetting</div><div class="kpi-value">${kpis.pendingVerifications}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('spark')}</div><div class="kpi-label">Open Requests</div><div class="kpi-value">${kpis.openRequests}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('camera')}</div><div class="kpi-label">Active Agents</div><div class="kpi-value">${kpis.activeAgents}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('wallet')}</div><div class="kpi-label">Pending Payouts</div><div class="kpi-value">${kpis.pendingWithdrawals}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('calendar')}</div><div class="kpi-label">Total Bookings</div><div class="kpi-value">${kpis.totalBookings}</div></div>
        <div class="kpi-card"><div class="kpi-icon">${icon('building')}</div><div class="kpi-label">Active Mandates</div><div class="kpi-value">${kpis.activeMandates}</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Financial & Growth Summary</h3>
          <div class="stack mt-2">
            <div class="between"><span class="muted">Approved Agent Payouts</span><strong>${money(kpis.totalPayoutsApproved)}</strong></div>
            <div class="between"><span class="muted">Verification Fees Credited</span><strong>${money(kpis.totalVerificationSpend)}</strong></div>
            <div class="between"><span class="muted">Active Platform Ads</span><strong>${kpis.activeAds}</strong></div>
            <div class="between"><span class="muted">Active Surveys</span><strong>${kpis.activeSurveys}</strong></div>
            <div class="between"><span class="muted">Email Campaigns Sent</span><strong>${kpis.emailCampaignsCount}</strong></div>
            <div class="between"><span class="muted">Suspended Accounts</span><strong style="color:var(--danger)">${kpis.suspendedUsers}</strong></div>
          </div>
        </div>
        <div class="card">
          <h3>Runtime Diagnostics</h3>
          <p class="muted mt-1">${esc(health.targetScale)}</p>
          <div class="stack-sm mt-3">
            <div class="bar-row"><span style="width:110px">API Status</span><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><strong>Healthy</strong></div>
            <div class="bar-row"><span style="width:110px">Memory RSS</span><div class="bar-track"><div class="bar-fill" style="width:42%"></div></div><strong>${health.memoryMb} MB</strong></div>
            <div class="bar-row"><span style="width:110px">Uptime</span><div class="bar-track"><div class="bar-fill" style="width:85%"></div></div><strong>${health.uptimeSeconds}s</strong></div>
            <div class="bar-row"><span style="width:110px">Node.js</span><div class="bar-track"><div class="bar-fill" style="width:90%"></div></div><strong>${esc(health.nodeVersion)}</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  async function loadDepartmentsMatrix() {
    const { departments } = await window.API.get('/admin/departments');
    return `<div class="grid-3">
      ${departments
        .map((d) => {
          const meta = window.PORTAL_REGISTRY[d.key] || window.PORTAL_REGISTRY.executive;
          return `<div class="card card-interactive" style="cursor:pointer" onclick="APP.go('${meta.workspacePath}')">
            <div class="between">
              <div class="kpi-icon" style="background:${meta.soft};color:${meta.hover};margin:0">${icon(meta.icon)}</div>
              <div class="row"><span class="badge badge-slate">${d.staffCount} staff</span><span class="badge badge-yellow">${d.openTickets} open</span></div>
            </div>
            <h3 class="mt-2" style="font-size:1.02rem">${esc(d.name)}</h3>
            <p class="muted mt-1" style="font-size:0.83rem">${esc(d.whyNeeded)}</p>
            <div class="row mt-2">${d.coreKPIs.slice(0, 2).map((k) => `<span class="badge badge-slate">${esc(k)}</span>`).join('')}</div>
            <span class="mt-3" style="display:inline-flex;align-items:center;gap:5px;color:${meta.accent};font-weight:700;font-size:0.82rem">Open workspace ${icon('arrowRight')}</span>
          </div>`;
        })
        .join('')}
    </div>`;
  }

  /* ==================== USERS, STAFF & TRUST ==================== */
  async function loadUsersTable(showAddStaff) {
    const { users } = await window.API.get('/admin/users');
    return `<div class="card">
      <div class="between mb-3">
        <div>
          <h3>Accounts, Verifying Agents & Staff (${users.length})</h3>
          <p class="muted">Manage verified auto-listing status, suspend logins instantly (revoking all JWT tokens), or onboard staff.</p>
        </div>
        ${showAddStaff ? `<button class="btn btn-dept btn-sm" onclick="Workspaces.openCreateStaff()">${icon('plus')} Add Staff Member</button>` : ''}
      </div>
      ${
        !users.length
          ? emptyState({ iconName: 'users', title: 'No accounts registered yet', message: 'Registered users, landlords, agents, and staff will appear here live.' })
          : `<div class="table-wrap"><table>
              <thead><tr><th>Member</th><th>Role / Dept</th><th>Location</th><th>Auto-List</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${users
                  .map(
                    (u) => `<tr>
                      <td><strong>${esc(u.fullName)}</strong><br><span class="faint">${esc(u.email)} · ${esc(u.phone)}</span></td>
                      <td><span class="badge badge-dept">${esc(u.role)}</span>${u.department ? `<div class="faint mt-1">${esc(u.department.replace(/_/g, ' '))}</div>` : ''}</td>
                      <td>${esc(u.location?.city || '—')}${u.location?.state ? `, ${esc(u.location.state)}` : ''}</td>
                      <td><button class="btn btn-xs ${u.isVerifiedForAutoListing ? 'btn-soft-dept' : 'btn-outline'}" onclick="Workspaces.toggleAutoList('${u.id}',${!u.isVerifiedForAutoListing})">${u.isVerifiedForAutoListing ? 'Verified' : 'Verify'}</button></td>
                      <td>${statusBadge(u.status)}</td>
                      <td>
                        ${
                          u.status === 'suspended'
                            ? `<button class="btn btn-success btn-xs" onclick="Workspaces.setUserStatus('${u.id}','active')">Restore</button>`
                            : `<button class="btn btn-danger-soft btn-xs" onclick="Workspaces.openSuspendModal('${u.id}','${esc(u.fullName)}')">Suspend</button>`
                        }
                      </td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table></div>`
      }
    </div>`;
  }

  function openCreateStaff() {
    openModal(`
      <h2>Add Department Staff Member</h2>
      <p class="muted mt-1">Assign credentials and a department workspace. Staff will sign in via their dedicated department portal with email OTP.</p>
      <form class="stack mt-3" onsubmit="Workspaces.submitCreateStaff(event)">
        <div class="grid-2">
          <div class="field"><label>Full name</label><input class="input" name="fullName" required /></div>
          <div class="field"><label>Corporate email</label><input class="input" type="email" name="email" required /></div>
          <div class="field"><label>Phone number</label><input class="input" name="phone" required /></div>
          <div class="field"><label>Initial password</label><input class="input" type="password" name="password" minlength="6" required /></div>
          <div class="field"><label>Assigned department</label>
            <select class="select" name="department" required>
              ${['executive', ...window.DEPT_ORDER].map((k) => `<option value="${k}">${esc(window.PORTAL_REGISTRY[k].name)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Job title</label><input class="input" name="jobTitle" required /></div>
        </div>
        <button class="btn btn-dept btn-lg" type="submit">Create Staff Account</button>
      </form>
    `);
  }

  async function submitCreateStaff(e) {
    e.preventDefault();
    try {
      const res = await window.API.post('/admin/staff', Object.fromEntries(new FormData(e.target).entries()));
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleAutoList(id, next) {
    try {
      const res = await window.API.patch(`/admin/users/${id}/verify-autolist`, { isVerifiedForAutoListing: next });
      toast(res.message, 'success');
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openSuspendModal(id, name) {
    openModal(`
      <h2>Suspend ${esc(name)}?</h2>
      <p class="muted mt-1">All active access and refresh tokens will be revoked immediately across web and mobile.</p>
      <form class="stack mt-3" onsubmit="event.preventDefault();Workspaces.setUserStatus('${id}','suspended',this.reason.value)">
        <div class="field"><label>Suspension reason</label><textarea class="textarea" name="reason" required></textarea></div>
        <button class="btn btn-danger" type="submit">Confirm Suspension</button>
      </form>
    `, { size: 'narrow' });
  }

  async function setUserStatus(id, status, reason = '') {
    try {
      const res = await window.API.patch(`/admin/users/${id}/status`, { status, reason });
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== VERIFICATION OPS ==================== */
  async function loadVerificationsView(mode) {
    const { pendingProperties, jobs } = await window.API.get('/verifications/admin/queue');
    const propSection =
      mode === 'jobs'
        ? ''
        : `<div class="card">
            <h3>Listings Pending Vetting & Dispatch (${pendingProperties.length})</h3>
            ${
              !pendingProperties.length
                ? emptyState({ iconName: 'checkShield', title: 'Queue is clear', message: 'All unverified property submissions have been processed.' })
                : `<div class="table-wrap mt-2"><table>
                    <thead><tr><th>Property</th><th>Location</th><th>Lister</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      ${pendingProperties
                        .map(
                          (p) => `<tr>
                            <td><strong>${esc(p.title)}</strong><div class="faint">${money(p.price)} · ${esc(p.propertyType)}</div></td>
                            <td>${esc(p.location.area)}, ${esc(p.location.city)}<div class="faint">${esc(p.location.state)}</div></td>
                            <td>${esc(p.ownerSummary?.fullName || 'Lister')}<div class="faint">${esc(p.ownerSummary?.email || '')}</div></td>
                            <td>${statusBadge(p.status)}</td>
                            <td><div class="row">
                              <button class="btn btn-dept btn-xs" onclick="Workspaces.openDispatch('${p.id}','${esc(p.title)}','${esc(p.location.state)}','${esc(p.location.city)}','${esc(p.location.area)}')">Dispatch Agent</button>
                              <button class="btn btn-success btn-xs" onclick="Workspaces.directDecision('${p.id}','approved')">Approve</button>
                              <button class="btn btn-danger-soft btn-xs" onclick="Workspaces.openDirectReject('${p.id}','${esc(p.title)}')">Decline</button>
                            </div></td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table></div>`
            }
          </div>`;

    const jobsSection = `<div class="card">
      <h3>Agent Inspection Jobs & Evidence (${jobs.length})</h3>
      ${
        !jobs.length
          ? emptyState({ iconName: 'camera', title: 'No verification jobs dispatched', message: 'Dispatch a pending listing above to match nearby field agents.' })
          : `<div class="stack mt-2">
              ${jobs
                .map(
                  (j) => `<div class="card" style="background:var(--bg-subtle);padding:16px">
                    <div class="between">
                      <div>
                        <strong>${esc(j.property?.title || 'Property')}</strong>
                        <span class="faint"> · Fee: <strong style="color:var(--ink)">${money(j.feeAmount, j.currency)}</strong></span>
                        <div class="faint mt-1">${esc(j.targetLocation?.area || '')}, ${esc(j.targetLocation?.city || '')} · Agent: ${esc(j.acceptedBy?.fullName || 'Pending acceptance')} · Declined: ${j.declinedBy?.length || 0}</div>
                      </div>
                      <div class="row">${statusBadge(j.status)}${j.walletCredited ? '<span class="badge badge-green">Wallet Credited</span>' : ''}</div>
                    </div>
                    ${
                      j.report?.submittedAt
                        ? `<div class="card mt-2" style="padding:14px">
                            <div class="between">
                              <strong>Matches listing: ${j.report.matchesListing ? 'YES' : 'NO'} · Condition: ${j.report.conditionRating}/5</strong>
                              <span class="faint">${new Date(j.report.submittedAt).toLocaleString()}</span>
                            </div>
                            <p class="muted mt-1">${esc(j.report.agentNotes || 'No remarks')}</p>
                            <div class="row mt-2">
                              ${(j.report.evidenceImages || [])
                                .map((img) => `<a href="${mediaUrl(img.url)}" target="_blank"><img src="${mediaUrl(img.url)}" style="width:96px;height:70px;object-fit:cover;border-radius:10px;border:1px solid var(--border)" /></a>`)
                                .join('')}
                            </div>
                            ${
                              j.status === 'report_submitted'
                                ? `<div class="row mt-3">
                                    <button class="btn btn-success btn-sm" onclick="Workspaces.reviewJob('${j._id}','approved')">Approve Listing & Credit Agent</button>
                                    <button class="btn btn-danger btn-sm" onclick="Workspaces.openRejectJob('${j._id}')">Decline & Return to Lister</button>
                                  </div>`
                                : ''
                            }
                          </div>`
                        : ''
                    }
                  </div>`
                )
                .join('')}
            </div>`
      }
    </div>`;

    return propSection + jobsSection;
  }

  async function loadAgentsDirectory() {
    const { users } = await window.API.get('/admin/users?role=agent');
    return `<div class="card">
      <h3>Registered Field Verifying Agents (${users.length})</h3>
      ${
        !users.length
          ? emptyState({ iconName: 'camera', title: 'No field agents yet', message: 'Agents register via the dedicated /agent/login partner portal.' })
          : `<div class="table-wrap mt-2"><table>
              <thead><tr><th>Agent</th><th>Coverage States & Areas</th><th>Completed Jobs</th><th>Wallet Balance</th><th>Status</th></tr></thead>
              <tbody>
                ${users
                  .map(
                    (a) => `<tr>
                      <td><strong>${esc(a.fullName)}</strong><div class="faint">${esc(a.email)} · ${esc(a.phone)}</div></td>
                      <td>${esc((a.agentCoverage?.states || []).join(', ') || '—')}<div class="faint">${esc((a.agentCoverage?.areas || []).join(', ') || '')}</div></td>
                      <td>${a.agentCoverage?.completedJobs || 0}</td>
                      <td><strong>${money(a.wallet?.balance || 0)}</strong></td>
                      <td>${statusBadge(a.status)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table></div>`
      }
    </div>`;
  }

  async function openDispatch(propertyId, title, state, city, area) {
    const { agents } = await window.API.get(
      `/verifications/admin/matching-agents?state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`
    );
    openModal(`
      <h2>Dispatch Verification Agent</h2>
      <p class="muted mt-1"><strong>${esc(title)}</strong> · ${esc(area)}, ${esc(city)}, ${esc(state)}</p>
      <form class="stack mt-3" onsubmit="Workspaces.submitDispatch(event,'${propertyId}')">
        <div class="field"><label>Verification Fee (Credited to Agent Wallet)</label><input class="input" type="number" name="feeAmount" min="0" required placeholder="Enter service fee amount" /></div>
        <div class="field">
          <label>Select Location-Matched Agents</label>
          <div class="stack-sm" style="max-height:220px;overflow-y:auto;padding:10px;border:1px solid var(--border);border-radius:12px">
            ${
              agents
                .map(
                  (a) => `<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:500">
                    <input type="checkbox" name="agentIds" value="${a.id}" ${a.locationMatched ? 'checked' : ''} />
                    <span><strong>${esc(a.fullName)}</strong> · ${esc(a.location?.city || '')} ${a.locationMatched ? '<span class="badge badge-green">Match</span>' : ''}</span>
                  </label>`
                )
                .join('') || '<p class="muted">No active verifying agents registered yet.</p>'
            }
          </div>
        </div>
        <button class="btn btn-dept btn-lg" type="submit">Send Verification Offers</button>
      </form>
    `);
  }

  async function submitDispatch(e, propertyId) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await window.API.post('/verifications/admin/dispatch', {
        propertyId,
        agentIds: fd.getAll('agentIds'),
        feeAmount: Number(fd.get('feeAmount')),
      });
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function reviewJob(jobId, decision, message = '', fixes = '', creditAgentOnReject = false) {
    try {
      const res = await window.API.post(`/verifications/admin/${jobId}/review`, {
        decision,
        message,
        requiredFixes: String(fixes || '').split('\n').filter(Boolean),
        creditAgentOnReject,
      });
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openRejectJob(jobId) {
    openModal(`
      <h2>Decline Listing & Return to Lister</h2>
      <form class="stack mt-3" onsubmit="event.preventDefault();Workspaces.reviewJob('${jobId}','rejected',this.msg.value,this.fixes.value,this.credit.checked)">
        <div class="field"><label>Reason for decline</label><textarea class="textarea" name="msg" required></textarea></div>
        <div class="field"><label>Required fixes (one per line)</label><textarea class="textarea" name="fixes"></textarea></div>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem"><input type="checkbox" name="credit" checked /> Credit agent wallet for completing the physical visit</label>
        <button class="btn btn-danger" type="submit">Decline & Notify Lister</button>
      </form>
    `, { size: 'narrow' });
  }

  function openDirectReject(propertyId, title) {
    openModal(`
      <h2>Decline Listing</h2>
      <p class="muted mt-1">${esc(title)}</p>
      <form class="stack mt-3" onsubmit="event.preventDefault();Workspaces.directDecision('${propertyId}','rejected',this.msg.value,this.fixes.value)">
        <div class="field"><label>Rejection message</label><textarea class="textarea" name="msg" required></textarea></div>
        <div class="field"><label>Required fixes (one per line)</label><textarea class="textarea" name="fixes"></textarea></div>
        <button class="btn btn-danger" type="submit">Return to Lister</button>
      </form>
    `, { size: 'narrow' });
  }

  async function directDecision(propertyId, decision, message = '', fixes = '') {
    try {
      const res = await window.API.post(`/verifications/admin/property/${propertyId}/direct-decision`, {
        decision,
        message,
        requiredFixes: String(fixes || '').split('\n').filter(Boolean),
      });
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== FINANCE ==================== */
  async function loadFinanceView(mode) {
    const { summary, withdrawals, transactions } = await window.API.get('/admin/finance/summary');
    const kpiHtml =
      mode === 'ledger'
        ? ''
        : `<div class="grid-4">
            <div class="kpi-card accent"><div class="kpi-icon">${icon('wallet')}</div><div class="kpi-label">Pending Payouts</div><div class="kpi-value">${money(summary.pendingWithdrawalsAmount)}</div></div>
            <div class="kpi-card"><div class="kpi-icon">${icon('check')}</div><div class="kpi-label">Approved Payouts</div><div class="kpi-value">${money(summary.approvedWithdrawalsAmount)}</div></div>
            <div class="kpi-card"><div class="kpi-icon">${icon('building')}</div><div class="kpi-label">Active Contracts</div><div class="kpi-value">${summary.activeManagedContracts}</div></div>
            <div class="kpi-card"><div class="kpi-icon">${icon('chart')}</div><div class="kpi-label">Est. Mgmt Fees</div><div class="kpi-value">${money(summary.estimatedMgmtRevenue)}</div></div>
          </div>`;

    const wdHtml =
      mode === 'ledger'
        ? ''
        : `<div class="card">
            <h3>Agent Withdrawal Requests (${withdrawals.length})</h3>
            ${
              !withdrawals.length
                ? emptyState({ iconName: 'wallet', title: 'No withdrawal requests', message: 'Pending agent payout requests will appear here for Finance approval.' })
                : `<div class="table-wrap mt-2"><table>
                    <thead><tr><th>Agent</th><th>Amount</th><th>Bank Details</th><th>Status</th><th>Decision</th></tr></thead>
                    <tbody>
                      ${withdrawals
                        .map(
                          (w) => `<tr>
                            <td><strong>${esc(w.agent?.fullName || '')}</strong><div class="faint">${esc(w.agent?.email || '')}</div></td>
                            <td><strong>${money(w.amount, w.currency)}</strong></td>
                            <td>${esc(w.bankDetails?.bankName || '')}<div class="faint">${esc(w.bankDetails?.accountNumber || '')} · ${esc(w.bankDetails?.accountName || '')}</div></td>
                            <td>${statusBadge(w.status)}${w.declineReason ? `<div class="faint" style="color:var(--danger)">${esc(w.declineReason)}</div>` : ''}${w.payoutReference ? `<div class="faint">Ref: ${esc(w.payoutReference)}</div>` : ''}</td>
                            <td>${w.status === 'pending' ? `<div class="row"><button class="btn btn-success btn-xs" onclick="Workspaces.approvePayout('${w._id}')">Approve</button><button class="btn btn-danger-soft btn-xs" onclick="Workspaces.openDeclinePayout('${w._id}')">Decline</button></div>` : '<span class="faint">Processed</span>'}</td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table></div>`
            }
          </div>`;

    const ledgerHtml =
      mode === 'withdrawals'
        ? ''
        : `<div class="card">
            <h3>Immutable Wallet Ledger (${transactions.length})</h3>
            ${
              !transactions.length
                ? emptyState({ iconName: 'layers', title: 'No wallet transactions yet', message: 'Verification credits, holds, payouts, and refunds are logged here.' })
                : `<div class="table-wrap mt-2"><table>
                    <thead><tr><th>Reference</th><th>User</th><th>Type</th><th>Amount</th><th>Balance After</th><th>Description</th></tr></thead>
                    <tbody>
                      ${transactions
                        .map(
                          (t) => `<tr>
                            <td><code style="font-size:0.78rem">${esc(t.reference)}</code></td>
                            <td>${esc(t.user?.fullName || '')}</td>
                            <td>${esc(t.type.replace(/_/g, ' '))}</td>
                            <td style="font-weight:700;color:${t.direction === 'credit' ? 'var(--success)' : 'var(--danger)'}">${t.direction === 'credit' ? '+' : '-'}${money(t.amount, t.currency)}</td>
                            <td>${money(t.balanceAfter, t.currency)}</td>
                            <td>${esc(t.description)}</td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table></div>`
            }
          </div>`;

    return kpiHtml + wdHtml + ledgerHtml;
  }

  async function approvePayout(id) {
    try {
      const res = await window.API.post(`/wallet/admin/withdrawals/${id}/process`, { decision: 'approved' });
      toast(res.message, 'success');
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openDeclinePayout(id) {
    openModal(`
      <h2>Decline Payout & Refund Wallet</h2>
      <form class="stack mt-3" onsubmit="event.preventDefault();Workspaces.submitDeclinePayout('${id}',this.reason.value)">
        <div class="field"><label>Required decline reason</label><textarea class="textarea" name="reason" required></textarea></div>
        <button class="btn btn-danger" type="submit">Decline & Auto-Refund</button>
      </form>
    `, { size: 'narrow' });
  }

  async function submitDeclinePayout(id, declineReason) {
    try {
      const res = await window.API.post(`/wallet/admin/withdrawals/${id}/process`, { decision: 'declined', declineReason });
      toast(res.message, 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== MARKETING ==================== */
  async function loadMarketingView(mode) {
    const { metrics, ads, surveys, emailCampaigns } = await window.API.get('/marketing/admin/overview');
    const kpis = `<div class="grid-4">
      <div class="kpi-card accent"><div class="kpi-icon">${icon('megaphone')}</div><div class="kpi-label">Active Ads</div><div class="kpi-value">${metrics.activeAds}</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('eye')}</div><div class="kpi-label">Impressions</div><div class="kpi-value">${metrics.totalImpressions}</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('chart')}</div><div class="kpi-label">CTR / Clicks</div><div class="kpi-value">${metrics.ctr}%</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('mail')}</div><div class="kpi-label">Emails Sent</div><div class="kpi-value">${metrics.emailsSent}</div></div>
    </div>`;

    const adsCard = `<div class="card">
      <div class="between mb-2"><h3>Platform Ad Campaigns (${ads.length})</h3><button class="btn btn-dept btn-sm" onclick="Workspaces.openAdModal()">${icon('plus')} New Ad</button></div>
      ${
        !ads.length
          ? emptyState({ iconName: 'megaphone', title: 'No ad campaigns yet', message: 'Create targeted banners or inline cards to promote platform offers.' })
          : `<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Placement</th><th>Impr. / Clicks</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${ads.map((a) => `<tr><td><strong>${esc(a.title)}</strong><div class="faint">${esc(a.headline)}</div></td><td>${esc(a.placement.replace(/_/g, ' '))}</td><td>${a.impressions} / ${a.clicks}</td><td>${statusBadge(a.status)}</td><td><button class="btn btn-outline btn-xs" onclick="Workspaces.toggleAd('${a._id}','${a.status === 'active' ? 'paused' : 'active'}')">${a.status === 'active' ? 'Pause' : 'Activate'}</button></td></tr>`).join('')}</tbody>
            </table></div>`
      }
    </div>`;

    const surveysCard = `<div class="card">
      <div class="between mb-2"><h3>Targeted Surveys (${surveys.length})</h3><button class="btn btn-soft-dept btn-sm" onclick="Workspaces.openSurveyModal()">${icon('plus')} Launch Survey</button></div>
      ${
        !surveys.length
          ? emptyState({ iconName: 'clipboard', title: 'No surveys launched', message: 'Collect targeted feedback from renters, buyers, or landlords.' })
          : `<div class="grid-2">${surveys.map((s) => `<div class="card" style="padding:16px"><div class="between"><strong>${esc(s.title)}</strong><span class="badge badge-dept">${s.responseCount} responses</span></div><p class="muted mt-1">${esc(s.description)}</p><button class="btn btn-outline btn-xs mt-2" onclick="Workspaces.viewSurveyResults('${s._id}')">View Analytics</button></div>`).join('')}</div>`
      }
    </div>`;

    const emailCard = `<div class="card">
      <h3>Independent Email Ads & Bulk Promotions</h3>
      <form class="stack mt-3" onsubmit="Workspaces.sendEmailCampaign(event)">
        <div class="grid-3">
          <div class="field"><label>Campaign name</label><input class="input" name="name" required /></div>
          <div class="field"><label>Type</label><select class="select" name="campaignType"><option value="bulk_promo">Bulk Promotion</option><option value="independent_ad">Independent Email Ad</option><option value="newsletter">Newsletter</option></select></div>
          <div class="field"><label>Target role</label><select class="select" name="role"><option value="">All roles</option><option value="renter">Renters</option><option value="buyer">Buyers</option><option value="landlord">Landlords</option><option value="agent">Agents</option></select></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Target state (optional)</label><input class="input" name="state" /></div>
          <div class="field"><label>Email subject</label><input class="input" name="subject" required /></div>
        </div>
        <div class="field"><label>Message body (supports {{name}} merge tag)</label><textarea class="textarea" name="bodyHtml" required></textarea></div>
        <div class="row">
          <button class="btn btn-outline btn-sm" type="button" onclick="Workspaces.previewAudience(this.form)">Preview Audience Count</button>
          <button class="btn btn-dept btn-sm" type="submit">${icon('send')} Send Campaign</button>
          <span id="ws-audience-preview" class="muted"></span>
        </div>
      </form>
      ${emailCampaigns.length ? `<div class="table-wrap mt-3"><table><thead><tr><th>Campaign</th><th>Type</th><th>Delivered</th><th>Date</th></tr></thead><tbody>${emailCampaigns.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.campaignType.replace(/_/g, ' '))}</td><td>${c.deliveredCount} / ${c.recipientCount}</td><td>${c.sentAt ? new Date(c.sentAt).toLocaleDateString() : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>`;

    if (mode === 'ads') return adsCard;
    if (mode === 'surveys') return surveysCard;
    if (mode === 'email') return emailCard;
    return kpis + adsCard + surveysCard + emailCard;
  }

  function openAdModal() {
    openModal(`<h2>Create Platform Ad</h2>
      <form class="stack mt-3" onsubmit="Workspaces.submitAd(event)">
        <div class="field"><label>Campaign title</label><input class="input" name="title" required /></div>
        <div class="field"><label>Headline</label><input class="input" name="headline" required /></div>
        <div class="field"><label>Body text</label><textarea class="textarea" name="bodyText"></textarea></div>
        <div class="grid-2">
          <div class="field"><label>Placement</label><select class="select" name="placement"><option value="hero_banner">Hero Banner</option><option value="feed_inline">Feed Inline</option><option value="sidebar_card">Sidebar Card</option></select></div>
          <div class="field"><label>CTA label</label><input class="input" name="ctaLabel" required /></div>
        </div>
        <button class="btn btn-dept" type="submit">Publish Ad Campaign</button>
      </form>`);
  }

  async function submitAd(e) {
    e.preventDefault();
    try {
      await window.API.post('/marketing/admin/ads', Object.fromEntries(new FormData(e.target).entries()));
      toast('Ad campaign published.', 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleAd(id, status) {
    await window.API.patch(`/marketing/admin/ads/${id}`, { status });
    toast(`Ad updated to ${status}.`, 'success');
    switchTab(currentTab);
  }

  function openSurveyModal() {
    openModal(`<h2>Launch Targeted Survey</h2>
      <form class="stack mt-3" onsubmit="Workspaces.submitSurvey(event)">
        <div class="field"><label>Title</label><input class="input" name="title" required /></div>
        <div class="field"><label>Description</label><input class="input" name="description" /></div>
        <div class="field"><label>Target role</label><select class="select" name="role"><option value="">All roles</option><option value="renter">Renters</option><option value="buyer">Buyers</option><option value="landlord">Landlords</option></select></div>
        <div class="field"><label>Question</label><input class="input" name="q1" required /></div>
        <div class="field"><label>Options (comma separated)</label><input class="input" name="opts" required /></div>
        <button class="btn btn-dept" type="submit">Launch Survey</button>
      </form>`);
  }

  async function submitSurvey(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await window.API.post('/marketing/admin/surveys', {
        title: fd.get('title'),
        description: fd.get('description'),
        targeting: { roles: fd.get('role') ? [fd.get('role')] : [] },
        questions: [{ questionId: 'q1', text: fd.get('q1'), type: 'single_choice', options: String(fd.get('opts')).split(',').map((s) => s.trim()).filter(Boolean) }],
      });
      toast('Survey launched.', 'success');
      closeModal();
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function viewSurveyResults(id) {
    const { survey, totalResponses, summary } = await window.API.get(`/marketing/admin/surveys/${id}/results`);
    openModal(`<h2>${esc(survey.title)}</h2><p class="muted mt-1">Total responses: <strong>${totalResponses}</strong></p>
      <div class="stack mt-3">${summary.map((q) => `<div class="card"><strong>${esc(q.text)}</strong>${Object.entries(q.counts || {}).map(([k, v]) => `<div class="bar-row"><span style="min-width:130px">${esc(k)}</span><div class="bar-track"><div class="bar-fill" style="width:${totalResponses ? Math.round((v / totalResponses) * 100) : 0}%"></div></div><strong>${v}</strong></div>`).join('') || '<p class="muted mt-1">No responses yet.</p>'}</div>`).join('')}</div>`);
  }

  async function previewAudience(form) {
    const fd = new FormData(form);
    const res = await window.API.post('/marketing/admin/email/preview-audience', {
      filters: { roles: fd.get('role') ? [fd.get('role')] : [], states: fd.get('state') ? [fd.get('state')] : [], marketingOptInOnly: true },
    });
    const el = document.getElementById('ws-audience-preview');
    if (el) el.innerHTML = `<strong>${res.count}</strong> matching active user(s)`;
  }

  async function sendEmailCampaign(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await window.API.post('/marketing/admin/email/send', {
        name: fd.get('name'),
        subject: fd.get('subject'),
        bodyHtml: fd.get('bodyHtml'),
        campaignType: fd.get('campaignType'),
        filters: { roles: fd.get('role') ? [fd.get('role')] : [], states: fd.get('state') ? [fd.get('state')] : [], marketingOptInOnly: true },
      });
      toast(res.message, 'success');
      switchTab(currentTab);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== BOOKINGS, REQUESTS, MANAGEMENT ==================== */
  async function loadBookingsView() {
    const { bookings } = await window.API.get('/bookings/admin');
    return `<div class="card"><h3>Inspection Bookings (${bookings.length})</h3>
      ${
        !bookings.length
          ? emptyState({ iconName: 'calendar', title: 'No bookings yet', message: 'Scheduled property inspections across the platform appear here.' })
          : `<div class="table-wrap mt-2"><table><thead><tr><th>Property</th><th>Requester</th><th>Lister</th><th>Schedule</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${bookings.map((b) => `<tr><td><strong>${esc(b.property?.title || '')}</strong><div class="faint">${esc(b.visitType)}</div></td><td>${esc(b.requester?.fullName || '')}</td><td>${esc(b.lister?.fullName || '')}</td><td>${esc(b.scheduledDate)}<div class="faint">${esc(b.timeSlot)}</div></td><td>${statusBadge(b.status)}</td><td><div class="row"><button class="btn btn-success btn-xs" onclick="Workspaces.updateBooking('${b._id}','confirmed')">Confirm</button><button class="btn btn-soft-dept btn-xs" onclick="Workspaces.updateBooking('${b._id}','completed')">Complete</button><button class="btn btn-outline btn-xs" onclick="Workspaces.updateBooking('${b._id}','cancelled')">Cancel</button></div></td></tr>`).join('')}</tbody>
            </table></div>`
      }
    </div>`;
  }

  async function updateBooking(id, status) {
    await window.API.patch(`/bookings/${id}`, { status, note: `Updated by staff to ${status}` });
    toast(`Booking set to ${status}.`, 'success');
    switchTab(currentTab);
  }

  async function loadRequestsView() {
    const { requests } = await window.API.get('/requests/admin');
    return `<div class="card"><h3>Special Natural-Language Property Requests (${requests.length})</h3>
      ${
        !requests.length
          ? emptyState({ iconName: 'spark', title: 'No special requests yet', message: 'When users submit natural-language searches, they appear here for follow-up.' })
          : `<div class="stack mt-2">${requests.map((r) => `<div class="card" style="background:var(--bg-subtle);padding:16px">
              <div class="between"><div><strong>${esc(r.user?.fullName || '')}</strong> <span class="faint">(${esc(r.user?.email || '')})</span><p style="margin:6px 0;font-weight:700">"${esc(r.queryText)}"</p><div class="row">${(r.parsedCriteria?.locations || []).map((l) => `<span class="badge badge-dept">${esc(l)}</span>`).join('')}${(r.parsedCriteria?.amenities || []).map((a) => `<span class="badge badge-blue">${esc(a)}</span>`).join('')}<span class="badge badge-slate">${r.matchCount} match(es)</span></div></div>${statusBadge(r.status)}</div>
              <form class="row mt-2" onsubmit="Workspaces.replyRequest(event,'${r._id}')">
                <input class="input" style="flex:1" name="message" placeholder="Write update or property options..." required />
                <select class="select" name="status" style="width:165px"><option value="options_shared">Options Shared</option><option value="in_review">In Review</option><option value="scheduled">Scheduled</option><option value="fulfilled">Fulfilled</option></select>
                <button class="btn btn-dept btn-sm" type="submit">Send Update</button>
              </form>
            </div>`).join('')}</div>`
      }
    </div>`;
  }

  async function replyRequest(e, id) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await window.API.post(`/requests/${id}/followup`, { message: fd.get('message'), status: fd.get('status') });
    toast(res.message, 'success');
    switchTab(currentTab);
  }

  async function loadManagementView(filterType) {
    const { mandates } = await window.API.get('/management/admin');
    const list = filterType === 'all' ? mandates : mandates.filter((m) => m.mandateType === filterType);
    return `<div class="card"><h3>Management Mandates (${list.length})</h3>
      ${
        !list.length
          ? emptyState({ iconName: 'building', title: 'No mandates in this queue', message: 'Landlord property management and renter mediation requests appear here.' })
          : `<div class="table-wrap mt-2"><table><thead><tr><th>Client</th><th>Type</th><th>Plan</th><th>Property / Notes</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${list.map((m) => `<tr><td><strong>${esc(m.requester?.fullName || '')}</strong><div class="faint">${esc(m.requester?.role || '')}</div></td><td><span class="badge badge-dept">${m.mandateType === 'landlord_property_management' ? 'Landlord Mgmt' : 'Renter Mediation'}</span></td><td>${esc(m.plan.replace(/_/g, ' '))} (${m.feePercentage}%)</td><td>${esc(m.property?.title || m.externalPropertySummary || '')}<div class="faint">${esc(m.notes || '')}</div></td><td>${statusBadge(m.status)}</td><td><div class="row"><button class="btn btn-success btn-xs" onclick="Workspaces.updateMandate('${m._id}','active')">Activate</button><button class="btn btn-outline btn-xs" onclick="Workspaces.updateMandate('${m._id}','under_review')">Review</button></div></td></tr>`).join('')}</tbody>
            </table></div>`
      }
    </div>`;
  }

  async function updateMandate(id, status) {
    await window.API.patch(`/management/admin/${id}`, { status, note: `Status updated to ${status}` });
    toast('Mandate updated.', 'success');
    switchTab(currentTab);
  }

  /* ==================== SALES, ENGINEERING, TICKETS & CHARTER ==================== */
  async function loadSalesOverview() {
    const { kpis } = await window.API.get('/admin/overview');
    return `<div class="grid-3">
      <div class="kpi-card accent"><div class="kpi-icon">${icon('building')}</div><div class="kpi-label">Live Inventory</div><div class="kpi-value">${kpis.liveProperties}</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('spark')}</div><div class="kpi-label">Buyer/Renter Demand Leads</div><div class="kpi-value">${kpis.openRequests}</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('briefcase')}</div><div class="kpi-label">Managed Contracts</div><div class="kpi-value">${kpis.activeMandates}</div></div>
    </div>
    ${await loadRequestsView()}`;
  }

  async function loadPartnersDirectory() {
    const { users } = await window.API.get('/admin/users');
    const filtered = users.filter((u) => ['landlord', 'buyer'].includes(u.role));
    return `<div class="card"><h3>Landlords & Active Buyers (${filtered.length})</h3>
      ${
        !filtered.length
          ? emptyState({ iconName: 'users', title: 'No landlords or buyers yet', message: 'Onboarded property owners and buyers appear here.' })
          : `<div class="table-wrap mt-2"><table><thead><tr><th>Name</th><th>Role</th><th>Location</th><th>Auto-List</th><th>Status</th></tr></thead>
              <tbody>${filtered.map((u) => `<tr><td><strong>${esc(u.fullName)}</strong><div class="faint">${esc(u.email)}</div></td><td><span class="badge badge-dept">${esc(u.role)}</span></td><td>${esc(u.location?.city || '')} ${esc(u.location?.state || '')}</td><td>${u.isVerifiedForAutoListing ? '<span class="badge badge-green">Verified</span>' : '<span class="badge badge-slate">Standard</span>'}</td><td>${statusBadge(u.status)}</td></tr>`).join('')}</tbody>
            </table></div>`
      }
    </div>`;
  }

  async function loadEngineeringOverview() {
    const { kpis, health } = await window.API.get('/admin/overview');
    return `<div class="grid-4">
      <div class="kpi-card accent"><div class="kpi-icon">${icon('cpu')}</div><div class="kpi-label">Node Runtime</div><div class="kpi-value" style="font-size:1.35rem">${esc(health.nodeVersion)}</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('layers')}</div><div class="kpi-label">Memory RSS</div><div class="kpi-value">${health.memoryMb} MB</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('chart')}</div><div class="kpi-label">Uptime</div><div class="kpi-value">${health.uptimeSeconds}s</div></div>
      <div class="kpi-card"><div class="kpi-icon">${icon('ticket')}</div><div class="kpi-label">Open Tickets</div><div class="kpi-value">${kpis.openTickets}</div></div>
    </div>
    ${await loadScaleChecklist()}`;
  }

  async function loadScaleChecklist() {
    const items = [
      ['Stateless JWT & Refresh Rotation', 'Horizontal scaling across N load-balanced pods with zero in-memory session lock-in.', true],
      ['MongoDB Compound & Full-Text Indexes', 'Pre-configured indexes for location, price, intent, agent coverage & OTP TTL expiry.', true],
      ['Cloudinary Edge Media Delivery', 'Automatic f_auto, q_auto resizing with optional signed direct uploads.', true],
      ['Atomic Wallet & Job Locking', 'findOneAndUpdate guards prevent double withdrawals and duplicate agent job claims.', true],
      ['Tiered Rate Limiting & Helmet', 'API and auth endpoint throttling behind reverse proxy trust settings.', true],
    ];
    return `<div class="card"><h3>1,000,000+ Concurrent Users Architecture Checklist</h3>
      <div class="stack mt-3">${items.map(([title, desc]) => `<div class="between" style="padding:12px 14px;border:1px solid var(--border);border-radius:12px"><div><strong>${esc(title)}</strong><div class="faint mt-1">${esc(desc)}</div></div><span class="badge badge-green">Configured</span></div>`).join('')}</div>
    </div>`;
  }

  async function loadDeptTickets(deptKey) {
    const q = deptKey === 'executive' ? '' : `?department=${deptKey}`;
    const { tickets } = await window.API.get(`/admin/tickets${q}`);
    return `<div class="card"><h3>Department Ticket Queue (${tickets.length})</h3>
      ${
        !tickets.length
          ? emptyState({ iconName: 'ticket', title: 'No open tickets', message: 'Incoming escalations and requests assigned to this department appear here.' })
          : `<div class="table-wrap mt-2"><table><thead><tr><th>Subject</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${tickets.map((t) => `<tr><td><strong>${esc(t.subject)}</strong><div class="faint">${esc(t.description)}</div></td><td>${esc(t.priority)}</td><td>${statusBadge(t.status)}</td><td>${t.status !== 'resolved' ? `<button class="btn btn-success btn-xs" onclick="Workspaces.resolveTicket('${t._id}')">Resolve</button>` : '<span class="faint">Resolved</span>'}</td></tr>`).join('')}</tbody>
            </table></div>`
      }
    </div>`;
  }

  async function resolveTicket(id) {
    await window.API.patch(`/admin/tickets/${id}`, { status: 'resolved', resolutionNote: 'Resolved in department workspace' });
    toast('Ticket resolved.', 'success');
    switchTab(currentTab);
  }

  async function loadDeptCharter(deptKey) {
    const { departments } = await window.API.get('/admin/departments');
    const dept = departments.find((d) => d.key === deptKey) || departments[0];
    if (!dept) return emptyState({ iconName: 'clipboard', title: 'Charter unavailable', message: 'Could not load department details.' });
    return `<div class="card">
      <div class="between"><div><span class="badge badge-dept">Department Charter</span><h2 class="mt-1">${esc(dept.name)}</h2></div><div class="row"><span class="badge badge-slate">${dept.staffCount} assigned staff</span><span class="badge badge-yellow">${dept.openTickets} open tickets</span></div></div>
      <p class="muted mt-2" style="font-size:0.95rem;line-height:1.65">${esc(dept.whyNeeded)}</p>
      <div class="mt-3"><strong>Core Performance Indicators</strong><div class="row mt-2">${dept.coreKPIs.map((k) => `<span class="badge badge-dept">${esc(k)}</span>`).join('')}</div></div>
      <div class="mt-4"><strong>Key Job Roles & Responsibilities</strong><div class="grid-2 mt-2">${dept.roles.map((r) => `<div class="card" style="background:var(--bg-subtle);padding:16px"><h4>${esc(r.title)}</h4><p class="muted mt-1">${esc(r.responsibility)}</p></div>`).join('')}</div></div>
    </div>`;
  }

  function toggleMobileNav(open) {
    const sb = document.getElementById('ws-sidebar');
    const bd = document.getElementById('ws-drawer-backdrop');
    if (sb) sb.classList.toggle('open', Boolean(open));
    if (bd) bd.classList.toggle('open', Boolean(open));
  }

  function switchTab(tab) {
    toggleMobileNav(false);
    window.APP.go(`/workspace/${currentDept}/${tab}`);
  }

  function refreshCurrent() {
    render(currentDept, currentTab);
  }

  window.Workspaces = {
    render,
    switchTab,
    refreshCurrent,
    toggleMobileNav,
    openSwitcherModal,
    openCreateStaff,
    submitCreateStaff,
    toggleAutoList,
    openSuspendModal,
    setUserStatus,
    openDispatch,
    submitDispatch,
    reviewJob,
    openRejectJob,
    openDirectReject,
    directDecision,
    approvePayout,
    openDeclinePayout,
    submitDeclinePayout,
    openAdModal,
    submitAd,
    toggleAd,
    openSurveyModal,
    submitSurvey,
    viewSurveyResults,
    previewAudience,
    sendEmailCampaign,
    updateBooking,
    replyRequest,
    updateMandate,
    resolveTicket,
  };
})();
