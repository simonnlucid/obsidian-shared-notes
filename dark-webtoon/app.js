/* 흑화 레전더리 — 세로 스크롤 웹툰 reader */
(function(){
  const DW = window.DW || [];
  const byId = {}; DW.forEach(c => byId[c.id] = c);
  const MOODS = ['crack', 'h45', 'h70', 'dark', 'final'];
  const STAGES = ['균열의 전조', '흑화 침식', '반쯤 물든 자', '완전 흑화', '흑화 정착'];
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

  // linear reading order across all 35 episodes
  const flat = [];
  DW.forEach(ch => ch.eps.forEach(e => flat.push([ch.id, e.no])));
  function neighbors(id, no){
    const i = flat.findIndex(p => p[0] === id && p[1] === no);
    return { prev: i > 0 ? flat[i-1] : null, next: i >= 0 && i < flat.length - 1 ? flat[i+1] : null, idx: i };
  }

  const kvUrl = k => `img/kv/${k}.webp`;
  const CRACK_SVG = `<div class="crack2"><svg viewBox="0 0 200 200" preserveAspectRatio="none"><path d="M100 12 L94 48 L106 76 L96 110 L108 142 L100 188" stroke="rgba(255,225,240,.9)" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M96 110 L70 128 M106 76 L132 62 M94 48 L70 40" stroke="rgba(255,150,190,.75)" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg></div>`;

  function spr(ch, mood){
    const dark = mood === 'h45' || mood === 'h70';
    return `<div class="sprbox m-${mood}"><span class="aura"></span>` +
      `<img src="${ch.img}" alt="${esc(ch.name)}" loading="lazy" draggable="false">` +
      (dark ? `<img class="darkimg" src="${ch.img}" alt="" loading="lazy" draggable="false">` : '') +
      (mood === 'crack' ? CRACK_SVG : '') + (dark ? CRACK_SVG : '') + `</div>`;
  }

  function bub(b, i, forceSide){
    const k = b[0], who = b[1], txt = b[2];
    const kk = ({ n:'narr', s:'say', x:'shout', t:'think', m:'mono' })[k] || 'say';
    let cls = 'bub ' + kk;
    if (forceSide === 'r' || (kk === 'say' && forceSide !== 'l' && i % 2 === 1)) cls += ' r';
    const whoH = (kk !== 'narr' && who) ? `<span class="who">${esc(who)}</span>` : '';
    return `<div class="${cls}">${whoH}${esc(txt)}</div>`;
  }
  const bubs = (arr, side) => (arr || []).map((b, i) => bub(b, i, side)).join('');
  const seedRib = p => p.seed ? `<span class="seedrib">복선 조각</span>` : '';
  const BADGE = { orig:['orig','✨ 원래 모습 · 회상'], crack:['orig','🌘 균열 10%'], h45:['','🌗 침식 45%'], h70:['','🌘 침식 70%'], dark:['dark','🔥 완전 흑화 100%'], final:['final','❄ 흑화 정착 100%'] };
  const moodBadge = m => { const b = BADGE[m] || BADGE.crack; return `<span class="moodbadge ${b[0]}">${b[1]}</span>`; };
  const sfxOv = p => p.sfx ? `<div class="sfx-ov">${esc(p.sfx)}</div>` : '';

  function panelHTML(ch, ep, p, idx){
    const no = ep.no, st = 's' + no, dm = MOODS[no-1];
    const bgOf = k => kvUrl(k === 'own' ? ch.kv : k);
    switch(p.t){
      case 'cover': {
        return `<section class="p cover ${st}"><div class="pbg" style="background-image:url('${bgOf(ep.kv)}')"></div>` +
          `<div class="shade"></div><div class="cov-sp" style="position:absolute;right:-8%;bottom:16%;width:72%;max-width:340px;z-index:2">${spr(ch, dm)}</div>` +
          `<div class="cov-tx"><span class="ep-tag">제${no}화 · ${esc(ep.tag)}</span><h1>${esc(ep.title)}</h1>` +
          `<p class="csub">${esc(ep.sub)}</p>` +
          `<div class="inc-pill">변화 단계 <b>${STAGES[no-1]}</b><span class="mini"><i style="width:${ep.inc[0]}%"></i></span>침식도 <b>${ep.inc[0]}%</b></div></div></section>`;
      }
      case 'kv': {
        const bright = p.bright ? 'bright' : '';
        return `<section class="p kv ${st} ${bright} pos-${p.pos||'c'}" style="--z:${p.zoom||1.04}">` +
          `<div class="pbg" style="background-image:url('${bgOf(p.bg)}')"></div><div class="shade"></div>` +
          (p.cap ? `<div class="nar">${bub(['n','',p.cap], 0, 'l')}</div>` : '') + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'ch': {
        const dmood = p.mood || dm;
        const dl = (dmood === 'dark' || dmood === 'h70' || dmood === 'h45') ? ' darklines' : '';
        return `<section class="p ch ${st} pose-${p.pose||'c'}${dl}">` +
          `<div class="fxbg"></div><div class="lines"></div>` + moodBadge(dmood) +
          `<div class="spr">${spr(ch, p.mood || dm)}</div>` +
          `<div class="bwrap">${bubs(p.b, 'l')}</div>` + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'diag': {
        return `<section class="p diag ${st} ${p.flip?'flip':''} ${p.bright?'bright':''}">` + moodBadge(p.mood || dm) +
          `<div class="dgkv" style="background-image:url('${bgOf(p.bg)}');background-position:center ${p.pos==='top'?'20%':p.pos==='bot'?'80%':'50%'}"></div>` +
          `<div class="dgline"></div><div class="spr">${spr(ch, p.mood || dm)}</div><div class="shade"></div>` +
          `<div class="bwrap">${bubs(p.b, 'l')}</div>` + sfxOv(p) + seedRib(p) + `</section>`;
      }
      case 'tk': {
        const bg = p.bg ? `<div class="tbg" style="background-image:url('${bgOf(p.bg)}')"></div>` : '';
        return `<section class="p tk ${st} ${p.tone==='bright'?'bright':''}">${bg}${bubs(p.b, 'l')}${sfxOv(p)}${seedRib(p)}</section>`;
      }
      case 'sx': {
        return `<section class="p sx ${st}">` +
          `<div class="sxbg" style="background-image:url('${bgOf(p.bg)}')"></div>` +
          `<div class="big">${esc(p.text)}</div>` + (p.sub ? `<div class="ssub">${esc(p.sub)}</div>` : '') + seedRib(p) + `</section>`;
      }
      case 'vs': {
        return `<section class="p vs ${st} ${p.flip?'flip':''}">` + moodBadge(p.mood || dm) +
          `<div class="vkv" style="background-image:url('${bgOf(p.bg)}')"></div><div class="vline"></div>` +
          `<div class="spr">${spr(ch, p.mood || dm)}</div><div class="shade"></div>` +
          `<div class="bwrap">${bubs(p.b, 'l')}</div>` + sfxOv(p) + seedRib(p) + `</section>`;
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

    const panels = [`<section class="p cover s${no}"><div class="pbg" style="background-image:url('img/kv/${ep.kv}.webp')"></div><div class="shade"></div>` +
      `<div class="cov-sp">${spr(ch, MOODS[no-1])}</div><div class="cov-tx"><span class="ep-tag">제${no}화 · ${esc(ep.tag)}</span><h1>${esc(ep.title)}</h1>` +
      `<p class="csub">${esc(ep.sub)}</p><div class="inc-pill">변화 단계 <b>${STAGES[no-1]}</b><span class="mini"><i style="width:${ep.inc[0]}%"></i></span>침식도 <b>${ep.inc[0]}%</b></div></div></section>`]
      .concat(ep.panels.map((p, i) => panelHTML(ch, ep, p, i)));
    // cover needs absolute-positioned sprite wrapper styling matching CSS
    panels[0] = panels[0].replace('<div class="cov-sp">', '<div class="cov-sp" style="position:absolute;right:-8%;bottom:16%;width:72%;max-width:340px;z-index:2">');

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
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    ps.forEach(p => io.observe(p));
    // ensure first panel visible right away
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
