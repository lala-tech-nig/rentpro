(function () {
  const { esc, money, statusBadge, mediaUrl, toast, openModal, closeModal } = window.UI;

  const ADMIN_TABS = [
    { key: 'overview', label: 'Executive Overview', icon: '📊' },
    { key: 'verifications', label: 'Verification Ops', icon: '✅' },
    { key: 'users', label: 'Users & Staff', icon: '👥' },
    { key: 'bookings', label: 'Bookings', icon: '📅' },
    { key: 'requests', label: 'Special Requests', icon: '🎯' },
    { key: 'finance', label: 'Finance & Payouts', icon: '💳' },
    { key: 'marketing', label: 'Marketing & Ads', icon: '📣' },
    { key: 'management', label: 'Property Mgmt', icon: '🏢' },
    { key: 'departments', label: 'All Departments', icon: '🏛️' },
  ];

  let activeTab = 'overview';

  function renderAdminShell(bodyHtml, currentUser) {
    return `<section class="page-wrap view-enter">
      <div class="container">
        <div class="between mb-3">
          <div>
            <span class="badge badge-orange">Command Center</span>
            <h1 style="font-size:1.85rem;margin-top:6px;">RENTPRO Admin & Departments</h1>
            <p class="muted">Signed in as <strong>${esc(currentUser.fullName)}</strong> · ${esc((currentUser.department || currentUser.role).replace(/_/g, ' '))}</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="AdminUI.switchTab('${activeTab}')">↻ Refresh Panel</button>
        </div>
        <div class="admin-layout">
          <aside class="admin-sidebar">
            ${ADMIN_TABS.map(
              (t) => `<button class="admin-nav-btn ${activeTab === t.key ? 'active' : ''}" onclick="AdminUI.switchTab('${t.key}')">
                <span>${t.icon} &nbsp;${t.label}</span>
              </button>`
            ).join('')}
          </aside>
          <div id="admin-tab-body" class="stack">${bodyHtml}</div>
        </div>
      </div>
    </section>`;
  }

  async function render(tab) {
    if (tab) activeTab = tab;
    const container = document.getElementById('main-content');
    const user = window.APP.state.user;
    if (!user || !['admin', 'staff'].includes(user.role)) {
      container.innerHTML = `<div class="page-wrap container"><div class="card"><h2>Admin / Staff Access Required</h2><p class="muted mt-1">Sign in with an admin or department staff account to open the Command Center.</p></div></div>`;
      return;
    }

    container.innerHTML = renderAdminShell(`<div class="card"><div class="skeleton" style="height:220px"></div></div>`, user);
    try {
      const loaders = {
        overview: loadOverview,
        verifications: loadVerifications,
        users: loadUsers,
        bookings: loadBookings,
        requests: loadRequests,
        finance: loadFinance,
        marketing: loadMarketing,
        management: loadManagement,
        departments: loadDepartments,
      };
      const html = await (loaders[activeTab] || loadOverview)();
      const bodyEl = document.getElementById('admin-tab-body');
      if (bodyEl) bodyEl.innerHTML = html;
    } catch (err) {
      const bodyEl = document.getElementById('admin-tab-body');
      if (bodyEl) {
        bodyEl.innerHTML = `<div class="card"><h3>Access / Load Notice</h3><p class="muted mt-1">${esc(err.message)}</p></div>`;
      }
    }
  }

  async function loadOverview() {
    const { kpis, health } = await window.API.get('/admin/overview');
    return `
      <div class="grid-4">
        <div class="kpi-card orange"><div class="kpi-label">Total Users</div><div class="kpi-value">${kpis.totalUsers}</div></div>
        <div class="kpi-card"><div class="kpi-label">Live Properties</div><div class="kpi-value">${kpis.liveProperties}</div></div>
        <div class="kpi-card orange"><div class="kpi-label">Pending Vetting</div><div class="kpi-value">${kpis.pendingVerifications}</div></div>
        <div class="kpi-card"><div class="kpi-label">Special Requests</div><div class="kpi-value">${kpis.openRequests}</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Agents</div><div class="kpi-value">${kpis.activeAgents}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pending Payouts</div><div class="kpi-value">${kpis.pendingWithdrawals}</div></div>
        <div class="kpi-card"><div class="kpi-label">Bookings</div><div class="kpi-value">${kpis.totalBookings}</div></div>
        <div class="kpi-card"><div class="kpi-label">Managed Mandates</div><div class="kpi-value">${kpis.activeMandates}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Financial & Growth Snapshot</h3>
          <div class="stack mt-2">
            <div class="between"><span>Approved Agent Payouts</span><strong>${money(kpis.totalPayoutsApproved)}</strong></div>
            <div class="between"><span>Verification Spend Credited</span><strong>${money(kpis.totalVerificationSpend)}</strong></div>
            <div class="between"><span>Active Platform Ads</span><strong>${kpis.activeAds}</strong></div>
            <div class="between"><span>Active Targeted Surveys</span><strong>${kpis.activeSurveys}</strong></div>
            <div class="between"><span>Email Campaigns Sent</span><strong>${kpis.emailCampaignsCount}</strong></div>
            <div class="between"><span>Suspended Accounts</span><strong style="color:var(--danger)">${kpis.suspendedUsers}</strong></div>
          </div>
        </div>
        <div class="card">
          <h3>Platform Scale & Infrastructure Health</h3>
          <p class="muted mt-1">${esc(health.targetScale)}</p>
          <div class="stack mt-2">
            <div class="bar-row"><span style="width:120px">API Health</span><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><strong>Online</strong></div>
            <div class="bar-row"><span style="width:120px">Runtime</span><div class="bar-track"><div class="bar-fill" style="width:76%"></div></div><strong>${esc(health.nodeVersion)}</strong></div>
            <div class="bar-row"><span style="width:120px">Memory RSS</span><div class="bar-track"><div class="bar-fill" style="width:38%"></div></div><strong>${health.memoryMb} MB</strong></div>
            <div class="bar-row"><span style="width:120px">Uptime</span><div class="bar-track"><div class="bar-fill" style="width:92%"></div></div><strong>${health.uptimeSeconds}s</strong></div>
          </div>
          <p class="muted mt-2">Stateless JWT · Compound MongoDB Indexes · Cloudinary CDN · Horizontal Replica Ready</p>
        </div>
      </div>
    `;
  }

  async function loadVerifications() {
    const { pendingProperties, jobs } = await window.API.get('/verifications/admin/queue');
    return `
      <div class="card">
        <h3>Properties Awaiting Admin Vetting & Dispatch (${pendingProperties.length})</h3>
        <p class="muted mt-1">Unverified listers never publish automatically. Set a verification fee and dispatch to location-matched field agents.</p>
        ${
          !pendingProperties.length
            ? `<p class="muted mt-3">No listings currently pending review 🎉</p>`
            : `<div class="table-wrap mt-2"><table>
              <thead><tr><th>Property</th><th>Location</th><th>Lister</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${pendingProperties
                  .map(
                    (p) => `<tr>
                      <td><strong>${esc(p.title)}</strong><br><span class="muted">${money(p.price)} · ${esc(p.propertyType)}</span></td>
                      <td>${esc(p.location.area)}, ${esc(p.location.city)}<br><span class="muted">${esc(p.location.state)}</span></td>
                      <td>${esc(p.ownerSummary?.fullName || 'Lister')}<br><span class="muted">${esc(p.ownerSummary?.email || '')}</span></td>
                      <td>${statusBadge(p.status)}</td>
                      <td>
                        <div class="row">
                          <button class="btn btn-primary btn-sm" onclick="AdminUI.openDispatchModal('${p.id}','${esc(p.title)}','${esc(p.location.state)}','${esc(p.location.city)}','${esc(p.location.area)}')">Dispatch Agent</button>
                          <button class="btn btn-outline btn-sm" onclick="AdminUI.directDecision('${p.id}','approved')">Fast Approve</button>
                          <button class="btn btn-danger btn-sm" onclick="AdminUI.openDirectReject('${p.id}','${esc(p.title)}')">Decline</button>
                        </div>
                      </td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table></div>`
        }
      </div>

      <div class="card">
        <h3>Agent Verification Jobs & Evidence Reports (${jobs.length})</h3>
        ${
          !jobs.length
            ? `<p class="muted mt-2">No agent jobs dispatched yet.</p>`
            : `<div class="stack mt-2">
              ${jobs
                .map(
                  (j) => `<div class="card" style="padding:16px;background:var(--bg-subtle)">
                    <div class="between">
                      <div>
                        <strong>${esc(j.property?.title || 'Property')}</strong>
                        <span class="muted"> · Fee: <strong>${money(j.feeAmount, j.currency)}</strong></span>
                        <div class="muted">${esc(j.targetLocation?.area || '')}, ${esc(j.targetLocation?.city || '')} · Accepted by: ${esc(j.acceptedBy?.fullName || 'Still pending agent acceptance')} · Declined: ${j.declinedBy?.length || 0}</div>
                      </div>
                      <div class="row">
                        ${statusBadge(j.status)}
                        ${j.walletCredited ? '<span class="badge badge-green">Wallet Credited</span>' : ''}
                      </div>
                    </div>
                    ${
                      j.report?.submittedAt
                        ? `<div class="mt-2" style="background:#fff;border:1px solid var(--border);border-radius:12px;padding:12px">
                            <div class="between">
                              <strong>Evidence Report · Matches Listing: ${j.report.matchesListing ? '✅ YES' : '❌ NO'} · Rating: ${j.report.conditionRating}/5</strong>
                              <span class="muted">${new Date(j.report.submittedAt).toLocaleString()}</span>
                            </div>
                            <p class="muted mt-1">${esc(j.report.agentNotes || 'No extra notes')} ${j.report.gpsNote ? `· GPS: ${esc(j.report.gpsNote)}` : ''}</p>
                            <div class="row mt-2">
                              ${(j.report.evidenceImages || [])
                                .map((img) => `<a href="${mediaUrl(img.url)}" target="_blank"><img src="${mediaUrl(img.url)}" style="width:92px;height:68px;object-fit:cover;border-radius:8px;border:1px solid var(--border)"></a>`)
                                .join('')}
                            </div>
                            ${
                              j.status === 'report_submitted'
                                ? `<div class="row mt-3">
                                    <button class="btn btn-success btn-sm" onclick="AdminUI.reviewJob('${j._id}','approved')">✓ Approve Listing & Credit Agent Wallet</button>
                                    <button class="btn btn-danger btn-sm" onclick="AdminUI.openRejectJobModal('${j._id}')">✕ Decline & Return to Lister</button>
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
      </div>
    `;
  }

  async function openDispatchModal(propertyId, title, state, city, area) {
    const { agents } = await window.API.get(
      `/verifications/admin/matching-agents?state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`
    );
    openModal(`
      <h2>Dispatch Verification Job</h2>
      <p class="muted mt-1">Property: <strong>${esc(title)}</strong> (${esc(area)}, ${esc(city)}, ${esc(state)})</p>
      <form class="stack mt-3" onsubmit="AdminUI.submitDispatch(event,'${propertyId}')">
        <div class="field">
          <label>Verification Service Price (Credited to Agent Wallet on Approval)</label>
          <input class="input" type="number" name="feeAmount" value="25000" min="0" required />
        </div>
        <div class="field">
          <label>Select Location-Matched Verifying Agents (leave unchecked to broadcast to all matching)</label>
          <div class="stack" style="max-height:220px;overflow-y:auto;padding:8px;border:1px solid var(--border);border-radius:12px">
            ${agents
              .map(
                (a) => `<label style="display:flex;align-items:center;gap:10px;text-transform:none;font-weight:500;cursor:pointer">
                  <input type="checkbox" name="agentIds" value="${a.id}" ${a.locationMatched ? 'checked' : ''} />
                  <span><strong>${esc(a.fullName)}</strong> · ${esc(a.location?.area || '')}, ${esc(a.location?.city || '')} ${a.locationMatched ? '<span class="badge badge-green">Location Match</span>' : '<span class="badge badge-slate">Other Region</span>'}</span>
                </label>`
              )
              .join('') || '<p class="muted">No active verifying agents registered.</p>'}
          </div>
        </div>
        <button class="btn btn-primary" type="submit">Dispatch Verification Offer</button>
      </form>
    `);
  }

  async function submitDispatch(e, propertyId) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const agentIds = fd.getAll('agentIds');
    const feeAmount = Number(fd.get('feeAmount'));
    try {
      const res = await window.API.post('/verifications/admin/dispatch', { propertyId, agentIds, feeAmount });
      toast(res.message, 'success');
      closeModal();
      render('verifications');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function reviewJob(jobId, decision, message = '', requiredFixes = '', creditAgentOnReject = false) {
    try {
      const res = await window.API.post(`/verifications/admin/${jobId}/review`, {
        decision,
        message,
        requiredFixes: requiredFixes.split('\n').filter(Boolean),
        creditAgentOnReject,
      });
      toast(res.message, 'success');
      closeModal();
      render('verifications');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openRejectJobModal(jobId) {
    openModal(`
      <h2>Decline Listing & Send Fixes</h2>
      <form class="stack mt-2" onsubmit="event.preventDefault();AdminUI.reviewJob('${jobId}','rejected',this.msg.value,this.fixes.value,this.credit.checked)">
        <div class="field"><label>Reason for Rejection (Sent to Lister)</label><textarea class="textarea" name="msg" required placeholder="Explain what did not match during agent inspection..."></textarea></div>
        <div class="field"><label>Required Fixes (One per line)</label><textarea class="textarea" name="fixes" placeholder="Upload clearer living room photos&#10;Correct exact bedroom count"></textarea></div>
        <label style="display:flex;gap:8px;align-items:center;font-size:0.88rem"><input type="checkbox" name="credit" checked /> Still credit agent wallet for completing the physical field visit</label>
        <button class="btn btn-danger" type="submit">Decline & Return to Lister</button>
      </form>
    `, { size: 'narrow' });
  }

  function openDirectReject(propertyId, title) {
    openModal(`
      <h2>Decline Listing</h2>
      <p class="muted mt-1">${esc(title)}</p>
      <form class="stack mt-2" onsubmit="event.preventDefault();AdminUI.directDecision('${propertyId}','rejected',this.msg.value,this.fixes.value)">
        <div class="field"><label>Rejection Message</label><textarea class="textarea" name="msg" required></textarea></div>
        <div class="field"><label>Required Fixes (One per line)</label><textarea class="textarea" name="fixes"></textarea></div>
        <button class="btn btn-danger" type="submit">Return to Lister</button>
      </form>
    `, { size: 'narrow' });
  }

  async function directDecision(propertyId, decision, message = '', fixes = '') {
    try {
      const res = await window.API.post(`/verifications/admin/property/${propertyId}/direct-decision`, {
        decision,
        message,
        requiredFixes: fixes.split('\n').filter(Boolean),
      });
      toast(res.message, 'success');
      closeModal();
      render('verifications');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadUsers() {
    const { users } = await window.API.get('/admin/users');
    return `
      <div class="card">
        <div class="between mb-2">
          <div>
            <h3>Users, Verifying Agents & Staff (${users.length})</h3>
            <p class="muted">Suspend user/staff logins immediately, grant verified auto-listing status, or onboard new department staff.</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="AdminUI.openCreateStaffModal()">+ Add Staff Member</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Name & Email</th><th>Role / Dept</th><th>Location</th><th>Auto-List</th><th>Status</th><th>Controls</th></tr></thead>
          <tbody>
            ${users
              .map(
                (u) => `<tr>
                  <td><strong>${esc(u.fullName)}</strong><br><span class="muted">${esc(u.email)} · ${esc(u.phone)}</span></td>
                  <td><span class="badge badge-orange">${esc(u.role)}</span>${u.department ? `<br><span class="muted">${esc(u.department.replace(/_/g, ' '))}</span>` : ''}</td>
                  <td>${esc(u.location?.city || '')} ${esc(u.location?.state || '')}</td>
                  <td>
                    <button class="btn btn-sm ${u.isVerifiedForAutoListing ? 'btn-soft' : 'btn-outline'}" onclick="AdminUI.toggleAutoList('${u.id}',${!u.isVerifiedForAutoListing})">
                      ${u.isVerifiedForAutoListing ? '✓ Verified' : 'Verify'}
                    </button>
                  </td>
                  <td>${statusBadge(u.status)}</td>
                  <td>
                    ${
                      u.status === 'suspended'
                        ? `<button class="btn btn-success btn-sm" onclick="AdminUI.setUserStatus('${u.id}','active')">Restore</button>`
                        : `<button class="btn btn-danger btn-sm" onclick="AdminUI.promptSuspend('${u.id}','${esc(u.fullName)}')">Suspend</button>`
                    }
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table></div>
      </div>
    `;
  }

  function openCreateStaffModal() {
    openModal(`
      <h2>Add Department Staff Member</h2>
      <form class="stack mt-2" onsubmit="AdminUI.submitCreateStaff(event)">
        <div class="grid-2">
          <div class="field"><label>Full Name</label><input class="input" name="fullName" required /></div>
          <div class="field"><label>Email</label><input class="input" type="email" name="email" required /></div>
          <div class="field"><label>Phone</label><input class="input" name="phone" required /></div>
          <div class="field"><label>Temp Password</label><input class="input" type="password" name="password" required minlength="6" /></div>
          <div class="field"><label>Department</label>
            <select class="select" name="department" required>
              <option value="executive">Executive</option>
              <option value="finance">Finance & Treasury</option>
              <option value="marketing">Marketing & Growth</option>
              <option value="verification_ops">Verification Ops</option>
              <option value="property_management">Property Management</option>
              <option value="customer_support">Customer Support</option>
              <option value="trust_legal">Trust, Safety & Legal</option>
              <option value="sales_partnerships">Sales & Partnerships</option>
              <option value="product_engineering">Product & Engineering</option>
            </select>
          </div>
          <div class="field"><label>Job Title</label><input class="input" name="jobTitle" placeholder="e.g. Payout Analyst" required /></div>
        </div>
        <button class="btn btn-primary" type="submit">Create Staff Account</button>
      </form>
    `);
  }

  async function submitCreateStaff(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await window.API.post('/admin/staff', payload);
      toast(res.message, 'success');
      closeModal();
      render('users');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleAutoList(userId, nextVal) {
    try {
      const res = await window.API.patch(`/admin/users/${userId}/verify-autolist`, { isVerifiedForAutoListing: nextVal });
      toast(res.message, 'success');
      render('users');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function promptSuspend(userId, name) {
    openModal(`
      <h2>Suspend ${esc(name)}?</h2>
      <p class="muted mt-1">All active JWT sessions and refresh tokens will be immediately revoked across web & mobile.</p>
      <form class="stack mt-2" onsubmit="event.preventDefault();AdminUI.setUserStatus('${userId}','suspended',this.reason.value)">
        <div class="field"><label>Suspension Reason</label><textarea class="textarea" name="reason" required placeholder="Policy violation, fraudulent listing attempt, or leave of absence..."></textarea></div>
        <button class="btn btn-danger" type="submit">Confirm Suspension</button>
      </form>
    `, { size: 'narrow' });
  }

  async function setUserStatus(userId, status, reason = '') {
    try {
      const res = await window.API.patch(`/admin/users/${userId}/status`, { status, reason });
      toast(res.message, 'success');
      closeModal();
      render('users');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadBookings() {
    const { bookings } = await window.API.get('/bookings/admin');
    return `
      <div class="card">
        <h3>Platform-Wide Inspection Bookings (${bookings.length})</h3>
        <div class="table-wrap mt-2"><table>
          <thead><tr><th>Property</th><th>Requester</th><th>Lister</th><th>Schedule</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${bookings
              .map(
                (b) => `<tr>
                  <td><strong>${esc(b.property?.title || '')}</strong><br><span class="muted">${esc(b.visitType)}</span></td>
                  <td>${esc(b.requester?.fullName || '')}</td>
                  <td>${esc(b.lister?.fullName || '')}</td>
                  <td>${esc(b.scheduledDate)}<br><span class="muted">${esc(b.timeSlot)}</span></td>
                  <td>${statusBadge(b.status)}</td>
                  <td>
                    <div class="row">
                      <button class="btn btn-success btn-sm" onclick="AdminUI.updateBooking('${b._id}','confirmed')">Confirm</button>
                      <button class="btn btn-soft btn-sm" onclick="AdminUI.updateBooking('${b._id}','completed')">Complete</button>
                      <button class="btn btn-outline btn-sm" onclick="AdminUI.updateBooking('${b._id}','cancelled')">Cancel</button>
                    </div>
                  </td>
                </tr>`
              )
              .join('') || '<tr><td colspan="6" class="muted">No bookings yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    `;
  }

  async function updateBooking(id, status) {
    try {
      await window.API.patch(`/bookings/${id}`, { status, note: `Admin set booking to ${status}` });
      toast(`Booking marked ${status}`, 'success');
      render('bookings');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadRequests() {
    const { requests } = await window.API.get('/requests/admin');
    return `
      <div class="card">
        <h3>Special Natural-Language Property Requests (${requests.length})</h3>
        <div class="stack mt-2">
          ${requests
            .map(
              (r) => `<div class="card" style="background:var(--bg-subtle);padding:16px">
                <div class="between">
                  <div>
                    <strong>${esc(r.user?.fullName || 'User')}</strong> <span class="muted">(${esc(r.user?.email || '')})</span>
                    <p style="margin:6px 0;font-weight:600">"${esc(r.queryText)}"</p>
                    <div class="row">
                      ${(r.parsedCriteria?.locations || []).map((l) => `<span class="badge badge-orange">📍 ${esc(l)}</span>`).join('')}
                      ${r.parsedCriteria?.bedrooms ? `<span class="badge badge-white">${r.parsedCriteria.bedrooms} beds</span>` : ''}
                      ${(r.parsedCriteria?.amenities || []).map((a) => `<span class="badge badge-blue">${esc(a)}</span>`).join('')}
                      <span class="badge badge-slate">${r.matchCount} auto-matches</span>
                    </div>
                  </div>
                  ${statusBadge(r.status)}
                </div>
                <form class="row mt-2" onsubmit="AdminUI.replyRequest(event,'${r._id}')">
                  <input class="input" style="flex:1" name="message" placeholder="Send update / matched options to user..." required />
                  <select class="select" name="status" style="width:160px">
                    <option value="options_shared">Options Shared</option>
                    <option value="in_review">In Review</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="fulfilled">Fulfilled</option>
                  </select>
                  <button class="btn btn-primary btn-sm" type="submit">Send Update</button>
                </form>
              </div>`
            )
            .join('') || '<p class="muted">No special requests yet.</p>'}
        </div>
      </div>
    `;
  }

  async function replyRequest(e, id) {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await window.API.post(`/requests/${id}/followup`, { message: fd.get('message'), status: fd.get('status') });
      toast(res.message, 'success');
      render('requests');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadFinance() {
    const { summary, withdrawals, transactions } = await window.API.get('/admin/finance/summary');
    return `
      <div class="grid-4">
        <div class="kpi-card orange"><div class="kpi-label">Pending Payouts</div><div class="kpi-value">${money(summary.pendingWithdrawalsAmount)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Approved Payouts</div><div class="kpi-value">${money(summary.approvedWithdrawalsAmount)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Mgmt Contracts</div><div class="kpi-value">${summary.activeManagedContracts}</div></div>
        <div class="kpi-card"><div class="kpi-label">Est. Mgmt Fees</div><div class="kpi-value">${money(summary.estimatedMgmtRevenue)}</div></div>
      </div>
      <div class="card">
        <h3>Agent Withdrawal Requests (${withdrawals.length})</h3>
        <div class="table-wrap mt-2"><table>
          <thead><tr><th>Agent</th><th>Amount</th><th>Bank Account</th><th>Status</th><th>Decision</th></tr></thead>
          <tbody>
            ${withdrawals
              .map(
                (w) => `<tr>
                  <td><strong>${esc(w.agent?.fullName || '')}</strong><br><span class="muted">${esc(w.agent?.email || '')}</span></td>
                  <td><strong>${money(w.amount, w.currency)}</strong></td>
                  <td>${esc(w.bankDetails?.bankName || '')}<br><span class="muted">${esc(w.bankDetails?.accountNumber || '')} · ${esc(w.bankDetails?.accountName || '')}</span></td>
                  <td>${statusBadge(w.status)}${w.declineReason ? `<br><span class="muted">${esc(w.declineReason)}</span>` : ''}${w.payoutReference ? `<br><span class="muted">Ref: ${esc(w.payoutReference)}</span>` : ''}</td>
                  <td>
                    ${
                      w.status === 'pending'
                        ? `<div class="row">
                            <button class="btn btn-success btn-sm" onclick="AdminUI.approvePayout('${w._id}')">Approve Payout</button>
                            <button class="btn btn-danger btn-sm" onclick="AdminUI.openDeclinePayout('${w._id}')">Decline</button>
                          </div>`
                        : '<span class="muted">Processed</span>'
                    }
                  </td>
                </tr>`
              )
              .join('') || '<tr><td colspan="5" class="muted">No withdrawal requests.</td></tr>'}
          </tbody>
        </table></div>
      </div>
      <div class="card">
        <h3>Wallet Ledger Audit Log</h3>
        <div class="table-wrap mt-2"><table>
          <thead><tr><th>Ref</th><th>User</th><th>Type</th><th>Amount</th><th>Balance After</th><th>Description</th></tr></thead>
          <tbody>
            ${transactions
              .slice(0, 25)
              .map(
                (t) => `<tr>
                  <td><code>${esc(t.reference)}</code></td>
                  <td>${esc(t.user?.fullName || '')}</td>
                  <td>${esc(t.type.replace(/_/g, ' '))}</td>
                  <td style="color:${t.direction === 'credit' ? 'var(--success)' : 'var(--danger)'};font-weight:700">${t.direction === 'credit' ? '+' : '-'}${money(t.amount, t.currency)}</td>
                  <td>${money(t.balanceAfter, t.currency)}</td>
                  <td>${esc(t.description)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table></div>
      </div>
    `;
  }

  async function approvePayout(id) {
    try {
      const res = await window.API.post(`/wallet/admin/withdrawals/${id}/process`, { decision: 'approved' });
      toast(res.message, 'success');
      render('finance');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openDeclinePayout(id) {
    openModal(`
      <h2>Decline Withdrawal & Refund Wallet</h2>
      <form class="stack mt-2" onsubmit="event.preventDefault();AdminUI.submitDeclinePayout('${id}',this.reason.value)">
        <div class="field"><label>Required Decline Reason (Sent to Agent)</label><textarea class="textarea" name="reason" required placeholder="e.g. Account name does not match verified agent name"></textarea></div>
        <button class="btn btn-danger" type="submit">Decline & Refund Balance</button>
      </form>
    `, { size: 'narrow' });
  }

  async function submitDeclinePayout(id, declineReason) {
    try {
      const res = await window.API.post(`/wallet/admin/withdrawals/${id}/process`, { decision: 'declined', declineReason });
      toast(res.message, 'success');
      closeModal();
      render('finance');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadMarketing() {
    const { metrics, ads, surveys, emailCampaigns } = await window.API.get('/marketing/admin/overview');
    return `
      <div class="grid-4">
        <div class="kpi-card orange"><div class="kpi-label">Active Ads</div><div class="kpi-value">${metrics.activeAds}</div></div>
        <div class="kpi-card"><div class="kpi-label">Impressions / Clicks</div><div class="kpi-value">${metrics.totalImpressions} / ${metrics.totalClicks}</div></div>
        <div class="kpi-card"><div class="kpi-label">Survey Responses</div><div class="kpi-value">${metrics.totalSurveyResponses}</div></div>
        <div class="kpi-card"><div class="kpi-label">Bulk Emails Sent</div><div class="kpi-value">${metrics.emailsSent}</div></div>
      </div>

      <div class="card">
        <div class="between mb-2">
          <h3>Platform Ad Management (${ads.length})</h3>
          <button class="btn btn-primary btn-sm" onclick="AdminUI.openAdModal()">+ Create Ad</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Campaign</th><th>Placement</th><th>Impr. / Clicks</th><th>Status</th><th>Toggle</th></tr></thead>
          <tbody>
            ${ads
              .map(
                (a) => `<tr>
                  <td><strong>${esc(a.title)}</strong><br><span class="muted">${esc(a.headline)}</span></td>
                  <td>${esc(a.placement.replace(/_/g, ' '))}</td>
                  <td>${a.impressions} / ${a.clicks}</td>
                  <td>${statusBadge(a.status)}</td>
                  <td><button class="btn btn-outline btn-sm" onclick="AdminUI.toggleAd('${a._id}','${a.status === 'active' ? 'paused' : 'active'}')">${a.status === 'active' ? 'Pause' : 'Activate'}</button></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="between mb-2">
            <h3>Targeted Surveys (${surveys.length})</h3>
            <button class="btn btn-soft btn-sm" onclick="AdminUI.openSurveyModal()">+ Launch Survey</button>
          </div>
          <div class="stack">
            ${surveys
              .map(
                (s) => `<div style="border:1px solid var(--border);border-radius:12px;padding:12px">
                  <div class="between"><strong>${esc(s.title)}</strong><span class="badge badge-orange">${s.responseCount} responses</span></div>
                  <p class="muted mt-1">${esc(s.description)}</p>
                  <button class="btn btn-outline btn-sm mt-2" onclick="AdminUI.viewSurveyResults('${s._id}')">View Analytics</button>
                </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="card">
          <h3>Independent Email Ads & Bulk Promotions</h3>
          <form class="stack mt-2" onsubmit="AdminUI.sendEmailCampaign(event)">
            <div class="field"><label>Campaign Name</label><input class="input" name="name" placeholder="Weekend Luxury Deals" required /></div>
            <div class="grid-2">
              <div class="field"><label>Type</label>
                <select class="select" name="campaignType">
                  <option value="bulk_promo">Bulk Email Promotion</option>
                  <option value="independent_ad">Independent Email Ad</option>
                  <option value="newsletter">Newsletter</option>
                </select>
              </div>
              <div class="field"><label>Target Role</label>
                <select class="select" name="role">
                  <option value="">All Roles</option>
                  <option value="renter">Renters Only</option>
                  <option value="buyer">Buyers Only</option>
                  <option value="landlord">Landlords Only</option>
                  <option value="agent">Agents Only</option>
                </select>
              </div>
            </div>
            <div class="field"><label>Target State (optional)</label><input class="input" name="state" placeholder="e.g. Lagos" /></div>
            <div class="field"><label>Email Subject</label><input class="input" name="subject" placeholder="Exclusive Verified Ocean-View Homes in Lekki" required /></div>
            <div class="field"><label>Email Body (supports {{name}})</label><textarea class="textarea" name="bodyHtml" required>Hi {{name}}, explore newly verified RENTPRO listings with zero hidden fees!</textarea></div>
            <div class="row">
              <button class="btn btn-outline btn-sm" type="button" onclick="AdminUI.previewAudience(this.form)">Preview Audience Count</button>
              <button class="btn btn-primary btn-sm" type="submit">Send Email Campaign</button>
            </div>
            <div id="audience-preview" class="muted"></div>
          </form>
          ${emailCampaigns.length ? `<div class="mt-3"><strong>Recent Campaigns:</strong>${emailCampaigns.slice(0, 4).map((c) => `<div class="between mt-1 muted"><span>${esc(c.name)}</span><span>${c.deliveredCount}/${c.recipientCount} delivered</span></div>`).join('')}</div>` : ''}
        </div>
      </div>
    `;
  }

  function openAdModal() {
    openModal(`
      <h2>Create Platform Ad Campaign</h2>
      <form class="stack mt-2" onsubmit="AdminUI.submitAd(event)">
        <div class="field"><label>Internal Title</label><input class="input" name="title" required /></div>
        <div class="field"><label>Headline</label><input class="input" name="headline" required /></div>
        <div class="field"><label>Description</label><textarea class="textarea" name="bodyText"></textarea></div>
        <div class="grid-2">
          <div class="field"><label>Placement</label><select class="select" name="placement"><option value="hero_banner">Hero Banner</option><option value="feed_inline">Feed Inline</option><option value="sidebar_card">Sidebar Card</option></select></div>
          <div class="field"><label>CTA Label</label><input class="input" name="ctaLabel" value="Explore Now" /></div>
        </div>
        <button class="btn btn-primary" type="submit">Publish Ad</button>
      </form>
    `);
  }

  async function submitAd(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await window.API.post('/marketing/admin/ads', payload);
      toast('Ad campaign live!', 'success');
      closeModal();
      render('marketing');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleAd(id, status) {
    await window.API.patch(`/marketing/admin/ads/${id}`, { status });
    toast(`Ad ${status}`, 'success');
    render('marketing');
  }

  function openSurveyModal() {
    openModal(`
      <h2>Launch Targeted Survey</h2>
      <form class="stack mt-2" onsubmit="AdminUI.submitSurvey(event)">
        <div class="field"><label>Survey Title</label><input class="input" name="title" required /></div>
        <div class="field"><label>Description</label><input class="input" name="description" /></div>
        <div class="field"><label>Target Role</label><select class="select" name="role"><option value="">All Users</option><option value="renter">Renters</option><option value="buyer">Buyers</option><option value="landlord">Landlords</option></select></div>
        <div class="field"><label>Question 1</label><input class="input" name="q1" value="Which location should we prioritize for verified homes?" required /></div>
        <div class="field"><label>Options (comma separated)</label><input class="input" name="opts" value="Lekki / Ajah, Victoria Island, Ikeja, Abuja, Port Harcourt" /></div>
        <button class="btn btn-primary" type="submit">Launch Survey</button>
      </form>
    `);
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
      toast('Survey launched!', 'success');
      closeModal();
      render('marketing');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function viewSurveyResults(id) {
    const { survey, totalResponses, summary } = await window.API.get(`/marketing/admin/surveys/${id}/results`);
    openModal(`
      <h2>${esc(survey.title)} — Results</h2>
      <p class="muted mt-1">Total responses: <strong>${totalResponses}</strong></p>
      <div class="stack mt-3">
        ${summary
          .map(
            (q) => `<div class="card"><strong>${esc(q.text)}</strong>
              ${Object.entries(q.counts || {})
                .map(
                  ([k, v]) => `<div class="bar-row"><span style="min-width:120px">${esc(k)}</span><div class="bar-track"><div class="bar-fill" style="width:${totalResponses ? Math.round((v / totalResponses) * 100) : 0}%"></div></div><strong>${v}</strong></div>`
                )
                .join('') || '<p class="muted mt-1">No responses yet.</p>'}
            </div>`
          )
          .join('')}
      </div>
    `);
  }

  async function previewAudience(form) {
    const fd = new FormData(form);
    const filters = {
      roles: fd.get('role') ? [fd.get('role')] : [],
      states: fd.get('state') ? [fd.get('state')] : [],
      marketingOptInOnly: true,
    };
    const res = await window.API.post('/marketing/admin/email/preview-audience', { filters });
    const el = document.getElementById('audience-preview');
    if (el) el.innerHTML = `<strong>${res.count}</strong> matching active user(s) would receive this email.`;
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
        filters: {
          roles: fd.get('role') ? [fd.get('role')] : [],
          states: fd.get('state') ? [fd.get('state')] : [],
          marketingOptInOnly: true,
        },
      });
      toast(res.message, 'success');
      render('marketing');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadManagement() {
    const { mandates } = await window.API.get('/management/admin');
    return `
      <div class="card">
        <h3>Property & Landlord-Renter Relationship Mandates (${mandates.length})</h3>
        <div class="table-wrap mt-2"><table>
          <thead><tr><th>Requester</th><th>Type</th><th>Plan</th><th>Property / Notes</th><th>Status</th><th>Update</th></tr></thead>
          <tbody>
            ${mandates
              .map(
                (m) => `<tr>
                  <td><strong>${esc(m.requester?.fullName || '')}</strong><br><span class="muted">${esc(m.requester?.role || '')}</span></td>
                  <td><span class="badge badge-blue">${m.mandateType === 'landlord_property_management' ? 'Landlord Mgmt' : 'Renter Mediation'}</span></td>
                  <td>${esc(m.plan.replace(/_/g, ' '))} (${m.feePercentage}%)</td>
                  <td>${esc(m.property?.title || m.externalPropertySummary || '')}<br><span class="muted">${esc(m.notes || '')}</span></td>
                  <td>${statusBadge(m.status)}</td>
                  <td>
                    <div class="row">
                      <button class="btn btn-success btn-sm" onclick="AdminUI.updateMandate('${m._id}','active')">Activate</button>
                      <button class="btn btn-outline btn-sm" onclick="AdminUI.updateMandate('${m._id}','under_review')">Review</button>
                    </div>
                  </td>
                </tr>`
              )
              .join('') || '<tr><td colspan="6" class="muted">No mandates yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    `;
  }

  async function updateMandate(id, status) {
    await window.API.patch(`/management/admin/${id}`, { status, note: `Status updated to ${status}` });
    toast('Mandate updated', 'success');
    render('management');
  }

  async function loadDepartments() {
    const [{ departments }, { tickets }] = await Promise.all([
      window.API.get('/admin/departments'),
      window.API.get('/admin/tickets'),
    ]);
    return `
      <div class="card">
        <h3>Complete RENTPRO Organizational Blueprint (9 Essential Departments)</h3>
        <p class="muted mt-1">Why every department is needed to scale RENTPRO safely past 1,000,000 users — plus job roles & live staffing.</p>
      </div>
      <div class="grid-2">
        ${departments
          .map(
            (d) => `<div class="card card-hover">
              <div class="between">
                <h4>${esc(d.name)}</h4>
                <div class="row">
                  <span class="badge badge-orange">${d.staffCount} staff</span>
                  <span class="badge badge-slate">${d.openTickets} open tickets</span>
                </div>
              </div>
              <p class="muted mt-2"><strong>Why Needed:</strong> ${esc(d.whyNeeded)}</p>
              <div class="mt-2">
                <strong style="font-size:0.8rem">KEY JOB ROLES:</strong>
                <ul style="margin:6px 0 0 18px;padding:0;font-size:0.84rem;color:var(--ink-secondary)">
                  ${d.roles.map((r) => `<li><strong>${esc(r.title)}:</strong> ${esc(r.responsibility)}</li>`).join('')}
                </ul>
              </div>
              <div class="row mt-2">
                ${d.coreKPIs.map((k) => `<span class="badge badge-white" style="border:1px solid var(--border)">${esc(k)}</span>`).join('')}
              </div>
            </div>`
          )
          .join('')}
      </div>
      <div class="card">
        <h3>Cross-Department Ticket Queue (${tickets.length})</h3>
        <div class="table-wrap mt-2"><table>
          <thead><tr><th>Subject</th><th>Department</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${tickets
              .map(
                (t) => `<tr>
                  <td><strong>${esc(t.subject)}</strong><br><span class="muted">${esc(t.description)}</span></td>
                  <td>${esc(t.department.replace(/_/g, ' '))}</td>
                  <td>${esc(t.priority)}</td>
                  <td>${statusBadge(t.status)}</td>
                  <td><button class="btn btn-success btn-sm" onclick="AdminUI.resolveTicket('${t._id}')">Mark Resolved</button></td>
                </tr>`
              )
              .join('') || '<tr><td colspan="5" class="muted">No tickets open.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    `;
  }

  async function resolveTicket(id) {
    await window.API.patch(`/admin/tickets/${id}`, { status: 'resolved', resolutionNote: 'Resolved by department admin' });
    toast('Ticket marked resolved', 'success');
    render('departments');
  }

  window.AdminUI = {
    render,
    switchTab: (tab) => render(tab),
    openDispatchModal,
    submitDispatch,
    reviewJob,
    openRejectJobModal,
    openDirectReject,
    directDecision,
    openCreateStaffModal,
    submitCreateStaff,
    toggleAutoList,
    promptSuspend,
    setUserStatus,
    updateBooking,
    replyRequest,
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
    updateMandate,
    resolveTicket,
  };
})();
