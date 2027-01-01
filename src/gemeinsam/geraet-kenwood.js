/* Copyright (C) 2026 Johannes Osterberg, DN9ABC. Befehle und Umrechnungen nach Hamlib (https://github.com/Hamlib/Hamlib, LGPL 2.1 oder neuer),
   Copyright (C) der dort genannten Autoren, Namen in QUELLEN.md. SPDX-License-Identifier: GPL-3.0-or-later */
/* ---------- Kenwood, Elecraft K4 und QRP Labs QMX ----------
   ACHTUNG: „TX;“ ist hier keine Abfrage, sondern schaltet den Sender ein. Ob gesendet wird, sagt bei Kenwood „IF;“, beim K4 und beim QMX „TQ;“.
   Setzbefehle bleiben unbeantwortet. Deshalb hängt an jedem ein „ID;“: Kommt vorher ein „?“, wurde er abgelehnt. */
function kenwoodLink(L,p){
  const G=guard(p.swr),emit=t=>onData(t+';'),wr=L.write,Q=[],k4=p.art==='k4',qmx=p.art==='qmx';let buf='',wait=null,busy=false,meter=false;
  const talk=(cmd,pre,set)=>new Promise(res=>{const w={pre,set,err:false,done:r=>{clearTimeout(t);if(wait===w)wait=null;res(r)}},t=setTimeout(()=>w.done(undefined),400);wait=w;wr(cmd).catch(()=>w.done(undefined))});
  // Antwort: Text hinter dem Befehl, null abgelehnt, undefined keine Antwort
  const get=(c,pre=c)=>talk(c+';',pre,false),set=async(...C)=>{for(const c of C)if(await talk(c+';ID;','ID',true)===null)return emit('?')};
  const zeig=(r,f)=>r===null?emit('?'):r===undefined?undefined:emit(f(r));
  L.raw=null;L.no=p.no;
  L.onText=t=>{buf+=t;let i;while((i=buf.indexOf(';'))>=0){const f=buf.slice(0,i).replace(/[^\x20-\x7e]/g,'');buf=buf.slice(i+1);const w=wait;if(!w)continue;
    if(/^[?EO]$/.test(f)){if(w.set)w.err=true;else w.done(null)}else if(f.startsWith(w.pre))w.done(w.set?w.err?null:'':f.slice(w.pre.length))}if(buf.length>500)buf=''};
  // Betriebsarten der neueren Kenwood (OM/SF) → FTX-1 und zurück
  const OM={1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',9:'9',A:'E',B:'E',C:'8',D:'C',E:'A',F:'A'},MO={1:'1',2:'2',3:'3',7:'7',4:'4',B:'4',5:'5',D:'5',6:'6',9:'9',8:'C',C:'D',A:'E'};
  async function modeGet(){let r;
    if(qmx)return zeig(await get('MD'),x=>'MD0'+({6:'C',9:'8',8:'0'}[x[0]]||x[0])); // 6 ist DiGi, 8 der SWR-Abgleich
    if(p.art===990)return zeig(await get('OM0'),x=>'MD0'+(OM[x[0]]||'0'));
    if(p.art===890)return zeig(await get('SF0'),x=>'MD0'+(OM[x[11]]||'0'));
    r=await get('MD');if(!r)return zeig(r);const m=r[0];
    if(k4){if(!'69'.includes(m))return emit('MD0'+m);const d=await get('DT');return emit('MD0'+(d?.[0]==='0'?m==='6'?'C':'8':m))}
    const d=await get('DA');return emit('MD0'+(d?.[0]==='1'?{1:'8',2:'C',4:'A'}[m]||m:m))}
  async function modeSet(c){
    if(qmx){const m={C:'6',8:'9'}[c]||c;return'1235679'.includes(m)&&!(m===c&&'69'.includes(c))?set('MD'+m):emit('?')}
    if(p.art===990)return MO[c]?set('OM0'+MO[c]):emit('?');
    if(p.art===890){const r=await get('SF0');if(!r||!MO[c])return emit('?');return set('SF0'+r.slice(0,11)+MO[c]+r.slice(12))}
    // K4: Ein Wechsel mit DT kann die gemerkte Seitenlage zurückholen, deshalb MD danach noch einmal
    const data={8:'1',C:'2',A:'4'}[c],b={B:'4',D:'5',E:'6'}[c]||c;
    if(k4)return c==='C'||c==='8'?set('MD6','DT0',c==='C'?'MD6':'MD9'):/^[1-7]$/.test(b)?set('MD'+b):emit('?');
    return data?set('MD'+data,'DA1'):/^[1-79]$/.test(b)?set('MD'+b,...'1245'.includes(b)?['DA0']:[]):emit('?')}
  /* Anzeigen beim Senden. 590 und K4 liefern alle auf einmal, 890 und 990 müssen dafür erst eingeschaltet werden (1 = ALC, 2 = SWR). */
  async function meterGet(q){
    if(qmx)return q==='RM5'?zeig(await get('PC'),x=>'RM5'+pad(Math.min(255,Math.round((+x||0)/p.w/10*255)),3)+'000'):q==='RM6'?zeig(await get('SW'),x=>'RM6'+pad(Math.min(255,+x?G.swr(+x):0),3)+'000'):emit('?');
    if(k4){const r=await get('TM');if(!r||!/^\d{12}/.test(r))return zeig(r,()=>'?');const[alc,,fwd,swr]=r.match(/\d{3}/g).map(Number);
      return emit(q+pad(Math.min(255,q==='RM6'?G.swr(swr):q==='RM4'?Math.max(0,alc-4)*8:Math.round(fwd/p.w*255)),3)+'000')}
    if(q==='RM5')return zeig(await get(p.art===890?'SM':'SM0'),x=>'RM5'+pad(Math.min(255,Math.round(+x/p.s*255)),3)+'000');
    if(p.art!==590&&!meter){meter=true;await set('RM11','RM21')}
    const nr=p.art===590?{RM6:'1',RM4:'3'}[q]:{RM6:'2',RM4:'1'}[q];
    return zeig(await get('RM','RM'+nr),x=>q+pad(Math.min(255,q==='RM6'?G.swr(+x):Math.round(+x*64/p.alc)),3)+'000')}
  async function one(q){let m;const k=q.slice(0,3),v=q.slice(3);
    if(q==='FA')return zeig(await get('FA'),x=>'FA'+x.slice(-9));if(m=/^FA(\d{9})$/.exec(q))return set('FA'+pad(m[1],11));
    if(q==='MD0')return modeGet();if(m=/^MD0(.)$/.exec(q))return modeSet(m[1]);
    if(q==='TX')return zeig(await get(k4||qmx?'TQ':'IF'),x=>'TX'+((k4||qmx?x[0]:x[26])==='1'?1:0));
    // Split ist auch an, wenn das Gerät gar nicht auf VFO A hört
    if(q==='ST')return k4||qmx?zeig(await get('FT'),x=>'ST'+(x[0]==='1'?1:0)):zeig(await get('IF'),x=>'ST'+(x[30]==='1'||x[28]!=='0'?1:0));
    if(q==='ST0')return k4||qmx||p.art===590?set('FR0','FT0'):set('TB0','FR0');if(q==='ST1')return emit('?');
    if(q==='FT')return emit('FT0');if(/^FT\d$/.test(q))return;
    if(qmx){if(q==='PC')return emit('PC1'+pad(p.w,3));if(k==='PC1'||q==='RM0')return emit('?');if(q==='RI0')return zeig(await get('SR'),x=>'RI0'+(x[0]==='1'||G.hi?1:0)+'000000')}
    if(q==='PC')return zeig(await get(k4?'PCX':'PC','PC'),x=>'PC2'+pad(x[3]==='L'?Math.round(x.slice(0,3)/10):+x.slice(0,3),3));
    if(m=/^PC\d([\d.]{3,})$/.exec(q)){const w=Math.min(p.w,+m[1]);return set(k4?w<=10?'PC'+pad(Math.max(1,Math.round(w*10)),3)+'L':'PC'+pad(Math.round(w),3)+'H':'PC'+pad(Math.max(5,Math.round(w)),3))}
    if(p.lv[k]){const[c,x]=p.lv[k],t=x/(k==='SQ0'?100:255);return v?set(c+pad(Math.round(v*t),3)):zeig(await get(c),r=>k+pad(Math.min(255,Math.round(+r.slice(0,3)/t)),3))}
    if(p.sw[k]){const z=k==='NL0'?3:k==='RL0'?2:1;return v?set(p.sw[k]+(+v?1:0)):zeig(await get(p.sw[k]),r=>k+pad(r[0]==='0'?0:1,z))}
    if(k==='GT0'&&p.art===890)return v?set('GC'+(4-Math.min(3,+v||2))):zeig(await get('GC'),r=>'GT0'+(r[0]==='0'?0:4-r[0])); // langsam und schnell sind vertauscht
    if(k==='PA0'&&(p.art===590||p.art===890))return v?set('PA'+v):zeig(await get('PA'),r=>'PA0'+r[0]);
    if(k==='RA0'&&p.art===590)return v?set('RA0'+(+v?1:0)):zeig(await get('RA'),r=>'RA0'+(+r.slice(0,2)?1:0));
    if(k==='RA0'&&p.art===890)return v?set('RA'+(+v?1:0)):zeig(await get('RA'),r=>'RA0'+(r[0]==='0'?0:1));
    if(k4&&q==='SH0')return zeig(await get('BW'),x=>'SH00'+pad(Math.min(99,Math.round(x.slice(0,4)/5)),2));if(k4&&(m=/^SH00(\d\d)$/.exec(q)))return set('BW'+pad(m[1]*5,4));
    if(q==='RM0')return zeig(await get(k4||p.art===890?'SM':'SM0'),x=>'RM0'+pad(Math.round(lerp([[0,0],[p.s/2,130],[p.s,255]],+x)),3)+'000');
    if(/^RM[456]$/.test(q))return meterGet(q);if(q==='RI0')return emit('RI0'+(G.hi?1:0)+'000000');
    emit('?')}
  async function pump(){if(busy)return;busy=true;while(Q.length){const j=Q.shift();try{await one(j.q)}catch{}j.res()}busy=false}
  // Senden ein und aus wartet nie auf andere Befehle. TX1 nimmt bei Kenwood den Ton vom DATA-Eingang, beim K4 und beim QMX gibt es nur TX.
  L.write=t=>Promise.all(t.split(';').filter(Boolean).map(q=>{if(q==='TX1')return wr(k4||qmx?'TX;':'TX1;');if(q==='TX0'){G.off();return wr('RX;')}return new Promise(res=>{Q.push({q,res});pump()})}));
  return L}
