(() => {
  'use strict';
  const API = (window.WORKSPOT_CONFIG?.API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
  const TOKEN_KEY = 'workspot_admin_token';
  const USER_KEY = 'workspot_admin_user';
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const first = (obj, keys, fallback='') => { for (const k of keys) if (obj?.[k] !== undefined && obj[k] !== null) return obj[k]; return fallback; };
  const token = () => sessionStorage.getItem(TOKEN_KEY);
  const readList = (payload) => Array.isArray(payload) ? payload : (payload?.spaces || payload?.data?.spaces || payload?.data || payload?.results || payload?.items || []);
  const statusOf = (s) => {
    const raw = String(first(s, ['verificationStatus','status','claimStatus'], 'unclaimed')).toLowerCase();
    if (['verified','approved'].includes(raw)) return 'approved';
    if (['rejected','disapproved'].includes(raw)) return 'rejected';
    if (raw === 'pending') return 'pending';
    return 'unclaimed';
  };
  const labelOf = (status) => ({approved:'Approved',pending:'Pending',rejected:'Rejected',unclaimed:'Unclaimed'}[status] || 'Unclaimed');
  const spaceName = s => first(s, ['name','title','spaceName','workspaceName'], 'Untitled workspace');
  const spaceId = s => first(s, ['_id','id','spaceId'], '');
  const locationOf = s => {
    const loc = s?.location;
    if (typeof loc === 'string') return loc;
    if (loc && typeof loc === 'object') return [loc.area,loc.city,loc.state,loc.address].filter(Boolean).join(', ');
    return first(s,['address','area','city'], '');
  };
  const applicantOf = s => first(s?.claimDetails || {}, ['applicantName','name','managerName'], first(s,['managerName','ownerName','createdByName'], ''));
  async function request(path, options={}) {
    const headers = {'Content-Type':'application/json', ...(options.headers || {})};
    if (token()) headers.Authorization = `Bearer ${token()}`;
    let response;
    try { response = await fetch(`${API}${path}`, {...options, headers}); }
    catch (e) { throw new Error(`Cannot reach the WorkSpot API at ${API}. Start the backend or update config.js. (${e.message})`); }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(USER_KEY); }
      throw new Error(body.message || body.error || `Request failed (${response.status})`);
    }
    return body;
  }
  function setMessage(el, message, type='error') { if (!el) return; el.hidden = !message; el.textContent = message || ''; el.className = `admin-message ${type}`; }
  function ensureLogin() {
    let overlay = $('admin-login-overlay'); if (overlay) return overlay;
    overlay = document.createElement('div'); overlay.id='admin-login-overlay'; overlay.className='login-overlay';
    overlay.innerHTML = `<form class="login-panel" id="admin-login-form"><h1>WorkSpot Admin</h1><p>Sign in with an administrator account to continue.</p><label for="admin-email">Email</label><input id="admin-email" name="email" type="email" autocomplete="username" required><label for="admin-password">Password</label><input id="admin-password" name="password" type="password" autocomplete="current-password" required><p id="login-message" class="admin-message" hidden></p><button class="action-button approve" type="submit" id="login-submit">Sign in</button></form>`;
    document.body.appendChild(overlay);
    $('admin-login-form').addEventListener('submit', async e => {
      e.preventDefault(); const btn=$('login-submit'); btn.disabled=true; btn.textContent='Signing inâ€¦'; setMessage($('login-message'),'');
      try {
        const result=await request('/api/auth/login',{method:'POST',body:JSON.stringify({email:$('admin-email').value.trim(),password:$('admin-password').value})});
        if (!result.token) throw new Error('The login response did not include a token.');
        sessionStorage.setItem(TOKEN_KEY,result.token);
        const user=result.data || result.user;
        if (String(user.role || '').toLowerCase() !== 'admin') { sessionStorage.removeItem(TOKEN_KEY); throw new Error('This account is not an administrator.'); }
        sessionStorage.setItem(USER_KEY,JSON.stringify(user)); overlay.remove(); await bootPage();
      } catch(err) { setMessage($('login-message'),err.message); }
      finally { btn.disabled=false; btn.textContent='Sign in'; }
    });
    return overlay;
  }
  async function verifyAdmin() {
    if (!token()) { ensureLogin(); return false; }
    try {
      const savedUser = sessionStorage.getItem(USER_KEY);
      if (!savedUser) throw new Error('Please sign in again.');

      const user = JSON.parse(savedUser);
      if (String(user.role || '').toLowerCase() !== 'admin') {
        throw new Error('This account is not an administrator.');
      }
      return true;
    } catch(err) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      const overlay = ensureLogin();
      setMessage($('login-message'), err.message);
      return false;
    }
  }
  function reviewLink(s) { return `review.html?id=${encodeURIComponent(spaceId(s))}`; }
  function renderWorkspaceRow(s) {
    const status=statusOf(s), name=spaceName(s), loc=locationOf(s);
    return `<article class="workspace-item ${status==='pending'?'pending':''}" data-status="${status}" data-search="${esc(`${name} ${loc}`.toLowerCase())}"><div class="workspace-main"><div class="item-title">${esc(name)}</div><div class="item-subtitle">${esc(loc)}</div>${status==='pending'?`<a class="outline-button" href="${reviewLink(s)}">Review</a>`:''}</div><span class="status ${status}">${labelOf(status)}</span></article>`;
  }
  async function loadSpaces() {
    const payload=await request('/api/spaces'); const spaces=readList(payload);
    if (!Array.isArray(spaces)) throw new Error('The spaces endpoint did not return a list.');
    return spaces;
  }
  async function dashboardPage() {
    const list=$('attention-list'); if (!list) return;
    list.innerHTML='<p class="loading-state">Loading pending workspace claimsâ€¦</p>';
    try {
      const spaces=await loadSpaces(); const pending=spaces.filter(s=>statusOf(s)==='pending');
      list.innerHTML=pending.length ? pending.slice(0,8).map(s=>`<article class="attention-item"><div><div class="item-title">${esc(spaceName(s))}</div><div class="item-subtitle">${esc(applicantOf(s) || locationOf(s) || 'Pending claim')}</div></div><a class="outline-button" href="${reviewLink(s)}">Review</a></article>`).join('') : '<p class="empty-state">There are no pending workspace claims.</p>';
    } catch(err) { list.innerHTML=''; setMessage($('dashboard-message'),err.message); }
  }
  async function workspacePage() {
    const list=$('workspace-list'); if (!list) return;
    list.innerHTML='<p class="loading-state">Loading workspacesâ€¦</p>';
    try {
      const spaces=await loadSpaces(); list.innerHTML=spaces.length?spaces.map(renderWorkspaceRow).join(''):'<p class="empty-state">No workspaces found.</p>';
      const search=$('workspace-search'); let filter='all';
      const apply=()=>{let visible=0;list.querySelectorAll('[data-status]').forEach(row=>{const ok=(filter==='all'||row.dataset.status===filter)&&row.dataset.search.includes(search.value.trim().toLowerCase());row.hidden=!ok;if(ok)visible++;});$('workspace-empty').hidden=visible!==0;};
      search.addEventListener('input',apply); document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{filter=btn.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===btn));apply();})); apply();
    } catch(err) { list.innerHTML=''; setMessage($('workspace-message'),err.message); }
  }
  async function reviewPage() {
    if (!$('review-form')) return;
    const id=new URLSearchParams(location.search).get('id');
    if (!id) { setMessage($('review-message'),'No workspace ID was supplied. Return to Spaces and select a pending workspace.'); $('review-form').hidden=true; return; }
    const approve=$('approve-listing'), reject=$('reject-listing'); approve.disabled=reject.disabled=true;
    try {
      const data=await request(`/api/spaces/${encodeURIComponent(id)}`); const space=data.space || data.data || data;
      $('space-title').textContent=spaceName(space); const status=statusOf(space);
      const badge=$('review-status'); if(badge){badge.textContent=labelOf(status);badge.className=`status ${status}`;}
      const meta=$('workspace-meta'); if(meta) meta.innerHTML=`<div>Location: ${esc(locationOf(space)||'Not provided')}</div><div>Price: ${esc(first(space,['pricePerDay','price','dailyPrice'],'Not provided'))}</div><div>By: ${esc(applicantOf(space)||'Not provided')}</div>`;
      if(status!=='pending'){setMessage($('review-message'),`This claim is ${labelOf(status).toLowerCase()} and can no longer be reviewed.`,'info');$('review-form').hidden=true;return;}
      approve.disabled=reject.disabled=false;
      const decide=async decision=>{
        approve.disabled=reject.disabled=true; setMessage($('review-message'),'Submitting reviewâ€¦','info');
        try {
          await request(`/api/spaces/${encodeURIComponent(id)}/claim/review`,{method:'PATCH',body:JSON.stringify({decision})});
          const url=new URL('confirmation.html',location.href); url.searchParams.set('status',decision==='approve'?'approved':'rejected'); url.searchParams.set('space',spaceName(space)); url.searchParams.set('id',id); location.href=url.toString();
        } catch(err) { setMessage($('review-message'),err.message); approve.disabled=reject.disabled=false; }
      };
      approve.addEventListener('click',()=>decide('approve'));
      reject.addEventListener('click',()=>{const reason=$('rejection-reason');if(!reason.value.trim()){reason.setCustomValidity('Enter a rejection reason before rejecting this listing.');reason.reportValidity();reason.addEventListener('input',()=>reason.setCustomValidity(''),{once:true});return;}decide('reject');});
    } catch(err) { setMessage($('review-message'),err.message); $('review-form').hidden=true; }
  }
  async function confirmationPage() {
    if (!$('confirmation-panel')) return;
    const params=new URLSearchParams(location.search); const status=params.get('status');
    const rejected=status==='rejected'; $('confirmation-title').textContent=params.get('space')||'Workspace';
    const badge=$('confirmation-status'); badge.textContent=rejected?'Rejected':'Approved'; badge.className=`status ${rejected?'rejected':'approved'}`;
    $('confirmation-panel').className=`confirmation-panel ${rejected?'rejected':'approved'}`;
    $('confirmation-icon').textContent=rejected?'âœ•':'âœ“'; $('confirmation-message').textContent=rejected?'Listing Rejected':'Listing Approved';
  }
  function usersPage() {
    const userSearch=$('user-search'), users=$('user-list'); if(!userSearch||!users)return;
    let role='all'; const apply=()=>{let visible=0;users.querySelectorAll('[data-role]').forEach(row=>{const ok=(role==='all'||row.dataset.role===role)&&row.dataset.search.includes(userSearch.value.trim().toLowerCase());row.hidden=!ok;if(ok)visible++;});$('user-empty').hidden=visible!==0;};
    userSearch.addEventListener('input',apply);document.querySelectorAll('[data-user-filter]').forEach(btn=>btn.addEventListener('click',()=>{role=btn.dataset.userFilter;document.querySelectorAll('[data-user-filter]').forEach(b=>b.classList.toggle('active',b===btn));apply();}));
  }
  async function bootPage(){await dashboardPage();await workspacePage();await reviewPage();await confirmationPage();usersPage();}
  document.addEventListener('DOMContentLoaded',async()=>{if(await verifyAdmin()) await bootPage();});
})();

