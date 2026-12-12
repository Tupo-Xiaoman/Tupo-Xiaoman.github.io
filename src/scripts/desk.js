// 拼贴风「文具盒」：只在 html[data-skin="brutal"] 下出现。
// 左下角一只文具盒，拿出贴纸 / 胶带 / 马克笔 / 荧光笔 / 印章 / 橡皮，在页面上随便贴、随便画。
// 贴上去的东西按页面存在 localStorage（tupo.desk:<path>），下次来还在。
//
// 规矩（AGENTS.md 第 3 节）：
// - 不开新的 rAF、不加新的 pointermove：拖拽和画线都在 Base.astro 的 frame() 里读共享的 pointer
// - 只动 transform / opacity；入场 / 撕掉的动画在 prefers-reduced-motion 下关掉（CSS 里）
// - 坐标存成「相对页面中线的 x + 页面 y」，换窗口宽度大体还贴在原处
const KEY = 'tupo.desk:';
const MAX_ITEMS = 160;
const isBrutal = () => document.documentElement.dataset.skin === 'brutal';

const burst = (() => {
  const p = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 36 : 48;
    p.push(`${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${p.join(' L')}Z`;
})();
const ip = (n) => `<img src="/images/ip/${n}.webp" alt="" draggable="false">`;

const STICKERS = {
  'xm-point': { cls: 'die', html: ip('point') },
  'xm-talk': { cls: 'die', html: ip('talk') },
  'xm-think': { cls: 'die', html: ip('think') },
  star: { cls: 'svg star', html: '<svg viewBox="0 0 100 100"><path d="M50 4 61 37 96 38 68 59 78 94 50 74 22 94 32 59 4 38 39 37Z"/></svg>' },
  heart: { cls: 'svg heart', html: '<svg viewBox="0 0 100 92"><path d="M50 86C21 66 5 49 5 29 5 15 15 5 28 5c10 0 17 6 22 14 5-8 12-14 22-14 13 0 23 10 23 24 0 20-16 37-45 57Z"/></svg>' },
  burst: { cls: 'svg burst', html: `<svg viewBox="0 0 100 100"><path d="${burst}"/></svg><b>NEW!</b>` },
  wow: { cls: 'bubble', html: '<b>WOW!</b>' },
  haoye: { cls: 'badge', html: '<b>好耶</b>' },
  plus: { cls: 'badge badge--yolk', html: '<b>+1</b>' },
  look: { cls: 'tag', html: '<b>看这里 →</b>' },
  xm: { cls: 'label', html: '<i></i><b>小满</b><small>5.21</small>' },
  seal: { cls: 'seal', html: '<b>TUPO</b><small>✦ 小满 ✦</small>' },
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};
const STAMPS = {
  xm: { label: '小满', html: () => '<i>小</i><i>满</i>' },
  yy: { label: '已阅', html: () => '已阅' },
  hk: { label: '好看', html: () => '好看' },
  dk: { label: '打卡', html: (d) => `打卡<small>${d || today()}</small>` },
};
const TAPES = ['#f2c546', '#8fc7e8'];
const PENS = { ink: 'var(--sk-edge, #171310)', red: '#c7352b', blue: '#2a6fb0' };
const TOOLS = [
  ['hand', '✋', '手', 'Hand'],
  ['sticker', '✦', '贴纸', 'Sticker'],
  ['tape', '▭', '胶带', 'Tape'],
  ['pen', '✎', '马克笔', 'Marker'],
  ['hi', '▍', '荧光笔', 'Highlight'],
  ['stamp', '◉', '印章', 'Stamp'],
  ['eraser', '⌫', '橡皮', 'Eraser'],
];
const HINT = {
  hand: '拖动贴好的东西换位置；拖着时滚轮转它；双击撕掉',
  sticker: '挑一张，在页面上点哪儿贴哪儿',
  tape: '按住拖出一条胶带',
  pen: '按住画；画完会留在这页',
  hi: '按住涂一道荧光',
  stamp: '挑一枚章，点哪儿盖哪儿',
  eraser: '点一下贴纸 / 胶带 / 笔迹就撕掉',
};

let S = null; // 本页状态；切页时清空
let H = null; // 首页「桌面」借用的拖拽 / 按住：{ move(x, y, now), end(x, y) }
let P = null; // Base.astro 里共享的 pointer
const prefs = { tool: 'hand', sticker: 'xm-point', stamp: 'xm', pen: 'ink', open: false };
try {
  Object.assign(prefs, JSON.parse(sessionStorage.getItem('tupo.deskPrefs') || '{}'));
} catch {}
const savePrefs = () => sessionStorage.setItem('tupo.deskPrefs', JSON.stringify(prefs));

const cw2 = () => document.documentElement.clientWidth / 2;
const pageX = (cx) => Math.round(cx - cw2());
const pageY = (cy) => Math.round(cy + window.scrollY);
const rnd = (a) => +(Math.random() * a * 2 - a).toFixed(1);

function pathD(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]} l0.1 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) {
    d += ` Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  }
  return `${d} L${p[p.length - 2]} ${p[p.length - 1]}`;
}

function place(el, it) {
  if (it.t === 'tape') el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.a}deg) translateY(-50%)`;
  else el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.r}deg) translate(-50%, -50%)`;
}

function render(it, fresh) {
  if (it.t === 'ink') {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('class', `desk__path${it.k === 'hi' ? ' desk__path--hi' : ''}${fresh ? ' is-new' : ''}`);
    p.setAttribute('d', pathD(it.p));
    p.style.stroke = it.k === 'hi' ? '#f2c546' : PENS[it.c] || PENS.ink;
    S.ink.appendChild(p);
    it.el = p;
    return;
  }
  const el = document.createElement('div');
  const inner = document.createElement('span');
  inner.className = 'desk__in';
  if (it.t === 's') {
    const def = STICKERS[it.k] || STICKERS.star;
    el.className = 'desk__item desk__st ' + def.cls.split(' ').map((c) => 'desk__st--' + c).join(' ');
    inner.innerHTML = def.html;
  } else if (it.t === 'stamp') {
    el.className = `desk__item desk__stamp desk__stamp--${it.k}`;
    inner.innerHTML = (STAMPS[it.k] || STAMPS.xm).html(it.d);
  } else {
    el.className = 'desk__item desk__tape';
    el.style.width = it.len + 'px';
    inner.style.background = it.c;
  }
  if (fresh) el.classList.add('is-new');
  el.appendChild(inner);
  place(el, it);
  S.layer.appendChild(el);
  it.el = el;
}

function save() {
  if (!S) return;
  const out = S.items.map(({ el, ...rest }) => rest);
  try {
    if (out.length) localStorage.setItem(S.key, JSON.stringify(out));
    else localStorage.removeItem(S.key);
  } catch {}
  updateCount();
}

function add(it) {
  if (S.items.length >= MAX_ITEMS) remove(S.items[0], true);
  S.items.push(it);
  render(it, true);
}

function remove(it, quiet) {
  const i = S.items.indexOf(it);
  if (i < 0) return;
  S.items.splice(i, 1);
  const el = it.el;
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quiet || reduce) el.remove();
  else {
    el.classList.add('is-peel');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 900);
  }
}

function itemOf(target) {
  const el = target?.closest?.('.desk__item, .desk__path');
  return el ? S.items.find((it) => it.el === el) : null;
}

/* ---------------- 文具盒面板 ---------------- */
function buildKit() {
  const kit = document.createElement('div');
  kit.className = 'desk-kit';
  kit.innerHTML = `
    <button class="desk-kit__btn" type="button" aria-expanded="false" aria-controls="desk-tray">
      <span class="desk-kit__ico" aria-hidden="true">✂</span><span>文具盒</span><b class="desk-kit__n" data-desk-n>0</b>
    </button>
    <div class="desk-kit__tray" id="desk-tray" role="dialog" aria-label="文具盒：在这页上贴贴画画" hidden>
      <div class="desk-kit__tape" aria-hidden="true"></div>
      <p class="desk-kit__title"><b>DESK KIT</b><span>文具盒 · 只在拼贴风里</span></p>
      <div class="desk-kit__tools" role="toolbar" aria-label="工具">
        ${TOOLS.map(([id, ico, cn, en]) => `<button type="button" data-tool="${id}" aria-pressed="false" title="${en}"><i aria-hidden="true">${ico}</i><span>${cn}</span></button>`).join('')}
      </div>
      <div class="desk-kit__sheet" data-sheet="sticker" aria-label="贴纸">
        ${Object.keys(STICKERS).map((k) => `<button type="button" data-sticker="${k}" aria-pressed="false" aria-label="贴纸 ${k}"><span class="desk__st ${STICKERS[k].cls.split(' ').map((c) => 'desk__st--' + c).join(' ')}"><span class="desk__in">${STICKERS[k].html}</span></span></button>`).join('')}
      </div>
      <div class="desk-kit__sheet desk-kit__sheet--row" data-sheet="stamp" aria-label="印章">
        ${Object.entries(STAMPS).map(([k, s]) => `<button type="button" data-stamp="${k}" aria-pressed="false">${s.label}</button>`).join('')}
      </div>
      <div class="desk-kit__sheet desk-kit__sheet--row" data-sheet="pen" aria-label="笔色">
        ${Object.entries({ ink: '墨', red: '砖红', blue: '钢笔蓝' }).map(([k, n]) => `<button type="button" data-pen="${k}" aria-pressed="false"><i style="background:${PENS[k]}"></i>${n}</button>`).join('')}
      </div>
      <p class="desk-kit__hint" data-desk-hint></p>
      <div class="desk-kit__foot">
        <button type="button" data-desk-clear>全撕掉 · Clear</button>
        <span>Esc 收起</span>
      </div>
    </div>
    <div class="desk__ghost" aria-hidden="true"></div>`;
  document.body.appendChild(kit);
  return kit;
}

function updateCount() {
  const n = S?.kit.querySelector('[data-desk-n]');
  if (n) n.textContent = String(S.items.length);
}

function setTool(tool) {
  prefs.tool = tool;
  savePrefs();
  if (!S) return;
  const root = document.documentElement;
  root.dataset.deskTool = tool;
  root.classList.toggle('desk-drawing', tool !== 'hand');
  S.kit.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
  S.kit.querySelectorAll('[data-sheet]').forEach((s) => {
    const want = s.dataset.sheet;
    s.hidden = want !== tool;
  });
  S.kit.querySelectorAll('[data-sticker]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sticker === prefs.sticker)));
  S.kit.querySelectorAll('[data-stamp]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stamp === prefs.stamp)));
  S.kit.querySelectorAll('[data-pen]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pen === prefs.pen)));
  const hint = S.kit.querySelector('[data-desk-hint]');
  if (hint) hint.textContent = HINT[tool];
  // 跟着光标走的预览：贴纸 / 印章
  const g = S.ghost;
  g.className = 'desk__ghost';
  g.innerHTML = '';
  if (tool === 'sticker') {
    const def = STICKERS[prefs.sticker];
    g.innerHTML = `<span class="desk__st ${def.cls.split(' ').map((c) => 'desk__st--' + c).join(' ')}"><span class="desk__in">${def.html}</span></span>`;
    g.classList.add('is-on');
  } else if (tool === 'stamp') {
    g.innerHTML = `<span class="desk__stamp desk__stamp--${prefs.stamp}"><span class="desk__in">${STAMPS[prefs.stamp].html()}</span></span>`;
    g.classList.add('is-on');
  }
}

function setOpen(open) {
  prefs.open = open;
  savePrefs();
  if (!S) return;
  const tray = S.kit.querySelector('.desk-kit__tray');
  tray.hidden = !open;
  S.kit.querySelector('.desk-kit__btn').setAttribute('aria-expanded', String(open));
  S.kit.classList.toggle('is-open', open);
  if (!open) setTool('hand');
}

/* ---------------- 全局事件：只绑一次 ---------------- */
function bindOnce() {
  const w = window;
  if (w.__deskBound) return;
  w.__deskBound = true;

  const onWheel = (e) => {
    if (!S?.drag) return;
    e.preventDefault();
    const it = S.drag.it;
    const s = e.deltaY > 0 ? 1 : -1;
    if (it.t === 'tape') it.a = Math.round((it.a + s * 6) * 10) / 10;
    else it.r = Math.round((it.r + s * 8) * 10) / 10;
    place(it.el, it);
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!S || !isBrutal() || e.button > 0) return;
      const t = e.target;
      if (t.closest('.desk-kit')) return;
      P.x = e.clientX;
      P.y = e.clientY;
      const x = pageX(e.clientX);
      const y = pageY(e.clientY);
      const tool = prefs.tool;
      const hit = itemOf(t);

      if (tool === 'hand') {
        if (!hit || hit.t === 'ink') return;
        e.preventDefault();
        S.suppress = true;
        hit.el.classList.add('is-lift');
        S.layer.appendChild(hit.el); // 拿起来的放到最上面
        S.items.push(S.items.splice(S.items.indexOf(hit), 1)[0]);
        S.drag = { it: hit, ox: hit.x - x, oy: hit.y - y };
        window.addEventListener('wheel', onWheel, { passive: false });
        return;
      }
      e.preventDefault();
      S.suppress = true;
      if (tool === 'eraser') {
        if (hit) {
          remove(hit);
          save();
        }
        return;
      }
      if (tool === 'sticker') {
        add({ t: 's', k: prefs.sticker, x, y, r: rnd(14) });
        save();
      } else if (tool === 'stamp') {
        add({ t: 'stamp', k: prefs.stamp, x, y, r: rnd(12), ...(prefs.stamp === 'dk' ? { d: today() } : {}) });
        save();
      } else if (tool === 'tape') {
        const it = { t: 'tape', x, y, a: 0, len: 1, c: TAPES[S.items.filter((i) => i.t === 'tape').length % TAPES.length] };
        add(it);
        S.stroke = it;
      } else if (tool === 'pen' || tool === 'hi') {
        const it = { t: 'ink', k: tool, c: prefs.pen, p: [x, y] };
        add(it);
        S.stroke = it;
      }
    },
    true
  );

  const end = () => {
    if (H) {
      const h = H;
      H = null;
      h.end?.(P.x, P.y);
    }
    if (!S) return;
    if (S.drag) {
      S.drag.it.el.classList.remove('is-lift');
      S.drag = null;
      window.removeEventListener('wheel', onWheel);
      save();
    }
    if (S.stroke) {
      const it = S.stroke;
      S.stroke = null;
      if (it.t === 'tape' && it.len < 24) remove(it, true);
      if (it.t === 'ink' && it.p.length < 4) it.p.push(it.p[0] + 1, it.p[1]);
      if (it.t === 'ink') it.el.setAttribute('d', pathD(it.p));
      save();
    }
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // 拖拽 / 贴纸 / 画线时吞掉这一下 click：不跳链接、不盖原来那枚会褪掉的小章
  document.addEventListener(
    'click',
    (e) => {
      if (!S?.suppress) return;
      S.suppress = false;
      if (e.target.closest?.('.desk-kit')) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );

  document.addEventListener('dblclick', (e) => {
    if (!S || !isBrutal() || prefs.tool !== 'hand') return;
    const hit = itemOf(e.target);
    if (!hit) return;
    remove(hit);
    save();
  });

  document.addEventListener('keydown', (e) => {
    if (!S || e.key !== 'Escape') return;
    if (prefs.tool !== 'hand') setTool('hand');
    else if (prefs.open) setOpen(false);
  });

  // 面板里的按钮
  document.addEventListener('click', (e) => {
    if (!S) return;
    const b = e.target.closest?.('.desk-kit button');
    if (!b) return;
    if (b.classList.contains('desk-kit__btn')) setOpen(!prefs.open);
    else if (b.dataset.tool) setTool(b.dataset.tool);
    else if (b.dataset.sticker) {
      prefs.sticker = b.dataset.sticker;
      setTool('sticker');
    } else if (b.dataset.stamp) {
      prefs.stamp = b.dataset.stamp;
      setTool('stamp');
    } else if (b.dataset.pen) {
      prefs.pen = b.dataset.pen;
      setTool('pen');
    } else if ('deskClear' in b.dataset) {
      [...S.items].forEach((it, i) => setTimeout(() => remove(it), Math.min(i * 25, 600)));
      S.items = [];
      save();
    }
  });
}

/* ---------------- 对外：每页 init、每帧 update、切页 reset ---------------- */
export function initDesk(pointer) {
  P = pointer;
  if (!document.body || document.querySelector('.desk-kit')) return;
  bindOnce();
  const layer = document.createElement('div');
  layer.className = 'desk';
  layer.setAttribute('aria-hidden', 'true');
  const ink = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ink.setAttribute('class', 'desk__ink');
  layer.appendChild(ink);
  document.body.appendChild(layer);
  const kit = buildKit();
  S = { key: KEY + location.pathname, layer, ink, kit, ghost: kit.querySelector('.desk__ghost'), items: [], drag: null, stroke: null, suppress: false };
  try {
    const saved = JSON.parse(localStorage.getItem(S.key) || '[]');
    if (Array.isArray(saved)) saved.slice(-MAX_ITEMS).forEach((it) => { S.items.push(it); render(it, false); });
  } catch {}
  updateCount();
  setOpen(prefs.open);
  setTool(prefs.open ? prefs.tool : 'hand');
}

/** 首页桌面上的东西（胶卷、底片、印章）按下时调用：之后每帧 move，松手 end。 */
export function holdPointer(h, e) {
  if (!P) return;
  if (e) {
    P.x = e.clientX;
    P.y = e.clientY;
  }
  H = h;
}

export function updateDesk() {
  if (H && P) H.move?.(P.x, P.y, performance.now());
  if (!S || !P) return;
  if (S.ghost.classList.contains('is-on')) S.ghost.style.transform = `translate(${P.x}px, ${P.y}px)`;
  if (!S.drag && !S.stroke) return;
  const x = pageX(P.x);
  const y = pageY(P.y);
  if (S.drag) {
    const it = S.drag.it;
    it.x = x + S.drag.ox;
    it.y = y + S.drag.oy;
    place(it.el, it);
    return;
  }
  const it = S.stroke;
  if (it.t === 'tape') {
    const dx = x - it.x;
    const dy = y - it.y;
    it.len = Math.max(1, Math.round(Math.hypot(dx, dy)));
    it.a = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 10) / 10;
    it.el.style.width = it.len + 'px';
    place(it.el, it);
  } else {
    const p = it.p;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3 || p.length > 1600) return;
    p.push(x, y);
    it.el.setAttribute('d', pathD(p));
  }
}

export function resetDesk() {
  H = null;
  if (S?.drag || S?.stroke) save();
  S = null;
  delete document.documentElement.dataset.deskTool;
  document.documentElement.classList.remove('desk-drawing');
}
