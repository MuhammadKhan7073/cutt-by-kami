/* Business details. Leave a field blank ('') until it is verified. */
const CONFIG = {
  mapsUrl: 'https://maps.app.goo.gl/kfeQXZGYbfpmzUhs7',
  whatsapp: '923452244121',   // international digits only, e.g. 923001234567
  instagram: ''   // full profile URL, e.g. https://instagram.com/cuttbykami
};

/* One price list feeds the menu, the totals and the WhatsApp message.
   spot = the real shop close-up: assets/spot-ID.webp */
const DATA = [
  { id: 'hair', name: 'Hair', short: 'Hair', items: [
    ['haircut', 'Haircut', 600],
    ['officer', 'Executive / officer cut', 800],
    ['wash', 'Hair wash + styling', 500],
    ['hairbeard', 'Hair + beard', 1200]
  ]},
  { id: 'beard', name: 'Beard & shave', short: 'Beard', items: [
    ['shave', 'Clean shave', 300],
    ['trim', 'Beard trim & shape', 400],
    ['fade', 'Beard fade', 500],
    ['italian', 'Italian beard', 500]
  ]},
  { id: 'care', name: 'Face & hair care', short: 'Care', items: [
    ['blackhead', 'Blackhead cleansing', 1000],
    ['scrub', 'Face scrub + mask', 1000],
    ['bright', 'Brightening facial', 1500],
    ['deepfacial', 'Deep cleansing facial', 1500],
    ['spa', 'Hair spa', 1000],
    ['condition', 'Deep conditioning', 1200],
    ['smooth', 'Hair smoothening', 4000]
  ]},
  { id: 'packages', name: 'Packages', short: 'Packages', items: [
    ['executive', 'Executive grooming', 1500],
    ['gentleman', 'Gentleman package', 2500],
    ['wedding', 'Groom / wedding package', 5000]
  ]}
];

const VIEWS = ['The back wall', 'The front door', 'The chairs'];
const CENTERS = [.388, .62, .56];   // the best part of each photo, left to right

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SERVICES = DATA.flatMap(g => g.items.map(([id, name, price]) => ({ id, name, price, group: g.id })));
const selected = new Set();
try {
  JSON.parse(sessionStorage.getItem('cbk-selection') || '[]')
    .filter(id => SERVICES.some(s => s.id === id))
    .forEach(id => selected.add(id));
} catch (e) {}

const money = n => 'Rs ' + n.toLocaleString('en-PK');
const plural = n => `${n} ${n === 1 ? 'service' : 'services'}`;
const chosen = () => SERVICES.filter(s => selected.has(s.id));
const sum = () => chosen().reduce((a, s) => a + s.price, 0);
const waNumber = () => /^\d{10,15}$/.test(CONFIG.whatsapp) ? CONFIG.whatsapp : '';
const save = () => { try { sessionStorage.setItem('cbk-selection', JSON.stringify([...selected])); } catch (e) {} };
const isOpen = () => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Karachi' }).format(new Date())) >= 12;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function spot(id) {
  const i = el('img');
  i.loading = 'lazy';
  i.width = i.height = 132;
  i.alt = '';
  i.src = `assets/spot-${id}.webp`;
  return i;
}

/* ---------- Price list ---------- */
function buildMenu() {
  DATA.forEach(g => {
    const a = el('a');
    a.href = '#' + g.id;
    a.append(spot(g.id), g.short);
    $('#spots').append(a);

    const box = el('section', 'group');
    box.id = g.id;
    const ul = el('ul');
    g.items.forEach(([id, name, price]) => {
      const row = el('button', 'row');
      row.type = 'button';
      row.dataset.id = id;
      const dot = el('i', 'dot');
      dot.setAttribute('aria-hidden', 'true');
      row.append(el('span', null, name), el('b', null, money(price)), dot);
      const li = el('li');
      li.append(row);
      ul.append(li);
    });
    box.append(spot(g.id), el('h3', null, g.name), ul);
    $('#menu').append(box);
  });
  $('#menu').addEventListener('click', e => {
    const row = e.target.closest('.row');
    if (!row) return;
    const id = row.dataset.id;
    if (selected.has(id)) selected.delete(id); else { selected.add(id); tipHat(); }
    save();
    refresh(true);
  });
}
function markSpot() {
  const line = innerHeight * .4;
  let now = 0, best = -Infinity;
  $$('.group').forEach((g, i) => {   // side by side groups share a top: the first one wins
    const top = g.getBoundingClientRect().top;
    if (top < line && top > best + 2) { best = top; now = i; }
  });
  [...$('#spots').children].forEach((a, i) => {
    a.classList.toggle('on', i === now);
    if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
}

/* ---------- Counter bar, list and ticket ---------- */
function listInto(ul, withRemove) {
  ul.replaceChildren();
  chosen().forEach(s => {
    const li = el('li');
    li.append(el('span', null, s.name), el('b', null, money(s.price)));
    if (withRemove) {
      const rm = el('button', 'x', '×');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + s.name);
      rm.addEventListener('click', () => {
        selected.delete(s.id);
        save();
        refresh(true);
        if (selected.size) ($('#selectionList .x') || $('#closeSelection')).focus(); else sheet.close();
      });
      li.append(rm);
    }
    ul.append(li);
  });
}
function whatsappLink() {
  const lines = chosen().map((s, i) => `${i + 1}. ${s.name}: ${money(s.price)}`).join('\n');
  const msg = `Hello Cutt By Kami, I'd like to enquire about these services:\n\n${lines}\n\nTotal: ${money(sum())}\n\nName:\nPreferred day and time:`;
  return `https://wa.me/${waNumber()}?text=${encodeURIComponent(msg)}`;
}
let hush = 0;
function barText() {
  if (hush) return;
  const n = selected.size;
  $('#barInfo').classList.remove('shh');
  $('#barSmall').textContent = n ? plural(n) : isOpen() ? 'Open now' : 'Closed now';
  $('#barBig').textContent = n ? money(sum()) : isOpen() ? 'till midnight' : 'opens at noon';
  $('#openNow').textContent = isOpen() ? 'Open now.' : 'Closed now, opens at 12 noon.';
}
let liveTimer;
function refresh(announce) {
  $$('.row').forEach(r => r.setAttribute('aria-pressed', String(selected.has(r.dataset.id))));
  const n = selected.size;
  const total = money(sum());
  if (announce) { clearTimeout(hush); hush = 0; }
  barText();
  $('#barMaps').hidden = n > 0;
  $('#reviewBtn').hidden = n === 0;
  $('#sheetTotal').textContent = $('#counterTotal').textContent = total;
  listInto($('#selectionList'), true);
  listInto($('#counterList'), false);
  const groups = new Set(chosen().map(s => s.group));
  $('#packageNote').hidden = !(groups.has('packages') && groups.size > 1);
  const wa = waNumber();
  $('#waRequest').hidden = !wa;
  if (wa && n) $('#waRequest').href = whatsappLink();
  if (announce) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { $('#liveTotal').textContent = `${plural(n)} selected, total ${total}`; }, 600);
  }
}

/* ---------- The kid ---------- */
const kid = $('#kid');
function tipHat() {
  kid.classList.remove('nod');
  void kid.offsetWidth;
  kid.classList.add('nod');
}
kid.addEventListener('click', () => {
  tipHat();
  clearTimeout(hush);
  $('#barInfo').classList.add('shh');
  $('#barSmall').textContent = 'Shh.';
  $('#barBig').textContent = 'Not a word.';
  hush = setTimeout(() => { hush = 0; barText(); }, 2200);
});

/* ---------- Opening: stepping back into the room, then looking around ---------- */
const opening = $('.opening');
const stage = $('#stage');
const strip = $('#strip');
const zoom = $('#zoom');
const photos = [...strip.children];
const viewButtons = $$('.views button');
let view = 0;
let inRoom = calm;
let width = innerWidth;

const loadRest = () => $$('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
addEventListener('scroll', loadRest, { once: true, passive: true });
addEventListener('pointerdown', loadRest, { once: true, passive: true });

const scrollDriven = CSS.supports('animation-timeline: view()');
function stepBack() {   // for browsers without scroll-linked CSS animation
  const f = window.kidFrame;
  const run = (opening.offsetHeight - stage.offsetHeight) * .72;
  const t = Math.min(1, Math.max(0, (scrollY - opening.offsetTop) / run));
  const k = 1 - t * t * (3 - 2 * t);
  zoom.style.transform = `translate(${f.x * k}px, ${f.y * k}px) scale(${1 + (f.z - 1) * k})`;
}
function onScroll() {
  ticking = false;
  if (!scrollDriven && !calm) stepBack();
  const past = $('#heroActs').getBoundingClientRect().bottom < 8;
  bar.classList.toggle('away', !past);
  if (!calm && past !== inRoom) {
    inRoom = past;
    if (!past) frameKid();   // back at the top: face the kid again
  }
  document.body.classList.toggle('in-room', inRoom);
  markSpot();
}
const bar = $('#bar');
let ticking = false;
const wake = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => {   // the address bar only changes height: leave the framing alone
  if (innerWidth !== width) {
    width = innerWidth;
    frameKid();
    if (view) goTo(view, true);
  }
  wake();
});
document.fonts.ready.then(() => { if (!view) frameKid(); wake(); });

function goTo(i, now) {
  loadRest();
  strip.scrollTo({ left: photos[i].offsetLeft + photos[i].offsetWidth * CENTERS[i] - strip.clientWidth / 2, behavior: calm || now ? 'auto' : 'smooth' });
}
viewButtons.forEach((b, i) => b.addEventListener('click', () => goTo(i)));
strip.addEventListener('scroll', () => {
  const mid = strip.scrollLeft + strip.clientWidth / 2;
  view = photos.reduce((a, p, i) => mid >= p.offsetLeft ? i : a, 0);
  viewButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === view)));
  $('#wallLine').classList.toggle('gone', view > 0);
}, { passive: true });

let grab = null;   // mouse drag on laptops; touch uses the browser's own swipe
strip.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button || !inRoom) return;
  grab = { x: e.clientX, left: strip.scrollLeft };
  strip.setPointerCapture(e.pointerId);
  strip.classList.add('dragging');
});
strip.addEventListener('pointermove', e => { if (grab) strip.scrollLeft = grab.left + grab.x - e.clientX; });
['pointerup', 'pointercancel'].forEach(t => strip.addEventListener(t, () => { grab = null; strip.classList.remove('dragging'); }));

/* ---------- Dialogs ---------- */
const sheet = $('#selectionDialog');
const ticket = $('#counterDialog');
const openTop = d => { d.showModal(); d.scrollTop = 0; };   // focus on a low button must not scroll a long list
const viewer = $('#photoDialog');
const backToBar = () => ($('#reviewBtn').hidden ? $('#barMaps') : $('#reviewBtn')).focus({ preventScroll: true });
$('#reviewBtn').addEventListener('click', () => { loadRest(); openTop(sheet); });
$('#closeSelection').addEventListener('click', () => sheet.close());
$('#counterBtn').addEventListener('click', () => { sheet.close(); openTop(ticket); });
$('#counterBack').addEventListener('click', () => { ticket.close(); openTop(sheet); });
$('#clearAll').addEventListener('click', () => { selected.clear(); save(); refresh(true); sheet.close(); });
[sheet, ticket].forEach(d => d.addEventListener('close', () => { if (!sheet.open && !ticket.open) backToBar(); }));

let photo = 0;
function showPhoto(i) {
  photo = (i + photos.length) % photos.length;
  loadRest();
  $('#expandedPhoto').src = photos[photo].src;
  $('#expandedPhoto').alt = photos[photo].alt;
  $('#photoCaption').textContent = VIEWS[photo];
  $('#photoIndex').textContent = `${photo + 1} / ${photos.length}`;
}
$('#openPhoto').addEventListener('click', () => { showPhoto(view); openTop(viewer); });
$('#closePhoto').addEventListener('click', () => viewer.close());
$('#nextPhoto').addEventListener('click', () => showPhoto(photo + 1));
$('#prevPhoto').addEventListener('click', () => showPhoto(photo - 1));
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') showPhoto(photo + 1);
  if (e.key === 'ArrowLeft') showPhoto(photo - 1);
});
viewer.addEventListener('close', () => { goTo(photo, true); $('#openPhoto').focus({ preventScroll: true }); });
let touchX = 0;
viewer.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
viewer.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 45) showPhoto(photo + (dx < 0 ? 1 : -1));
}, { passive: true });

const syncLock = () => document.body.classList.toggle('dialog-open', !!document.querySelector('dialog[open]'));
[sheet, ticket, viewer].forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  new MutationObserver(syncLock).observe(d, { attributes: true, attributeFilter: ['open'] });
});

/* ---------- Start ---------- */
buildMenu();
$$('[data-maps]').forEach(a => { a.href = CONFIG.mapsUrl; });
if (waNumber()) { $('#visitWhatsapp').href = 'https://wa.me/' + waNumber(); $('#visitWhatsapp').hidden = false; }
if (/^https:\/\//.test(CONFIG.instagram)) { $('#visitInstagram').href = CONFIG.instagram; $('#visitInstagram').hidden = false; }
$('#year').textContent = new Date().getFullYear();
refresh(false);
onScroll();
setInterval(barText, 30000);
