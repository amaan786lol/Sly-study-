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

/* ---------- SALAH: times, calendar, log, reminders ---------- */
const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const CITIES = { 'Choose a city…': null, London: [51.5074, -0.1278], 'New York': [40.7128, -74.006], Toronto: [43.6532, -79.3832], Dubai: [25.2048, 55.2708], Makkah: [21.3891, 39.8579], Madinah: [24.5247, 39.5692], Karachi: [24.8607, 67.0011], Dhaka: [23.8103, 90.4125], Cairo: [30.0444, 31.2357], Istanbul: [41.0082, 28.9784], Jakarta: [-6.2088, 106.8456], 'Kuala Lumpur': [3.139, 101.6869], Johannesburg: [-26.2041, 28.0473], Sydney: [-33.8688, 151.2093] };
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const fromKey = k => { const [y, m, d] = k.split('-'); return new Date(+y, m - 1, +d); };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

let loc = store.get('loc', null);
let log = store.get('salahLog', {});            // { 'YYYY-MM-DD': ['Fajr', ...] }
let alarms = store.get('alarms', {});           // { Fajr: true, ... }
let selDay = todayKey(), calMonth = new Date(); calMonth.setDate(1);
let todayTimes = null, timesDay = '';

function timesFor(date) {
  if (!loc || typeof adhan === 'undefined') return null;
  const params = adhan.CalculationMethod[store.get('method', 'MuslimWorldLeague')]();
  params.madhab = adhan.Madhab[store.get('asr', 'Shafi')];
  const p = new adhan.PrayerTimes(new adhan.Coordinates(loc.lat, loc.lon), date, params);
  return Object.fromEntries(PRAYERS.map(n => [n, p[n.toLowerCase()]]));
}
function refreshTimes() { todayTimes = timesFor(new Date()); timesDay = todayKey(); renderSalah(); }
const dayPrayed = k => log[k] || [];
function setPrayed(k, name, on) {
  const s = new Set(dayPrayed(k)); on ? s.add(name) : s.delete(name);
  log[k] = PRAYERS.filter(p => s.has(p)); store.set('salahLog', log); renderSalah(); refreshHome();
}
function nextPrayer() {
  if (!todayTimes) return null;
  const now = new Date();
  for (const n of PRAYERS) if (todayTimes[n] > now) return { n, t: todayTimes[n] };
  const t = timesFor(new Date(Date.now() + 864e5)); return t ? { n: 'Fajr', t: t.Fajr } : null;
}

function renderSalah() {
  // today's prayer buttons (for the selected day)
  const isToday = selDay === todayKey();
  $('dayTitle').textContent = isToday ? 'Today — tap each prayer you prayed' : fromKey(selDay).toDateString() + ' — tap to edit';
  $('dayBtns').innerHTML = PRAYERS.map(n => {
    const on = dayPrayed(selDay).includes(n);
    return `<button data-p="${n}" class="${on ? 'done' : ''}"><span>${on ? '✓ ' : ''}${n}</span><span>${isToday && todayTimes ? hhmm(todayTimes[n]) : ''}</span></button>`;
  }).join('');
  // recent days as shortcuts
  $('recent').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = daysAgo(i), k = keyOf(d);
    return `<button data-day="${k}" class="${k === selDay ? 'sel' : ''}">${i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })} · ${dayPrayed(k).length}/5</button>`;
  }).join('');
  renderCalendar(); renderWeek(); renderAlarmList();
}
function renderCalendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), tk = todayKey();
  $('calTitle').textContent = calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  let html = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<b>${d}</b>`).join('');
  html += '<span></span>'.repeat((new Date(y, m, 1).getDay() + 6) % 7);
  for (let day = 1; day <= new Date(y, m + 1, 0).getDate(); day++) {
    const k = `${y}-${pad(m + 1)}-${pad(day)}`, n = dayPrayed(k).length;
    const cls = n === 5 ? 'full' : n > 0 ? 'some' : k < tk ? 'none' : '';
    html += `<button data-day="${k}" class="${cls} ${k === tk ? 'today' : ''} ${k === selDay ? 'sel' : ''}">${day}</button>`;
  }
  $('calGrid').innerHTML = html;
}
function renderWeek() {
  let total = 0;
  $('week').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(i => {
    const d = daysAgo(i), got = dayPrayed(keyOf(d)); total += got.length;
    return `<div class="wk"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span>${PRAYERS.map(n => `<i class="${got.includes(n) ? 'on' : ''}" title="${n}"></i>`).join('')}</div>`;
  }).join('');
  $('weekTotal').textContent = `${total} of 35 prayers logged in the last 7 days. Dots: Fajr, Dhuhr, Asr, Maghrib, Isha.`;
}
function upcomingAlarms() {
  const lead = num($('pLead').value) * 60000, now = Date.now(), out = [];
  for (let i = 0; i < 2; i++) {
    const t = timesFor(new Date(Date.now() + i * 864e5)); if (!t) return out;
    PRAYERS.filter(n => alarms[n]).forEach(n => { const at = t[n].getTime() - lead; if (at > now) out.push({ n, at: new Date(at) }); });
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 5);
}
function renderAlarmList() {
  const l = upcomingAlarms();
  $('alarmList').innerHTML = l.map(x => `<li><span>${x.n}</span><b>${keyOf(x.at) === todayKey() ? 'Today' : 'Tomorrow'} ${hhmm(x.at)}</b></li>`).join('') || '<li class="muted">No reminders on. Turn some on below.</li>';
}

/* events: day buttons, recent/calendar days, log today */
$('dayBtns').onclick = e => { const b = e.target.closest('[data-p]'); if (b) setPrayed(selDay, b.dataset.p, !dayPrayed(selDay).includes(b.dataset.p)); };
document.addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { selDay = b.dataset.day; renderSalah(); } });
$('logToday').onclick = () => {
  const now = new Date(), due = PRAYERS.filter(n => !todayTimes || todayTimes[n] <= now);
  const k = todayKey(); selDay = k; log[k] = PRAYERS.filter(n => dayPrayed(k).includes(n) || due.includes(n));
  store.set('salahLog', log); renderSalah(); refreshHome(); toast(`Logged ${log[k].length} of 5 for today. Well done.`);
};
$('calPrev').onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar(); };
$('calNext').onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar(); };

/* reminders */
$('alarmToggles').innerHTML = PRAYERS.map(n => `<label class="check"><input type="checkbox" data-a="${n}" ${alarms[n] ? 'checked' : ''}> ${n}</label>`).join('');
$('alarmToggles').onchange = e => {
  alarms[e.target.dataset.a] = e.target.checked; store.set('alarms', alarms);
  if (e.target.checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  renderAlarmList();
};
$('pLead').value = store.get('lead', '0');
$('pLead').onchange = () => { store.set('lead', $('pLead').value); renderAlarmList(); };
function toast(msg) {
  let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.className = 'show'; clearTimeout(t.h); t.h = setTimeout(() => t.className = '', 6000);
}
const fired = new Set();
function checkAlarms() {
  if (!todayTimes) return;
  const lead = num($('pLead').value) * 60000, now = Date.now();
  PRAYERS.filter(n => alarms[n]).forEach(n => {
    const at = todayTimes[n].getTime() - lead, id = n + todayKey();
    if (now >= at && now - at < 120000 && !fired.has(id)) {
      fired.add(id);
      const msg = lead ? `${n} is in ${lead / 60000} minutes.` : `It is time for ${n}.`;
      toast(msg);
      if ('Notification' in window && Notification.permission === 'granted') new Notification(msg);
    }
  });
}

/* location and method */
async function findCity() {
  const q = $('pCityName').value.trim(); if (!q) return;
  $('pMsg').textContent = 'Searching…';
  try {
    const r = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=' + encodeURIComponent(q))).json();
    if (!r.results) { $('pMsg').textContent = 'No city found. Try another spelling.'; $('pResults').innerHTML = ''; return; }
    $('pResults').innerHTML = r.results.map(c => `<button data-lat="${c.latitude}" data-lon="${c.longitude}">${esc(c.name)}${c.admin1 ? ', ' + esc(c.admin1) : ''}, ${esc(c.country_code || '')}</button>`).join('');
    $('pMsg').textContent = 'Tap your city.';
  } catch { $('pMsg').textContent = 'Couldn’t search (no internet?). Pick from the list below instead.'; }
}
$('pFind').onclick = findCity;
$('pCityName').addEventListener('keydown', e => { if (e.key === 'Enter') findCity(); });
$('pResults').onclick = e => { const b = e.target.closest('[data-lat]'); if (!b) return; $('pLat').value = (+b.dataset.lat).toFixed(4); $('pLon').value = (+b.dataset.lon).toFixed(4); $('pResults').innerHTML = ''; $('pSet').click(); };
$('pCity').innerHTML = Object.keys(CITIES).map(c => `<option>${c}</option>`).join('');
$('pCity').onchange = () => { const c = CITIES[$('pCity').value]; if (c) { $('pLat').value = c[0]; $('pLon').value = c[1]; } };
$('pMethod').value = store.get('method', 'MuslimWorldLeague'); $('pAsr').value = store.get('asr', 'Shafi');
if (loc) { $('pLat').value = loc.lat; $('pLon').value = loc.lon; $('pLoc').textContent = `Location: ${fmt(loc.lat)}, ${fmt(loc.lon)}`; }
$('pSet').onclick = () => {
  if ($('pLat').value === '' || $('pLon').value === '') { $('pMsg').textContent = 'Choose a city or enter latitude and longitude.'; return; }
  loc = { lat: num($('pLat').value), lon: num($('pLon').value) };
  store.set('loc', loc); store.set('method', $('pMethod').value); store.set('asr', $('pAsr').value);
  $('pLoc').textContent = `Location: ${fmt(loc.lat)}, ${fmt(loc.lon)}`; $('pMsg').textContent = 'Saved.'; refreshTimes();
};
$('pGps').onclick = () => navigator.geolocation
  ? navigator.geolocation.getCurrentPosition(p => { $('pLat').value = p.coords.latitude.toFixed(4); $('pLon').value = p.coords.longitude.toFixed(4); $('pSet').click(); }, () => { $('pMsg').textContent = 'GPS isn’t available. Choose a city instead.'; })
  : ($('pMsg').textContent = 'GPS isn’t available. Choose a city instead.');

/* clock: countdown, reminders, midnight refresh */
setInterval(() => {
  if (timesDay !== todayKey()) refreshTimes();
  checkAlarms();
  const nx = nextPrayer(); if (!nx) { $('pNext').textContent = 'Set your city below'; $('hPrayer').textContent = '—'; return; }
  const s = Math.max(0, Math.floor((nx.t - new Date()) / 1000));
  const txt = `${nx.n} in ${Math.floor(s / 3600)}h ${pad(Math.floor(s % 3600 / 60))}m`;
  $('pNext').textContent = txt; $('hPrayer').textContent = txt;
}, 1000);

/* ---------- HOME ---------- */
function refreshHome() {
  const t = sugarTotal();
  $('hSugar').textContent = fmt(t) + ' g';
  $('hSugar').className = 'big' + (t > limit ? ' neg' : '');
  $('hSugarNote').textContent = t > limit ? `Over your ${limit} g limit` : `Limit: ${limit} g`;
  const l = salesToday();
  $('hSales').textContent = fmt(l.reduce((a, x) => a + x.sell * x.qty, 0));
  $('hProfit').textContent = fmt(l.reduce((a, x) => a + x.profit, 0));
  $('hSalah').textContent = dayPrayed(todayKey()).length + '/5';
  const lp = lastPos(), s = surahs.find(x => x.number === (lp && lp.surah));
  $('hQuran').textContent = lp ? `${s ? s.englishName : 'Surah ' + lp.surah} at ${mmss(lp.time)}` : 'Nothing yet';
}

/* ---------- start ---------- */
renderSugar(); renderSeller(); loadSurahs(); refreshTimes(); refreshHome(); newQ();
