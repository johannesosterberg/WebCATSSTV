/* ---------- CAT-Verkehr ----------
   Die App spricht immer die Befehle des FTX-1, für andere Geräte übersetzt geraete-tabelle.js.
   Jede App legt vorher TAKT fest: oft, selten und beim Senden abgefragte Werte. */
/* Uhr der App: Computeruhr plus Korrektur in ms (nach den empfangenen Stationen ausgeglichen) */
let clkOff=0;const clk=()=>Date.now()+clkOff;
const FMIN=30000,FMAX=470000000;
const MODES={1:'LSB',2:'USB',3:'CW-U',7:'CW-L',5:'AM',D:'AM-N',4:'FM',B:'FM-N',H:'C4FM-DN',I:'C4FM-VW',8:'DATA-L',C:'DATA-U',A:'DATA-FM',F:'DATA-FM-N',6:'RTTY-L',9:'RTTY-U',E:'PSK'};

/* ---------- Zustand ---------- */
const st={};let na=new Set(),hold={};
const mode=s=>st['MD'+s]||'',freq=s=>+(st[s?'FB':'FA']||0);

let link=null,pending=null,rxBuf='',sets=new Map(),misses=0,everOk=false;
function send(s){if(!link)return Promise.resolve();return link.write(s).catch(e=>lost('Schreibfehler: '+e.message))}
function onData(t){rxBuf+=t;let i;while((i=rxBuf.indexOf(';'))>=0){const f=rxBuf.slice(0,i).replace(/[^\x20-\x7e]/g,'');rxBuf=rxBuf.slice(i+1);frame(f)}
  if(rxBuf.length>500)rxBuf=''}
function frame(f){
  if(f==='?'){if(!pending)return;
    // Bei "Setzen + Lesen" gehört das erste "?" zum Setzbefehl, die Leseantwort folgt noch.
    if(pending.set&&!pending.err){pending.err=true;return}
    pending.done('reject');return}
  apply(f);if(pending&&f.startsWith(pending.prefix)&&f.length>pending.prefix.length)pending.done('ok')}
function exchange(set,read,ms=700){return new Promise(res=>{
  const p={set,prefix:read.slice(0,-1),err:false,done:r=>{clearTimeout(p.t);if(pending===p)pending=null;res({r,err:p.err})}};
  p.t=setTimeout(()=>p.done('timeout'),ms);pending=p;send((set||'')+read)})}
/* Setzbefehle werden je Schlüssel zusammengefasst: beim Ziehen zählt nur der letzte Wert. */
function put(key,set,read,val){if(!link||link.no?.test(set))return;
  if(val!==undefined){st[key]=val;hold[key]=clk()+900}
  sets.set(key,{set,read});draw()}
async function run(L){let fi=0,si=0;
  while(link===L){
    const [k]=sets.keys();
    if(k!==undefined){const j=sets.get(k);sets.delete(k);const x=await exchange(j.set,j.read);
      if(x.err){delete hold[k];note('Das Funkgerät hat den Befehl '+j.set+' abgelehnt. Er ist in dieser Betriebsart oder Ausstattung nicht verfügbar.');const again=await exchange('',j.read);tally(again.r)}
      else tally(x.r);
      if(j.cb)j.cb(x.r);
      continue}
    let q;const tx=st.TX&&st.TX!=='0';
    const list=tx?TAKT.senden:TAKT.oft;
    if(fi<list.length)q=list[fi++];
    else{fi=0;q=TAKT.selten[si++%TAKT.selten.length];if(na.has(q))continue}
    const x=await exchange('',q);tally(x.r);
    if(x.r==='reject'){na.add(q);draw()}
    await sleep(12);
  }}
function tally(r){if(r!=='timeout'){if(misses>=4)status('Verbunden','ok');misses=0;return}
  if(++misses===4)status('Funkgerät antwortet nicht','bad')}

function apply(f){const c=f.slice(0,2),v=f.slice(2);let k,x;
  if(c==='FA'||c==='FB'){if(!/^\d{9}$/.test(v))return;k=c;x=v}
  else if(['AG','RG','SQ','NL','SM'].includes(c)){if(!/^[01]\d{3}$/.test(v))return;k=c+v[0];x=+v.slice(1)}
  else if(c==='RL'){k=c+v[0];x=+v.slice(1)}
  else if(c==='SH'){k=c+v[0];x=+v.slice(2)}
  else if(['MD','GT','BC','NA','PA','RA'].includes(c)){if(v.length!==2)return;k=c+v[0];x=v[1]}
  else if(c==='RM'){if(!/^\d{7}$/.test(v))return;if(v[0]==='0'){apply('SM0'+v.slice(1,4));apply('SM1'+v.slice(4));return}k=c+v[0];x=+v.slice(1,4)}
  else if(c==='PC'){k=c;x=+v.slice(1);st.PCh=v[0]}
  else if(c==='RI'){if(v.length!==8)return;k='RI';x=v[1]}
  else if(c==='DA'){if(!/^(\d{3}|\d{6}|\d{8})$/.test(v))return;k=c;x=v}
  else if(c==='EX'){k=c+v.slice(0,6);x=v.slice(6)}
  else if(c==='MG'){k=c;x=+v}
  else if(c==='AC'){k=c;x=v[2];st.ACp=v.slice(0,2)}
  else if(['TX','ST','FT','LK','ID'].includes(c)){k=c;x=v}
  else return;
  if(typeof x==='number'&&Number.isNaN(x))return;
  if(hold[k]>clk())return;
  if(c==='MD'&&st[k]!==x)na.clear();
  if(k==='TX'&&x==='1'&&!keyed&&clk()-releasedAt<2000)send('TX0;'); // Sicherheitsnetz nach dem Loslassen
  if(st[k]!==x){st[k]=x;draw()}}

/* ---------- Verbinden ---------- */
let port=null;
function status(t,c=''){$('status').textContent=t;$('status').className=c}
function note(t){$('msg').textContent=RN(t);$('msg').hidden=!t;clearTimeout(note.t);if(t&&link)note.t=setTimeout(()=>note(''),7000)}
function reset(){setRig(myRig);for(const k in st)delete st[k];sets.clear();na.clear();hold={};misses=0;rxBuf='';everOk=false;disarm()}
function begin(label){everOk=true;note('');status(label,'ok');$('connect').textContent='Trennen';$('connect').classList.add('ab');$('connect').disabled=false;$('baud').hidden=true;run(link);draw()}
const KEIN_WEBSERIAL='Dieser Browser unterstützt kein Web Serial. Öffne die Seite in Google Chrome oder Microsoft Edge auf dem Computer.';
async function connect(){
  if(!('serial'in navigator)){note(KEIN_WEBSERIAL);return}
  try{port=await waehlePort()}
  catch(e){note('Es wurde kein Anschluss gewählt.\n• '+(rigName==='FTX-1'?'Wähle im Fenster von Chrome einen Eintrag „CP2105 Dual USB to UART Bridge Controller“ und klicke auf „Verbinden“. Beide Einträge funktionieren.':rigName==='QMX'?'Wähle im Fenster von Chrome den Eintrag „QMX Transceiver“ und klicke auf „Verbinden“.':'Wähle im Fenster von Chrome den Eintrag deines Funkgeräts und klicke auf „Verbinden“. Gibt es zwei, probiere beide.')+'\n• Ist die Liste leer, ist das USB-Kabel nicht verbunden oder das FTX-1 ausgeschaltet.'+(rigInfo(rigName)?.alle?'':'\n• Der K4 erscheint erst, wenn du ihn oben als Funkgerät auswählst.')+'\n• Erscheint gar kein Fenster, öffne die Seite in Google Chrome oder Microsoft Edge.'+(e.name==='NotFoundError'?'':'\n('+e.message+')'));return}
  reset();$('connect').disabled=true;const fest=+$('baud').value,r=await sucheGeraet(port,fest?[fest]:BAUD,t=>status(t));
  if(r?.L){link=r.L;rxBuf='';keepRig(r.n);begin((r.n==='FTX-1'?'Verbunden, ':r.n+' verbunden, ')+r.baud+' Baud');return}
  end();
  if(r?.fehler)return note('Der Anschluss lässt sich nicht öffnen. Läuft ein anderes Programm (z. B. WSJT-X), das ihn belegt?\n'+r.fehler.message);
  note(r?.id?'Dieses Gerät (ID '+r.id+') kennt die App nicht.':'Kein Funkgerät antwortet. Bitte prüfen:\n'+(rigName==='FTX-1'?'• Ist das Funkgerät eingeschaltet und beim FTX-1 die MAIN-Firmware mindestens 1.08?':'• Ist das Funkgerät eingeschaltet?')+(rigName.startsWith('IC')?'\n• Icom: Steht die CI-V-Adresse auf Werkseinstellung?':'')+(rigName==='FTX-1'?'\n• Hast du ein anderes Gerät? Wähle es oben zuerst aus, sonst antworten manche Kenwood-Geräte nicht.':'')+(rigName===OFFEN?'\n• Wähle dein Gerät oben aus, sonst antworten manche Kenwood-Geräte nicht.':'')+'\n• Zeigt das Gerät mehrere Anschlüsse? Probiere auch den anderen.')}
function end(){link=null;port=null;pending&&pending.done('timeout');reset();status('Nicht verbunden');$('connect').textContent='Verbinden';$('connect').classList.remove('ab');$('connect').disabled=$('baud').hidden=false;draw()}
async function disconnect(){release();const L=link;if(!L)return;await L.write('TX0;').catch(()=>{});
  if(volBack>0&&st.AG0===0)await L.write('AG0'+pad(volBack,3)+';').catch(()=>{});if(dimBack())await L.write(dimBack()).catch(()=>{})
  link=null;await L.close();end()}
function lost(t){if(!link)return;const L=link,k=keyed;end();L.close();note(t+(k?'\nPrüfe am Funkgerät, ob es noch sendet, und schalte es im Zweifel aus.':''))}
$('connect').onclick=()=>link?disconnect():connect();

/* ---------- Senden ein und aus ---------- */
let keyed=false,releasedAt=0,pttTimer,txSrc=null;
function release(){if(!keyed)return;keyed=false;if(txSrc){const x=txSrc;txSrc=null;x.onended=null;try{x.stop()}catch{}}releasedAt=clk();clearTimeout(pttTimer);send('TX0;');draw()}
function disarm(){release();$('arm').checked=false}
$('arm').onchange=()=>{if(!$('arm').checked)release();draw()};
addEventListener('pagehide',release);

/* ---------- Bausteine ---------- */
function setFreq(s,f){f=Math.round(f);if(!(f>=FMIN&&f<=FMAX)){note('Frequenz außerhalb des Bereichs 0,03 bis 470 MHz.');return}
  const c=s?'FB':'FA',v=pad(f,9);put(c,c+v+';',c+';',v)}
function parseFreq(t){t=t.trim().replace(/\s|mhz/gi,'').replace(/,/g,'.');if(!/^\d+(\.\d+)*$/.test(t))return NaN;
  const n=t.split('.').length-1;if(n>1)return+t.replace(/\./g,'');const x=+t;if(n)return x*1e6;return x<=470?x*1e6:x<=470000?x*1e3:x}
const fmt=f=>{const s=pad(f,9);return (+s.slice(0,3))+'.'+s.slice(3,6)+'.'+s.slice(6)};

/* Umrechnung der Rohwerte 0-255, Stützstellen aus Hamlib (rigs/yaesu/ftx1): allgemeine
   Yaesu-Werte, am FTX-1 noch nicht nachgemessen, also nur Näherung. PO wird bewusst nur als Balken gezeigt. */
const komma=(v,n)=>v.toFixed(n).replace('.',',');
const swrText=x=>x>=242?'über 5':'≈ '+komma(lerp([[12,1],[39,1.35],[65,1.5],[89,2],[242,5]],x),1);
const alcText=x=>Math.min(100,Math.round(x/.64))+' %';
function meter(n,f){const b=mk('b'),v=mk('span');return{el:mk('div',{className:'meter'},mk('span',{textContent:n}),mk('div',{className:'bar'},b),v),set(x){b.style.width=(x||0)/2.55+'%';v.textContent=x===undefined?(n==='Sendet'?'':'–'):f?f(x):x;v.title=x===undefined?'':'Rohwert '+x}}}
const MTR={RM5:meter('Sendet',()=>''),RM6:meter('SWR',swrText),RM4:meter('ALC',alcText)};
/* S: Funktionen, die nach jeder Änderung die Anzeige nachziehen */
const S=[];
function slider(box,name,key,min,max,set,read,show=v=>v){const out=mk('output'),i=mk('input',{type:'range',min,max});
  i.oninput=()=>put(key(),set(+i.value),read(),+i.value);
  box.append(mk('label',{},name,out,i));S.push(()=>{const v=st[key()];const fix=key()==='PC'&&rigInfo(rigName)?.fix;i.disabled=!link||v===undefined||na.has(read())||!!fix;if(key()==='PC'){const amp=st.PCh==='2';i.min=amp?5:.5;i.step=amp?1:.5;i.max=amp?rigInfo(rigName)?.w||100:10}if(v!==undefined)i.value=v;out.textContent=v===undefined?'–':fix?'fest':show(v)});return i}
const leistung=box=>slider(box,'Sendeleistung',()=>'PC',5,10,v=>`PC${st.PCh||1}${pad(v,3)};`,()=>'PC;',v=>String(v).replace('.',',')+' W');
let queued=false;
function draw(){if(!queued){queued=true;setTimeout(()=>{queued=false;render()},16)}}
function render(){$('arm').disabled=!link;const tx=keyed||st.TX&&st.TX!=='0';S.forEach(f=>f());for(const k in MTR)MTR[k].set(tx&&!(k==='RM6'&&!(st.RM5>3))?st[k]:undefined)}
