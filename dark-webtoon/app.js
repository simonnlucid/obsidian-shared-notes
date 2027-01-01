/* 흑화 레전더리 — 세로 스크롤 웹툰 reader (v3: 살아 있는 모션 · 영웅 일러스트 · 탑다운 작전 컷 · 3단계 스킬 VFX 시퀀스) */
(function(){
  const DW = window.DW || [];
  const byId = {};
  DW.forEach(c => byId[c.id] = c);
  const MOODS = ['crack', 'h45', 'h70', 'dark', 'final'];
  const STAGES = ['균열의 전조', '흑화 침식', '반쯤 물든 자', '완전 흑화', '흑화 정착'];
  const FACE = {
    moonlight:[47,44], windarcher:[33,53], seafairy:[47,33], firespirit:[50,37],
    frostqueen:[48,37], stormbringer:[50,43], millennialtree:[50,37]
  };
  /* per-character living motion parameters (breathing / floating / swaying) */
  const MOTION = {
    moonlight:      {dur:'5.8s', ay:'-1.7%', ax:'0%', rot:'-.7deg'},
    windarcher:     {dur:'4.6s', ay:'-.9%', ax:'1.5%', rot:'1.1deg'},
    seafairy:       {dur:'6.2s', ay:'-1.2%', ax:'1.3%', rot:'-1.2deg'},
    firespirit:     {dur:'2.9s', ay:'-1.4%', ax:'0%', rot:'.6deg'},
    frostqueen:     {dur:'7.0s', ay:'-1.0%', ax:'0%', rot:'.35deg'},
    stormbringer:   {dur:'3.6s', ay:'-.8%', ax:'-.8%', rot:'-.6deg'},
    millennialtree: {dur:'8.2s', ay:'-1.1%', ax:'.9%', rot:'.5deg'}
  };
  const view = document.getElementById('view');
  const topTitle = document.getElementById('topTitle');
  const btnLib = document.getElementById('btnLib');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const progI = document.querySelector('#prog i');
  let io = null, onScroll = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  function hexRgb(h){ h = h.replace('#',''); if(h.length===3) h = h.split('').map(x=>x+x).join(''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; }
  function lighten(h, a){ const [r,g,b] = hexRgb(h); return `rgb(${Math.round(r+(255-r)*a)},${Math.round(g+(255-g)*a)},${Math.round(b+(255-b)*a)})`; }
  function themeVars(ch){
    const m = MOTION[ch.id] || {};
    return `--acc:${ch.accent};--acc-rgb:${hexRgb(ch.accent).join(',')};--accl:${lighten(ch.accent,.55)};--bg1:${ch.bg1};--bg2:${ch.bg2};--acc2:${ch.accent2};` +
      `--m-dur:${m.dur||'5s'};--m-ay:${m.ay||'-1.2%'};--m-ax:${m.ax||'0%'};--m-rot:${m.rot||'0deg'}`;
  }

  const rkey = (id, no) => 'dw35_' + id + '_' + no;
  const isRead = (id, no) => { try { return localStorage.getItem(rkey(id, no)) === '1'; } catch(e){ return false; } };
  const markRead = (id, no) => { try { localStorage.setItem(rkey(id, no), '1'); } catch(e){} };
  function readCount(ch){ let n = 0; ch.eps.forEach(e => { if(isRead(ch.id, e.no)) n++; }); return n; }
  function firstUnread(){ for(const ch of DW){ for(const e of ch.eps){ if(!isRead(ch.id, e.no)) return [ch.id, e.no]; } } return null; }

  const flat = [];
  DW.forEach(ch => ch.eps.forEach(e => flat.push([ch.id, e.no])));
  function neighbors(id, no){
    const i = flat.findIndex(p => p[0] === id && p[1] === no);
    return { prev: i > 0 ? flat[i-1] : null, next: i >= 0 && i < flat.length - 1 ? flat[i+1] : null, idx: i };
  }

  const kvUrl = k => `img/kv/${k}.webp`;
  const CRACK_SVG = `<div class="crack2"><svg viewBox="0 0 200 200" preserveAspectRatio="none"><path d="M100 12 L94 48 L106 76 L96 110 L108 142 L100 188" stroke="rgba(255,225,240,.9)" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M96 110 L70 128 M106 76 L132 62 M94 48 L70 40" stroke="rgba(255,150,190,.75)" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg></div>`;

  function spr(ch, mood, motion){
    const dark = mood === 'h45' || mood === 'h70';
    const f = FACE[ch.id] || [50,42];
    let sp = '';
    if (mood !== 'orig') {
      for(let i = 0; i < 6; i++){
        sp += `<i style="left:${(10 + (i*37) % 78).toFixed(0)}%;top:${(8 + (i*53) % 72).toFixed(0)}%;animation-delay:${(i*0.47).toFixed(2)}s;animation-duration:${(2.4 + (i%3)*0.55).toFixed(2)}s"></i>`;
      }
    }
    return `<div class="sprbox m-${mood}" style="--fx:${f[0]}%;--fy:${f[1]}%"><span class="aura"></span><div class="sprmotion">` +
      (motion ? `<img class="ghost" src="${ch.img}" alt="" loading="lazy" draggable="false">` : '') +
      `<img src="${ch.img}" alt="${esc(ch.name)}" loading="lazy" draggable="false">` +
      (dark ? `<img class="darkimg" src="${ch.img}" alt="" loading="lazy" draggable="false">` : '') +
      `</div><span class="sparkles">${sp}</span>` +
      (mood === 'crack' ? CRACK_SVG : '') + (dark ? CRACK_SVG : '') + `</div>`;
  }

  /* ── depth / motion helpers ── */
  function rndGen(seed){
    let s = ((seed || 1) * 9301 + 49297) % 233280;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function particles(seed, mood){
    const rnd = rndGen(seed || 1);
    let html = '<div class="fx">';
    for(let i = 0; i < 4; i++){
      const sz = 18 + Math.round(rnd() * 28);
      html += `<i class="big" style="left:${(rnd()*92).toFixed(1)}%;top:${(34+rnd()*70).toFixed(1)}%;width:${sz}px;height:${sz}px;--dx:${Math.round((rnd()-.5)*90)}px;--dy:${-300-Math.round(rnd()*180)}px;animation-duration:${(2.2+rnd()*2.2).toFixed(2)}s;animation-delay:${(rnd()*3).toFixed(2)}s"></i>`;
    }
    for(let i = 0; i < 7; i++){
      const sz = 4 + Math.round(rnd() * 7);
      const kind = (mood === 'final' || mood === 'orig') ? ' petal' : '';
      html += `<i class="${kind}" style="left:${(rnd()*96).toFixed(1)}%;top:${(28+rnd()*72).toFixed(1)}%;width:${sz}px;height:${sz}px;--dx:${Math.round((rnd()-.5)*46)}px;--dy:${-220-Math.round(rnd()*120)}px;animation-duration:${(4.2+rnd()*3.5).toFixed(2)}s;animation-delay:${(rnd()*4).toFixed(2)}s"></i>`;
    }
    return html + '</div>';
  }
  const DEPTH = '<div class="dp dp-far"></div><div class="dp dp-near"></div>';
  function speedLayer(shot, kind){
    let h = '';
    if (shot === 'low') h += '<div class="speed"></div><div class="dash"></div>';
    else if (kind === 'vs') h += '<div class="speed s2"></div><div class="dash" style="top:58%"></div>';
    else if (kind === 'art') h += '<div class="speed s2" style="opacity:.32"></div>';
    return h;
  }

  /* ── round webtoon speech bubbles (v3: 더 둥글고 여유 있는 뾰족 폭발형) ── */
  function burstPts(){
    const pts = [], n = 14;
    for(let i = 0; i < n*2; i++){
      const a = Math.PI*2*i/(n*2) - Math.PI/2;
      const outer = i % 2 === 0;
      const jit = 1 + (((i*37) % 11) - 5) / 160;
      const rx = outer ? 100*jit : 91, ry = outer ? 50*jit : 45;
      pts.push((100 + Math.cos(a)*rx).toFixed(1) + ',' + (50 + Math.sin(a)*ry).toFixed(1));
    }
    return pts.join(' ');
  }
  const BURST = burstPts();

  function bubbleHTML(b, i, ctx){
    const k = b[0], who = b[1] || '', txt = b[2] || '';
    if (k === 'n') return '';
    const kk = ({ s:'say', x:'shout', t:'think', m:'mono' })[k] || 'say';
    const isProto = who && ctx.proto && (who === ctx.proto || who.indexOf(ctx.proto) === 0);
    let side = ctx.pside || 'l';
    if (!isProto) side = side === 'l' ? 'r' : 'l';
    if (!who) side = (i % 2) ? 'r' : 'l';
    const L = txt.length;
    let sz = L <= 12 ? ' sm' : (L >= 52 ? ' xl' : (L >= 32 ? ' lg' : ''));
    if (ctx.dense && !sz) sz = ' lg';
    const whoH = (who && !isProto) ? `<span class="who">${esc(who)}</span>` : '';
    if (kk === 'shout') {
      return `<div class="bub shout ${side}${sz}"><svg class="burst" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${BURST}"/></svg><span class="tx">${whoH}${esc(txt)}</span></div>`;
    }
    if (kk === 'think') {
      return `<div class="bub think ${side}${sz}">${whoH}${esc(txt)}<span class="trail"><i></i><i></i><i></i></span></div>`;
    }
    if (kk === 'mono') {
      return `<div class="bub mono ${side}${sz}">${whoH}${esc(txt)}</div>`;
    }
    return `<div class="bub say ${side}${sz}">${whoH}${esc(txt)}</div>`;
  }
  function bubbleLayer(ch, p, pside, bal){
    const real = (p.b || []).filter(b => b[0] !== 'n');
    if (!real.length) return '';
    const ctx = { proto: String(ch.name || '').replace(/\s*쿠키\s*$/, ''), pside: pside || 'l', dense: real.length >= 4 };
    const html = real.map((b, i) => bubbleHTML(b, i, ctx)).join('');
    return `<div class="bwrap bal-${bal || 'top'}${ctx.dense ? ' dense' : ''}${real.length === 1 ? ' single' : ''}">${html}</div>`;
  }
  function capHTML(txt){ return txt ? `<div class="cap">${esc(txt)}</div>` : ''; }
  function panelCap(p){
    const nars = (p.b || []).filter(b => b[0] === 'n').map(b => b[2]);
    return p.cap || nars.join(' / ') || null;
  }

  const seedRib = p => p.seed ? `<span class="seedrib">복선 조각</span>` : '';
  const BADGE = { orig:['orig','✨ 원래 모습 · 회상'], crack:['orig','🌘 균열 10%'], h45:['','🌗 침식 45%'], h70:['','🌘 침식 70%'], dark:['dark','🔥 완전 흑화 100%'], final:['final','❄ 흑화 정착 100%'] };
  const moodBadge = m => { const b = BADGE[m] || BADGE.crack; return `<span class="moodbadge ${b[0]}">${b[1]}</span>`; };
  const sfxOv = p => p.sfx ? `<div class="sfx-ov">${esc(p.sfx)}</div>` : '';

  /* ───────────── v3: 3-stage skill activation sequence (charge → fire → impact) ───────────── */
  const SK_KINDS = {
    moon: { rgb:'255,95,162', cx:'50%', cy:'54%', shapes:['spl','spl','spl','fth'],
      glyph:'<path d="M119 70 A32 32 0 1 0 119 130 A26 26 0 1 1 119 70 Z"/><circle cx="112" cy="86" r="2.2" fill="currentColor" stroke="none"/><circle cx="106" cy="102" r="1.5" fill="currentColor" stroke="none"/>',
      beam:`<path class="bwide" d="M 40 640 C 82 430 205 255 372 118" pathLength="100" style="--bo:.42"/><path class="bfine" d="M 40 640 C 82 430 205 255 372 118" pathLength="100"/><path class="bwide" d="M 24 706 C 118 566 132 408 212 304 A 232 232 0 0 1 386 238" pathLength="100" style="--bo:.32"/><path class="bfine" d="M 78 742 C 168 610 172 474 252 352" pathLength="100" style="--bo:.7"/>` },
    wind: { rgb:'199,125,255', cx:'50%', cy:'47%', shapes:['fth','fth','spl'],
      glyph:'<path d="M100 64 L126 100 L100 136 L74 100 Z"/><path d="M100 76 L100 124 M88 92 L100 104 L112 92"/>',
      beam:`<path class="bwide" d="M 148 706 L 330 138" pathLength="100" style="--bo:.44"/><path class="bfine" d="M 148 706 L 330 138" pathLength="100"/><path class="bchef" d="M 296 258 L 336 126 L 355 254" pathLength="100"/><path class="bwide" d="M 52 520 C 136 524 200 566 240 646" pathLength="100" style="--bo:.34"/><path class="bwide" d="M 112 356 C 196 400 250 462 272 548" pathLength="100" style="--bo:.3"/><path class="bfine" d="M 286 232 L 350 112" pathLength="100" style="--bo:.65"/>` },
    sea: { rgb:'66,227,224', cx:'50%', cy:'52%', shapes:['bub','bub','spl'],
      glyph:'<path d="M100 100 m-26 0 a26 26 0 1 1 26 26 a18 18 0 1 0 -18 -18 a9 9 0 1 1 9 9"/>',
      beam:`<path class="bwide" d="M -24 716 C 78 610 142 700 222 598 S 342 458 424 292" pathLength="100" style="--bo:.44"/><path class="bfine" d="M -24 674 C 78 568 142 658 222 556 S 342 416 424 250" pathLength="100"/><path class="bwide" d="M 12 796 C 116 688 182 768 262 664 S 366 524 430 392" pathLength="100" style="--bo:.34"/><path class="bchef" d="M 195 560 m -72 0 a 72 72 0 1 1 72 72 a 52 52 0 1 0 -52 -52" pathLength="100"/>` },
    fire: { rgb:'86,168,255', cx:'50%', cy:'52%', shapes:['spl','spl','spl'],
      glyph:'<path d="M100 66 C 122 88 128 108 118 122 C 110 134 90 134 82 122 C 72 108 78 88 100 66 Z"/><path d="M100 98 C 110 108 110 118 100 126 C 92 118 92 108 100 98 Z"/>',
      beam:`<path class="bfill" d="M 195 806 C 78 646 68 432 150 196 C 172 318 200 298 220 112 C 322 336 342 602 232 806 Z"/><path class="bfine" d="M 195 786 C 150 622 170 442 220 176" pathLength="100"/><path class="bfine" d="M 118 726 C 88 562 128 420 160 292" pathLength="100" style="--bo:.75"/><path class="bfine" d="M 282 736 C 322 582 292 440 250 292" pathLength="100" style="--bo:.75"/><path class="bwide" d="M 188 800 C 70 640 60 425 144 188" pathLength="100" style="--bo:.35"/>` },
    frost: { rgb:'185,162,255', cx:'50%', cy:'46%', shapes:['spl','fth','spl'],
      glyph:'<path d="M100 68 V132 M72 84 L128 116 M128 84 L72 116"/><path d="M100 78 L90 88 M100 78 L110 88 M100 122 L90 112 M100 122 L110 112"/>',
      beam:`<path class="bfine" d="M 195 618 L 68 136" pathLength="100"/><path class="bfine" d="M 197 618 L 200 56" pathLength="100"/><path class="bfine" d="M 199 618 L 332 126" pathLength="100"/><path class="bwide" d="M 195 618 L 68 136" pathLength="100" style="--bo:.35"/><path class="bwide" d="M 197 618 L 200 56" pathLength="100" style="--bo:.35"/><path class="bwide" d="M 199 618 L 332 126" pathLength="100" style="--bo:.35"/><path class="bchef" d="M 54 118 L 68 136 L 86 116 M 186 40 L 200 56 L 216 38 M 316 108 L 332 126 L 350 106" pathLength="100"/>` },
    thunder: { rgb:'255,211,91', cx:'50%', cy:'48%', shapes:['spl','spl','spl'],
      glyph:'<path d="M110 62 L84 104 L102 104 L90 138 L120 94 L101 94 Z"/>',
      beam:`<path class="bwide" d="M 304 0 L 232 200 L 292 242 L 170 432 L 242 472 L 108 806" pathLength="100" style="--bo:.42"/><path class="bfine" d="M 304 0 L 232 200 L 292 242 L 170 432 L 242 472 L 108 806" pathLength="100"/><path class="bfine" d="M 292 242 L 362 332 L 342 362 L 402 472" pathLength="100" style="--bo:.8"/><path class="bfine" d="M 170 432 L 90 482 L 100 522 L 28 614" pathLength="100" style="--bo:.8"/><path class="bchef" d="M 54 0 L 8 120 L 44 130 L 0 240" pathLength="100" style="--bo:.7"/>` },
    tree: { rgb:'240,190,89', cx:'50%', cy:'63%', shapes:['spl','fth','spl'],
      glyph:'<path d="M100 136 V92 M100 108 L76 82 M100 100 L126 78 M100 92 V66"/><path d="M76 82 L68 68 M126 78 L136 64"/>',
      beam:`<path class="bwide" d="M 195 846 C 190 662 142 560 60 418" pathLength="100" style="--bo:.42"/><path class="bwide" d="M 195 846 C 202 662 262 542 342 378" pathLength="100" style="--bo:.42"/><path class="bfine" d="M 195 846 C 195 662 195 482 195 196" pathLength="100"/><path class="bfine" d="M 195 846 C 120 702 90 622 30 560" pathLength="100" style="--bo:.75"/><path class="bfine" d="M 195 846 C 270 702 310 642 372 580" pathLength="100" style="--bo:.75"/><path class="bchef" d="M 195 500 L 150 448 M 195 430 L 246 372 M 195 360 L 150 312" pathLength="100"/>` }
  };

  function runeSVG(d){
    let ticks = '', dots = '';
    for(let i = 0; i < 24; i++){
      const a = i * 15 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      if (i % 2 === 0) ticks += `M${(100+c*98).toFixed(1)} ${(100+s*98).toFixed(1)} L${(100+c*88).toFixed(1)} ${(100+s*88).toFixed(1)} `;
      if (i % 6 === 0) dots += `<circle cx="${(100+c*80).toFixed(1)}" cy="${(100+s*80).toFixed(1)}" r="3.4" fill="currentColor" stroke="none"/>`;
    }
    return `<svg viewBox="0 0 200 200" aria-hidden="true">` +
      `<circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 5" opacity=".9"/>` +
      `<circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".85"/>` +
      `<path d="${ticks.trim()}" fill="none" stroke="currentColor" stroke-width="1.6"/>` +
      `<circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="9 4" opacity=".8"/>` +
      `<polygon points="100,22 167,140 33,140" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".75"/>` +
      `<polygon points="100,178 33,60 167,60" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".75"/>` +
      `<circle cx="100" cy="100" r="42" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".9"/>` +
      `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d.glyph}</g>` + dots + `</svg>`;
  }
  function skCharge(d, seed){
    const rnd = rndGen(seed || 1);
    let motes = '';
    for(let i = 0; i < 16; i++){
      const a = (i/16)*Math.PI*2 + rnd()*0.4;
      const dist = 110 + rnd()*210;
      const dx = Math.round(Math.cos(a)*dist), dy = Math.round(Math.sin(a)*dist);
      const sz = 4 + Math.round(rnd()*8);
      const dur = (1.1 + rnd()*1.1).toFixed(2), dl = (rnd()*1.6).toFixed(2);
      motes += `<i style="--dx:${dx}px;--dy:${dy}px;width:${sz}px;height:${sz}px;--dur:${dur}s;animation-delay:${dl}s"></i>`;
    }
    return `<div class="skrune rA">${runeSVG(d)}</div><div class="skrune rB">${runeSVG(d)}</div>` +
      `<div class="skfocus"></div><div class="skimp c1"></div><div class="skimp c2"></div>` +
      `<div class="skmotes">${motes}</div><div class="skcore"></div><div class="skvign"></div>`;
  }
  function skFire(d){
    return `<div class="skflash"></div><svg class="skbeam" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d.beam}</svg>` +
      `<div class="skstreak"></div><div class="skstreak s2"></div><div class="skvign"></div>`;
  }
  function skImpact(d, seed){
    const rnd = rndGen(seed || 3);
    let sh = '';
    const shapes = d.shapes || ['spl','spl','spl'];
    for(let i = 0; i < 28; i++){
      const a = (i/28)*Math.PI*2 + rnd()*0.5;
      const dist = 100 + rnd()*230;
      const dx = Math.round(Math.cos(a)*dist), dy = Math.round(Math.sin(a)*dist);
      const sz = 5 + Math.round(rnd()*11);
      const rot = Math.round((rnd()-0.5)*720);
      const dur = (1.1 + rnd()*1.0).toFixed(2), dl = (rnd()*0.7).toFixed(2);
      sh += `<i class="${shapes[i % shapes.length]}" style="--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;width:${sz}px;height:${sz}px;animation-duration:${dur}s;animation-delay:${dl}s"></i>`;
    }
    return `<i class="skring r1"></i><i class="skring r2"></i><i class="skring r3"></i><i class="skring r4"></i>` +
      `<div class="skshards">${sh}</div><div class="skdust"></div><div class="skflash b"></div><div class="skvign"></div>`;
  }
  function skHTML(p, idx){
    const kind = p.kind || 'moon';
    const d = SK_KINDS[kind] || SK_KINDS.moon;
    const f = p.frames || {};
    const steps = p.steps || ['기 모으기', '발사', '여파'];
    const sfx = p.sfx || [];
    const seed = (idx + 1) * 37 + 11;
    return `<div class="skinner">` +
      `<div class="skframes">` +
        `<div class="skframe f1"><div class="skfimg" style="background-image:url('img/pose/${f.charge}.webp')"></div></div>` +
        `<div class="skframe f2"><div class="skfimg" style="background-image:url('img/pose/${f.fire}.webp')"></div></div>` +
        `<div class="skframe f3"><div class="skfimg" style="background-image:url('img/pose/${f.impact}.webp')"></div></div>` +
      `</div>` +
      `<div class="skfx skfx1">${skCharge(d, seed)}</div>` +
      `<div class="skfx skfx2">${skFire(d)}</div>` +
      `<div class="skfx skfx3">${skImpact(d, seed)}</div>` +
      `<div class="skshade"></div>` +
    `</div>` +
    `<div class="skhud">` +
      `<div class="skbadge"><em>✦</em><b>${esc(p.name || '')}</b><span>${esc(p.by || '')}</span></div>` +
      `<div class="sksteps"><i class="st1">① ${esc(steps[0])}</i><i class="st2">② ${esc(steps[1])}</i><i class="st3">③ ${esc(steps[2])}</i></div>` +
    `</div>` +
    `<div class="sktap">탭하면 다시 발사 ↻</div>` +
    (sfx[0] ? `<div class="sfx-ov sksfx s1">${esc(sfx[0])}</div>` : '') +
    (sfx[1] ? `<div class="sfx-ov sksfx s2">${esc(sfx[1])}</div>` : '') +
    (sfx[2] ? `<div class="sfx-ov sksfx s3">${esc(sfx[2])}</div>` : '') +
    `<div class="skvign fixed"></div>`;
  }

  function panelHTML(ch, ep, p, idx){
    const no = ep.no, st = 's' + no, dm = MOODS[no-1];
    const bgOf = k => kvUrl(!k || k === 'own' ? ch.kv : k);
    const mood = p.mood || dm;
    const cap = panelCap(p);
    const hascap = cap ? ' hascap' : '';
    switch(p.t){
      case 'cover': {
        const covMood = dm;
        return `<section class="p cover ${st}"><div class="pbg" style="background-image:url('${bgOf(ep.kv)}')"></div>` +
          `<div class="shade"></div><div class="cov-sp"><div class="sprbox m-${covMood}"><img src="${ch.img}" alt="${esc(ch.name)}" draggable="false"></div></div>` +
          `<div class="cov-tx"><span class="ep-tag">제${no}화 · ${esc(ep.tag)}</span><h1>${esc(ep.title)}</h1>` +
          `<p class="csub">${esc(ep.sub)}</p>` +
          `<div class="inc-pill">변화 단계 <b>${STAGES[no-1]}</b><span class="mini"><i style="width:${ep.inc[0]}%"></i></span>침식도 <b>${ep.inc[0]}%</b></div></div></section>`;
      }
      case 'kv': {
        return `<section class="p kv far ${st} ${p.bright ? 'bright' : ''} pos-${p.pos||'c'}${hascap}" style="--z:${p.zoom||1.04}">` +
          `<div class="pbg" style="background-image:url('${bgOf(p.bg)}')"></div>` + DEPTH + `<div class="shade"></div>` + particles(idx * 31 + no * 7, dm) +
          capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'ch': {
        const shot = p.shot || 'full', pose = p.pose || 'c';
        const dl = (mood === 'dark' || mood === 'h70' || mood === 'h45') ? ' darklines' : '';
        const bg = bgOf(mood === 'orig' ? ch.mem : ch.kv);
        const motion = shot === 'low';
        return `<section class="p ch ${st} mood-${mood} pose-${pose} shot-${shot}${p.flip ? ' mir' : ''}${dl}${hascap}">` +
          `<div class="pbg" style="background-image:url('${bg}')"></div>` + DEPTH + `<div class="shade"></div><div class="lines"></div>` +
          moodBadge(mood) + `<div class="spr">${spr(ch, mood, motion)}</div>` + speedLayer(shot) + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, pose === 'r' ? 'r' : 'l', p.bal) + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'diag': {
        const pose = p.pose || (p.flip ? 'l' : 'r');
        const bg = bgOf(p.bg);
        const shot = p.shot || 'full';
        return `<section class="p diag ${st} mood-${mood} pose-${pose} shot-${shot} ${p.flip ? 'flip' : ''} ${p.bright ? 'bright' : ''}${hascap}">` + moodBadge(mood) +
          `<div class="dgkv" style="background-image:url('${bg}');background-position:center ${p.pos === 'bot' ? '78%' : p.pos === 'top' ? '20%' : '50%'}"></div>` +
          `<div class="dgline"></div>` + DEPTH + `<div class="spr">${spr(ch, mood, shot === 'low')}</div><div class="shade"></div>` + speedLayer(shot) + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, pose, p.bal) + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'tk': {
        const bg = p.bg ? bgOf(p.bg) : bgOf(p.tone === 'bright' ? ch.mem : ch.kv);
        const tmood = p.mood || (p.tone === 'bright' ? 'orig' : dm);
        const shot = p.shot || 'full', pose = p.pose || 'l';
        return `<section class="p tk ${st} mood-${tmood} tone-${p.tone || 'dark'} pose-${pose} shot-${shot}${p.flip ? ' mir' : ''}${hascap}">` +
          `<div class="pbg" style="background-image:url('${bg}')"></div><div class="shade"></div><div class="tint"></div>` + DEPTH +
          moodBadge(tmood) + `<div class="spr">${spr(ch, tmood, shot === 'low')}</div>` + speedLayer(shot) + particles(idx * 31 + no * 7, tmood) +
          bubbleLayer(ch, p, pose === 'r' ? 'r' : 'l', p.bal) + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'art': {
        const pose = p.flip ? 'r' : 'l';
        return `<section class="p art ${st} mood-${mood}${p.flip ? ' mir' : ''}${hascap}">` + moodBadge(mood) +
          `<div class="artwrap"><div class="artbg" style="background-image:url('img/pose/${p.img}.webp')"></div></div>` +
          `<div class="artglow"></div><div class="artsweep"></div><div class="shade"></div>` + DEPTH + speedLayer('full', 'art') + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'bot') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'tac': {
        return `<section class="p tac ${st} mood-${mood}${hascap}">` + moodBadge(mood) +
          `<div class="tacwrap"><div class="tacbg" style="background-image:url('img/plan/${p.img}.webp')"></div></div>` +
          `<div class="tacglow"></div><div class="tacgrid"></div>` + DEPTH + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'top') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'hero': {
        const badge = p.badge ? `<div class="heroBadge"><em>✦</em><b>${esc(p.badge[0])}</b><span>${esc(p.badge[1])}</span></div>` : '';
        return `<section class="p herocut ${st} mood-${mood} hanim-${p.anim || 'lunge'}${hascap}">` + moodBadge(mood) + badge +
          `<div class="herowrap"><div class="herobg" style="background-image:url('img/hero/${p.img}.webp')"></div></div>` +
          `<div class="herogleam"></div><div class="heroimpact"></div><div class="shade"></div>` + DEPTH + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'top') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'assault': {
        return `<section class="p assault ${st} mood-${mood}${hascap}">` + moodBadge(mood) +
          `<div class="aswrap"><div class="asbg" style="background-image:url('img/assault/${p.img}.webp')"></div></div>` +
          `<div class="asrays"></div><div class="asaura"></div><div class="asbeams"></div><div class="shade"></div>` + DEPTH + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'top') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'cut': {
        return `<section class="p cutc ${st} mood-${mood} canim-${p.anim || 'drift'}${hascap}">` + moodBadge(mood) +
          `<div class="cutwrap"><div class="cutbg" style="background-image:url('img/cut/${p.img}.webp')"></div></div>` +
          `<div class="cutveil"></div><div class="shade"></div>` + DEPTH + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'top') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'sk': {
        const d = SK_KINDS[p.kind] || SK_KINDS.moon;
        return `<section class="p sk sk-${p.kind || 'moon'} ${st} mood-${mood}${hascap}" style="--sk-rgb:${d.rgb};--cx:${d.cx};--cy:${d.cy}">` + moodBadge(mood) +
          skHTML(p, idx) +
          bubbleLayer(ch, p, 'l', p.bal || 'bot') + capHTML(cap) + seedRib(p) + `</section>`;
      }
      case 'sx': {
        return `<section class="p sx ${st}">` +
          `<div class="sxbg" style="background-image:url('${bgOf(p.bg)}')"></div>` +
          `<div class="big">${esc(p.text)}</div>` + (p.sub ? `<div class="ssub">${esc(p.sub)}</div>` : '') + seedRib(p) + `</section>`;
      }
      case 'vs': {
        const pose = p.pose || (p.flip ? 'l' : 'r');
        const bg = bgOf(p.bg);
        const shot = p.shot || 'full';
        return `<section class="p vs ${st} mood-${mood} pose-${pose} shot-${shot} ${p.flip ? 'flip' : ''}${hascap}">` + moodBadge(mood) +
          `<div class="vkv" style="background-image:url('${bg}')"></div><div class="vline"></div>` + DEPTH +
          `<div class="spr">${spr(ch, mood, true)}</div><div class="shade"></div>` + speedLayer(shot, 'vs') + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, pose, p.bal) + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'end': {
        const lines = (p.lines || []).map(l => `<div class="el">${esc(l)}</div>`).join('');
        return `<section class="p end ${st}">${lines}${p.hint ? `<div class="eh">${esc(p.hint)}</div>` : ''}${seedRib(p)}</section>`;
      }
    }
    return '';
  }

  /* ───────────── Home ───────────── */
  function renderHome(){
    const done = DW.reduce((a, c) => a + readCount(c), 0);
    const next = firstUnread();
    const cards = DW.map(ch => {
      const rc = readCount(ch);
      return `<a class="ccard" href="#/c/${ch.id}" style="${themeVars(ch)};--c1:${ch.bg1};--c2:${ch.bg2};--c3:${ch.accent}">` +
        `<div class="art"><span class="cnum">${ch.num}</span>${spr(ch, 'final')}</div>` +
        `<div class="cbody"><b>${esc(ch.name)}</b><i>${esc(ch.skin)}</i>` +
        `<div class="dots">${ch.eps.map(e => `<i class="${isRead(ch.id, e.no)?'on':''}"></i>`).join('')}</div></div></a>`;
    }).join('');
    view.innerHTML = `<div class="wrap">\n      <section class="hero">\n        <div class="hbg" style="background-image:url('img/kv/kv08.webp')"></div>\n        <div class="htx">\n          <div class="kicker">DARK LEGENDARY CHRONICLE</div>\n          <h1>흑화 레전더리</h1>\n          <p>어둠에 물든 일곱 레전더리의 연대기.<br>어떻게 타락했고, 누가 막아섰으며, 누구와 싸웠는가.</p>\n          <div class="stats"><span class="pill">📖 전 7장 · 35화</span><span class="pill">📱 세로 스크롤 웹툰</span><span class="pill">🔥 완독 ${done}/35</span></div>\n          <div style="display:flex;gap:9px;margin-top:15px">\n            ${next ? `<a class="btn-main" href="#/r/${next[0]}/${next[1]}">${done ? '이어보기' : '1화부터 보기'} ▸</a>` : `<span class="pill">🏆 35화 완독!</span>`}\n          </div>\n        </div>\n      </section>\n      <div class="sect-h"><h2>캐릭터별 5화 아크</h2><span>균열 → 흑화 → 저지 → 격돌 → 결말</span></div>\n      <div class="cgrid">${cards}</div>\n      <p style="text-align:center;font-size:11px;color:#7d7592;margin:24px 0 6px">쿠키런: 킹덤 팬메이드 · 흑화 레전더리 연대기</p>\n    </div>`;
    topTitle.innerHTML = '흑화 레전더리<small>어둠의 연대기 · 35화</small>';
    btnPrev.disabled = true; btnNext.disabled = true;
    window.scrollTo(0, 0);
    document.querySelector('#prog').style.opacity = '1';
    progI.style.width = '0%';
  }

  /* ───────────── Character page ───────────── */
  function renderChar(id){
    const ch = byId[id]; if(!ch) return renderHome();
    const rc = readCount(ch);
    const rows = ch.eps.map(e => {
      const rd = isRead(id, e.no);
      return `<a class="eprow ${rd?'read':''}" href="#/r/${id}/${e.no}" style="${themeVars(ch)}">` +
        `<div class="eno">${e.no}<small>화</small></div>` +
        `<div class="emid"><span class="etag">${esc(e.tag)}</span>` +
        `<span class="etitle">${esc(e.title)}</span><span class="esub">${esc(e.sub)}</span></div>` +
        `<div class="eright"><span class="incmini">침식 ${e.inc[1]}%</span><span class="rd">${rd?'✓ 완독':'○'}</span></div></a>`;
    }).join('');
    view.innerHTML = `<div class="wrap" style="${themeVars(ch)}">\n      <section class="chero">\n        <div class="bg" style="background-image:url('img/kv/${ch.kv}.webp')"></div>\n        <div class="sp">${spr(ch, 'final')}</div>\n        <div class="tx"><div class="num">제${ch.num}장</div><h1>${esc(ch.name)}</h1><span class="skin">${esc(ch.skin)}</span>\n        <p>완독 ${rc}/5 · 침식도 10% → 100%</p></div>\n      </section>\n      <div class="origbox">\n        <h3>✨ 원래의 쿠키 — 흑화 전</h3>\n        <p><b>${esc(ch.origTitle)}</b><br>${esc(ch.origDesc)}</p>\n        <div class="rel">🤝 <b>${esc(ch.origWho)}</b> — ${esc(ch.origRel)}</div>\n      </div>\n      <div class="eplist">${rows}</div>\n      <div style="display:flex;gap:9px;margin-bottom:26px">\n        <a class="btn-main" href="#/r/${id}/1">1화부터 읽기 ▸</a>\n        <a class="btn-ghost" href="#/">목차로</a>\n      </div>\n    </div>`;
    topTitle.innerHTML = `${esc(ch.name)}<small>${esc(ch.skin)} · 5화</small>`;
    btnPrev.disabled = true; btnNext.disabled = true;
    window.scrollTo(0, 0);
    progI.style.width = '0%';
  }

  /* ───────────── Reader ───────────── */
  function renderReader(id, no){
    const ch = byId[id]; if(!ch) return renderHome();
    const ep = ch.eps[no - 1]; if(!ep) return renderChar(id);
    const nb = neighbors(id, no);
    markRead(id, no);

    const cover = `<section class="p cover s${no}"><div class="pbg" style="background-image:url('img/kv/${ep.kv}.webp')"></div><div class="shade"></div>` +
      `<div class="cov-sp"><div class="sprbox m-${MOODS[no-1]}"><img src="${ch.img}" alt="${esc(ch.name)}" draggable="false"></div></div><div class="cov-tx"><span class="ep-tag">제${no}화 · ${esc(ep.tag)}</span><h1>${esc(ep.title)}</h1>` +
      `<p class="csub">${esc(ep.sub)}</p><div class="inc-pill">변화 단계 <b>${STAGES[no-1]}</b><span class="mini"><i style="width:${ep.inc[0]}%"></i></span>침식도 <b>${ep.inc[0]}%</b></div></div></section>`;
    const panels = [cover].concat(ep.panels.map((p, i) => panelHTML(ch, ep, p, i)));

    const footBits = [];
    if (ep.seed) footBits.push(`<div class="fcard seed"><div class="fk">◆ 복선 조각 · 이 화에서 심은 것</div><h4>${ep.seed[0]} ${esc(ep.seed[1])}</h4><p>${esc(ep.seed[2])}</p></div>`);
    if (ep.pay) footBits.push(`<div class="fcard pay"><div class="fk">↩ 회수된 복선 · 앞 화에서 이어짐</div><h4>${ep.pay[0]} ${esc(ep.pay[1])}</h4><p>${esc(ep.pay[2])}</p></div>`);
    footBits.push(`<div class="fcard"><div class="fk">🔥 변화 단계 · 침식도</div><div class="incbox" style="margin-top:8px"><span style="font-size:10.5px;font-weight:900;color:var(--accl);min-width:76px">${STAGES[no-1]}</span><span class="bar"><i style="width:${ep.inc[1]}%"></i></span><span style="font-size:11px;font-weight:900">${ep.inc[1]}%</span></div></div>`);

    view.innerHTML = `<div class="reader" data-char="${id}" style="${themeVars(ch)}">\n      <div id="gauge"><span class="gstage" id="gStage">${STAGES[no-1]}</span><span class="gbar"><i id="gFill"></i></span><span class="gval" id="gVal">침식도 ${ep.inc[0]}%</span></div>\n      <div class="strip" id="strip">${panels.join('')}</div>\n      <div class="epfoot">${footBits.join('')}\n        <div class="fnav">\n          ${nb.next ? `<a class="btn-main" href="#/r/${nb.next[0]}/${nb.next[1]}">다음 화 ▸ <span style="font-weight:700;font-size:12px;opacity:.8">${esc(byId[nb.next[0]].eps[nb.next[1]-1].tag)}</span></a>` : `<a class="btn-main" href="#/">처음으로 ▸</a>`}\n          <a class="btn-ghost" href="#/c/${id}">목차</a>\n        </div>\n        <p style="text-align:center;font-size:11px;color:#7d7592;margin:16px 0 0">${esc(ch.name)} · 제${no}화 ${esc(ep.tag)} — 끝</p>\n      </div>\n    </div>`;

    topTitle.innerHTML = `${esc(ch.name)} · ${no}화<small>${esc(ep.tag)} · 침식도 ${ep.inc[1]}%</small>`;
    btnPrev.disabled = !nb.prev; btnNext.disabled = !nb.next;
    btnPrev.onclick = () => nb.prev && (location.hash = `#/r/${nb.prev[0]}/${nb.prev[1]}`);
    btnNext.onclick = () => nb.next && (location.hash = `#/r/${nb.next[0]}/${nb.next[1]}`);

    window.scrollTo(0, 0);
    requestAnimationFrame(() => setupReader(ep));
  }

  function setupReader(ep){
    const strip = document.getElementById('strip');
    if (io) io.disconnect();
    const ps = Array.from(strip.querySelectorAll('.p'));
    const kick = el => {
      el.classList.add('on');
      if (el.classList.contains('sk')) el.classList.add('go');
    };
    io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting){ kick(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.03 });
    ps.forEach(p => io.observe(p));
    setTimeout(() => { ps.slice(0, 2).forEach(kick); }, 60);

    // skill sequence: tap to replay / fire again
    ps.forEach(p => {
      if (!p.classList.contains('sk')) return;
      p.addEventListener('click', () => {
        p.classList.remove('go');
        void p.offsetWidth;
        p.classList.add('go');
      });
    });

    const gFill = document.getElementById('gFill');
    const gVal = document.getElementById('gVal');
    const from = ep.inc[0], to = ep.inc[1];
    const upd = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
      progI.style.width = (p * 100).toFixed(1) + '%';
      const v = from + (to - from) * p;
      gFill.style.width = v.toFixed(1) + '%';
      gVal.textContent = `침식도 ${Math.round(v)}%`;
      // scroll parallax: set --py (-1..1) on panels near viewport
      const vh = window.innerHeight;
      ps.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -140 || r.top > vh + 140) return;
        const py = Math.max(-1.2, Math.min(1.2, (r.top + r.height / 2 - vh / 2) / vh));
        el.style.setProperty('--py', py.toFixed(3));
      });
    };
    if (onScroll) window.removeEventListener('scroll', onScroll);
    onScroll = upd;
    window.addEventListener('scroll', onScroll, { passive: true });
    upd();
  }

  /* ───────────── Router ───────────── */
  function route(){
    if (io) { io.disconnect(); io = null; }
    if (onScroll) { window.removeEventListener('scroll', onScroll); onScroll = null; }
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    if (parts[0] === 'c' && parts[1]) renderChar(parts[1]);
    else if (parts[0] === 'r' && parts[1] && parts[2]) renderReader(parts[1], parseInt(parts[2], 10) || 1);
    else renderHome();
    document.getElementById('top').style.display = '';
    btnLib.onclick = () => { location.hash = '#/'; };
  }
  window.addEventListener('hashchange', route);
  route();
})();
