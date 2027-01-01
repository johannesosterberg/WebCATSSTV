/* ---------- Anschluss und Geräteerkennung ---------- */
/* USB-Chips der Funkgeräte: Silicon Labs CP210x (FTX-1 und die meisten), FTDI, Icom (IC-705, IC-905). Beim FTX-1 kann der dritte Anschluss „usbmodem“ kein CAT. */
const USBCHIPS=[{usbVendorId:0x10c4},{usbVendorId:0x0403},{usbVendorId:0x0c26}],BAUD=[38400,4800,115200,9600,19200];
/* Welcher Chip in K4 und QMX steckt, ist nicht belegt, dort zeigt Chrome deshalb alle Anschlüsse */
const waehlePort=()=>navigator.serial.requestPort(rigInfo(rigName)?.alle?{}:{filters:USBCHIPS});

async function openSerial(port,baud){
  await port.open({baudRate:baud,dataBits:8,stopBits:1,parity:'none',flowControl:'none'});
  // RTS und DTR aus: Je nach Menü schalten sie den Sender ein. Kenwood antwortet ohne RTS nicht, deshalb dort an, aber nur wenn das Gerät ausgewählt ist.
  try{await port.setSignals({dataTerminalReady:false,requestToSend:rigInfo(rigName)?.fam==='kenwood'})}catch{}
  const w=port.writable.getWriter(),r=port.readable.getReader(),enc=new TextEncoder(),dec=new TextDecoder();
  let closing=false;const L={raw:null,onText:null,no:null,bytes:u=>w.write(u),write:s=>w.write(enc.encode(s)),
    close:async()=>{closing=true;try{await w.close()}catch{}try{await r.cancel()}catch{}await reading;try{w.releaseLock();r.releaseLock()}catch{}try{await port.close()}catch{}}};
  const reading=(async()=>{try{for(;;){const{value,done}=await r.read();if(done)break;if(L.raw)L.raw(value);else(L.onText||onData)(dec.decode(value))}if(!closing)setTimeout(()=>lost('Verbindung verloren.'))}catch(e){if(!closing)setTimeout(()=>lost('Verbindung verloren: '+e.message))}})();
  return L}

/* Erkennen: Es gehen nur Fragen nach der Kennung hinaus, nie „TX;“, denn das würde manche Geräte auf Senden schalten.
   Ergebnis: {n Name, L Anschluss mit Übersetzer}, {id} für ein unbekanntes Gerät oder null */
const frage=(L,cmd,muster,ms)=>new Promise(res=>{let b='';const zu=r=>{clearTimeout(t);L.onText=()=>{};res(r)},t=setTimeout(()=>zu(null),ms);
  L.onText=x=>{b=(b+x).slice(-200);const m=muster.exec(b.replace(/[^\x20-\x7e]/g,''));if(m)zu(m[1])};L.write(cmd).catch(()=>zu(null))});
async function erkenne(L){let id=null;for(let i=0;i<2&&!id;i++)id=await frage(L,'ID;',/ID(\d{3,4});/,500);
  if(id==='0840'){L.onText=null;return{n:'FTX-1',L}}
  if(YAESU[id])return{n:YAESU[id].n,L:yaesuLink(L,YAESU[id])};
  if(id==='017')id=/4/.test(await frage(L,'OM;',/OM([^;]*);/,500)||'')?'K4':'017';
  if(id==='020'&&(/^QC/.test(await frage(L,'OM;',/OM([^;]*);/,500)||'')||/QMX/.test(await frage(L,'VN;',/VN([^;]*);/,500)||'')))id='QMX';
  if(KENWOOD[id])return{n:KENWOOD[id].n,L:kenwoodLink(L,KENWOOD[id])};
  if(id)return{id};
  const a=await civFind(L);return a===null?null:{n:ICOM[a].n,L:icomLink(L,a)}}
/* Baudraten durchprobieren. Ergebnis zusätzlich: {fehler}, wenn sich der Anschluss nicht öffnen lässt */
async function sucheGeraet(port,bauds,sag){
  for(const baud of bauds){sag('Suche Funkgerät mit '+baud+' Baud …');let L;try{L=await openSerial(port,baud)}catch(fehler){return{fehler}}
    const r=await erkenne(L);if(r?.L)return{...r,baud};await L.close();if(r)return r}
  return null}
