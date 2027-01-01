/* ---------- Lautsprecher am Funkgerät ----------
   Beim Verbinden wird er stummgeschaltet, zum Dekodieren braucht es ihn nicht (USB hat einen eigenen Pegel).
   volBack: Stand beim Verbinden, kommt beim Trennen zurück, falls noch stumm. */
let volFor=null,volBack=0,volLast=+store('vol')||0;
const volSet=v=>{if(v>=12){volLast=v;store('vol',v)}put('AG0','AG0'+pad(v,3)+';','AG0;',v)},ear=on=>{if(link&&st.AG0!==undefined&&(st.AG0>0)!==on)volSet(on?volLast||40:0)};
S.push(()=>{if(!link)volFor=null;else if(volFor!==link&&st.AG0!==undefined){volFor=link;volBack=st.AG0;if(volBack>0){if(!volLast&&volBack>=12)volLast=volBack;setTimeout(()=>ear(false))}}
  const no=!link||st.AG0===undefined,v=st.AG0||0;$('vol').disabled=$('earGo').disabled=no;$('vol').value=v;$('earGo').textContent=v>0?'Lautsprecher: an':'Lautsprecher: aus';$('earGo').setAttribute('aria-pressed',v>0)});
$('vol').oninput=()=>volSet(+$('vol').value);$('earGo').onclick=()=>ear(!(st.AG0>0));
/* ---------- Display am Funkgerät ----------
   Dunkel: nur die Helligkeit des Bildschirms auf 0 (CAT-Befehl DA), Kontrast und LEDs bleiben. Einen Befehl zum Abschalten gibt es nicht.
   Der vorige Wert liegt im Browser und kommt beim zweiten Klick oder beim Trennen zurück, auch wenn die Seite zwischendurch geschlossen war. */
let dimFor=null;
const dimOf=()=>st.DA===undefined?NaN:+(st.DA.length===3?st.DA:st.DA.slice(4,6)),dimCmd=b=>st.DA.length===3?pad(b,3):st.DA.slice(0,4)+pad(b,2)+st.DA.slice(6),
  dimOld=()=>{const o=store('dim');return o&&o.rig===rigName?o.b:0},dimBack=()=>dimOf()===0&&dimOld()?'DA'+dimCmd(dimOld())+';':'';
S.push(()=>{if(!link)dimFor=null;else if(everOk&&dimFor!==link){const L=dimFor=link;setTimeout(async()=>{if(link===L&&await ask('DA;')==='ok'&&dimOf()>0)store('dim',null)})}
  const d=dimOf()===0;$('dimGo').disabled=!link||st.DA===undefined;$('dimGo').textContent=d?'Display hell':'Display dunkel';$('dimGo').setAttribute('aria-pressed',d)});
$('dimGo').onclick=async()=>{const L=link;if(!L||await ask('DA;')!=='ok'||link!==L)return;const b=dimOf();let n=0;if(b>0)store('dim',{rig:rigName,b});else n=dimOld()||(st.DA.length===3?128:10);const v=dimCmd(n);put('DA','DA'+v+';','DA;',v)};
addEventListener('pagehide',()=>{if(link&&dimBack())link.write(dimBack()).catch(()=>{})});
