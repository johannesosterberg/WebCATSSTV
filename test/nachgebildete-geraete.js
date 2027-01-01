/* Nachgebildete Funkgeräte für die Tests. Sie verhalten sich nach Handbuch und Hamlib, nicht nach einem echten Gerät: Ein bestandener Test heißt also nur,
   dass App und Unterlagen zusammenpassen. Unbekannte Befehle beantworten sie wie das Original mit „?“ (Icom: FA).
   nachbau(art, {…}) liefert einen Anschluss wie von navigator.serial. port.z: Zustand, port.rx: empfangene Befehle, port.tx: wann gesendet wurde. */
function nachbau(art,o){
  const z=Object.assign({f:14250000,tx:0,pc:50,split:0,ag:80,rg:255,sq:0,swr:1.3,alc:30,s:.5,nr:1,nrl:5,nb:1,nbl:5,anf:1,gt:2,pa:1,ra:0},o.z),rx=[],tx=[],E=new TextEncoder(),T=new TextDecoder(),p3=v=>String(Math.round(v)).padStart(3,'0');
  let ctl=null,open=null,sig={},rb='',ib=[],reihe=Promise.resolve();
  const raus=u=>{reihe=reihe.then(async()=>{await new Promise(r=>setTimeout(r,2));try{const n=u.length>>1;if(n){ctl.enqueue(u.slice(0,n));await new Promise(r=>setTimeout(r,1))}ctl.enqueue(u.slice(n))}catch{}})}; // in zwei Stücken, wie es am USB-Kabel vorkommt
  const senden=v=>{if(z.tx!==v)tx.push(v);z.tx=v};
  /* ----- Yaesu ----- */
  const y=(()=>{const m=o.m||{};Object.assign(z,{md:'2',sh:0,na:0,is:0,bp:'0',bpf:150,co:'0',cof:1500,ap:'0',ex:{...o.ex},span:'5',scm:'4',lv:'+00.0',vm:0,...o.z});
    return q=>{let r;const reg=(re,f)=>{const x=re.exec(q);if(!x)return false;r=f(x);return true},wert=(n,k,w)=>reg(new RegExp('^'+n+'$'),()=>n+String(z[k]).padStart(w,'0'))||reg(new RegExp('^'+n+'(\\d{'+w+'})$'),x=>{z[k]=+x[1]});
      if(reg(/^ID$/,()=>'ID'+o.id)||reg(/^FA$/,()=>'FA'+String(z.f).padStart(9,'0'))||reg(/^FA(\d{9})$/,x=>{z.f=+x[1]})||reg(/^MD0$/,()=>'MD0'+z.md)||reg(/^MD0([1-9A-E])$/,x=>{z.md=x[1]}))return r;
      if(reg(/^TX$/,()=>'TX'+z.tx)||reg(/^TX([01])$/,x=>senden(+x[1])))return r;
      if(m.kurz?reg(/^SH0$/,()=>'SH0'+String(z.sh).padStart(2,'0'))||reg(/^SH0(\d\d)$/,x=>{const g='12'.includes(z.md)?9:10;if(z.na?+x[1]>g:x[1]&&+x[1]<g&&+x[1])return'?';z.sh=+x[1]}):reg(/^SH0$/,()=>'SH00'+String(z.sh).padStart(2,'0'))||reg(/^SH00(\d\d)$/,x=>{if(+x[1]>(m.shmax||23))return'?';z.sh=+x[1]}))return r;
      if(m.kurz?reg(/^IS0$/,()=>'IS0'+(z.is<0?'-':'+')+String(Math.abs(z.is)).padStart(4,'0'))||reg(/^IS0([+-]\d{4})$/,x=>{z.is=+x[1]}):reg(/^IS0$/,()=>'IS00'+(z.is<0?'-':'+')+String(Math.abs(z.is)).padStart(4,'0'))||reg(/^IS00([+-]\d{4})$/,x=>{z.is=+x[1]}))return r;
      if(wert('NA0','na',1)||wert('NB0','nb',1)||wert('NR0','nr',1)||wert('NL0','nbl',3)||wert('RL0','nrl',2)||wert('BC0','anf',1)||wert('PA0','pa',1)||wert('RA0','ra',1)||wert('AG0','ag',3)||wert('RG0','rg',3)||wert('SQ0','sq',3))return r;
      if(reg(/^GT0$/,()=>'GT0'+z.gt)||reg(/^GT0([0-4])$/,x=>{z.gt=x[1]==='4'?5:+x[1]}))return r; // Automatik antwortet mit 4, 5 oder 6
      if(reg(/^BP00$/,()=>'BP0000'+z.bp)||reg(/^BP0000([01])$/,x=>{z.bp=x[1]})||reg(/^BP01$/,()=>'BP01'+p3(z.bpf))||reg(/^BP01(\d{3})$/,x=>{z.bpf=+x[1]}))return r;
      if(reg(/^PC$/,()=>'PC'+p3(z.pc))||reg(/^PC(\d{3})$/,x=>{if(+x[1]<5||+x[1]>(m.w||100))return'?';z.pc=+x[1]}))return r;
      if(reg(/^FT$/,()=>'FT'+z.split)||reg(m.ft2?/^FT([23])$/:/^FT([01])$/,x=>{z.split=+x[1]-(m.ft2?2:0)}))return r;
      if(!m.noST&&(reg(/^ST$/,()=>'ST'+(z.st||0))||reg(/^ST([0-2])$/,x=>{z.st=+x[1]})))return r;
      if(reg(/^SM0$/,()=>'SM0'+p3(z.s*255))||reg(/^RI0$/,()=>'RI00'+(m.lang?'000000':'')))return r;
      if(reg(/^RM([456])$/,x=>'RM'+x[1]+p3(z.tx?{4:z.alc,5:z.pc*1.5,6:z.swrRaw??30}[x[1]]:0)+(m.lang?'000':'')))return r;
      if(reg(/^VM/,()=>{z.vm++;return'?'}))return r; // schaltet hier zwischen Speicher und VFO um und darf nie ankommen
      if(m.ss&&(reg(/^SS04$/,()=>'SS04'+z.lv)||reg(/^SS04([+-]\d\d\.\d)$/,x=>{z.lv=x[1]})||reg(/^SS05$/,()=>'SS05'+z.span+'0000')||reg(/^SS05(\d)0000$/,x=>{z.span=x[1]})||m.ss>1&&(reg(/^SS06$/,()=>'SS06'+z.scm+'0000')||reg(/^SS06([0-9AB])0000$/,x=>{z.scm=x[1]}))))return r;
      if(q.startsWith('EX')){for(const k in z.ex)if(q==='EX'+k)return'EX'+k+z.ex[k];else if(q.startsWith('EX'+k)&&q.length===3+k.length){z.ex[k]=q.at(-1);return}}
      return'?'}})();
  /* ----- Kenwood und Elecraft ----- */
  const k=(()=>{const A=o.id,neu=A==='024'||A==='022',k4=A==='017';if(art==='kenwood')Object.assign(z,{md:'2',da:0,vfo:0,rm:{},bw:240,nbl:0,...o.z});
    const S=z.smax=k4?15:A==='024'||A==='022'?70:30,balken=()=>z.tx?z.pc/(A==='022'?200:100)*S:z.s*S;
    return q=>{let r;const reg=(re,f)=>{const x=re.exec(q);if(!x)return false;r=f(x);return true};
      if(reg(/^ID$/,()=>'ID'+A)||reg(/^FA$/,()=>'FA'+String(z.f).padStart(11,'0'))||reg(/^FA(\d{11})$/,x=>{z.f=+x[1]}))return r;
      if(o.qmx){if(reg(/^OM$/,()=>'OMQC')||reg(/^VN$/,()=>'VN1_05_000QMX')||reg(/^TQ$/,()=>'TQ'+z.tx)||reg(/^TX$/,()=>senden(1))||reg(/^RX$/,()=>senden(0)))return r; // nach Handbuch 1_05_000
        if(reg(/^MD$/,()=>'MD'+z.md)||reg(/^MD([1235679])$/,x=>{z.md=x[1]})||reg(/^FT$/,()=>'FT'+(z.split?1:0))||reg(/^F[RT]([012])$/,x=>{z.split=+x[1]}))return r;
        if(reg(/^PC$/,()=>'PC'+(z.tx?z.pc:0))||reg(/^SW$/,()=>'SW'+(z.tx?z.swrRaw??140:''))||reg(/^SR$/,()=>'SR'+(z.sperre||0))||reg(/^SM$/,()=>'SM45')||reg(/^AG0?$/,()=>'AG0'+p3(z.ag)))return r;return'?'}
      if(k4){if(reg(/^OM$/,()=>'OM APXSH4--')||reg(/^TQ$/,()=>'TQ'+z.tx)||reg(/^TX$/,()=>senden(1))||reg(/^RX$/,()=>senden(0)))return r;
        if(reg(/^MD$/,()=>'MD'+z.md)||reg(/^MD([1-79])$/,x=>{z.md=x[1]})||reg(/^DT$/,()=>'69'.includes(z.md)?'DT'+z.da:'?')||reg(/^DT([0-3])$/,x=>{if(z.da!==+x[1])z.md='9';z.da=+x[1]}))return r; // Wechsel holt eine andere Seitenlage zurück
        if(reg(/^BW$/,()=>'BW'+String(z.bw).padStart(4,'0'))||reg(/^BW(\d{4})$/,x=>{z.bw=+x[1]}))return r;
        if(reg(/^PCX?$/,()=>'PC'+(z.pc<=10?p3(z.pc*10)+'L':p3(z.pc)+'H'))||reg(/^PC(\d{3})([LH])$/,x=>{z.pc=x[2]==='L'?x[1]/10:+x[1]}))return r;
        if(reg(/^SM$/,()=>'SM'+String(Math.round(z.s*15)).padStart(4,'0'))||reg(/^TM$/,()=>'TM'+p3(z.tx?z.alc/8:0)+'000'+p3(z.tx?z.pc:0)+p3(z.tx?z.swr*10:0)))return r;
        if(reg(/^AG$/,()=>'AG'+p3(z.ag))||reg(/^AG(0[0-5]\d|060)$/,x=>{z.ag=+x[1]})||reg(/^FT$/,()=>'FT'+z.split)||reg(/^F([TR])([01])$/,x=>{if(x[1]==='T')z.split=+x[2]}))return r;return'?'}
      // TX ohne Ziffer, TX0 und TX1 senden, RX beendet es. Eine Abfrage dafür gibt es nur in IF.
      if(reg(/^TX$/,()=>senden(1))||reg(/^TX([012])$/,x=>{z.quelle=+x[1];senden(1)})||reg(/^RX$/,()=>senden(0)))return r;
      if(reg(/^IF$/,()=>'IF'+String(z.f).padStart(11,'0')+'     '+'+0000'+'0'+'0'+'0'+'00'+z.tx+(z.md[0]||'2')+z.vfo+'0'+z.split+'0'+'00'+'0'))return r;
      if(A==='022'?reg(/^OM0$/,()=>'OM0'+z.md)||reg(/^OM0([1-79A-F])$/,x=>{z.md=x[1]}):A==='024'?reg(/^SF0$/,()=>'SF0'+String(z.f).padStart(11,'0')+z.md)||reg(/^SF0(\d{11})([1-79A-F])$/,x=>{z.f=+x[1];z.md=x[2]}):
        reg(/^MD$/,()=>'MD'+z.md)||reg(/^MD([1-79])$/,x=>{z.md=x[1]})||reg(/^DA$/,()=>'DA'+z.da)||reg(/^DA([01])$/,x=>{if(!'1245'.includes(z.md))return'?';z.da=+x[1]}))return r;
      if(reg(/^PC$/,()=>'PC'+p3(z.pc))||reg(/^PC(\d{3})$/,x=>{if(+x[1]<5||+x[1]>(A==='022'?200:100))return'?';z.pc=+x[1]}))return r;
      if(neu?reg(/^TB([01])$/,x=>{z.split=+x[1]})||reg(/^FR([013])$/,x=>{z.vfo=+x[1]}):reg(/^FR([012])$/,x=>{z.vfo=+x[1];z.split=0})||reg(/^FT([012])$/,x=>{z.split=+x[1]===z.vfo?0:1}))return r;
      const n=A==='024'?'':'0',b=(c,k,w)=>reg(new RegExp('^'+c+'$'),()=>c+String(z[k]).padStart(w,'0'))||reg(new RegExp('^'+c+'(\\d{'+w+'})$'),x=>{z[k]=+x[1]});
      if(b('AG'+n,'ag',3)||b(A==='022'?'RG0':'RG','rg',3)||b('SQ'+n,'sq',3))return r;
      if(reg(A==='024'?/^SM$/:/^SM0$/,()=>(A==='024'?'SM':'SM0')+String(Math.round(balken())).padStart(4,'0')))return r;
      const M={swr:z.tx?z.swrRaw??{'021':8,'023':8,'024':15,'022':8}[A]:0,alc:z.tx?z.alc*S/2/64:0};
      if(neu?reg(/^RM([1-6])([01])$/,x=>{z.rm[x[1]]=+x[2]})||reg(/^RM$/,()=>[z.rm[1]&&'RM1'+String(Math.round(M.alc)).padStart(4,'0'),z.rm[2]&&'RM2'+String(M.swr).padStart(4,'0')].filter(Boolean).join(';')||'?'):reg(/^RM$/,()=>'RM1'+String(M.swr).padStart(4,'0')+';RM20000;RM3'+String(Math.round(M.alc)).padStart(4,'0')))return r;
      if(A!=='022'&&(b(A==='024'?'NB1':'NB','nb',1)||b('NR','nr',1)||b('BC','anf',1)||b('PA','pa',1)))return r;
      if(A==='021'||A==='023'){if(reg(/^RA$/,()=>'RA0'+z.ra+'00')||reg(/^RA0([01])$/,x=>{z.ra=+x[1]}))return r}
      if(A==='024'&&(b('GC','gt',1)||b('RA','ra',1)))return r;return'?'}})();
  /* ----- Icom ----- */
  const bcdL=(n,l)=>Array.from({length:l},(_,i)=>{const x=Math.floor(n/100**i)%100;return Math.floor(x/10)<<4|x%10}),zahl=a=>[...a].reverse().reduce((s,x)=>s*100+(x>>4)*10+(x&15),0),be=(v,l=2)=>bcdL(v,l).reverse();
  if(art==='icom')Object.assign(z,{md:1,da:0,fil:1,bw:30,ref:0,span:25000,scm:0,menu:{...o.menu},...o.z});
  const c=u=>{const a=u[2],d=[...u.slice(4,-1)];raus(u);if(a!==0&&a!==o.addr)return; // USB-Echo
    rx.push(d.map(x=>x.toString(16).padStart(2,'0')).join(' '));const rep=(...b)=>raus(new Uint8Array([0xFE,0xFE,0xE0,o.addr,...b,0xFD])),ok=()=>rep(0xFB),ng=()=>rep(0xFA),h=d.slice(0,2).map(x=>x.toString(16).padStart(2,'0')).join(' '),v=d.slice(2);
    const pegel=(n,k)=>{if(h!==n)return false;if(!v.length)rep(d[0],d[1],...be(z[k]));else{z[k]=zahl([...v].reverse());ok()}return true},schalter=(n,k)=>{if(h!==n)return false;if(!v.length)rep(d[0],d[1],z[k]);else{z[k]=v[0];ok()}return true};
    if(d[0]===0x19)return rep(0x19,0,o.addr);
    if(d[0]===0x0F){if(d.length===1)return rep(0x0F,z.split);z.split=d[1];return ok()}if(d[0]===0x11){if(d.length===1)return rep(0x11,z.ra);z.ra=d[1];return ok()}
    if(d[0]===3)return rep(3,...bcdL(z.f,5));if(d[0]===5){z.f=zahl(d.slice(1));return ok()}if(d[0]===4)return rep(4,z.md,z.fil);if(d[0]===6){z.md=d[1];z.fil=d[2];z.da=0;return ok()}
    if(!o.alt&&h==='25 00'){if(!v.length)return rep(0x25,0,...bcdL(z.f,5));z.f=zahl(v);return ok()}
    if(!o.alt&&h==='26 00'){if(!v.length)return rep(0x26,0,z.md,z.da,z.fil);if(v.length!==3)return ng();[z.md,z.da,z.fil]=v;return ok()}
    if(o.alt&&h==='1a 06'){if(!v.length)return rep(0x1A,6,z.da,z.da?z.fil:0);z.da=v[0];if(v[0])z.fil=v[1];return ok()}
    if(h==='1a 03'){if(z.md===5)return ng();if(!v.length)return rep(0x1A,3,...bcdL(z.bw,1));z.bw=zahl(v);return ok()}
    if(h==='1a 05'){const n=String(zahl([v[1],v[0]])).padStart(4,'0');if(!(n in z.menu))return ng();if(v.length===2)return rep(0x1A,5,v[0],v[1],z.menu[n]);z.menu[n]=v[2];return ok()}
    if(h==='1c 00'){if(!v.length)return rep(0x1C,0,z.tx);senden(v[0]);return ok()}
    if(pegel('14 01','ag')||pegel('14 02','rg')||pegel('14 03','sq')||pegel('14 06','nrl')||pegel('14 0a','pcR')||pegel('14 12','nbl')||o.lcd&&pegel('14 19','lcd'))return;
    if(schalter('16 02','pa')||schalter('16 12','gt')||schalter('16 22','nb')||schalter('16 40','nr')||schalter('16 41','anf'))return;
    const mt={'15 02':z.s*240,'15 11':z.tx?z.pcR:0,'15 12':z.tx?z.swrRaw??40:0,'15 13':z.tx?z.alc:0}[h];if(mt!==undefined)return rep(d[0],d[1],...be(Math.round(mt)));
    if(!o.alt&&o.scope!==false){if(h==='27 14'){if(v.length===1)return rep(0x27,0x14,0,z.scm);z.scm=v[1];return ok()}if(h==='27 15'){if(v.length===1)return rep(0x27,0x15,0,...bcdL(z.span,5));z.span=zahl(v.slice(1));return ok()}
      if(h==='27 19'){if(v.length===1)return rep(0x27,0x19,0,...be(Math.abs(z.ref)*100),z.ref<0?1:0);z.ref=zahl([v[2],v[1]])/100*(v[3]?-1:1);return ok()}}
    ng()};
  const port={z,rx,tx,name:o.name,get signale(){return sig},getInfo:()=>({usbVendorId:0x10c4,usbProductId:0xea70}),
    async open(x){if(open)throw new Error('belegt');open=x.baudRate;port.readable=new ReadableStream({start(k){ctl=k}});port.writable=new WritableStream({write(u){if(open!==(o.baud||38400)||o.rts&&!sig.requestToSend)return;
      if(art==='icom'){for(const x of u){ib.push(x);if(x===0xFD){let i=ib.length-1;while(i>0&&!(ib[i]===0xFE&&ib[i-1]===0xFE))i--;const g=new Uint8Array(ib.slice(Math.max(0,i-1)));ib=[];if(g[0]===0xFE&&g.length>5)c(g)}}return}
      rb+=T.decode(u);let i;while((i=rb.indexOf(';'))>=0){const q=rb.slice(0,i);rb=rb.slice(i+1);if(!q||q.charCodeAt(0)>127)continue;rx.push(q);const r=(art==='yaesu'?y:k)(q);if(r)raus(E.encode(r+';'))}}})},
    async setSignals(s){sig={...sig,...s}},async close(){open=null;rb='';ib=[]}};
  return port}
/* Alle Geräte der App als Nachbau: [Art, Eigenschaften] */
const NACHBAU=(()=>{const ex991={'062':'0','070':'0','071':'1','072':'0'},neu=(...a)=>Object.fromEntries(a.map(x=>[x,'2']));const Y=(name,id,m,ex)=>[name,'yaesu',{id,m,ex}],I=(name,addr,menu,x={})=>[name,'icom',{addr,baud:115200,menu,z:{pcR:128,lcd:90,nbl:120,nrl:120,ag:80},...x}];
  return[Y('FT-991','0570',{kurz:1,ft2:1,noST:1},ex991),Y('FT-991A','0670',{kurz:1,ft2:1,noST:1},ex991),Y('FTDX10','0761',{ft2:1,ss:2,lang:1},neu('010415','010416','010418')),Y('FTDX101D','0681',{ft2:1,ss:1,shmax:21,lang:1},neu('010404','010413','010414','010416')),
    Y('FTDX101MP','0682',{ft2:1,ss:1,shmax:21,lang:1,w:200},neu('010404','010413','010414','010416')),Y('FT-710','0800',{ss:2,lang:1},neu('010414','010417')),
    I('IC-7300',0x94,{'0067':0}),I('IC-7300MK2',0xB6,{'0085':0,'0096':1},{lcd:1}),I('IC-705',0xA4,{'0119':0}),I('IC-7610',0x98,{'0092':0}),I('IC-7760',0xB2,{'0130':0}),I('IC-9700',0xA2,{'0116':0,'0120':1},{lcd:1,z:{pcR:128,lcd:90,nbl:120,nrl:120,ag:80,f:144200000}}),
    I('IC-7100',0x88,{},{alt:1}),I('IC-7410',0x80,{},{alt:1}),I('IC-7600',0x7A,{},{alt:1}),I('IC-9100',0x7C,{},{alt:1}),I('IC-7850/7851',0x8E,{}),I('IC-905',0xAC,{},{z:{pcR:128,lcd:90,nbl:120,nrl:120,ag:80,f:144200000}}),
    ['TS-590S','kenwood',{id:'021',rts:1}],['TS-590SG','kenwood',{id:'023',rts:1}],['TS-890S','kenwood',{id:'024'}],['TS-990S','kenwood',{id:'022',rts:1}],['K4','kenwood',{id:'017',z:{ag:20,alc:64}}],['QMX','kenwood',{id:'020',qmx:1,z:{f:14060000,md:'3',pc:45,ag:91}}]]})();
