// 诊断开关：只在 URL 带参数时生效，不带参数时所有开关都是默认值、读数面板不出现。
// 统计挂在 Base.astro 已有的 frame() 里，这里不开 rAF、不加 pointermove。
const KEYS = ['probe', 'touch', 'sp', 'blend', 'grain', 'spin', 'cdpr', 'nodes', 'entr'];
const q = new URLSearchParams(location.search);

export const flags = {
  probe: q.has('probe'),
  touch: q.get('touch') === '1',      // 强制走触屏分支（绕过 hover:none 判断）
  freeze: q.get('sp') === 'freeze',   // 星图只画一帧终态，之后不再重画
  blend: q.get('blend') !== '0',      // 0 = 去掉页头 mix-blend-mode
  grain: q.get('grain') !== '0',      // 0 = 隐藏颗粒层
  spin: q.get('spin') !== '0',        // 0 = 不自转，只在入场/拖动时重画
  cdpr1: q.get('cdpr') === '1',       // 星图画布按 DPR 1 光栅
  nodes: q.get('nodes') !== '0',      // 0 = 隐藏并停止更新星宿节点
  entrDt: q.get('entr') === 'dt',     // 入场按限幅帧增量推进，而不是墙钟
};
const activeFlags = KEYS.filter((k) => q.has(k)).map((k) => `${k}=${q.get(k) || '1'}`).join(' ');

export const stats = {
  isTouch: false,
  lenis: false,
  canvas: '-',
  entrance: { frames: 0, start: 0, ms: 0, maxGap: 0, last: 0, done: false },
  drag: { started: 0, cancelled: 0, moves: 0, moveMs: 0, maxGap: 0, last: 0 },
};

export function entranceTick(now, finished) {
  const e = stats.entrance;
  if (!flags.probe || e.done) return;
  if (!e.start) e.start = now;
  if (e.last) e.maxGap = Math.max(e.maxGap, now - e.last);
  e.last = now; e.frames += 1;
  if (finished) { e.done = true; e.ms = now - e.start; }
}
export function dragTick(type, now) {
  const d = stats.drag;
  if (!flags.probe) return;
  // 只统计相邻两次 move 之间的间隔，不把按下→起拖的停顿算进去。
  if (type === 'start') { d.started += 1; d.last = 0; }
  else if (type === 'cancel') d.cancelled += 1;
  else if (type === 'move') {
    if (d.last) { const gap = now - d.last; d.maxGap = Math.max(d.maxGap, gap); d.moveMs += gap; }
    d.moves += 1; d.last = now;
  }
}

// 页面级 CSS 开关：只有带了对应参数才注入。
const css = [];
if (!flags.blend) css.push('.site-header{mix-blend-mode:normal!important}');
if (!flags.grain) css.push('.grain{display:none!important}');
if (!flags.nodes) css.push('.sp-nodes{display:none!important}');
if (flags.touch) css.push(
  '.grain{animation:none!important;transform:none!important;will-change:auto!important}',
  '.cursor,.prac-peek{display:none!important}',
  '.hero__glyph{transform:none!important;transition:none!important}'
);
if (flags.probe) css.push(
  '#ds-probe{position:fixed;left:6px;right:6px;bottom:6px;z-index:300;pointer-events:none;' +
  'font:10px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#9fe89f;background:rgba(0,0,0,.84);' +
  'padding:6px 8px;white-space:pre-wrap;word-break:break-all;max-height:46vh;overflow:hidden}'
);
if (css.length) {
  const style = document.createElement('style');
  style.dataset.probe = '';
  style.textContent = css.join('\n');
  document.head.append(style);
}

// ---- 读数面板 ----
const idle = [], scrolling = [];
let lastFrame = 0, lastY = 0, over50 = 0, over100 = 0, nextPaint = 0;
let longTasks = 0, longMax = 0, gpu = '', panel = null;

function pct(arr, p) {
  if (!arr.length) return '-';
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1);
}
function push(arr, v) { arr.push(v); if (arr.length > 240) arr.shift(); }
const yn = (b) => (b ? 'Y' : 'N');
const mq = (s) => yn(matchMedia(s).matches);

export function initProbe() {
  if (!flags.probe) return;
  if (!gpu) {
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : 'no-webgl';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { gpu = 'err'; }
    try {
      new PerformanceObserver((list) => {
        for (const t of list.getEntries()) { longTasks += 1; longMax = Math.max(longMax, t.duration); }
      }).observe({ type: 'longtask', buffered: true });
    } catch { longTasks = -1; }
  }
  if (!document.getElementById('ds-probe')) {
    panel = document.createElement('div');
    panel.id = 'ds-probe';
    panel.setAttribute('aria-hidden', 'true');
    document.body.append(panel);
  } else panel = document.getElementById('ds-probe');
}

export function probeFrame(now) {
  if (!flags.probe) return;
  const y = window.scrollY;
  if (lastFrame) {
    const dt = now - lastFrame;
    push(y !== lastY ? scrolling : idle, dt);
    if (dt > 50) over50 += 1;
    if (dt > 100) over100 += 1;
  }
  lastFrame = now; lastY = y;
  if (!panel || now < nextPaint) return;
  nextPaint = now + 500;
  const ua = navigator.userAgent;
  const pick = (re) => (ua.match(re) || [])[0] || '-';
  const e = stats.entrance, d = stats.drag;
  const rate = d.moveMs ? (d.moves / (d.moveMs / 1000)).toFixed(0) : '-';
  panel.textContent = [
    `PROBE ${activeFlags}`,
    `kernel ${pick(/XWEB\/\d+/)} ${pick(/TBS\/\d+/)} ${pick(/Chrome\/[\d.]+/)} ${pick(/MicroMessenger\/[\d.]+/)}`,
    `UA ${ua}`,
    `hover:none ${mq('(hover: none)')} any-hover:none ${mq('(any-hover: none)')} pointer:coarse ${mq('(pointer: coarse)')} any-pointer:coarse ${mq('(any-pointer: coarse)')} touchPts ${navigator.maxTouchPoints}`,
    `isTouch ${yn(stats.isTouch)} lenis ${yn(stats.lenis)} dpr ${devicePixelRatio} vp ${innerWidth}x${innerHeight} canvas ${stats.canvas}`,
    `gpu ${gpu}`,
    `frame idle p50/p95 ${pct(idle, .5)}/${pct(idle, .95)}  scroll p50/p95 ${pct(scrolling, .5)}/${pct(scrolling, .95)} (n=${scrolling.length})`,
    `>50ms ${over50}  >100ms ${over100}  longtask ${longTasks} max ${longMax.toFixed(0)}ms`,
    `entrance frames ${e.frames} ${e.done ? `in ${e.ms.toFixed(0)}ms` : '(running/not started)'} maxGap ${e.maxGap.toFixed(0)}ms`,
    `drag start ${d.started} cancel ${d.cancelled} moves/s ${rate} maxGap ${d.maxGap.toFixed(0)}ms`,
  ].join('\n');
}
