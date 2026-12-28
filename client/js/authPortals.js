(function () {
  const { esc, icon, logoSvg, applyDeptTheme, renderOtpBoxes, wireOtpBoxes, readOtpValue, toast } = window.UI;

  let pendingOtp = null; // { email, purpose, portal, redirectPath, dark, accent }
  let resendTimer = null;
  let resendSeconds = 0;

  function startResendCountdown(seconds = 45) {
    clearInterval(resendTimer);
    resendSeconds = seconds;
    const tick = () => {
      const btn = document.getElementById('otp-resend-btn');
      if (!btn) {
        clearInterval(resendTimer);
        return;
      }
      if (resendSeconds > 0) {
        btn.disabled = true;
        btn.textContent = `Resend code in ${resendSeconds}s`;
        resendSeconds -= 1;
      } else {
        btn.disabled = false;
        btn.textContent = 'Resend code';
        clearInterval(resendTimer);
      }
    };
    tick();
    resendTimer = setInterval(tick, 1000);
  }

  function showPortalError(msg) {
    const el = document.getElementById('portal-err');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function clearPortalError() {
    const el = document.getElementById('portal-err');
    if (!el) return;
    el.classList.add('hidden');
    el.textContent = '';
  }

  function hideChromeForFullScreen() {
    document.getElementById('navbar').innerHTML = '';
    document.getElementById('navbar').classList.add('hidden');
    document.getElementById('footer').innerHTML = '';
    document.getElementById('footer').classList.add('hidden');
    document.body.classList.remove('mode-workspace');
  }

  /* ==================== 1. CONSUMER USER LOGIN / REGISTER (/login, /register) ==================== */
  function renderConsumerAuth(mode = 'login') {
    hideChromeForFullScreen();
    applyDeptTheme('executive');
    pendingOtp = null;

    const main = document.getElementById('main-content');
    main.innerHTML = `<section class="portal-page view-enter">
      <div class="portal-aside consumer">
        <div class="portal-aside-grid"></div>
        <div style="position:relative;z-index:2">
          <button class="brand" onclick="APP.go('/')">
            ${logoSvg('brand-mark', '#FFFFFF').replace(/stroke="#FFFFFF"/g, 'stroke="#F97316"').replace(/fill="#FFFFFF"/g, 'fill="#F97316"').replace(/fill="#FFF7ED"/g, 'fill="#FED7AA"')}
            <span class="wordmark light">RENTPRO</span>
          </button>
        </div>
        <div class="portal-aside-content">
          <div class="portal-badge">${icon('checkShield')} Verified Property Marketplace</div>
          <h1>Find, verify, and move in with complete peace of mind.</h1>
          <p>Access verified apartments, houses, commercial spaces, and land with protected seller privacy, smart natural-language matching, and guided inspections.</p>
          <div class="portal-feature-list">
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Exact street location & seller details stay private until confirmed booking</span></div>
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Email OTP protection on registration and every sign-in</span></div>
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Instant re-listing for previously rented properties</span></div>
          </div>
        </div>
        <div class="portal-aside-foot">
          <span>© ${new Date().getFullYear()} RENTPRO</span>
          <a href="javascript:void(0)" onclick="APP.go('/')" style="color:#fff;font-weight:600">← Back to marketplace</a>
        </div>
      </div>

      <div class="portal-main">
        <div class="portal-mobile-head">
          <button class="brand" onclick="APP.go('/')">${logoSvg()}<span class="wordmark">RENT<span>PRO</span></span></button>
          <span class="badge badge-brand-soft">User Portal</span>
        </div>
        <div class="portal-form-wrap ${mode === 'register' ? 'wide' : ''}">
          <div class="row mb-3" style="justify-content:space-between">
            <button class="btn btn-ghost btn-sm" onclick="APP.go('/')">${icon('arrowLeft')} Explore listings</button>
            <div class="row" style="gap:4px;background:var(--bg-muted);padding:4px;border-radius:12px">
              <button class="btn btn-xs ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}" onclick="APP.go('/login')">Sign In</button>
              <button class="btn btn-xs ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}" onclick="APP.go('/register')">Create Account</button>
            </div>
          </div>

          <h2 class="portal-title">${mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
          <p class="portal-sub">${mode === 'login' ? 'For renters, buyers, and property landlords.' : 'Join as a renter, buyer, or landlord. Verify your email with a one-time passcode.'}</p>

          <div id="portal-err" class="portal-err hidden mt-2"></div>

          ${
            mode === 'login'
              ? `<form class="stack mt-3" onsubmit="AuthPortals.submitLogin(event,'user','/',false)">
                  <div class="field">
                    <label>Email address</label>
                    <div class="input-icon-wrap">${icon('mail')}<input class="input" type="email" name="email" placeholder="name@domain.com" autocomplete="email" required /></div>
                  </div>
                  <div class="field">
                    <label>Password</label>
                    <div class="input-icon-wrap">
                      ${icon('lock')}
                      <input class="input" type="password" name="password" placeholder="Enter your password" autocomplete="current-password" required />
                      <button type="button" class="pw-toggle" onclick="UI.togglePw(this)" aria-label="Toggle password">${icon('eye')}</button>
                    </div>
                  </div>
                  <button class="btn btn-primary btn-lg btn-block mt-1" type="submit">Continue with email OTP ${icon('arrowRight')}</button>
                </form>
                <p class="muted mt-3" style="text-align:center">New to RENTPRO? <a href="javascript:void(0)" onclick="APP.go('/register')" style="color:var(--brand-hover);font-weight:700">Create a free account</a></p>`
              : `<form class="stack mt-3" onsubmit="AuthPortals.submitRegister(event,'user','/',false)">
                  <div class="field">
                    <label>I am joining as</label>
                    <div class="portal-role-grid">
                      <button type="button" class="portal-role-opt selected" data-role="renter" onclick="AuthPortals.pickConsumerRole(this)">Renter</button>
                      <button type="button" class="portal-role-opt" data-role="buyer" onclick="AuthPortals.pickConsumerRole(this)">Buyer</button>
                      <button type="button" class="portal-role-opt" data-role="landlord" onclick="AuthPortals.pickConsumerRole(this)">Landlord</button>
                    </div>
                    <input type="hidden" name="role" id="consumer-role-input" value="renter" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label>Full name</label><input class="input" name="fullName" placeholder="Your full name" required /></div>
                    <div class="field"><label>Phone number</label><input class="input" name="phone" placeholder="Mobile number" required /></div>
                    <div class="field"><label>Email address</label><input class="input" type="email" name="email" placeholder="name@domain.com" required /></div>
                    <div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="Min. 6 characters" minlength="6" required /></div>
                    <div class="field"><label>State</label><input class="input" name="state" placeholder="State or region" required /></div>
                    <div class="field"><label>City</label><input class="input" name="city" placeholder="City" required /></div>
                  </div>
                  <div class="grid-2">
                    <div class="field"><label>Area / neighborhood</label><input class="input" name="area" placeholder="Optional neighborhood" /></div>
                    <div class="field"><label>Occupation</label><input class="input" name="occupation" placeholder="Optional occupation" /></div>
                  </div>
                  <button class="btn btn-primary btn-lg btn-block mt-1" type="submit">Create account & verify email ${icon('arrowRight')}</button>
                </form>
                <p class="muted mt-3" style="text-align:center">Already have an account? <a href="javascript:void(0)" onclick="APP.go('/login')" style="color:var(--brand-hover);font-weight:700">Sign in</a></p>`
          }
        </div>
      </div>
    </section>`;
  }

  function pickConsumerRole(btn) {
    btn.parentElement.querySelectorAll('.portal-role-opt').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    document.getElementById('consumer-role-input').value = btn.dataset.role;
  }

  /* ==================== 2. FIELD VERIFYING AGENT PORTAL (/agent/login, /agent/register) ==================== */
  function renderAgentAuth(mode = 'login') {
    hideChromeForFullScreen();
    applyDeptTheme('verification_ops');
    pendingOtp = null;

    document.getElementById('main-content').innerHTML = `<section class="portal-page dark-surface view-enter">
      <div class="portal-aside dept-theme">
        <div class="portal-aside-grid"></div>
        <div style="position:relative;z-index:2">
          <button class="brand" onclick="APP.go('/')">
            ${logoSvg('brand-mark', '#D97706')}
            <span class="wordmark light">RENT<span style="color:#FBBF24">PRO</span></span>
          </button>
        </div>
        <div class="portal-aside-content">
          <div class="portal-badge">${icon('camera')} Field Agent Partner Portal</div>
          <h1>Inspect properties in your area and earn per verification.</h1>
          <p>Receive location-matched inspection offers, upload on-site photographic evidence, get credited automatically to your wallet, and withdraw anytime.</p>
          <div class="portal-feature-list">
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Jobs matched to your registered states, cities, and neighborhoods</span></div>
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Accept or decline freely — declined offers stay pending for peers</span></div>
            <div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>Instant wallet credit upon report approval & bank withdrawals</span></div>
          </div>
        </div>
        <div class="portal-aside-foot">
          <span>Verified Field Partner Network</span>
          <a href="javascript:void(0)" onclick="APP.go('/')" style="color:#fff">← Marketplace</a>
        </div>
      </div>

      <div class="portal-main">
        <div class="portal-mobile-head">
          <button class="brand" onclick="APP.go('/')">${logoSvg('brand-mark', '#D97706')}<span class="wordmark light">RENT<span style="color:#FBBF24">PRO</span></span></button>
          <span class="badge badge-dept">Agent Portal</span>
        </div>
        <div class="portal-form-wrap ${mode === 'register' ? 'wide' : ''}">
          <div class="between mb-3">
            <span class="badge badge-dept">${icon('checkShield')} Verifying Agents Only</span>
            <div class="row" style="gap:4px">
              <button class="btn btn-xs ${mode === 'login' ? 'btn-dept' : 'btn-ghost'}" style="color:${mode === 'login' ? '#fff' : '#94a3b8'}" onclick="APP.go('/agent/login')">Sign In</button>
              <button class="btn btn-xs ${mode === 'register' ? 'btn-dept' : 'btn-ghost'}" style="color:${mode === 'register' ? '#fff' : '#94a3b8'}" onclick="APP.go('/agent/register')">Apply</button>
            </div>
          </div>
          <h2 class="portal-title">${mode === 'login' ? 'Agent Partner Sign In' : 'Register as a Verifying Agent'}</h2>
          <p class="portal-sub">${mode === 'login' ? 'Access incoming inspection offers, evidence uploads, and your earnings wallet.' : 'Specify the exact areas you cover so operations can dispatch nearby verification jobs.'}</p>

          <div id="portal-err" class="portal-err hidden mt-2"></div>

          ${
            mode === 'login'
              ? `<form class="stack mt-3" onsubmit="AuthPortals.submitLogin(event,'agent','/agent',true)">
                  <div class="field"><label>Agent email</label><div class="input-icon-wrap">${icon('mail')}<input class="input" type="email" name="email" placeholder="agent@domain.com" required /></div></div>
                  <div class="field"><label>Password</label><div class="input-icon-wrap">${icon('lock')}<input class="input" type="password" name="password" placeholder="Enter password" required /><button type="button" class="pw-toggle" onclick="UI.togglePw(this)">${icon('eye')}</button></div></div>
                  <button class="btn btn-dept btn-lg btn-block" type="submit">Send verification OTP ${icon('arrowRight')}</button>
                </form>`
              : `<form class="stack mt-3" onsubmit="AuthPortals.submitRegister(event,'agent','/agent',true)">
                  <input type="hidden" name="role" value="agent" />
                  <div class="grid-2">
                    <div class="field"><label>Full name</label><input class="input" name="fullName" placeholder="Your full name" required /></div>
                    <div class="field"><label>Phone number</label><input class="input" name="phone" placeholder="Mobile number" required /></div>
                    <div class="field"><label>Email</label><input class="input" type="email" name="email" placeholder="name@domain.com" required /></div>
                    <div class="field"><label>Password</label><input class="input" type="password" name="password" minlength="6" placeholder="Min. 6 characters" required /></div>
                    <div class="field"><label>Base state</label><input class="input" name="state" placeholder="Primary state" required /></div>
                    <div class="field"><label>Base city</label><input class="input" name="city" placeholder="Primary city" required /></div>
                  </div>
                  <div class="grid-2">
                    <div class="field"><label>Coverage states</label><input class="input" name="coverageStates" placeholder="Comma separated" required /></div>
                    <div class="field"><label>Coverage neighborhoods</label><input class="input" name="coverageAreas" placeholder="Comma separated" required /></div>
                  </div>
                  <button class="btn btn-dept btn-lg btn-block" type="submit">Submit application & verify email ${icon('arrowRight')}</button>
                </form>`
          }
          <p class="faint mt-3" style="text-align:center">Looking for a home or listing one? <a href="javascript:void(0)" onclick="APP.go('/login')" style="color:#fbbf24;font-weight:700">Go to User Sign In</a></p>
        </div>
      </div>
    </section>`;
  }

  /* ==================== 3. EXECUTIVE ADMIN & DEPARTMENT PORTAL LOGINS ==================== */
  function renderDeptAuth(deptKey = 'executive') {
    hideChromeForFullScreen();
    const meta = window.PORTAL_REGISTRY[deptKey] || window.PORTAL_REGISTRY.executive;
    applyDeptTheme(meta.key);
    pendingOtp = null;
    const portalCode = meta.key === 'executive' ? 'admin' : `dept:${meta.key}`;

    document.getElementById('main-content').innerHTML = `<section class="portal-page dark-surface view-enter">
      <div class="portal-aside dept-theme">
        <div class="portal-aside-grid"></div>
        <div style="position:relative;z-index:2">
          <button class="brand" onclick="APP.go('/staff/login')">
            ${logoSvg('brand-mark', meta.accent)}
            <span class="wordmark light">RENTPRO</span>
          </button>
        </div>
        <div class="portal-aside-content">
          <div class="portal-badge">${icon(meta.icon)} Restricted Staff Portal · ${esc(meta.shortName)}</div>
          <h1>${esc(meta.portalTitle)}</h1>
          <p>${esc(meta.tagline)}</p>
          <div class="portal-feature-list">
            ${meta.highlights.map((h) => `<div class="portal-feature"><span class="portal-feature-dot">${icon('check')}</span><span>${esc(h)}</span></div>`).join('')}
          </div>
        </div>
        <div class="portal-aside-foot">
          <span>Role-enforced access · OTP MFA required</span>
          <a href="javascript:void(0)" onclick="APP.go('/staff/login')" style="color:#fff;font-weight:600">All departments →</a>
        </div>
      </div>

      <div class="portal-main">
        <div class="portal-mobile-head">
          <button class="brand" onclick="APP.go('/staff/login')">${logoSvg('brand-mark', meta.accent)}<span class="wordmark light">RENTPRO</span></button>
          <span class="badge" style="background:${meta.accent}22;color:${meta.accent}">${esc(meta.shortName)}</span>
        </div>
        <div class="portal-form-wrap">
          <div class="between mb-3">
            <button class="btn btn-ghost btn-xs" style="color:#94a3b8" onclick="APP.go('/staff/login')">${icon('arrowLeft')} Switch department</button>
            <span class="badge" style="background:${meta.accent}22;color:${meta.accent};border:1px solid ${meta.accent}55">${esc(meta.shortName)}</span>
          </div>
          <h2 class="portal-title">${esc(meta.name)} Sign In</h2>
          <p class="portal-sub">Authorized staff credentials required. Access is verified against your assigned department before issuing a session.</p>

          <div id="portal-err" class="portal-err hidden mt-2"></div>

          <form class="stack mt-3" onsubmit="AuthPortals.submitLogin(event,'${portalCode}','${meta.workspacePath}',true)">
            <div class="field">
              <label>Corporate email</label>
              <div class="input-icon-wrap">${icon('mail')}<input class="input" type="email" name="email" placeholder="staff@company.com" autocomplete="username" required /></div>
            </div>
            <div class="field">
              <label>Password</label>
              <div class="input-icon-wrap">
                ${icon('lock')}
                <input class="input" type="password" name="password" placeholder="Enter your password" autocomplete="current-password" required />
                <button type="button" class="pw-toggle" onclick="UI.togglePw(this)">${icon('eye')}</button>
              </div>
            </div>
            <button class="btn btn-dept btn-lg btn-block mt-1" type="submit">Authenticate & send OTP ${icon('arrowRight')}</button>
          </form>

          <div style="margin-top:24px;padding:13px 15px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);font-size:0.78rem;color:#94a3b8;line-height:1.5">
            <strong style="color:#e2e8f0">Security Notice:</strong> Suspended accounts and non-assigned staff logins are automatically rejected. Every session requires email one-time verification.
          </div>
        </div>
      </div>
    </section>`;
  }

  /* ==================== 4. DEPARTMENT PORTAL GATEWAY (/staff/login) ==================== */
  function renderStaffGateway() {
    hideChromeForFullScreen();
    applyDeptTheme('executive');
    const exec = window.PORTAL_REGISTRY.executive;

    document.getElementById('main-content').innerHTML = `<section class="gateway-page view-enter">
      <div class="container">
        <div class="between">
          <button class="brand" onclick="APP.go('/')">
            ${logoSvg('brand-mark', '#F97316')}
            <span class="wordmark light">RENT<span>PRO</span></span>
          </button>
          <div class="row">
            <button class="btn btn-ghost btn-sm" style="color:#cbd5e1" onclick="APP.go('/agent/login')">${icon('camera')} Agent Portal</button>
            <button class="btn btn-outline btn-sm" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.2)" onclick="APP.go('/login')">User Marketplace</button>
          </div>
        </div>

        <div style="max-width:680px;margin-top:42px">
          <span class="portal-badge">${icon('lock')} Internal Staff & Partner Gateways</span>
          <h1 style="font-size:clamp(2rem,3.6vw,2.7rem);color:#fff;line-height:1.12">Select your department workspace</h1>
          <p style="margin-top:12px;color:#94a3b8;font-size:0.98rem;line-height:1.6">
            Each RENTPRO department operates in its own role-restricted portal and custom workspace interface with mandatory email OTP verification.
          </p>
        </div>

        <div class="gateway-grid">
          <div class="gateway-card" style="--card-accent:${exec.accent}" onclick="APP.go('${exec.loginPath}')">
            <div class="gateway-icon">${icon(exec.icon)}</div>
            <h3>${esc(exec.name)}</h3>
            <p>${esc(exec.tagline)}</p>
            <span class="gw-link">Open Executive Login ${icon('arrowRight')}</span>
          </div>
          ${window.DEPT_ORDER.map((k) => {
            const d = window.PORTAL_REGISTRY[k];
            return `<div class="gateway-card" style="--card-accent:${d.accent}" onclick="APP.go('${d.loginPath}')">
              <div class="gateway-icon">${icon(d.icon)}</div>
              <h3>${esc(d.name)}</h3>
              <p>${esc(d.tagline)}</p>
              <span class="gw-link">Open ${esc(d.shortName)} Login ${icon('arrowRight')}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    </section>`;
  }

  /* ==================== 5. SHARED 6-BOX OTP VERIFICATION SCREEN ==================== */
  function renderOtpScreen() {
    if (!pendingOtp) return renderConsumerAuth('login');
    const { email, purpose, dark } = pendingOtp;
    hideChromeForFullScreen();

    document.getElementById('main-content').innerHTML = `<section class="portal-page ${dark ? 'dark-surface' : ''} view-enter">
      <div class="portal-aside ${dark ? 'dept-theme' : 'consumer'}">
        <div class="portal-aside-grid"></div>
        <div style="position:relative;z-index:2">
          ${logoSvg('brand-mark', dark ? pendingOtp.accent : '#FFFFFF').replace(dark ? '' : /stroke="#FFFFFF"/g, 'stroke="#F97316"').replace(dark ? '' : /fill="#FFFFFF"/g, 'fill="#F97316"')}
        </div>
        <div class="portal-aside-content">
          <div class="portal-badge">${icon('mail')} Two-Step Email Verification</div>
          <h1>Confirm your identity to continue.</h1>
          <p>We sent a single-use 6-digit verification passcode to your registered email address. The code expires in 10 minutes.</p>
        </div>
        <div class="portal-aside-foot"><span>Protected by RENTPRO Auth</span></div>
      </div>

      <div class="portal-main">
        <div class="portal-mobile-head">
          <button class="brand" onclick="APP.go('/staff/login')">${logoSvg('brand-mark', meta.accent)}<span class="wordmark light">RENTPRO</span></button>
          <span class="badge" style="background:${meta.accent}22;color:${meta.accent}">${esc(meta.shortName)}</span>
        </div>
        <div class="portal-form-wrap">
          <h2 class="portal-title">Enter verification code</h2>
          <p class="portal-sub">We emailed a 6-digit code to <strong style="color:${dark ? '#fff' : 'var(--ink)'}">${esc(email)}</strong> (${esc(purpose)}).</p>
          <div id="portal-err" class="portal-err hidden mt-2"></div>

          <form onsubmit="AuthPortals.submitOtp(event)">
            ${renderOtpBoxes()}
            <button class="btn ${dark ? 'btn-dept' : 'btn-primary'} btn-lg btn-block" type="submit">Verify & enter workspace ${icon('arrowRight')}</button>
          </form>

          <div class="between mt-3">
            <button id="otp-resend-btn" class="btn btn-ghost btn-sm" style="${dark ? 'color:#cbd5e1' : ''}" type="button" onclick="AuthPortals.resendOtp()">Resend code</button>
            <button class="btn btn-ghost btn-sm" style="${dark ? 'color:#94a3b8' : ''}" type="button" onclick="AuthPortals.cancelOtp()">Use another account</button>
          </div>
        </div>
      </div>
    </section>`;

    wireOtpBoxes();
    startResendCountdown(45);
  }

  /* ==================== Auth API Handlers ==================== */
  async function submitLogin(e, portal, redirectPath, dark) {
    e.preventDefault();
    clearPortalError();
    const btn = e.target.querySelector('button[type="submit"]');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Verifying credentials...';

    const fd = new FormData(e.target);
    try {
      const res = await window.API.post('/auth/login', {
        email: String(fd.get('email') || '').trim(),
        password: fd.get('password'),
        portal,
      });
      const deptAccent = getComputedStyle(document.documentElement).getPropertyValue('--dept').trim() || '#F97316';
      pendingOtp = { email: res.email, purpose: res.purpose, portal, redirectPath, dark, accent: deptAccent };
      toast('One-time verification code sent to your email.', 'success');
      renderOtpScreen();
    } catch (err) {
      showPortalError(err.message);
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }

  async function submitRegister(e, portal, redirectPath, dark) {
    e.preventDefault();
    clearPortalError();
    const btn = e.target.querySelector('button[type="submit"]');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Creating account...';

    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await window.API.post('/auth/register', payload);
      const deptAccent = getComputedStyle(document.documentElement).getPropertyValue('--dept').trim() || '#F97316';
      pendingOtp = { email: res.email, purpose: res.purpose, portal, redirectPath, dark, accent: deptAccent };
      toast('Account created! Enter the verification code sent to your email.', 'success');
      renderOtpScreen();
    } catch (err) {
      showPortalError(err.message);
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }

  async function submitOtp(e) {
    e.preventDefault();
    clearPortalError();
    const code = readOtpValue();
    if (code.length !== 6) {
      showPortalError('Please enter all 6 digits of your verification code.');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Confirming code...';
    try {
      const res = await window.API.post('/auth/verify-otp', {
        email: pendingOtp.email,
        purpose: pendingOtp.purpose,
        code,
        device: 'web',
      });
      clearInterval(resendTimer);
      window.API.storage.setTokens(res.accessToken, res.refreshToken);
      window.API.storage.setUser(res.user);
      window.APP.state.user = res.user;
      const target = pendingOtp.redirectPath;
      pendingOtp = null;
      toast('Signed in successfully!', 'success');
      window.APP.refreshNotificationsCount();
      // Route intelligently based on user role & portal
      if (['admin', 'staff'].includes(res.user.role) && target.startsWith('/workspace/')) {
        window.APP.go(target);
      } else if (res.user.role === 'admin') {
        window.APP.go('/workspace/executive');
      } else if (res.user.role === 'staff' && res.user.department) {
        window.APP.go(`/workspace/${res.user.department}`);
      } else if (res.user.role === 'agent') {
        window.APP.go('/agent');
      } else {
        window.APP.go('/');
      }
    } catch (err) {
      showPortalError(err.message);
      btn.disabled = false;
      btn.innerHTML = `Verify & enter workspace ${icon('arrowRight')}`;
    }
  }

  async function resendOtp() {
    if (!pendingOtp) return;
    try {
      await window.API.post('/auth/resend-otp', { email: pendingOtp.email, purpose: pendingOtp.purpose });
      toast('A new 6-digit code has been sent to your email.', 'success');
      startResendCountdown(45);
    } catch (err) {
      showPortalError(err.message);
    }
  }

  function cancelOtp() {
    clearInterval(resendTimer);
    const portal = pendingOtp?.portal || 'user';
    pendingOtp = null;
    if (portal === 'agent') window.APP.go('/agent/login');
    else if (portal === 'admin') window.APP.go('/admin/login');
    else if (portal.startsWith('dept:')) window.APP.go(`/dept/${portal.slice(5)}/login`);
    else window.APP.go('/login');
  }

  window.AuthPortals = {
    renderConsumerAuth,
    pickConsumerRole,
    renderAgentAuth,
    renderDeptAuth,
    renderStaffGateway,
    submitLogin,
    submitRegister,
    submitOtp,
    resendOtp,
    cancelOtp,
  };
})();
