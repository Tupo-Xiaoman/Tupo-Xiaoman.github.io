// Finite route effects only: reuse the persistent veil, never a render loop.
const categories = /\/work\/(film|game|ui|identity|poster|tools)\/?$/;
let bound = false;

export function initWorkTransitions() {
  if (bound) return;
  bound = true;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  let navigation = null, serial = 0, cleanupTimer;
  const veil = () => document.querySelector('[data-veil]');

  function clear() {
    clearTimeout(cleanupTimer);
    for (const animation of animations) animation.cancel();
    animations.clear();
    const layer = veil();
    layer?.classList.remove('is-on', 'is-out');
    if (layer) { delete layer.dataset.work; delete layer.dataset.phase; }
    delete document.documentElement.dataset.workTransition;
  }

  function play(element, frames, duration = 500, delay = 0) {
    if (!element) return null;
    const animation = element.animate(frames, {
      duration, delay, fill: 'both',
      easing: getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'cubic-bezier(.16,1,.3,1)',
    });
    animations.add(animation);
    animation.id = 'work-route';
    // Cancellation is expected on rapid navigation; always consume the rejection.
    animation.finished.catch(() => {});
    return animation;
  }

  function shown(selector, limit = 1) {
    return [...document.querySelectorAll(selector)].filter(element => {
      const r = element.getBoundingClientRect();
      return r.width && r.height && r.bottom > 0 && r.top < innerHeight - 24;
    }).slice(0, limit);
  }

  function enter(kind) {
    const layer = veil();
    if (!layer) { clear(); return; }
    for (const animation of animations) animation.cancel();
    animations.clear();
    layer.dataset.work = kind;
    layer.dataset.phase = 'enter';
    const small = matchMedia('(hover: none)').matches;
    const distance = small ? 12 : 24;
    const panels = [...layer.querySelectorAll('.veil__panel')];
    if (kind === 'film' || kind === 'ui') {
      panels.forEach((panel, i) => play(panel, [
        { transform: 'translate(0,0)' },
        { transform: kind === 'film' ? `translateY(${i ? 101 : -101}%)` : `translateX(${i ? 101 : -101}%)` },
      ], 480));
    } else {
      panels.forEach(panel => play(panel, [{ opacity: 1 }, { opacity: 0 }], 160));
    }

    const anchors = {
      game: ['.gm-cover', '.gm-copy'], ui: ['.compare', '.ui-intro'],
      identity: ['.id-plate', '.id-intro'], tools: ['.tl-intro'],
    };
    const anchor = anchors[kind]?.map(selector => shown(selector)[0]).find(Boolean);
    const anchorRect = anchor?.getBoundingClientRect();
    const move = (selector, transform, duration = 460, delay = 0, limit = 1) => {
      shown(selector, limit).forEach((element, i) => {
        // Avoid a second reveal hiding content that the route entrance already owns.
        if (element.matches('[data-reveal]')) element.classList.add('is-in');
        play(element, [{ opacity: 0, transform }, { opacity: 1, transform: 'none' }], duration, delay + i * 35);
      });
    };
    switch (kind) {
      case 'film':
        move('.take__frame', 'scale(1.035)', 500);
        move('.take__text', `translateY(${distance}px)`, 440, 40);
        break;
      case 'game':
        move('.gm-cover', `scale(${small ? 1.025 : 1.055})`, 500);
        move('.gm-copy', `translateY(${distance}px)`, 440, 40);
        break;
      case 'ui':
        move('.ui-intro', 'translateY(-12px)', 440, 30);
        move('.compare__side:not(.compare__side--top)', `translateX(-${distance}px)`, 480);
        move('.compare__side--top', `translateX(${distance}px)`, 480);
        move('.compare__line', 'scaleY(0)', 420, 50);
        break;
      case 'identity':
        move('.id-plate', 'scale(.965)', 370, 120);
        move('.id-intro', `translateY(${distance / 2}px)`, 400, 80);
        break;
      case 'poster':
        move('.ps-intro', 'translateY(-10px)', 420);
        shown('.ps-tile', 4).forEach((element, i) => play(element, [
          { opacity: 0, transform: `translate(${(i % 2 ? 1 : -1) * distance}px,${distance}px) rotate(${(i % 2 ? 1 : -1) * (small ? 2 : 4)}deg)` },
          { opacity: 1, transform: 'none' },
        ], 380, 25 + i * 30));
        break;
      case 'tools':
        move('.tl-intro', `translateX(-${distance}px)`, 420);
        move('.tl-piece', `translateY(${distance}px)`, 380, 110);
        break;
    }

    const frame = layer.querySelector('[data-route-frame]');
    if (anchorRect && frame) {
      // Measurements happen once after the swap; marks remain inside the viewport.
      const r = anchorRect;
      const top = Math.max(76, r.top), bottom = Math.min(innerHeight - 24, r.bottom);
      Object.assign(frame.style, {
        left: `${Math.max(16, r.left)}px`, top: `${top}px`,
        width: `${Math.min(innerWidth - 32, r.width)}px`, height: `${Math.max(40, bottom - top)}px`,
      });
      play(frame, [{ opacity: 0 }, { opacity: .7, offset: .18 }, { opacity: .7, offset: .68 }, { opacity: 0 }], 500);
      if (kind === 'game' || kind === 'tools') {
        frame.querySelectorAll('i').forEach((corner, i) => play(corner, [
          { transform: `translate(${i % 2 ? distance : -distance}px,${i < 2 ? -distance : distance}px)` },
          { transform: 'translate(0,0)' },
        ], 400, i * 20));
      }
      if (kind === 'identity' || kind === 'ui') {
        play(frame.querySelector('.veil__guide--x'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 300);
        play(frame.querySelector('.veil__guide--y'), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 340, 30);
      }
    }
    cleanupTimer = setTimeout(clear, 510);
  }

  document.addEventListener('astro:before-preparation', event => {
    clear();
    const id = ++serial;
    const kind = event.to.pathname.match(categories)?.[1];
    const skip = motion.matches || event.navigationType === 'traverse' || event.to.pathname === event.from.pathname;
    navigation = { id, kind, skip };
    event.signal.addEventListener('abort', () => { if (navigation?.id === id) { navigation = null; clear(); } }, { once: true });
    const layer = veil();
    if (!layer || skip) return;
    if (!kind) { layer.classList.add('is-on'); return; }
    document.documentElement.dataset.workTransition = kind;
    layer.dataset.work = kind;
    layer.dataset.phase = 'cover';
    const cover = play(layer, [{ opacity: 0 }, { opacity: 1 }], 130);
    const load = event.loader;
    event.loader = async () => {
      try {
        await Promise.all([load(), cover?.finished.catch(() => {})]);
      } catch (error) {
        if (navigation?.id === id) { navigation = null; clear(); }
        throw error;
      }
    };
  });

  document.addEventListener('astro:before-swap', event => {
    if (navigation?.kind) {
      event.newDocument.documentElement.dataset.workTransition = navigation.kind;
      // Custom finite effects replace native full-page snapshots, including on WebView fallback.
      event.viewTransition.ready.catch(() => {});
      event.viewTransition.skipTransition();
    }
  });

  document.addEventListener('astro:after-swap', () => {
    if (!navigation || navigation.skip || motion.matches) { clear(); return; }
    if (navigation.kind) enter(navigation.kind);
    else {
      veil()?.classList.add('is-out');
      cleanupTimer = setTimeout(clear, 560);
    }
  });
  motion.addEventListener('change', () => { if (motion.matches) clear(); });
  window.addEventListener('pagehide', clear);
}
