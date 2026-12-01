/* 밤의 서재 — 인터랙티브 소설 엔진
   각 작품은 stories/<id>.js 에서 window.STORIES[id] 로 정의된다. */
(function(){
'use strict';

var M = (window.STORIES || {})[window.__STORY_ID];
if(!M){
  var err = document.getElementById('loadErr');
  if(err) err.style.display = 'flex';
  return;
}

var STORY = M.scenes || {};
var ITEMS = M.items || {};
var ENDINGS = M.endings || {};
var ART = M.art || {};
var SCENE_ART = M.sceneArt || {};
var END_ART = M.endingArt || {};
/* 표지 아트웍: 이미지가 없는 새 작품은 SVG 플레이트를 즉석에서 쓴다 */
if(window.SGart && M.coverArt){
  if(!M.cover) M.cover = window.SGart.cover(M.coverArt);
  if(!Object.keys(ART).length) ART = window.SGart.plates(M.coverArt);
}
var PLATE_BG = { danger:'c', cold:'b', snow:'b', tunnel:'b', dawn:'d', amber:'d', warm:'d', ember:'c', arena:'a', neon:'a' };
function plateFor(bg){ return PLATE_BG[bg] || 'a'; }

var SAVE = M.save || ('sg_' + M.id + '_save');
var ENDK = M.endKey || ('sg_' + M.id + '_end');
var ITEM_LABEL = M.itemLabel || '단서';
var TENSION_LABEL = M.tensionLabel || '긴장';

/* ---------------- audio ---------------- */
var AC=null, muted=false, ambGain=null, ambFilter=null, ambSrc=null, droneOsc=null, droneGain=null, audioReady=false;
try{ muted = localStorage.getItem('bs_mute')==='1'; }catch(e){}

function ensureAudio(){
  if(AC) { if(AC.state==='suspended'){ AC.resume(); } return; }
  var C = window.AudioContext || window.webkitAudioContext;
  if(!C) return;
  try{ AC = new C(); }catch(e){ return; }
  var len = Math.floor(AC.sampleRate * 2.2);
  var buf = AC.createBuffer(1, len, AC.sampleRate);
  var d = buf.getChannelData(0), last=0;
  for(var i=0;i<len;i++){ var w=Math.random()*2-1; last = (last + 0.02*w)/1.02; d[i]=last*3.2; }
  ambSrc = AC.createBufferSource(); ambSrc.buffer=buf; ambSrc.loop=true;
  ambFilter = AC.createBiquadFilter(); ambFilter.type='lowpass'; ambFilter.frequency.value=420; ambFilter.Q.value=0.6;
  ambGain = AC.createGain(); ambGain.gain.value = muted?0:0.05;
  ambSrc.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(AC.destination);
  try{ ambSrc.start(0); }catch(e){}
  droneOsc = AC.createOscillator(); droneOsc.type='sine'; droneOsc.frequency.value=55;
  droneGain = AC.createGain(); droneGain.gain.value = muted?0:0.02;
  droneOsc.connect(droneGain); droneGain.connect(AC.destination);
  try{ droneOsc.start(0); }catch(e){}
  audioReady = true;
}
function tone(freq, dur, type, vol, slideTo){
  if(!AC || muted) return;
  try{
    var o=AC.createOscillator(), g=AC.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    if(slideTo){ o.frequency.exponentialRampToValueAtTime(slideTo, AC.currentTime+dur); }
    g.gain.value=vol||0.07;
    g.gain.exponentialRampToValueAtTime(0.0008, AC.currentTime+dur);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime+dur+0.02);
  }catch(e){}
}
function noiseBurst(dur, vol, freq){
  if(!AC || muted) return;
  try{
    var len = Math.floor(AC.sampleRate*dur);
    var b = AC.createBuffer(1,len,AC.sampleRate), d=b.getChannelData(0);
    for(var i=0;i<len;i++){ d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2); }
    var s=AC.createBufferSource(); s.buffer=b;
    var f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq||700; f.Q.value=0.8;
    var g=AC.createGain(); g.gain.value=vol||0.12;
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
  }catch(e){}
}
var SFX = {
  click:function(){ tone(760,0.075,'triangle',0.05); },
  nav:function(){ tone(430,0.13,'sine',0.045,620); },
  clue:function(){ tone(880,0.16,'sine',0.05); setTimeout(function(){tone(1180,0.24,'sine',0.04);},90); },
  thud:function(){ tone(78,0.75,'sine',0.2,42); noiseBurst(0.5,0.08,240); },
  sting:function(){ tone(150,0.5,'sawtooth',0.045,110); noiseBurst(0.35,0.05,1800); },
  door:function(){ noiseBurst(0.55,0.1,320); tone(120,0.4,'sine',0.08,70); },
  shot:function(){ noiseBurst(0.18,0.16,1400); tone(220,0.18,'square',0.06,80); },
  bell:function(){ tone(1320,0.5,'sine',0.05); setTimeout(function(){tone(1760,0.7,'sine',0.04);},120); },
  end:function(){ tone(392,1.1,'sine',0.06); setTimeout(function(){tone(523,1.3,'sine',0.05);},220); setTimeout(function(){tone(659,1.6,'sine',0.04);},450); }
};
var MOODS = {
  night:{bg:'#0a0b14', f:520, dr:55},
  rain:{bg:'#080a12', f:900, dr:49},
  cold:{bg:'#05070d', f:340, dr:44},
  danger:{bg:'#120508', f:520, dr:38},
  warm:{bg:'#0d0a08', f:420, dr:58},
  roof:{bg:'#080611', f:1100, dr:41},
  dawn:{bg:'#0c0912', f:640, dr:52},
  ember:{bg:'#140806', f:760, dr:46},
  arena:{bg:'#0a0912', f:820, dr:44},
  snow:{bg:'#070b12', f:1180, dr:40},
  amber:{bg:'#0e0b06', f:700, dr:57},
  tunnel:{bg:'#060709', f:300, dr:35},
  neon:{bg:'#0b0714', f:880, dr:47}
};
if(M.moods){ for(var mk in M.moods){ MOODS[mk] = M.moods[mk]; } }

/* ---------------- state ---------------- */
var st = null;
var typing=false, pendingSkip=null, renderSeq=0, lastChapter = null;

function freshState(){
  return {scene:M.start, items:[], flags:{}, tension:(M.tension0==null?20:M.tension0), clock:M.clock||'', inv:0, visits:{}, log:[], route:null};
}
function hasSave(){
  var sv = readSave();
  return !!(sv && sv.scene && STORY[sv.scene]);
}
function readSave(){
  try{ var r=localStorage.getItem(SAVE); if(!r) return null; return JSON.parse(r); }catch(e){ return null; }
}
function save(){
  if(!st) return;
  st.ts = Date.now();
  try{ localStorage.setItem(SAVE, JSON.stringify(st)); }catch(e){}
}
function getEndings(){
  try{ var r=localStorage.getItem(ENDK); return r? JSON.parse(r):{}; }catch(e){ return {}; }
}
function unlockEnding(k){
  var e=getEndings(), isNew=!e[k];
  e[k]=1;
  try{ localStorage.setItem(ENDK, JSON.stringify(e)); }catch(err){}
  return isNew;
}
function countEndings(){
  var e=getEndings(), n=0;
  for(var k in ENDINGS){ if(e[k]) n++; }
  return n;
}

/* ---------------- dom ---------------- */
var box, chBox, stage, hudCh, hudClock, tFill, itemCount;
function $(id){ return document.getElementById(id); }

/* ---------------- art ---------------- */
var artLayers = [], artFront = 0, curArt = null, artSeq = 0;
function setArt(key){
  if(!key || !ART[key] || curArt === key) return;
  curArt = key;
  if(!artLayers.length){ artLayers = [document.getElementById('artA'), document.getElementById('artB')]; }
  var nxt = artLayers[1-artFront], cur = artLayers[artFront];
  if(!nxt || !cur) return;
  var my = ++artSeq;
  var url = ART[key];
  var run = function(){
    if(my !== artSeq) return;
    nxt.classList.add('on');
    cur.classList.remove('on');
    artFront = 1-artFront;
  };
  nxt.src = url;
  var go = function(){ requestAnimationFrame(function(){ requestAnimationFrame(run); }); };
  if(nxt.complete && nxt.naturalWidth){ go(); }
  else { nxt.onload = function(){ nxt.onload = null; go(); }; }
}
function preloadArt(){
  for(var k in ART){ try{ var im=new Image(); im.src = ART[k]; }catch(e){} }
}

function setMood(m){
  var mo = MOODS[m] || MOODS.night;
  var bg = document.getElementById('bg');
  if(bg) bg.style.background = mo.bg;
  var tint = document.getElementById('artTint');
  if(tint) tint.className = 'tint' + (m==='danger'?' hot':(m==='dawn'?' dawn':''));
  if(audioReady && ambFilter){
    try{ ambFilter.frequency.setTargetAtTime(mo.f, AC.currentTime, 0.9);
         droneOsc.frequency.setTargetAtTime(mo.dr, AC.currentTime, 1.2); }catch(e){}
  }
}
function setMuted(v){
  muted = v;
  try{ localStorage.setItem('bs_mute', v?'1':'0'); }catch(e){}
  var b=document.getElementById('btnMute');
  if(b) b.textContent = muted? '🔇' : '🔈';
  if(audioReady){
    try{ ambGain.gain.setTargetAtTime(muted?0:0.05, AC.currentTime, 0.2);
         droneGain.gain.setTargetAtTime(muted?0:0.02, AC.currentTime, 0.2); }catch(e){}
  }
  var mm=document.getElementById('mMute');
  if(mm) mm.innerHTML = '<span class="n">♪</span>' + (muted? '소리 켜기':'소리 끄기');
}

/* ---------------- render ---------------- */
function setHud(){
  var ch = STORY[st.scene] ? (STORY[st.scene].ch||'') : '';
  hudCh.textContent = ch;
  hudClock.textContent = st.clock || '';
  var dup = (st.clock && ch.indexOf(st.clock) >= 0);
  hudClock.style.display = dup ? 'none' : '';
  var t = Math.max(0, Math.min(100, st.tension));
  tFill.style.width = t + '%';
  if(t>=70) tFill.classList.add('hot'); else tFill.classList.remove('hot');
  itemCount.textContent = st.items.length;
}
function scrollBottom(){ stage.scrollTop = stage.scrollHeight; }

function paraClass(t){
  if(t.indexOf('「')===0) return 'line dlg';
  if(t.indexOf('::')===0) return 'line sys';
  if(t.indexOf('*')===0) return 'line nar';
  return 'line';
}
function cleanText(t){
  if(t.indexOf('::')===0) return t.slice(2);
  if(t.indexOf('*')===0){
    var s = t.slice(1);
    if(s.charAt(s.length-1)==='*') s = s.slice(0,-1);
    return s;
  }
  return t;
}

function revealLines(lines, done){
  var seq = ++renderSeq;
  box.innerHTML='';
  stage.scrollTop = 0;
  var i=0, interval=null, cur=null, curText='', k=0, finished=false;
  function finish(){
    if(finished || seq !== renderSeq) return;
    finished = true;
    clearInterval(interval); interval=null; typing=false;
    if(done) done();
  }
  function startLine(){
    if(seq !== renderSeq) return;
    if(i>=lines.length){ finish(); return; }
    curText = cleanText(lines[i]);
    cur = document.createElement('p');
    cur.className = paraClass(lines[i]);
    cur.textContent = '';
    box.appendChild(cur);
    k = 0; typing = true;
    clearInterval(interval);
    interval = setInterval(function(){
      if(seq !== renderSeq){ clearInterval(interval); return; }
      k += 2;
      if(k > curText.length){ k = curText.length; }
      cur.textContent = curText.slice(0,k);
      scrollBottom();
      if(k >= curText.length){
        clearInterval(interval); interval=null; typing=false;
        i++;
        setTimeout(function(){ if(seq === renderSeq && !typing) startLine(); }, 95);
      }
    }, 17);
  }
  function skipAll(){
    if(seq !== renderSeq || finished) return;
    clearInterval(interval); interval=null; typing=false;
    box.innerHTML='';
    for(var j=0;j<lines.length;j++){
      var p=document.createElement('p');
      p.className=paraClass(lines[j]);
      p.textContent=cleanText(lines[j]);
      box.appendChild(p);
    }
    i = lines.length;
    scrollBottom();
    finish();
  }
  pendingSkip = skipAll;
  startLine();
}

/* ---------------- game flow ---------------- */
function hasItem(id){ return st.items.indexOf(id)>=0; }
function addItem(id){
  if(!ITEMS[id]) return;
  if(hasItem(id)) return;
  st.items.push(id);
  SFX.clue();
  toast(ITEM_LABEL + ': ' + ITEMS[id].name);
}
function addTension(d){
  if(!d) return;
  st.tension = Math.max(0, Math.min(120, st.tension + d));
  if(d>=8) SFX.sting();
}

function goto(id, opts){
  opts = opts || {};
  if(id === '@hub'){
    if(M.hub) return M.hub(st, goto);
    return goto(M.hubScene || M.start);
  }
  var s = STORY[id];
  if(!s){ console.error('missing scene', id); return; }
  st.scene = id;
  st.visits[id] = (st.visits[id]||0) + 1;
  if(s.clock) st.clock = s.clock;
  if(!opts.noEffects){
    addTension(s.t||0);
    if(s.items) for(var i=0;i<s.items.length;i++){ if(!hasItem(s.items[i])){ st.items.push(s.items[i]); toast(ITEM_LABEL+': '+ITEMS[s.items[i]].name); SFX.clue(); } }
    if(s.set) for(var j=0;j<s.set.length;j++){ st.flags[s.set[j]] = true; }
    if(s.inv) st.inv += s.inv;
  }
  if(s.r) st.route = s.r;
  /* 라우터: 앞선 선택(플래그)에 따라 조용히 다른 장면으로 넘긴다 */
  if(typeof s.auto === 'function'){
    var autoDest = null;
    try{ autoDest = s.auto(st); }catch(e){ autoDest = null; }
    if(autoDest && autoDest !== id) return goto(autoDest);
  }
  save();
  setHud();
  setMood(s.bg || 'night');
  setArt(SCENE_ART[id] || s.art || (M.coverArt ? plateFor(s.bg) : M.coverKey));
  if(!opts.noEffects && s.sfx && SFX[s.sfx]){ try{ SFX[s.sfx](); }catch(e){} }
  chBox.innerHTML = '';
  if(s.ch && s.ch !== lastChapter){ lastChapter = s.ch; showChap(s.ch); }
  var lines = (st.visits[id] > 1 && s.again) ? s.again : s.lines;
  revealLines(lines, function(){
    if(s.end){ showEndingPrompt(s.end); return; }
    showChoices(s);
  });
  if(M.danger && st.tension >= 100 && id !== M.danger && !s.end){
    setTimeout(function(){ if(st && STORY[st.scene]===s) goto(M.danger); }, 400);
  }
}

function showChoices(s){
  chBox.innerHTML = '';
  var list = [];
  if(s.proof && M.proof){ list = M.proof(st, hasItem); }
  else if(s.choices){ list = s.choices; }
  for(var i=0;i<list.length;i++){
    var c = list[i];
    if(c.when && !c.when(st)) continue;
    if(c.once && st.visits[c.to] > 0) continue;
    (function(ch, idx){
      var b = document.createElement('button');
      b.className = 'ch' + (ch.cls? ' '+ch.cls : '');
      if(list.length <= 6) b.innerHTML = '<span class="n">'+(idx+1)+'</span><span>'+ch.t+'</span>';
      else { b.className += ' small'; b.textContent = ch.t; }
      b.addEventListener('click', function(){
        ensureAudio();
        SFX.click();
        chBox.innerHTML = '';
        if(ch.set) for(var j=0;j<ch.set.length;j++) st.flags[ch.set[j]]=true;
        if(ch.items) for(var m=0;m<ch.items.length;m++){ if(!hasItem(ch.items[m])){ st.items.push(ch.items[m]); toast(ITEM_LABEL+': '+ITEMS[ch.items[m]].name); SFX.clue(); } }
        if(ch.t2) addTension(ch.t2);
        if(ch.inv) st.inv += ch.inv;
        if(!st.log) st.log = [];
        st.log.push(ch.t);
        if(st.log.length > 60) st.log.shift();
        save(); setHud();
        goto(ch.to);
      });
      chBox.appendChild(b);
    })(c, i);
  }
  if(!s.proof && (!s.choices || chBox.children.length===0)){
    var b2=document.createElement('button');
    b2.className='ch'; b2.innerHTML='<span class="n">›</span><span>계속</span>';
    b2.addEventListener('click', function(){ chBox.innerHTML=''; goto(s.next || M.start); });
    chBox.appendChild(b2);
  }
}

function showChap(ch){
  var c=document.getElementById('chapCard');
  var s=c.querySelector('div');
  s.textContent = ch;
  c.classList.remove('on');
  void c.offsetWidth;
  c.classList.add('on');
  setTimeout(function(){ c.classList.remove('on'); }, 1500);
}

var toastTimer=null;
function toast(msg){
  var t=document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){ t.classList.remove('on'); }, 1700);
}

/* ---------------- ending ----------------
   엔딩 장면을 다 읽으면 곧바로 결과 카드를 띄우지 않고 '끝내기' 버튼을 세운다.
   버튼을 누르면 그때 이번 엔딩이 작품 전체 N개 중 몇 번인지 보여 준다.
   번호 = 작품이 정의한 엔딩 순서(Object.keys(ENDINGS))이며 엔딩 도감의 번호와 같다. */
var endOrder = null, pendingEnd = null;
function endingOrder(){
  if(!endOrder) endOrder = Object.keys(ENDINGS);
  return endOrder;
}
function showEndingPrompt(key){
  chBox.innerHTML = '';
  var order = endingOrder();
  var i = order.indexOf(key);
  var no = i >= 0 ? i + 1 : 0;
  var total = order.length;
  /* 읽은 엔딩은 도감에 남긴다 — 끝내기를 누르기 전에 앱을 닫아도 기록은 남도록 */
  var isNew = unlockEnding(key);
  pendingEnd = { key:key, isNew:isNew, no:no, total:total };
  try{ localStorage.removeItem(SAVE); }catch(err){}
  setHud();

  var hint = document.createElement('div');
  hint.className = 'epHint';
  hint.textContent = '이야기가 끝났습니다';
  chBox.appendChild(hint);

  var b = document.createElement('button');
  b.className = 'ch fin';
  b.id = 'btnFinish';
  b.innerHTML = '<span class="n">✦</span><span>끝내기</span>';
  b.addEventListener('click', function(){
    ensureAudio(); SFX.click();
    chBox.innerHTML = '';
    finishEnding();
  });
  chBox.appendChild(b);
  stage.scrollTop = stage.scrollHeight;
}

function finishEnding(){
  var p = pendingEnd;
  if(!p) return;
  var e = ENDINGS[p.key] || {title:p.key, sub:''};
  var no = p.no, total = p.total;
  setTimeout(function(){
    $('endTag').textContent = 'ENDING ' + (no > 0 ? no : '?') + ' / ' + total;
    $('endNum').textContent = no > 0 ? String(no) : '?';
    $('endOf').textContent = no > 0 ? ('총 ' + total + '개 엔딩 중 ' + no + '번째') : ('전체 ' + total + '개 엔딩');
    $('endTitle').textContent = e.title;
    $('endSub').textContent = e.sub || '';
    $('endNew').style.display = p.isNew ? 'inline-block' : 'none';
    var er = $('endRoute');
    if(er){
      var rname = (M.routes && st && st.route) ? M.routes[st.route] : '';
      er.textContent = rname ? ('ROUTE · ' + rname) : '';
      er.style.display = rname ? 'block' : 'none';
    }
    var ek = END_ART[e.end || p.key] || (st && SCENE_ART[st.scene]) || (M.coverArt ? plateFor('dawn') : null);
    if(ek && ART[ek]){
      $('endCard').style.backgroundImage = 'linear-gradient(180deg,rgba(4,5,10,.55) 0%,rgba(4,5,10,.86) 58%,rgba(4,5,10,.97) 100%), radial-gradient(circle at 50% 35%,rgba(40,45,90,.45),rgba(3,4,8,.96) 72%), url("' + ART[ek] + '")';
      $('endCard').style.backgroundSize = 'cover, cover, cover';
      $('endCard').style.backgroundPosition = 'center, center, center 42%';
      $('endCard').style.backgroundRepeat = 'no-repeat';
    }
    $('endCard').classList.add('on');
    $('endCard').scrollTop = 0;
    SFX.end();
  }, 380);
}

/* ---------------- panels ---------------- */
function renderItems(){
  var el=$('itemList');
  if(!st.items.length){ el.innerHTML='<div class="empty">아직 아무것도 주워 담지 못했다.</div>'; return; }
  var h='';
  for(var i=0;i<st.items.length;i++){
    var it=ITEMS[st.items[i]];
    if(!it) continue;
    h += '<div class="item"><h4>'+it.name+'</h4><p>'+it.desc+'</p></div>';
  }
  el.innerHTML=h;
}
function renderLog(){
  var el = $('logList');
  if(!el) return;
  var log = (st && st.log) || [];
  var head = '';
  if(M.routes && st && st.route && M.routes[st.route]){
    head = '<div class="item"><h4>지금 걷고 있는 길</h4><p>' + M.routes[st.route] + '</p></div>';
  }
  if(!log.length){ el.innerHTML = head + '<div class="empty">아직 아무것도 고르지 않았다.</div>'; return; }
  var h = head + '<div class="logList">';
  for(var i=0;i<log.length;i++){
    h += '<div class="logRow"><span class="ln">'+(i+1)+'</span><span>'+String(log[i]).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];})+'</span></div>';
  }
  el.innerHTML = h + '</div>';
}

function renderGallery(){  var got=getEndings(), h='', keys=Object.keys(ENDINGS), n=0;
  for(var i=0;i<keys.length;i++){
    var k=keys[i], e=ENDINGS[k], has=!!got[k];
    if(has) n++;
    h += '<div class="eg'+(has?'':' locked')+'"><div class="no">'+(i+1)+'</div><div class="tt">'+(has? e.title : '？？？')+'</div><div class="st">'+(has?'달성':'-')+'</div></div>';
  }
  $('galList').innerHTML=h;
  $('galCount').textContent = n+'/'+keys.length;
  $('galCount2').textContent = n+'/'+keys.length;
}

/* ---------------- title ---------------- */
function paintTitle(){
  document.title = M.title + (M.sub? ' — '+M.sub : '') + ' · 밤의 서재';
  var meta = document.querySelector('meta[name="description"]');
  if(meta) meta.setAttribute('content', M.title + ' — ' + (M.hook||M.desc||'인터랙티브 소설'));
  var tc = document.querySelector('meta[name="theme-color"]');
  if(tc && M.theme) tc.setAttribute('content', M.theme);
  document.documentElement.style.setProperty('--accent', M.accent || '#8ea6ff');
  document.documentElement.style.setProperty('--accent2', M.accent2 || '#a06bff');
  if(M.glow1) document.documentElement.style.setProperty('--glow1', M.glow1);
  if(M.glow2) document.documentElement.style.setProperty('--glow2', M.glow2);

  var cover = M.cover || '';
  var im = $('tCover');
  if(im && cover){ im.src = cover; }
  var artA = $('artA'), artB = $('artB');
  if(cover && artA && artB && !artA.getAttribute('data-init')){
    artA.src = cover; artB.src = cover;
    artA.setAttribute('data-init','1'); artB.setAttribute('data-init','1');
  }
  $('tKicker').textContent = M.kicker || '';
  var h1 = $('tTitle');
  h1.textContent = M.title || '';
  var L = (M.title || '').length;
  h1.style.fontSize = L > 16 ? (window.innerWidth < 420 ? '22px' : '27px')
                    : (L > 10 ? (window.innerWidth < 420 ? '27px' : '33px') : '');
  $('tSub').textContent = M.sub || '';
  $('tDesc').innerHTML = String(M.desc||'').split('\n').map(function(l){
    return l.replace(/[&<>]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; });
  }).join('<br>');
  var tag = $('tGenre');
  if(tag) tag.textContent = M.genre || '';
  var tl = $('tLabel');
  if(tl) tl.textContent = TENSION_LABEL;
  var oi = $('ovItemTitle');
  if(oi) oi.textContent = '모은 ' + ITEM_LABEL;
  if(M.genreKey){
    var tg=$('tGenreLink'); if(tg) tg.href = 'genre.html?g=' + encodeURIComponent(M.genreKey);
    var mg=$('mGenre'); if(mg) mg.href = 'genre.html?g=' + encodeURIComponent(M.genreKey);
  }
}

/* ---------------- init ---------------- */
function boot(){
  box=$('textbox'); chBox=$('choices'); stage=$('stage');
  hudCh=$('chBadge'); hudClock=$('clock'); tFill=$('tFill'); itemCount=$('itemCount');

  paintTitle();

  var dust=$('dust'), dh='';
  for(var i=0;i<14;i++){
    var l=Math.random()*100, d=(Math.random()*18+14).toFixed(1), dl=(-Math.random()*22).toFixed(1),
        o=(Math.random()*0.4+0.15).toFixed(2), sc=(Math.random()*1.2+0.6).toFixed(2);
    dh += '<i style="left:'+l+'%;animation-duration:'+d+'s;animation-delay:'+dl+'s;opacity:'+o+';transform:scale('+sc+')"></i>';
  }
  dust.innerHTML=dh;

  $('btnStart').addEventListener('click', function(){ ensureAudio(); SFX.nav(); startNew(); });
  $('btnContinue').addEventListener('click', function(){ ensureAudio(); SFX.nav(); continueGame(); });
  $('btnGallery').addEventListener('click', function(){ ensureAudio(); renderGallery(); $('ovGallery').classList.add('on'); });
  $('btnItems').addEventListener('click', function(){ ensureAudio(); SFX.click(); renderItems(); $('ovItems').classList.add('on'); });
  $('btnMute').addEventListener('click', function(){ ensureAudio(); setMuted(!muted); });
  $('btnMenu').addEventListener('click', function(){ ensureAudio(); SFX.click(); $('ovMenu').classList.add('on'); });
  $('mResume').addEventListener('click', function(){ $('ovMenu').classList.remove('on'); });
  $('mGallery').addEventListener('click', function(){ $('ovMenu').classList.remove('on'); renderGallery(); $('ovGallery').classList.add('on'); });
  $('mLog').addEventListener('click', function(){ $('ovMenu').classList.remove('on'); renderLog(); $('ovLog').classList.add('on'); });
  $('mMute').addEventListener('click', function(){ ensureAudio(); setMuted(!muted); });
  $('mRestart').addEventListener('click', function(){
    if(confirm('처음부터 다시 시작할까요? 지금까지의 진행은 사라집니다.')){ $('ovMenu').classList.remove('on'); startNew(); }
  });
  $('endGallery').addEventListener('click', function(){ renderGallery(); $('ovGallery').classList.add('on'); });
  $('endLog').addEventListener('click', function(){ SFX.click(); renderLog(); $('ovLog').classList.add('on'); });
  $('endRestart').addEventListener('click', function(){ $('endCard').classList.remove('on'); startNew(); });

  var closes=document.querySelectorAll('[data-close]');
  for(var c=0;c<closes.length;c++){
    closes[c].addEventListener('click', function(){ this.closest('.overlay').classList.remove('on'); });
  }

  stage.addEventListener('click', function(){
    ensureAudio();
    if(typing && pendingSkip) pendingSkip();
  });
  document.addEventListener('touchstart', function once(){ ensureAudio(); document.removeEventListener('touchstart', once); }, {passive:true});
  document.addEventListener('pointerdown', ensureAudio, {once:true});

  setMuted(muted);
  if($('artA') && $('artB')) artLayers = [$('artA'), $('artB')];
  setTimeout(preloadArt, 1200);

  var forceNew = false;
  try{ forceNew = new URLSearchParams(location.search).get('new')==='1'; }catch(e){}
  if(forceNew){ try{ localStorage.removeItem(SAVE); }catch(e){} }
  if(hasSave()){ $('btnContinue').disabled=false; }
  renderGallery();
  if(forceNew) setTimeout(startNew, 60);
}

function startNew(){
  st = freshState();
  pendingEnd = null;
  $('title').classList.add('off');
  $('endCard').classList.remove('on');
  lastChapter=null;
  $('ovGallery').classList.remove('on');
  goto(M.start);
}
function continueGame(){
  var sv = readSave();
  if(!sv || !sv.scene || !STORY[sv.scene]) { toast('이어할 기록이 없습니다'); return; }
  sv.items = sv.items||[]; sv.flags = sv.flags||{}; sv.visits = sv.visits||{};
  st = sv;
  pendingEnd = null;
  $('title').classList.add('off');
  $('endCard').classList.remove('on');
  lastChapter = STORY[st.scene].ch;
  goto(st.scene, {noEffects:true});
}

if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', boot); }
else { boot(); }
window.addEventListener('error', function(e){ console.error('err', e.message); });
})();
