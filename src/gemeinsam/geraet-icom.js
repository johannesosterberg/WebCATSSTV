/* Copyright (C) 2026 Johannes Osterberg, DN9ABC. Befehle und Umrechnungen nach Hamlib (https://github.com/Hamlib/Hamlib, LGPL 2.1 oder neuer),
   Copyright (C) der dort genannten Autoren, Namen in QUELLEN.md. SPDX-License-Identifier: GPL-3.0-or-later */
/* ---------- Icom ----------
   CI-V ist binär: FE FE Empfänger Absender Befehl … FD. Befehle laufen einzeln nacheinander, Senden ein und aus kommt immer zuerst dran. */
const civ=(to,...b)=>new Uint8Array([0xFE,0xFE,to,0xE0,...b,0xFD]);
/* Zahlen stecken als BCD in den Bytes, bei Frequenzen die kleinsten Stellen zuerst */
const bcd=(n,k)=>{const o=[];for(let i=0;i<k;i++){o.push(n%10|Math.floor(n/10)%10<<4);n=Math.floor(n/100)}return o},unbcd=a=>[...a].reverse().reduce((s,x)=>s*100+(x>>4)*10+(x&15),0);
function civReader(cb){let b=[];return u=>{for(const x of u){if(x===0xFE&&b.length&&b.at(-1)!==0xFE)b=[];b.push(x);if(x===0xFD){let i=0;while(b[i]===0xFE)i++;if(i>=2&&b.length-i>=4)cb(b[i],b[i+1],b.slice(i+2,-1));b=[]}if(b.length>80)b=[]}}}
/* Adresse suchen: erst Rundruf, dann jede bekannte Adresse. Befehl 19 00 fragt nur die Kennung ab. */
async function civFind(L){let hit=null;L.raw=civReader((to,from,d)=>{if(to===0xE0&&ICOM[from]&&(d[0]===0x19||hit===null))hit=from});
  for(const a of[0,...Object.keys(ICOM).map(Number)]){await L.bytes(civ(a,0x19,0)).catch(()=>{});await sleep(60);if(hit!==null)break}if(hit===null)await sleep(150);L.raw=null;return hit}
function icomLink(L,addr){
  const p=ICOM[addr],G=guard(p.swr),emit=t=>onData(t+';'),Q=[],fil={};let wait=null,busy=false,hz=0,md=0;
  // Betriebsarten: CI-V → FTX-1, D: mit DATA, R: zurück als [Betriebsart, DATA]
  const M={0:'1',1:'2',2:'5',3:'3',4:'6',5:'4',7:'7',8:'9'},D={0:'8',1:'C',5:'A'},R={1:[0,0],2:[1,0],5:[2,0],D:[2,0],3:[3,0],6:[4,0],4:[5,0],B:[5,0],7:[7,0],9:[8,0],8:[0,1],C:[1,1],A:[5,1]};
  const max=()=>hz>4e8&&p.uhf||hz>1.4e8&&hz<1.5e8&&p.vhf||p.w,two=d=>unbcd([...d].reverse()),b2=v=>bcd(Math.max(0,Math.min(255,Math.round(v))),2).reverse();
  L.raw=civReader((to,from,d)=>{if(to!==0xE0||from!==addr||!wait)return;const w=wait;if(d[0]===0xFA)w.done(null);else if(d[0]===0xFB){if(w.set)w.done([])}else if(!w.set&&w.b.every((x,i)=>x===d[i]))w.done(d.slice(w.b.length))});
  // Antwort: Daten, null abgelehnt, undefined keine Antwort
  const talk=(b,set)=>new Promise(res=>{const w={b,set,done:r=>{clearTimeout(t);if(wait===w)wait=null;res(r)}},t=setTimeout(()=>w.done(undefined),300);wait=w;L.bytes(civ(addr,...b)).catch(()=>w.done(undefined))});
  const get=async(b,f)=>{const r=await talk(b,false);if(r)emit(f(r));else if(r===null)emit('?')},set=async(...L)=>{for(const b of L)if(await talk(b,true)===null)return emit('?')};
  const setMode=(m,d,f)=>p.alt?set([6,m,f],[0x1A,6,d,d?f:0]):set([0x26,0,m,d,f]);
  // Regler 14 xx, 0 bis 255. k: Teiler zwischen App und Gerät
  const LV={AG0:[1,1],SQ0:[3,2.55],RG0:[2,1]};
  // Schalter 16 xx mit Stufe 14 xx: am FTX-1 ein gemeinsamer Wert, 0 heißt aus
  const ST2={NL0:[0x22,0x12,3],RL0:[0x40,6,2]};
  // Anzeige am Gerät: SPAN zählt bei Icom zu jeder Seite einzeln, deshalb die halben Werte
  const SPANS={2:2500,3:5000,4:10000,5:25000,6:50000,7:100000,8:250000,9:500000},SCM={0:'4',1:'A',2:'7',3:'A'};
  async function one(q){let m;const k=q.slice(0,3),v=q.slice(3);
    if(q==='FA')return get(p.alt?[3]:[0x25,0],d=>{hz=unbcd(d);return'FA'+pad(hz,9)});if(m=/^FA(\d{9})$/.exec(q))return set(p.alt?[5,...bcd(+m[1],5)]:[0x25,0,...bcd(+m[1],5)]);
    if(q==='MD0'){let d;if(p.alt){const a=await talk([4],false),b=a&&await talk([0x1A,6],false);if(!a)return a===null?emit('?'):undefined;d=[a[0],b?b[0]:0,a[1]]}else{d=await talk([0x26,0],false);if(!d)return d===null?emit('?'):undefined}
      md=d[0];const c=(d[1]?D[d[0]]:M[d[0]])||'0';if(d[2]>=1&&d[2]<=3)fil[c]=d[2];return emit('MD0'+c)}
    if((m=/^MD0(.)$/.exec(q))&&R[m[1]])return setMode(...R[m[1]],fil[m[1]]||1);
    if(q==='SH0')return md===5?emit('?'):get([0x1A,3],d=>'SH00'+pad(unbcd(d),2));if(m=/^SH00(\d\d)$/.exec(q))return set([0x1A,3,...bcd(+m[1],1)]);
    if(m=/^EX00(\d{4})(\d?)$/.exec(q)){if(!p.ex.some(x=>x[0]===m[1]))return emit('?');const b=[0x1A,5,...bcd(+m[1],2).reverse()];return m[2]?set([...b,+m[2]]):get(b,d=>'EX00'+m[1]+unbcd(d))}
    if(q==='TX')return get([0x1C,0],d=>'TX'+(d[0]?1:0));if(q==='TX1')return set([0x1C,0,1]);if(q==='TX0'){G.off();return set([0x1C,0,0])}
    if(q==='ST')return get([0x0F],d=>'ST'+(d[0]===1?1:0));if(m=/^ST(\d)$/.exec(q))return set([0x0F,+m[1]]);
    if(q==='FT')return emit('FT0');if(/^FT\d$/.test(q))return;
    if(q==='PC')return get([0x14,0x0A],d=>{const v=two(d)/255*max();return'PC'+(p.w>10?2:1)+(p.w>10?pad(Math.round(v),3):String(Math.max(.5,Math.round(v*2)/2)).padStart(3,'0'))});
    if(m=/^PC\d([\d.]{3,})$/.exec(q))return set([0x14,0x0A,...b2(+m[1]/max()*255)]);
    if(LV[k]){const[c,t]=LV[k];if(!v)return get([0x14,c],d=>k+pad(Math.round(two(d)/t),3));if(/^\d{3}$/.test(v))return set([0x14,c,...b2(+v*t)])}
    if(ST2[k]){const[s,c,z]=ST2[k],r=await talk([0x16,s],false);if(!r)return r===null?emit('?'):undefined;const l=await talk([0x14,c],false),n=l?Math.max(1,Math.round(two(l)/25.5)):1;
      if(!v)return emit(k+pad(r[0]?n:0,z));if(!+v)return set([0x16,s,0]);return+v!==n&&l?set([0x14,c,...b2(+v*25.5)],[0x16,s,1]):set([0x16,s,1])}
    if(k==='BC0')return v?set([0x16,0x41,+v?1:0]):get([0x16,0x41],d=>'BC0'+(d[0]?1:0));
    if(k==='GT0')return v?set([0x16,0x12,Math.min(3,+v||2)]):get([0x16,0x12],d=>'GT0'+d[0]);
    if(k==='PA0')return v?set([0x16,2,+v]):get([0x16,2],d=>'PA0'+d[0]);
    if(k==='RA0'&&p.att)return v?set([0x11,+v?bcd(p.att,1)[0]:0]):get([0x11],d=>'RA0'+(d[0]?1:0));
    if(p.lcd&&q==='DA')return get([0x14,0x19],d=>'DA'+pad(two(d),3));if(p.lcd&&(m=/^DA(\d{3})$/.exec(q)))return set([0x14,0x19,...b2(+m[1])]);
    if(q==='SS05')return get([0x27,0x15,0],d=>{const h=unbcd(d.slice(0,5));return'SS05'+(Object.keys(SPANS).find(x=>SPANS[x]===h)||0)+'0000'});
    if((m=/^SS05(\d)0000$/.exec(q))&&SPANS[m[1]])return set([0x27,0x15,0,...bcd(SPANS[m[1]],5)]);
    if(q==='SS06')return get([0x27,0x14,0],d=>'SS06'+(SCM[d[0]]||'4')+'0000');if(m=/^SS06(.)0000$/.exec(q))return set([0x27,0x14,0,{4:0,7:2,A:1}[m[1]]??0]);
    if(q==='SS04')return get([0x27,0x19,0],d=>'SS04'+(d[2]?'-':'+')+pad(two(d.slice(0,2))/100|0,2)+'.'+(Math.floor(two(d.slice(0,2))/10)%10));
    if(m=/^SS04([+-])(\d\d)\.(\d)$/.exec(q))return set([0x27,0x19,0,...bcd(+m[2]*100+m[3]*10,2).reverse(),m[1]==='-'?1:0]);
    if(q==='RM0')return get([0x15,2],d=>'RM0'+pad(Math.round(lerp([[0,0],[120,130],[241,255]],two(d))),3)+'000');
    if(q==='RM5')return get([0x15,0x11],d=>'RM5'+pad(two(d),3)+'000');
    if(q==='RM6')return get([0x15,0x12],d=>'RM6'+pad(G.swr(two(d)),3)+'000');
    if(q==='RM4')return get([0x15,0x13],d=>'RM4'+pad(Math.min(255,Math.round(two(d)*64/120)),3)+'000');
    if(q==='RI0')return emit('RI0'+(G.hi?1:0)+'000000');
    emit('?')}
  async function pump(){if(busy)return;busy=true;while(Q.length){const j=Q.shift();try{await one(j.q)}catch{}j.res()}busy=false}
  L.write=t=>Promise.all(t.split(';').filter(Boolean).map(q=>new Promise(res=>{const j={q,res};if(/^TX\d$/.test(q)){const i=Q.findIndex(x=>!/^TX\d$/.test(x.q));Q.splice(i<0?Q.length:i,0,j)}else Q.push(j);pump()})));
  return L}
