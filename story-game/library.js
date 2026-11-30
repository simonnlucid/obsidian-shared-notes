/* 서재 공용 스크립트 — 표지, 진행도, 시놉시스 시트 */
(function(){
'use strict';

function esc(s){
  return String(s==null?'':s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
  });
}
function coverOf(b){
  if(b.cover) return b.cover;
  if(b.coverArt && window.SGart) return window.SGart.cover(b.coverArt);
  return '';
}
function countGot(endKey){
  try{
    var r = localStorage.getItem(endKey);
    if(!r) return 0;
    var o = JSON.parse(r), n = 0;
    for(var k in o){ if(o[k]) n++; }
    return n;
  }catch(e){ return 0; }
}
function readSave(saveKey){
  try{ var r=localStorage.getItem(saveKey); if(!r) return null; return JSON.parse(r); }catch(e){ return null; }
}
function hasSave(saveKey){
  var o = readSave(saveKey);
  return !!(o && o.scene);
}
function genreOf(key){
  var G = window.GENRES||[];
  for(var i=0;i<G.length;i++){ if(G[i].key===key) return G[i]; }
  return null;
}
function byGenre(key){
  return (window.CATALOG||[]).filter(function(b){ return b.genreKey===key; });
}
function param(k){
  try{ return new URLSearchParams(location.search).get(k); }catch(e){
    var m = location.search.match(new RegExp('[?&]'+k+'=([^&]*)')); return m? decodeURIComponent(m[1]) : null;
  }
}
function dots(got,max){
  var s='';
  for(var i=0;i<max;i++){ s += '<span class="'+(i<got?'':'off')+'">●</span>'; }
  return s;
}

/* ---------- 표지(장르 카드 배경) ---------- */
function genreCard(g){
  var list = byGenre(g.key);
  var first = list[0] || {};
  var img = coverOf(first) || (window.SGart? window.SGart.cover(g.art) : '');
  var max=0, got=0;
  for(var i=0;i<list.length;i++){ max += list[i].endings||0; got += countGot(list[i].endKey); }
  var pct = max? Math.round(got/max*100) : 0;
  return '<button class="gcard" data-g="'+esc(g.key)+'" style="--c:'+esc(g.accent)+'">'
    + '<span class="bgart" style="background-image:url(&quot;'+esc(img)+'&quot;)"></span>'
    + '<span class="shade"></span>'
    + '<span class="spines"><i></i><i></i><i></i></span>'
    + '<span class="gt">'
    +   '<span class="gen">'+esc(g.en)+'</span>'
    +   '<span class="gname">'+esc(g.name)+'</span>'
    +   '<span class="gdesc">'+esc(g.desc)+'</span>'
    +   '<span class="gmeta"><b>'+list.length+'</b>권 · 엔딩 <b>'+got+'</b>/'+max
    +     '<span class="bar"><i style="width:'+pct+'%"></i></span></span>'
    + '</span>'
    + '</button>';
}

/* ---------- 서가 ---------- */
function bookRow(b){
  var got = countGot(b.endKey), max = b.endings||0;
  var cont = hasSave(b.save) ? '<span class="cont">이어 읽기</span>' : '';
  var rt = (b.routes>1) ? '<span class="rt">루트 '+b.routes+'</span>' : '';
  return '<button class="book" data-id="'+esc(b.id)+'" style="--c:'+esc(b.accent)+'">'
    + '<span class="spine"></span>'
    + '<span class="cover"><img src="'+esc(coverOf(b))+'" alt="" loading="lazy" decoding="async">'
    +   '<span class="no">'+esc(b.noText||'')+'</span></span>'
    + '<span class="meta">'
    +   '<span class="genre">'+esc(b.genre||'')+'</span>'
    +   '<span class="tt">'+esc(b.title)+'</span>'
    +   '<span class="sb">'+esc(b.sub||'')+'</span>'
    +   '<span class="hook">'+esc(b.hook||'')+'</span>'
    +   '<span class="foot"><span class="dots">'+dots(got,max)+'</span><span>엔딩 '+got+'/'+max+'</span>'+rt+cont+'</span>'
    + '</span></button>';
}

/* ---------- 시놉시스 시트 ---------- */
var cur = null;
function openSheet(b){
  cur = b;
  var got = countGot(b.endKey), max = b.endings||0;
  var sav = readSave(b.save);
  var resumable = !!(sav && sav.scene);
  var s = document.getElementById('sheet');
  if(!s){
    s = document.createElement('div');
    s.id = 'sheet';
    document.body.appendChild(s);
    s.addEventListener('click', function(e){ if(e.target === s) closeSheet(); });
  }
  var prog = resumable
    ? '진행 중인 기록 있음 · 달성 엔딩 <b>'+got+'</b>/'+max
    : (got ? ('달성 엔딩 <b>'+got+'</b>/'+max) : '아직 읽지 않은 작품');
  var btn = '<a class="btnMain" href="play.html?s='+encodeURIComponent(b.id)+'">'+(resumable?'이어 읽기':'읽기 시작')+'</a>';
  if(resumable){
    btn += '<a class="btnSub" href="play.html?s='+encodeURIComponent(b.id)+'&amp;new=1">처음부터 읽기</a>';
  } else {
    btn += '<button class="btnSub" data-close-sheet>닫기</button>';
  }
  s.innerHTML = '<div class="panel" style="--c:'+esc(b.accent)+'">'
    + '<div class="grab"></div>'
    + '<div class="sArt"><img src="'+esc(coverOf(b))+'" alt="" decoding="async">'
    +   '<div class="fade"></div><button class="x" data-close-sheet aria-label="닫기">✕</button></div>'
    + '<div class="sBody">'
    +   '<div class="sKick">'+esc(b.genreEN||'')+' · '+esc(b.noText||'')+'</div>'
    +   '<h2 class="sTitle">'+esc(b.title)+'</h2>'
    +   '<div class="sSub">'+esc(b.sub||'')+'</div>'
    +   '<div class="sRule"></div>'
    +   '<div class="sLabel">SYNOPSIS · 결말은 말하지 않습니다</div>'
    +   '<p class="sText">'+esc(b.synopsis||b.hook||'')+'</p>'
    +   '<div class="sMeta"><span>루트 '+(b.routes||0)+'개</span><span>엔딩 '+max+'개</span>'
    +     (b.sceneCount? '<span>장면 '+b.sceneCount+'</span>' : '')+'</div>'
    +   '<div class="sProg">'+prog+'</div>'
    +   '<div class="sBtns">'+btn+'</div>'
    + '</div></div>';
  s.classList.add('on');
  document.body.style.overflow = 'hidden';
  var cl = s.querySelectorAll('[data-close-sheet]');
  for(var i=0;i<cl.length;i++){
    cl[i].addEventListener('click', function(){ closeSheet(); });
  }
  var p = s.querySelector('.panel');
  p.scrollTop = 0;
  p.addEventListener('click', function(e){ e.stopPropagation(); });
}
function closeSheet(){
  var s = document.getElementById('sheet');
  if(!s) return;
  s.classList.remove('on');
  document.body.style.overflow = '';
  cur = null;
}

window.SGlib = {
  esc:esc, coverOf:coverOf, countGot:countGot, readSave:readSave, hasSave:hasSave,
  genreOf:genreOf, byGenre:byGenre, param:param, dots:dots,
  genreCard:genreCard, bookRow:bookRow, openSheet:openSheet, closeSheet:closeSheet
};
})();
