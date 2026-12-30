const app = document.getElementById('app');
const toastEl = document.getElementById('toast');
const POLLS_KEY = 'pollhub_polls';
const VOTED_KEY = 'pollhub_voted';
const PER_PAGE = 4;
const COLORS = ['#6366f1', '#06b6d4', '#818cf8', '#22d3ee', '#a855f7', '#38bdf8',
                '#4f46e5', '#14b8a6', '#c084fc', '#0ea5e9', '#64748b', '#34d399'];
const view = { q: '', sort: 'new', tab: 'all', page: 1 };

const PAGE_BACKGROUNDS = {
  login: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=80',
  list: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=80',
  create: 'https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?auto=format&fit=crop&w=1920&q=80',
  poll: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1920&q=80',
  results: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1920&q=80',
};

let onPageBgChange = null;
function setPageTheme(pageName) {
  const key = PAGE_BACKGROUNDS[pageName] ? pageName : 'list';
  document.body.dataset.page = key;
  if (typeof onPageBgChange === 'function') onPageBgChange(PAGE_BACKGROUNDS[key]);
}

/* ---------- Storage ---------- */
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch (e) { return fallback; }
}
const getPolls = () => read(POLLS_KEY, []);
const savePolls = (p) => { localStorage.setItem(POLLS_KEY, JSON.stringify(p)); renderBreakingBar(); };
const getVoted = () => read(votedKey(), {});
const markVoted = (id) => {
  const v = getVoted(); v[id] = true;
  localStorage.setItem(votedKey(), JSON.stringify(v));
};

/* ---------- Helpers ---------- */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let timer;
function toast(msg, error = false) {
  toastEl.textContent = msg;
  toastEl.className = 'toast show' + (error ? ' error' : '');
  clearTimeout(timer);
  timer = setTimeout(() => (toastEl.className = 'toast'), 2500);
}
const isClosed = (p) => p.endDate && new Date(p.endDate) < new Date();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const spinner = '<div class="spinner" aria-label="Loading"></div>';

/* ---------- Breaking-news neon label ---------- */
function renderBreakingBar() {
  const bar = document.getElementById('breaking-bar');
  if (!bar) return;

  const session = getSession();
  const polls = getPolls();
  if (!session || !polls.length) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }

  const latest = polls[polls.length - 1];
  const closed = isClosed(latest);
  const statusText = closed ? 'LIST CLOSED' : 'LIVE RELEASE';

  bar.hidden = false;
  bar.setAttribute('role', 'button');
  bar.setAttribute('tabindex', '0');
  bar.setAttribute('aria-label', `Open voting list: ${latest.title}`);
  const safeTitle = esc(latest.title);
    bar.innerHTML = `
      <span class="breaking-tag ${closed ? 'closed' : ''}">${statusText}</span>
      <span class="breaking-track">
        <span class="breaking-marquee">
          <span class="breaking-title">${safeTitle}</span>
          <span class="breaking-title" aria-hidden="true">${safeTitle}</span>
        </span>
      </span>
      <span class="breaking-meta">View list &rarr;</span>`;
  const openList = () => go('#/');
  bar.onclick = openList;
  bar.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openList();
    }
  };
}

/* ---------- In-page celebration animation after login ---------- */
function playLoginCelebration(name) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    toast('Welcome back, ' + name + '!');
    return;
  }

  const banner = document.createElement('div');
  banner.className = 'welcome-banner';
  banner.textContent = `Welcome, ${name}! Login successful`;
  document.body.appendChild(banner);
  setTimeout(() => banner.remove(), 2500);

  const existing = document.getElementById('celebrate-canvas');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'celebrate-canvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const palette = ['#6366f1', '#06b6d4', '#22d3ee', '#a855f7', '#34d399', '#f8fafc'];
  const particles = Array.from({ length: 110 }, (_, idx) => {
    const burst = idx < 45;
    const angle = burst ? (Math.random() * Math.PI * 2) : (-Math.PI / 2 + (Math.random() - 0.5) * 0.9);
    const speed = burst ? (3 + Math.random() * 8) : (4 + Math.random() * 7);
    return {
      x: burst ? w * 0.5 : Math.random() * w,
      y: burst ? h * 0.36 : h * 0.15 + Math.random() * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (burst ? 2 : 0),
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: palette[idx % palette.length],
      life: 1,
      decay: 0.008 + Math.random() * 0.009,
    };
  });

  function step() {
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of particles) {
      if (p.life <= 0) continue;
      alive++;
      p.vy += 0.16;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      ctx.restore();
    }
    if (alive > 0) requestAnimationFrame(step);
    else canvas.remove();
  }
  requestAnimationFrame(step);
}

/* ---------- Modal ---------- */
function confirmModal(message, onYes) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h2>Are you sure?</h2>
      <p>${esc(message)}</p>
      <div class="actions">
        <button class="btn danger" id="mYes">Yes, delete</button>
        <button class="btn secondary" id="mNo">Cancel</button>
      </div>
    </div>`;
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
  document.body.appendChild(overlay);
  overlay.querySelector('#mNo').onclick = close;
  overlay.querySelector('#mYes').onclick = () => { close(); onYes(); };
  overlay.querySelector('#mNo').focus();
}

/* ---------- Login / Register ---------- */
const USERS_KEY = 'pollhub_users';
const SESSION_KEY = 'pollhub_session';
let afterLogin = null;

const getUsers = () => read(USERS_KEY, {});
const getSession = () => read(SESSION_KEY, null);
const votedKey = () => VOTED_KEY + ':' + (getSession() ? getSession().email : 'guest');

function go(hash) {
  if (location.hash === hash) route(); else location.hash = hash;
}

function randomSalt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)))
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, salt) {
  const text = salt + ':' + password;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381;
  for (const ch of text) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
  return 'f' + (h >>> 0).toString(16);
}

function startSession(email, name) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email, name }));
  const target = afterLogin || '#/';
  afterLogin = null;
  go(target);
  playLoginCelebration(name);
}

function renderNav() {
  const s = getSession();
  const nav = document.getElementById('nav');
  if (!s) {
    nav.innerHTML = `<a href="#/login">Login</a>`;
    return;
  }
  nav.innerHTML = `
    <a href="#/">Polls</a>
    <a href="#/create">Create</a>
    <span class="user-chip">${esc(s.name)}</span>
    <button class="nav-btn" id="logoutBtn">Logout</button>`;
  const out = document.getElementById('logoutBtn');
  if (out) out.onclick = () => {
    localStorage.removeItem(SESSION_KEY);
    toast('Logged out');
    go('#/login');
  };
}

function authPage(mode = 'login') {
  setPageTheme('login');
  const isLogin = mode === 'login';
  app.innerHTML = `
    <div class="card auth-card">
      <div class="tabs auth-tabs">
        <button data-mode="login" class="${isLogin ? 'active' : ''}">Login</button>
        <button data-mode="register" class="${isLogin ? '' : 'active'}">Register</button>
      </div>
      <h2>${isLogin ? 'Sign in to PollHub' : 'Create your account'}</h2>
      <p class="auth-sub">${isLogin ? 'Please sign in to view polls, create surveys, and vote.' : 'Register once to start creating and answering polls.'}</p>
      <form id="authForm" novalidate>
        ${isLogin ? '' : '<label class="field">Name<input type="text" name="name" maxlength="40" autocomplete="name"></label>'}
        <label class="field">Email ID
          <input type="email" name="email" autocomplete="email" placeholder="you@example.com">
        </label>
        <label class="field">Password
          <input type="password" name="password" autocomplete="${isLogin ? 'current-password' : 'new-password'}" placeholder="At least 6 characters">
        </label>
        ${isLogin ? '' : '<label class="field">Confirm password<input type="password" name="confirm" autocomplete="new-password"></label>'}
        <label class="check"><input type="checkbox" id="showPw"> Show password</label>
        <p class="form-error" id="authError" role="alert"></p>
        <button class="btn" type="submit" id="authBtn">${isLogin ? 'Login' : 'Create account'}</button>
      </form>
    </div>`;

  const form = document.getElementById('authForm');
  const err = document.getElementById('authError');
  const btn = document.getElementById('authBtn');

  app.querySelectorAll('.auth-tabs button').forEach((b) => {
    b.onclick = () => authPage(b.dataset.mode);
  });
  document.getElementById('showPw').onchange = (e) => {
    form.querySelectorAll('input[type=password], input[data-pw]').forEach((i) => {
      i.type = e.target.checked ? 'text' : 'password';
      i.dataset.pw = '1';
    });
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    err.textContent = '';
    const f = new FormData(form);
    const email = String(f.get('email') || '').trim().toLowerCase();
    const password = String(f.get('password') || '');
    const fail = (msg) => { err.textContent = msg; };

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email ID');
    if (password.length < 6) return fail('Password must be at least 6 characters');

    const users = getUsers();
    btn.disabled = true;
    try {
      if (isLogin) {
        const u = users[email];
        if (!u || (await hashPassword(password, u.salt)) !== u.hash)
          return fail('Incorrect email or password');
        startSession(email, u.name);
      } else {
        const name = String(f.get('name') || '').trim();
        if (!name) return fail('Enter your name');
        if (password !== String(f.get('confirm') || '')) return fail('Passwords do not match');
        if (users[email]) return fail('This email is already registered. Please login.');
        const salt = randomSalt();
        users[email] = { name, salt, hash: await hashPassword(password, salt) };
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        startSession(email, name);
      }
    } finally {
      btn.disabled = false;
    }
  };
}

/* ---------- Router ---------- */
function route() {
  const [, page, id] = (location.hash || '#/').split('/');
  const session = getSession();

  if (!session) {
    if (location.hash && location.hash !== '#/login') afterLogin = location.hash;
    if (location.hash !== '#/login') location.replace('#/login');
    setPageTheme('login');
    renderNav();
    renderBreakingBar();
    window.scrollTo(0, 0);
    authPage('login');
    return;
  }

  renderNav();
  renderBreakingBar();
  window.scrollTo(0, 0);

  if (page === 'login') go('#/');
  else if (page === 'create') createPage();
  else if (page === 'poll') pollPage(id);
  else if (page === 'results') resultsPage(id);
  else listPage();
}
window.addEventListener('hashchange', route);
route();

/* ---------- Poll list ---------- */
function listPage() {
  setPageTheme('list');
  app.innerHTML = `
    <h1>Polls &amp; Surveys</h1>
    <div id="orbitWrap" class="orbit-section"></div>
    <div class="toolbar">
      <input type="text" id="search" placeholder="Search polls..." value="${esc(view.q)}">
      <select id="sort">
        <option value="new">Newest first</option>
        <option value="popular">Most responses</option>
        <option value="az">Title A-Z</option>
      </select>
    </div>
    <div class="tabs" id="tabs"></div>
    <div id="list">${spinner}</div>
    <div class="pager" id="pager"></div>`;

  const sort = document.getElementById('sort');
  sort.value = view.sort;
  document.getElementById('search').oninput = (e) => { view.q = e.target.value; view.page = 1; renderList(); };
  sort.onchange = () => { view.sort = sort.value; view.page = 1; renderList(); };

  setTimeout(() => { if (document.getElementById('list')) renderList(); }, 200);
}

function renderList() {
  const voted = getVoted();
  const all = getPolls();
  const counts = {
    all: all.length,
    open: all.filter((p) => !isClosed(p)).length,
    closed: all.filter((p) => isClosed(p)).length,
  };

  document.getElementById('tabs').innerHTML = ['all', 'open', 'closed'].map((t) =>
    `<button data-tab="${t}" class="${view.tab === t ? 'active' : ''}">
       ${t[0].toUpperCase() + t.slice(1)} <span class="pill">${counts[t]}</span></button>`).join('');
  document.querySelectorAll('#tabs button').forEach((b) => {
    b.onclick = () => { view.tab = b.dataset.tab; view.page = 1; renderList(); };
  });

  const q = view.q.trim().toLowerCase();
  let polls = all.filter((p) =>
    (view.tab === 'all' || (view.tab === 'closed') === !!isClosed(p)) &&
    (!q || (p.title + ' ' + p.description).toLowerCase().includes(q)));

  if (view.sort === 'new') polls.reverse();
  else if (view.sort === 'popular') polls.sort((a, b) => b.responses.length - a.responses.length);
  else polls.sort((a, b) => a.title.localeCompare(b.title));

  const pages = Math.max(1, Math.ceil(polls.length / PER_PAGE));
  if (view.page > pages) view.page = pages;
  const slice = polls.slice((view.page - 1) * PER_PAGE, view.page * PER_PAGE);

  document.getElementById('list').innerHTML = slice.length ? slice.map((p) => {
    const closed = isClosed(p);
    const blocked = p.hideResults && !voted[p.id] && !closed;
    return `
      <div class="card">
        <h2>${esc(p.title)} ${closed ? '<span class="badge">Closed</span>' : ''}
          ${voted[p.id] ? '<span class="badge ok">Voted</span>' : ''}</h2>
        <div class="meta">
          <span class="pill">${p.questions.length} questions</span>
          <span class="pill">${p.responses.length} responses</span>
          ${p.endDate ? '&middot; ends ' + esc(new Date(p.endDate).toLocaleString()) : ''}
        </div>
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        <div class="actions">
          ${closed ? '' : `<a class="btn" href="#/poll/${p.id}">${voted[p.id] ? 'Vote again' : 'Take part'}</a>`}
          ${blocked ? '' : `<a class="btn secondary" href="#/results/${p.id}">Results</a>`}
        </div>
      </div>`;
  }).join('') : '<p class="muted">No polls found. <a href="#/create">Create one!</a></p>';

  const pager = document.getElementById('pager');
  pager.innerHTML = pages > 1
    ? `<button class="btn secondary" id="prev" ${view.page === 1 ? 'disabled' : ''}>&larr; Prev</button>
       <span>Page ${view.page} of ${pages}</span>
       <button class="btn secondary" id="next" ${view.page === pages ? 'disabled' : ''}>Next &rarr;</button>`
    : '';
  if (pages > 1) {
    document.getElementById('prev').onclick = () => { view.page--; renderList(); };
    document.getElementById('next').onclick = () => { view.page++; renderList(); };
  }
  mountPollOrbit(document.getElementById('orbitWrap'), polls);
}

/* ---------- Create poll ---------- */
function createPage() {
  setPageTheme('create');
  app.innerHTML = `
    <h1>Create a poll or survey</h1>
    <form id="createForm" class="card">
      <label class="field">Title<input type="text" id="title" required maxlength="150"></label>
      <label class="field">Description (optional)<textarea id="desc" rows="2" maxlength="500"></textarea></label>
      <label class="field">End date and time (optional)<input type="datetime-local" id="end"></label>
      <label class="switch">
        <input type="checkbox" id="hide"><span class="slider"></span>
        Hide results until people have voted
      </label>
      <h2>Questions</h2>
      <div id="questions"></div>
      <div class="actions">
        <button type="button" class="btn secondary" id="addQ">+ Add question</button>
        <button type="submit" class="btn">Publish</button>
      </div>
    </form>
    <h2>Live preview</h2>
    <div class="card" id="preview"></div>`;

  const form = document.getElementById('createForm');
  const box = document.getElementById('questions');
  const TYPE_NAMES = { single: 'Single choice', multiple: 'Multiple choice', rating: 'Rating 1-5', text: 'Short text' };

  function updatePreview() {
    const title = document.getElementById('title').value.trim() || 'Untitled poll';
    const items = [...box.querySelectorAll('.qblock')].map((div) => {
      const text = div.querySelector('.q-text').value.trim() || '(empty question)';
      return `<li>${esc(text)} <span class="pill">${TYPE_NAMES[div.querySelector('.q-type').value]}</span></li>`;
    }).join('');
    document.getElementById('preview').innerHTML = `<h2>${esc(title)}</h2><ol>${items}</ol>`;
  }

  function addQuestion() {
    const div = document.createElement('div');
    div.className = 'qblock';
    div.innerHTML = `
      <div class="row">
        <input type="text" class="q-text" placeholder="Question text" maxlength="300" required>
        <select class="q-type">
          <option value="single">Single choice</option>
          <option value="multiple">Multiple choice</option>
          <option value="rating">Rating (1-5)</option>
          <option value="text">Short text</option>
        </select>
        <button type="button" class="link">Remove</button>
      </div>
      <textarea class="q-options" rows="3" placeholder="One option per line (at least 2)"></textarea>`;
    const type = div.querySelector('.q-type');
    const opts = div.querySelector('.q-options');
    type.onchange = () => { opts.style.display = ['single', 'multiple'].includes(type.value) ? '' : 'none'; };
    div.querySelector('.link').onclick = () => {
      if (box.children.length > 1) { div.remove(); updatePreview(); }
      else toast('Keep at least one question', true);
    };
    box.appendChild(div);
    updatePreview();
  }
  addQuestion();
  form.addEventListener('input', updatePreview);
  form.addEventListener('change', updatePreview);
  document.getElementById('addQ').onclick = addQuestion;

  form.onsubmit = (e) => {
    e.preventDefault();
    const questions = [];
    for (const div of box.querySelectorAll('.qblock')) {
      const text = div.querySelector('.q-text').value.trim();
      const type = div.querySelector('.q-type').value;
      let options = [];
      if (type === 'single' || type === 'multiple') {
        options = div.querySelector('.q-options').value.split('\n').map((o) => o.trim()).filter(Boolean);
        if (options.length < 2) return toast(`"${text}" needs at least 2 options`, true);
      }
      questions.push({ text, type, options });
    }
    const end = document.getElementById('end').value;
    const poll = {
      id: uid(),
      title: document.getElementById('title').value.trim(),
      description: document.getElementById('desc').value.trim(),
      endDate: end ? new Date(end).toISOString() : null,
      hideResults: document.getElementById('hide').checked,
      questions,
      responses: [],
    };
    const polls = getPolls(); polls.push(poll); savePolls(polls);
    toast('Poll published');
    location.hash = '#/poll/' + poll.id;
  };
}

/* ---------- Take a poll ---------- */
function pollPage(id) {
  setPageTheme('poll');
  const poll = getPolls().find((p) => p.id === id);
  if (!poll) { app.innerHTML = '<p>Poll not found. <a href="#/">Back</a></p>'; return; }
  if (isClosed(poll)) { toast('This poll is closed', true); location.hash = '#/results/' + id; return; }

  const n = poll.questions.length;
  const answers = [];
  let step = 0;

  function collect(q) {
    const card = document.getElementById('qcard');
    if (q.type === 'single' || q.type === 'multiple') {
      const sel = [...card.querySelectorAll('input:checked')].map((el) => +el.value);
      return sel.length ? { selected: sel } : null;
    }
    if (q.type === 'rating') {
      const r = card.querySelector('#rng');
      return r.dataset.touched ? { rating: +r.value } : null;
    }
    const t = card.querySelector('textarea').value.trim();
    return t ? { text: t } : null;
  }

  function render() {
    const q = poll.questions[step];
    const saved = answers[step];
    let input;
    if (q.type === 'single' || q.type === 'multiple') {
      const kind = q.type === 'single' ? 'radio' : 'checkbox';
      input = q.options.map((o, j) => {
        const on = saved && saved.selected.includes(j) ? 'checked' : '';
        return `<label class="opt"><input type="${kind}" name="a" value="${j}" ${on}> ${esc(o)}</label>`;
      }).join('');
    } else if (q.type === 'rating') {
      const val = saved ? saved.rating : 3;
      input = `
        <div class="slider-wrap">
          <input type="range" id="rng" min="1" max="5" step="1" value="${val}" data-touched="${saved ? 1 : ''}">
          <output id="rv">${saved ? val : '-'}</output>
        </div>
        <div class="range-scale"><span>1 Poor</span><span>5 Great</span></div>`;
    } else {
      input = `<textarea rows="4" maxlength="500" placeholder="Your answer">${saved ? esc(saved.text) : ''}</textarea>`;
    }

    app.innerHTML = `
      <h1>${esc(poll.title)}</h1>
      <div class="progress"><div style="width:${Math.round(((step + 1) / n) * 100)}%"></div></div>
      <p class="meta">Question ${step + 1} of ${n}</p>
      <div class="card" id="qcard"><h2>${esc(q.text)}</h2>${input}</div>
      <div class="actions">
        ${step ? '<button class="btn secondary" id="back">&larr; Back</button>' : ''}
        <button class="btn" id="next">${step === n - 1 ? 'Submit' : 'Next &rarr;'}</button>
      </div>`;

    const rng = document.getElementById('rng');
    if (rng) rng.oninput = () => { rng.dataset.touched = '1'; document.getElementById('rv').textContent = rng.value; };

    const back = document.getElementById('back');
    if (back) back.onclick = () => {
      const a = collect(q);
      if (a) answers[step] = a; else delete answers[step];
      step--; render();
    };

    document.getElementById('next').onclick = () => {
      const a = collect(q);
      if (!a) return toast('Please answer this question first', true);
      answers[step] = a;
      if (step < n - 1) { step++; render(); return; }
      const polls = getPolls();
      polls.find((p) => p.id === id).responses.push(answers.slice());
      savePolls(polls);
      markVoted(id);
      toast('Thanks! Response recorded');
      location.hash = '#/results/' + id;
    };
  }
  render();
}

/* ---------- Results ---------- */
function bar(label, count, total, color) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return `<div class="bar-label"><span>${esc(label)}</span><span>${count} (${pct}%)</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>`;
}

function drawDonut(canvas, counts) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width, c = size / 2, r = c - 6;
  const total = counts.reduce((a, b) => a + b, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.lineWidth = 2; ctx.strokeStyle = '#0f172a';
  if (!total) {
    ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
  } else {
    let start = -Math.PI / 2;
    counts.forEach((n, i) => {
      if (!n) return;
      const end = start + (n / total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r, start, end); ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill(); ctx.stroke();
      start = end;
    });
  }
  ctx.beginPath(); ctx.arc(c, c, r * 0.52, 0, Math.PI * 2); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(total, c, c + 4);
  ctx.font = '600 11px system-ui'; ctx.fillText('votes', c, c + 20);
}

function resultsPage(id) {
  setPageTheme('results');
  const poll = getPolls().find((p) => p.id === id);
  if (!poll) { app.innerHTML = '<p>Poll not found. <a href="#/">Back</a></p>'; return; }
  if (poll.hideResults && !getVoted()[id] && !isClosed(poll)) {
    toast('Vote first to see the results', true);
    location.hash = '#/poll/' + id;
    return;
  }

  const total = poll.responses.length;
  const donuts = [];

  const blocks = poll.questions.map((q, i) => {
    const answers = poll.responses.map((r) => r[i]).filter(Boolean);
    let body = '';
    if (q.type === 'single' || q.type === 'multiple') {
      const counts = q.options.map(() => 0);
      answers.forEach((a) => a.selected.forEach((s) => counts[s]++));
      donuts.push({ i, counts });
      body = `<div class="chart-row">
        <canvas id="c${i}" width="180" height="180"></canvas>
        <div class="chart-bars">${q.options.map((o, j) => bar(o, counts[j], answers.length, COLORS[j % COLORS.length])).join('')}</div>
      </div>`;
    } else if (q.type === 'rating') {
      const dist = [0, 0, 0, 0, 0];
      answers.forEach((a) => dist[a.rating - 1]++);
      const avg = answers.length ? answers.reduce((s, a) => s + a.rating, 0) / answers.length : 0;
      body = `<p><strong>Average: ${avg.toFixed(2)} / 5</strong></p>` +
        dist.map((c, k) => bar((k + 1) + ' star' + (k ? 's' : ''), c, answers.length, '#06b6d4')).join('');
    } else {
      body = answers.length
        ? `<ul class="answers">${answers.map((a) => `<li>${esc(a.text)}</li>`).join('')}</ul>`
        : '<p class="muted">No answers yet.</p>';
    }
    return `<details class="card" open>
      <summary>${i + 1}. ${esc(q.text)} <span class="pill">${answers.length} answers</span></summary>
      ${body}
    </details>`;
  }).join('');

  app.innerHTML = `
    <h1>${esc(poll.title)} ${isClosed(poll) ? '<span class="badge">Closed</span>' : ''}</h1>
    <p class="meta"><span class="pill">${total} responses</span></p>
    ${blocks}
    <div class="actions">
      <a class="btn secondary" href="#/">Back to polls</a>
      <button class="btn secondary" id="csv">Export CSV</button>
      <button class="btn danger" id="del">Delete poll</button>
    </div>`;

  donuts.forEach((d) => drawDonut(document.getElementById('c' + d.i), d.counts));

  document.getElementById('csv').onclick = () => {
    const cell = (v) => {
      let s = String(v ?? '');
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = [['#', ...poll.questions.map((q) => q.text)]];
    poll.responses.forEach((r, k) => rows.push([k + 1, ...poll.questions.map((q, i) => {
      const a = r[i]; if (!a) return '';
      if (q.type === 'rating') return a.rating;
      if (q.type === 'text') return a.text;
      return a.selected.map((s) => q.options[s]).join('; ');
    })]));
    const blob = new Blob([rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'poll-results.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  document.getElementById('del').onclick = () =>
    confirmModal('This poll and all its responses will be deleted.', () => {
      savePolls(getPolls().filter((p) => p.id !== id));
      toast('Poll deleted');
      location.hash = '#/';
    });
}

/* ---------- Ripple distortion background (WebGL) ---------- */
(function () {
  const OPTIONS = {
    brushSize: 150,
    strength: 0.16,
    swirl: 1,
    rings: 4,
    spread: 5,
    fade: 3,
    spacing: 8,
    dispersion: 0,
    glint: 0,
    tint: '#6366f1',
    tintAmount: 0.14,
    grayscale: false,
    highlightColor: '#ffffff',
    trigger: 'hover',
    clickStrength: 2,
    quality: 'low',
    enabled: true,
  };

  const MAX_WAVES = 100;
  const START_SCALE = 1.5;
  const LIFE_CONSTANT = Math.log(500);
  const QUALITY_SCALE = { low: 0.4, medium: 0.7, high: 1 };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.id = 'ripple-bg';
  document.body.insertBefore(canvas, document.body.firstChild);
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) { canvas.remove(); return; }

  const PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

  const waveVertex = `
attribute vec2 position;
uniform vec2 uOffset;
uniform vec2 uScale;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(uOffset + position * uScale, 0.0, 1.0);
}`;

  const waveFragment = PRECISION + `
varying vec2 vUv;
uniform float uOpacity;
uniform float uRings;
const float PI = 3.141592653589793;
const float EDGE = 0.006737947;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  float brush = (exp(-r * 5.0) - EDGE) / (1.0 - EDGE);
  brush *= 0.55 + 0.45 * cos(sqrt(r) * PI * 2.0 * uRings);
  gl_FragColor = vec4(vec3(brush * uOpacity * uOpacity), 1.0);
}`;

  const screenVertex = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const compositeFragment = PRECISION + `
varying vec2 vUv;
uniform sampler2D uTexture;
uniform sampler2D uDisplacement;
uniform vec2 uResolution;
uniform vec2 uTextureSize;
uniform vec2 uTexel;
uniform vec3 uTint;
uniform vec3 uHighlight;
uniform float uStrength;
uniform float uSwirl;
uniform float uDispersion;
uniform float uGlint;
uniform float uTintAmount;
uniform float uGrayscale;
const float TAU = 6.283185307179586;

vec2 coverUV(vec2 uv) {
  vec2 safe = max(uTextureSize, vec2(1.0));
  vec2 s = uResolution / safe;
  vec2 scaledSize = safe * max(s.x, s.y);
  vec2 offset = (uResolution - scaledSize) * 0.5;
  return (uv * uResolution - offset) / scaledSize;
}

void main() {
  float amount = texture2D(uDisplacement, vUv).r;
  vec2 base = coverUV(vUv);
  float theta = amount * uSwirl * TAU;
  vec2 dir = vec2(sin(theta), cos(theta));
  vec2 push = dir * amount * uStrength;

  vec3 color;
  if (uDispersion > 0.001) {
    float split = uDispersion * 0.25;
    color.r = texture2D(uTexture, base + push * (1.0 + split)).r;
    color.g = texture2D(uTexture, base + push).g;
    color.b = texture2D(uTexture, base + push * (1.0 - split)).b;
  } else {
    color = texture2D(uTexture, base + push).rgb;
  }
  if (uGrayscale > 0.001) color = mix(color, vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), uGrayscale);
  if (uTintAmount > 0.001) color = mix(color, color * uTint * 1.9, clamp(amount * 1.6, 0.0, 1.0) * uTintAmount);
  if (uGlint > 0.001) {
    float ex = texture2D(uDisplacement, vUv + vec2(uTexel.x, 0.0)).r - texture2D(uDisplacement, vUv - vec2(uTexel.x, 0.0)).r;
    float ey = texture2D(uDisplacement, vUv + vec2(0.0, uTexel.y)).r - texture2D(uDisplacement, vUv - vec2(0.0, uTexel.y)).r;
    vec3 normal = normalize(vec3(-ex * 26.0, -ey * 26.0, 1.0));
    vec3 light = normalize(vec3(-0.35, 0.55, 1.0));
    float raw = pow(max(dot(normal, light), 0.0), 22.0);
    float flatSpec = pow(max(light.z, 0.0), 22.0);
    color += uHighlight * clamp((raw - flatSpec) / max(1.0 - flatSpec, 0.0001), 0.0, 1.0) * uGlint;
  }
  gl_FragColor = vec4(color, 1.0);
}`;

  function compile(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  }
  function makeProgram(vs, fs, uniformNames) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    const u = {};
    uniformNames.forEach((n) => { u[n] = gl.getUniformLocation(prog, n); });
    return { prog, u, pos: gl.getAttribLocation(prog, 'position') };
  }
  function makeBuffer(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return b;
  }
  function hexToRGB(hex) {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function makeTexture() {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  const waveP = makeProgram(waveVertex, waveFragment, ['uOffset', 'uScale', 'uOpacity', 'uRings']);
  const compP = makeProgram(screenVertex, compositeFragment, [
    'uTexture', 'uDisplacement', 'uResolution', 'uTextureSize', 'uTexel', 'uTint', 'uHighlight',
    'uStrength', 'uSwirl', 'uDispersion', 'uGlint', 'uTintAmount', 'uGrayscale',
  ]);
  const quadBuf = makeBuffer([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const triBuf = makeBuffer([-1, -1, 3, -1, -1, 3]);

  const imageTex = makeTexture();
  let textureSize = [1, 1];
  let needsRender = true;
  let activeBgUrl = '';

  function patternCanvas() {
    const W = 1600, H = 1000;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H);
    return c;
  }

  function uploadImage(source, w, h) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, imageTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    textureSize = [w, h];
    needsRender = true;
  }

  uploadImage(patternCanvas(), 1600, 1000);

  onPageBgChange = (url) => {
    if (!url) return;
    activeBgUrl = url;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (activeBgUrl !== url) return;
      uploadImage(image, image.naturalWidth || 1600, image.naturalHeight || 1000);
    };
    image.onerror = () => {
      if (activeBgUrl !== url) return;
      const fallback = patternCanvas();
      uploadImage(fallback, fallback.width, fallback.height);
    };
    image.src = url;
  };
  onPageBgChange(PAGE_BACKGROUNDS[document.body.dataset.page] || PAGE_BACKGROUNDS.login);

  const dispTex = makeTexture();
  const fbo = gl.createFramebuffer();
  let width = 1, height = 1, fieldW = 2, fieldH = 2;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const sc = QUALITY_SCALE[OPTIONS.quality] || 1;
    fieldW = Math.max(2, Math.round(width * sc));
    fieldH = Math.max(2, Math.round(height * sc));
    gl.bindTexture(gl.TEXTURE_2D, dispTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fieldW, fieldH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dispTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    needsRender = true;
  }
  resize();
  window.addEventListener('resize', resize);

  const waves = Array.from({ length: MAX_WAVES }, () => ({
    x: 0, y: 0, scale: START_SCALE, target: START_SCALE, size: 1, opacity: 0,
  }));
  let current = 0;

  function setNewWave(x, y, power) {
    const wave = waves[current];
    current = (current + 1) % MAX_WAVES;
    wave.x = x; wave.y = y;
    wave.scale = START_SCALE * power;
    wave.target = START_SCALE * Math.max(1, OPTIONS.spread) * power;
    wave.size = Math.max(1, OPTIONS.brushSize);
    wave.opacity = 1;
    needsRender = true;
  }

  let previousX = 0, previousY = 0;
  window.addEventListener('pointermove', (e) => {
    if (!OPTIONS.enabled || reduceMotion || OPTIONS.trigger === 'click') return;
    const x = e.clientX, y = height - e.clientY;
    const step = Math.max(1, OPTIONS.spacing);
    if (Math.abs(x - previousX) > step || Math.abs(y - previousY) > step) {
      setNewWave(x, y, 1);
      previousX = x; previousY = y;
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (!OPTIONS.enabled || reduceMotion || OPTIONS.trigger === 'hover') return;
    setNewWave(e.clientX, height - e.clientY, Math.max(1, OPTIONS.clickStrength));
  }, { passive: true });

  let previousTime = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const delta = previousTime ? Math.min(0.05, (now - previousTime) / 1000) : 0;
    previousTime = now;

    const growth = reduceMotion ? 0 : 1 - Math.exp(-delta * 1.09);
    const decay = reduceMotion ? 1 : Math.exp((-delta * LIFE_CONSTANT) / Math.max(0.15, OPTIONS.fade));

    let active = 0;
    for (const wave of waves) {
      if (wave.opacity <= 0) continue;
      wave.opacity *= decay;
      wave.scale += (wave.target - wave.scale) * growth;
      if (wave.opacity < 0.002) wave.opacity = 0; else active++;
    }
    if (!active && !needsRender) return;
    needsRender = active > 0;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fieldW, fieldH);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (active) {
      gl.useProgram(waveP.prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(waveP.pos);
      gl.vertexAttribPointer(waveP.pos, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(waveP.u.uRings, OPTIONS.rings);
      for (const wave of waves) {
        if (wave.opacity <= 0) continue;
        const half = (wave.scale * wave.size) / 2;
        gl.uniform2f(waveP.u.uOffset, (wave.x / width) * 2 - 1, (wave.y / height) * 2 - 1);
        gl.uniform2f(waveP.u.uScale, (half / width) * 2, (half / height) * 2);
        gl.uniform1f(waveP.u.uOpacity, wave.opacity);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.disable(gl.BLEND);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(compP.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    gl.enableVertexAttribArray(compP.pos);
    gl.vertexAttribPointer(compP.pos, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imageTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dispTex);
    const u = compP.u;
    gl.uniform1i(u.uTexture, 0);
    gl.uniform1i(u.uDisplacement, 1);
    gl.uniform2f(u.uResolution, width, height);
    gl.uniform2f(u.uTextureSize, textureSize[0], textureSize[1]);
    gl.uniform2f(u.uTexel, 1 / fieldW, 1 / fieldH);
    gl.uniform3fv(u.uTint, hexToRGB(OPTIONS.tint));
    gl.uniform3fv(u.uHighlight, hexToRGB(OPTIONS.highlightColor));
    gl.uniform1f(u.uStrength, OPTIONS.strength);
    gl.uniform1f(u.uSwirl, OPTIONS.swirl);
    gl.uniform1f(u.uDispersion, OPTIONS.dispersion);
    gl.uniform1f(u.uGlint, OPTIONS.glint);
    gl.uniform1f(u.uTintAmount, OPTIONS.tintAmount);
    gl.uniform1f(u.uGrayscale, OPTIONS.grayscale ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(loop);
})();
/* ---------- Electric Border for Text Boxes (Vanilla WebGL2) ---------- */
(function () {
  const ARCS = 4;
  const PULSES = 3;
  const MARGIN = 64;
  const PIXEL_BUDGET = 3e6;
  const SURGE_SPEED = 560;
  const HALF_PI = Math.PI / 2;

  const VERTEX = `#version 300 es
  const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  void main() { gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0); }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  precision highp int;
  uniform vec2 uSize;
  uniform float uRatio;
  uniform vec2 uCenter;
  uniform vec2 uHalf;
  uniform float uRadius;
  uniform vec3 uParam;
  uniform float uPerimeter;
  uniform vec4 uCells;
  uniform vec2 uSoft;
  uniform float uTime;
  uniform float uPower;
  uniform float uReveal;
  uniform vec3 uHover;
  uniform float uHoverRadius;
  uniform vec4 uPulses[${PULSES}];
  uniform vec3 uCore;
  uniform vec3 uGlowColor;
  uniform float uIntensity;
  uniform float uGlow;
  uniform float uThickness;
  uniform float uStrands;
  uniform float uChaos;
  uniform float uSpread;
  uniform float uFlicker;
  uniform float uInk;
  uniform vec4 uArcEnds[${ARCS}];
  uniform vec4 uArcShape[${ARCS}];
  out vec4 fragColor;

  uint scramble(uint x) {
    x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return x;
  }
  vec2 slant(uint x, uint y, uint seed) {
    uint h = scramble(x * 0x8da6b343u + y * 0xd8163841u + seed * 0xcb1ab31fu);
    return vec2(uvec2(h, h >> 8u) & 255u) / 127.5 - 1.0;
  }
  vec2 ring(vec2 p, float period, uint seed) {
    vec2 i = floor(p), f = p - i;
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float du = 30.0 * f.x * f.x * (f.x * (f.x - 2.0) + 1.0);
    uint x0 = uint(mod(i.x, period)), x1 = uint(mod(i.x + 1.0, period)), y0 = uint(i.y + 65536.0);
    vec2 ga = slant(x0, y0, seed), gb = slant(x1, y0, seed);
    vec2 gc = slant(x0, y0 + 1u, seed), gd = slant(x1, y0 + 1u, seed);
    float va = dot(ga, f), vb = dot(gb, f - vec2(1.0, 0.0));
    float vc = dot(gc, f - vec2(0.0, 1.0)), vd = dot(gd, f - vec2(1.0, 1.0));
    float k = va - vb - vc + vd;
    return vec2(
      va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k,
      ga.x + u.x * (gb.x - ga.x) + u.y * (gc.x - ga.x) + u.x * u.y * (ga.x - gb.x - gc.x + gd.x) + du * (vb - va + u.y * k)
    );
  }
  float wobble(float x, uint seed) { return ring(vec2(x, 0.5), 1048576.0, seed).x; }
  vec2 frameAt(vec2 p) {
    vec2 inner = max(uHalf - uRadius, 0.0), q = abs(p) - inner;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    float quarter = uPerimeter * 0.25; vec2 v = abs(p) - uParam.xy; float t;
    if (v.x > 0.0 && v.y > 0.0) t = uParam.x + uParam.z * atan(v.x, v.y);
    else if (v.x > v.y) t = uParam.x + 1.5707963 * uParam.z + uParam.y - abs(p.y);
    else t = abs(p.x);
    t = clamp(t, 0.0, quarter);
    float s = p.x >= 0.0 ? (p.y < 0.0 ? t : 2.0 * quarter - t) : (p.y < 0.0 ? 4.0 * quarter - t : 2.0 * quarter + t);
    return vec2(s, d);
  }
  vec2 glowShape(float line, float spread, float w) {
    float x = abs(line), y = abs(spread);
    return vec2(exp(-x * x / (w * w * 0.5)) + exp(-y / (w * 2.2)) * 0.6, exp(-y / (w * 4.5)) * 0.5);
  }
  void addArc(vec2 p, vec4 ends, vec4 info, float t, inout vec3 light, inout float energy, inout float hot) {
    if (info.y < 0.002) return;
    vec2 ab = ends.zw - ends.xy; float len = max(length(ab), 1.0);
    vec2 dir = ab / len, rel = p - ends.xy;
    float along = dot(rel, dir), side = dot(rel, vec2(-dir.y, dir.x));
    float margin = abs(info.x) + (0.6 + uChaos) * (2.0 + len * 0.08) + uThickness * 12.0 + 10.0;
    if (along < -margin || along > len + margin || abs(side) > margin) return;
    float u = clamp(along / len, 0.0, 1.0), taper = sin(3.14159265 * u);
    float settle = smoothstep(0.0, 0.15, u) * smoothstep(1.0, 0.85, u);
    float bendSlope = 3.14159265 / len * cos(3.14159265 * u) * settle;
    float beyond = max(-along, 0.0) + max(along - len, 0.0);
    for (int c = 0; c < 2; c++) {
      uint seed = uint(info.z * 131.0) + uint(c) * 29u + 7u;
      float jag = 0.0, jagSlope = 0.0, wave = max(len * 0.3, 14.0);
      float weight = (0.6 + uChaos) * (1.5 + len * 0.05) * (c == 0 ? 1.0 : 1.5);
      for (int o = 0; o < 3; o++) {
        vec2 n = ring(vec2(along / wave + info.z * 3.0, t * (1.4 + float(o) * 1.1)), 1048576.0, seed + uint(o));
        jag += n.x * weight; jagSlope += n.y * weight / wave; wave *= 0.42; weight *= 0.4;
      }
      float offset = (info.x + jag) * taper;
      float across = (side - offset) / sqrt(1.0 + pow((info.x + jag) * bendSlope + jagSlope * taper * settle, 2.0));
      float gap = length(vec2(beyond, across)), w = uThickness * (c == 0 ? 0.9 : 0.6);
      vec2 g = glowShape(gap, gap, w); float k = info.y * (c == 0 ? 1.0 : 0.45);
      light += (uCore * g.x + uGlowColor * g.y * uGlow) * k;
      energy += (g.x + g.y * uGlow) * k;
      hot += exp(-gap * gap / (w * w * 0.16)) * k * (c == 0 ? 1.0 : 0.0);
    }
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x / uRatio, uSize.y - gl_FragCoord.y / uRatio);
    vec2 frame = frameAt(p - uCenter);
    float s = frame.x, d = frame.y, t = uTime;
    vec3 light = vec3(0.0); float energy = 0.0, hot = 0.0;
    float along = min(s, uPerimeter - s);
    float front = uReveal * (uPerimeter * 0.5 + 80.0);
    float shown = smoothstep(front, front - 70.0, along) * uPower;
    vec2 toHover = p - uHover.xy;
    float heat = uHover.z * exp(-dot(toHover, toHover) / (uHoverRadius * uHoverRadius));
    float surge = 0.0;
    for (int i = 0; i < ${PULSES}; i++) {
      vec4 pulse = uPulses[i]; if (pulse.z <= 0.0) continue;
      float gap = min(abs(s - pulse.x), uPerimeter - abs(s - pulse.x));
      float wave = (gap - pulse.y * ${SURGE_SPEED}.0) / 46.0;
      surge += exp(-wave * wave) * pulse.z * exp(-pulse.y * 1.2);
    }
    heat = min(heat * 0.7 + surge * 0.8, 1.2);
    vec2 inset = min(p, uSize - p);
    float frameFade = smoothstep(0.0, 14.0, min(inset.x, inset.y));
    float edge = abs(d), inward = d < 0.0 ? exp(d / 14.0) : 1.0;
    float bloom = (exp(-edge / 3.0) * 0.1 + exp(-edge / 16.0) * 0.05 * inward) * uGlow * (1.0 + heat * 0.6) * shown;
    light += uGlowColor * bloom; energy += bloom;
    float bendAmp = uSpread * 16.0 * (1.0 + heat * 0.35), rippleAmp = uSpread * 6.0 * (1.0 + heat * 0.3);
    float crinkleAmp = uChaos * 4.5 * (1.0 + heat * 0.3);
    float squeeze = min(1.0, 34.0 / max((bendAmp + rippleAmp) * 1.6 + crinkleAmp, 1e-3));
    bendAmp *= squeeze; rippleAmp *= squeeze; crinkleAmp *= squeeze;
    float reach = (bendAmp * 1.9 + rippleAmp + crinkleAmp * 1.6) * 1.3 + uThickness * 14.0 + 8.0;
    if (edge < reach && shown > 0.0) {
      float fade = smoothstep(reach, reach * 0.55, edge), count = min(uStrands + heat * 1.2, 6.0), slopeScale = 1.0 / uPerimeter;
      for (int i = 0; i < 6; i++) {
        float fi = float(i); if (fi >= ceil(count)) break;
        float present = clamp(count - fi, 0.0, 1.0); uint seed = uint(i) * 7u + 3u;
        float lead = i == 0 ? 1.0 : 0.0, range = mix(1.35 + fi * 0.18, 0.7, lead), x = s * slopeScale;
        vec2 a = ring(vec2(x * uCells.x, t * 0.7 + fi * 3.1), uCells.x, seed);
        vec2 b = ring(vec2(x * uCells.y, t * 1.9 + fi * 1.7), uCells.y, seed + 1u);
        vec2 c = ring(vec2(x * uCells.z, t * 4.6 + fi * 0.9), uCells.z, seed + 2u);
        vec2 e = ring(vec2(x * uCells.w, t * 6.8), uCells.w, seed + 3u);
        float offset = (a.x * bendAmp + b.x * rippleAmp) * range + (c.x + e.x * 0.35) * crinkleAmp;
        float slope = ((a.y * uCells.x * bendAmp + b.y * uCells.y * rippleAmp) * range + (c.y * uCells.z + e.y * 0.35 * uCells.w) * crinkleAmp) * slopeScale;
        float drift = lead > 0.5 ? 0.0 : wobble(fi * 7.3, seed + 9u) * 2.5 * uSpread; offset += drift;
        float across = (d - offset) / sqrt(1.0 + slope * slope), spread = d - a.x * bendAmp * range - drift;
        float swell = 0.5 + 0.5 * ring(vec2(x * uSoft.y, t * 2.0 + fi * 5.1), uSoft.y, seed + 8u).x;
        float w = uThickness * mix(0.55, 1.0, lead) * (0.5 + swell);
        float vis = mix(0.3 + 0.45 * smoothstep(-0.25, 0.2, ring(vec2(x * uSoft.x, t * 0.5 + fi * 3.7), uSoft.x, seed + 5u).x), 1.0, lead);
        float spark = 1.0 - uFlicker * 0.3 * (0.5 + 0.5 * wobble(t * 13.0 + fi * 2.3, seed + 6u));
        float weight = max(vis, heat * 0.6) * spark * fade * present * (0.7 + 0.6 * swell);
        vec2 g = glowShape(across, spread, w) * weight; g.y *= inward;
        float haze = uGlow * (1.0 + heat * 0.5) * (1.0 - uInk * 0.7);
        light += uCore * g.x + uGlowColor * g.y * haze; energy += g.x + g.y * haze;
        hot += exp(-across * across / (w * w * 0.16)) * lead * weight;
      }
      light *= shown; energy *= shown; hot *= shown;
    }
    for (int i = 0; i < ${ARCS}; i++) addArc(p, uArcEnds[i], uArcShape[i], t, light, energy, hot);
    float gain = uIntensity * (1.0 + uFlicker * 0.5 * wobble(t * 4.6 + 7.0, 3u)) * (1.0 + heat * 0.25) * 1.4;
    light *= frameFade; energy *= frameFade; hot *= frameFade;
    float alpha = 1.0 - exp(-energy * gain);
    vec3 color = mix(1.0 - exp(-light * gain), alpha * light / max(energy, 1e-4), uInk);
    fragColor = vec4(clamp(color, 0.0, alpha), alpha);
  }`;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pathOf = (w, h, r) => {
    const hx = Math.max(1, w / 2), hy = Math.max(1, h / 2);
    const cr = clamp(r, 0, Math.min(hx, hy));
    const vr = Math.min(cr + 48, Math.min(hx, hy));
    const ax = hx - vr, ay = hy - vr, quarter = ax + ay + HALF_PI * vr;
    return { hx, hy, r: cr, vr, ax, ay, quarter, perimeter: quarter * 4 };
  };

  function wrapTextBox(input) {
    if (input.dataset.electricBox || input.closest('.electric-field')) return;
    input.dataset.electricBox = '1';

    const wrap = document.createElement('div');
    wrap.className = 'electric-field';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    const canvas = document.createElement('canvas');
    canvas.className = 'electric-field__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    wrap.appendChild(canvas);

    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { wrap.classList.add('electric-fallback'); canvas.remove(); return; }

    const compile = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX), fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!prog) { wrap.classList.add('electric-fallback'); canvas.remove(); return; }
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { wrap.classList.add('electric-fallback'); canvas.remove(); return; }

    const u = {};
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(prog, i);
      if (info) u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name);
    }

    const vao = gl.createVertexArray();
    const arcEnds = new Float32Array(ARCS * 4), arcShape = new Float32Array(ARCS * 4), pulseData = new Float32Array(PULSES * 4);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let size = { w: 1, h: 1, ratio: 1 }, path = pathOf(1, 1, 10);
    let focused = false, power = 0.25, time = Math.random() * 100, last = performance.now();

    input.addEventListener('focus', () => { focused = true; });
    input.addEventListener('blur', () => { focused = false; });

    const resize = () => {
      const w = Math.max(1, wrap.offsetWidth), h = Math.max(1, wrap.offsetHeight);
      const cw = w + MARGIN * 2, ch = h + MARGIN * 2;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (cw * ch)));
      canvas.width = Math.max(1, Math.round(cw * ratio)); canvas.height = Math.max(1, Math.round(ch * ratio));
      canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`;
      size = { w, h, ratio: canvas.width / cw };
      path = pathOf(w, h, 10);
    };
    const ro = new ResizeObserver(resize); ro.observe(wrap); resize();

    function frame(now) {
      if (!wrap.isConnected) { ro.disconnect(); if (!gl.isContextLost()) { gl.deleteVertexArray(vao); gl.deleteProgram(prog); } return; }
      requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
      time += dt * (focused ? 1.25 : 0.7) * (reduced ? 0.2 : 1);
      power += ((focused ? 1 : 0.28) - power) * (1 - Math.exp(-dt / 0.18));

      const cw = size.w + MARGIN * 2, ch = size.h + MARGIN * 2;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform2f(u.uSize, cw, ch); gl.uniform1f(u.uRatio, size.ratio);
      gl.uniform2f(u.uCenter, cw / 2, ch / 2); gl.uniform2f(u.uHalf, path.hx, path.hy);
      gl.uniform1f(u.uRadius, path.r); gl.uniform3f(u.uParam, path.ax, path.ay, path.vr);
      gl.uniform1f(u.uPerimeter, path.perimeter);
      gl.uniform4f(u.uCells, Math.max(1, Math.round(path.perimeter / 75)), Math.max(2, Math.round(path.perimeter / 25)), Math.max(3, Math.round(path.perimeter / 9)), Math.max(4, Math.round(path.perimeter / 4)));
      gl.uniform2f(u.uSoft, Math.max(1, Math.round(path.perimeter / 150)), Math.max(1, Math.round(path.perimeter / 50)));
      gl.uniform1f(u.uTime, time); gl.uniform1f(u.uPower, power); gl.uniform1f(u.uReveal, 1);
      gl.uniform3f(u.uHover, cw / 2, ch / 2, focused ? 0.6 : 0); gl.uniform1f(u.uHoverRadius, 90);
      gl.uniform4fv(u.uPulses, pulseData);
      gl.uniform3f(u.uCore, 0.77, 0.99, 1.0); gl.uniform3f(u.uGlowColor, 0.49, 0.98, 1.0);
      gl.uniform1f(u.uIntensity, focused ? 0.95 : 0.45); gl.uniform1f(u.uGlow, focused ? 0.75 : 0.4);
      gl.uniform1f(u.uThickness, focused ? 1.5 : 1.0); gl.uniform1f(u.uStrands, 3);
      gl.uniform1f(u.uChaos, 0.45); gl.uniform1f(u.uSpread, 0.35);
      gl.uniform1f(u.uFlicker, reduced ? 0 : 0.4); gl.uniform1f(u.uInk, 0);
      gl.uniform4fv(u.uArcEnds, arcEnds); gl.uniform4fv(u.uArcShape, arcShape);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  function applyElectricTextBoxes() {
    document
      .querySelectorAll('input[type="text"], input[type="email"], input[type="password"], input[type="datetime-local"], textarea')
      .forEach(wrapTextBox);
  }

  const mo = new MutationObserver(applyElectricTextBoxes);
  mo.observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
  applyElectricTextBoxes();
})();
/* ---------- Orbit Poll Carousel (Vanilla JS) ---------- */
function mountPollOrbit(container, polls) {
  if (!container || !polls.length) {
    if (container) container.innerHTML = '';
    return;
  }

  const SAMPLES = 360;
  const FRONT_GROW = 0.22;
  const BACK_SHRINK = 0.36;
  const BACK_DIM = 0.5;
  const duration = 34; // seconds per full orbit
  const cardW = 166;
  const cardH = 92;

  const baseW = 820;
  const baseH = 290;
  const cx = baseW / 2;
  const cy = baseH / 2;
  const rx = 315;
  const ry = 88;
  const rotDeg = -6;
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const pathD = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`;

  container.innerHTML = `
    <div class="orbit-container" id="pollOrbit">
      <svg class="orbit-path-svg" viewBox="0 0 ${baseW} ${baseH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <path d="${pathD}" fill="none" stroke="rgba(125,249,255,0.28)" stroke-width="1.5" stroke-dasharray="6 8"
          transform="rotate(${rotDeg} ${cx} ${cy})" />
      </svg>
      ${polls.map((p, i) => {
        const closed = isClosed(p);
        return `
          <div class="orbit-item" data-orbit-item="${i}" role="button" tabindex="0" aria-label="Open poll ${esc(p.title)}">
            <div class="orbit-item-inner">
              <div class="orbit-poll-title">${esc(p.title)}</div>
              <div class="orbit-poll-meta">
                <span>${p.responses.length} votes</span>
                <span class="orbit-status ${closed ? 'closed' : ''}">${closed ? 'Closed' : 'Open'}</span>
              </div>
            </div>
          </div>`;
      }).join('')}
      <div class="orbit-center-content">
        <div class="orbit-center-badge">${polls.length} Poll${polls.length === 1 ? '' : 's'}</div>
      </div>
    </div>`;

  const root = container.querySelector('#pollOrbit');
  const items = Array.from(root.querySelectorAll('[data-orbit-item]'));
  const lut = new Float32Array(SAMPLES * 2);
  let yMin = Infinity;
  let yMax = -Infinity;

  for (let i = 0; i < SAMPLES; i++) {
    const theta = (i / SAMPLES) * Math.PI * 2;
    const dx = Math.cos(theta) * rx;
    const dy = Math.sin(theta) * ry;
    const x = cx + dx * cos - dy * sin;
    const y = cy + dx * sin + dy * cos;
    lut[i * 2] = x;
    lut[i * 2 + 1] = y;
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }

  const yMid = (yMin + yMax) / 2;
  const yHalf = Math.max(1, (yMax - yMin) / 2);

  let lap = 0;
  let manual = 0;
  let glide = 0;
  let speed = 1;
  let hovered = false;
  let drag = null;
  let last = performance.now();
  let raf = 0;

  const sample = (u) => {
    const f = (((u % 1) + 1) % 1) * SAMPLES;
    const i0 = Math.floor(f) % SAMPLES;
    const i1 = (i0 + 1) % SAMPLES;
    const t = f - Math.floor(f);
    return [
      lut[i0 * 2] + (lut[i1 * 2] - lut[i0 * 2]) * t,
      lut[i0 * 2 + 1] + (lut[i1 * 2 + 1] - lut[i0 * 2 + 1]) * t,
    ];
  };

  function render() {
    const w = root.clientWidth || baseW;
    const h = root.clientHeight || baseH;
    const scaleX = w / baseW;
    const scaleY = h / baseH;
    const sFit = Math.min(scaleX, scaleY);
    const p = lap + manual;

    items.forEach((el, i) => {
      const u = p + i / Math.max(1, items.length);
      const [x, y] = sample(u);
      const d = Math.max(-1, Math.min(1, (y - yMid) / yHalf));
      const weight = (d + 1) / 2;
      const sc = 1 + FRONT_GROW * weight - BACK_SHRINK * (1 - weight);
      const op = 1 - BACK_DIM * (1 - weight);

      const sx = (x - cx) * sFit + w / 2 - cardW / 2;
      const sy = (y - cy) * sFit + h / 2 - cardH / 2;
      const z = d <= 0 ? 10 + Math.round((d + 1) * 80) : 110 + Math.round(d * 80);

      el.style.width = `${cardW}px`;
      el.style.height = `${cardH}px`;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = String(z);
    });
  }

  function frame(now) {
    if (!root.isConnected) {
      cancelAnimationFrame(raf);
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    const want = hovered ? 0.2 : 1;
    speed += (want - speed) * (1 - Math.exp(-dt / 0.35));
    lap += (dt * speed) / duration;

    if (!drag && glide) {
      manual += glide * dt;
      glide *= Math.exp(-dt / 0.7);
      if (Math.abs(glide) < 0.0005) glide = 0;
    }

    render();
    raf = requestAnimationFrame(frame);
  }

  root.addEventListener('pointerenter', () => { hovered = true; });
  root.addEventListener('pointerleave', () => { hovered = false; });

  root.addEventListener('pointerdown', (e) => {
    drag = { id: e.pointerId, startX: e.clientX, startManual: manual, moved: false };
    glide = 0;
  });

  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
      root.setAttribute('data-dragging', '');
    }
    manual = drag.startManual + dx / 650;
  });

  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    root.removeAttribute('data-dragging');
    const wasDrag = drag.moved;
    drag = null;
    if (wasDrag) {
      root.dataset.suppressClick = '1';
      setTimeout(() => delete root.dataset.suppressClick, 180);
    }
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);

  items.forEach((el, i) => {
    el.addEventListener('click', () => {
      if (root.dataset.suppressClick) return;
      const poll = polls[i];
      if (!poll) return;
      go(isClosed(poll) ? `#/results/${poll.id}` : `#/poll/${poll.id}`);
    });
  });

  render();
  raf = requestAnimationFrame(frame);
}
