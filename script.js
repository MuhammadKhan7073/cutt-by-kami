/* Business details. Leave a field blank ('') until it is verified. */
const CONFIG = {
  mapsUrl: 'https://maps.app.goo.gl/kfeQXZGYbfpmzUhs7',
  whatsapp: '923452244121',   // international digits only, e.g. 923001234567
  instagram: ''   // full profile URL, e.g. https://instagram.com/cuttbykami
};

/* One price list feeds the menu, the totals and the WhatsApp message. */
const DATA = [
  { id: 'hair', name: 'Hair', items: [
    ['haircut', 'Haircut', 600],
    ['officer', 'Executive / officer cut', 800],
    ['wash', 'Hair wash + styling', 500],
    ['hairbeard', 'Hair + beard', 1200]
  ]},
  { id: 'beard', name: 'Beard & shave', items: [
    ['shave', 'Clean shave', 300],
    ['trim', 'Beard trim & shape', 400],
    ['fade', 'Beard fade', 500],
    ['italian', 'Italian beard', 500]
  ]},
  { id: 'care', name: 'Face & hair care', items: [
    ['blackhead', 'Blackhead cleansing', 1000],
    ['scrub', 'Face scrub + mask', 1000],
    ['bright', 'Brightening facial', 1500],
    ['deepfacial', 'Deep cleansing facial', 1500],
    ['spa', 'Hair spa', 1000],
    ['condition', 'Deep conditioning', 1200],
    ['smooth', 'Hair smoothening', 4000]
  ]},
  { id: 'packages', name: 'Packages', items: [
    ['executive', 'Executive grooming', 1500],
    ['gentleman', 'Gentleman package', 2500],
    ['wedding', 'Groom / wedding package', 5000]
  ]}
];

/* Picture for each service: assets/services/NAME.webp and NAME-thumb.webp */
const PICS = {
  haircut: 'haircut',
  officer: 'executive-officer-cut',
  wash: 'hair-wash-styling',
  hairbeard: 'hair-beard',
  shave: 'clean-shave',
  trim: 'beard-trim-shape',
  fade: 'beard-fade',
  italian: 'italian-beard',
  blackhead: 'blackhead-cleansing',
  scrub: 'face-scrub-mask',
  bright: 'brightening-facial',
  deepfacial: 'deep-cleansing-facial',
  spa: 'hair-spa',
  condition: 'deep-conditioning',
  smooth: 'hair-smoothening',
  executive: 'executive-grooming',
  gentleman: 'gentleman-package',
  wedding: 'groom-wedding-package'
};

const PHOTOS = [
  { src: 'assets/interior-stations.webp', cap: 'Salon floor', alt: 'Black barber chairs facing mirrors set into green turf walls' },
  { src: 'assets/interior-mural.webp', cap: 'The mural', alt: 'The bucket-hat mural at the back of the shop, under the dotted ceiling' },
  { src: 'assets/interior-front.webp', cap: 'Mirrors and shelves', alt: 'View along the mirrors toward the glass front door' }
];

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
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
const isDesktop = () => matchMedia('(min-width: 980px)').matches;
const save = () => { try { sessionStorage.setItem('cbk-selection', JSON.stringify([...selected])); } catch (e) {} };

/* ---------- Service menu (built once, updated in place) ---------- */
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function buildMenu() {
  const out = $('#serviceGroups');
  out.replaceChildren();   // the plain list in the HTML is only for when this script does not load
  DATA.forEach((g, i) => {
    const box = el('section', 'service-group');
    const h = el('h3');
    const toggle = el('button', 'group-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', String(i === 0));
    toggle.setAttribute('aria-controls', 'list-' + g.id);
    toggle.append(el('span', 'group-name', g.name), el('span', 'count', 'from ' + money(Math.min(...g.items.map(x => x[2])))), el('span', 'chev'));
    toggle.lastChild.setAttribute('aria-hidden', 'true');
    toggle.addEventListener('click', () => {
      if (isDesktop()) return;
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      if (open) showCut(g.items[0][0]);
    });
    h.append(toggle);
    const list = el('ul', 'service-list');
    list.id = 'list-' + g.id;
    g.items.forEach(([id, name, price]) => {
      const btn = el('button', 'service-row');
      btn.type = 'button';
      btn.dataset.id = id;
      const tick = el('span', 'tick');
      tick.setAttribute('aria-hidden', 'true');
      const thumb = el('img', 'thumb');
      thumb.src = `assets/services/${PICS[id]}-thumb.webp`;
      thumb.alt = '';
      thumb.width = thumb.height = 56;
      thumb.loading = 'lazy';
      btn.append(tick, thumb, el('span', 'service-name', name), el('span', 'price', money(price)));
      const li = el('li');
      li.append(btn);
      list.append(li);
    });
    box.append(h, list);
    out.append(box);
  });
  const peek = e => { const r = e.target.closest('.service-row'); if (r) { showService(r.dataset.id); showCut(r.dataset.id); } };
  out.addEventListener('pointerover', peek);
  out.addEventListener('pointerdown', peek);
  out.addEventListener('focusin', peek);
  out.addEventListener('click', e => {
    const row = e.target.closest('.service-row');
    if (!row) return;
    const id = row.dataset.id;
    if (selected.has(id)) selected.delete(id);
    else { selected.add(id); snip(); }
    save();
    refresh(true);
  });
}

/* Little Kami jumps up with his scissors when you pick something. */
const kami = el('div', 'snip');
kami.setAttribute('aria-hidden', 'true');
document.body.append(kami);
function snip() {
  kami.classList.remove('go');
  void kami.offsetWidth;
  kami.classList.add('go');
}

/* ---------- Service picture beside the menu (desktop) ---------- */
let shown = 'haircut';
let front = 0;
function showService(id) {
  if (id === shown || !isDesktop()) return;
  shown = id;
  const s = SERVICES.find(x => x.id === id);
  const layers = [$('#previewA'), $('#previewB')];
  const next = new Image();
  next.src = `assets/services/${PICS[id]}.webp`;
  const swap = () => {
    if (shown !== id) return;
    front = 1 - front;
    layers[front].src = next.src;
    layers[front].alt = `Illustration of ${s.name.toLowerCase()} at Cutt by Kami`;
    layers[front].classList.add('on');
    layers[1 - front].classList.remove('on');
    layers[1 - front].alt = '';
  };
  next.decode().then(swap, () => {});
  $('#previewName').textContent = s.name;
  $('#previewPrice').textContent = money(s.price);
}

/* ---------- The cut you touch fills the background ---------- */
let cutId = '', cutFront = 0;
const cutPics = new Map();
function cutPic(id) {
  if (!cutPics.has(id)) {
    const i = new Image();
    i.src = `assets/services/${PICS[id]}-${isDesktop() ? 'bg' : 'tall'}.webp`;   // tall pictures are shot for the phone
    const c = { src: i.src, img: i, ready: false };
    c.done = i.decode().then(() => { c.ready = true; }, () => {});
    cutPics.set(id, c);
  }
  return cutPics.get(id);
}
function showCut(id) {
  if (id === cutId) return;
  cutId = id;
  const layers = $$('#cutBg img'), c = cutPic(id);
  cutFront = 1 - cutFront;
  const top = layers[cutFront];
  top.src = c.ready ? c.src : `assets/services/${PICS[id]}-tiny.webp`;   // tiny one first, never a wait
  if (!c.ready) c.done.then(() => { if (cutId === id) top.src = c.src; });
  layers[1 - cutFront].classList.remove('on');
  requestAnimationFrame(() => { if (cutId === id) top.classList.add('on'); });
}
/* Once the page is open, fetch every cut quietly, one by one, so a touch is instant. */
addEventListener('load', () => setTimeout(async () => {
  if (navigator.connection && navigator.connection.saveData) return;
  for (const x of SERVICES) await cutPic(x.id).done;
}, 400));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); showCut(cutId || 'haircut'); } }, { rootMargin: '400px' }).observe($('#services'));

/* ---------- Bottom bar, selection sheet, counter view ---------- */
function listInto(ul, withRemove) {
  ul.replaceChildren();
  chosen().forEach(s => {
    const li = el('li');
    li.append(el('span', null, s.name), el('strong', null, money(s.price)));
    if (withRemove) {
      const rm = el('button', 'remove-btn', '−');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + s.name);
      rm.addEventListener('click', () => {
        selected.delete(s.id);
        save();
        refresh(true);
        if (!selected.size) $('#selectionDialog').close();
      });
      li.prepend(rm);
    }
    ul.append(li);
  });
}

function whatsappLink() {
  const lines = chosen().map((s, i) => `${i + 1}. ${s.name}: ${money(s.price)}`).join('\n');
  const msg = `Hello Cutt by Kami, I'd like to enquire about these services:\n\n${lines}\n\nTotal: ${money(sum())}\n\nName:\nPreferred day and time:`;
  return `https://wa.me/${waNumber()}?text=${encodeURIComponent(msg)}`;
}

let liveTimer;
function refresh(announce) {
  $$('.service-row').forEach(row => row.setAttribute('aria-pressed', String(selected.has(row.dataset.id))));
  const n = selected.size;
  const total = money(sum());
  document.body.classList.toggle('has-selection', n > 0);
  $('#barCount').textContent = plural(n);
  $('#barTotal').textContent = total;
  $('#sheetTotal').textContent = total;
  $('#counterTotal').textContent = total;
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

/* ---------- Mobile menu ---------- */
function setMenu(open) {
  $('#mobileNav').hidden = !open;
  $('#menuToggle').setAttribute('aria-expanded', String(open));
  $('#menuToggle').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

/* ---------- Photo lightbox ---------- */
let activePhoto = 0;
let photoOpener = null;
function showPhoto(i) {
  activePhoto = (i + PHOTOS.length) % PHOTOS.length;
  const p = PHOTOS[activePhoto];
  $('#expandedPhoto').src = p.src;
  $('#expandedPhoto').alt = p.alt;
  $('#photoCaption').textContent = p.cap;
  $('#photoIndex').textContent = `${activePhoto + 1} / ${PHOTOS.length}`;
}

/* ---------- Wire up ---------- */
buildMenu();
$$('[data-maps]').forEach(a => { a.href = CONFIG.mapsUrl; });
if (waNumber()) {
  ['#footerWhatsapp', '#visitWhatsapp'].forEach(s => { $(s).href = 'https://wa.me/' + waNumber(); $(s).hidden = false; });
}
if (/^https:\/\//.test(CONFIG.instagram)) { $('#visitInstagram').href = CONFIG.instagram; $('#visitInstagram').hidden = false; }
const openNow = () => {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Karachi' }).format(new Date()));
  const open = hour >= 12 || hour < 1;
  $$('[data-open]').forEach(n => { n.textContent = open ? 'Open now, till 1 AM' : 'Closed now, opens 12 noon'; n.classList.toggle('is-open', open); });
};
openNow();
setInterval(openNow, 30000);
$('#openNow').hidden = false;
$('#year').textContent = new Date().getFullYear();

$('#menuToggle').addEventListener('click', () => setMenu($('#mobileNav').hidden));
$$('#mobileNav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', e => {
  if (!$('#mobileNav').hidden && !e.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#mobileNav').hidden) { setMenu(false); $('#menuToggle').focus(); }
  if ($('#photoDialog').open && e.key === 'ArrowRight') showPhoto(activePhoto + 1);
  if ($('#photoDialog').open && e.key === 'ArrowLeft') showPhoto(activePhoto - 1);
});

const sheet = $('#selectionDialog');
const counter = $('#counterDialog');
const photo = $('#photoDialog');
$('#reviewBtn').addEventListener('click', () => sheet.showModal());
$('#closeSelection').addEventListener('click', () => sheet.close());
$('#counterBtn').addEventListener('click', () => { sheet.close(); counter.showModal(); });
$('#counterBack').addEventListener('click', () => { counter.close(); sheet.showModal(); });
$('#clearAll').addEventListener('click', () => { selected.clear(); save(); refresh(true); sheet.close(); });

$$('.gallery-image').forEach(b => b.addEventListener('click', () => {
  photoOpener = b;
  showPhoto(Number(b.dataset.photo));
  photo.showModal();
}));
$('#closePhoto').addEventListener('click', () => photo.close());
$('#nextPhoto').addEventListener('click', () => showPhoto(activePhoto + 1));
$('#prevPhoto').addEventListener('click', () => showPhoto(activePhoto - 1));
photo.addEventListener('close', () => { if (photoOpener) photoOpener.focus(); });
let touchX = 0;
photo.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
photo.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 45) showPhoto(activePhoto + (dx < 0 ? 1 : -1));
}, { passive: true });

/* The phone's Back button closes an open sheet instead of leaving the site. */
let backStep = false;
const syncScrollLock = () => {
  const open = !!document.querySelector('dialog[open]');
  document.body.classList.toggle('dialog-open', open);
  if (open && !backStep) { backStep = true; history.pushState({ sheet: 1 }, ''); }
  else if (!open && backStep) { backStep = false; history.back(); }
};
addEventListener('popstate', () => {
  if (!backStep) return;
  backStep = false;
  $$('dialog[open]').forEach(d => d.close());
});
[sheet, counter, photo].forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  new MutationObserver(syncScrollLock).observe(d, { attributes: true, attributeFilter: ['open'] });
});

refresh(false);
