/* 흑화 레전더리 — 세로 스크롤 웹툰 reader (v2: 동그란 말풍선 · 그림 중심 · 카메라 구도) */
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
  function themeVars(ch){ return `--acc:${ch.accent};--acc-rgb:${hexRgb(ch.accent).join(',')};--accl:${lighten(ch.accent,.55)};--bg1:${ch.bg1};--bg2:${ch.bg2};--acc2:${ch.accent2}`; }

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
    return `<div class="sprbox m-${mood}" style="--fx:${f[0]}%;--fy:${f[1]}%"><span class="aura"></span>` +
      (motion ? `<img class="ghost" src="${ch.img}" alt="" loading="lazy" draggable="false">` : '') +
      `<img src="${ch.img}" alt="${esc(ch.name)}" loading="lazy" draggable="false">` +
      (dark ? `<img class="darkimg" src="${ch.img}" alt="" loading="lazy" draggable="false">` : '') +
      (mood === 'crack' ? CRACK_SVG : '') + (dark ? CRACK_SVG : '') + `</div>`;
  }

  /* ── depth / motion helpers ── */
  function particles(seed, mood){
    let s = (seed * 9301 + 49297) % 233280;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    let html = '<div class="fx">';
    for(let i = 0; i < 3; i++){
      const sz = 16 + Math.round(rnd() * 26);
      html += `<i class="big" style="left:${(rnd()*92).toFixed(1)}%;top:${(38+rnd()*68).toFixed(1)}%;width:${sz}px;height:${sz}px;--dx:${Math.round((rnd()-.5)*90)}px;--dy:${-300-Math.round(rnd()*180)}px;animation-duration:${(2.2+rnd()*2.2).toFixed(2)}s;animation-delay:${(rnd()*3).toFixed(2)}s"></i>`;
    }
    for(let i = 0; i < 6; i++){
      const sz = 4 + Math.round(rnd() * 7);
      const kind = (mood === 'final' || mood === 'orig') ? ' petal' : '';
      html += `<i class="${kind}" style="left:${(rnd()*96).toFixed(1)}%;top:${(30+rnd()*72).toFixed(1)}%;width:${sz}px;height:${sz}px;--dx:${Math.round((rnd()-.5)*40)}px;--dy:${-220-Math.round(rnd()*120)}px;animation-duration:${(4.5+rnd()*3.5).toFixed(2)}s;animation-delay:${(rnd()*4).toFixed(2)}s"></i>`;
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

  /* ── round webtoon speech bubbles ── */
  function burstPts(){
    const pts = [], n = 14;
    for(let i = 0; i < n*2; i++){
      const a = Math.PI*2*i/(n*2) - Math.PI/2;
      const outer = i % 2 === 0;
      const jit = 1 + (((i*37) % 11) - 5) / 42;
      const rx = outer ? 96*jit : 82, ry = outer ? 47*jit : 39;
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
          `<div class="artbg" style="background-image:url('img/pose/${p.img}.webp')"></div><div class="shade"></div>` + DEPTH + speedLayer('full', 'art') + particles(idx * 31 + no * 7, mood) +
          bubbleLayer(ch, p, 'l', p.bal || 'bot') + capHTML(cap) + sfxOv(p) + seedRib(p) + `</section>`;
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
      return `<a class="ccard" href="#/c/${ch.id}" style="--c1:${ch.bg1};--c2:${ch.bg2};--c3:${ch.accent}">` +
        `<div class="art"><span class="cnum">${ch.num}</span>${spr(ch, 'final')}</div>` +
        `<div class="cbody"><b>${esc(ch.name)}</b><i>${esc(ch.skin)}</i>` +
        `<div class="dots">${ch.eps.map(e => `<i class="${isRead(ch.id, e.no)?'on':''}"></i>`).join('')}</div></div></a>`;
    }).join('');
    view.innerHTML = `<div class="wrap">
      <section class="hero">
        <div class="hbg" style="background-image:url('img/kv/kv08.webp')"></div>
        <div class="htx">
          <div class="kicker">DARK LEGENDARY CHRONICLE</div>
          <h1>흑화 레전더리</h1>
          <p>어둠에 물든 일곱 레전더리의 연대기.<br>어떻게 타락했고, 누가 막아섰으며, 누구와 싸웠는가.</p>
          <div class="stats"><span class="pill">📖 전 7장 · 35화</span><span class="pill">📱 세로 스크롤 웹툰</span><span class="pill">🔥 완독 ${done}/35</span></div>
          <div style="display:flex;gap:9px;margin-top:15px">
            ${next ? `<a class="btn-main" href="#/r/${next[0]}/${next[1]}">${done ? '이어보기' : '1화부터 보기'} ▸</a>` : `<span class="pill">🏆 35화 완독!</span>`}
          </div>
        </div>
      </section>
      <div class="sect-h"><h2>캐릭터별 5화 아크</h2><span>균열 → 흑화 → 저지 → 격돌 → 결말</span></div>
      <div class="cgrid">${cards}</div>
      <p style="text-align:center;font-size:11px;color:#7d7592;margin:24px 0 6px">쿠키런: 킹덤 팬메이드 · 흑화 레전더리 연대기</p>
    </div>`;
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
    view.innerHTML = `<div class="wrap" style="${themeVars(ch)}">
      <section class="chero">
        <div class="bg" style="background-image:url('img/kv/${ch.kv}.webp')"></div>
        <div class="sp">${spr(ch, 'final')}</div>
        <div class="tx"><div class="num">제${ch.num}장</div><h1>${esc(ch.name)}</h1><span class="skin">${esc(ch.skin)}</span>
        <p>완독 ${rc}/5 · 침식도 10% → 100%</p></div>
      </section>
      <div class="origbox">
        <h3>✨ 원래의 쿠키 — 흑화 전</h3>
        <p><b>${esc(ch.origTitle)}</b><br>${esc(ch.origDesc)}</p>
        <div class="rel">🤝 <b>${esc(ch.origWho)}</b> — ${esc(ch.origRel)}</div>
      </div>
      <div class="eplist">${rows}</div>
      <div style="display:flex;gap:9px;margin-bottom:26px">
        <a class="btn-main" href="#/r/${id}/1">1화부터 읽기 ▸</a>
        <a class="btn-ghost" href="#/">목차로</a>
      </div>
    </div>`;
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

    view.innerHTML = `<div class="reader" style="${themeVars(ch)}">
      <div id="gauge"><span class="gstage" id="gStage">${STAGES[no-1]}</span><span class="gbar"><i id="gFill"></i></span><span class="gval" id="gVal">침식도 ${ep.inc[0]}%</span></div>
      <div class="strip" id="strip">${panels.join('')}</div>
      <div class="epfoot">${footBits.join('')}
        <div class="fnav">
          ${nb.next ? `<a class="btn-main" href="#/r/${nb.next[0]}/${nb.next[1]}">다음 화 ▸ <span style="font-weight:700;font-size:12px;opacity:.8">${esc(byId[nb.next[0]].eps[nb.next[1]-1].tag)}</span></a>` : `<a class="btn-main" href="#/">처음으로 ▸</a>`}
          <a class="btn-ghost" href="#/c/${id}">목차</a>
        </div>
        <p style="text-align:center;font-size:11px;color:#7d7592;margin:16px 0 0">${esc(ch.name)} · 제${no}화 ${esc(ep.tag)} — 끝</p>
      </div>
    </div>`;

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
    io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting){ en.target.classList.add('on'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.03 });
    ps.forEach(p => io.observe(p));
    setTimeout(() => { ps.slice(0, 2).forEach(p => p.classList.add('on')); }, 60);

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
        if (r.bottom < -120 || r.top > vh + 120) return;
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
