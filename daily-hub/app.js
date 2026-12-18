'use strict';
/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('hub_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('hub_' + k, JSON.stringify(v)); }
};
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const fmt = n => (Math.round(n * 100) / 100).toString();
const mmss = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- navigation ---------- */
function go(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === page));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.go === page));
  window.scrollTo(0, 0);
  refreshHome();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });

/* ---------- MATHS engine (also used by Seller) ---------- */
const Maths = {
  profit(cost, sell, qty) { return (sell - cost) * qty; },
  percentOf(p, n) { return p / 100 * n; },
  gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; },
  evalExpr(s) {
    s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s/g, '');
    if (!s || !/^[0-9+\-*/().]+$/.test(s)) return null;
    try { const r = Function('"use strict";return (' + s + ')')(); return isFinite(r) ? r : null; } catch { return null; }
  }
};

/* calculator */
const keys = ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','C','+','(',')','⌫','='];
$('cKeys').innerHTML = keys.map(k => `<button>${k}</button>`).join('');
function calcUpdate() { const r = Maths.evalExpr($('cExpr').value.replace(/−/g, '-')); $('cOut').textContent = r === null ? '…' : fmt(r); }
$('cKeys').addEventListener('click', e => {
  if (e.target.tagName !== 'BUTTON') return;
  const k = e.target.textContent, i = $('cExpr');
  if (k === 'C') i.value = '';
  else if (k === '⌫') i.value = i.value.slice(0, -1);
  else if (k === '=') { const r = Maths.evalExpr(i.value.replace(/−/g, '-')); if (r !== null) i.value = fmt(r); }
  else i.value += k;
  calcUpdate();
});
$('cExpr').addEventListener('input', calcUpdate);

/* maths tabs */
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.m-pane').forEach(p => p.classList.toggle('hide', p.id !== 'm-' + b.dataset.m));
});

/* percentages */
function pctUpdate() {
  $('pOut1').textContent = ($('p1').value && $('p2').value) ? fmt(Maths.percentOf(num($('p1').value), num($('p2').value))) : '—';
  $('pOut2').textContent = ($('p3').value && num($('p4').value)) ? fmt(num($('p3').value) / num($('p4').value) * 100) + '%' : '—';
}
['p1','p2','p3','p4'].forEach(id => $(id).addEventListener('input', pctUpdate));

/* fractions */
$('fGo').onclick = () => {
  let a = num($('f1n').value), b = num($('f1d').value), c = num($('f2n').value), d = num($('f2d').value);
  const op = $('fOp').value, out = $('fOut');
  if (!b || !d) { out.textContent = 'Denominators can’t be 0.'; return; }
  let n, m, s = '';
  if (op === '+' || op === '−') {
    const L = b * d / Maths.gcd(b, d);
    const A = a * (L / b), C = c * (L / d);
    s += `1) Same bottom: ${L}\n2) ${a}/${b} = ${A}/${L}, ${c}/${d} = ${C}/${L}\n`;
    n = op === '+' ? A + C : A - C; m = L;
    s += `3) ${A} ${op} ${C} = ${n}  →  ${n}/${m}\n`;
  } else if (op === '×') {
    n = a * c; m = b * d; s += `1) Top × top = ${n}\n2) Bottom × bottom = ${m}\n`;
  } else {
    if (!c) { out.textContent = 'Can’t divide by 0.'; return; }
    n = a * d; m = b * c; s += `1) Flip the second: ${d}/${c}\n2) Multiply: ${a}×${d} = ${n}, ${b}×${c} = ${m}\n`;
  }
  if (m < 0) { n = -n; m = -m; }
  const g = Maths.gcd(n, m);
  s += `Simplify (÷${g}): ${n / g}/${m / g}\nAs a decimal: ${fmt(n / m)}`;
  out.textContent = s;
};

/* practice */
let cur = null, score = store.get('score', { ok: 0, all: 0 });
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
function newQ() {
  const t = $('prType').value; let q, ans, steps;
  if (t === 'add') { const a = ri(12, 99), b = ri(12, 99); q = `${a} + ${b}`; ans = a + b; steps = `Add tens: ${Math.floor(a/10)*10} + ${Math.floor(b/10)*10} = ${Math.floor(a/10)*10 + Math.floor(b/10)*10}\nAdd ones: ${a%10} + ${b%10} = ${a%10 + b%10}\nTotal: ${ans}`; }
  else if (t === 'sub') { const a = ri(30, 99), b = ri(10, a - 1); q = `${a} − ${b}`; ans = a - b; steps = `Start at ${a}, take away ${b}.\n${a} − ${b} = ${ans}`; }
  else if (t === 'mul') { const a = ri(2, 12), b = ri(2, 12); q = `${a} × ${b}`; ans = a * b; steps = `${a} groups of ${b}.\n${a} × ${b} = ${ans}`; }
  else if (t === 'div') { const b = ri(2, 12), r = ri(2, 12); q = `${b * r} ÷ ${b}`; ans = r; steps = `How many ${b}s fit in ${b * r}?\n${b} × ${r} = ${b * r}, so the answer is ${r}`; }
  else { const p = [10, 20, 25, 50][ri(0, 3)], n = ri(2, 20) * 10; q = `${p}% of ${n}`; ans = p / 100 * n; steps = `${p}% = ${p}/100\n${p}/100 × ${n} = ${ans}`; }
  cur = { ans, steps }; $('prQ').textContent = q + ' = ?'; $('prA').value = ''; $('prOut').textContent = '';
}
$('prNew').onclick = newQ; $('prType').onchange = newQ;
$('prCheck').onclick = () => {
  if (!cur || $('prA').value === '') return;
  const ok = Math.abs(num($('prA').value) - cur.ans) < 0.001;
  score.all++; if (ok) score.ok++; store.set('score', score);
  $('prOut').textContent = (ok ? '✅ Correct!\n' : '❌ Not quite.\n') + 'Steps:\n' + cur.steps;
  $('prScore').textContent = `Score: ${score.ok} / ${score.all}`;
};
$('prScore').textContent = `Score: ${score.ok} / ${score.all}`;

/* quick profit (Maths tab) */
function qpUpdate() {
  const p = Maths.profit(num($('qpCost').value), num($('qpSell').value), num($('qpQty').value));
  $('qpOut').innerHTML = `<span class="${p >= 0 ? 'pos' : 'neg'}">${p >= 0 ? 'Profit' : 'Loss'}: ${fmt(Math.abs(p))}</span>`;
}
['qpCost','qpSell','qpQty'].forEach(id => $(id).addEventListener('input', qpUpdate));

/* ---------- SUGAR ---------- */
let sugar = store.get('sugar', []), limit = store.get('limit', 50);
$('sLimit').value = limit;
const sugarToday = () => sugar.filter(x => x.d === todayKey());
const sugarTotal = () => sugarToday().reduce((a, x) => a + x.g, 0);
function renderSugar() {
  const t = sugarTotal();
  $('sTotal').textContent = fmt(t) + ' g / ' + limit + ' g';
  $('sBar').style.width = Math.min(100, t / limit * 100) + '%';
  $('sBar').style.background = t > limit ? 'var(--r)' : 'var(--g)';
  const w = $('sWarn');
  w.classList.toggle('hide', t <= limit);
  w.textContent = `⚠️ You’re ${fmt(t - limit)} g over your limit today.`;
  $('sList').innerHTML = sugarToday().map(x => `<li><span>${esc(x.n)} · <b>${fmt(x.g)} g</b></span><button data-del="${x.id}">🗑</button></li>`).join('') || '<li class="muted">Nothing logged yet.</li>';
}
$('sAdd').onclick = () => {
  const g = num($('sGrams').value); if (!g) return;
  sugar.push({ id: Date.now(), d: todayKey(), n: $('sName').value.trim() || 'Item', g });
  store.set('sugar', sugar); $('sName').value = ''; $('sGrams').value = '';
  const over = sugarTotal() > limit; renderSugar(); if (over) alert('Careful: you’re over your sugar limit today.');
};
$('sSetLimit').onclick = () => { limit = num($('sLimit').value) || 50; store.set('limit', limit); renderSugar(); };
$('sList').onclick = e => { const id = e.target.dataset.del; if (id) { sugar = sugar.filter(x => x.id != id); store.set('sugar', sugar); renderSugar(); } };

/* ---------- SELLER (uses Maths.profit) ---------- */
let sales = store.get('sales', []);
const salesToday = () => sales.filter(x => x.d === todayKey());
function sellerPreview() {
  const p = Maths.profit(num($('eCost').value), num($('eSell').value), num($('eQty').value));
  $('eProfit').innerHTML = `<span class="${p >= 0 ? 'pos' : 'neg'}">${p >= 0 ? 'Profit' : 'Loss'}: ${fmt(Math.abs(p))}</span>`;
}
['eCost','eSell','eQty'].forEach(id => $(id).addEventListener('input', sellerPreview));
function renderSeller() {
  const l = salesToday();
  $('tSales').textContent = fmt(l.reduce((a, x) => a + x.sell * x.qty, 0));
  $('tProfit').textContent = fmt(l.reduce((a, x) => a + x.profit, 0));
  $('eList').innerHTML = l.map(x => `<li><span>${esc(x.n)} ×${x.qty}<br><small class="muted">profit ${fmt(x.profit)}</small></span><button data-del="${x.id}">🗑</button></li>`).join('') || '<li class="muted">No sales yet today.</li>';
}
$('eAdd').onclick = () => {
  const cost = num($('eCost').value), sell = num($('eSell').value), qty = num($('eQty').value) || 1;
  if (!sell) return;
  sales.push({ id: Date.now(), d: todayKey(), n: $('eName').value.trim() || 'Item', cost, sell, qty, profit: Maths.profit(cost, sell, qty) });
  store.set('sales', sales);
  ['eName','eCost','eSell'].forEach(i => $(i).value = ''); $('eQty').value = 1; sellerPreview(); renderSeller(); refreshHome();
};
$('eList').onclick = e => { const id = e.target.dataset.del; if (id) { sales = sales.filter(x => x.id != id); store.set('sales', sales); renderSeller(); refreshHome(); } };

/* ---------- QURAN (alquran.cloud text + cdn.islamic.network audio) ---------- */
const RECITERS = { 'ar.alafasy': 'Mishary Alafasy', 'ar.husary': 'Mahmoud Al-Husary', 'ar.minshawi': 'Mohamed Al-Minshawi', 'ar.abdulbasitmurattal': 'Abdul Basit (Murattal)', 'ar.shaatree': 'Abu Bakr Ash-Shaatree' };
const audio = $('qAudio'); let surahs = [], pending = null;
$('qReciter').innerHTML = Object.entries(RECITERS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
const audioUrl = (rec, n) => `https://cdn.islamic.network/quran/audio-surah/128/${rec}/${n}.mp3`;
const lastPos = () => store.get('lastpos', null);

async function loadSurahs() {
  try {
    const r = await (await fetch('https://api.alquran.cloud/v1/surah')).json();
    surahs = r.data; store.set('surahs', surahs);
  } catch { surahs = store.get('surahs', []); }
  if (!surahs.length) surahs = Array.from({length:114},(_,i)=>({number:i+1,englishName:'Surah '+(i+1),name:''}));
  $('qSurah').innerHTML = surahs.map(s => `<option value="${s.number}">${s.number}. ${s.englishName} (${s.name})</option>`).join('');
  const lp = lastPos(); if (lp) { $('qSurah').value = lp.surah; $('qReciter').value = lp.reciter; }
  selectSurah(false); refreshHome();
}
async function loadText() {
  const n = $('qSurah').value; if (!n) return;
  $('qText').textContent = 'Loading…';
  try {
    const r = await (await fetch(`https://api.alquran.cloud/v1/surah/${n}/editions/quran-uthmani,en.sahih`)).json();
    const [ar, en] = r.data;
    $('qText').innerHTML = ar.ayahs.map((a, i) => `<div class="ay"><div class="ar">${esc(a.text)} ﴿${a.numberInSurah}﴾</div><div class="tr">${esc(en.ayahs[i].text)}</div></div>`).join('');
    toggleTrans();
  } catch { $('qText').textContent = 'Couldn’t load the text. Check your internet.'; }
}
function toggleTrans() { document.querySelectorAll('.tr').forEach(e => e.style.display = $('qTrans').checked ? '' : 'none'); }
function selectSurah(autoplay, seekTo) {
  $('qLink').innerHTML = `<a href="https://quran.com/${$('qSurah').value}" target="_blank" rel="noopener">Open this surah on Quran.com ↗</a>`;
  audio.src = audioUrl($('qReciter').value, $('qSurah').value);
  audio.playbackRate = num($('qSpeed').value) || 1;
  pending = seekTo || null;
  loadText();
  if (autoplay) audio.play();
}
audio.addEventListener('loadedmetadata', () => { if (pending) { audio.currentTime = pending; pending = null; } $('qDur').textContent = mmss(audio.duration); });
audio.addEventListener('timeupdate', () => {
  $('qSeek').value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
  $('qCur').textContent = mmss(audio.currentTime);
  if (!audio.paused && Math.floor(audio.currentTime) % 5 === 0) saveLast();
});
audio.addEventListener('play', () => $('qPlay').textContent = '⏸ Pause');
audio.addEventListener('pause', () => { $('qPlay').textContent = '▶ Play'; saveLast(); });
audio.addEventListener('error', () => { $('qMarkNote').textContent = 'Couldn’t load audio for this reciter/surah. Try another reciter.'; });
function saveLast() { if (audio.currentTime > 0) { store.set('lastpos', { surah: +$('qSurah').value, reciter: $('qReciter').value, time: audio.currentTime }); refreshHome(); } }
$('qSurah').onchange = () => selectSurah(false);
$('qReciter').onchange = () => { const t = audio.currentTime, was = !audio.paused; selectSurah(was, t); };
$('qPlay').onclick = () => audio.paused ? audio.play() : audio.pause();
$('qBack').onclick = () => audio.currentTime = Math.max(0, audio.currentTime - 10);
$('qFwd').onclick = () => audio.currentTime += 10;
$('qSeek').oninput = () => { if (audio.duration) audio.currentTime = $('qSeek').value / 100 * audio.duration; };
$('qSpeed').onchange = () => audio.playbackRate = num($('qSpeed').value);
$('qRepeat').onclick = () => { audio.loop = !audio.loop; $('qRepeat').textContent = '🔁 Repeat: ' + (audio.loop ? 'on' : 'off'); };
$('qTrans').onchange = toggleTrans;
$('qMark').onclick = () => { saveLast(); store.set('mark', store.get('lastpos', null)); $('qMarkNote').textContent = 'Bookmarked at ' + mmss(audio.currentTime) + '.'; };
$('qResume').onclick = () => {
  const m = store.get('mark', null) || lastPos(); if (!m) { $('qMarkNote').textContent = 'Nothing saved yet.'; return; }
  $('qSurah').value = m.surah; $('qReciter').value = m.reciter; selectSurah(true, m.time);
};

/* ---------- SALAH (adhan library: calculated on your device, no API) ---------- */
let loc = store.get('loc', null), times = null;
const NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const pad = n => String(n).padStart(2, '0');
function loadPrayer() {
  if (!loc) return;
  if (typeof adhan === 'undefined') { $('pMsg').textContent = 'Prayer library didn’t load. Check your internet.'; return; }
  const method = store.get('method', 'MuslimWorldLeague');
  const p = new adhan.PrayerTimes(new adhan.Coordinates(loc.lat, loc.lon), new Date(), adhan.CalculationMethod[method]());
  times = {}; NAMES.forEach(n => { const d = p[n.toLowerCase()]; times[n] = pad(d.getHours()) + ':' + pad(d.getMinutes()); });
  $('pLoc').textContent = `Location: ${fmt(loc.lat)}, ${fmt(loc.lon)}`;
  renderPrayer();
}
$('pMethod').value = store.get('method', 'MuslimWorldLeague');
$('pMethod').onchange = () => { store.set('method', $('pMethod').value); loadPrayer(); };
if (loc) { $('pLat').value = loc.lat; $('pLon').value = loc.lon; }
const at = hhmm => { const [h, m] = hhmm.split(':'); const d = new Date(); d.setHours(+h, +m, 0, 0); return d; };
function nextPrayer() {
  if (!times) return null; const now = new Date();
  for (const n of NAMES) if (at(times[n]) > now) return { n, t: at(times[n]) };
  const t = at(times.Fajr); t.setDate(t.getDate() + 1); return { n: 'Fajr', t };
}
function renderPrayer() {
  if (!times) { $('pNext').textContent = 'Set your city below'; $('pTable').innerHTML = ''; return; }
  const nx = nextPrayer();
  $('pTable').innerHTML = NAMES.map(n => `<tr class="${n === nx.n ? 'next' : ''}"><td>${n}</td><td>${times[n]}</td></tr>`).join('');
}
let lastFired = '';
setInterval(() => {
  const nx = nextPrayer(); if (!nx) return;
  const s = Math.max(0, Math.floor((nx.t - new Date()) / 1000));
  const txt = `${nx.n} in ${Math.floor(s / 3600)}h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`;
  $('pNext').textContent = txt; $('hPrayer').textContent = txt;
  if (s === 0 && $('pRemind').checked && lastFired !== nx.n + todayKey()) {
    lastFired = nx.n + todayKey();
    if ('Notification' in window && Notification.permission === 'granted') new Notification('It’s time for ' + nx.n);
    else alert('It’s time for ' + nx.n);
    setTimeout(renderPrayer, 1500);
  }
}, 1000);
$('pRemind').checked = store.get('remind', false);
$('pRemind').onchange = () => { store.set('remind', $('pRemind').checked); if ($('pRemind').checked && 'Notification' in window) Notification.requestPermission(); };
$('pSet').onclick = () => {
  if ($('pLat').value === '' || $('pLon').value === '') { $('pMsg').textContent = 'Enter latitude and longitude.'; return; }
  loc = { lat: num($('pLat').value), lon: num($('pLon').value) }; store.set('loc', loc); $('pMsg').textContent = 'Saved.'; loadPrayer();
};
$('pGps').onclick = () => navigator.geolocation
  ? navigator.geolocation.getCurrentPosition(p => { $('pLat').value = p.coords.latitude.toFixed(4); $('pLon').value = p.coords.longitude.toFixed(4); $('pSet').click(); }, () => { $('pMsg').textContent = 'GPS not allowed here. Type latitude/longitude instead.'; })
  : ($('pMsg').textContent = 'GPS not available.');

/* ---------- HOME ---------- */
function refreshHome() {
  const t = sugarTotal();
  $('hSugar').textContent = fmt(t) + ' g';
  $('hSugar').className = 'big' + (t > limit ? ' neg' : '');
  $('hSugarNote').textContent = t > limit ? `Over your ${limit} g limit` : `Limit: ${limit} g`;
  const l = salesToday();
  $('hSales').textContent = fmt(l.reduce((a, x) => a + x.sell * x.qty, 0));
  $('hProfit').textContent = fmt(l.reduce((a, x) => a + x.profit, 0));
  const lp = lastPos(), s = surahs.find(x => x.number === (lp && lp.surah));
  $('hQuran').textContent = lp ? `${s ? s.englishName : 'Surah ' + lp.surah} at ${mmss(lp.time)}` : 'Nothing yet';
}

/* ---------- start ---------- */
renderSugar(); renderSeller(); refreshHome(); loadSurahs(); loadPrayer(); newQ();
