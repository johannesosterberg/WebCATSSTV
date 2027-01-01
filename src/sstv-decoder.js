/* ---------- SSTV: Bilder von Funkamateuren ----------
   Helligkeit steckt in der Tonhöhe (1500 Hz schwarz, 2300 Hz weiß), jede Zeile hat einen kurzen Impuls bei 1200 Hz.
   Vor dem Bild steht eine Kennung (VIS), die das Verfahren nennt. Zeiten in ms nach dem "Dayton Paper" (JL Barber, N7CXI). */
function SstvCore(){
  const M={};
  const martin=(vis,n,s)=>{M[n]={vis,n,W:320,H:256,T:4.862+.572+3*(s+.572),sync:[0,4.862],type:'rgb',ch:[[1,5.434],[2,5.434+s+.572],[0,5.434+2*(s+.572)]],s}};
  const scottie=(vis,n,s)=>{M[n]={vis,n,W:320,H:256,T:9+3*(s+1.5),sync:[2*(s+1.5),9],lead:9,type:'rgb',ch:[[1,1.5],[2,s+3],[0,2*(s+1.5)+10.5]],s}};
  const pd=(vis,n,W,H,s)=>{M[n]={vis,n,W,H,T:22.08+4*s,sync:[0,20],type:'pd',rows:2,s}};
  martin(44,'Martin 1',146.432);martin(40,'Martin 2',73.216);scottie(60,'Scottie 1',138.24);scottie(56,'Scottie 2',88.064);scottie(76,'Scottie DX',345.6);
  M['Robot 36']={vis:8,n:'Robot 36',W:320,H:240,T:150,sync:[0,9],type:'r36',s:88};M['Robot 72']={vis:12,n:'Robot 72',W:320,H:240,T:300,sync:[0,9],type:'r72',s:138};
  pd(93,'PD50',320,256,91.52);pd(99,'PD90',320,256,170.24);pd(95,'PD120',640,496,121.6);pd(98,'PD160',512,400,195.584);pd(96,'PD180',640,496,183.04);pd(97,'PD240',640,496,244.48);pd(94,'PD290',800,616,228.8);
  const BY=Object.values(M).sort((a,b)=>a.T-b.T),VIS=new Map(BY.map(m=>[m.vis,m])),clamp=v=>v<0?0:v>255?255:v;
  function Rx(fs,ev={}){
    const N=61,D=(N-1)/2,h=new Float32Array(N),fc=1050/fs;let sum=0;for(let i=0;i<N;i++){const x=i-D,w=.54-.46*Math.cos(2*Math.PI*i/(N-1));h[i]=(x?Math.sin(2*Math.PI*fc*x)/(Math.PI*x):2*fc)*w;sum+=h[i]}for(let i=0;i<N;i++)h[i]/=sum;
    const I=new Float32Array(2*N),Q=new Float32Array(2*N),w0=2*Math.PI*1750/fs,ms=fs/1000,CAP=fs*60;let k=0,ph=0,pi=0,pq=0;
    /* U, V: Drehung des Tons je Abtastwert (um die Filterlaufzeit verschoben), X: Ton für die Kennungssuche.
       Gemittelt wird die Drehung, nicht die Tonhöhe: starke Werte zählen mehr, so stört Rauschen weniger. */
    let U=new Float32Array(CAP),V=new Float32Array(CAP),X=new Float32Array(CAP),n=0,visAt=0,lateAt=0,cand=null;
    const me={state:'wartet',img:null,push,start,stop};
    const room=()=>{if(n<X.length)return;if(me.img){const big=q=>{const a=new Float32Array(q.length*2);a.set(q);return a};U=big(U);V=big(V);X=big(X);me.img.U=U;me.img.V=V}else{const keep=fs*20,d=n-keep;for(const q of[U,V,X])q.copyWithin(0,d,n);n=keep;visAt=Math.max(0,visAt-d);lateAt=Math.max(0,lateAt-d);if(cand)cand.e-=d}};
    const tone=(a,len,f)=>{const c=2*Math.cos(2*Math.PI*f/fs);let u=0,v=0,e=0;a=Math.round(a);len=Math.round(len);for(let i=0;i<len;i++){const x=X[a+i]||0,t=x+c*u-v;v=u;u=t;e+=x*x}return e<1e-9?0:2*(u*u+v*v-c*u*v)/(len*e)};
    const avg=(a,len)=>mean(U,V,a,a+len,fs);
    /* Kennung, die bei e endet: 300 ms Dauerton 1900 Hz, dann 10 Schritte zu 30 ms */
    function vis(e,strict){const s=e-300*ms;if(s-260*ms<0)return null;const t=[];for(let i=0;i<20;i++)t.push(avg(s-(250-i*11.6)*ms,8*ms));t.sort((a,b)=>a-b);if(Math.abs(t[10]-1900)>140||t[15]-t[5]>200)return null;
      const lead=o=>{let q=0;for(let i=0;i<6;i++)q+=tone(s-(250-i*38)*ms,30*ms,1900+o)/6;return q};let q=0,o=0;const o0=t[10]-1900;for(let i=-3;i<=3;i++){const x=lead(o0+i*15);if(x>q){q=x;o=o0+i*15}}if(q<(strict?.6:.22))return null;const w=j=>s+(j*30+3)*ms,L=24*ms,a=tone(w(0),L,1200+o),z=tone(w(9),L,1200+o);if(Math.min(a,z)<(strict?.45:.12))return null;q+=a+z;
      let c=0,p=0;for(let i=0;i<8;i++){const x=tone(w(i+1),L,1100+o),y=tone(w(i+1),L,1300+o);if(strict&&Math.max(x,y)<.45)return null;q+=Math.max(x,y)-Math.min(x,y);if(x>y){p^=1;if(i<7)c|=1<<i}}
      return p||!VIS.has(c)?null:{m:VIS.get(c),q,o,e}}
    /* Kennung verpasst? Dann verrät der Abstand der Zeilenimpulse das Verfahren. */
    function late(){const S=Math.floor(10.5*fs),a=n-S;if(a<0)return null;const y=new Uint8Array(Math.floor(S/ms));for(let i=0;i<y.length;i++){y[i]=Math.abs(avg(a+(i-.5)*ms,2*ms)-1200)<140?4:0}
      for(const m of BY){const L=Math.floor(y.length/m.T);if(L<8)continue;const b=new Float32Array(Math.floor(m.T)),w=Math.max(4,Math.round(m.sync[1])-1);for(let r=0;r<L;r++)for(let i=0;i<b.length;i++)b[i]+=y[Math.floor(r*m.T+i)]/(4*L);
        let t=0,s=0,best=0,at=0;for(const v of b)t+=v;for(let i=0;i<w;i++)s+=b[i];for(let i=0;i<b.length;i++){if(s>best){best=s;at=i}s+=b[(i+w)%b.length]-b[i]}
        if(best/w>.55&&(t-best)/(b.length-w)<.1){let t0=(at-.5-m.sync[0])%m.T;if(t0<0)t0+=m.T;return{m,t0:a+t0*ms}}}return null}
    function begin(m,t0,o,kind){const g={m,fs,t0,o,ppm:0,U,V,n,kind,t:ev.now?.()??0,par:0};me.img=g;me.state='bild';g.next=8;ev.image?.(g);if(kind!=='vis'){fit(g);ev.redo?.(g)}}
    function start(name){finish();begin(M[name],n,0,'hand')}
    function finish(){const g=me.img;me.img=null;me.state='wartet';cand=null;if(!g)return;g.n=n;g.U=U.slice(0,n);g.V=V.slice(0,n);if(count(g)>=8)fit(g);ev.end?.(g);visAt=n;lateAt=n+10*fs}
    function stop(){finish()}
    function push(x){for(let i=0;i<x.length;i++){if(n>=X.length)room();const s=x[i];ph+=w0;if(ph>6.283185307179586)ph-=6.283185307179586;I[k]=I[k+N]=s*Math.cos(ph);Q[k]=Q[k+N]=-s*Math.sin(ph);k=(k+1)%N;let a=0,q=0;for(let j=0;j<N;j++){a+=h[j]*I[k+j];q+=h[j]*Q[k+j]}
        const j=Math.max(0,n-D);U[j]=a*pi+q*pq;V[j]=q*pi-a*pq;pi=a;pq=q;X[n]=s;n++}
      const step=Math.round(4*ms);for(;visAt+step<n-D;visAt+=step){const v=vis(visAt,!!me.img);if(v&&(!cand||v.q>cand.q))cand=v;if(cand&&visAt>cand.e+24*ms){const c=cand;cand=null;finish();begin(c.m,c.e+(c.m.lead||0)*ms,c.o,'vis')}}
      const g=me.img;if(g){g.n=n-D;const L=count(g);if(L>=g.next){g.next=g.next<40?g.next*2:g.next+40;fit(g);ev.redo?.(g)}ev.line?.(g);if(L>=g.m.H/(g.m.rows||1)||g.kind!=='vis'&&L>20&&lost(g,L))finish()}
      else if(n-lateAt>fs){lateAt=n;const l=late();if(l)begin(l.m,l.t0,0,'spät')}}
    const lost=(g,L)=>{let c=0;for(let r=L-16;r<L;r++){const a=pos(g,r*g.m.T+g.m.sync[0]+g.m.sync[1]*.2);c+=Math.abs(mean(g.U,g.V,a,a+g.m.sync[1]*.6*ms,fs)-g.o-1200)<110}return c<6};
    return me}
  function mean(U,V,a,b,fs){let u=0,v=0;a=Math.max(0,Math.round(a));b=Math.max(a+1,Math.round(b));for(let i=a;i<b;i++){u+=U[i]||0;v+=V[i]||0}return 1750+Math.atan2(v,u)*fs/(2*Math.PI)}
  const pos=(g,t)=>g.t0+t*g.fs/1000*(1+g.ppm*1e-6);
  const count=g=>Math.max(0,Math.min(Math.floor((g.n-g.t0)/(g.m.T*g.fs/1000*(1+g.ppm*1e-6))),g.m.H/(g.m.rows||1)));
  /* Zeilenimpulse ausrichten: Phase und Schräglage so wählen, dass die Impulse genau übereinander liegen */
  function fit(g){const m=g.m,ms=g.fs/1000,L=count(g),H=[];if(L<6)return;const a=Math.max(0,g.t0-m.T*ms),e=Math.min(g.n,g.t0+(L+1)*m.T*ms*1.002),st=ms/2;const sm=i=>mean(g.U,g.V,i-6,i+7,g.fs);for(let i=a;i<e;i+=st)if(Math.abs(sm(i)-g.o-1200)<140)H.push((i-g.t0)/ms-m.sync[0]);
    if(H.length<L*3)return;const R=g.kind==='vis'?25:m.T/2,B=2,nb=Math.ceil(2*R*B),w=Math.max(4,Math.round(m.sync[1]*B)),b=new Float32Array(nb),dp=Math.max(2,2e5/(m.T*L)),lim=L<30?300:1500;let best=-1,bp=0,bo=0;
    for(let p=-lim;p<=lim;p+=dp){b.fill(0);const T=m.T*(1+p*1e-6);for(const x of H){let d=x-Math.round(x/T)*T+R;if(d>=0&&d<2*R)b[Math.floor(d*B)]++}let s=0;for(let i=0;i<w;i++)s+=b[i];for(let i=0;i+w<=nb;i++){const v=s-Math.abs(p)*1e-4;if(v>best){best=v;bp=p;bo=i/B-R}s+=(b[i+w]||0)-b[i]}}
    if(best<L*w*.3)return;
    /* Feinabgleich: Schwerpunkt jedes Impulses, Gerade durch alle Zeilen */
    const T=m.T*(1+bp*1e-6),c=bo+m.sync[1]/2,P=new Map();for(const x of H){const r=Math.round((x-c)/T),d=x-r*T-c;if(Math.abs(d)<m.sync[1]/2+1.5){const q=P.get(r)||[0,0];q[0]+=d;q[1]++;P.set(r,q)}}
    let pts=[...P].filter(([,q])=>q[1]>w*.6&&q[1]<w*1.5).map(([r,q])=>[r,q[0]/q[1]]),sl=0,ic=0;for(let k=0;k<3&&pts.length>5;k++){let sx=0,sy=0,xx=0,xy=0;const z=pts.length;for(const[x,y]of pts){sx+=x;sy+=y;xx+=x*x;xy+=x*y}sl=(z*xy-sx*sy)/(z*xx-sx*sx||1);ic=(sy-sl*sx)/z;pts=pts.filter(([x,y])=>Math.abs(y-ic-sl*x)<.6/(k+1)+.15)}
    if(Math.abs(sl)>.05){sl=0}g.t0+=(bo+ic+.25)*ms;g.ppm=((T+sl)/m.T-1)*1e6;while(g.t0<0)g.t0+=m.T*ms;
    if(g.kind!=='vis'){let u=0,v=0;for(let r=0;r<count(g);r++){const a=Math.round(pos(g,r*m.T+m.sync[0]+m.sync[1]*.3)),e=a+Math.round(m.sync[1]*.4*ms);for(let i=a;i<e;i++){u+=g.U[i]||0;v+=g.V[i]||0}}g.o=Math.max(-130,Math.min(130,1750+Math.atan2(v,u)*g.fs/(2*Math.PI)-1200))} // Verstimmung aus den Impulsen
    if(m.type==='r36'){let d=0;for(let r=0;r<count(g);r++){const a=pos(g,r*150+100.6);d+=(mean(g.U,g.V,a,a+3.2*g.fs/1000,g.fs)-g.o>1900?1:-1)*(r%2?1:-1)}g.par=d<0?1:0}}
  /* Zeile r (bei PD zwei Bildzeilen) in RGBA schreiben */
  function chan(g,t,s,W,out){const a0=pos(g,t),dw=s*g.fs/1000/W,half=Math.max(dw/2,1.2);for(let x=0;x<W;x++){const c=a0+(x+.5)*dw;out[x]=clamp((mean(g.U,g.V,c-half,c+half,g.fs)-g.o-1500)*.31875)}
    const e=W-({44:8,69:5}[s]||Math.ceil(.5*W/s));for(let x=e;x<W;x++)out[x]=out[e-1] // rechter Rand: in die letzte halbe Millisekunde wirkt schon der nächste Ton hinein, bei den Farben von Robot etwas länger
    return out}
  const yuv=(d,p,Y,R,B)=>{const y=298.082*(Y-16),r=R-128,b=B-128;d[p]=clamp((y+408.583*r)/256);d[p+1]=clamp((y-100.291*b-208.12*r)/256);d[p+2]=clamp((y+516.411*b)/256);d[p+3]=255};
  function draw(g,r,d,base){const m=g.m,W=m.W,t=r*m.T,A=()=>new Float32Array(W);
    if(m.type==='rgb'){const c=[A(),A(),A()];for(const[i,s]of m.ch)chan(g,t+s,m.s,W,c[i]);for(let x=0;x<W;x++){const p=base+x*4;d[p]=c[0][x];d[p+1]=c[1][x];d[p+2]=c[2][x];d[p+3]=255}return}
    if(m.type==='pd'){const y=chan(g,t+22.08,m.s,W,A()),R=chan(g,t+22.08+m.s,m.s,W,A()),B=chan(g,t+22.08+2*m.s,m.s,W,A()),z=chan(g,t+22.08+3*m.s,m.s,W,A());for(let x=0;x<W;x++){yuv(d,base+x*4,y[x],R[x],B[x]);yuv(d,base+(W+x)*4,z[x],R[x],B[x])}return}
    if(m.type==='r72'){const y=chan(g,t+12,138,W,A()),R=chan(g,t+156,69,W,A()),B=chan(g,t+231,69,W,A());for(let x=0;x<W;x++)yuv(d,base+x*4,y[x],R[x],B[x]);return}
    const q=r+((r%2)^g.par?-1:1),y=chan(g,t+12,88,W,A()),mine=chan(g,t+106,44,W,A()),other=q>=0&&q<count(g)?chan(g,q*m.T+106,44,W,A()):new Float32Array(W).fill(128),isR=!((r%2)^g.par);for(let x=0;x<W;x++)yuv(d,base+x*4,y[x],isR?mine[x]:other[x],isR?other[x]:mine[x])}
  /* Dauer einer Sendung in Sekunden, mit Kennung */
  const secs=n=>{const m=M[n];return(910+(m.lead||0)+m.T*m.H/(m.rows||1))/1000};
  /* Sendeton: rgb(x 0..1, y 0..1) -> [r,g,b] 0..255, Spitzenwert 0,3 */
  function signal(fs,name,rgb,{skew=0,vis=true}={}){const m=M[name],S=[],add=(f,t)=>S.push([f,t]),hz=v=>1500+clamp(v)*800/255;
    if(vis){add(1900,300);add(1200,10);add(1900,300);add(1200,30);let p=0;for(let i=0;i<7;i++){const b=m.vis>>i&1;p^=b;add(b?1100:1300,30)}add(p?1100:1300,30);add(1200,30)}
    if(m.lead)add(1200,9);const px=(y,f,s)=>{for(let x=0;x<m.W;x++)add(hz(f(rgb((x+.5)/m.W,(y+.5)/m.H))),s/m.W)},Y=c=>16+(65.738*c[0]+129.057*c[1]+25.064*c[2])/256,R=c=>128+(112.439*c[0]-94.154*c[1]-18.285*c[2])/256,B=c=>128+(-37.945*c[0]-74.494*c[1]+112.439*c[2])/256;
    for(let r=0;r<m.H/(m.rows||1);r++){if(m.type==='pd'){add(1200,20);add(1500,2.08);px(2*r,Y,m.s);px(2*r,R,m.s);px(2*r,B,m.s);px(2*r+1,Y,m.s)}
      else if(m.type==='r36'){add(1200,9);add(1500,3);px(r,Y,88);add(r%2?2300:1500,4.5);add(1900,1.5);px(r,r%2?B:R,44)}
      else if(m.type==='r72'){add(1200,9);add(1500,3);px(r,Y,138);add(1500,4.5);add(1900,1.5);px(r,R,69);add(2300,4.5);add(1500,1.5);px(r,B,69)}
      else if(m.lead){add(1500,1.5);px(r,c=>c[1],m.s);add(1500,1.5);px(r,c=>c[2],m.s);add(1200,9);add(1500,1.5);px(r,c=>c[0],m.s)}
      else{add(1200,4.862);add(1500,.572);px(r,c=>c[1],m.s);add(1500,.572);px(r,c=>c[2],m.s);add(1500,.572);px(r,c=>c[0],m.s);add(1500,.572)}}
    let tot=0;for(const s of S)tot+=s[1];const o=new Float32Array(Math.floor(tot*fs/1000)),q=1000/fs*(1+skew*1e-6);let j=0,end=S[0][1],ph=0;for(let i=0;i<o.length;i++){const t=i*q;while(t>=end&&j<S.length-1)end+=S[++j][1];ph+=2*Math.PI*S[j][0]/fs;if(ph>6.283185307)ph-=6.283185307;o[i]=.3*Math.sin(ph)}return o}
  return{Rx,M,count,draw,signal,secs}}
