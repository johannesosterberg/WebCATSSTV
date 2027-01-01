/* ================= SSTV ================= */
const Sstv=SstvCore(),komma2=(v,n=3)=>v.toFixed(n).replace('.',','),mhz=f=>{const s=(f/1e6).toFixed(6).replace(/0{1,3}$/,'');return s.replace('.',',')+' MHz'};
/* Übliche SSTV-Frequenzen nach den Bandplänen der IARU Region 1: kHz, Betriebsart (8 DATA-L, C DATA-U, A DATA-FM), Name */
const QALL=[[3735,'8','80m'],[7165,'8','40m'],[14230,'C','20m'],[21340,'C','15m'],[28680,'C','10m'],[144500,'A','2m'],[433400,'A','70cm'],[145800,'A','ISS']],qrg=()=>QALL.find(q=>q[0]===+$('ftBand').value)||QALL[0],DATA='8CA',isData=m=>!!m&&DATA.includes(m),fm=()=>st.MD0==='A';
const SWB={'160 m':[1.81,2],'80 m':[3.5,3.8],'60 m':[5.3515,5.3665],'40 m':[7,7.2],'20 m':[14,14.35],'17 m':[18.068,18.168],'15 m':[21,21.45],'12 m':[24.89,24.99],'10 m':[28,29.7],'6 m':[50,52],'4 m':[70.15,70.2],'2 m':[144,146],'70 cm':[430,440]};
const utc=(t,s)=>new Date(t).toISOString().slice(11,s?19:16),day=t=>new Date(t).toISOString().slice(0,10);
const me=store('ft8me')||{call:'',grid:''};let qsos=store('svlog')||[];
const dauer=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+pad(s%60,2)};
let bandNow='';
const bandOf=f=>{const m=f/1e6;return[[1.8,2,'160m'],[3.5,4,'80m'],[5,5.5,'60m'],[7,7.3,'40m'],[10,10.2,'30m'],[14,14.4,'20m'],[18,18.2,'17m'],[21,21.5,'15m'],[24.8,25,'12m'],[28,29.7,'10m'],[50,54,'6m'],[70,71,'4m'],[144,148,'2m'],[420,450,'70cm']].find(b=>m>=b[0]&&m<=b[1])?.[2]||''};
leistung($('pwF'));

const ask=q=>new Promise(res=>{const t=setTimeout(()=>res('timeout'),2500);sets.set('ask'+q,{set:'',read:q,cb:r=>{clearTimeout(t);res(r)}})});
const idle=async L=>{for(let i=0;i<120&&link===L&&(sets.size||pending&&pending.set!==''&&pending.set!=null);i++)await sleep(50);await sleep(250);return link===L};
/* ---------- Empfang ---------- */
let wf=null,wfBusy=false,rx=null,sv=null;const W=1024,WF_MAX=3500;
const sp=$('wfSpec').getContext('2d'),fa=$('wfFall').getContext('2d',{willReadFrequently:true}),svC=$('svPic').getContext('2d');
const svSay=t=>{$('svState').textContent=t},svIdle=()=>svSay(wf?'Warte auf ein Bild …':'Empfang ist aus.');
/* Während des Sendens und kurz danach nicht zuhören, sonst dekodiert die App ihr eigenes Bild */
function capture(a){if(wf&&rx&&!keyed&&clk()-releasedAt>400)rx.push(a)}
function svDraw(all){const g=sv.g,n=Sstv.count(g),q=g.m.rows||1,w=g.m.W,T=g.m.T*g.m.H/q/1000;if(all)sv.done=0;
  for(let r=Math.max(0,sv.done-(g.m.type==='r36'?1:0));r<n;r++){const im=svC.createImageData(w,q);Sstv.draw(g,r,im.data,0);svC.putImageData(im,0,r*q)}sv.done=n;
  svSay(`Bild kommt an: ${g.m.n}, noch ${dauer(T*(1-n*q/g.m.H))}`);$('svProg').style.width=100*n*q/g.m.H+'%'}
const svEv={now:()=>clk(),
  image(g){g.f=freq(0);sv={g,done:0};const c=$('svPic');c.width=g.m.W;c.height=g.m.H;c.hidden=false;$('svEmpty').hidden=true;svC.fillStyle='#101213';svC.fillRect(0,0,g.m.W,g.m.H);svDraw(true);draw()},
  redo(g){if(sv?.g===g)svDraw(true)},line(g){if(sv?.g===g&&Sstv.count(g)>sv.done)svDraw()},
  async end(g){if(sv?.g!==g)return;const n=Sstv.count(g)*(g.m.rows||1);if(n>=24)svDraw(true);sv=null;$('svProg').style.width='0';svIdle();draw();if(n<24){$('svPic').hidden=true;$('svEmpty').hidden=false;return}
    const c=mk('canvas',{width:g.m.W,height:n});c.getContext('2d').drawImage($('svPic'),0,0);g.U=g.V=null;const blob=await new Promise(r=>c.toBlob(r,'image/png'));storePic({id:g.t,n:g.m.n,f:g.f,part:n<g.m.H*.95,blob})}};
const LUT=(()=>{const c=[[0,10,14,24],[.35,28,62,120],[.6,60,150,170],[.8,240,180,90],[1,255,250,235]],o=[];
  for(let i=0;i<256;i++){const x=i/255,j=c.findIndex(e=>e[0]>=x)||1,a=c[j-1],b=c[j],t=(x-a[0])/(b[0]-a[0]);o.push([1,2,3].map(n=>a[n]+(b[n]-a[n])*t))}return o})();
for(const[h,t]of[[1200,'Takt'],[1500,'Schwarz'],[2300,'Weiß']]){const e=mk('span',{textContent:t});e.style.left=h/WF_MAX*100+'%';$('wfMark').append(e)}
const askAudio=id=>navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
async function wfStart(id){if(wfBusy)return;wfBusy=true;wfStop();let stream=null,ctx=null;
  try{
    if(!navigator.mediaDevices)throw new Error('Audioeingang nicht verfügbar');
    stream=await askAudio(id);
    const devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='default');let use=stream.getAudioTracks()[0].getSettings().deviceId;
    const usb=devs.find(d=>/usb.*(audio|codec)|codec/i.test(d.label));
    if(!id&&usb&&usb.deviceId!==use){stream.getTracks().forEach(t=>t.stop());stream=await askAudio(usb.deviceId);use=usb.deviceId}
    $('wfDev').replaceChildren(...devs.map((d,i)=>mk('option',{value:d.deviceId,textContent:d.label||'Eingang '+(i+1)})));$('wfDev').value=use;$('wfDev').disabled=false;
    const lab=stream.getAudioTracks()[0].label;if(!/usb|codec|c-media/i.test(lab))note('Der Empfang kommt gerade von „'+(lab||'unbekannter Eingang')+'“, nicht vom FTX-1. Wähle unter „Empfang von“ das „USB Audio Device“.');
    ctx=new AudioContext({sampleRate:12000});const an=ctx.createAnalyser(),mute=ctx.createGain();an.fftSize=4096;an.smoothingTimeConstant=.3;mute.gain.value=0;an.connect(mute).connect(ctx.destination);
    const input=ctx.createGain();input.connect(an);rx=Sstv.Rx(ctx.sampleRate,svEv);ctx.sampleRate===12000&&direkt(stream)||await tap(ctx,input,mute);await listOut();ctx.createMediaStreamSource(stream).connect(input);stream.getAudioTracks()[0].onended=()=>{wfStop();note('Der Audioeingang wurde getrennt.')};
    await ctx.resume();
    wf={ctx,stream,an,buf:new Float32Array(an.frequencyBinCount),floor:null};wf.timer=setInterval(wfDraw,60);
    fa.fillStyle='#101213';fa.fillRect(0,0,W,110);$('wfBox').hidden=false;$('wfGo').textContent='Empfang stoppen';$('wfGo').classList.remove('on')}
  catch(e){stream&&stream.getTracks().forEach(t=>t.stop());ctx&&ctx.close();
    note(e.name==='NotAllowedError'?'Der Browser darf nicht auf den Audioeingang zugreifen. Erlaube das Mikrofon für diese Seite und in den macOS-Einstellungen für Chrome.':'Audioeingang lässt sich nicht öffnen: '+e.message)}
  wfBusy=false;svIdle();draw()}
function wfStop(){if(!wf)return;const w=wf;clearInterval(w.timer);rx?.stop();wf=null;rx=null;w.stream.getTracks().forEach(t=>{t.onended=null;t.stop()});w.ctx.close();$('wfBox').hidden=true;$('wfGo').textContent='Empfang starten';$('wfGo').classList.add('on');svIdle();draw()}
function wfDraw(){const{an,buf,ctx}=wf;an.getFloatFrequencyData(buf);const hz=ctx.sampleRate/an.fftSize,row=new Float32Array(W);
  for(let x=0;x<W;x++){const lo=Math.max(1,Math.floor(x/W*WF_MAX/hz)),hi=Math.max(lo,Math.floor((x+1)/W*WF_MAX/hz));let m=-160;for(let i=lo;i<=hi;i++)m=Math.max(m,buf[i]);row[x]=m}
  const med=Float32Array.from(row).sort()[W>>1];wf.floor=wf.floor===null?med:wf.floor+(med-wf.floor)*.05;const min=wf.floor-5,n=v=>Math.max(0,Math.min(1,(v-min)/42));
  fa.drawImage($('wfFall'),0,1);const im=fa.createImageData(W,1);sp.clearRect(0,0,W,50);sp.beginPath();
  for(let x=0;x<W;x++){const v=n(row[x]),c=LUT[Math.round(v*255)];im.data.set([c[0],c[1],c[2],255],x*4);sp.lineTo(x,48-v*46)}fa.putImageData(im,0,0);sp.strokeStyle='#f0b45a';sp.lineWidth=1.5;sp.stroke()}
$('wfGo').onclick=()=>wf?wfStop():wfStart();$('wfDev').onchange=()=>wfStart($('wfDev').value);
$('svMan').append(...Object.keys(Sstv.M).map(n=>mk('option',{value:n,textContent:n})));
$('svManGo').onclick=()=>{if(!rx||keyed)return;if(sv)rx.stop();else rx.start($('svMan').value)};

/* Bilder bleiben im Browser gespeichert (IndexedDB), bis man sie löscht */
const idb=new Promise((ok,no)=>{const r=indexedDB.open('sstv',1);r.onupgradeneeded=()=>r.result.createObjectStore('bilder',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});idb.catch(()=>{});
const db=async(mode,f)=>{const d=await idb;return new Promise((ok,no)=>{const q=f(d.transaction('bilder',mode).objectStore('bilder'));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
const save=(blob,name)=>{const a=mk('a',{href:URL.createObjectURL(blob),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const picName=(k,t)=>k+'-'+new Date(t).toISOString().slice(0,16).replace(/[T:]/g,'-')+'.png';
async function storePic(p){try{await db('readwrite',s=>s.put(p));drawPics()}catch{note('Das Bild ließ sich nicht im Browser speichern und wird deshalb heruntergeladen.');save(p.blob,picName('sstv',p.id))}}
let urls=[];async function drawPics(){let L=[];try{L=await db('readonly',s=>s.getAll())}catch{}urls.forEach(u=>URL.revokeObjectURL(u));urls=[];L.sort((a,b)=>b.id-a.id);$('picNone').hidden=!!L.length;$('picCount').textContent=L.length;
  $('pics').replaceChildren(...L.map(x=>{const u=URL.createObjectURL(x.blob);urls.push(u);const cap=day(x.id)+' '+utc(x.id)+' UTC';
    return mk('figure',{},mk('a',{href:u,target:'_blank',title:'Groß ansehen'},mk('img',{src:u,alt:'SSTV '+cap,loading:'lazy'})),mk('figcaption',{},mk('span',{textContent:cap}),mk('span',{textContent:x.n+(x.f?'  '+mhz(x.f):'')}),x.part?mk('span',{textContent:'unvollständig'}):''),
      mk('div',{className:'act'},mk('button',{className:'sy-antwort',textContent:'Antworten',onclick:()=>reply(x)}),mk('button',{className:'sy-laden',textContent:'Speichern',onclick:()=>save(x.blob,picName('sstv',x.id))}),mk('button',{className:'sy-weg',textContent:'Löschen',onclick:async e=>{const b=e.currentTarget;if(b.sure){await db('readwrite',s=>s.delete(x.id));drawPics();return}b.sure=true;b.textContent='Wirklich?';setTimeout(()=>{b.sure=false;b.textContent='Löschen'},3000)}})))}))}

/* ---------- Bild gestalten ---------- */
const ed={img:null,z:1,x:.5,y:.5,tpl:'cq',inset:null};
const TX_FIRST=['Martin 1','Scottie 1','Robot 36','PD120'],txOpt=n=>mk('option',{value:n,textContent:n+' · '+dauer(Sstv.secs(n))+' min'});
$('txMode').append(mk('optgroup',{label:'Häufig benutzt'},...TX_FIRST.map(txOpt)),mk('optgroup',{label:'Weitere'},...Object.keys(Sstv.M).filter(n=>!TX_FIRST.includes(n)).map(txOpt)));$('txMode').value=store('svMode')||'Martin 1';if(!$('txMode').value)$('txMode').value='Martin 1';
const TPL={cq:()=>['CQ SSTV',[me.call,me.grid].filter(Boolean).join('  ')],ans:()=>[($('dxCall').value||'…')+' de '+(me.call||'…'),'RSV '+($('dxRst').value||'595')],ende:()=>['73 '+$('dxCall').value,'TNX QSO  de '+(me.call||'…')],leer:()=>['',me.call]};
function useTpl(k){ed.tpl=k;const[a,b]=TPL[k]();$('edTop').value=a.trim();$('edBot').value=b.trim();for(const t of document.querySelectorAll('#tpls button'))t.setAttribute('aria-pressed',t.dataset.t===k);drawEd()}
for(const t of document.querySelectorAll('#tpls button'))t.onclick=()=>useTpl(t.dataset.t);
const refreshTpl=()=>{if(ed.tpl)useTpl(ed.tpl);else drawEd()};
for(const i of['edTop','edBot'])$(i).oninput=()=>{ed.tpl='';for(const t of document.querySelectorAll('#tpls button'))t.setAttribute('aria-pressed',false);drawEd()};
for(const i of['dxCall','dxRst'])$(i).oninput=()=>{$(i).value=$(i).value.toUpperCase();refreshTpl()};
$('edCol').onchange=()=>drawEd();$('txMode').onchange=()=>{store('svMode',$('txMode').value);drawEd();draw()};
/* Ohne eigenes Foto: ruhiger Farbverlauf mit Farbbalken */
function backdrop(q,w,h){const g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,'#123a6b');g.addColorStop(.55,'#4b7fa8');g.addColorStop(.8,'#e8a25c');g.addColorStop(1,'#7a3b2a');q.fillStyle=g;q.fillRect(0,0,w,h);
  const C=['#fff','#ff0','#0ff','#0f0','#f0f','#f00','#00f','#000'],b=w*.6/8;C.forEach((c,i)=>{q.fillStyle=c;q.fillRect(w*.2+i*b,h*.42,b+1,h*.16)})}
function label(q,t,y,w,h,col){if(!t)return;let s=h*.15;const f=()=>{q.font=`800 ${s}px system-ui,sans-serif`};f();const m=q.measureText(t).width;if(m>w*.94){s*=w*.94/m;f()}
  q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';q.lineWidth=Math.max(3,s*.2);q.strokeStyle=col==='#000000'?'#ffffff':'#000000';q.strokeText(t,w/2,y);q.fillStyle=col;q.fillText(t,w/2,y)}
function drawEd(){if(tx.on)return;const m=Sstv.M[$('txMode').value],c=$('edPic'),w=c.width=m.W,h=c.height=m.H,q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';
  if(ed.img){const s=Math.max(w/ed.img.width,h/ed.img.height)*ed.z,a=ed.img.width*s,b=ed.img.height*s;q.fillStyle='#000';q.fillRect(0,0,w,h);q.drawImage(ed.img,(w-a)*ed.x,(h-b)*ed.y,a,b)}else backdrop(q,w,h);
  if(ed.inset){const a=w*.44,b=a*ed.inset.height/ed.inset.width,x=w*.52,y=h*.5-b/2;q.fillStyle='#fff';q.fillRect(x-3,y-3,a+6,b+6);q.drawImage(ed.inset,x,y,a,b)}
  label(q,$('edTop').value.trim(),h*.13,w,h,$('edCol').value);label(q,$('edBot').value.trim(),h*.88,w,h,$('edCol').value);
  $('edZoom').disabled=$('edClear').disabled=!ed.img;$('edNoIn').hidden=!ed.inset}
async function loadImg(blob){if(!blob)return;if(tx.on)return say('Während des Sendens lässt sich das Bild nicht ändern.');try{const b=await createImageBitmap(blob);ed.img?.close();Object.assign(ed,{img:b,z:1,x:.5,y:.5});$('edZoom').value=1;say('');drawEd()}catch{say('Dieses Bild kann Chrome nicht lesen. Nimm ein JPG oder PNG.')}}
$('edFile').onchange=()=>{loadImg($('edFile').files[0]);$('edFile').value=''};$('edOpen').onclick=()=>$('edFile').click();
$('edClear').onclick=()=>{ed.img?.close();ed.img=null;drawEd()};$('edNoIn').onclick=()=>{ed.inset?.close();ed.inset=null;drawEd()};$('edZoom').oninput=()=>{ed.z=+$('edZoom').value;drawEd()};
const box=$('edBox');box.ondragover=e=>{e.preventDefault();box.classList.add('drop')};box.ondragleave=()=>box.classList.remove('drop');box.ondrop=e=>{e.preventDefault();box.classList.remove('drop');loadImg(e.dataTransfer.files[0])};
addEventListener('paste',e=>{const f=[...e.clipboardData.items].find(i=>i.type.startsWith('image/'));if(f){e.preventDefault();loadImg(f.getAsFile())}});
/* Ausschnitt verschieben: mit der Maus ziehen oder mit den Pfeiltasten */
function shift(dx,dy){if(!ed.img||tx.on)return;const c=$('edPic'),s=Math.max(c.width/ed.img.width,c.height/ed.img.height)*ed.z,a=ed.img.width*s-c.width,b=ed.img.height*s-c.height,k=v=>Math.max(0,Math.min(1,v));if(a>1)ed.x=k(ed.x-dx/a);if(b>1)ed.y=k(ed.y-dy/b);drawEd()}
let drag=null;$('edPic').onpointerdown=e=>{if(!ed.img)return;drag=[e.clientX,e.clientY];$('edPic').setPointerCapture(e.pointerId)};$('edPic').onpointermove=e=>{if(!drag)return;const k=$('edPic').width/$('edPic').getBoundingClientRect().width;shift((e.clientX-drag[0])*k,(e.clientY-drag[1])*k);drag=[e.clientX,e.clientY]};$('edPic').onpointerup=$('edPic').onpointercancel=()=>{drag=null};
$('edPic').onkeydown=e=>{const d={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];if(d&&ed.img){e.preventDefault();shift(...d)}};
async function reply(x){if(tx.on)return say('Während des Sendens lässt sich das Bild nicht ändern.');ed.inset?.close();ed.inset=await createImageBitmap(x.blob);$('txMode').value=x.n;store('svMode',x.n);useTpl('ans');say(x.n+' gewählt, wie beim empfangenen Bild. Trage das Rufzeichen der Gegenstation ein.');$('edBox').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});$('dxCall').focus({preventScroll:true});draw()}
$('edSave').onclick=()=>$('edPic').toBlob(b=>save(b,picName('gesendet',clk())),'image/png');

/* ---------- Frequenz und Betriebsart ---------- */
$('ftBand').append(...QALL.map(([k,,n])=>mk('option',{value:k,textContent:`${n.replace(/(\d)(c?m)$/,'$1 $2')}  ${mhz(k*1000)}${n==='ISS'?', nur Empfang':''}`})));$('ftBand').value=store('svBand')||14230;if(!$('ftBand').value)$('ftBand').value=14230;
const bandDisarm=()=>{if($('arm').checked){disarm();say('Band gewechselt. Setze „Senden freigeben“ neu, wenn du hier senden willst.')}};
const wide=()=>rigInfo(rigName)?.sh??18;
/* Passende DATA-Betriebsart: aus der Sprechbetriebsart abgeleitet, FM nur oberhalb von 29 MHz */
const fitMode=(hz,m)=>{m=isData(m)?m:{1:'8',2:'C',4:'A',B:'A'}[m];const hf=hz<1e7?'8':'C';return m==='A'&&hz<29e6?hf:m||(hz>=144e6?'A':hf)};
function putMode(m){put('MD0','MD0'+m+';','MD0;',m);if(m==='A'){if(rigName==='FTX-1')put('SQ0','SQ0000;','SQ0;',0)}else put('SH0','SH00'+pad(wide(),2)+';','SH0;',wide())}
async function tuneTo(hz,m){const L=link;if(!L)return say('Verbinde zuerst das Funkgerät.');if(tx.on)stopTx('Frequenz gewechselt, Senden gestoppt.');if(bandOf(hz)!==bandOf(freq(0)))bandDisarm();
  await keepSnap();if(link!==L)return;if(st.FT==='1')put('FT','FT0;','FT;','0');if(st.ST==='1')put('ST','ST0;','ST;','0');talk=null;setFreq(0,hz);putMode(m);ear(false)}
$('ftBand').onchange=()=>{store('svBand',+$('ftBand').value);rigPlan();const[k,m]=qrg();if(link)tuneTo(k*1000,m);draw()};
$('bandGo').onclick=()=>{const[k,m]=qrg();tuneTo(k*1000,m)};
$('fForm').onsubmit=e=>{e.preventDefault();const f=parseFreq($('fIn').value);if(Number.isNaN(f))return say('Bitte eine Frequenz wie 14,233 eingeben.');if(!link)return say('Verbinde zuerst das Funkgerät.');$('fIn').value='';if(tx.on)stopTx('Frequenz gewechselt, Senden gestoppt.');if(bandOf(f)===bandOf(freq(0)))setFreq(0,f);else tuneTo(f,fitMode(f,QALL.find(q=>bandOf(q[0]*1000)===bandOf(f))?.[1]))};
for(const[i,d]of[['fDn',-1000],['fUp',1000]])$(i).onclick=()=>{if(!link||!freq(0))return;if(tx.on)stopTx('Frequenz gewechselt, Senden gestoppt.');setFreq(0,freq(0)+d)};
S.push(()=>{const f=freq(0),b=link&&f?bandOf(f)||'?':'';if(b!==bandNow){const first=!bandNow;bandNow=b;if(b){loadLvl();const q=QALL.find(q=>bandOf(q[0]*1000)===b);if(q&&bandOf(qrg()[0]*1000)!==b){$('ftBand').value=q[0];rigPlan()}if(!first){if(tx.on)stopTx('Band gewechselt, Senden gestoppt.');bandDisarm()}}}
  $('fNow').textContent=f?mhz(f):'–';$('fMode').textContent=f?(MODES[mode(0)]||''):'';const no=!link||!f;for(const i of['bandGo','fDn','fUp','fIn','fSet'])$(i).disabled=no;$('fHint').textContent=!no&&mode(0)&&!isData(mode(0))?RN('Das FTX-1 steht auf '+MODES[mode(0)]+'. „Einstellen“ wechselt auf Frequenz und Betriebsart für SSTV.'):''});

/* ---------- Senden ---------- */
const tx={on:false,prep:false,t0:0,dur:0,name:'',sure:0,why:''};let outCtx=null,txGain=null;
const say=t=>{$('txInfo').textContent=RN(t)};
/* Vor dem Senden frisch vom Gerät lesen: Frequenz im Amateurband, Betriebsart DATA, Senden auf MAIN, kein Split. Rückgabe: '' oder der Grund, nicht zu senden. */
async function rigCheck(){const L=link,read=async()=>{for(const k of['FA','MD0','FT','ST'])delete hold[k];const r=await Promise.all(['FA;','MD0;','FT;','ST;'].map(ask));return link===L&&r.every(x=>x==='ok')};
  if(!L)return'Das Funkgerät ist nicht verbunden.';if(!await read())return'Das FTX-1 antwortet nicht, deshalb wird nicht gesendet.';
  const f=freq(0),x=f/1e6,m=fitMode(f,mode(0)),[lo,hi]={8:[.0025,0],C:[0,.0025],A:[.008,.008]}[m];if(x>=10.1&&x<=10.15)return'Auf 30 m ist SSTV zu breit und nicht erlaubt, deshalb wird nicht gesendet.';if(!Object.values(SWB).some(b=>x-lo>=b[0]&&x+hi<=b[1]))return mhz(f)+' liegt nicht in einem Amateurfunkband, deshalb wird nicht gesendet.';
  if(x>=145.79&&x<146||x>=435&&x<438||x>=29.3&&x<29.51)return'Hier ist der Bereich für Satelliten und die ISS, deshalb sendet die App hier nicht.';
  const good=()=>mode(0)===m&&st.FT!=='1'&&st.ST!=='1';if(good())return'';
  await keepSnap();if(link!==L)return'Das Funkgerät ist nicht verbunden.';if(st.FT==='1')put('FT','FT0;','FT;','0');if(st.ST==='1')put('ST','ST0;','ST;','0');if(mode(0)!==m)putMode(m);talk=null;
  return await read()&&good()?'':'Das FTX-1 lässt sich nicht auf die Betriebsart für SSTV stellen, deshalb wird nicht gesendet.'}
async function sendPic(){if(tx.on)return stopTx('Senden gestoppt.');const L=link,name=$('txMode').value;
  if(!me.call){say('Trage zuerst dein Rufzeichen ein.');$('myCall').focus();return}if(!L)return say('Zum Senden muss das Funkgerät verbunden sein.');if(!$('arm').checked)return say('Setze zuerst das Häkchen bei „Senden freigeben“.');
  if(!$('ftOut').value)return say('Wähle unter „Senden an“ den USB-Ausgang des FTX-1.');
  const why=sv&&Sstv.count(sv.g)>8?'Es kommt gerade ein Bild herein.':!($('edTop').value+' '+$('edBot').value).toUpperCase().includes(me.call)?'Dein Rufzeichen steht nicht im Bild.':'';
  if(why&&!(tx.why===why&&clk()<tx.sure)){tx.why=why;tx.sure=clk()+8000;return say(why+' Klicke noch einmal, wenn du trotzdem senden willst.')}tx.sure=0;
  Object.assign(tx,{on:true,prep:true,name,dur:Sstv.secs(name)});say('Sendung wird vorbereitet …');draw();const off=t=>{tx.on=tx.prep=false;say(t);draw();drawEd()};
  try{await openOut()}catch(x){return off('Der Sendeton lässt sich nicht ausgeben: '+x.message)}
  const bad=await rigCheck();if(!tx.on)return;if(bad)return off(bad);await sleep(30);
  const c=$('edPic'),D=c.getContext('2d').getImageData(0,0,c.width,c.height).data,cw=c.width,ch=c.height,w=Sstv.signal(48000,name,(x,y)=>{const p=(Math.min(ch-1,Math.floor(y*ch))*cw+Math.min(cw-1,Math.floor(x*cw)))*4;return[D[p],D[p+1],D[p+2]]});
  await sleep(0);if(!tx.on)return;if(!$('arm').checked||link!==L||keyed)return off('Senden abgebrochen.');
  for(let i=0;i<w.length;i++)w[i]/=.3;const buf=outCtx.createBuffer(1,w.length+4800,48000);buf.copyToChannel(w,0);const src=outCtx.createBufferSource(),g=outCtx.createGain();src.buffer=buf;g.gain.value=$('ftLvl').value/100;src.connect(g).connect(outCtx.destination);
  rx?.stop();for(const k of['RM4','RM5','RM6','RI'])delete st[k];keyed='bild';txSrc=src;txGain=g;send('TX1;');tx.prep=false;tx.f=freq(0);tx.t0=clk()+250;src.start(outCtx.currentTime+.25);al.t=clk()+1500;
  tx.end=clk()+buf.duration*1000+2000;pttTimer=setTimeout(()=>stopTx('Senden nach Zeitlimit beendet.'),buf.duration*1000+2000);
  src.onended=()=>{if(txSrc!==src)return;txSrc=null;release();tx.on=false;$('edProg').style.height='0';say('Bild gesendet, '+utc(clk())+' UTC.');draw();drawEd()};say('');draw()}
function stopTx(t){if(keyed)release();const was=tx.on;tx.on=tx.prep=false;$('edProg').style.height='0';say(t);draw();if(was)drawEd()}
$('txGo').onclick=sendPic;$('arm').onchange=()=>{if(!$('arm').checked&&tx.on)stopTx('Senden gestoppt.');else say('');draw()};
/* Takt aus einem Worker, damit er auch im Hintergrund-Tab läuft */
blobWorker('setInterval(()=>postMessage(0),100)').onmessage=()=>{const now=clk();if(!tx.on)return;if(!keyed){if(!tx.prep)stopTx('Senden abgebrochen.');return}
  if(st.RI==='1'){stopTx('Senden gestoppt: Das FTX-1 meldet zu hohes SWR.');note('Das FTX-1 meldet zu hohes SWR. Prüfe Antenne, Kabel und Tuner, bevor du wieder sendest.');return}if(now>tx.end)return stopTx('Senden nach Zeitlimit beendet.');if(Math.abs(freq(0)-tx.f)>500)return stopTx('Frequenz gewechselt, Senden gestoppt.');autoLevel(now);
  const p=Math.max(0,Math.min(1,(now-tx.t0)/1000/tx.dur));$('edProg').style.height=p*100+'%';say(`${tx.name} wird gesendet, noch ${dauer(tx.dur*(1-p))}`)};
async function openOut(){if(!outCtx)outCtx=new AudioContext({sampleRate:48000});const id=$('ftOut').value==='default'?'':$('ftOut').value;if(outCtx.sinkId!==undefined&&outCtx.sinkId!==id)await outCtx.setSinkId(id);else if(outCtx.sinkId===undefined)throw new Error('Dieser Browser kann den Ausgang nicht wählen.');await outCtx.resume()}
async function listOut(){const info=t=>$('ftOutInfo').textContent=RN(t);let d=[];
  try{d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audiooutput'&&x.deviceId&&x.deviceId!=='default')}catch(e){return info('Tonausgänge nicht lesbar: '+e.message)}
  const old=$('ftOut').value,saved=store('svout'),u=d.find(x=>x.label&&x.label===saved)||d.find(x=>/usb.*(audio|codec)|codec|c-media/i.test(x.label)),sig=JSON.stringify(d.map(x=>[x.deviceId,x.label]));
  if(sig!==listOut.sig){listOut.sig=sig;$('ftOut').replaceChildren(mk('option',{value:'',textContent:d.length?'Bitte wählen':'Kein Ausgang gefunden'}),...d.map(x=>mk('option',{value:x.deviceId,textContent:x.label||'Ausgang ohne Namen'})),mk('option',{value:'default',textContent:'Standardausgang des Mac'}));$('ftOut').value=old==='default'||d.some(x=>x.deviceId===old)?old:u?u.deviceId:''}
  else if(!$('ftOut').value&&u)$('ftOut').value=u.deviceId;
  info($('ftOut').value==='default'?$('ftOutInfo').textContent:$('ftOut').value?'':d.length?'Wähle den Eintrag des FTX-1, meist „USB Audio Device“.':location.protocol==='file:'?`Chrome gibt die Tonausgänge nicht frei. Öffne die App unter „johannesosterberg.github.io/${PROG}“ oder starte sie mit „${PROG} starten.command“.`:'Chrome gibt die Ausgänge erst frei, wenn das Mikrofon erlaubt ist. Klicke auf „Empfang starten“ und wähle „Bei jedem Besuch zulassen“.')}
$('ftOutGo').onclick=async()=>{let s;$('ftOutGo').disabled=true;listOut.sig='';try{if(!wf)s=await askAudio();await listOut()}catch(e){$('ftOutInfo').textContent='Mikrofonzugriff fehlt, deshalb zeigt Chrome keine Ausgänge ('+e.name+').'}s&&s.getTracks().forEach(t=>t.stop());$('ftOutGo').disabled=false};
$('ftOut').onchange=()=>{const o=$('ftOut').selectedOptions[0];store('svout',$('ftOut').value?o.textContent:'');$('ftOutInfo').textContent=$('ftOut').value==='default'?'Stelle in den macOS-Einstellungen unter „Ton“ die Ausgabe auf „USB Audio Device“, sonst kommt der Ton aus den Lautsprechern.':'';if(tx.on)stopTx('Tonausgang gewechselt, Senden gestoppt.')};
if(navigator.mediaDevices)navigator.mediaDevices.addEventListener('devicechange',()=>{if(wf)listOut()});


/* ---------- Mein Rufzeichen ---------- */
for(const[id,k]of[['myCall','call'],['myGrid','grid']]){$(id).value=me[k];$(id).oninput=()=>{me[k]=$(id).value.trim().toUpperCase().slice(0,k==='grid'?4:11);store('ft8me',me);refreshTpl()};$(id).onchange=()=>$(id).value=me[k]}
/* Locator aus dem Standort. Gespeichert wird nur das vierstellige Feld, nicht die Koordinaten. */
const locator=(lat,lon)=>{const x=Math.min(359.999,Math.max(0,lon+180)),y=Math.min(179.999,Math.max(0,lat+90)),L=n=>String.fromCharCode(65+n);return L(Math.floor(x/20))+L(Math.floor(y/10))+Math.floor(x%20/2)+Math.floor(y%10)};
$('gridGo').onclick=()=>{const b=$('gridGo'),say=t=>$('gridInfo').textContent=t;if(!navigator.geolocation)return say('Dieser Browser kann den Standort nicht ermitteln.');b.disabled=true;say('Standort wird ermittelt …');
  navigator.geolocation.getCurrentPosition(p=>{b.disabled=false;const g=locator(p.coords.latitude,p.coords.longitude);if(g===me.grid)return say('Dein Feld '+g+' stimmt schon.');$('myGrid').value=g;$('myGrid').oninput();say('Dein Feld ist '+g+'.')},
    e=>{b.disabled=false;say(e.code===1?'Der Standort ist nicht freigegeben. Erlaube ihn in Chrome für diese Seite und in den macOS-Einstellungen unter „Datenschutz & Sicherheit“, „Ortungsdienste“ für Google Chrome.':'Der Standort war nicht zu ermitteln. Prüfe, ob WLAN und Ortungsdienste an sind, oder trag das Feld von Hand ein.')},{timeout:15000,maximumAge:600000})};

/* --- Pegelautomatik ---
   Regelt nur während ohnehin laufender Sendungen, nicht in FM (dort bleibt die Leistung gleich, egal wie laut der Ton ist): Ton erhöhen, solange PO noch steigt und ALC ruhig bleibt,
   bei ALC-Ausschlag zurücknehmen. Rohwerte 0-255. Der gefundene Pegel wird je Band gemerkt. */
const ALC_OK=8,ALC_MAX=20,al={t:0,done:false,cap:0,p:null,v:0,dead:0};
const lvls=store('svlvls')||{};
const autoSay=t=>$('ftAutoInfo').textContent=RN(t);
const lvlOut=()=>$('ftLvlOut').textContent=String(+$('ftLvl').value).replace('.',',')+' %';
function applyLvl(v){$('ftLvl').value=Math.max(.5,Math.min(100,Math.round(v*2)/2));lvlOut();if(txGain&&txSrc)txGain.gain.setTargetAtTime($('ftLvl').value/100,outCtx.currentTime,.03)}
function autoReset(){Object.assign(al,{done:false,cap:0,p:null,dead:0});autoSay(fm()?'In FM stellst du den Ton von Hand ein: so laut, dass das Bild bei der Gegenstation sauber ankommt, aber nicht verzerrt.':$('ftAuto').checked?'Pegelt sich bei der nächsten Sendung ein.':'Von Hand: so hoch, dass „Sendet“ ausschlägt, aber ALC kaum.')}
const lvlKey=()=>(rigName==='FTX-1'?'':rigName+' ')+bandNow+(fm()?' FM':'');
function keepLvl(){if(bandNow){lvls[lvlKey()]=+$('ftLvl').value;store('svlvls',lvls)}}
function loadLvl(){applyLvl(lvls[lvlKey()]||20);autoReset()}
function autoLevel(now){if(fm()||!$('ftAuto').checked||now<al.t)return;const a=st.RM4,p=st.RM5,v=+$('ftLvl').value;if(a===undefined||p===undefined)return;al.t=now+800;
  const fin=t=>{al.done=true;keepLvl();autoSay(t||'Eingepegelt.')};
  if(a>ALC_MAX){al.cap=v;al.done=false;al.p=null;if(v<=.5)return autoSay('ALC bleibt hoch, obwohl der Ton ganz leise ist. Am FTX-1 USB MOD GAIN senken.');applyLvl(Math.min(v-.5,v*(a>120?.6:.8)));return autoSay('ALC zu hoch, Ton wird leiser.')}
  if(al.done)return;if(a>ALC_OK)return fin();
  if(al.p!==null&&p>10&&p<=al.p*1.04){applyLvl(al.v);return fin()}
  const next=Math.max(v+.5,v*1.3);if(v>=100)return p<=3?(al.dead++,autoSay('Es geht keine Leistung raus. Prüfe „Senden an“ und die SSTV-Einstellungen unter „FTX-1 einrichten“.')):fin('Eingepegelt, Ton steht auf Maximum.');
  if(al.cap&&next>=al.cap)return fin();al.p=p;al.v=v;applyLvl(next);autoSay('Pegelt ein, Ton wird lauter.')}
$('ftAuto').checked=store('svauto')!==false;$('ftAuto').onchange=()=>{store('svauto',$('ftAuto').checked);autoReset()};
$('ftLvl').oninput=()=>{if($('ftAuto').checked){$('ftAuto').checked=false;store('svauto',false);autoReset()}applyLvl(+$('ftLvl').value)};
$('ftLvl').onchange=keepLvl;$('pwF').addEventListener('input',autoReset);$('ftOut').addEventListener('change',autoReset);lvlOut();autoReset();

S.push(()=>{const f=fm();if(f!==autoReset.f){autoReset.f=f;if(bandNow)loadLvl();else autoReset()}});

/* ---------- Einrichten, Stand merken ---------- */
const SNAP=[['FA','FA;'],['MD0','MD0;'],['SH0','SH0;'],['EX010413','EX010413;'],['EX010415','EX010415;'],['RL0','RL0;'],['NL0','NL0;'],['BC0','BC0;'],['FT','FT;'],['ST','ST;'],['SQ0','SQ0;']];
let snap=store('svsnap'),talk=null; /* talk: nur kurz zum Sprechen umgeschaltet, dann bleibt der gemerkte Stand */
/* Merkt sich den Stand vor SSTV. Steht schon eine DATA-Betriebsart an, bleibt ein vorhandener Stand erhalten. */
async function keepSnap(){const L=link;if(!L||isData(st.MD0)||talk===L)return;
  for(const[,q]of snapOf(rigName))sets.set('SNAP'+q,{set:'',read:q});await sleep(30);for(let i=0;i<120&&link===L&&sets.size;i++)await sleep(50);await sleep(250);if(link!==L)return;
  const o={rig:rigName};for(const[k]of snapOf(rigName))if(st[k]!==undefined)o[k]=st[k];if(o.FA&&o.MD0){snap=o;store('svsnap',o)}draw()}
const fmtSet=(k,v)=>k==='SH0'?'SH00'+pad(v,2):k==='RL0'?'RL0'+pad(v,2):k==='NL0'||k==='SQ0'?k+pad(v,3):k+v;
/* Einrichtung: Setzen, zurücklesen, Ergebnis je Punkt anzeigen */
const SETUP=[['Betriebsart DATA-U','MD0C;','MD0;',()=>st.MD0==='C'],['Bandbreite 3000 Hz','SH0018;','SH0;',()=>st.SH0===18],['Sendeton kommt von USB (MOD SOURCE)','EX0104131;','EX010413;',()=>st.EX010413==='1'],
  ['PTT nur per CAT, nicht über RTS/DTR (RPTT SELECT)','EX0104150;','EX010415;',()=>st.EX010415==='0'],['Rauschminderung aus','RL000;','RL0;',()=>st.RL0===0],['Noise Blanker aus','NL0000;','NL0;',()=>st.NL0===0],['Auto-Notch aus','BC00;','BC0;',()=>st.BC0==='0'],['Senden auf MAIN','FT0;','FT;',()=>st.FT==='0'],['Split aus','ST0;','ST;',()=>st.ST==='0']];
/* Betriebsart hängt von der gewählten Frequenz ab. In FM gibt es keine einstellbare Bandbreite, dafür muss die Rauschsperre offen sein. */
function setupNow(){const m=qrg()[1];SETUP[0]=['Betriebsart '+MODES[m],'MD0'+m+';','MD0;',()=>st.MD0===m];let L=setupOf(rigName);if(m==='A'){L=L.filter(x=>!x[1].startsWith('SH'));if(rigName==='FTX-1')L=[...L,['Rauschsperre offen','SQ0000;','SQ0;',()=>st.SQ0===0]]}return L}
$('ftSet').onclick=async()=>{if(!link){$('ftCheck').replaceChildren(mk('li',{className:'bad',textContent:'Verbinde zuerst das Funkgerät.'}));return}
  if(tx.on)stopTx('Senden für die Einrichtung gestoppt.');const L=link,SET=setupNow();$('ftSet').disabled=true;await keepSnap();if(link!==L){$('ftSet').disabled=false;return}$('ftCheck').replaceChildren(mk('li',{textContent:'Wird übertragen …'}));setFreq(0,$('ftBand').value*1000);
  for(const[,a,q]of SET){delete hold[q.slice(0,-1)];delete st[q.slice(0,-1)];put('SETUP'+q,a,q)}
  for(let i=0;i<120&&link===L&&(sets.size||pending&&pending.set);i++)await sleep(100);await sleep(300);$('ftSet').disabled=false;if(link!==L)return $('ftCheck').replaceChildren();
  $('ftCheck').replaceChildren(...SET.map(([n,,,ok])=>mk('li',{className:ok()?'good':'bad',textContent:(ok()?'✓ ':'✗ ')+n+(ok()?'':': bitte am Gerät einstellen')})))};
/* Geräteauswahl: zeigt schon vor dem Verbinden, was eingestellt wird. Beim Verbinden erkennt die App das Gerät selbst. */
function rigPlan(){if(rigName===OFFEN)return $('ftCheck').replaceChildren(mk('li',{className:'plan',textContent:'Wähle oben dein Funkgerät, dann steht hier, was der Knopf einstellt.'}));$('ftCheck').replaceChildren(mk('li',{className:'plan',textContent:'Diese Punkte stellt der Knopf ein:'}),...setupNow().map(x=>mk('li',{textContent:'• '+x[0]})))}
/* QMX und QMX+ fehlen in dieser App: Sie messen die Tonhöhe und senden sie als Träger. Ob das bei den schnell wechselnden Tönen eines Bildes klappt, ist nicht geklärt. */
delete KENWOOD.QMX;RIGS.splice(RIGS.findIndex(r=>r.n==='QMX'),1);
rigListe();
$('rigSel').onchange=()=>{note('');keepRig($('rigSel').value);if($('ftHelp').hidden)$('ftHelpGo').onclick()};S.push(()=>{$('rigSel').disabled=!!link||$('connect').disabled});
$('ftHelpGo').onclick=()=>{const h=$('ftHelp').hidden=!$('ftHelp').hidden;$('ftHelpGo').setAttribute('aria-expanded',!h);$('ftHelpGo').classList.toggle('on',!h)};
$('qBack').onclick=async()=>{const L=link,o=snap;if(!L||!o)return;stopTx('');ear('1245'.includes(o.MD0));
  const keys=snapOf(rigName).filter(([k])=>o[k]!==undefined&&!(k==='SH0'&&!widths(o.MD0)));for(const[k,q]of keys){delete hold[k];put('B'+k,fmtSet(k,o[k])+';',q)}
  if(!await idle(L))return;const bad=keys.filter(([k])=>st[k]!==o[k]).map(([k])=>k);if(!bad.length){snap=null;store('svsnap',null)}
  $('qInfo').textContent=bad.length?'Nicht übernommen: '+bad.join(', ')+'. Bitte am Gerät prüfen.':`Wiederhergestellt: ${fmt(+o.FA)} MHz, ${MODES[o.MD0]||''}.`;draw()};
S.push(()=>{$('qBack').disabled=!link||!snap||(snap.rig||'FTX-1')!==rigName;$('qBack').title=snap?`${fmt(+snap.FA)} MHz, ${MODES[snap.MD0]||''}`:''});
/* --- Wach halten: solange empfangen wird und die Seite sichtbar ist. Lehnt der Browser ab, neuer Versuch nach 30 s. --- */
let wake=null,wakeT=0;
async function keepAwake(){const want=!!wf&&$('wakeOn').checked&&!document.hidden;if(!navigator.wakeLock||want===!!wake||performance.now()<wakeT)return;wakeT=performance.now()+30000;
  try{if(want){const w=await navigator.wakeLock.request('screen');w.onrelease=()=>{if(wake===w)wake=null};wake=w}else{const w=wake;wake=null;await w.release()}wakeT=0}catch{}}
setInterval(keepAwake,1000);
$('wakeOn').checked=store('svwake')??true;$('wakeOn').onchange=()=>store('svwake',$('wakeOn').checked);
/*@@gemeinsam/lautsprecher.js@@*/
/* Empfang ohne Umweg: liest den Ton im Takt des Funkgeräts und rechnet ihn von 48 auf 12 kHz herunter. Über AudioContext läuft er im Takt des
   Lautsprechers, dort fügt Chrome ab und zu ein paar Millisekunden Stille ein, und der Rest des Bildes ist seitlich verschoben.
   Geht es nicht (anderer Browser, andere Abtastrate), kommt false. */
function direkt(stream){if(!self.MediaStreamTrackProcessor)return false;const t=stream.getAudioTracks()[0];if((t.getSettings().sampleRate??48000)!==48000)return false;
  let r;try{r=new MediaStreamTrackProcessor({track:t,maxBufferSize:200}).readable.getReader()}catch{return false}
  const N=41,h=new Float32Array(N);let sum=0;for(let i=0;i<N;i++){const x=i-20;sum+=h[i]=(x?Math.sin(.225*Math.PI*x)/(Math.PI*x):.225)*(.54-.46*Math.cos(Math.PI*i/20))}for(let i=0;i<N;i++)h[i]/=sum; // Tiefpass 5,4 kHz
  let rest=new Float32Array(N-1),b=new Float32Array(1024),n=0;const teil=(x,i)=>{const f=new Float32Array(x.numberOfFrames);x.copyTo(f,{planeIndex:i,format:'f32-planar'});return f};
  (async()=>{for(;;){const{value:x,done}=await r.read();if(done)return;if(x.sampleRate!==48000){x.close();throw new Error(x.sampleRate+' Hz')}
    const p=teil(x,0);if(x.numberOfChannels>1){const q=teil(x,1);for(let i=0;i<p.length;i++)p[i]=(p[i]+q[i])/2}x.close();
    const a=new Float32Array(rest.length+p.length);a.set(rest);a.set(p,rest.length);let i=0;
    for(;i+N<=a.length;i+=4){let s=0;for(let j=0;j<N;j++)s+=h[j]*a[i+j];b[n++]=s;if(n===1024){if(wf?.stream===stream)capture(b);b=new Float32Array(1024);n=0}}rest=a.slice(i)}
  })().catch(e=>{if(wf?.stream!==stream)return;wfStop();note('Der Empfang wurde unterbrochen: '+e.message)});
  return true}
async function tap(ctx,node,mute){
  try{const u=URL.createObjectURL(new Blob(["registerProcessor('tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===1024){this.port.postMessage(this.b);this.b=new Float32Array(1024);this.n=0}}return true}})"],{type:'text/javascript'}));
    await ctx.audioWorklet.addModule(u);const n=new AudioWorkletNode(ctx,'tap',{channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>capture(e.data);node.connect(n).connect(mute)}
  catch{const n=ctx.createScriptProcessor(1024,1,1);n.onaudioprocess=e=>capture(e.inputBuffer.getChannelData(0));node.connect(n).connect(mute);ctx.keep=n}}
/* ---------- Schnellwahl ---------- */
$('qTalk').onclick=async()=>{const L=link;if(!L)return;stopTx('');talk=L;const m={8:'1',C:'2',A:'4'}[st.MD0];if(m)put('MD0','MD0'+m+';','MD0;',m);if(m&&m!=='4')put('SH0','SH00'+pad(rigInfo(rigName)?.ssb||0,2)+';','SH0;');ear(true);if(await idle(L))$('qInfo').textContent='Sprechen auf '+mhz(freq(0))+', '+(MODES[mode(0)]||'')+'. Benutze Mikrofon und PTT am Funkgerät.'};
$('qSstv').onclick=async()=>{const L=link;if(!L)return;const f=freq(0);await tuneTo(f,fitMode(f,st.MD0));if(await idle(L))$('qInfo').textContent='SSTV auf '+mhz(freq(0))+', '+(MODES[mode(0)]||'')+'.'};

/* ---------- Log ---------- */
$('logGo').onclick=()=>{const call=$('dxCall').value.trim();if(!/^[A-Z0-9/]{3,}$/.test(call)||!/\d/.test(call)){$('logInfo').textContent='Trage zuerst das Rufzeichen der Gegenstation ein.';$('dxCall').focus();return}const t=clk();qsos.unshift({call,rs:$('dxRst').value,rr:$('dxRr').value.trim(),f:freq(0)||qrg()[0]*1000,t0:t,t1:t,my:me.call,mg:me.grid});store('svlog',qsos);$('logInfo').textContent=call+' steht im Log.';$('dxRr').value='';drawLog()};
function drawLog(){$('ftLog').replaceChildren(...qsos.slice(0,50).map((q,i)=>mk('div',{},`${day(q.t1)} ${utc(q.t1)}  ${q.call}  ${q.rs}/${q.rr||'–'}  ${mhz(q.f)} `,mk('button',{className:'x',textContent:'×',title:q.call+' aus dem Log löschen',ariaLabel:q.call+' aus dem Log löschen',onclick:()=>{qsos.splice(i,1);store('svlog',qsos);drawLog()}}))));$('ftAdif').disabled=!qsos.length;$('ftCount').textContent=qsos.length}
$('ftAdif').onclick=()=>{const f=(k,v)=>v?`<${k}:${String(v).length}>${v} `:'',D=t=>day(t).replace(/-/g,''),Z=t=>utc(t,1).replace(/:/g,'');
  save(new Blob(['SSTV im Browser\n<EOH>\n'+qsos.map(q=>f('CALL',q.call)+f('MODE','SSTV')+f('RST_SENT',q.rs)+f('RST_RCVD',q.rr)+f('QSO_DATE',D(q.t0))+f('TIME_ON',Z(q.t0))+f('QSO_DATE_OFF',D(q.t1))+f('TIME_OFF',Z(q.t1))+f('BAND',bandOf(q.f))+f('FREQ',(q.f/1e6).toFixed(6))+f('STATION_CALLSIGN',q.my)+f('MY_GRIDSQUARE',q.mg)+'<EOR>').join('\n')+'\n']),'sstv-log.adi')};
/* ADIF laden: QSOs aus einer anderen Fassung dieser App oder einem anderen Logprogramm übernehmen. Nur SSTV, und jedes QSO nur einmal: gleiches Rufzeichen, gleiches Band, Beginn höchstens zwei Minuten auseinander. */
function adifLesen(t){const L=[];if(/<eoh>/i.test(t))t=t.replace(/^[\s\S]*?<eoh>/i,'');
  for(const r of t.split(/<eor>/i)){const q={},re=/<([a-z_]+):(\d+)(?::[a-z])?>/gi;for(let m;m=re.exec(r);){q[m[1].toUpperCase()]=r.substr(re.lastIndex,+m[2]).trim();re.lastIndex+=+m[2]}if(q.CALL)L.push(q)}return L}
const adifZeit=(d,z)=>/^\d{8}$/.test(d||'')&&/^\d{4}(\d\d)?$/.test(z||'')?Date.UTC(+d.slice(0,4),d.slice(4,6)-1,+d.slice(6),+z.slice(0,2),+z.slice(2,4),+z.slice(4)||0):NaN;
function adifLaden(t){let neu=0,da=0,weg=0;const sauber=(s,re)=>(s=String(s||'').toUpperCase(),re.test(s)?s:'');
  for(const q of adifLesen(t)){const call=sauber(q.CALL,/^(?=.*\d)(?=.*[A-Z])[A-Z\d/]{3,13}$/),t0=adifZeit(q.QSO_DATE,q.TIME_ON),b=(q.BAND||'').toLowerCase(),f=Math.round(q.FREQ*1e6)||1000*(QALL.find(([,,n])=>n===b)?.[0]||0),fertig=adifZeit(q.QSO_DATE_OFF||q.QSO_DATE,q.TIME_OFF);
    if(!call||!f||Number.isNaN(t0)||(q.SUBMODE||q.MODE||'').toUpperCase()!=='SSTV'){weg++;continue}
    if(qsos.some(x=>x.call===call&&bandOf(x.f)===bandOf(f)&&Math.abs(x.t0-t0)<=12e4)){da++;continue}
    qsos.push({call,rs:sauber(q.RST_SENT,/^\d{1,3}$/),rr:sauber(q.RST_RCVD,/^\d{1,3}$/),f,t0,t1:fertig>=t0?fertig:t0,my:sauber(q.STATION_CALLSIGN,/^[A-Z\d/]{3,13}$/),mg:sauber((q.MY_GRIDSQUARE||'').slice(0,4),/^[A-R]{2}\d\d$/)});neu++}
  if(neu){qsos.sort((a,b)=>b.t1-a.t1);store('svlog',qsos);drawLog()}
  $('ftLadInfo').textContent=neu+da+weg?[`${neu} QSO übernommen`,da?`${da} schon vorhanden`:'',weg?`${weg} ausgelassen, kein SSTV oder unvollständig`:''].filter(Boolean).join(' · '):'In dieser Datei steht kein QSO im ADIF-Format.'}
$('ftLad').onclick=()=>$('ftDatei').click();$('ftDatei').onchange=async()=>{const d=$('ftDatei').files[0];$('ftDatei').value='';if(d)adifLaden(await d.text())};

/* ---------- Anzeige ---------- */
S.push(()=>{const on=!!link;$('edProg').hidden=!tx.on;const b=$('txGo');b.textContent=tx.on?'Senden stoppen':'Bild senden ('+dauer(Sstv.secs($('txMode').value))+' min)';b.classList.toggle('live',tx.on);b.classList.toggle('frei',!tx.on&&$('arm').checked);for(const i of['txMode','edTop','edBot','edCol','edOpen','dxCall','dxRst'])$(i).disabled=tx.on;for(const t of document.querySelectorAll('#tpls button'))t.disabled=tx.on;
  $('svManGo').disabled=!wf||!!keyed;$('svManGo').textContent=sv?'Bild beenden':'Jetzt starten';$('svManGo').classList.toggle('stop',!!sv);$('qTalk').disabled=$('qSstv').disabled=!on});

/* --- Erklärungen zum Anklicken --- */
$('mAlc').append(MTR.RM4.el);$('mPo').append(MTR.RM5.el,MTR.RM6.el);
const TIPS=[
 [$('wakeOn').parentElement,'Wach halten','Bildschirm und Computer gehen nicht in den Ruhezustand, solange der Empfang läuft und diese Seite sichtbar ist.'],
 [$('ftBand').parentElement,'Band','Hier treffen sich SSTV-Stationen. Am meisten los ist meist auf 14,230 MHz. Ist sie belegt, weichen viele um 3 kHz nach oben oder unten aus.',1],
 [$('svMan').parentElement,'Verfahren beim Empfang','Normalerweise erkennt die App das Verfahren selbst, auch wenn sie den Anfang verpasst hat. Nur wenn das nicht klappt, wähle es hier und starte von Hand.',1],
 [$('txMode').parentElement,'Verfahren','Legt fest, wie lange das Bild dauert und wie fein es wird. In Europa ist Martin 1 üblich, in Amerika Scottie 1. Antworte am besten im selben Verfahren wie die Gegenstation.',1],
 [$('dxRst').parentElement,'Rapport','RSV: Verständlichkeit 1 bis 5, Signalstärke 1 bis 9, Bildqualität 1 bis 5. 595 heißt alles bestens.',1],
 [$('arm').parentElement,'Senden freigeben','Ohne dieses Häkchen sendet die App nie. Häkchen weg stoppt eine laufende Sendung sofort. Bei jedem Bandwechsel geht es von selbst aus.'],
 [$('ftLvl').parentElement,'Tonpegel','Wie laut der SSTV-Ton ins Funkgerät geht. Zu leise: wenig Leistung. Zu laut: verzerrtes Signal, das andere stört.',1],
 [$('ftAuto').parentElement,'Automatisch einpegeln','Stellt den Tonpegel während deiner Sendungen anhand von Leistung und ALC ein und merkt ihn sich je Band. In FM geht das nicht, dort stellst du ihn von Hand ein.'],
 [MTR.RM4.el.firstChild,'ALC','Die Übersteuerungsbremse des Funkgeräts. Bei SSTV soll sie kaum ausschlagen, sonst ist der Ton zu laut.'],
 [$('pwF').querySelector('label'),'Sendeleistung','Die Obergrenze in Watt. SSTV sendet je nach Verfahren bis zu fünf Minuten durch. Nimm deshalb lieber weniger und achte darauf, dass das Funkgerät nicht zu warm wird.',1],
 [MTR.RM5.el.firstChild,'Sendet','Zeigt, ob wirklich Leistung aus dem Funkgerät kommt. Bleibt der Balken beim Senden leer, prüfe „Senden an“.'],
 [MTR.RM6.el.firstChild,'SWR','Wie gut die Antenne passt: 1,0 ist ideal, bis 2 gut, über 3 solltest du nicht senden. Der Wert ist ungefähr umgerechnet, genau ist die Anzeige am Funkgerät. Meldet das Gerät ein zu hohes SWR, stoppt die App das Senden.'],
 [$('wfDev').parentElement,'Empfang von','Hier muss das „USB Audio Device“ stehen, das ist der Ton aus dem Funkgerät.',1],
 [$('ftOut').parentElement,'Senden an','Auch hier gehört das „USB Audio Device“ hin. Sonst kommt der SSTV-Ton aus den Lautsprechern statt ins Funkgerät.',1],
 [$('ftCount').parentElement,'Log','„QSO ins Log“ trägt die Gegenstation mit Frequenz und Uhrzeit ein. Das Log bleibt in diesem Browser gespeichert. Mit „ADIF speichern“ nimmst du es in andere Logprogramme mit. „ADIF laden“ übernimmt SSTV-QSOs aus einer Datei, zum Beispiel wenn du den Browser oder den Computer wechselst. Doppelte erkennt die App.'],
 [$('qTalk').parentElement.previousElementSibling,'Schnellwahl','Zwischen den Bildern wird oft gesprochen. „Sprechen“ wechselt auf derselben Frequenz zu SSB oder FM und schaltet den Lautsprecher ein, „SSTV“ wechselt zurück.']];
let tipBtn=null;const tip=$('tip'),hideTip=()=>{if(tipBtn){tipBtn.setAttribute('aria-expanded','false');tipBtn=null;tip.hidden=true}};
for(const[el,name,text,inText]of TIPS){const b=mk('button',{type:'button',className:'q',textContent:'?'});b.setAttribute('aria-label','Erklärung: '+name);b.setAttribute('aria-expanded','false');
  b.onclick=e=>{e.preventDefault();e.stopPropagation();if(tipBtn===b)return hideTip();hideTip();tipBtn=b;b.setAttribute('aria-expanded','true');tip.replaceChildren(mk('b',{textContent:name}),text);tip.hidden=false;
    const q=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,x=Math.max(12,Math.min(document.documentElement.clientWidth-w-12,q.left-20)),below=q.bottom+8+h<innerHeight||q.top<h+16;tip.style.left=x+scrollX+'px';tip.style.top=(below?q.bottom+8:q.top-h-8)+scrollY+'px'};
  if(inText)[...el.childNodes].find(n=>n.nodeType===3&&n.data.trim()).after(b);else el.append(b)}
addEventListener('click',e=>{if(!tip.contains(e.target))hideTip()});addEventListener('keydown',e=>{if(e.key==='Escape'&&tipBtn){const b=tipBtn;hideTip();b.focus()}});
if(location.protocol==='file:')note('Bitte öffne die App unter „johannesosterberg.github.io/WebCATSSTV“ oder starte sie mit „WebCATSSTV starten.command“. Nur dann merkt sich Chrome die Mikrofon-Erlaubnis, die auch für den Tonausgang nötig ist.');
useTpl('cq');drawPics();drawLog();draw();rigPlan();
/* Ein hier unbekanntes Gerät, das eine der Schwester-Apps gespeichert hat, bleibt gespeichert */
if(rigInfo(store('rig')))keepRig(store('rig'));else if(store('rig')!=='FTX-1'){myRig=OFFEN;setRig(OFFEN)}else $('rigSel').value='FTX-1';
L10N.start();
