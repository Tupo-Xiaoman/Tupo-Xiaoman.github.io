import { createOrbit } from './star-orbit.js';
// The existing Base.astro frame drives every instance; this module owns no rAF.
const instances = new Map();
const DEG = Math.PI / 180;
const rings = [[304,66,-18,.78],[276,-34,52,.5],[320,24,-63,.48]];
const names = '春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒 立春 雨水 惊蛰'.split(' ');
// UTC+08 date-level 2026 calendar, also used by the reviewed prototype.
const dates2026 = [[105,19],[120,20],[204,21],[218,22],[305,23],[320,0],[405,1],[420,2],[505,3],[521,4],[605,5],[621,6],[707,7],[723,8],[807,9],[823,10],[907,11],[923,12],[1008,13],[1023,14],[1107,15],[1122,16],[1207,17],[1222,18]];

function sphere(lon, lat, r = 255) {
  lon *= DEG; lat *= DEG;
  return [Math.sin(lon) * Math.cos(lat) * r, Math.sin(lat) * r, Math.cos(lon) * Math.cos(lat) * r];
}
function orient([x, y, z], tilt, turn) {
  const a = tilt * DEG, b = turn * DEG;
  const yy = y * Math.cos(a) - z * Math.sin(a), zz = y * Math.sin(a) + z * Math.cos(a);
  return [x * Math.cos(b) - yy * Math.sin(b), x * Math.sin(b) + yy * Math.cos(b), zz];
}
const ringAxes=rings.map(([,tilt,turn])=>orient([0,0,1],tilt,turn));
function revolve([x,y,z],[a,b,c],[cos,sin]) {
  const dot=(x*a+y*b+z*c)*(1-cos);
  return [x*cos+(b*z-c*y)*sin+a*dot,y*cos+(c*x-a*z)*sin+b*dot,z*cos+(a*y-b*x)*sin+c*dot];
}

function mount(root) {
  const $ = s => root.querySelector(s);
  const works = JSON.parse(root.dataset.works || '[]');
  const stage = $('[data-stage]'), scroll = $('[data-scroll]');
  const canvas = $('[data-canvas]'), ctx = canvas?.getContext('2d');
  // 画布墨色读 CSS 变量 --sp-ink（随正片/负片切换），读不到时回落到原值
  const fallbackInk = root.classList.contains('is-compact') ? '255,255,255' : '236,233,227';
  const readInk = () => getComputedStyle(root).getPropertyValue('--sp-ink').trim() || fallbackInk;
  let ink = readInk();
  const nodes = [...root.querySelectorAll('[data-star]')], indexes = [...root.querySelectorAll('[data-index]')];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController(), options = { signal: controller.signal };
  const orbit=createOrbit();
  let selected = -1, scale = .5, width = 400;
  let paused = false, hover = false, visible = false, ready = false, last = 0, dirty = true;
  let reduced = media.matches, forced = false, day = '';
  // 入场进度跟随页面滚动：星图从视口底部进入时开始拼合，中心到达视口 55% 时拼完；往回滑会拆开。
  // locked：用户拖动/选中/聚焦过之后保持拼合，直到星图完全离开视口。
  let entrance = 0, entered = false, locked = false, stageTop = 0, scrollAt = window.scrollY;
  // 追赶滚动目标的最快速度：默认完整拼合不少于 700ms；refined（data-pace=slow）放慢到 1.25s
  const slow = root.dataset.pace === 'slow';
  const REVEAL_RATE = slow ? 1 / 1.25 : 1 / .7;
  const REVEAL_END = slow ? .42 : .55;   // 星图中心到达视口这个高度时拼完
  const CRANK = .0009;          // 每滚动 1px，内环机构转动的弧度
  let mechanism=0;
  let ringPhases=[[1,0],[1,0],[1,0]];
  let drag=null, suppressClick=false;
  const sensitivity=()=>Math.PI*2/Math.max(width,280);
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    const moved=drag.active; suppressClick=moved;
    if(e.type!=='pointerup'||performance.now()-drag.time>100||reduced)orbit.stop();
    if(moved){hover=false;paused=false}
    drag=null;root.dataset.dragging='false';root.dataset.coasting=String(moved&&!reduced&&e.type==='pointerup');
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    controls();
  }
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag||e.target.closest('[data-spin],[data-replay]'))return;
    suppressClick=false;
    orbit.stop();
    drag={id:e.pointerId,touch:e.pointerType==='touch',x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,time:performance.now(),active:false};
  },options);
  window.addEventListener('pointerup',release,options);
  window.addEventListener('pointercancel',release,options);
  window.addEventListener('blur',()=>{if(drag)release({pointerId:drag.id,type:'cancel'})},options);
  // 触屏按下时浏览器会把指针隐式捕获到按下的子元素（.sp-scroll / 节点按钮）上；
  // 改捕获到 stage 时子元素的 lostpointercapture 会冒泡上来，不能把它当成拖动结束。
  stage.addEventListener('lostpointercapture',e=>{if(e.target===stage)release(e)},options);
  stage.addEventListener('dragstart',e=>e.preventDefault(),options);
  stage.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}}, {...options,capture:true});
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now();
    if(!drag.active){
      if(Math.hypot(dx,dy)<7)return;
      // Leave vertical gestures to native page scrolling before capturing the pointer.
      if(drag.touch&&Math.abs(dy)>=Math.abs(dx)){release({pointerId:e.pointerId,type:'cancel'});return}
      drag.active=true;stage.setPointerCapture(e.pointerId);finishEntrance();locked=true;select(-1,true);paused=false;hover=false;
      root.dataset.dragging='true';root.dataset.coasting='false';
    }
    orbit.drag((e.clientX-drag.lastX)*sensitivity(),(e.clientY-drag.lastY)*sensitivity(),(now-drag.time)/1000);
    drag.lastX=e.clientX;drag.lastY=e.clientY;drag.time=now;dirty=true;
  }
  root.dataset.motionMounted = 'true';
  const revealLayers = [$('[data-volume]'),$('[data-nodes]')];
  function finishEntrance(){entrance=1;entered=true;root.dataset.entered='true';dirty=true}
  function setEntrance(v){
    entrance=v;dirty=true;
    if(v>=1){if(!entered)finishEntrance()}
    else if(entered){entered=false;delete root.dataset.entered}
  }
  // 视口里的拼合目标：0 = 星图顶边刚到视口底部，1 = 星图中心到达视口 55% 处。
  function revealTarget(y){
    const vh=window.innerHeight,h=stage.clientHeight,top=stageTop-y;
    const end=vh*REVEAL_END-h/2;
    return Math.max(0,Math.min(1,(vh-top)/Math.max(1,vh-end)));
  }
  function measure(){stageTop=stage.getBoundingClientRect().top+window.scrollY}
  root.addEventListener('focusin',()=>{finishEntrance();locked=true},options);
  const lines = [], stars = [], labels = [];
  const longitudes = works.map((_, i) => -58 + i * 360 / Math.max(1, works.length));
  const latitudes = works.map((_, i) => [-23,24,-12,18][i % 4]);
  const WORK_R = 302;
  const positions = longitudes.map((lon, i) => sphere(lon, latitudes[i], WORK_R));
  const pinPosition = orient([Math.cos(DEG * 60) * 329, Math.sin(DEG * 60) * 329, 0], 66, -18);
  const line = (a,b,weight,owner=-1,layer=0,gauge=1) => {
    lines.push({a,b,weight,owner,layer,gauge});
  };
  const point = (p,size,owner=-1) => stars.push({p,size,owner});
  for (const [layer,[r,tilt,turn,weight]] of rings.entries()) {
    const at=(a,radius=r)=>orient([Math.cos(a)*radius,Math.sin(a)*radius,0],tilt,turn);
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36,b=(i+1)*Math.PI/36,band=(i+layer*11)%36<4;
      line(at(a),at(b),band?weight*1.3:weight,-1,layer,band?2.2:1);
      // 短段外缘与长短刻度，避免每一层都变成同样粗细的完整光圈。
      if((i+layer*7)%18<6)line(at(a,r+7),at(b,r+7),.28,-1,layer,.65);
      if(layer>0&&i%3===0)line(at(a,r-(i%12===0?13:5)),at(a,r-1),.45,-1,layer,i%12===0?1.1:.65);
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+layer*Math.PI/6;
      line(at(a,r-9),at(a,r+10),.8,-1,layer,1.4);
      for(const radius of [r-9,r+10])line(at(a-.015,radius),at(a+.015,radius),.8,-1,layer,1.2);
    }
  }
  for (let i=0;i<96;i++) {
    const a=i*Math.PI/48, r=i%4===0?294:299;
    line(orient([Math.cos(a)*r,Math.sin(a)*r,0],66,-18),orient([Math.cos(a)*306,Math.sin(a)*306,0],66,-18),i%4===0?.8:.34);
  }
  names.forEach((_,i) => {
    const a=i*Math.PI/12;
    labels.push({p:orient([Math.cos(a)*329,Math.sin(a)*329,0],66,-18)});
  });
  // Cache the 24 labels once; rotating them as DOM text repaints/layouts in mobile WebViews.
  const glyphs=document.createElement('canvas');glyphs.width=360;glyphs.height=112;
  const glyphCtx=glyphs.getContext('2d');
  function cacheLabels(){
    if(!glyphCtx)return;
    const style=getComputedStyle(root);
    glyphCtx.clearRect(0,0,glyphs.width,glyphs.height);
    glyphCtx.fillStyle=style.getPropertyValue('--gray').trim()||'#888';
    glyphCtx.font=`900 22px ${style.getPropertyValue('--font-serif')}`;
    glyphCtx.textAlign='center';glyphCtx.textBaseline='middle';
    names.forEach((name,i)=>glyphCtx.fillText(name,(i%6)*60+30,Math.floor(i/6)*28+14));
    dirty=true;
  }
  cacheLabels();
  document.fonts?.ready.then(()=>{if(!controller.signal.aborted)cacheLabels()});
  // 正片/负片切换后换墨色、重画字形缓存
  document.addEventListener('ds:theme',()=>{ink=readInk();cacheLabels();dirty=true;render()},options);
  for(let i=0;i<70;i++) point(sphere(i*137.508,Math.asin(1-2*(i+.5)/70)/DEG,230+(i%7)*10),i%9===0?2:1);
  const shapes=[[[0,0],[-37,-14],[-65,16],[-40,44],[4,31],[28,52]],[[0,0],[28,-39],[64,-17],[45,24],[75,52],[103,34]],[[0,0],[-32,36],[-8,67],[34,43],[70,57],[84,19]],[[0,0],[-37,-31],[-72,-15],[-89,24],[-54,57],[-15,39]]];
  works.forEach((_,i) => {
    const pts=shapes[i%4].map(([x,y])=>sphere(longitudes[i]+x*.16,latitudes[i]+y*.16,WORK_R));
    pts.forEach((p,j)=>{point(p,j?2.5:4,i);if(j)line(pts[j-1],p,.85,i,4)});
  });

  const lineBuckets = new Map(), dotBuckets = new Map();
  const bucket = (map, key) => { let b = map.get(key); if (!b) map.set(key, b = []); return b; };
  function progress(layer){const delay=[0,.16,.3,.05,.4][layer];return Math.max(0,Math.min(1,(entrance-delay)/(1-delay)))}
  // Compute five affine transforms per frame instead of repeating trigonometry per endpoint.
  const projections=Array.from({length:5},()=>new Float64Array(13));
  function prepareProjection(){
    projections.forEach((m,layer)=>{
      const u=entered?1:progress(layer),fold=Math.pow(1-u,3);
      const transform=p=>{
        if(layer===1||layer===2)p=revolve(p,ringAxes[layer],ringPhases[layer]);
        let [x,y,z]=p;
        if(!entered){
          if(layer<3){
            [x,y,z]=orient(p,fold*[86,-110,135][layer],fold*[-140,170,-200][layer]);
            const spread=1+fold*[1.6,.95,.7][layer];x*=spread;y*=spread;z*=spread;
            y+=fold*[120,-160,100][layer];
          }else{const spread=1+fold*(layer===3?.9:1.4);x*=spread;y*=spread;z-=fold*380}
        }
        return orbit.apply([x,y,z]);
      };
      const o=transform([0,0,0]),a=transform([1,0,0]),b=transform([0,1,0]),c=transform([0,0,1]);
      for(let i=0;i<3;i++){m[i]=a[i]-o[i];m[i+3]=b[i]-o[i];m[i+6]=c[i]-o[i];m[i+9]=o[i]}
      m[12]=Math.min(1,u*5);
    });
  }
  function project([x,y,z],layer=4) {
    const m=projections[layer];
    const X=m[0]*x+m[3]*y+m[6]*z+m[9],Y=m[1]*x+m[4]*y+m[7]*z+m[10];
    const Z=Math.min(660,m[2]*x+m[5]*y+m[8]*z+m[11]);
    const k=920/(920-Z);
    return {x:X*k,y:Y*k,k,alpha:m[12],depth:Math.max(0,Math.min(1,(Z+330)/660))};
  }
  function render() {
    ringPhases=[0,1,-.72].map(rate=>[Math.cos(mechanism*rate),Math.sin(mechanism*rate)]);
    prepareProjection();
    revealLayers.forEach(e=>e.style.opacity='1');
    if (ctx) {
      ctx.clearRect(0, 0, 800, 800);
      ctx.lineCap = 'round';
      ctx.strokeStyle = ctx.fillStyle = `rgb(${ink})`;
      // 按（透明度, 线宽）分桶，每桶只描一次：几百次 stroke 合成几十次，减少移动端 GPU 的绘制调用。
      // 同色叠加与顺序无关，所以分桶后的画面与逐条描边一致（只差桶内交叉处不再二次叠亮）。
      for (const b of lineBuckets.values()) b.length = 0;
      for (const b of dotBuckets.values()) b.length = 0;
      for (const l of lines) {
        const a = project(l.a, l.layer), b = project(l.b, l.layer);
        const depth = (a.depth + b.depth) / 2, active = l.owner === selected && selected >= 0;
        const alpha = a.alpha * (.15 + .85 * depth) * l.weight * (l.owner < 0 ? 1 : active ? 1.6 : .7);
        if (alpha < .003) continue;
        const ai = Math.max(1, Math.round(Math.min(1, alpha) * 32));
        const wi = Math.round(Math.max(.35, l.gauge * (active ? 1.25 : .65 + depth * .65)) * 10);
        bucket(lineBuckets, ai * 64 + wi).push(a.x + 400, a.y + 400, b.x + 400, b.y + 400);
      }
      for (const [key, seg] of lineBuckets) {
        if (!seg.length) continue;
        ctx.globalAlpha = (key >> 6) / 32;
        ctx.lineWidth = (key & 63) / 10;
        ctx.beginPath();
        for (let i = 0; i < seg.length; i += 4) { ctx.moveTo(seg[i], seg[i + 1]); ctx.lineTo(seg[i + 2], seg[i + 3]); }
        ctx.stroke();
      }
      for (const s of stars) {
        const p = project(s.p, s.owner < 0 ? 3 : 4), active = s.owner === selected && selected >= 0;
        const alpha = p.alpha * (.13 + .8 * p.depth) * (s.owner < 0 ? .6 : active ? 1 : .7);
        if (alpha < .003) continue;
        const r = Math.max(.35, s.size / 2 * p.k * (active ? 1.3 : 1));
        bucket(dotBuckets, Math.max(1, Math.round(Math.min(1, alpha) * 32))).push(p.x + 400, p.y + 400, r);
      }
      for (const [ai, dots] of dotBuckets) {
        if (!dots.length) continue;
        ctx.globalAlpha = ai / 32;
        ctx.beginPath();
        for (let i = 0; i < dots.length; i += 3) { ctx.moveTo(dots[i] + dots[i + 2], dots[i + 1]); ctx.arc(dots[i], dots[i + 1], dots[i + 2], 0, Math.PI * 2); }
        ctx.fill();
      }
      labels.forEach((l,i)=>{
        const p=project(l.p,0);ctx.globalAlpha=p.alpha*(.12+.65*p.depth);
        ctx.drawImage(glyphs,(i%6)*60,Math.floor(i/6)*28,60,28,p.x+400-15*p.k,p.y+400-7*p.k,30*p.k,14*p.k);
      });
      ctx.globalAlpha = 1;
    }
    nodes.forEach((b,i)=>{
      const p=project(positions[i]),px=p.x*scale;
      b.style.transform=`translate(${px}px,${p.y*scale}px) scale(${.72+.32*p.k})`;
      b.style.opacity=String(p.alpha*(i===selected?1:.4+.6*p.depth));
      b.classList.toggle('west',px>width/2-70||(px<0&&px>-width/2+70));
    });
    const pin=project(pinPosition,0);
    $('[data-pin]').style.opacity=String(pin.alpha);
    $('[data-pin]').style.transform=`translate(${pin.x*scale}px,${pin.y*scale}px)`;
    dirty=false;
  }
  function controls() {
    const b=$('[data-spin]');b.disabled=reduced;$('[data-replay]').disabled=reduced;
    b.textContent=reduced?'Static · 减少动态':selected>=0?'Orbit · 回到自转':paused?'Play · 继续自转':'Pause · 暂停自转';
    b.setAttribute('aria-pressed',String(reduced||paused||selected>=0));
  }
  function select(i,instant=false) {
    orbit.stop();root.dataset.coasting="false";
    i=Math.max(-1,Math.min(works.length-1,i));
    if(i>=0)locked=true;
    if(i!==selected) {
      selected=i;root.dataset.selected=String(i);
      nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      indexes.forEach((a,j)=>{if(j===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
      const work=works[i];
      $('[data-meta]').textContent=work?`${String(i+1).padStart(2,'0')} / ${works.length} · ${work.cat}`:`${works.length} PIECES / 创作星图`;
      $('[data-work-link]').textContent=(work?work.title:'探索作品')+' ↗';
      $('[data-work-link]').href=work?work.href:'/work/';
      $('[data-record]').textContent=work?`素材记录 ${work.date} · 星位为艺术化编排`:'星形与空间位置为艺术化编排';
      if(work)orbit.focus(positions[i],reduced||instant);else orbit.clear();
      controls();dirty=true;
    }
    if(reduced||instant){if(works[i])orbit.focus(positions[i],true);render()}
  }
  nodes.forEach((node,i)=>{
    node.addEventListener('click',e=>select(i,e.detail===0),options);
    node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true},options);
    node.addEventListener('pointerleave',()=>{hover=false},options);
  });
  root.addEventListener('focusin',e=>{hover=e.target.matches(':focus-visible')},options);
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))hover=false},options);
  scroll.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const keys=['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Home','End'];if(!keys.includes(e.key))return;
    e.preventDefault();select(e.key==='Home'?-1:e.key==='End'?works.length-1:selected+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1),true);
  },options);
  $('[data-prev]').addEventListener('click',e=>select(selected<=0?works.length-1:selected-1,e.detail===0),options);
  $('[data-next]').addEventListener('click',e=>select(selected>=works.length-1?0:selected+1,e.detail===0),options);
  $('[data-home]').addEventListener('click',e=>{paused=false;hover=false;select(-1,e.detail===0);controls()},options);
  $('[data-spin]').addEventListener('click',()=>{if(selected>=0){paused=false;select(-1)}else paused=!paused;orbit.stop();hover=false;controls()},options);
  $('[data-replay]').addEventListener('click',()=>{
    if(reduced)return;select(-1);orbit.reset();paused=false;hover=false;entrance=0;entered=false;locked=false;
    mechanism=0;
    delete root.dataset.entered;last=0;dirty=true;render();
  },options);
  $('[data-pin]').addEventListener('click',()=>window.dsFound?.('pin'),options);
  // Explicit per-widget reduced motion control also supports previewing the static state.
  const motionButton=document.createElement('button');motionButton.type='button';motionButton.className='sp-motion';
  motionButton.style.cssText='background:none;border:0;color:inherit;font:inherit;cursor:pointer;min-height:28px';
  $('.sp-time').append(motionButton);
  function motion(){reduced=media.matches||forced;if(reduced){orbit.stop();finishEntrance()}root.dataset.reduced=String(reduced);motionButton.textContent=media.matches?'系统静态':forced?'Motion off · 动态关':'Motion on · 动态开';motionButton.disabled=media.matches;motionButton.setAttribute('aria-pressed',String(reduced));controls();dirty=true;render()}
  motionButton.addEventListener('click',()=>{forced=!forced;motion()},options);media.addEventListener('change',motion,options);
  function clock() {
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
    const iso=`${p.year}-${p.month}-${p.day}`;if(iso===day)return;day=iso;
    let index=18;for(const[d,i]of dates2026)if(d<=Number(p.month)*100+Number(p.day))index=i;
    const valid=p.year==='2026',name=valid?names[index]:'待更新',deg=valid?String(index*15):'—';
    root.dataset.liveTerm=name;root.dataset.liveDeg=deg;
    $('[data-current-term]').textContent=name;$('[data-current-date]').textContent=iso.replaceAll('-','.');$('[data-current-date]').dateTime=iso;
    document.querySelectorAll('[data-term]').forEach(e=>e.textContent=name);
    document.querySelectorAll('[data-deg]').forEach(e=>e.textContent=deg+(valid?'°':''));
    window.dispatchEvent(new CustomEvent('dial:today',{detail:{name,deg}}));
  }
  function resize(){
    measure();width=stage.clientWidth;scale=Math.min(width/810,stage.clientHeight/820,1);
    root.dataset.dense=String(scale<0.44);
    $('[data-volume]').style.transform=`translate(-50%,-50%) scale(${scale})`;
    // Rasterize at the displayed size, not an 800px canvas enlarged by DPR then shrunk by CSS.
    if(canvas&&ctx){
      const size=Math.max(1,Math.ceil(800*scale*Math.min(window.devicePixelRatio||1,2)));
      if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;ctx.setTransform(size/800,0,0,size/800,0,0)}
    }
    dirty=true;render();
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
  const observer=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;last=0;dirty=true;
    if(!visible)locked=false;else measure();
  },{threshold:0});observer.observe(stage);
  const start=()=>{
    ready=true;root.dataset.ready='true';dirty=true;
  };
  document.addEventListener('ds:preloaded',start,options);
  const pre=document.querySelector('[data-preloader]');
  if(reduced||!pre||pre.classList.contains('is-done')||getComputedStyle(pre).display==='none')start();
  clock();resize();motion();
  let clockAt=0;
  return {
    move,
    frame(now){
      if(document.hidden||!visible||!ready){last=0;orbit.stop();scrollAt=window.scrollY;return}
      // Play once where it can actually be seen, including while the finger is scrolling.
      if(now-clockAt>1000){clock();measure();clockAt=now}
      const dt=Math.min((now-(last||now-16))/1000,.045);last=now;
      const y=window.scrollY;
      // 页面滚动像摇柄：往下滑内环正转，往上滑倒转。
      if(y!==scrollAt){if(!reduced){mechanism+=(y-scrollAt)*CRANK;dirty=true}scrollAt=y}
      if(!reduced&&!drag){
        const target=locked?1:revealTarget(y);
        if(target!==entrance){const step=dt*REVEAL_RATE;setEntrance(entrance+Math.max(-step,Math.min(step,target-entrance)))}
      }
      const spinning=entered&&!drag&&selected<0&&!paused&&!hover&&!reduced;
      if(spinning)mechanism+=dt*.06;
      const movement=orbit.step(dt,spinning,reduced);
      dirty=dirty||movement.changed;
      const coasting=String(movement.coasting);if(root.dataset.coasting!==coasting)root.dataset.coasting=coasting;
      if(dirty||spinning)render();
    },
    destroy(){controller.abort();resizeObserver.disconnect();observer.disconnect()}
  };
}

export function initStarPlates(){
  document.querySelectorAll('[data-starplate]').forEach(root=>{if(!instances.has(root))instances.set(root,mount(root))});
}
export function updateStarPlates(now){for(const instance of instances.values())instance.frame(now)}
export function destroyStarPlates(){for(const instance of instances.values())instance.destroy();instances.clear()}

export function moveStarPlates(event){for(const instance of instances.values())instance.move(event)}
