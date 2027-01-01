/* Copyright (C) 2026 Johannes Osterberg, DN9ABC. Befehle und Umrechnungen nach Hamlib (https://github.com/Hamlib/Hamlib, LGPL 2.1 oder neuer),
   Copyright (C) der dort genannten Autoren, Namen in QUELLEN.md. SPDX-License-Identifier: GPL-3.0-or-later */
/* ---------- Andere Yaesu-Geräte ----------
   Fast dieselben Befehle wie am FTX-1, einige sind kürzer oder heißen anders. Was nicht in der Liste steht, geht nicht hinaus,
   denn manche Befehle bedeuten bei anderen Geräten etwas anderes (VM zum Beispiel schaltet um statt abzufragen). */
const YAESU_OK=/^(ID|TX[01]?|FA(\d{9})?|(MD|NA|BC|GT|PA|RA)0.?|SH0(\d{3})?|(AG|SQ|RG)0(\d{3})?|IS0(0[+-]\d{4})?|(BP|CO)0\d(\d{3,4})?|SS0[0-8].{0,5}|DA\d*|RM[456]|RI0|FT\d?|ST\d?)$/;
function yaesuLink(L,p){
  const G=guard(p.swr),emit=t=>onData(t+';'),wr=L.write;let buf='',long='',nb='0',nr='0';
  const out=q=>{let m;
    if(q==='TX0')G.off();
    if(m=/^EX(\d{6})(\d*)$/.exec(q)){const x=p.ex.find(e=>exKey(e[0])===exKey(m[1]));return x?'EX'+x[0]+m[2]:emit('?')}
    if(q==='RM0')return'SM0';
    if(m=/^PC\d(\d{3})$/.exec(q))return'PC'+m[1];if(q==='PC')return q;if(q.startsWith('PC'))return emit('?');
    // Störaustaster und Rauschminderung: am FTX-1 ein Wert, hier Schalter und Stufe getrennt
    if(q==='NL0')return'NB0;NL0';if(m=/^NL0(\d{3})$/.exec(q))return+m[1]?q+';NB01':'NB00';
    if(q==='RL0')return'NR0;RL0';if(m=/^RL0(\d\d)$/.exec(q))return+m[1]?q+';NR01':'NR00';
    if(!YAESU_OK.test(q))return emit('?');
    if(p.sh3){if(m=/^SH00(\d\d)$/.exec(q))return'SH0'+long+m[1];if(m=/^IS00([+-]\d{4})$/.exec(q))return'IS0'+m[1]}
    if(p.noST){if(q==='ST')return emit('ST0');if(q.startsWith('ST'))return}
    if(p.ft2&&/^FT\d$/.test(q))return'FT'+(+q[2]+2);
    return q};
  const inn=f=>{let m;
    if(p.sh3){if(m=/^SH0(\d?)(\d\d)$/.exec(f)){long=m[1];return'SH00'+m[2]}if(m=/^IS0([+-]\d{4})$/.exec(f))return'IS00'+m[1]}
    if((m=/^EX(\d+)$/.exec(f))&&p.exw<6)return exKey(m[1].slice(0,p.exw))+m[1].slice(p.exw);
    if(m=/^SM0(\d{3})$/.exec(f))return'RM0'+m[1]+'000';
    if(m=/^RM6(\d{3})/.exec(f))return'RM6'+pad(G.swr(+m[1]),3)+'000';if(m=/^RM(\d)(\d{3})$/.exec(f))return f+'000';
    if(m=/^PC(\d{3})$/.exec(f))return'PC2'+m[1];
    if(m=/^RI0(\d)/.exec(f))return'RI0'+(G.hi?1:m[1])+'000000';
    if(m=/^NB0(\d)/.exec(f)){nb=m[1];return}if(m=/^NL0(\d{3})$/.exec(f))return'NL0'+pad(nb==='0'?0:Math.max(1,+m[1]),3);
    if(m=/^NR0(\d)/.exec(f)){nr=m[1];return}if(m=/^RL0(\d\d)$/.exec(f))return'RL0'+pad(nr==='0'?0:Math.max(1,+m[1]),2);
    if(m=/^FT([23])$/.exec(f))return'FT'+(m[1]-2);
    return f};
  L.no=p.no;L.raw=null;
  L.onText=t=>{buf+=t;let i;while((i=buf.indexOf(';'))>=0){const f=buf.slice(0,i).replace(/[^\x20-\x7e]/g,'');buf=buf.slice(i+1);const a=inn(f);if(a)emit(a)}if(buf.length>500)buf=''};
  L.write=async t=>{let s='';for(const q of t.split(';').filter(Boolean)){const x=out(q);if(x)s+=x+';'}if(s)await wr(s)};
  return L}
