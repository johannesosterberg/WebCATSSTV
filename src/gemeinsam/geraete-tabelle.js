/* Copyright (C) 2026 Johannes Osterberg, DN9ABC. Befehle und Umrechnungen nach Hamlib (https://github.com/Hamlib/Hamlib, LGPL 2.1 oder neuer),
   Copyright (C) der dort genannten Autoren, Namen in QUELLEN.md. SPDX-License-Identifier: GPL-3.0-or-later */
/* ---------- Funkgeräte ----------
   Alle Apps sprechen innen die CAT-Sprache des FTX-1. Für andere Geräte übersetzt ein Zwischenstück am Anschluss:
   geraet-yaesu.js, geraet-icom.js und geraet-kenwood.js (Kenwood und Elecraft). Hier stehen nur die Tabellen.
   Aufgenommen sind nur Geräte mit eingebauter USB-Soundkarte. Außer dem FTX-1 ist KEINES an einem echten Gerät getestet.
   Quellen: Hamlib (newcat.c, icom.c, ic*.c, kenwood.c, ts590.c, ts890s.c, ts990s.c, k3.c), CAT-Handbücher von FT-991A, FTDX10, FTDX101, FT-710,
   CI-V-Listen von IC-7300, IC-7300MK2, IC-9700; IC-705, IC-7610 und IC-7760 nach den Gerätedateien von wfview;
   QMX und QMX+ nach dem „CAT programming manual“ 1_05_000 von QRP Labs.

   Felder:  n Name · w höchste Leistung in Watt (vhf, uhf falls dort weniger) · swr Umrechnung Rohwert → SWR
   ex       Menüpunkte zum Einrichten: Nummer, Sollwert, Beschreibung. Nur diese werden je verstellt. exw: Stellen der Menünummer
   sh, ssb  Kennzahl für 3000 Hz Bandbreite im DATA-Betrieb und in SSB · bw Bandbreiten je Betriebsart: Kennzahl → Hz
   hint     was am Gerät von Hand zu prüfen ist · no: Befehle, die es bei diesem Gerät nicht gibt
   alle     Chrome zeigt alle Anschlüsse · fix: Leistung nicht einstellbar · voll: braucht vollen Sendeton · dat: Name der Digital-Betriebsart */
const SWR_NEW=[[0,1],[26,1.2],[52,1.5],[89,2],[126,3],[173,4],[236,5]],SWR_ICOM=[[0,1],[48,1.5],[80,2],[120,3],[240,6]],SWR_FTX=[[1,12],[1.35,39],[1.5,65],[2,89],[5,242],[6,255]];

/* Bandbreiten: Die Stelle in der Liste ist die Kennzahl, 0 Hz heißt „Standard“ */
const W_SSB=[0,300,400,600,850,1100,1200,1500,1650,1800,1950,2100,2250,2400,2450,2500,2600,2700,2800,2900,3000,3200,3500,4000];
const W_CW=[0,50,100,150,200,250,300,350,400,450,500,600,800,1200,1400,1700,2000,2400,3000,3200,3500,4000];
const widths=m=>'12'.includes(m)?W_SSB:'3786C9E'.includes(m)?W_CW:null;
const reihe=a=>Object.fromEntries(a.map((h,i)=>[i,h]).filter(x=>x[1])),bw3=(ssb,cw)=>({ssb:reihe(ssb),cw:reihe(cw),dig:reihe(cw)});
const W_101=[0,300,400,600,850,1100,1200,1500,1650,1800,1950,2100,2200,2300,2400,2500,2600,2700,2800,2900,3000,3200],W_991=[0,200,400,600,850,1100,1350,1500,...W_101.slice(8)];
const W_CW10=W_CW.slice(0,19),W_CW991=[...W_CW.slice(0,11),...W_CW.slice(12,19)];
const BW_FTX1=bw3(W_SSB,W_CW);

/* ----- Yaesu: Kennung aus „ID;“ -----   sh3: kurze SH-Form und Schmalfilter (NA) · ft2: FT antwortet mit 2/3 · noST: kein ST-Befehl · rl: Stufen der Rauschminderung */
const X991=[['062','1','DATA-Betrieb für Programme (DATA MODE = OTHERS)'],['070','1','Sendeton kommt von hinten (DATA IN SELECT = REAR)'],['072','2','Hinterer Eingang ist USB (DATA PORT SELECT = USB)'],['071','0','PTT nicht über RTS/DTR (DATA PTT SELECT = DAKY)']];
const xRear=(a,b,c)=>[[a,'1','Sendeton kommt von hinten (DATA MOD SOURCE = REAR)'],[b,'1','Hinterer Eingang ist USB (REAR SELECT = USB)'],[c,'0','PTT nicht über RTS/DTR (RPTT SELECT = DAKY)']];
const X101=[['010404','1',X991[0][2]],...xRear('010413','010414','010416')];
const YAESU={
  '0570':{n:'FT-991',w:100,ft2:1,noST:1,ex:X991,exw:3,sh:17,sh3:1,bw:bw3(W_991,W_CW991)},
  '0670':{n:'FT-991A',w:100,ft2:1,noST:1,ex:X991,exw:3,sh:17,sh3:1,bw:bw3(W_991,W_CW991)},
  '0761':{n:'FTDX10',w:100,ft2:1,swr:SWR_NEW,ex:xRear('010415','010416','010418'),exw:6,sh:18,bw:bw3(W_SSB,W_CW10)},
  '0681':{n:'FTDX101D',w:100,ft2:1,swr:SWR_NEW,ex:X101,exw:6,sh:18,bw:bw3(W_101,W_CW10)},
  '0682':{n:'FTDX101MP',w:200,ft2:1,swr:SWR_NEW,ex:X101,exw:6,sh:18,bw:bw3(W_101,W_CW10)},
  '0800':{n:'FT-710',w:100,swr:SWR_NEW,ex:[['010414','1','Sendeton kommt von USB (MOD SOURCE = USB)'],['010417','0','PTT nicht über RTS/DTR (RPTT SELECT = OFF)']],exw:6,sh:18,bw:bw3(W_SSB,[...W_CW10,3500,4000])}};
for(const p of Object.values(YAESU))Object.assign(p,{fam:'yaesu',rl:15});

/* ----- Icom: CI-V-Adresse ab Werk -----   alt: kennt die Befehle 25 und 26 nicht · lcd: Displayhelligkeit über CI-V 14 19 · att: Abschwächer in dB */
const xMod=(a,v)=>[a,v,'Sendeton kommt von USB (DATA MOD = USB)'],xSend=a=>[a,'0','Senden nicht über RTS/DTR (USB SEND = OFF)'];
const HAND='Von Hand prüfen: Im Menü des FTX-1 muss USB SEND auf OFF stehen.',HAND2='Von Hand prüfen: Im Menü des FTX-1 muss der Toneingang für DATA (DATA MOD) auf USB stehen und USB SEND auf OFF.';
const ICOM={
  0x94:{n:'IC-7300',w:100,att:20,ex:[xMod('0067','3')],hint:HAND},
  0xB6:{n:'IC-7300MK2',w:100,att:20,lcd:1,ex:[xMod('0085','1'),xSend('0096')]},
  0xA4:{n:'IC-705',w:10,att:20,ex:[xMod('0119','1')],hint:HAND},
  0x98:{n:'IC-7610',w:100,att:12,ex:[xMod('0092','3')],hint:HAND},
  0xB2:{n:'IC-7760',w:200,att:12,ex:[xMod('0130','1')],hint:HAND},
  0xA2:{n:'IC-9700',pa:1,w:100,att:10,lcd:1,uhf:75,ex:[xMod('0116','3'),xSend('0120')]},
  0x88:{n:'IC-7100',w:100,vhf:50,uhf:35,att:12,alt:1,hint:HAND2},
  0x80:{n:'IC-7410',w:100,alt:1,hint:HAND2},
  0x7A:{n:'IC-7600',w:100,att:12,alt:1,hint:HAND2},
  0x7C:{n:'IC-9100',pa:1,w:100,uhf:75,att:20,alt:1,hint:HAND2},
  0x8E:{n:'IC-7850/7851',w:200,att:12,hint:HAND2},
  0xAC:{n:'IC-905',pa:1,w:10,att:20,hint:HAND2}};
const W_ICOM=Object.fromEntries(Array.from({length:41},(_,i)=>[i,i<10?50+i*50:600+(i-10)*100])),W_ICAM=Object.fromEntries(Array.from({length:50},(_,i)=>[i,200+i*200]));
for(const p of Object.values(ICOM))Object.assign(p,{fam:'icom',ex:p.ex||[],swr:SWR_ICOM,sh:34,ssb:34,exw:4,rl:10,bw:{ssb:W_ICOM,cw:W_ICOM,dig:W_ICOM,am:W_ICAM}});

/* ----- Kenwood und Elecraft: Kennung aus „ID;“, der K4 zusätzlich über „OM;“ -----
   s: S-Meter Vollausschlag, S9 ist die Hälfte · alc: Rohwert bei 100 % ALC · lv: Regler → Befehl, Höchstwert · sw: Schalter → Befehl */
const HANDK='Von Hand prüfen: Im Menü des FTX-1 muss der Toneingang für DATA auf USB stehen, Senden über RTS und DTR muss aus sein. Stelle die Filterbreite am Gerät auf etwa 3000 Hz.';
const KENWOOD={
  '021':{n:'TS-590S',pa:1,w:100,art:590,s:30,alc:15,swr:[[0,1],[6,1.5],[12,2],[18,3],[30,10]],lv:{AG0:['AG0',255],RG0:['RG',255],SQ0:['SQ0',255]},sw:{NL0:'NB',RL0:'NR',BC0:'BC'}},
  '022':{n:'TS-990S',w:200,art:990,s:70,alc:35,swr:[[0,1],[7,1.5],[36,3],[43,6],[70,10]],lv:{AG0:['AG0',255],RG0:['RG0',255],SQ0:['SQ0',255]},sw:{},no:/^(SH|NA|EX|DA|NL|RL|BC)/},
  '024':{n:'TS-890S',w:100,art:890,s:70,alc:35,swr:[[0,1],[11,1.5],[23,2],[35,3],[70,15]],lv:{AG0:['AG',255],RG0:['RG',255],SQ0:['SQ',255]},sw:{NL0:'NB1',RL0:'NR',BC0:'BC'}},
  K4:{n:'K4',w:110,art:'k4',s:12,sh:60,ssb:54,swr:[[10,1],[255,25.5]],lv:{AG0:['AG',60]},sw:{},no:/^(NA|EX|DA|NL|RL|BC)/,
    bw:Object.fromEntries(['ssb','cw','dig'].map(g=>[g,Object.fromEntries([50,100,150,200,250,300,400,500,600,800,1000,1200,1500,1800,2000,2100,2200,2300,2400,2500,2600,2700,2800,2900,3000,3200,3500,4000].map(h=>[h/50,h]))])),
    hint:'Von Hand prüfen: Im Menü des FTX-1 muss der Toneingang für DATA auf USB stehen, Senden über RTS und DTR muss aus sein.'}};
KENWOOD['023']={...KENWOOD['021'],n:'TS-590SG'};
/* QMX und QMX+ von QRP Labs: Kennung wie ein TS-480, erst „OM;“ oder „VN;“ verrät das Gerät. SWR kommt in Hundertsteln, Leistung in Zehntelwatt. */
KENWOOD.QMX={n:'QMX',l:'QMX, QMX+',mk:'QRP Labs',w:5,art:'qmx',alle:1,fix:1,voll:1,dat:'DiGi',swr:[[100,1],[2500,25]],lv:{},sw:{},no:/^(SH|NA|EX|DA|NL|RL|BC|AG|RG|SQ|GT|PA|RA|PC)/,
  hint:'Von Hand prüfen: Stelle am Computer die Lautstärke des FTX-1 auf Maximum, sonst sendet es nicht. Blinkt im Display ein E, ist der Ton noch zu leise. Schalte im Menü „Protection“ den SWR-Schutz ein. Die Sendeleistung lässt sich nicht einstellen.'};
KENWOOD.K4.alle=1;KENWOOD.K4.mk='Elecraft';
for(const p of Object.values(KENWOOD))Object.assign(p,{fam:'kenwood',ex:[],rl:1,nl:1,no:p.no||/^(SH|NA|EX|DA)/,hint:p.hint||HANDK});

const RIGS=[...new Map([YAESU,ICOM,KENWOOD].flatMap(x=>Object.values(x)).map(p=>[p.n,p])).values()].sort((x,y)=>x.n<y.n?-1:1),rigInfo=n=>RIGS.find(p=>p.n===n);

/* ----- Einrichtung und gemerkter Stand je Gerät -----   Innen haben Menüpunkte immer sechs Stellen (EX000067 = Menü 0067). SETUP und SNAP gehören der App. */
const exKey=c=>'EX'+c.padStart(6,'0'),menuOf=p=>p?p.ex.map(([c,v,t])=>[t,exKey(c)+v+';',exKey(c)+';',()=>st[exKey(c)]===v]):[];
const setupOf=n=>{const p=rigInfo(n);if(!p)return SETUP;
  const w=[...p.sh3?[['Schmalfilter aus (NAR)','NA00;','NA0;',()=>st.NA0==='0']]:[],...p.sh?[['Bandbreite 3000 Hz','SH00'+pad(p.sh,2)+';','SH0;',()=>st.SH0===p.sh]]:[]];
  return[p.dat?['Betriebsart '+p.dat,...SETUP[0].slice(1)]:SETUP[0],...w,...menuOf(p),...SETUP.filter(x=>!/^(MD|SH|EX)/.test(x[1])&&!(p.noST&&x[2]==='ST;'))].filter(x=>!p.no?.test(x[1]))};
const snapOf=n=>{const p=rigInfo(n);return p?[['FA','FA;'],['MD0','MD0;'],...p.sh3?[['NA0','NA0;']]:[],['SH0','SH0;'],...p.ex.map(([c])=>[exKey(c),exKey(c)+';']),['RL0','RL0;'],['NL0','NL0;'],['BC0','BC0;'],['FT','FT;'],['ST','ST;']].filter(x=>!p.no?.test(x[0])):SNAP};

/* ----- Name des Geräts in allen Texten -----   Die Texte sind für das FTX-1 geschrieben, bei anderen Geräten wird der Name ersetzt. Elemente mit der Klasse fx gelten nur für das FTX-1,
   die mit np nicht für Geräte mit fester Leistung. Solange kein Gerät gewählt ist, steht dort „Funkgerät“. Das unsichtbare Trennzeichen unterscheidet den Platzhalter vom gewöhnlichen Wort. */
const OFFEN='Funk\u00ADgerät',tausch=(t,a,b)=>{if(a===b)return t;if(a===OFFEN)t=t.replaceAll('des '+a+'s','des '+b);else if(b===OFFEN)t=t.replaceAll('des '+a,'des '+b+'s');return t.replaceAll(a,b)};
let rigName='FTX-1';const RN=t=>tausch(String(t),'FTX-1',rigName);
function setRig(n){if(n!==rigName)L10N.german(()=>nameRig(n))}
function nameRig(n){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),old=rigName,x=rigInfo(n);rigName=n;
  for(let t;t=w.nextNode();)if(!t.parentElement.closest('footer,script,#rigSel')&&t.data.includes(old))t.data=tausch(t.data,old,n);
  for(const i of['rigNote','swRig'])if($(i))$(i).hidden=!x;for(const e of document.querySelectorAll('.fx'))e.hidden=n!=='FTX-1';for(const e of document.querySelectorAll('.np'))e.hidden=!!x?.fix;
  if($('rigHint')){$('rigHint').textContent=x?.hint?tausch(x.hint,'FTX-1',n):'';$('rigHint').hidden=!x?.hint}
  $('rigSel').value=n;if(typeof rigPlan==='function')rigPlan();if(typeof loadLvl==='function')loadLvl()}
let myRig='FTX-1'; // im Auswahlfeld gewähltes oder zuletzt erkanntes Gerät
function keepRig(n){myRig=n;store('rig',n===OFFEN?null:n);setRig(n)}
/* Auswahlfeld „Mein Funkgerät“ füllen */
const rigListe=()=>{const M={yaesu:'Yaesu',icom:'Icom',kenwood:'Kenwood'},A=[['Yaesu','FTX-1','FTX-1'],...RIGS.map(p=>[p.mk||M[p.fam],p.n,(p.l||p.n)+' (ungetestet)'])];
  $('rigSel').append(mk('option',{value:OFFEN,textContent:'Funkgerät wählen'}),...[...new Set(A.map(a=>a[0]))].sort().map(m=>mk('optgroup',{label:m},...A.filter(a=>a[0]===m).map(([,n,t])=>mk('option',{value:n,textContent:t})))))};

/* ----- Schutz vor schlechter Antenne für alle Geräte -----   Dreimal hintereinander SWR ab etwa 3 gilt als Hochwarnung (RI), bis der Sender aus ist. */
function guard(conv){let n=0,hi=false;return{
  swr(raw){const v=Math.round(lerp(SWR_FTX,lerp(conv||[[12,1],[39,1.35],[65,1.5],[89,2],[242,5]],raw)));n=v>=140?n+1:0;if(n>=3)hi=true;return v},
  get hi(){return hi},off(){n=0;hi=false}}}
