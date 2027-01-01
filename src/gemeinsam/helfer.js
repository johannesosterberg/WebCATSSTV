/* ---------- Kleine Helfer ---------- */
const $=id=>document.getElementById(id),pad=(n,w)=>String(n).padStart(w,'0'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mk=(tag,p={},...ch)=>{const e=Object.assign(document.createElement(tag),p);e.append(...ch);return e};
/* Merkt sich Werte im Browser: store(name) liest, store(name, wert) schreibt */
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage[k]||'null');localStorage[k]=JSON.stringify(v)}catch{return null}};
/* Zwischenwerte aus einer Tabelle mit Stützstellen [[x,y],…] */
const lerp=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const[a,b]=T[i-1],[c,d]=T[i];return b+(d-b)*(x-a)/(c-a)}return T[T.length-1][1]};
/* Dekodieren und Takt laufen in eigenen Workern, damit die Seite dabei bedienbar bleibt */
const blobWorker=src=>new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
