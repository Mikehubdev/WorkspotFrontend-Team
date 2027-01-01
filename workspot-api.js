(() => {
  "use strict";
  const API = (window.WORKSPOT_CONFIG && window.WORKSPOT_CONFIG.API_BASE_URL) || "https://workspot-11rp.onrender.com";
  const TOKEN_KEY = "workspot_token";
  const USER_KEY = "workspot_user";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const money = value => {
    if (value === undefined || value === null || value === "") return "Price not listed";
    if (typeof value === "number") return "₦" + value.toLocaleString("en-NG");
    return String(value).replace(/^#/, "₦");
  };
  const read = (obj, ...keys) => keys.map(k => obj?.[k]).find(v => v !== undefined && v !== null && v !== "");
  const token = () => localStorage.getItem(TOKEN_KEY);
  const user = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; } };
  async function request(path, options={}) {
    const headers = { "Content-Type":"application/json", ...(options.headers||{}) };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const response = await fetch(API + path, {...options, headers});
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.success === false) throw new Error(payload.message || `Request failed (${response.status})`);
    return payload;
  }
  const spaces = async () => {
    const r = await request("/api/spaces");
    return Array.isArray(r.data) ? r.data : (Array.isArray(r.spaces) ? r.spaces : []);
  };
  function imageFor(space, index=0) {
    const imgs = ["workspot img/Image.png", "workspot img/Image (4).png", "workspot img/Image (5).png"];
    return read(space, "image", "imageUrl", "photo", "photoUrl") || imgs[index % imgs.length];
  }
  function card(space, index=0) {
    const id = read(space, "_id", "id");
    const name = read(space, "name", "title") || "Workspace";
    const city = read(space, "city", "neighborhood", "address") || "Location not listed";
    const price = read(space, "pricePerDay", "dailyPrice", "price", "pricing") ;
    const capacity = read(space, "capacity", "seatingCapacity");
    const available = read(space, "availableSeats", "openSeats");
    const img = imageFor(space, index);
    const el = document.createElement("a");
    el.className = "feature-1";
    el.href = `workspace.html?id=${encodeURIComponent(id || "")}`;
    el.style.display = "block";
    el.innerHTML = `<div class="w-img"><img src="${img}" class="w-img" alt=""></div>
      <p class="f1-yaba">${escapeHtml(name)}</p>
      <p class="f1-y-price">${escapeHtml(city)} · ${escapeHtml(money(price))}/day</p>
      <section class="area-condition"><div class="con">Status: ${escapeHtml(read(space,"verificationStatus") || "Listed")}</div>
      <div class="ready-seat">${escapeHtml(available ?? capacity ?? "—")} seats</div></section>
      <p class="report">Workspace information from WorkSpot</p>`;
    return el;
  }
  function escapeHtml(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  async function renderSpaces() {
    const host = $(".select-a") || $(".feature");
    if (!host) return;
    host.innerHTML = '<p class="report">Loading workspaces…</p>';
    try {
      let list = await spaces();
      const q = new URLSearchParams(location.search).get("q") || $("#search-me")?.value || "";
      if (q) list = list.filter(s => JSON.stringify([s.name,s.city,s.address,s.neighborhood]).join(" ").toLowerCase().includes(q.toLowerCase()));
      host.innerHTML = "";
      if (!list.length) host.innerHTML = '<p class="report">No workspaces found. Try another search area.</p>';
      list.forEach((s,i) => host.appendChild(card(s,i)));
    } catch (e) {
      host.innerHTML = `<p class="report">Could not load live workspaces: ${escapeHtml(e.message)}</p>`;
    }
  }
  async function renderWorkspace() {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return;
    try {
      const r = await request("/api/spaces/" + encodeURIComponent(id));
      const s = r.data || r.space || r;
      const title = $(".book-yaba") || $("h1");
      if (title) title.textContent = read(s,"name") || "Workspace";
      const address = $(".book-location");
      if (address) address.textContent = read(s,"address","city") || "Address not provided";
      const price = $(".book-price");
      if (price) price.textContent = money(read(s,"pricePerDay","dailyPrice","price"));
      const img = $(".book-img");
      if (img) img.src = imageFor(s);
      document.title = `${read(s,"name") || "Workspace"} | WorkSpot`;
    } catch(e) { showMessage(e.message); }
  }
  function showMessage(message, target) {
    const host = target || $(".signup-content") || $(".signin-content") || document.body;
    let node = $("#workspot-message");
    if (!node) { node = document.createElement("p"); node.id="workspot-message"; node.setAttribute("role","status"); host.prepend(node); }
    node.textContent = message;
  }
  function setupAuth() {
    const signup = $(".signupForm");
    if (signup) signup.addEventListener("submit", async e => {
      e.preventDefault();
      const fields = $$("input", signup);
      const vals = fields.map(x=>x.value.trim());
      const name = vals.find((v,i)=>/name/i.test(fields[i].name || fields[i].id || fields[i].placeholder || "")) || vals[0];
      const email = fields.find(x=>x.type==="email")?.value.trim();
      const password = fields.find(x=>x.type==="password")?.value;
      if (!name || !email || !password) return showMessage("Enter your name, email and password.");
      try {
        await request("/api/auth/register",{method:"POST",body:JSON.stringify({name,email,password})});
        showMessage("Account created. Please sign in.");
        setTimeout(()=>location.href="signin.html",700);
      } catch(err) { showMessage(err.message); }
    });
    const signIn = $("form");
    if (signIn && /signin/i.test(location.pathname)) signIn.addEventListener("submit", async e=>{
      e.preventDefault();
      const email=$('input[type="email"]',signIn)?.value.trim();
      const password=$('input[type="password"]',signIn)?.value;
      try {
        const r=await request("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})});
        const u=r.data || r.user;
        if (!r.token || !u) throw new Error("Login response was incomplete.");
        localStorage.setItem(TOKEN_KEY,r.token); localStorage.setItem(USER_KEY,JSON.stringify(u));
        location.href = u.role==="manager" ? "managerhome.html" : "landing.html";
      } catch(err) { showMessage(err.message); }
    });
  }
  function setupSearch() {
    const input=$("#search-me") || $(".search-area") || $(".s-work");
    if (!input) return;
    input.addEventListener("keydown", e=>{ if(e.key==="Enter") location.href="discover.html?q="+encodeURIComponent(input.value.trim()); });
    const button=$(".D-workspace");
    if(button) button.addEventListener("click",()=>{ if(input.value.trim()) button.querySelector("a")?.setAttribute("href","discover.html?q="+encodeURIComponent(input.value.trim())); });
  }
  function setupNavigation() {
    // Repair links that previously pointed to placeholder booking pages.
    $$('a[href="book.html"]').forEach(a=>{ a.href="workspace.html"; });
    const brand = $$("header .workspot, header .header");
    brand.forEach(el=>{ if(el.parentElement && el.parentElement.tagName==="HEADER") { const a=document.createElement("a"); a.href="landing.html"; a.className="workspot-brand"; a.textContent=el.textContent; el.replaceWith(a); }});
  }
  document.addEventListener("DOMContentLoaded",()=>{
    setupNavigation(); setupSearch(); setupAuth();
    if (/discover|landing|index/i.test(location.pathname)) renderSpaces();
    if (/workspace|book/i.test(location.pathname)) renderWorkspace();
  });
  window.WorkSpotAPI = {request, spaces, user, token};
})();