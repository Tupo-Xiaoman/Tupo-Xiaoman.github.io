// 切页过场 —— 挂在常驻的 veil 层上。每个去处一套动作，共用中间的场记板：
//
//   作品目录 / 详情等   片门    竖片从点击处落下，再继续往下走
//   首页               倒带    竖片从下往上升，再往上走
//   关于               百叶    横条从左拉上，再往右抽走
//   联系               信笺    一张纸从下推上来，再往上抽走
//   AI 影像            宽银幕  上下黑边合拢，蓝线横穿，再分开
//   游戏开发           像素    方格从点击处一格格蹦满，再一格格消失
//   交互设计           推屏    整屏从右推入，再往左推走
//   平面设计           构造线  十字线 + 圆规圈，圆从点击处张开，再收回
//   自媒体             刷信息流 四条帖子一条条往上刷，带播放进度，再整摞刷走
//   工具与插件         命令面板 ⌘K 落下、敲出命令、命中那一行铺满整屏，再像面板一样收回去
//
// 拼贴风（html[data-skin="brutal"]，现在是默认）下，所有去处统一换成「拍纸」：
//   一张彩纸垫底、一张贴着胶带的纸从下面拍上来，换完页再从右上角揭走；
//   彩纸颜色跟作品目录那张卡底下垫的颜色一致（PAPER_OF）。
//
// 只用 Web Animations 做有限时长的 transform / opacity，不开循环、不加 pointermove。
// 后退/前进与减弱动态不演；连续点击会打断上一段并清场。
import { categories } from '../data/categories';

const LABELS = {
  '/': ['Home', '首页'],
  '/work/': ['Work', '作品'],
  '/about/': ['About', '关于'],
  '/contact/': ['Contact', '联系'],
  '/secrets/': ['Secrets', '彩蛋'],
  '/atlas/': ['Atlas', '创作星图'],
};
const CAT = {};
for (const c of categories) {
  LABELS[`/work/${c.slug}/`] = [c.en, c.cn];
  CAT[c.slug] = c;
}
// 和 skin-brutal.css 里目录卡垫纸的顺序一致：天蓝 / 粉 / 薄荷 / 黄
const PAPERS = ['var(--sk-sky)', 'var(--sk-blush)', 'var(--sk-mint)', 'var(--sk-yolk)'];
const PAPER_OF = { '/': 'var(--sk-yolk)', '/about/': 'var(--sk-mint)', '/contact/': 'var(--sk-blush)', '/work/': 'var(--sk-yolk)' };
categories
  .filter((c) => !c.hidden)
  .forEach((c, i) => (PAPER_OF[`/work/${c.slug}/`] = PAPERS[i % PAPERS.length]));
const KIT_OF = { film: 'letterbox', game: 'pixels', ui: 'push', graphic: 'iris', social: 'feed', tools: 'cmd' };

const pad = (n, l = 2) => String(n).padStart(l, '0');
const slash = (p) => (p.endsWith('/') ? p : `${p}/`);

function routeFor(url) {
  const path = slash(url.pathname);
  if (document.documentElement.dataset.skin === 'brutal') {
    const m = path.match(/^\/work\/([^/]+)\/$/);
    return { kit: 'slap', dir: 'y', slug: m && CAT[m[1]] ? m[1] : undefined, paper: PAPER_OF[path] || 'var(--sk-yolk)' };
  }
  if (path === '/') return { kit: 'gate', dir: 'up' };
  if (path === '/about/') return { kit: 'gate', dir: 'x' };
  if (path === '/contact/') return { kit: 'push', dir: 'y' };
  const m = path.match(/^\/work\/([^/]+)\/$/);
  if (m && KIT_OF[m[1]]) return { kit: KIT_OF[m[1]], dir: 'x', slug: m[1] };
  return { kit: 'gate', dir: 'down' };
}

function labelFor(url, source) {
  const path = slash(url.pathname);
  if (LABELS[path]) return [...LABELS[path], path];
  const named =
    source?.querySelector?.('.next-work__t')?.textContent ||
    source?.getAttribute?.('aria-label') ||
    source?.textContent ||
    '';
  const text = named.replace(/\s+/g, ' ').replace(/[↗→]/g, '').trim();
  if (text && text.length <= 22) return [text, '', path];
  const seg = path.split('/').filter(Boolean).pop() || 'Home';
  return [seg.replace(/-/g, ' '), '', path];
}

// 场记板左上角那行：跟着过场换说法
function tagFor(route, cut) {
  const no = route.slug ? CAT[route.slug]?.no || '00' : '';
  switch (route.kit) {
    case 'letterbox':
      return `SCENE ${no} · TAKE ${cut}`;
    case 'pixels':
      return `LEVEL ${no} · LOADING`;
    case 'push':
      return route.dir === 'y' ? `LETTER · ${pad(cut, 3)}` : `SCREEN ${no} · PUSH →`;
    case 'iris':
      return `CONSTRUCT ${no} · ⌀ / +`;
    case 'feed':
      return `FEED ${no} · LIVE`;
    case 'cmd':
      return `CMD ${no} · RUN`;
    case 'slap':
      return no ? `SHEET ${no} · ${pad(cut, 3)}` : `SHEET ${pad(cut, 3)}`;
    default:
      return route.dir === 'up' ? `REWIND · CUT ${pad(cut, 3)}` : `CUT ${pad(cut, 3)}`;
  }
}

// 25 帧时间码：从这次打开页面算起
function timecode() {
  const f = Math.floor(performance.now() / 40);
  const s = Math.floor(f / 25);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f % 25].map((n) => pad(n)).join(':');
}

let bound = false;

export function initRouteTransition() {
  if (bound) return;
  bound = true;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'cubic-bezier(.16,1,.3,1)';
  let ease = 'cubic-bezier(.16,1,.3,1)';
  let anims = [];
  let nav = null;
  let serial = 0;
  let timer = 0;
  let ticks = []; // 打字机用的定时器
  let cut = 0;
  try {
    cut = Number(sessionStorage.getItem('tupo.cut')) || 0;
  } catch {
    /* ignore */
  }

  const veil = () => document.querySelector('[data-veil]');
  const shown = (els) => els.filter((s) => getComputedStyle(s).display !== 'none');

  function play(el, frames, opts) {
    if (!el) return null;
    const a = el.animate(frames, { fill: 'both', easing: ease, ...opts });
    a.finished.catch(() => {}); // 打断是预期内的
    anims.push(a);
    return a;
  }

  function stop() {
    clearTimeout(timer);
    ticks.forEach(clearTimeout);
    ticks = [];
    for (const a of anims) a.cancel();
    anims = [];
    const v = veil();
    if (v) {
      v.classList.remove('is-active');
      delete v.dataset.phase;
      delete v.dataset.kit;
      v.querySelector('.veil__cmd-hit')?.classList.remove('is-lit');
    }
  }

  // 离 pos（0–1）越远的条越晚动
  function ranks(n, pos) {
    const origin = Math.max(0, Math.min(n - 1, Math.floor(pos * n)));
    return Array.from({ length: n }, (_, i) => Math.abs(i - origin));
  }

  /* ---------------- 各套过场：cover 返回要等的动画，reveal 负责走掉 ---------------- */
  const KITS = {
    // 拍纸：垫纸先弹上来，纸面带着两截胶带跟着拍下；走的时候纸从右上角被揭走
    slap: {
      slate: 260,
      cover(v, c) {
        v.style.setProperty('--slap', c.paper);
        const back = v.querySelector('.veil__paper--back');
        const front = v.querySelector('.veil__paper--front');
        const pop = 'cubic-bezier(.3,1.35,.55,1)';
        const tl = v.querySelector('.veil__tape--l');
        const tr = v.querySelector('.veil__tape--r');
        play(tl, [{ opacity: 0, transform: 'translateY(-40px) rotate(-14deg) scale(1.4)' }, { opacity: 1, transform: 'rotate(-7deg)' }], {
          duration: 220,
          delay: 400,
          easing: pop,
        });
        play(tr, [{ opacity: 0, transform: 'translateY(-40px) rotate(12deg) scale(1.4)' }, { opacity: 1, transform: 'rotate(5deg)' }], {
          duration: 220,
          delay: 460,
          easing: pop,
        });
        return [
          play(back, [{ transform: 'translateY(118%) rotate(8deg)' }, { transform: 'rotate(-2.4deg)' }], { duration: 380, easing: pop }),
          play(front, [{ transform: 'translateY(120%) rotate(-7deg) scale(1.03)' }, { transform: 'none' }], {
            duration: 420,
            delay: 80,
            easing: pop,
          }),
        ];
      },
      reveal(v) {
        const peel = 'cubic-bezier(.6,0,.3,1)';
        play(v.querySelector('.veil__tape--l'), [{ opacity: 1, transform: 'rotate(-7deg)' }, { opacity: 1, transform: 'rotate(-7deg)' }], { duration: 10 });
        play(v.querySelector('.veil__tape--r'), [{ opacity: 1, transform: 'rotate(5deg)' }, { opacity: 1, transform: 'rotate(5deg)' }], { duration: 10 });
        play(v.querySelector('.veil__paper--front'), [{ transform: 'none' }, { transform: 'translate(22%, -125%) rotate(14deg)' }], {
          duration: 560,
          easing: peel,
        });
        play(v.querySelector('.veil__paper--back'), [{ transform: 'rotate(-2.4deg)' }, { transform: 'translate(-12%, -130%) rotate(-12deg)' }], {
          duration: 560,
          delay: 90,
          easing: peel,
        });
        return 90 + 560;
      },
    },

    gate: {
      slate: 90,
      cover(v, c) {
        const box = v.querySelector('.veil__strips');
        box.dataset.axis = c.dir === 'x' ? 'x' : 'y';
        const list = shown([...box.children]);
        const pos = c.dir === 'x' ? c.y / innerHeight : c.x / innerWidth;
        c.order = ranks(list.length, pos);
        c.far = Math.max(1, ...c.order);
        c.list = list;
        const from = c.dir === 'up' ? 'translateY(101%)' : c.dir === 'x' ? 'translateX(-101%)' : 'translateY(-101%)';
        return list.map((s, i) =>
          play(s, [{ transform: from }, { transform: 'none' }], { duration: 270, delay: (c.order[i] / c.far) * 110 })
        );
      },
      reveal(v, c) {
        const to = c.dir === 'up' ? 'translateY(-101%)' : c.dir === 'x' ? 'translateX(101%)' : 'translateY(101%)';
        c.list.forEach((s, i) =>
          play(s, [{ transform: 'none' }, { transform: to }], { duration: 430, delay: 40 + (c.order[i] / c.far) * 120 })
        );
        return 40 + 430 + 120;
      },
    },

    letterbox: {
      slate: 170,
      cover(v) {
        const line = v.querySelector('.veil__lb-line');
        play(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 360, delay: 140 });
        return [
          play(v.querySelector('.veil__lb--t'), [{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 330 }),
          play(v.querySelector('.veil__lb--b'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 330 }),
        ];
      },
      reveal(v) {
        play(v.querySelector('.veil__lb-line'), [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
        play(v.querySelector('.veil__lb--t'), [{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 520, delay: 60 });
        play(v.querySelector('.veil__lb--b'), [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 520, delay: 60 });
        return 580;
      },
    },

    pixels: {
      slate: 170,
      cover(v, c) {
        const g = v.querySelector('.veil__px');
        const cols = innerWidth < 700 ? 6 : 12;
        const size = Math.ceil(innerWidth / cols);
        const rows = Math.ceil(innerHeight / size);
        const need = Math.min(160, cols * rows);
        while (g.children.length < need) g.appendChild(document.createElement('i'));
        const cells = [...g.children];
        cells.forEach((el, i) => (el.style.display = i < need ? '' : 'none'));
        g.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
        g.style.gridAutoRows = `${size}px`;
        const cx = c.x / size;
        const cy = c.y / size;
        const dist = cells.slice(0, need).map((_, i) => Math.hypot((i % cols) + 0.5 - cx, Math.floor(i / cols) + 0.5 - cy) + Math.random() * 1.2);
        const far = Math.max(1, ...dist);
        c.cells = cells.slice(0, need);
        c.dist = dist.map((d) => d / far);
        return c.cells.map((el, i) =>
          play(el, [{ transform: 'scale(0)' }, { transform: 'scale(1.02)' }], {
            duration: 150,
            delay: c.dist[i] * 230,
            easing: 'steps(3, end)',
          })
        );
      },
      reveal(v, c) {
        c.cells.forEach((el, i) =>
          play(el, [{ transform: 'scale(1.02)' }, { transform: 'scale(0)' }], {
            duration: 150,
            delay: 40 + c.dist[i] * 300,
            easing: 'steps(3, end)',
          })
        );
        return 40 + 300 + 150;
      },
    },

    push: {
      slate: 150,
      cover(v, c) {
        const p = v.querySelector('.veil__push');
        p.dataset.axis = c.dir;
        const from = c.dir === 'y' ? 'translateY(100%)' : 'translateX(100%)';
        return [play(p, [{ transform: from }, { transform: 'none' }], { duration: 340 })];
      },
      reveal(v, c) {
        const to = c.dir === 'y' ? 'translateY(-100%)' : 'translateX(-100%)';
        play(v.querySelector('.veil__push'), [{ transform: 'none' }, { transform: to }], { duration: 500, delay: 40 });
        return 540;
      },
    },

    iris: {
      slate: 230,
      cover(v, c) {
        const R = Math.max(
          Math.hypot(c.x, c.y),
          Math.hypot(innerWidth - c.x, c.y),
          Math.hypot(c.x, innerHeight - c.y),
          Math.hypot(innerWidth - c.x, innerHeight - c.y)
        );
        const iris = v.querySelector('.veil__iris');
        Object.assign(iris.style, { left: `${c.x - R}px`, top: `${c.y - R}px`, width: `${2 * R}px`, height: `${2 * R}px` });
        const ring = v.querySelector('.veil__ring');
        Object.assign(ring.style, { left: `${c.x - 90}px`, top: `${c.y - 90}px` });
        const cx = v.querySelector('.veil__cross--x');
        const cy = v.querySelector('.veil__cross--y');
        cx.style.top = `${c.y}px`;
        cy.style.left = `${c.x}px`;
        cx.style.transformOrigin = `${c.x}px 50%`;
        cy.style.transformOrigin = `50% ${c.y}px`;
        play(cx, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 260 });
        play(cy, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 260, delay: 40 });
        play(ring, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, delay: 60 });
        return [play(iris, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, delay: 120 })];
      },
      reveal(v) {
        for (const sel of ['.veil__cross--x', '.veil__cross--y', '.veil__ring'])
          play(v.querySelector(sel), [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
        // 收回去要越收越快，别在新页面上留一个慢慢变小的黑点
        play(v.querySelector('.veil__iris'), [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], {
          duration: 440,
          delay: 40,
          easing: 'cubic-bezier(.55,0,.9,.4)',
        });
        return 480;
      },
    },

    feed: {
      slate: 260,
      cover(v, c) {
        c.posts = [...v.querySelectorAll('.veil__post')];
        return c.posts.map((p, i) => {
          p.dataset.label = `@TUPO_小满 · POST ${pad(i + 1)}`;
          p.dataset.meta = `▶ 00:${['15', '30', '12', '45'][i % 4]}   SWIPE ↑`;
          // 每条刷上来时顶上的进度条走一截，像正在播
          play(p.firstElementChild, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${0.25 + i * 0.22})` }], {
            duration: 260,
            delay: 80 + i * 75,
            easing: 'linear',
          });
          return play(p, [{ transform: 'translateY(102%)' }, { transform: 'none' }], {
            duration: 300,
            delay: i * 75,
            easing: 'cubic-bezier(.2,.9,.25,1)',
          });
        });
      },
      reveal(v, c) {
        // 最后一下：整摞往上刷走，上面的先走
        const n = c.posts.length;
        c.posts.forEach((p, i) =>
          play(p, [{ transform: 'none' }, { transform: 'translateY(-104%)' }], {
            duration: 460,
            delay: 40 + (n - 1 - i) * 45,
            easing: 'cubic-bezier(.6,0,.2,1)',
          })
        );
        return 40 + (n - 1) * 45 + 460;
      },
    },

    cmd: {
      slate: 700,
      cover(v, c) {
        const dim = v.querySelector('.veil__cmd-dim');
        const box = v.querySelector('.veil__cmd');
        const out = v.querySelector('[data-veil-cmd]');
        const hit = v.querySelector('.veil__cmd-hit');
        const hl = v.querySelector('.veil__cmd-hl');
        const fill = v.querySelector('.veil__cmd-fill');
        const rows = [...v.querySelectorAll('.veil__cmd-list li')];
        const name = v.querySelector('[data-veil-cmdhit]');
        if (name) name.textContent = c.label;
        hit.classList.remove('is-lit');

        // 面板落下
        play(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        play(box, [{ opacity: 0, transform: 'translateY(-10px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
        rows.forEach((r, i) => play(r, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: 160 + i * 40 }));

        // 敲命令：一个字一个字
        const cmd = `open ${c.slug}`;
        out.textContent = '';
        for (let i = 1; i <= cmd.length; i++) ticks.push(setTimeout(() => (out.textContent = cmd.slice(0, i)), 130 + i * 18));

        // 命中：高亮从左扫过去
        const tHit = 150 + cmd.length * 18;
        play(hl, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 120, delay: tHit });
        ticks.push(setTimeout(() => hit.classList.add('is-lit'), tHit + 60));

        // 回车：那一行长成整屏
        const r = hit.getBoundingClientRect();
        const from = `translate(${r.left}px, ${r.top + 10}px) scale(${r.width / innerWidth}, ${r.height / innerHeight})`;
        return [
          play(fill, [{ transform: from, opacity: 1 }, { transform: 'none', opacity: 1 }], {
            duration: 280,
            delay: tHit + 150,
            easing: 'cubic-bezier(.7,0,.2,1)',
            fill: 'forwards', // 延迟期间别提前盖在那一行上
          }),
        ];
      },
      reveal(v) {
        // 面板收回：整屏往上一卷，露出新页面
        for (const sel of ['.veil__cmd-dim', '.veil__cmd'])
          play(v.querySelector(sel), [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
        play(v.querySelector('.veil__cmd-fill'), [{ transform: 'none', opacity: 1 }, { transform: 'scaleY(0)', opacity: 1 }], {
          duration: 440,
          delay: 40,
          easing: 'cubic-bezier(.6,0,.2,1)',
        });
        return 480;
      },
    },
  };

  document.addEventListener('astro:before-preparation', (e) => {
    stop();
    const id = ++serial;
    const v = veil();
    const samePage = slash(e.to.pathname) === slash(e.from.pathname);
    const skip = !v || motion.matches || e.navigationType === 'traverse' || samePage;
    nav = { id, skip };
    if (skip) return;
    ease = EASE();

    e.signal.addEventListener(
      'abort',
      () => {
        if (nav?.id === id) {
          nav = null;
          stop();
        }
      },
      { once: true }
    );

    const route = routeFor(e.to);
    const kit = KITS[route.kit];
    const [en, cn, path] = labelFor(e.to, e.sourceElement);
    cut += 1;
    try {
      sessionStorage.setItem('tupo.cut', String(cut));
    } catch {
      /* ignore */
    }
    const set = (sel, text) => {
      const el = v.querySelector(sel);
      if (el) el.textContent = text;
    };
    set('[data-veil-cut]', tagFor(route, cut));
    set('[data-veil-tc]', timecode());
    set('[data-veil-en]', en);
    set('[data-veil-cn]', cn);
    set('[data-veil-path]', `→ ${path}`);

    // 有标题字就以标题字为起点（窗口从那个词里长出来），否则用整个链接
    const src = e.sourceElement?.querySelector?.('.cat-row__en, .next-work__t') || e.sourceElement;
    const r = src?.getBoundingClientRect?.();
    const ctx = {
      ...route,
      path,
      label: cn ? `${en} · ${cn}` : en,
      r: r && r.width ? r : null,
      x: r && r.width ? r.left + r.width / 2 : innerWidth / 2,
      y: r && r.width ? r.top + r.height / 2 : innerHeight / 2,
    };
    nav.kit = kit;
    nav.ctx = ctx;

    v.dataset.kit = route.kit;
    v.dataset.phase = 'cover';
    v.classList.add('is-active');
    const waits = kit.cover(v, ctx);

    // 场记板：等底色铺到一半再出来，免得字浮在旧页面上
    const s0 = kit.slate;
    play(v.querySelector('.veil__en span'), [{ transform: 'translateY(105%)' }, { transform: 'none' }], {
      duration: 320,
      delay: s0,
    });
    play(v.querySelector('.veil__meta'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: s0 + 30 });
    play(v.querySelector('.veil__sub'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
      duration: 260,
      delay: s0 + 70,
    });
    // 加载进度：先走到七成等着，换页后再走满
    play(v.querySelector('.veil__bar'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(.72)' }], {
      duration: 900,
      delay: s0 + 20,
      easing: 'cubic-bezier(.2,.7,.2,1)',
    });

    const covered = Promise.all(waits.map((a) => a?.finished)).catch(() => {});
    const load = e.loader;
    e.loader = async () => {
      await Promise.all([load(), covered]);
    };
  });

  document.addEventListener('astro:before-swap', (e) => {
    if (!nav || nav.skip) return;
    // 遮罩已经盖住整屏，原生的整页快照过渡用不上
    e.viewTransition?.ready?.catch(() => {});
    e.viewTransition?.finished?.catch(() => {});
    e.viewTransition?.skipTransition?.();
  });

  document.addEventListener('astro:after-swap', () => {
    if (!nav || nav.skip || !nav.kit || motion.matches) {
      stop();
      return;
    }
    const v = veil();
    if (!v) {
      stop();
      return;
    }
    v.dataset.phase = 'reveal';
    // 新动画先建好（带 fill，延迟期间保持盖住），再取消旧的，中间不会露缝
    const old = anims;
    anims = [];
    const total = nav.kit.reveal(v, nav.ctx);
    play(v.querySelector('.veil__slate'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }], {
      duration: 200,
    });
    play(v.querySelector('.veil__bar'), [{ transform: 'scaleX(.72)' }, { transform: 'scaleX(1)' }], { duration: 160 });
    for (const a of old) a.cancel();
    timer = window.setTimeout(stop, total + 80);
  });

  motion.addEventListener('change', () => {
    if (motion.matches) stop();
  });
  window.addEventListener('pagehide', stop);
}
