/* ---------- Sprache ----------
   Die App ist auf Deutsch geschrieben. Bei Englisch übersetzt ein Beobachter jeden neuen Text anhand der Liste EN ("deutsch => englisch").
   {} steht für Eingesetztes, {r} bleibt unverändert, {k} sind Kilometer. Funktexte, Log und Eingaben werden nie übersetzt. */
const EN=String.raw`/*@@gemeinsam/englisch.txt@@*/
/*@@englisch.txt@@*/`;
const L10N=(()=>{
  const X=new Map(),T=[],back=new Map(),SKIP='#ftRows tbody,#jsChat .b,#ftLog,#ftSent,#jsCalls,script,style,textarea,#lang,.raw',ATT=['title','aria-label','placeholder'];
  for(const l of EN.split('\n')){const i=l.indexOf(' => ');if(i<0)continue;const d=l.slice(0,i),e=l.slice(i+4);if(/\{[rk]?\}/.test(d))T.push({n:d.replace(/\{[rk]?\}/g,'').length,k:d.match(/\{[rk]?\}/g),e:e.split(/\{[rk]?\}/),r:new RegExp('^'+d.split(/\{[rk]?\}/).map(s=>s.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&')).join('(.+?)')+'$','s')});else{X.set(d,e);if(!back.has(e))back.set(e,d)}}
  T.sort((a,b)=>b.n-a.n);
  const num=s=>s.replace(/(\d),(\d)/g,'$1.$2');
  const hit=s=>{if(X.has(s))return X.get(s);for(const t of T){const m=t.r.exec(s);if(m)return t.e.reduce((o,p,i)=>{const v=m[i],k=t.k[i-1];return o+(k==='{r}'?v:k==='{k}'?v.replace('.',','):hit(v)??num(v))+p})}return null};
  function line(s){const h=hit(s);if(h!==null)return h;const p=/^(• |✓ |✗ )(.*)$/s.exec(s);if(p)return p[1]+line(p[2]);
    for(const d of[' · ','  '])if(s.includes(d))return s.split(d).map(line).join(d);
    const w=s.split(/(?<=[.!?…“]) /);if(w.length>1){const o=[];let any=false;for(let i=0;i<w.length;){let j=w.length;for(;j>i;j--){const r=hit(w.slice(i,j).join(' '));if(r!==null){o.push(r);any=true;break}}if(j===i)o.push(w[j++]);i=j}if(any)return o.join(' ')}
    if(L10N.miss&&/[a-zäöü]{2}/.test(s))L10N.miss.add(s);return s.length<40?num(s):s}
  function tr(s){if(!/[A-Za-zÄÖÜäöü]|\d,\d/.test(s))return s;const m=/^(\s*)(.*?)(\s*)$/s.exec(s);if(!m[2])return s;const own=rigName!=='FTX-1'&&m[2].includes(rigName);let t=m[2];if(own)t=tausch(t,rigName,'FTX-1');t=t.split('\n').map(line).join('\n');if(own)t=t.replaceAll('FTX-1',rigName===OFFEN?'radio':rigName);return m[1]+t+m[3]}
  const radio=s=>s.replace('(Prüfsumme falsch)','(checksum error)').replace('(Rest fehlt)','(rest missing)').replace('(abgebrochen)','(aborted)');
  const O=new WeakMap(),A=new WeakMap();
  function text(n){const p=n.parentElement;if(!p)return;const v=n.data,o=O.get(n);if(o&&o.en===v)return;const sk=p.closest(SKIP)&&!(p.tagName==='SMALL'),de=sk?v:back.get(v)??v,en=sk?p.closest('#ftRows tbody,#jsChat .b')?radio(v):v:tr(de);if(en===v&&de===v){O.delete(n);return}O.set(n,{de,en});if(en!==v)n.data=en}
  function attr(e,a){const v=e.getAttribute(a);if(!v)return;const m=A.get(e)||{};if(m[a]?.en===v)return;const en=tr(v);if(en===v){delete m[a];return}m[a]={de:v,en};A.set(e,m);e.setAttribute(a,en)}
  function walk(r){if(r.nodeType===3)return text(r);if(r.nodeType!==1)return;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();)text(n);for(const e of[r,...r.querySelectorAll('[title],[aria-label],[placeholder]')])for(const a of ATT)if(e.hasAttribute(a))attr(e,a)}
  const work=L=>{for(const m of L)if(m.type==='characterData')text(m.target);else if(m.type==='attributes')attr(m.target,m.attributeName);else m.addedNodes.forEach(n=>n.isConnected&&walk(n))},ob=new MutationObserver(work);
  let title='';
  const on=()=>{title=document.title;document.title=tr(title);walk(document.body);ob.takeRecords();ob.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATT})};
  const off=()=>{work(ob.takeRecords());ob.disconnect();document.title=title;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const o=O.get(n);if(o){if(n.data===o.en)n.data=o.de;O.delete(n)}}
    for(const e of document.querySelectorAll('[title],[aria-label],[placeholder]')){const m=A.get(e);if(m){for(const a in m)if(e.getAttribute(a)===m[a].en)e.setAttribute(a,m[a].de);A.delete(e)}}};
  let lang='de';try{lang=localStorage.sprache||(/^de/i.test(navigator.language)?'de':'en')}catch{}
  let live=false;const me={miss:null,tr,get lang(){return lang},
    german(f){if(live&&lang==='en'){off();f();on()}else f()}, // Texte im deutschen Original ändern
    start(){live=true;$('lang').value=document.documentElement.lang=lang;if(lang==='en')on();$('lang').onchange=()=>me.set($('lang').value)},
    set(l){if(l===lang)return;if(lang==='en')off();lang=l;try{localStorage.sprache=l}catch{}document.documentElement.lang=l;for(const i of['swA','swB'])if($(i))$(i).value=l==='en'?$(i).value.replace(',','.'):$(i).value.replace('.',',');if(l==='en')on()}};
  return me})();

