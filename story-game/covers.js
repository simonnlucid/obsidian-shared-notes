/* 밤의 서재 — 표지 아트웍 (CSS/SVG)
   새 작품 20편은 이미지 대신 SVG 아트로 표지·장면 플레이트를 그린다.
   window.SGart.cover(a) -> data URI, window.SGart.plates(a) -> {a,b,c,d} */
(function(){
'use strict';

function n(v){ return Math.round(v*10)/10; }

/* --- 모티프: 오른쪽에 놓이는 큰 형태 하나 + 바닥 --- */
var MOTIF = {
  moon:function(c,o){
    return "<circle cx='"+o.x+"' cy='112' r='132' fill='"+c+"' opacity='.09'/>"
      +"<circle cx='"+o.x+"' cy='112' r='74' fill='"+c+"' opacity='.82'/>"
      +"<circle cx='"+o.x+"' cy='112' r='74' fill='none' stroke='#ffffff' stroke-opacity='.16'/>"
      +"<ellipse cx='320' cy='330' rx='560' ry='78' fill='#000000' opacity='.42'/>"
      +"<path d='M0 300 H640' stroke='#ffffff' stroke-opacity='.07'/>";
  },
  ink:function(c,o){
    var x=o.x-56;
    var blot="M"+x+" 104 q30 -42 84 -38 q58 4 62 54 q3 46 -46 60 q-46 13 -78 -12 q-30 -24 -22 -64 z";
    return "<path d='"+blot+"' fill='"+c+"' opacity='.22'/>"
      +"<path d='"+blot+"' fill='none' stroke='"+c+"' stroke-opacity='.45' stroke-width='1.2'/>"
      +"<path d='M"+(x+18)+" 92 q34 -34 82 -28' fill='none' stroke='"+c+"' stroke-opacity='.55' stroke-width='1'/>"
      +"<path d='M"+(x+58)+" 182 v92' stroke='"+c+"' stroke-width='2.4' stroke-opacity='.45'/>"
      +"<path d='M"+(x+104)+" 172 v54' stroke='"+c+"' stroke-width='1.4' stroke-opacity='.30'/>"
      +"<circle cx='"+(x+142)+"' cy='214' r='3' fill='"+c+"' opacity='.6'/>"
      +"<circle cx='"+(x+162)+"' cy='196' r='1.6' fill='"+c+"' opacity='.45'/>"
      +"<circle cx='"+(x+128)+"' cy='238' r='2.2' fill='"+c+"' opacity='.4'/>"
      +"<ellipse cx='"+(x+80)+"' cy='300' rx='46' ry='4' fill='"+c+"' opacity='.22'/>";
  },
  key:function(c,o){
    var x=o.x-70;
    return "<g fill='none' stroke='"+c+"' stroke-width='7' opacity='.75'>"
      +"<circle cx='"+(x+40)+"' cy='150' r='36'/>"
      +"<path d='M"+(x+76)+" 150 H"+(x+210)+"'/>"
      +"<path d='M"+(x+172)+" 150 v30'/><path d='M"+(x+200)+" 150 v22'/></g>"
      +"<circle cx='"+(x+40)+"' cy='150' r='60' fill='"+c+"' opacity='.07'/>";
  },
  spire:function(c,o){
    var x=o.x;
    return "<path d='M"+(x-140)+" 300 L"+(x-30)+" 120 L"+(x+50)+" 300 Z' fill='"+c+"' opacity='.30'/>"
      +"<path d='M"+(x-30)+" 120 L"+(x-2)+" 180 L"+(x-58)+" 180 Z' fill='#ffffff' opacity='.30'/>"
      +"<path d='M"+(x-30)+" 300 L"+(x+50)+" 300 L"+(x+150)+" 210 L"+(x+236)+" 300 Z' fill='#000000' opacity='.55'/>"
      +"<path d='M0 300 H640' stroke='#ffffff' stroke-opacity='.10'/>";
  },
  grid:function(c,o){
    var x=o.x-110, y=70;
    var s="<rect x='"+x+"' y='"+y+"' width='220' height='160' fill='"+c+"' opacity='.10'/>";
    for(var i=1;i<4;i++){ s+="<path d='M"+(x+i*55)+" "+y+" V"+(y+160)+"' stroke='#ffffff' stroke-opacity='.18'/>"; }
    for(var j=1;j<3;j++){ s+="<path d='M"+x+" "+(y+j*54)+" H"+(x+220)+"' stroke='#ffffff' stroke-opacity='.18'/>"; }
    return s+"<rect x='"+x+"' y='"+y+"' width='220' height='160' fill='none' stroke='"+c+"' stroke-opacity='.55' stroke-width='2'/>"
      +"<rect x='"+(x+55)+"' y='"+(y+54)+"' width='55' height='54' fill='"+c+"' opacity='.55'/>";
  },
  lens:function(c,o){
    return "<circle cx='"+o.x+"' cy='150' r='96' fill='"+c+"' opacity='.12'/>"
      +"<circle cx='"+o.x+"' cy='150' r='62' fill='none' stroke='"+c+"' stroke-width='3' opacity='.8'/>"
      +"<circle cx='"+o.x+"' cy='150' r='22' fill='"+c+"' opacity='.9'/>"
      +"<path d='M"+(o.x-120)+" 150 H"+(o.x-72)+" M"+(o.x+72)+" 150 H"+(o.x+120)+"' stroke='"+c+"' stroke-opacity='.5'/>"
      +"<path d='M0 306 H640' stroke='#ffffff' stroke-opacity='.08'/>";
  },
  chair:function(c,o){
    var x=o.x-60;
    return "<g fill='"+c+"' opacity='.55'>"
      +"<rect x='"+(x+10)+"' y='120' width='14' height='150' rx='4'/>"
      +"<rect x='"+(x+10)+"' y='170' width='110' height='12' rx='4'/>"
      +"<rect x='"+(x+108)+"' y='170' width='12' height='100' rx='4'/>"
      +"<rect x='"+(x+56)+"' y='256' width='10' height='18'/>"
      +"<rect x='"+(x+108)+"' y='256' width='10' height='18'/></g>"
      +"<ellipse cx='"+(x+66)+"' cy='290' rx='90' ry='10' fill='#000000' opacity='.45'/>";
  },
  dune:function(c,o){
    return "<path d='M0 300 q120 -70 240 -20 q100 42 200 -6 q110 -54 200 12 V360 H0 Z' fill='#000000' opacity='.45'/>"
      +"<path d='M0 288 q140 -54 260 -6 q120 48 380 -8' fill='none' stroke='"+c+"' stroke-opacity='.55' stroke-width='1.5'/>"
      +"<circle cx='"+o.x+"' cy='126' r='54' fill='"+c+"' opacity='.75'/>"
      +"<circle cx='"+o.x+"' cy='126' r='100' fill='"+c+"' opacity='.08'/>";
  },
  crown:function(c,o){
    var x=o.x-90;
    return "<path d='M"+x+" 200 L"+(x+30)+" 110 L"+(x+90)+" 168 L"+(x+150)+" 110 L"+(x+180)+" 200 Z' fill='"+c+"' opacity='.55'/>"
      +"<path d='M"+x+" 200 L"+(x+30)+" 110 L"+(x+90)+" 168 L"+(x+150)+" 110 L"+(x+180)+" 200 Z' fill='none' stroke='#ffffff' stroke-opacity='.22'/>"
      +"<rect x='"+(x-6)+"' y='200' width='192' height='12' fill='"+c+"' opacity='.7'/>";
  },
  ship:function(c,o){
    var x=o.x-100;
    return "<path d='M"+x+" 250 q90 34 200 0 l-24 46 H"+(x+24)+" Z' fill='#000000' opacity='.75'/>"
      +"<path d='M"+(x+100)+" 244 V96' stroke='"+c+"' stroke-width='3'/>"
      +"<path d='M"+(x+104)+" 108 q54 24 0 60 Z' fill='"+c+"' opacity='.6'/>"
      +"<path d='M0 262 H640' stroke='"+c+"' stroke-opacity='.35'/>"
      +"<path d='M0 288 q80 10 160 0 q80 -10 160 0 q80 10 160 0 q80 -10 160 0' fill='none' stroke='"+c+"' stroke-opacity='.18'/>";
  },
  orbit:function(c,o){
    return "<circle cx='"+o.x+"' cy='146' r='60' fill='"+c+"' opacity='.75'/>"
      +"<ellipse cx='"+o.x+"' cy='146' rx='150' ry='44' fill='none' stroke='"+c+"' stroke-opacity='.55' stroke-width='2' transform='rotate(-18 "+o.x+" 146)'/>"
      +"<circle cx='"+(o.x+138)+"' cy='104' r='8' fill='#ffffff' opacity='.8'/>"
      +"<circle cx='"+o.x+"' cy='146' r='120' fill='"+c+"' opacity='.07'/>";
  },
  spiral:function(c,o){
    return "<g fill='none' stroke='"+c+"' stroke-opacity='.6'>"
      +"<circle cx='"+o.x+"' cy='150' r='30' stroke-width='3'/>"
      +"<circle cx='"+o.x+"' cy='150' r='56' stroke-width='2.5' stroke-opacity='.5'/>"
      +"<circle cx='"+o.x+"' cy='150' r='84' stroke-width='2' stroke-opacity='.38'/>"
      +"<circle cx='"+o.x+"' cy='150' r='112' stroke-width='1.6' stroke-opacity='.26'/>"
      +"<circle cx='"+o.x+"' cy='150' r='140' stroke-width='1.2' stroke-opacity='.16'/></g>";
  },
  arch:function(c,o){
    var x=o.x-66;
    return "<path d='M"+x+" 300 V150 q0 -66 66 -66 q66 0 66 66 V300 Z' fill='"+c+"' opacity='.16'/>"
      +"<path d='M"+x+" 300 V150 q0 -66 66 -66 q66 0 66 66 V300' fill='none' stroke='"+c+"' stroke-width='3' stroke-opacity='.8'/>"
      +"<path d='M"+(x+18)+" 300 V166 q0 -34 48 -34 q48 0 48 34 V300 Z' fill='"+c+"' opacity='.45'/>";
  },
  stairs:function(c,o){
    var s="<g fill='"+c+"' opacity='.45'>";
    for(var i=0;i<6;i++){ s+="<rect x='"+(o.x-150+i*44)+"' y='"+(290-i*34)+"' width='44' height='"+(12)+"'/>"; }
    return s+"</g><path d='M"+(o.x-150)+" 300 H"+(o.x+150)+"' stroke='"+c+"' stroke-opacity='.4'/>";
  },
  cat:function(c,o){
    var x=o.x-30;
    return "<path d='M"+x+" 300 V210 q0 -50 54 -50 q54 0 54 50 V300 Z' fill='#000000' opacity='.65'/>"
      +"<circle cx='"+(x+54)+"' cy='168' r='40' fill='#000000' opacity='.65'/>"
      +"<path d='M"+(x+20)+" 146 l6 -40 26 26 M"+(x+88)+" 146 l-6 -40 -26 26' fill='#000000' opacity='.65'/>"
      +"<path d='M"+(x+96)+" 250 q46 -16 34 -58' stroke='#000000' stroke-opacity='.65' stroke-width='9' fill='none'/>"
      +"<circle cx='"+(x+42)+"' cy='164' r='4' fill='"+c+"'/><circle cx='"+(x+68)+"' cy='164' r='4' fill='"+c+"'/>";
  },
  bell:function(c,o){
    return "<circle cx='"+o.x+"' cy='150' r='26' fill='"+c+"' opacity='.85'/>"
      +"<circle cx='"+o.x+"' cy='150' r='56' fill='none' stroke='"+c+"' stroke-opacity='.5' stroke-width='2'/>"
      +"<circle cx='"+o.x+"' cy='150' r='92' fill='none' stroke='"+c+"' stroke-opacity='.26' stroke-width='1.5'/>"
      +"<rect x='"+(o.x-72)+"' y='240' width='144' height='60' rx='10' fill='"+c+"' opacity='.12'/>";
  },
  terminal:function(c,o){
    var s="<rect x='"+(o.x-130)+"' y='86' width='260' height='160' rx='12' fill='#000000' opacity='.45' stroke='"+c+"' stroke-opacity='.35'/>";
    for(var i=0;i<5;i++){ s+="<rect x='"+(o.x-108)+"' y='"+(112+i*24)+"' width='"+(120-i*16)+"' height='6' rx='3' fill='"+c+"' opacity='"+(0.55-i*0.08)+"'/>"; }
    return s+"<rect x='"+(o.x-108)+"' y='222' width='14' height='8' fill='"+c+"' opacity='.85'/>";
  },
  tower:function(c,o){
    var x=o.x-110;
    var s="<rect x='"+x+"' y='110' width='220' height='190' fill='#000000' opacity='.55'/>";
    for(var r=0;r<4;r++){ for(var cc=0;cc<6;cc++){
      if((r+cc)%5===3) continue;
      s+="<rect x='"+(x+16+cc*34)+"' y='"+(126+r*44)+"' width='20' height='26' fill='"+c+"' opacity='.5'/>";
    }}
    return s+"<rect x='"+x+"' y='110' width='220' height='190' fill='none' stroke='"+c+"' stroke-opacity='.5'/>";
  },
  wave:function(c,o){
    return "<path d='M0 250 q80 -26 160 0 q80 26 160 0 q80 -26 160 0 q80 26 160 0 V360 H0 Z' fill='#000000' opacity='.5'/>"
      +"<path d='M0 234 q80 -26 160 0 q80 26 160 0 q80 -26 160 0 q80 26 160 0' fill='none' stroke='"+c+"' stroke-opacity='.5' stroke-width='1.5'/>"
      +"<circle cx='"+o.x+"' cy='96' r='44' fill='"+c+"' opacity='.6'/>";
  },
  figure:function(c,o){
    return "<circle cx='"+o.x+"' cy='120' r='22' fill='#000000' opacity='.8'/>"
      +"<path d='M"+(o.x-30)+" 300 q0 -96 30 -96 q30 0 30 96 Z' fill='#000000' opacity='.8'/>"
      +"<path d='M"+(o.x-70)+" 300 H"+(o.x+70)+"' stroke='"+c+"' stroke-opacity='.35'/>"
      +"<path d='M"+(o.x-30)+" 140 L"+(o.x+30)+" 300' stroke='"+c+"' stroke-opacity='.12'/>";
  },
  paper:function(c,o){
    var s="";
    for(var i=3;i>=0;i--){
      s+="<rect x='"+(o.x-110+i*10)+"' y='"+(104+i*12)+"' width='180' height='120' rx='4' fill='"+c+"' opacity='"+(0.06+i*0.05)+"' transform='rotate("+(-4+i*2)+" "+(o.x+20)+" 160)'/>";
    }
    return s+"<path d='M"+(o.x-10)+" 150 h80 M"+(o.x-10)+" 170 h56' stroke='#ffffff' stroke-opacity='.25' stroke-width='2'/>";
  },
  cross:function(c,o){
    return "<rect x='"+(o.x-16)+"' y='96' width='32' height='112' fill='"+c+"' opacity='.75'/>"
      +"<rect x='"+(o.x-56)+"' y='136' width='112' height='32' fill='"+c+"' opacity='.75'/>"
      +"<circle cx='"+o.x+"' cy='152' r='86' fill='"+c+"' opacity='.08'/>";
  }
};

/* --- 공통 배경 --- */
function art(a, v){
  a = a || {};
  v = v || 0;
  var c1 = a.c1 || '#080a12', c2 = a.c2 || '#171d33', c3 = a.c3 || '#8ea6ff';
  var ox = { moon:470, ink:430, key:420, spire:440, grid:430, lens:440, chair:430, dune:440,
             crown:420, ship:410, orbit:430, spiral:440, arch:430, stairs:440, cat:470,
             bell:440, terminal:430, tower:430, wave:440, figure:430, paper:430, cross:440 };
  var o = { x: (ox[a.m] || 440) + (v === 1 ? -36 : v === 2 ? 26 : v === 3 ? -12 : 0) };
  var f = MOTIF[a.m] || MOTIF.moon;
  var fogY = 168 + v*7;
  var s = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360' preserveAspectRatio='xMidYMid slice'>"
    + "<defs>"
    + "<linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>"
    + "<stop offset='0' stop-color='"+c1+"'/><stop offset='.55' stop-color='"+c2+"'/><stop offset='1' stop-color='"+c1+"'/></linearGradient>"
    + "<radialGradient id='gl' cx='.7' cy='.3' r='.8'>"
    + "<stop offset='0' stop-color='"+c3+"' stop-opacity='"+(0.20 + v*0.05)+"'/><stop offset='1' stop-color='"+c3+"' stop-opacity='0'/></radialGradient>"
    + "<linearGradient id='fog' x1='0' y1='0' x2='0' y2='1'>"
    + "<stop offset='0' stop-color='"+c3+"' stop-opacity='0'/><stop offset='1' stop-color='"+c1+"' stop-opacity='.85'/></linearGradient>"
    + "<pattern id='gr' width='3' height='3' patternUnits='userSpaceOnUse'>"
    + "<circle cx='1' cy='1' r='.5' fill='#ffffff' fill-opacity='.055'/></pattern>"
    + "</defs>"
    + "<rect width='640' height='360' fill='url(#bg)'/>"
    + "<rect width='640' height='360' fill='url(#gl)'/>"
    + "<g transform='translate("+(v===2?18:0)+","+(v===1?-6:0)+")'>" + f(c3, o) + "</g>"
    + "<rect x='0' y='"+fogY+"' width='640' height='"+(360-fogY)+"' fill='url(#fog)' opacity='.9'/>"
    + "<rect width='640' height='360' fill='url(#gr)'/>"
    + "<path d='M-40 400 L300 -60 L350 -60 L10 400 Z' fill='#ffffff' opacity='.028'/>"
    + "<rect x='16.5' y='16.5' width='607' height='327' fill='none' stroke='#ffffff' stroke-opacity='.055'/>"
    + "<rect x='22.5' y='22.5' width='595' height='315' fill='none' stroke='#ffffff' stroke-opacity='.025'/>"
    + "<g opacity='.5' stroke='"+c3+"' stroke-width='1.4'>"
    + "<path d='M38 44 H78'/><path d='M38 52 H64'/><path d='M38 60 H52'/></g>"
    + "<rect x='38' y='286' width='22' height='1.4' fill='"+c3+"' opacity='.5'/>"
    + "<rect width='640' height='360' fill='none' stroke='#ffffff' stroke-opacity='.05'/>"
    + "</svg>";
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}

window.SGart = {
  cover: function(a){ return art(a, 0); },
  plates: function(a){
    var out = {}, k = ['a','b','c','d'];
    for(var i=0;i<4;i++) out[k[i]] = art(a, i);
    return out;
  },
  uri: art
};
})();
