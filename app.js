'use strict';
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const AVATARS = ['🦊', '🐼', '🐯', '🦁', '🐸', '🐰', '🐨', '🦄', '🐙', '🐶', '🐱', '🐵'];
const WORLD_ICON = { schach: '⚡', matt: '👑', taktik: '🍴', gipfel: '🏔️' };
const TYPE_LABEL = { stars: 'Sterne', capture: 'Schlagen', pawnwar: 'Bauernkrieg', puzzle: '', qmate: 'Damen-Matt' };
const GOAL_LABEL = { check: 'Schach', mate: 'Matt', best: 'Taktik', mate2: 'Matt in 2' };
const pieceSvg = (code, cls = 'pc') => `<svg class="${cls}" viewBox="0 0 40 40"><use href="#pc-${code}"/></svg>`;
const starSvg = (on = true) => `<svg viewBox="0 0 24 24"><use href="#${on ? 'star' : 'starE'}"/></svg>`;

/* ---------------- storage ---------------- */
const KEY = 'schachAbenteuer.v1';
let DB = { profiles: [], settings: { voice: true, sound: true } };
try { const raw = localStorage.getItem(KEY); if (raw) DB = Object.assign(DB, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
let P = null; // current profile

/* ---------------- sound & speech ---------------- */
let AC = null;
function tone(freq, dur = 0.12, type = 'sine', vol = 0.18, when = 0) {
  if (!DB.settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + when;
    o.type = type; o.frequency.value = freq; o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
const SFX = {
  move: () => tone(520, 0.07, 'triangle', 0.15),
  cap: () => { tone(260, 0.1, 'square', 0.08); tone(180, 0.12, 'triangle', 0.12, 0.05); },
  star: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, i * 0.07)),
  good: () => [660, 880].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.09)),
  bad: () => { tone(200, 0.22, 'sawtooth', 0.07); tone(150, 0.25, 'sawtooth', 0.06, 0.1); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.12)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.18)),
};
let voice = null;
function pickVoice() { try { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /^de/i.test(v.lang) && /google|anna|helena|katja/i.test(v.name)) || vs.find(v => /^de/i.test(v.lang)) || null; } catch (e) {} }
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
function say(text, force) {
  if (!text || (!DB.settings.voice && !force)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; u.rate = 0.95; u.pitch = 1.05; if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------------- confetti ---------------- */
function confetti() {
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ffc83d', '#ff6b6b', '#4ecdc4', '#7b6cff', '#2fb36b', '#ff9ff3'];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6 }));
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.45; p.vx *= 0.99; p.a += 0.2; ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
    if (++f < 150) requestAnimationFrame(loop); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

/* ---------------- screens & overlays ---------------- */
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function ov(id, on = true) { $('#' + id).classList.toggle('on', on); }
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) c.closest('.ov').classList.remove('on'); });

/* ---------------- progress rules ---------------- */
const ALL = []; WORLDS.forEach((w, wi) => w.levels.forEach((lv, li) => ALL.push({ lv, w, wi, li })));
const findLv = id => ALL.find(x => x.lv.id === id);
const got = id => (P.stars[id] || 0);
const totalStars = () => Object.values(P.stars).reduce((a, b) => a + b, 0);
function worldOpen(wi) {
  if (P.unlockAll || wi === 0) return true;
  return WORLDS[wi - 1].levels.every(lv => lv.boss || got(lv.id) > 0) && worldOpen(wi - 1);
}
function levelOpen(wi, li) {
  if (P.unlockAll) return true;
  if (!worldOpen(wi)) return false;
  const lvs = WORLDS[wi].levels, lv = lvs[li];
  if (lv.needs && !got(lv.needs)) return false;
  for (let k = 0; k < li; k++) if (!lvs[k].boss && !got(lvs[k].id)) return false;
  return true;
}
function nextOpen(after) {
  const i = ALL.findIndex(x => x.lv.id === after);
  for (let k = i + 1; k < ALL.length; k++) if (levelOpen(ALL[k].wi, ALL[k].li)) return ALL[k];
  return null;
}
function firstUnplayed() { return ALL.find(x => levelOpen(x.wi, x.li) && !got(x.lv.id)); }

function newProfile(name, avatar) {
  const p = { id: 'p' + Date.now().toString(36), name, avatar, stars: {}, trophies: {}, pieces: {}, days: [], flags: {}, seenWorlds: {} };
  DB.profiles.push(p); save(); return p;
}

/* ---------------- profiles screen ---------------- */
function renderProfiles() {
  $('#kids').innerHTML = DB.profiles.map(p => `<button class="kid" data-id="${esc(p.id)}" type="button"><span class="av">${esc(p.avatar)}</span><b>${esc(p.name)}</b><small>${starSvg()}<span style="font-weight:700">${Object.values(p.stars).reduce((a, b) => a + b, 0)}</span> · 🏆 ${Object.keys(p.trophies).length}</small></button>`).join('') +
    `<button class="kid add" id="addKid" type="button"><span class="av">＋</span><b>Neues Kind</b></button>`;
  show('profiles');
}
$('#kids').addEventListener('click', e => {
  const k = e.target.closest('.kid'); if (!k) return;
  tone(1, 0.01, 'sine', 0.001); // unlock audio on iOS
  if (k.id === 'addKid') return openNew();
  P = DB.profiles.find(p => p.id === k.dataset.id); if (!P) return;
  if (!P.days.includes(today())) { P.days.push(today()); save(); }
  openMap(true);
});
let pickAv = AVATARS[0];
function openNew() {
  pickAv = AVATARS[DB.profiles.length % AVATARS.length];
  $('#newName').value = '';
  $('#avPick').innerHTML = AVATARS.map(a => `<button type="button" aria-pressed="${a === pickAv}" data-a="${a}">${a}</button>`).join('');
  ov('ovNew'); setTimeout(() => $('#newName').focus(), 100);
}
$('#avPick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pickAv = b.dataset.a; document.querySelectorAll('#avPick button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('#newOk').addEventListener('click', () => {
  const n = $('#newName').value.trim(); if (!n) { $('#newName').focus(); return; }
  P = newProfile(n.slice(0, 14), pickAv); P.days.push(today()); save();
  ov('ovNew', false); openMap(true);
});
$('#newName').addEventListener('keydown', e => { if (e.key === 'Enter') $('#newOk').click(); });

/* ---------------- map ---------------- */
function openMap(scroll) {
  $('#mapAv').textContent = P.avatar; $('#mapName').textContent = P.name;
  $('#starCount').textContent = totalStars();
  $('#trophyCount').textContent = Object.keys(P.trophies).length;
  // unlock pieces of open worlds
  WORLDS.forEach((w, wi) => { if (w.piece && worldOpen(wi)) P.pieces[w.piece] = 1; });
  $('#pieceCount').textContent = Object.keys(P.pieces).length;
  save();
  const next = firstUnplayed();
  const COLS = [2, 3, 4, 3, 2, 1, 0, 1];
  $('#mapScroll').innerHTML = WORLDS.map((w, wi) => {
    const open = worldOpen(wi), lvs = w.levels;
    const have = lvs.reduce((a, l) => a + got(l.id), 0), max = lvs.length * 3;
    const icon = w.piece ? pieceSvg('w' + w.piece, '') : `<b>${WORLD_ICON[w.id] || '★'}</b>`;
    let lockMsg = '';
    if (!open) { const prev = WORLDS[wi - 1]; lockMsg = `<div class="wlock">🔒 Schaffe zuerst alle Level in ${esc(prev.name)}.</div>`; }
    const nodes = lvs.map((lv, li) => {
      const ok = levelOpen(wi, li), s = got(lv.id), isNext = next && next.lv.id === lv.id;
      const col = COLS[(li + wi * 3) % COLS.length];
      let inner;
      if (lv.type === 'bot') inner = BOTS[lv.level].icon;
      else if (lv.type === 'pawnwar') inner = pieceSvg('wp', '');
      else if (lv.type === 'qmate') inner = pieceSvg('wq', '');
      else inner = li + 1;
      if (!ok) inner = '🔒';
      const label = lv.type === 'bot' ? BOTS[lv.level].name : lv.type === 'puzzle' ? GOAL_LABEL[lv.goal] : TYPE_LABEL[lv.type];
      return `<button class="node${ok ? '' : ' locked'}${s ? ' done' : ''}${lv.boss ? ' boss' : ''}${isNext ? ' next' : ''}" style="grid-column:${col + 1};grid-row:${li + 1}" data-id="${lv.id}" type="button" ${ok ? '' : 'aria-disabled="true"'} aria-label="${esc(label || 'Level ' + (li + 1))}">
        <span class="dot">${inner}</span>
        <span class="st">${ok && lv.type !== 'bot' ? [1, 2, 3].map(k => starSvg(s >= k)).join('') : lv.type === 'bot' && s ? '🏆' : ''}</span>
        ${label ? `<span class="lbl">${esc(label)}</span>` : ''}</button>`;
    }).join('');
    return `<section class="world${open ? '' : ' locked'}" style="background:${open ? w.color : '#45447a'}" id="w-${w.id}">
      <div class="whead"><span class="wp">${icon}</span><div><h2>${esc(w.name)}</h2><small>${starSvg()} ${have} / ${max}</small></div></div>
      ${lockMsg}<div class="path">${nodes}</div></section>`;
  }).join('') + `<p style="text-align:center;color:#fff;opacity:.7;font-size:16px;margin:24px">Staunty-Figuren: sadsnake1 (lichess), CC BY-NC-SA 4.0</p>`;
  show('map');
  drawTrails();
  if (scroll && next) setTimeout(() => { const n = document.querySelector(`.node[data-id="${next.lv.id}"]`); if (n) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
  // first visit: introduce Toni Turm
  if (!P.flags.intro) { P.flags.intro = 1; save(); showUnlock({ piece: 'r', first: true }); }
}
function drawTrails() {
  document.querySelectorAll('#mapScroll .path').forEach(path => {
    const old = path.querySelector('.trail'); if (old) old.remove();
    const box = path.getBoundingClientRect();
    const pts = [...path.querySelectorAll('.dot')].map(d => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    if (pts.length < 2) return;
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2; d += ` C${x0} ${my} ${x1} ${my} ${x1} ${y1}`; }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'trail');
    svg.innerHTML = `<path d="${d}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 18"/>`;
    path.prepend(svg);
  });
}
let rsz; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if ($('#map').classList.contains('on')) drawTrails(); if (Board.el) Board.redraw(); }, 150); });
$('#mapScroll').addEventListener('click', e => {
  const n = e.target.closest('.node'); if (!n) return;
  const x = findLv(n.dataset.id);
  if (!levelOpen(x.wi, x.li)) { SFX.bad(); say('Dieses Level ist noch gesperrt.'); return; }
  startLevel(x);
});
$('#toProfiles').addEventListener('click', () => { try { speechSynthesis.cancel(); } catch (e) {} renderProfiles(); });

/* ---------------- board ---------------- */
const FILES = 'abcdefgh';
const Board = {
  el: null, sel: null, locked: false, R: null, hintSq: [],
  build() {
    const b = document.createElement('div'); b.className = 'board'; b.id = 'board';
    for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
      const s = document.createElement('div'), name = FILES[f] + (r + 1);
      s.className = 'sq ' + ((f + r) % 2 ? 'l' : 'd'); s.dataset.sq = name; b.appendChild(s);
    }
    const th = document.createElement('div'); th.className = 'think'; th.id = 'think';
    $('#boardWrap').innerHTML = ''; $('#boardWrap').append(th, b); this.el = b; this.bind();
  },
  draw(v) {
    this.v = v;
    const dests = this.sel ? this.R.dests(this.sel) : [];
    for (const s of this.el.children) {
      const q = s.dataset.sq, f = FILES.indexOf(q[0]), r = +q[1] - 1;
      let h = '';
      if (r === 0) h += `<span class="co f">${q[0]}</span>`;
      if (f === 0) h += `<span class="co r">${q[1]}</span>`;
      if (v.stars && v.stars.includes(q)) h += starSvg().replace('<svg', '<svg class="starOn"');
      const p = v.pieces[q]; if (p) h += pieceSvg(p, 'pc' + (v.pop === q ? ' pop' : ''));
      const d = dests.find(x => x.to === q); if (d) h += `<span class="mv${d.cap ? ' cap' : ''}"></span>`;
      s.innerHTML = h;
      s.classList.toggle('last', !!(v.last && v.last.includes(q)));
      s.classList.toggle('sel', this.sel === q);
      s.classList.toggle('danger', !!(v.danger && v.danger.includes(q)));
      s.classList.toggle('check', v.check === q);
      s.classList.toggle('hint', this.hintSq.includes(q));
    }
  },
  redraw() { if (this.R) this.draw(this.R.view()); },
  sqAt(x, y) { const e = document.elementFromPoint(x, y); const s = e && e.closest && e.closest('.sq'); return s && this.el.contains(s) ? s.dataset.sq : null; },
  bind() {
    let down = null, ghost = null;
    const el = this.el;
    el.addEventListener('pointerdown', e => {
      if (this.locked || !this.R) return;
      const q = this.sqAt(e.clientX, e.clientY); if (!q) return;
      tone(1, 0.01, 'sine', 0.001);
      if (this.sel && this.R.dests(this.sel).some(d => d.to === q)) { const from = this.sel; this.sel = null; this.hintSq = []; this.R.move(from, q); return; }
      if (this.R.canPick(q)) {
        this.sel = q; this.redraw();
        down = { q, x: e.clientX, y: e.clientY, id: e.pointerId };
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
      } else if (this.sel) { this.sel = null; this.redraw(); }
    });
    el.addEventListener('pointermove', e => {
      if (!down || e.pointerId !== down.id) return;
      if (!ghost && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) {
        const code = this.v.pieces[down.q]; if (!code) return;
        ghost = document.createElement('div'); ghost.className = 'drag'; ghost.innerHTML = pieceSvg(code, '');
        ghost.firstChild.style.cssText = 'width:100%;height:100%'; document.body.appendChild(ghost);
        const pc = el.querySelector(`[data-sq="${down.q}"] .pc`); if (pc) pc.style.opacity = '.25';
      }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
    });
    const up = e => {
      if (!down || e.pointerId !== down.id) return;
      const from = down.q; down = null;
      if (ghost) {
        ghost.remove(); ghost = null;
        const to = this.sqAt(e.clientX, e.clientY);
        if (to && to !== from && this.R.dests(from).some(d => d.to === to)) { this.sel = null; this.hintSq = []; this.R.move(from, to); }
        else this.redraw();
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  },
  shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); },
  think(text) { const t = $('#think'); t.textContent = text || ''; t.classList.toggle('on', !!text); },
};

/* ---------------- engine (worker with main-thread fallback) ---------------- */
let worker = null, wid = 0; const pending = {};
try { worker = new Worker('worker.js'); worker.onmessage = e => { const r = pending[e.data.id]; if (r) { delete pending[e.data.id]; r(e.data.move); } }; worker.onerror = () => { worker = null; }; } catch (e) { worker = null; }
function engineMove(fen, level) {
  return new Promise(res => {
    if (worker) { const id = ++wid; pending[id] = res; worker.postMessage({ id, fen, level }); setTimeout(() => { if (pending[id]) { delete pending[id]; res(Engine.bestMove(fen, level)); } }, 15000); }
    else setTimeout(() => res(Engine.bestMove(fen, level)), 30);
  });
}

/* ---------------- level shell ---------------- */
let CUR = null; // { x, runner }
function setMsg(t, cls) { const m = $('#lvMsg'); m.textContent = t || ''; m.className = 'msg' + (cls ? ' ' + cls : ''); }
function setInfo(html) { $('#lvInfo').innerHTML = html; }
function setActs(list) {
  $('#lvActs').innerHTML = list.map((a, i) => `<button class="big ${a.cls || 'white'}" data-a="${i}" type="button">${a.label}</button>`).join('');
  $('#lvActs').onclick = e => { const b = e.target.closest('[data-a]'); if (b) list[+b.dataset.a].fn(); };
}
function startLevel(x) {
  try { speechSynthesis.cancel(); } catch (e) {}
  const { lv, w } = x;
  CUR = { x };
  $('#lvTitle').textContent = lv.type === 'bot' ? `${BOTS[lv.level].icon} ${BOTS[lv.level].name}` : `${w.name} · ${x.li + 1}`;
  const text = lv.type === 'bot' ? BOTS[lv.level].say : lv.say;
  $('#lvTask').textContent = text;
  setMsg(''); setInfo(''); setActs([]);
  show('level');
  if (!Board.el || !document.body.contains(Board.el)) Board.build();
  Board.sel = null; Board.hintSq = []; Board.locked = false; Board.think('');
  const R = { stars: MiniRunner, capture: MiniRunner, puzzle: PuzzleRunner, pawnwar: PawnRunner, bot: BotRunner, qmate: BotRunner }[lv.type](lv);
  CUR.runner = R; Board.R = R; Board.redraw();
  setTimeout(() => say(text), 250);
}
$('#sayBtn').addEventListener('click', () => say($('#lvTask').textContent, true));
$('#lvBack').addEventListener('click', () => { try { speechSynthesis.cancel(); } catch (e) {} CUR && CUR.runner && CUR.runner.stop && CUR.runner.stop(); openMap(false); });
$('#lvRestart').addEventListener('click', () => { CUR && CUR.runner && CUR.runner.stop && CUR.runner.stop(); startLevel(CUR.x); });

/* ---- one piece: collect stars / capture ---- */
function MiniRunner(lv) {
  let st = Mini.init(lv), moves = 0, mistakes = 0, hint = false, over = false;
  const opt = Mini.optimal(lv);
  const info = () => setInfo(`<span class="pill">Züge: ${moves}</span><span class="pill">${starSvg()} Bestwert: ${opt}</span>` + (lv.type === 'stars' ? `<span class="pill">Noch ${st.stars.length} ${st.stars.length === 1 ? 'Stern' : 'Sterne'}</span>` : `<span class="pill">Noch ${Object.keys(st.black).length} schwarz</span>`));
  const R = {
    view() {
      const pieces = {}; for (const s in st.black) pieces[s] = 'b' + st.black[s];
      pieces[st.at] = 'w' + st.t;
      return { pieces, stars: st.stars, danger: lv.safe ? Object.keys(Mini.attacked(st.black)) : [], pop: R.pop };
    },
    canPick: q => !over && q === st.at,
    dests: q => q === st.at ? Mini.moves(st.t, st.at, st.black).map(to => ({ to, cap: !!st.black[to] })) : [],
    move(from, to) {
      const nx = Mini.step(lv, st, to); moves++;
      if (nx.dead) {
        mistakes++; SFX.bad(); Board.shake();
        const v = R.view(); delete v.pieces[from]; v.pieces[to] = 'w' + st.t; v.danger = v.danger || []; Board.draw(v);
        setMsg('Oh nein! Auf dem roten Feld wird deine Figur geschlagen. Nochmal!', 'bad'); say('Oh nein! Auf dem roten Feld wird deine Figur geschlagen. Probier es nochmal!');
        Board.locked = true;
        setTimeout(() => { st = Mini.init(lv); moves = 0; Board.locked = false; R.pop = null; Board.redraw(); info(); }, 1300);
        return;
      }
      const gotStar = st.stars.length > nx.stars.length, cap = Object.keys(st.black).length > Object.keys(nx.black).length, promo = nx.t !== st.t;
      st = nx; R.pop = to;
      gotStar ? SFX.star() : cap ? SFX.cap() : SFX.move();
      if (promo) { setMsg('Verwandlung! Jetzt bist du eine Dame!', 'good'); say('Verwandlung! Jetzt bist du eine Dame!'); } else setMsg('');
      Board.redraw(); info();
      if (Mini.done(st)) {
        over = true;
        let s = moves <= opt ? 3 : moves <= opt + 2 ? 2 : 1;
        if (hint || mistakes) s = Math.min(s, 2); if (mistakes >= 3) s = 1;
        setTimeout(() => finish(s, { moves, opt }), 500);
      }
    },
  };
  info();
  setActs([{ label: '💡 Tipp', fn: () => { if (over) return; const h = Mini.hint(lv, st); if (h) { hint = true; Board.hintSq = [st.at, h]; Board.redraw(); setMsg('Schau auf die blauen Kreise.', ''); } } }]);
  return R;
}

/* ---- real chess puzzles ---- */
function chessView(c, last, pop) {
  const pieces = {}, b = c.board();
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const p = b[r][f]; if (p) pieces[FILES[f] + (8 - r)] = p.color + p.type; }
  let check = null;
  if (c.in_check()) for (const q in pieces) if (pieces[q] === c.turn() + 'k') check = q;
  return { pieces, last, check, pop };
}
function chessDests(c, q) { return c.moves({ square: q, verbose: true }).map(m => ({ to: m.to, cap: /[ce]/.test(m.flags) })); }
function PuzzleRunner(lv) {
  const list = PUZZLES[lv.set].slice(0, lv.count);
  let idx = 0, c, mistakes = 0, hint = false, step = 0, last = null, busy = false;
  const load = () => { c = new Chess(list[idx].fen); step = 0; last = null; Board.hintSq = []; info(); Board.redraw(); };
  const info = () => setInfo(`<div class="dots">${list.map((_, i) => `<i class="${i < idx ? 'ok' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>`);
  const judge = m => {
    if (lv.goal === 'check') return c.in_check();
    if (lv.goal === 'mate') return c.in_checkmate();
    if (lv.goal === 'best') return list[idx].sol.includes(m.san);
    if (lv.goal === 'mate2') return step === 0 ? Engine.defenderLost(c, 1) : c.in_checkmate();
  };
  const R = {
    view: () => chessView(c, last, R.pop),
    canPick: q => !busy && c.turn() === 'w' && (c.get(q) || {}).color === 'w',
    dests: q => chessDests(c, q),
    async move(from, to) {
      const m = c.move({ from, to, promotion: 'q' }); if (!m) return;
      last = [from, to]; R.pop = to; m.captured ? SFX.cap() : SFX.move(); Board.redraw();
      busy = true;
      if (judge(m)) {
        if (lv.goal === 'mate2' && step === 0) {
          step = 1; setMsg('Gut! Jetzt antwortet Schwarz …', 'good'); await wait(800);
          const d = Engine.bestDefence(c.fen()); if (d) { c.move(d); last = [d.from, d.to]; R.pop = d.to; SFX.move(); }
          Board.redraw(); setMsg('Und jetzt: Schachmatt!', ''); busy = false; return;
        }
        const word = c.in_checkmate() ? 'Schachmatt!' : c.in_check() ? 'Schach!' : 'Richtig!';
        if (c.in_checkmate()) P.flags.mate = 1; else if (c.in_check()) P.flags.check = 1;
        SFX.good(); setMsg(word + ' 🎉', 'good'); say(word);
        await wait(1200); idx++;
        if (idx >= list.length) { const s = !mistakes && !hint ? 3 : mistakes <= 2 ? 2 : 1; finish(s, {}); return; }
        busy = false; setMsg(''); load();
      } else {
        mistakes++; SFX.bad(); Board.shake();
        const txt = lv.goal === 'check' ? 'Das ist kein Schach. Versuch es nochmal!' : lv.goal === 'mate' || step === 1 ? 'Der König kann noch fliehen. Versuch es nochmal!' : 'Das ist nicht der beste Zug. Versuch es nochmal!';
        setMsg(txt, 'bad'); say(txt);
        await wait(900); c.undo(); last = null; R.pop = null; busy = false; Board.redraw();
      }
    },
  };
  setActs([{ label: '💡 Tipp', fn: () => {
    if (busy) return; let m = null;
    if (lv.goal === 'check') m = c.moves({ verbose: true }).find(x => /[+#]/.test(x.san));
    else if (lv.goal === 'mate' || step === 1) m = c.moves({ verbose: true }).find(x => x.san.includes('#'));
    else m = c.moves({ verbose: true }).find(x => list[idx].sol.includes(x.san));
    if (m) { hint = true; Board.hintSq = [m.from]; Board.redraw(); setMsg('Diese Figur ist die richtige. Wohin muss sie?', ''); }
  } }]);
  load();
  return R;
}

/* ---- Bauernkrieg ---- */
function PawnRunner(lv) {
  let st = PawnWar.start(), last = null, over = false, busy = false;
  const view = () => { const pieces = {}; for (const s in st.w) pieces[s] = 'wp'; for (const s in st.b) pieces[s] = 'bp'; return { pieces, last, pop: R.pop }; };
  const end = w => { over = true; if (w === 'w') { finish(3, { won: true }); } else { finish(0, { lost: 'Schwarz hat gewonnen.' }); } };
  const R = {
    view, canPick: q => !over && !busy && st.turn === 'w' && !!st.w[q],
    dests: q => PawnWar.moves(st).filter(m => m[0] === q).map(m => ({ to: m[1], cap: !!st.b[m[1]] })),
    async move(from, to) {
      const cap = !!st.b[to]; st = PawnWar.play(st, [from, to]); last = [from, to]; R.pop = to; cap ? SFX.cap() : SFX.move(); Board.redraw();
      let w = PawnWar.winner(st); if (w) { await wait(500); return end(w); }
      busy = true; Board.think('Schwarz überlegt …'); await wait(550);
      const m = PawnWar.aiMove(st, 3, 70); const c2 = !!st.w[m[1]];
      st = PawnWar.play(st, m); last = m; R.pop = m[1]; c2 ? SFX.cap() : SFX.move(); Board.think(''); busy = false; Board.redraw();
      w = PawnWar.winner(st); if (w) { await wait(500); end(w); }
    },
  };
  setInfo('<span class="pill">Du spielst Weiß</span>');
  return R;
}

/* ---- games against the computer (and the queen-mate challenge) ---- */
function BotRunner(lv) {
  const isQ = lv.type === 'qmate', level = isQ ? 5 : lv.level, bot = BOTS[level];
  const c = new Chess(isQ ? lv.fen : undefined);
  let last = null, busy = false, over = false, myMoves = 0, alive = true;
  const R = {
    view: () => chessView(c, last, R.pop),
    canPick: q => !over && !busy && c.turn() === 'w' && (c.get(q) || {}).color === 'w',
    dests: q => chessDests(c, q),
    stop() { alive = false; },
    async move(from, to) {
      const m = c.move({ from, to, promotion: 'q' }); if (!m) return;
      myMoves++; last = [from, to]; R.pop = to; m.captured ? SFX.cap() : SFX.move(); setMsg(''); Board.redraw();
      if (checkEnd()) return;
      busy = true; Board.think(isQ ? 'Schwarz überlegt …' : `${bot.icon} ${bot.name} denkt nach …`);
      const t0 = Date.now(), r = await engineMove(c.fen(), level);
      await wait(Math.max(0, 450 - (Date.now() - t0)));
      if (!alive) return;
      if (r) { const mm = c.move({ from: r.from, to: r.to, promotion: r.promotion || 'q' }); last = [r.from, r.to]; R.pop = r.to; mm && mm.captured ? SFX.cap() : SFX.move(); }
      Board.think(''); busy = false; Board.redraw();
      if (c.in_check() && !c.game_over()) setMsg('Schach! Rette deinen König.', 'bad');
      checkEnd();
    },
  };
  function checkEnd() {
    if (isQ) {
      const hasQ = c.board().some(r => r.some(p => p && p.type === 'q'));
      if (c.in_checkmate()) { over = true; P.flags.mate = 1; finish(myMoves <= 14 ? 3 : myMoves <= 24 ? 2 : 1, { won: true, moves: myMoves }); return true; }
      if (c.in_stalemate()) { over = true; finish(0, { lost: 'Patt! Der König kann nicht ziehen, steht aber nicht im Schach. Das ist unentschieden.' }); return true; }
      if (!hasQ) { over = true; finish(0, { lost: 'Deine Dame wurde geschlagen.' }); return true; }
      if (myMoves >= 40) { over = true; finish(0, { lost: 'Das hat zu lange gedauert. Versuch es schneller!' }); return true; }
      return false;
    }
    if (!c.game_over()) return false;
    over = true;
    if (c.in_checkmate()) { if (c.turn() === 'b') { P.flags.mate = 1; finish(3, { won: true }); } else finish(0, { lost: `${bot.name} hat dich schachmatt gesetzt.` }); }
    else finish(1, { draw: true });
    return true;
  }
  const acts = [{ label: '↩ Zug zurück', fn: () => { if (busy || over || c.history().length === 0) return; c.undo(); if (c.turn() === 'b') c.undo(); myMoves = Math.max(0, myMoves - 1); last = null; setMsg(''); Board.redraw(); } }];
  if (!isQ) acts.push({ label: '🏳 Aufgeben', fn: () => { if (over) return; over = true; alive = false; finish(0, { lost: 'Du hast aufgegeben.' }); } });
  setActs(acts);
  setInfo(isQ ? '<span class="pill">Ziel: Matt in höchstens 14 Zügen</span>' : '<span class="pill">Du spielst Weiß</span>');
  return R;
}

/* ---------------- finishing a level ---------------- */
function finish(stars, ex) {
  const { lv, wi } = CUR.x;
  const openBefore = WORLDS.map((_, i) => worldOpen(i));
  const prev = got(lv.id);
  if (stars > prev) P.stars[lv.id] = stars;
  // trophies
  const newT = [];
  const give = id => { if (!P.trophies[id]) { P.trophies[id] = Date.now(); newT.push(TROPHIES.find(t => t.id === id)); } };
  if (stars > 0) give('first');
  if (stars === 3) give('perfect');
  const tot = totalStars();
  if (tot >= 25) give('s25'); if (tot >= 60) give('s60'); if (tot >= 120) give('s120');
  if (stars > 0 && lv.trophy) give(lv.trophy);
  if (stars > 0 && lv.type === 'bot') give('bot' + lv.level);
  if (P.flags.check) give('check');
  if (P.flags.mate) give('mate');
  if (P.days.length >= 3) give('days3'); if (P.days.length >= 7) give('days7');
  WORLDS.forEach(w => { if (w.levels.every(l => l.type === 'bot' ? got(l.id) > 0 : got(l.id) === 3)) give('all_' + w.id); });
  const unlocked = WORLDS.map((w, i) => !openBefore[i] && worldOpen(i) ? w : null).filter(Boolean);
  unlocked.forEach(w => { if (w.piece) P.pieces[w.piece] = 1; });
  if (Object.keys(P.pieces).length >= 6) give('allpieces');
  save();

  const nxt = stars > 0 ? nextOpen(lv.id) : null;
  let title, text;
  if (stars === 0) { title = ex.draw ? 'Unentschieden' : 'Schade!'; text = (ex.lost || '') + ' Versuch es nochmal!'; SFX.lose(); }
  else {
    title = ex.draw ? 'Unentschieden!' : stars === 3 ? 'Super!' : stars === 2 ? 'Toll gemacht!' : 'Geschafft!';
    text = ex.draw ? 'Niemand hat gewonnen. Dafür gibt es einen Stern.' : lv.type === 'bot' ? `Du hast ${BOTS[lv.level].name} besiegt!` : ex.opt !== undefined ? (ex.moves <= ex.opt ? 'Mit den wenigsten Zügen!' : `Du hast ${ex.moves} Züge gebraucht. Mit ${ex.opt} Zügen gibt es 3 Sterne.`) : '';
    SFX.win(); confetti();
  }
  const isBotWin = lv.type === 'bot' && stars === 3;
  $('#resultCard').innerHTML = `
    ${isBotWin ? `<div style="font-size:90px;line-height:1">🏆</div>` : `<div class="bigstars">${[1, 2, 3].map(k => `<svg viewBox="0 0 24 24" class="${stars >= k ? 'got' : ''}" style="animation-delay:${k * 0.25}s"><use href="#${stars >= k ? 'star' : 'starE'}"/></svg>`).join('')}</div>`}
    <h2>${title}</h2><p>${esc(text)}</p>
    ${newT.length ? `<div class="newT">${newT.map(t => `<div><span>${t.icon}</span>Neuer Pokal: ${esc(t.name)}</div>`).join('')}</div>` : ''}
    <div class="cardActs">
      <button class="big white" id="rAgain" type="button">↻ Nochmal</button>
      ${nxt ? `<button class="big gold" id="rNext" type="button">Weiter ▶</button>` : `<button class="big gold" id="rMap" type="button">Zur Karte</button>`}
    </div>`;
  ov('ovResult');
  setTimeout(() => say(title + ' ' + text + (newT.length ? ' Du hast einen neuen Pokal bekommen!' : '')), 400);
  const after = go => { ov('ovResult', false); if (unlocked.length) { showUnlock({ world: unlocked[0], then: go }); } else go(); };
  $('#rAgain').onclick = () => after(() => startLevel(CUR.x));
  if (nxt) $('#rNext').onclick = () => after(() => startLevel(nxt));
  else $('#rMap').onclick = () => after(() => openMap(true));
}

/* ---------------- unlock / collection / trophies ---------------- */
function showUnlock({ world, piece, first, then }) {
  const pc = piece || (world && world.piece);
  let html;
  if (pc) {
    const P_ = PIECES[pc];
    html = `<p style="margin:0;font-size:22px;font-weight:600;color:#4b48b8">${first ? 'Deine erste Figur!' : 'Neue Welt: ' + esc(world.name)}</p>
      <svg class="unlockPiece" viewBox="0 0 40 40"><use href="#pc-w${pc}"/></svg>
      <h2>${esc(P_.name)}</h2><p>${esc(P_.say)}</p>`;
  } else {
    html = `<div style="font-size:110px;line-height:1.1">${WORLD_ICON[world.id] || '★'}</div><h2>Neue Welt!</h2><p>${esc(world.name)} ist jetzt offen. Neue Abenteuer warten auf dich!</p>`;
  }
  $('#unlockCard').innerHTML = html + `<div class="cardActs"><button class="big gold" id="uOk" type="button">Juhu!</button></div>`;
  ov('ovUnlock'); SFX.win(); confetti();
  setTimeout(() => say(pc ? (first ? 'Deine erste Figur! ' : 'Neue Welt! ') + PIECES[pc].say : 'Neue Welt! ' + world.name + ' ist jetzt offen.'), 500);
  $('#uOk').onclick = () => { ov('ovUnlock', false); try { speechSynthesis.cancel(); } catch (e) {} (then || (() => openMap(true)))(); };
}
$('#trophyBtn').addEventListener('click', () => {
  $('#shelf').innerHTML = TROPHIES.map(t => { const h = !!P.trophies[t.id]; return `<div class="tro${h ? '' : ' no'}"><span>${t.icon}</span><b>${esc(t.name)}</b><small>${esc(t.how)}</small></div>`; }).join('');
  ov('ovTrophies');
});
$('#pieceBtn').addEventListener('click', () => {
  $('#figs').innerHTML = ['r', 'b', 'q', 'k', 'n', 'p'].map(k => { const h = !!P.pieces[k], x = PIECES[k]; return `<div class="fig${h ? '' : ' no'}"><svg class="pc2" viewBox="0 0 40 40"><use href="#pc-w${k}"/></svg><div><b>${h ? esc(x.name) : '???'}</b><small>${h ? esc(x.art) : 'Noch nicht gefunden'}</small></div>${h ? `<button class="say" data-say="${k}" type="button" aria-label="Vorlesen">🔊</button>` : ''}</div>`; }).join('');
  ov('ovPieces');
});
$('#figs').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(PIECES[b.dataset.say].say, true); });

/* ---------------- parents ---------------- */
function parents() {
  const a = 20 + Math.floor(Math.random() * 60), b = 10 + Math.floor(Math.random() * 30);
  $('#parentsCard').innerHTML = `<h2>Für Eltern</h2><p>Bitte rechnen: ${a} + ${b} = ?</p><label class="field"><input id="gate" inputmode="numeric" autocomplete="off"></label>
    <div class="cardActs"><button class="big white" data-close type="button">Abbrechen</button><button class="big gold" id="gateOk" type="button">OK</button></div>`;
  ov('ovParents'); setTimeout(() => $('#gate').focus(), 100);
  $('#gateOk').onclick = () => { if (+$('#gate').value === a + b) parentsPanel(); else { SFX.bad(); $('#gate').value = ''; } };
  $('#gate').onkeydown = e => { if (e.key === 'Enter') $('#gateOk').click(); };
}
function parentsPanel() {
  const rows = DB.profiles.map(p => `<div class="prow"><span class="av">${esc(p.avatar)}</span><b>${esc(p.name)}</b>
     <button class="mini" data-act="unlock" data-id="${p.id}" type="button">${p.unlockAll ? 'Sperren wieder an' : 'Alles freischalten'}</button>
     <button class="mini" data-act="reset" data-id="${p.id}" type="button">Fortschritt löschen</button>
     <button class="mini red" data-act="del" data-id="${p.id}" type="button">Löschen</button></div>`).join('') || '<p>Noch keine Kinder angelegt.</p>';
  $('#parentsCard').innerHTML = `<h2>Für Eltern</h2>
    <label class="tog">Aufgaben vorlesen <input type="checkbox" id="setVoice" ${DB.settings.voice ? 'checked' : ''}></label>
    <label class="tog">Töne <input type="checkbox" id="setSound" ${DB.settings.sound ? 'checked' : ''}></label>
    <div class="plist">${rows}</div>
    <p style="font-size:15px">Der Fortschritt wird nur auf diesem Gerät gespeichert. „Alles freischalten“ ist zum Ausprobieren gedacht.</p>
    <div class="cardActs"><button class="big gold" data-close type="button">Fertig</button></div>
    <p class="credit">Figuren „Staunty“ von sadsnake1 (lichess) über cm-chessboard, CC BY-NC-SA 4.0 · Regeln: chess.js (BSD)</p>`;
  $('#setVoice').onchange = e => { DB.settings.voice = e.target.checked; save(); };
  $('#setSound').onchange = e => { DB.settings.sound = e.target.checked; save(); };
  $('#parentsCard .plist').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const p = DB.profiles.find(x => x.id === b.dataset.id); if (!p) return;
    if (b.dataset.act === 'unlock') { p.unlockAll = !p.unlockAll; save(); parentsPanel(); return; }
    if (!b.dataset.armed) { b.dataset.armed = 1; const old = b.textContent; b.textContent = 'Sicher? Nochmal tippen'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = old; } }, 3000); return; }
    if (b.dataset.act === 'reset') Object.assign(p, { stars: {}, trophies: {}, pieces: {}, flags: {}, days: [today()] });
    if (b.dataset.act === 'del') DB.profiles = DB.profiles.filter(x => x !== p);
    save(); parentsPanel(); renderProfiles();
  };
}
$('#parentsBtn').addEventListener('click', parents);

/* ---------------- start ---------------- */
if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
renderProfiles();
}
