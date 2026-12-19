/* Magazzino PDR — app (GitHub Pages + Supabase) */
{
let POS=[["MOSTRA","MOSTRA"],["H01","H01"],["H02","H02"],["H03","H03"],["H04","H04"],["H05","H05"],["H06","H06"],["H06UP","H06UP"],["H07","H07"],["H07UP","H07UP"],["H08","H08"],["H08UP","H08UP"],["H09","H09"],["H09UP","H09UP"],["H10","H10"],["H10UP","H10UP"],["H11","H11"],["H11UP","H11UP"],["H12","H12"],["H13","H13"],["H13UP","H13UP"],["H14","H14"],["H15","H15"],["H15UP","H15UP"],["H16","H16"],["H17","H17"],["H17UP","H17UP"],["H18","H18"],["H_A","H-A"],["H_B","H-B"],["HANGAR_CASSA_20","HANGAR CASSA 20"],["HANGAR_CASSA_21","HANGAR CASSA 21"],["HANGAR_CASSA_22","HANGAR CASSA 22"],["HANGAR_CASSA_23","HANGAR CASSA 23"],["HANGAR_CASSA_24","HANGAR CASSA 24"],["HANGAR_CASSA_25","HANGAR CASSA 25"],["CAPANNO_ATTREZZI","CAPANNO ATTREZZI"],["LOGGIA_1","LOGGIA#1"],["LOGGIA_2","LOGGIA#2"],["LOGGIA_3","LOGGIA#3"],["LOGGIA_4","LOGGIA#4"],["LOGGIA_5","LOGGIA#5"],["LOGGIA_6","LOGGIA#6"],["LOGGIA_7","LOGGIA#7"],["LOGGIA_8","LOGGIA#8"],["LOGGIA_9","LOGGIA#9"],["LOGGIA_10","LOGGIA#10"],["LOGGIA_11","LOGGIA#11"],["LOGGIA_12","LOGGIA#12"],["PIAZZALE","PIAZZALE"],["A","A"],["TIVOLI","TIVOLI (sede)"]];
let PL=Object.fromEntries(POS),ZONE=[],PIETRE=[],bSel=null,bForm=null,bF={t:"",z:"",s:"presente",q:""};
const VEND=["Neri","Roberto","Lorenzo","Claudio","Federico","Michela","Paola","Caterina","Angelo","Teresa"];
const RUOLI={admin:"Amministratore",pdr:"Utente PDR",agente:"Agente",rivenditore:"Rivenditore",progettista:"Progettista",cliente:"Cliente",attesa:"In attesa",impresa:"Impresa"};
const UMS=["PZ","M2","ML","Fogli","Box","PAC"];
const FINITURE=["Spacco"];  // finiture proposte anche se nessun articolo le usa ancora
const TIPI={carico:"Carico",scarico:"Scarico",sposta:"Sposta",impegnativa:"Impegnativa",ordine:"Ordine fornitore",arrivo:"Arrivo da fornitore",ordann:"Ordine annullato",conta:"Conta fisica",evasa:"Impegnativa evasa",annullata:"Impegnativa annullata"};
const COSA={agente:"Agente di riferimento",conta:"Inventario",cassa:"Cassa spostata",ruolo:"Ruolo assegnato",scheda:"Scheda modificata",foto:"Foto caricata",articolo:"Nuovo articolo",materiale:"Nuovo materiale",matmod:"Materiale modificato",import:"Importazione",eliminato:"Articolo eliminato",matdel:"Materiale eliminato",zona:"Nuova zona",zonadel:"Zona eliminata",zonamod:"Zona modificata",pietra:"Blocchi e lastre",password:"Password reimpostata",tipologia:"Tipologia",gruppo:"Gruppo di zone",ordmag:"Magazzino d'arrivo cambiato",fornitore:"Nuovo fornitore",fornmod:"Fornitore modificato",forndel:"Fornitore eliminato",fornmat:"Materiali del fornitore",fornart:"Fornitori dell'articolo",codifica:"Codifica"};
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Numeri all'italiana con il punto delle migliaia sempre (1.400,00): Intl "it-IT" in alcuni browser non lo mette sotto i 10.000
const numIt=(v,min=0,max=2)=>{v=+v;if(!isFinite(v))return"";const t=Math.abs(v).toFixed(max).split(".");let d=t[1]||"";while(d.length>min&&d.endsWith("0"))d=d.slice(0,-1);const r=Math.round(Math.abs(v)*10**max)===0;return(v<0&&!r?"-":"")+t[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+(d?","+d:"")};
const nf={format:v=>numIt(v,0,2)};
const fmt=n=>nf.format(Math.round((+n||0)*100)/100);
const r6=n=>Math.round(n*1e6)/1e6;
const umL=u=>({M2:"m²",PZ:"pz",ML:"ml",MTL:"ml"}[u]||u||"");
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const toast=t=>{const e=$("toast");e.textContent=t;if(e.showPopover){try{e.hidePopover()}catch(_){}try{e.showPopover()}catch(_){}}e.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove("on"),3200)};
const errRaw=e=>(e&&(e.message||e.error_description||e.msg))||String(e||"errore");
const errMsg=e=>{const m=errRaw(e);if(/failed to fetch|networkerror|load failed|network request failed/i.test(m)||(typeof navigator!=="undefined"&&navigator.onLine===false))return "connessione assente o instabile, l'operazione non è stata registrata. Riprova";if(/jwt expired|invalid jwt|refresh token/i.test(m))return "la sessione è scaduta: esci e rientra";if(/permission denied|row-level security/i.test(m))return "operazione non consentita al tuo ruolo";return m};

/* ---------- stato ---------- */
let SIM=null;const RR=()=>SIM||ROLE;
const SOTTO={admin:["pdr","agente","rivenditore","impresa","progettista","cliente"],pdr:["agente","rivenditore","impresa","progettista","cliente"],agente:["rivenditore","impresa","progettista","cliente"],rivenditore:["cliente"],impresa:["cliente"],progettista:["cliente"],cliente:[]};
let sb=null,me=null,MYNAME="",ROLE="attesa",PROF=[],ARTS=[],MATS=[],VARS=[],ARTS_ALL=[],MATS_ALL=[],VARS_ALL=[],IMPS=[],ORDS=[],MOVS=[],REG=[];
let FORN=[],FM=[],FA=[],fSel=null;
/* duplica articolo: {src:id di partenza, a:campi copiati} finché la copia non è creata o annullata */
let CLONE=null;
const CLONE_K=["vis","n","tip","L","H","SP","mat","scelta","formato","spess","finit","fin","modello","variante","um","minimo","imb","comp","sc","rif_forn","in_listino","su_richiesta"];
const cloneOf=a=>({src:a.id,srcN:a.n,a:Object.fromEntries(CLONE_K.filter(k=>a[k]!=null).map(k=>[k,typeof a[k]==="object"?JSON.parse(JSON.stringify(a[k])):a[k]]))});
/* sconti rivenditori: staff e agenti scelgono di quale rivenditore vedere il prezzo */
let RIVS=[],RIVSEL=(()=>{try{return localStorage.getItem("pdr-rivsel")||""}catch{return ""}})();
const pct=v=>v==null||v===""?null:+v;
const rivCoeff=d=>!d||d.sc1==null?null:(1-d.sc1/100)*(1-(+d.sc2||0)/100)*(1-(+d.sc3||0)/100);
const rivScTxt=d=>!d||d.sc1==null?"":[d.sc1,d.sc2,d.sc3].filter(x=>x!=null&&+x!==0).map(x=>String(+x).replace(".",",")).join("+")+"%";
const rivCur=()=>RIVS.find(d=>d.id===RIVSEL&&d.sc1!=null)||RIVS.find(d=>d.sc1!=null)||null;
function applyRiv(){if(!["admin","pdr","agente"].includes(ROLE))return;const d=rivCur(),k=rivCoeff(d);
 for(const a of ARTS)a.prezzo_riv=k==null||a.prezzo_listino==null?null:Math.round(a.prezzo_listino*k*100)/100}
const rivNome=()=>["admin","pdr","agente"].includes(ROLE)?(rivCur()?.nome||""):"";
const lt2=t=>t==="riv"&&rivNome()?"Rivenditore "+rivNome():LT2[t];
let COD=[],kTipo="finitura",kSel=null;
let VISTA=(()=>{try{return JSON.parse(localStorage.getItem("pdr.vista"))||"elenco"}catch{return "elenco"}})();
let opOpen=false,sel=null,filt="",tipo="carico",posSel="",edit=false,matSel=null,zSel=null,busy=false;
const P={ops:()=>({admin:["carico","scarico","sposta","impegnativa","ordine","conta"],pdr:["carico","scarico","sposta","impegnativa","ordine","conta"],agente:["impegnativa"]}[RR()]||[]),
 staff:()=>RR()==="admin"||RR()==="pdr",code:()=>RR()==="admin",imp:()=>["admin","pdr","agente"].includes(RR()),etic:()=>["admin","pdr","agente"].includes(RR()),adm:()=>RR()==="admin",utenti:()=>RR()==="admin"||RR()==="pdr"};

const fis=a=>Object.values(a.g||{}).reduce((s,v)=>s+(+v||0),0);
const fisFI=a=>Object.entries(a.g||{}).reduce((s,[k,v])=>s+(k==="TIVOLI"?0:+v||0),0);
const impT=a=>+a.imp_tot||0;
/* kit (distinta base): il kit non ha giacenza, è disponibile quanto il componente più scarso */
const kitLim=a=>{const R=Array.isArray(a.kit)?a.kit:[];let m=null;for(const r of R){const v=Math.floor((+r.disp||0)/(+r.q||1));if(m==null||v<m.v)m={v,r}}return m?.r||null};
const kitPos=a=>POS.filter(([k])=>(a.kit||[]).some(r=>+ARTS.find(x=>x.id===r.id)?.g?.[k]));
const kitRows=a=>{if(!P.staff())return"";let h="";const lim=kitLim(a);
 if(Array.isArray(a.kit)&&a.kit.length)h+=`<dt>Kit composto da</dt><dd class="kitdd">${a.kit.map(r=>`<button class="matlink" data-goart="${esc(r.id)}">${fmt(r.q)} × ${esc(r.cod||"")} <span>${esc(r.n||"")}</span> →</button> <small class="${lim&&lim.id===r.id?"rio":"note"}">disponibili ${fmt(r.disp)}${lim&&lim.id===r.id?" · limita il kit":""}</small>`).join("<br>")}</dd>`;
 if(Array.isArray(a.nei_kit)&&a.nei_kit.length)h+=`<dt>Usato nei kit</dt><dd class="kitdd">${a.nei_kit.map(r=>`<button class="matlink" data-goart="${esc(r.id)}">${esc(r.cod||"")} <span>${fmt(r.q)} per kit</span> →</button>`).join("<br>")}</dd>`;
 return h};
const ordT=a=>+a.ord_tot||0;
/* scorta minima: sotto scorta se il disponibile è sotto il minimo; da riordinare quanto manca togliendo ciò che è già ordinato */
const minA=a=>a.minimo==null?null:+a.minimo;
const sotto=a=>minA(a)>0&&disp(a)<minA(a);
const riord=a=>minA(a)>0?Math.max(0,Math.round((minA(a)-disp(a)-ordT(a))*1e6)/1e6):0;
const MAG={FI:"Firenze",TIVOLI:"Tivoli"};
const isTiv=k=>{if(k==="TIVOLI")return true;const g=ZONE.find(z=>z.cod===k)?.gruppo,gt=ZONE.find(z=>z.cod==="TIVOLI")?.gruppo||"Sede Tivoli";return !!g&&g===gt};
const magSel=(o)=>`<select class="magsel" data-om="${o.id}" aria-label="Magazzino di arrivo">${o.magazzino?"":`<option value="" selected>— da indicare —</option>`}${Object.entries(MAG).map(([k,l])=>`<option value="${k}" ${o.magazzino===k?"selected":""}>${l}</option>`).join("")}</select>`;
const disp=a=>a.disp!=null?(P.staff()?+a.disp:Math.max(0,+a.disp)):fis(a)-impT(a);
const impsOf=a=>IMPS.filter(i=>i.art===a.id&&(RR()!=="agente"||i.creato_da===me));
const ordsOf=a=>ORDS.filter(o=>o.art===a.id).sort((x,y)=>String(x.data_prevista).localeCompare(String(y.data_prevista)));
const dtL=x=>{if(!x)return"";const[y,m,d]=String(x).slice(0,10).split("-");return d?`${d}/${m}/${y}`:String(x)};
const isoOggi=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const prossimo=a=>a.prossimo||"";
const form=a=>[a.L,a.H,a.SP].some(v=>v!=null)?[a.L,a.H].filter(v=>v!=null).map(fmt).join("×")+(a.SP!=null?" sp "+fmt(a.SP):""):"";
/* peso indicativo: travertino 2500 kg/m³, marmo/pietra/ceppo 2700; mosaici all'80% per le fughe */
function pesoA(a){const c=catOf(a.tip);if(!["pav","mos"].includes(c)||a.SP==null)return null;
 const n=((a.tip||"")+" "+(matOf(a.mat)?.nome||"")).toLowerCase(),dens=/travertin/.test(n)&&!/mosaici marmo|mattonelle marmo|mattonelle pietra/.test(n)?2500:2700;
 const m2=dens*(+a.SP)/100*(c==="mos"?.8:1),pz=c!=="mos"&&a.L!=null&&a.H!=null?m2*(+a.L)*(+a.H)/1e4:null;return{m2,pz,dens}}
const kg=v=>numIt(v,0,v<10?2:1);
const dimT=a=>[["L",a.L],["H",a.H],["SP",a.SP]].filter(x=>x[1]!=null).map(([l,v])=>l+" "+fmt(v)).join(" × ");
/* dimensioni per la scheda: per le composizioni (COMP40…) il formato con sotto i formati che la compongono */
function dimH(a){if(/^COMP/i.test(a.formato||"")){const f=[...new Set((Array.isArray(a.comp)?a.comp:[]).map(([,l,h])=>`${fmt(+l)}×${fmt(+h)}`))],sp=a.SP!=null?"SP "+fmt(a.SP):"";
 return `${esc(String(a.formato).toUpperCase())}${f.length?`<br><small class="compf">(${esc(f.join(" · "))})</small>`:""}${sp?`<br>${esc(sp)}`:""}`}
 return dimT(a)?esc(dimT(a)):""}
const matOf=c=>MATS.find(m=>m.cod===c);
/* ---------- visibilità per ruolo: admin e utenti PDR vedono tutto; per gli altri ruoli decidono articolo e materiale ---------- */
const VIS_R=["agente","rivenditore","progettista","impresa","cliente"];
const visOf=x=>Array.isArray(x?.vis)?x.vis:VIS_R;
const effVis=a=>{const m=MATS_ALL.find(x=>x.cod===a.mat);return visOf(a).filter(r=>!m||visOf(m).includes(r))};
const visTxt=v=>!v.length?"solo uso interno":v.length===VIS_R.length?"tutti":v.map(r=>RUOLI[r]).join(", ");
const visLim=a=>P.staff()&&effVis(a).length<VIS_R.length;
/* durante «Vedi come» lo staff vede solo ciò che vedrebbe il ruolo simulato (il database lo applica ai ruoli veri) */
function applySim(){const s=SIM&&!["admin","pdr"].includes(SIM);
 ARTS=s?ARTS_ALL.filter(a=>!a.da_completare&&effVis(a).includes(SIM)):ARTS_ALL;
 MATS=s?MATS_ALL.filter(m=>visOf(m).includes(SIM)):MATS_ALL;
 VARS=s?VARS_ALL.filter(v=>!MATS_ALL.some(m=>m.cod===v.mat)||MATS.some(m=>m.cod===v.mat)):VARS_ALL}
const visForm=(x,pre,nu)=>{const v=visOf(x||{});return `<div class="lsflag"><b>Visibile per</b>${VIS_R.map(r=>`<label class="chk"><input type="checkbox" data-${pre}vis="${r}" ${v.includes(r)?"checked":""} ${!P.adm()&&!nu&&!v.includes(r)?"disabled":""}> ${esc(RUOLI[r])}</label>`).join("")}<p class="note">Amministratore e utenti PDR vedono sempre tutto. Nessuna casella = solo uso interno.${P.adm()?"":" Puoi togliere ruoli; per aggiungerne serve l'amministratore."}</p></div>`};
const visLeggi=pre=>[...document.querySelectorAll(`[data-${pre}vis]`)].filter(i=>i.checked).map(i=>i.getAttribute(`data-${pre}vis`));
/* varianti di un materiale (scelta, cava, lotto…): tabella materiali_varianti; la sigla entra nel codice articolo dopo il materiale */
const varDi=c=>VARS.filter(v=>v.mat===c).sort((x,y)=>x.sig.localeCompare(y.sig,"it",{numeric:true}));
const varOf=(c,s)=>VARS.find(v=>v.mat===c&&v.sig===s);
const varN=(c,s)=>varOf(c,s)?.nome||cdN("scelta",s)||"";
const varT=a=>a.scelta?a.scelta+(varN(a.mat,a.scelta)?" — "+varN(a.mat,a.scelta):""):"—";
function matPadre(){return null}
const matFigli=()=>[];
function artsDiMat(m,lista){return(lista||ARTS).filter(a=>a.mat===m.cod)}
const matEff=m=>({foto:m.foto,link:m.link,album:m.album,padre:null});
const dove=a=>POS.filter(([k])=>+a.g?.[k]).map(([k,l])=>[l,+a.g[k]]);
const doveH=a=>{const d=dove(a);return d.length?d.map(([l,q])=>`<span>${esc(l)} · ${fmt(q)}</span>`).join(""):'<span class="none">nessuna posizione</span>'};
const when=ts=>{if(!ts)return"";const d=new Date(ts);return d.toLocaleDateString("it-IT")+" "+d.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})};
const today=()=>new Date().toLocaleDateString("it-IT");
const fotoUrl=p=>!p?"":/^https?:\/\//.test(p)?p:sb.storage.from("foto").getPublicUrl(p).data.publicUrl;
const num=v=>v==null?null:+v;
const mapArt=r=>({...r,L:num(r.l),H:num(r.h),SP:num(r.sp),g:r.g||{},fotoU:fotoUrl(r.foto)});

/* ---------- codifica PDR ----------
   mattonelle: MATERIALE[-SCELTA]-FORMATO[/SPESSORE mm se diverso dallo standard]-FINITURA
   lavabi, lavelli, piatti doccia: MATERIALE-MODELLO[-VARIANTE]-FINITURA
   mosaici: MATERIALE-DISEGNO+MISURE+POSA-FINITURA (il formato contiene disegno, misure in mm e posa)
   bordure (torelli, battiscopa, bordo piscina): MATERIALE[-SCELTA]-PEZZO+MISURE-FINITURA (pezzo: BT, BP, BO, BC, BS)
   griglie, canaline, pozzini: MATERIALE-PEZZO+MISURE/SPESSORE mm-FINITURA (pezzo: GL griglia, CN canalina, PZ pozzino; es. PDR067-GL1024/30-RU) */
const KT=[["finitura","Finiture"],["scelta","Scelte"],["formato","Formati"],["modello","Modelli"],["variante","Varianti"],["disegno","Disegni mosaico"],["posa","Pose mosaico"],["pezzo","Pezzi bordura"],["spessore","Spessori standard"]];
const CD=t=>COD.filter(c=>c.tipo===t).sort((a,b)=>(a.ord||0)-(b.ord||0)||String(a.sig).localeCompare(String(b.sig),"it",{numeric:true}));
const cdN=(t,s)=>COD.find(c=>c.tipo===t&&c.sig===s)?.nome||"";
const fam=t=>/^mattonell/i.test(t||"")?"M":/^(lavab|lavell|piatt)/i.test(t||"")?"L":/^mosaic/i.test(t||"")?"S":/^(torell|battiscop|bordo piscin|grigli)/i.test(t||"")?"B":"";
const spStd=t=>{const v=COD.find(c=>c.tipo==="spessore"&&c.sig===t)?.nome;return v?+v:null};
function compCod(f){const F=fam(f.tip);if(!F)return null;const m=String(f.mat||"").replace(/\//g,"+");
 const p=F==="M"?[m,f.scelta,f.formato&&f.formato+(f.spess&&+f.spess!==spStd(f.tip)?"/"+f.spess:""),f.finit]:F==="L"?[m,f.modello,f.variante,f.finit]:F==="B"?[m,f.scelta,f.formato,f.finit]:[m,f.formato,f.finit];
 const req=F==="M"||F==="B"?[0,2,3]:F==="L"?[0,1,3]:[0,1,2];if(req.some(i=>!p[i]))return null;return p.filter(Boolean).join("-")}
/* cose da sistemare (le vede solo l'amministratore, in rosso) */
function problemi(a){if(!P.adm())return[];const F=fam(a.tip),p=[];
 if(F){const need=F==="M"?[["mat","materiale"],["formato","formato"],["finit","finitura"]]:F==="L"?[["mat","materiale"],["modello","modello"],["finit","finitura"]]:F==="B"?[["mat","materiale"],["formato","pezzo e misure"],["finit","finitura"]]:[["mat","materiale"],["formato","formato mosaico"],["finit","finitura"]];
  const manca=need.filter(([k])=>!a[k]).map(x=>x[1]);
  if(manca.length)p.push("manca: "+manca.join(", "));else{const c=compCod(a);if(c&&a.cod!==c)p.push("il codice non corrisponde ai campi (dai campi: "+c+")")}
  if(a.tip==="Mattonelle Marmo"&&!a.spess)p.push("spessore da indicare")}
 if(a.mat&&matOf(a.mat)?.da_verificare)p.push("materiale "+a.mat+" da verificare");
 if(!a.mat&&!F&&catOf(a.tip)!=="acc")p.push("materiale mancante");
 if(a.prezzo_shop==null)p.push("prezzo mancante");
 if(a.shop_man!=null&&a.prezzo_sito!=null&&Math.abs(a.shop_man-a.prezzo_sito)>0.004)p.push(`prezzo da aggiornare sul sito: ${eur(a.prezzo_sito)} → ${eur(a.shop_man)}`);
 else if(a.shop_man!=null&&a.prezzo_sito==null&&a.wc_id)p.push(`prezzo da inserire sul sito: ${eur(a.shop_man)}`);
 if(a.tip&&tipIdx(a.tip)===99)p.push("tipologia «"+a.tip+"» non in elenco");else if(!a.tip)p.push("tipologia mancante");
 if(!a.cod)p.push("codice mancante");
 if(a.da_completare)p.push("da completare: nascosto a clienti, agenti e rivenditori");
 if(a.verifica)p.push("da controllare: "+a.verifica);
 if(!a.foto)p.push("foto mancante");
 if(a.cod){const d=ARTS.filter(x=>x.id!==a.id&&x.cod===a.cod&&(x.lotto||"")===(a.lotto||""));if(d.length)p.push(`stesso codice di «${d[0].n}»${d.length>1?` e altri ${d.length-1}`:""}: aggiungi il lotto o una variante`)}
 return p}
/* formato: il codice in pollici è nominale; la misura vera è quella della scheda (L × H in cm) */
const fmtReale=a=>!a.formato?null:a.L!=null&&a.H!=null?a.formato+" nominale — reale "+fmt(a.L)+"×"+fmt(a.H)+" cm":conNome("formato",a.formato)+" (nominale)";
const conNome=(t,v)=>v?v+(cdN(t,v)?" — "+cdN(t,v):""):null;
const codRows=a=>{const F=fam(a.tip),r=[];if(!F)return"";
 if(F==="M")r.push(["Variante materiale",varT(a)],["Formato",fmtReale(a)],["Spessore",a.spess?a.spess+" mm"+(+a.spess===spStd(a.tip)?" (standard)":""):null]);
 if(F==="L"){r.push(["Modello",conNome("modello",a.modello)]);if(a.variante)r.push(["Variante",conNome("variante",a.variante)])}
 if(F==="S")r.push(["Formato",a.formato||null]);
 if(F==="B")r.push(["Variante materiale",varT(a)],["Pezzo e misure",a.formato?a.formato+(cdN("pezzo",String(a.formato).slice(0,2))?" — "+cdN("pezzo",String(a.formato).slice(0,2)):""):null]);
 return r.map(([l,v])=>`<dt>${l}</dt><dd>${v==null?(P.staff()?'<span class="miss">da aggiungere</span>':'—'):esc(v)}</dd>`).join("")};

/* ---------- guida (codici e manuale) ---------- */
let GUIDA=null,gParte="manuale";
const PDFR={admin:"amministratore",pdr:"utente-pdr",agente:"agente",rivenditore:"rivenditore",impresa:"impresa",progettista:"progettista",cliente:"cliente"};
function sigleLive(t){const L=CD(t).filter(c=>c.attiva);if(!L.length)return null;const sp=t==="spessore",n=L.some(c=>c.descr);
 return `<table class="sigle"><thead><tr><th>${sp?"Tipologia":"Sigla"}</th><th>${sp?"Standard (mm)":"Nome"}</th>${n?"<th>Note</th>":""}</tr></thead><tbody>${L.map(c=>`<tr><td>${esc(c.sig)}</td><td>${esc(c.nome)}</td>${n?`<td>${esc(c.descr)}</td>`:""}</tr>`).join("")}</tbody></table>`}
const MANUALI=[["admin","amministratore","Amministratore","#1b1a19","Cercare, giacenze, prezzi, impegnative, modificare le schede e l'amministrazione (utenti, fornitori, codifiche, zone)."],
 ["pdr","utente-pdr","Utente PDR","#7A4E1D","Cercare gli articoli, giacenze e posizioni, prezzi, impegnative, modificare le schede, «Vedi come»."],
 ["agente","agente","Agente","#33508F","Cercare gli articoli, leggere la disponibilità, fare e annullare le impegnative per i clienti."],
 ["rivenditore","rivenditore","Rivenditore","#0E7C7B","Cercare gli articoli, leggere la disponibilità, il listino, lo shop e il prezzo riservato, scansionare e condividere."],
 ["impresa","impresa","Impresa","#B35C12","Cercare gli articoli, leggere la disponibilità, il listino, lo shop e il prezzo impresa riservato."],
 ["progettista","progettista","Progettista","#7A3FA6","Cercare gli articoli, leggere la disponibilità, il prezzo shop e il prezzo progettista."],
 ["cliente","cliente","Cliente","#1F5FA8","Cercare gli articoli, leggere la disponibilità e il prezzo di listino."]];
/* app installabile (PWA): Android, iPhone, Windows, Mac */
let instEvt=null;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();instEvt=e;if(!$("vH").hidden&&gParte==="manuale")guida()});
addEventListener("appinstalled",()=>{instEvt=null;toast("App installata");if(!$("vH").hidden)guida()});
try{if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))}catch{}
function installaH(){if(isStandalone())return "";
 const how=isIOS()?"Su iPhone e iPad apri l'app con <b>Safari</b>, tocca <b>•••</b> accanto all'indirizzo e poi <b>Condividi</b> (nelle versioni precedenti l'icona Condividi è in basso). Scorri, tocca <b>Aggiungi alla schermata Home</b>, lascia attivo <b>Apri come app web</b> e tocca <b>Aggiungi</b>."
  :instEvt?"Si installa come un'app vera: icona sulla schermata Home o sul desktop, si apre a schermo intero, senza barra del browser."
  :"<b>Android</b> (Chrome): menu ⋮ › <b>Aggiungi a schermata Home</b> › <b>Installa</b>. <b>Windows e Mac</b>: in Chrome clicca l'icona Installa nella barra dell'indirizzo, oppure ⋮ › Trasmetti, salva e condividi › <b>Installa Magazzino PDR</b>; in Edge ··· › App › <b>Installa questo sito come app</b>. <b>Mac con Safari</b>: File › <b>Aggiungi al Dock</b>. <b>iPhone</b>: Safari › ••• › Condividi › <b>Aggiungi alla schermata Home</b>.";
 return `<div class="mcard" style="--mc:#1b1a19;margin:8px 0 14px"><div class="mct"><b>Installa l'app</b></div><p>${how}</p>${instEvt?'<div class="mbtn"><button class="go" id="instBtn">Installa Magazzino PDR</button></div>':""}</div>`}
document.addEventListener("click",async e=>{if(!e.target.closest("#instBtn")||!instEvt)return;instEvt.prompt();try{await instEvt.userChoice}catch{}instEvt=null;guida()});
const manRuolo=()=>MANUALI.some(m=>m[0]===RR())?RR():"cliente";
const manVisibili=()=>{const r=manRuolo();return MANUALI.filter(m=>m[0]===r||(["admin","pdr","agente"].includes(r)&&(SOTTO[r]||[]).includes(m[0])))};
const absU=u=>new URL(u,location.href).href;
async function condividiFile(u,t){try{if(navigator.share){await navigator.share({title:t,url:absU(u)});return}await navigator.clipboard.writeText(absU(u));toast("Link copiato")}catch(e){if(e?.name!=="AbortError")prompt("Copia il link:",absU(u))}}
function manCard(f,nome,col,desc,mio){return `<div class="mcard" style="--mc:${col}"><div class="mct"><b>Manuale ${esc(nome)}</b>${mio?'<span class="pill" style="background:var(--mc);color:#fff">il tuo</span>':""}</div><p>${esc(desc)}</p>
 <div class="mbtn"><a class="go" href="guida/manuale-${f}.html" target="_blank" rel="noopener">Leggi</a><a class="go alt" href="guida/manuale-${f}.pdf" download>PDF</a><button class="go alt" data-mshare="${f}" data-mt="Manuale ${esc(nome)}">Condividi</button></div></div>`}
async function guida(){const B=$("gdBody");
 document.querySelectorAll("[data-gp]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.gp===gParte));
 const stf=["admin","pdr"].includes(manRuolo());if(gParte==="magazzino"&&!stf)gParte="manuale";
 const gm=document.querySelector('[data-gp="magazzino"]');if(gm)gm.hidden=!stf;
 document.querySelectorAll("[data-gp]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.gp===gParte));
 const man=gParte!=="codici";$("gdPdf").hidden=man;$("gdAll").hidden=true;
 if(gParte==="magazzino"){B.innerHTML=`<p class="note" style="margin:8px 0 12px">Il lavoro di magazzino: movimenti, conta, ordini e arrivi, consegne, inventario, imballi e colli.</p><div class="mgrid">${manCard("magazzino","di magazzino","#2F6B3A","Carico, scarico, sposta, conta fisica, a pezzi o in m², ordini e arrivi, preparare ed evadere le impegnative.",false)+manCard("inventario","inventario","#1F5F7A","Inventario per zona con la scansione: etichette, casse, conta, chiusura, foglio della zona.",false)+manCard("colli","operativo imballi e colli","#6B4E2E","Imballi standard, etichette dei colli, arrivo in colli, inventario, prelievi, spedizioni, con disegni.",false)}</div>`;return}
 if(man){const L=manVisibili(),r=manRuolo();
  B.innerHTML=installaH()+`<p class="note" style="margin:8px 0 12px">${L.length>1?"Uso ordinario: cercare gli articoli, leggere giacenze e prezzi, fare le impegnative. Il tuo manuale e quelli dei ruoli sotto il tuo, per aiutare i colleghi."+(stf?" Il lavoro di magazzino è nella scheda <b>Magazzino</b>.":""):"Il manuale a colori, da leggere qui, scaricare o condividere."}</p><div class="mgrid">${L.map(m=>manCard(m[1],m[2],m[3],m[4],m[0]===r)).join("")}</div>`;return}
 $("gdPdf").href="guida/codici.pdf";$("gdPdf").textContent="Scarica PDF codici";
 try{if(!GUIDA){const t=await (await fetch("guida/guida.html",{cache:"no-cache"})).text();GUIDA=new DOMParser().parseFromString(t,"text/html")}}
 catch(e){B.innerHTML=`<p class="err">Guida non caricata: ${esc(errMsg(e))}. Puoi scaricare il PDF.</p>`;return}
 const sec=GUIDA.querySelector('[data-parte="codici"]').cloneNode(true);
 sec.querySelectorAll("table.sigle[data-tipo]").forEach(tb=>{const h=sigleLive(tb.dataset.tipo);if(h)tb.outerHTML=h});
 const n=sec.querySelector(".nota");if(n)n.textContent="Le tabelle mostrano le sigle in uso adesso. Il PDF contiene quelle del giorno in cui è stato creato.";
 B.innerHTML=sec.innerHTML}

/* ---------- accesso ---------- */
/* azienda e partita IVA richieste a progettisti, imprese e rivenditori */
const AZT=["progettista","impresa","rivenditore"];
const pivaN=v=>String(v||"").toUpperCase().replace(/[\s.\-]/g,"");
function pivaOk(v){v=pivaN(v);if(/^(IT)?\d{11}$/.test(v)){const d=v.slice(-11);let s=0;for(let i=0;i<11;i++){let n=+d[i];if(i%2){n*=2;if(n>9)n-=9}s+=n}return s%10===0}
 return /^(?!IT)[A-Z]{2}[0-9A-Z]{2,13}$/.test(v)}
function pivaErr(az,pv){if(!String(az||"").trim())return "Inserisci il nome dell'azienda.";if(!pivaN(pv))return "Inserisci la partita IVA.";if(!pivaOk(pv))return "Partita IVA non valida: controlla le 11 cifre (per l'estero scrivi prima la sigla del paese).";return ""}
const azTxt=p=>[p.azienda,p.piva?"P.IVA "+p.piva:""].filter(Boolean).join(" · ");
/* privacy: informativa e termini del sito, consenso facoltativo alle email promozionali (ActiveCampaign) */
const PRIV_URL="https://www.pietredirapolano.com/privacy-policy/",TERM_URL="https://www.pietredirapolano.com/termini-e-condizioni/",PRIV_VER="sito 2026-12-11";
const legalH=()=>`<p class="note legal" style="margin:14px 0 0"><a href="${PRIV_URL}" target="_blank" rel="noopener">Privacy Policy</a> · <a href="${TERM_URL}" target="_blank" rel="noopener">Termini e condizioni</a> · PDR srl Pietre di Rapolano · P.IVA IT05909170481</p>`;
let MYPROF=null;
function privacyDlg(primo){let D=$("privDlg");if(!D){D=document.createElement("dialog");D.id="privDlg";D.className="opdlg";D.style.setProperty("--oc","#1b1a19");document.body.appendChild(D)}
 const mk=!!MYPROF?.marketing;
 D.innerHTML=`<div class="opdh"><div><b>${primo?"Privacy":"I miei dati"}</b><span>${esc(MYPROF?.email||"")}</span></div>${primo?"":'<button type="button" class="opx" id="privX" aria-label="Chiudi">✕</button>'}</div>
 <form id="privF" method="dialog" style="padding:14px 18px 18px">
 <p>I tuoi dati sono trattati da <b>PDR srl Pietre di Rapolano</b> per gestire il tuo account e i servizi del portale, come descritto nell'<a href="${PRIV_URL}" target="_blank" rel="noopener">informativa privacy</a>. Per l'uso del sito valgono i <a href="${TERM_URL}" target="_blank" rel="noopener">termini e condizioni</a>.</p>
 ${MYPROF?.privacy_il?`<p class="note">Informativa letta il ${when(MYPROF.privacy_il)}.</p>`:""}
 <label style="display:flex;gap:10px;align-items:flex-start;font-weight:400;margin:12px 0"><input type="checkbox" id="privMk" ${mk?"checked":""} style="width:22px;height:22px;flex:none;margin-top:2px"><span>Voglio ricevere via email novità, offerte e inviti di Pietre di Rapolano. <span class="note">Facoltativo: puoi cambiare idea quando vuoi, da qui o dal link in fondo a ogni email.</span></span></label>
 ${MYPROF?.marketing_il?`<p class="note">Ultima scelta sulle email: ${when(MYPROF.marketing_il)}.</p>`:""}
 <p class="err" id="privE"></p><button class="go" id="privOk" type="button">${primo?"Ho letto l'informativa, continua":"Salva"}</button></form>`;
 D.querySelector("#privX")?.addEventListener("click",()=>D.close());
 D.querySelector("#privOk").onclick=async()=>{const b=D.querySelector("#privOk");b.disabled=true;
  const{error}=await sb.rpc("set_privacy",{p_ver:PRIV_VER,p_marketing:D.querySelector("#privMk").checked,p_fonte:primo?"conferma al primo accesso":"I miei dati"});
  b.disabled=false;if(error){D.querySelector("#privE").textContent=errMsg(error);return}
  const{data:pr}=await sb.from("profili").select("*").eq("id",me).maybeSingle();MYPROF=pr;D.close();toast("Scelte privacy salvate")};
 if(primo)D.addEventListener("cancel",e=>e.preventDefault());
 D.showModal()}
function loginForm(mode){const m=mode||"in";
 const t={in:"Accedi",up:"Registrati",rec:"Recupera la password",nuova:"Nuova password"}[m];
 $("lf").innerHTML=`<h2 style="font-size:28px">${t}</h2>
 ${m==="in"?`<p class="note" style="margin:6px 0 4px">Entra con l'email e la password con cui ti sei registrato.</p>`:""}
 ${m==="up"?`<p class="note" style="margin:6px 0 4px">I clienti privati vedono subito articoli, disponibilità e prezzo di listino. Progettisti, imprese e rivenditori indicano azienda e partita IVA e vedono i loro prezzi dopo l'approvazione di Pietre di Rapolano.</p>`:""}
 ${m==="rec"?`<p class="note" style="margin:6px 0 4px">Ti mandiamo un'email con il link per impostare una nuova password. Se non arriva, chiedi all'amministratore una password temporanea.</p>`:""}
 ${m==="nuova"?`<p class="note" style="margin:6px 0 4px">Scegli la tua nuova password personale.</p>`:""}
 <form id="lform">
 ${m==="up"?`<label for="lN">Nome e cognome</label><input id="lN" autocomplete="name" required><label for="lT">Chi sei</label><select id="lT" required><option value="cliente">Cliente privato</option><option value="progettista">Progettista (architetto, designer…)</option><option value="impresa">Impresa</option><option value="rivenditore">Rivenditore</option><option value="altro">Collaboratore o agente PDR</option></select><div id="lAz" hidden><label for="lA">Nome azienda</label><input id="lA" autocomplete="organization" maxlength="200"><label for="lV">Partita IVA</label><input id="lV" autocomplete="off" maxlength="20" placeholder="11 cifre, o con sigla del paese per l'estero (es. DE123456789)" spellcheck="false"></div>`:""}
 ${m!=="nuova"?`<label for="lE">Email</label><input id="lE" type="email" autocomplete="email" required>`:""}
 ${m!=="rec"?`<label for="lP">Password${m==="up"||m==="nuova"?" (almeno 8 caratteri)":""}</label><input id="lP" type="password" autocomplete="${m==="in"?"current-password":"new-password"}" required minlength="${m==="in"?1:8}">`:""}
 ${m==="up"?`<label style="display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:14px"><input type="checkbox" id="lPr" required style="width:22px;height:22px;flex:none;margin-top:2px"><span>Ho letto l'<a href="${PRIV_URL}" target="_blank" rel="noopener">informativa privacy</a> di Pietre di Rapolano.</span></label>
 <label style="display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:10px"><input type="checkbox" id="lMk" style="width:22px;height:22px;flex:none;margin-top:2px"><span>Voglio ricevere via email novità, offerte e inviti di Pietre di Rapolano. <span class="note">Facoltativo.</span></span></label>`:""}
 <p class="err" id="lErr"></p><p class="note" id="lOk"></p>
 <button class="go" type="submit">${t}</button></form>
 <div class="btnrow" style="margin-top:14px">${m==="nuova"?`<button class="sm" onclick="location.reload()">Annulla</button>`:m!=="in"?`<button class="sm" data-lm="in">Ho già un account</button>`:`<button class="sm" data-lm="up">Registrati</button><button class="sm" data-lm="rec">Password dimenticata</button>`}</div>${legalH()}`;
 if(m==="up"){const tg=()=>{const on=AZT.includes($("lT").value);$("lAz").hidden=!on;$("lA").required=on;$("lV").required=on};$("lT").onchange=tg;tg()}
 $("lform").onsubmit=async ev=>{ev.preventDefault();$("lErr").textContent="";$("lOk").textContent="";const b=ev.submitter||$("lform").querySelector("button");b.disabled=true;
  try{const email=$("lE")?.value.trim(),pw=$("lP")?.value;
   if(m==="in"){const{error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error}
   else if(m==="up"){if(AZT.includes($("lT").value)){const ez=pivaErr($("lA").value,$("lV").value);if(ez){$("lErr").textContent=ez;b.disabled=false;return}}const{data,error}=await sb.auth.signUp({email,password:pw,options:{data:{nome:$("lN").value.trim(),tipo:$("lT").value,privacy:$("lPr")?.checked?PRIV_VER:"",marketing:!!$("lMk")?.checked,...(AZT.includes($("lT").value)?{azienda:$("lA").value.trim(),piva:pivaN($("lV").value)}:{})},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data?.session){location.reload();return}$("lOk").textContent="Fatto. Controlla la tua email e apri il link di conferma, poi accedi.";}
   else if(m==="rec"){const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;$("lOk").textContent="Se l'email è registrata e il servizio di invio lo permette, arriverà un link. Se non arriva entro qualche minuto, chiedi all'amministratore: può impostarti una password temporanea.";}
   else{const{error}=await sb.auth.updateUser({password:pw});if(error)throw error;toast("Password aggiornata");start()}
  }catch(e){$("lErr").textContent=traduci(errMsg(e))}finally{b.disabled=false}};
}
const traduci=m=>/Invalid login/i.test(m)?"Email o password non corrette.":/Email not confirmed/i.test(m)?"Devi prima confermare l'email: apri il link che ti è arrivato.":/already registered/i.test(m)?"Questa email è già registrata: accedi o recupera la password.":/Password should be/i.test(m)?"La password deve avere almeno 8 caratteri.":/rate limit/i.test(m)?"Troppe email inviate nell'ultima ora: il servizio di invio è temporaneamente bloccato. Riprova più tardi o avvisa l'amministratore.":m;
function mostraLogin(mode){views(null);$("nav").hidden=true;$("whoami").hidden=true;$("kp").innerHTML="";$("vL").hidden=false;loginForm(mode)}
$("lf").addEventListener("click",e=>{const b=e.target.closest("[data-lm]");if(b)loginForm(b.dataset.lm)});
async function esci(){await sb.auth.signOut();location.reload()}

/* ---------- caricamento dati ---------- */
async function q(p){const{data,error}=await p;if(error)throw error;return data||[]}
async function loadAll(){
 const [arts,mats]=await Promise.all([q(sb.from("v_articoli").select("*").order("riga",{ascending:true,nullsFirst:false})),q(sb.from("materiali").select("*"))]);
 setZone(await q(sb.from("zone").select("*")).catch(()=>[]));COD=await q(sb.from("codifiche").select("*")).catch(e=>{console.error("codifiche",e);if(P.staff())toast("Sigle della codifica non caricate: "+errMsg(e));return[]});ARTS=arts.map(mapArt);MATS=mats.sort((x,y)=>String(x.cod).localeCompare(String(y.cod),"it",{numeric:true}));VARS=await q(sb.from("v_materiali_varianti").select("*")).catch(e=>{console.error("varianti",e);return[]});ARTS_ALL=ARTS;MATS_ALL=MATS;VARS_ALL=VARS;applySim();
 IMPS=P.imp()?await q(sb.from("impegnative").select("*").order("creato_il")):[];
 ORDS=P.staff()?await q(sb.from("ordini").select("*")):await q(sb.from("v_arrivi").select("*"));
 if(["admin","pdr","agente"].includes(ROLE)){RIVS=await q(sb.rpc("rivenditori_sconti")).catch(e=>{console.error("rivenditori",e);return[]});applyRiv()}
 if(P.staff()){[MOVS,REG]=await Promise.all([q(sb.from("movimenti").select("*").order("ts",{ascending:false}).limit(300)),q(sb.from("registro").select("*").order("ts",{ascending:false}).limit(300))])}
 if(P.staff()){[FORN,FM,FA]=await Promise.all([q(sb.from("fornitori").select("*")).catch(()=>[]),q(sb.from("fornitore_materiali").select("*")).catch(()=>[]),q(sb.from("fornitore_articoli").select("*")).catch(()=>[])]);FORN.sort((x,y)=>x.nome.localeCompare(y.nome,"it",{numeric:true}))}
 if(P.staff()){[CONTE,CRIGHE]=await Promise.all([q(sb.from("conte").select("*")).catch(()=>[]),q(sb.from("conta_righe").select("*").order("id")).catch(()=>[])])}
 PIETRE=P.staff()?await q(sb.from("pietre").select("*").order("cod")).catch(e=>{console.error("pietre",e);return[]}):[];
 if(P.utenti())PROF=await q(sb.from("profili").select("*").order("creato_il"));
 render()}
let rt=null;const ricarica=()=>{clearTimeout(rt);rt=setTimeout(()=>loadAll().catch(e=>console.error(e)),400)};
function pendenti(){if(!P.utenti())return;const n=PROF.filter(p=>p.ruolo==="attesa").length;$("tabU").innerHTML=`Utenti${n?`<span class="bdg">${n}</span>`:""}`;
 const b=$("pend");b.hidden=!n||!$("vU").hidden;if(n)b.innerHTML=`⚠ ${n===1?"C'è 1 nuovo utente":`Ci sono ${n} nuovi utenti`} in attesa di approvazione <button id="pendGo">Vai a Utenti</button>`}
function render(){if(curV==="B"&&!$("vB").hidden&&!bForm&&!document.querySelector("#bBox .prev,#bLabBox .prev"))blocchi();kpis();ordSel();chips();sub();list();pendenti();
 if(sel&&!busy&&!edit&&sel!=="__new"&&ARTS.some(x=>x.id===sel)){const keep=["fp","fp2","fv","fc","fq","fn","ff","fr","fd"].map(i=>[i,$(i)?.value]),km=document.querySelector("input[name=fmag]:checked")?.value;detail();keep.forEach(([i,v])=>{if($(i)&&v!=null)$(i).value=v});if(km){const r=document.querySelector(`input[name=fmag][value="${km}"]`);if(r)r.checked=true}preview()}
 if(!$("vT").hidden)mats();if(!$("vF").hidden)forns();if(!$("vY").hidden)tipi();if(!$("vK").hidden)codif();if(!$("vG").hidden)gruppi();if(!$("vZ").hidden)zones();if(!$("vO").hidden)ordini();if(!$("vM").hidden)movs();if(!$("vU").hidden)utenti();if(!$("vP").hidden)listino();if(!$("vS").hidden)spedizioni();if(!$("vI").hidden)inventario();if(!$("vE").hidden)impCard();if(!$("vQ").hidden)eAgg()}

/* totali per gruppo: lavabi (pz) e pavimenti/rivestimenti (m²); disponibile = somma dei disponibili positivi */
function kpTot(f){const L=ARTS.filter(a=>!a.is_kit&&f(a));return{fis:L.reduce((s,a)=>s+Math.max(0,fis(a)),0),disp:L.reduce((s,a)=>s+Math.max(0,disp(a)),0)}}
function kpGruppi(staff){const lav=kpTot(a=>["bag","cuc"].includes(catOf(a.tip))&&umU(a)==="PZ"),pav=kpTot(a=>catOf(a.tip)==="pav"&&umU(a)==="M2"),n=v=>numIt(Math.round(v),0,0);
 return `<span class="kpsec">Lavabi bagno e cucina</span>${staff?`<span><b>${n(lav.fis)} <small>pz</small></b>a magazzino</span>`:""}<span><b>${n(lav.disp)} <small>pz</small></b>disponibili</span><span class="kpsec">Pavimenti e rivestimenti</span>${staff?`<span><b>${n(pav.fis)} <small>m²</small></b>a magazzino</span>`:""}<span><b>${n(pav.disp)} <small>m²</small></b>disponibili</span>`}
function kpis(){if(!P.staff()){$("kp").innerHTML=`<span><b>${ARTS.length}</b>articoli</span><span><b>${ARTS.filter(a=>disp(a)>0).length}</b>disponibili</span>${kpGruppi(false)}`;return}$("kp").innerHTML=`<span><b>${ARTS.length}</b>articoli</span><span><b>${ARTS.filter(a=>fis(a)>0).length}</b>con giacenza</span><span><b>${ARTS.filter(a=>a.foto).length}</b>con foto</span><span><b>${ARTS.filter(a=>impT(a)>0).length}</b>con impegnative</span><span><b>${ARTS.filter(a=>ordT(a)>0).length}</b>in arrivo</span>${kpGruppi(true)}`}
/* categorie (con icona) e filtri di servizio */
const IC={pav:'<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
 mos:'<rect x="3" y="3" width="5" height="5"/><rect x="9.5" y="3" width="5" height="5"/><rect x="16" y="3" width="5" height="5"/><rect x="3" y="9.5" width="5" height="5"/><rect x="9.5" y="9.5" width="5" height="5"/><rect x="16" y="9.5" width="5" height="5"/><rect x="3" y="16" width="5" height="5"/><rect x="9.5" y="16" width="5" height="5"/><rect x="16" y="16" width="5" height="5"/>',
 bag:'<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M12 11V5a2 2 0 0 1 4 0"/><path d="M9 21h6"/>',
 cuc:'<path d="M2 12h20M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M12 12V5a2 2 0 0 1 4 0v1"/><path d="M8 16h8"/>',
 vas:'<path d="M2 11h20M3.5 11l1.2 6a3 3 0 0 0 3 2.5h8.6a3 3 0 0 0 3-2.5l1.2-6"/><path d="M6 19.5L5 22M18 19.5l1 2.5"/><path d="M6 11V5a2 2 0 0 1 4 0"/>',
 doc:'<path d="M5 21V8a4 4 0 0 1 8 0"/><path d="M10 8h6"/><path d="M11 12v1M14 12v1M17 12v1M12.5 15.5v1M15.5 15.5v1M14 19v1"/>',
 bor:'<path d="M3 20h18"/><path d="M3 20V9h12a5 5 0 0 1 5 5v6"/>',
 acc:'<path d="M9 3h6M10 3v4l-3 4v9a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9l-3-4V3"/><path d="M7 14h10"/>',
 all:'<circle cx="7" cy="7" r="3.2"/><circle cx="17" cy="7" r="3.2"/><circle cx="7" cy="17" r="3.2"/><circle cx="17" cy="17" r="3.2"/>'};
/* tipologie ufficiali, nell'ordine di stampa: [macro categoria, tipologia] */
const TIPOLOGIE=[["pav","Mattonelle Travertino"],["pav","Mattonelle Marmo"],["pav","Mattonelle Pietra"],["pav","Battiscopa"],["pav","Torelli"],["pav","Bordo Piscina"],["pav","Griglie in travertino"],
 ["mos","Mosaici Travertino"],["mos","Mosaici Marmo"],["bag","Lavabi da Bagno"],["cuc","Lavabi da Cucina"],["doc","Piatto doccia"],["vas","Vasche da bagno"],["acc","Pilette e Rubinetti"],["acc","Trattamento e Pulizia"],["acc","Complementi e set da bagno"]];
const CATS=[["pav","Pavimenti e Rivestimenti",/^(mattonell|torell|battiscop|bordo piscin|grigli)/i],["mos","Mosaici",/^mosaic/i],["bag","Lavabi da Bagno",/^lavab/i],["cuc","Lavabi da Cucina",/^(lavab[oi] (da )?cucina|lavell)/i],["doc","Piatto doccia",/^piatt/i],["vas","Vasche da bagno",/^vasc/i],["acc","Accessori",/./]];
const TIPK=Object.fromEntries(TIPOLOGIE.map(([c,t])=>[t.toLowerCase(),c]));
const tipIdx=t=>{const i=TIPOLOGIE.findIndex(x=>x[1].toLowerCase()===String(t||"").toLowerCase());return i<0?99:i};
const catOf=t=>TIPK[String(t||"").toLowerCase()]||(["pav","mos","cuc","bag","doc","vas"].map(k=>CATS.find(c=>c[0]===k)).find(c=>c[2].test(t||""))||CATS[CATS.length-1])[0];
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const tipCorto=(t,c)=>{const b=String(t).replace(/^(mattonelle|mosaici|lavabo|lavabi)\s+/i,"");return b?b[0].toUpperCase()+b.slice(1):t};
const SVC=()=>[...(P.adm()?[["!sys","Da sistemare"]]:[]),...(P.staff()?[["!rio","Da riordinare"],["!min","Sotto scorta"],["!ord","In arrivo"],["!foto","Senza foto"]]:[]),...(P.adm()?[["!prz","Senza prezzo"]]:[]),...(P.staff()?[["!vis","Visibilità limitata"]]:[])];
const svcOk=a=>!svc||(svc==="!prz"?a.prezzo_shop==null:svc==="!foto"?!a.foto:svc==="!ord"?ordT(a)>0:svc==="!rio"?riord(a)>0:svc==="!min"?sotto(a):svc==="!sys"?problemi(a).length>0:svc==="!vis"?visLim(a):true);
function catBar(cur,cs,nOf,tot){return `<div class="cats" role="group" aria-label="Categorie">${[["","Tutti"],...cs].map(([k,l])=>`<button data-c="${k}" aria-pressed="${k===cur}" title="${l}">${ico(k||"all")}<span>${l}</span><small>${k?nOf(k):tot}</small></button>`).join("")}</div>`}
function chips(){if(cat&&!ARTS.some(a=>catOf(a.tip)===cat)){cat="";filt=""}
 const pre=ARTS.filter(a=>(!soloDisp||disp(a)>0)&&svcOk(a)),n=k=>pre.filter(a=>catOf(a.tip)===k).length;
 const cs=CATS.filter(([k])=>ARTS.some(a=>catOf(a.tip)===k));
 let h=catBar(cat,cs,n,pre.length);
 if(cat){const ts=[...new Set(ARTS.filter(a=>catOf(a.tip)===cat).map(a=>a.tip||""))].sort((x,y)=>x.localeCompare(y,"it"));
  if(ts.length>1)h+=`<div class="chips tchips" role="group" aria-label="Tipologie">${[["","Tutte"],...ts.map(t=>[t,t?tipCorto(t):"Senza tipologia"])].map(([v,l])=>`<button data-tp="${esc(v)}" aria-pressed="${v===filt}">${esc(l)} <span class="note">${v?pre.filter(a=>(a.tip||"")===v).length:n(cat)}</span></button>`).join("")}</div>`}
 h+=`<div class="chips schips" role="group" aria-label="Filtri"><button aria-pressed="${soloDisp}" data-d="1" class="dchip">Disponibile</button>${SVC().map(([v,l])=>{const k=v==="!rio"||v==="!min"||v==="!sys",c=ARTS.filter(a=>v==="!vis"?visLim(a):v==="!foto"?!a.foto:v==="!ord"?ordT(a)>0:v==="!rio"?riord(a)>0:v==="!min"?sotto(a):problemi(a).length).length;
  return `<button aria-pressed="${v===svc}" data-s="${v}"${k&&c?` class="warnchip${v==="!sys"?" syschip":""}"`:""}>${esc(l)} <span class="note">${c}</span></button>`}).join("")}</div>`;
 $("chips").innerHTML=h}
/* sotto-filtri per tipologia: materiale, finitura, L, H, SP */
/* taglio del travertino (pavimenti e rivestimenti): dal nome del materiale, se manca dal nome dell'articolo */
const tagT=t=>/contro\s*falda/i.test(t)?"Controfalda":/falda/i.test(t)?"Falda":null;
const tagTrav=a=>{if(catOf(a.tip)!=="pav")return null;const mn=matOf(a.mat)?.nome||"";if(!/travert/i.test(mn+" "+(a.tip||"")+" "+(a.n||"")))return null;return tagT(mn)||tagT(a.n||"")};
const SUBF=[["mat","Materiale",a=>a.mat],["tag","Falda / Controfalda",tagTrav],["fin","Finitura",a=>a.fin],["L","L",a=>a.L],["H","H",a=>a.H],["SP","SP",a=>a.SP]];
let SUB={},soloDisp=false,ORD="",cat="",svc="";
/* ordinamento lista articoli */
const ORDA=()=>[["","Predefinito"],["n+","Nome: A → Z"],["n-","Nome: Z → A"],["c+","Codice: A → Z"],["d-","Disponibile: più alta"],["d+","Disponibile: più bassa"],...(P.staff()?[["f-","Fisico: più alta"],["f+","Fisico: più bassa"]]:[])];
function ordSel(){const el=$("ord");if(!ORDA().some(o=>o[0]===ORD))ORD="";el.innerHTML=ORDA().map(([v,t])=>`<option value="${v}" ${v===ORD?"selected":""}>${t}</option>`).join("")}
const ordina=r=>{if(!ORD)return r;if(ORD[0]==="n"||ORD[0]==="c"){const k=ORD[0]==="n"?a=>String(a.n||""):a=>String(a.cod||""),s=ORD[1]==="-"?-1:1;return r.slice().sort((a,b)=>(ORD[0]==="c"?(!a.cod)-(!b.cod):0)||s*k(a).localeCompare(k(b),"it",{numeric:true,sensitivity:"base"})||String(a.n).localeCompare(String(b.n),"it",{numeric:true}))}const g=ORD[0]==="f"?fis:disp,s=ORD[1]==="-"?-1:1;return r.slice().sort((a,b)=>s*((g(a)||0)-(g(b)||0))||String(a.n).localeCompare(String(b.n),"it",{numeric:true}))};
const isTip=()=>!!cat;
const passSub=(a,skip)=>SUBF.every(([k,,g])=>k===skip||SUB[k]==null||String(g(a)??"")===SUB[k]);
const baseTip=a=>(!soloDisp||disp(a)>0)&&svcOk(a)&&(!cat||catOf(a.tip)===cat)&&(!filt||(a.tip||"")===filt);
function sub(){const el=$("sub");if(!isTip()){el.hidden=true;el.innerHTML="";return}el.hidden=false;
 const base=ARTS.filter(baseTip);
 el.innerHTML=SUBF.map(([k,lab,g])=>{const cnt=new Map();base.filter(a=>passSub(a,k)).forEach(a=>{const v=g(a);if(v==null||v==="")return;const key=String(v);cnt.set(key,(cnt.get(key)||0)+1)});
  const vals=[...cnt.keys()].sort((x,y)=>isNaN(x)||isNaN(y)?x.localeCompare(y,"it",{numeric:true}):x-y);
  if(SUB[k]!=null&&!cnt.has(SUB[k]))vals.unshift(SUB[k]);
  const txt=v=>k==="mat"?v+(matOf(v)?.nome?" — "+matOf(v).nome:""):["L","H","SP"].includes(k)?fmt(+v):v;
  if(k==="tag"&&!cnt.size&&SUB[k]==null)return"";
  return `<div><label for="sf_${k}">${lab}</label><select id="sf_${k}" data-sf="${k}" class="${SUB[k]!=null?"on":""}"><option value="">Tutti</option>${vals.map(v=>`<option value="${esc(v)}" ${v===SUB[k]?"selected":""}>${esc(txt(v))} (${cnt.get(v)||0})</option>`).join("")}</select></div>`}).join("")
  +(Object.values(SUB).some(v=>v!=null)?`<button class="sm rs" id="sfR">Azzera filtri</button>`:"")}
function list(){const qq=$("q").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const r=ARTS.filter(a=>baseTip(a)&&(!isTip()||passSub(a))&&qq.every(w=>[a.n,a.mat,matOf(a.mat)?.nome,a.cod,a.cod_sito,...(a.ean||[]),a.lotto,a.sc,a.fin,a.tip,form(a),...dove(a).map(x=>x[0])].join(" ").toLowerCase().includes(w)));
 const r2=ordina(r);
 $("cnt").textContent=r.length+" articoli";
 $("expR2").hidden=!(P.staff()&&(svc==="!rio"||svc==="!min"));
 $("list").classList.toggle("griglia",VISTA==="griglia");$("vA").classList.toggle("vgriglia",VISTA==="griglia");vistaBtn();
 $("list").innerHTML=r2.map(a=>{const pb=problemi(a);return `<li><button class="it wf${pb.length?" ko":""}" data-id="${esc(a.id)}" aria-current="${a.id===sel}">${a.foto?`<img src="${esc(a.foto_m||a.fotoU)}" alt="" loading="lazy" decoding="async">`:`<span class="ph0" aria-hidden="true"></span>`}<span><span class="n">${esc(a.n)}</span><br><span class="m">${esc([a.cod&&a.cod!==a.n?a.cod:"",a.mat,a.tip,form(a),a.fin].filter(Boolean).join(" · "))}</span>${a.cod_sito&&a.cod_sito!==a.cod?`<span class="cs"> · sito ${esc(a.cod_sito)}</span>`:""}${a.lotto&&P.staff()?`<span class="cs"> · lotto ${esc(a.lotto)}</span>`:""}${visLim(a)?`<span class="cs vis"> · ${effVis(a).length?"visibile per "+esc(visTxt(effVis(a))):"uso interno"}</span>`:""}${pb.length?`<span class="kol">⚠ ${esc(pb.join(" · "))}</span>`:""}${P.staff()?`<span class="w">${doveH(a)}</span>`:""}</span>${P.staff()&&a.is_kit?`<span class="q">${fmt(disp(a))} ${esc(umL(a.um))}<small>kit · disp.</small></span>`:P.staff()?`<span class="q">${fmt(fis(a))} ${esc(umL(a.um))}<small>disp. ${fmt(disp(a))}</small>${ordT(a)?`<small class="o">+${fmt(ordT(a))} dal ${esc(dtL(prossimo(a)))}</small>`:""}${riord(a)>0?`<small class="rio">riordina ${fmt(riord(a))}</small>`:sotto(a)?`<small class="rio ok">sotto scorta · ordinato</small>`:""}</span>`:`<span class="q">${fmt(disp(a))} ${esc(umL(a.um))}<small>disponibile</small></span>`}</button></li>`}).join("")||`<li class="note">Nessun articolo trovato.</li>`}

/* ---------- scheda articolo ---------- */
const missS='<span class="miss">da aggiungere</span>';let miss=missS;
const eur=v=>v==null||v===""||!isFinite(+v)?"":numIt(v,2,2)+"\u00a0€";
/* prezzi: una tessera per tipo di prezzo, ognuna con il suo colore */
/* staff e agenti: tessera rivenditore con la scelta del rivenditore, per vedere il prezzo che vedrà */
function rivSelH(a,um){if(!["admin","pdr","agente"].includes(ROLE)||!["admin","pdr","agente"].includes(RR())||a.prezzo_listino==null)return "";
 const RW=RIVS.filter(d=>d.sc1!=null),c=rivCur();
 const sel=RW.length?`<select class="rivsel" data-rivsel aria-label="Rivenditore">${RW.map(d=>`<option value="${esc(d.id)}" ${d.id===c?.id?"selected":""}>${esc(d.nome)} · ${esc(rivScTxt(d))}</option>`).join("")}</select>`:"";
 return `<div class="pt p-riv"><span class="plab">Rivenditore</span>${sel}<b>${a.prezzo_riv!=null?esc(eur(a.prezzo_riv)):"—"}</b><small>${RW.length?"+iva"+um+" · prezzo che vede questo rivenditore":"nessun rivenditore con sconti inseriti"}</small></div>`}
const pT=(c,lab,val,sub,old)=>`<div class="pt ${c}"><span class="plab">${lab}</span><b>${old?`<s>${esc(old)}</s> `:""}${esc(val)}</b><small>${sub}</small></div>`;
const prezziH=a=>prezziH0(a)+(P.staff()&&(a.da_completare||a.in_listino===false||a.su_richiesta)?`<div class="przno"><span class="scwarn">${a.da_completare?"Da completare: visibile solo allo staff":a.in_listino===false?"Escluso dal listino":"Nel listino: prezzo su richiesta"}</span></div>`:"")+(visLim(a)?`<div class="przno"><span class="scwarn">${visH(a)}</span></div>`:"");
const visH=a=>{const e=effVis(a),m=MATS_ALL.find(x=>x.cod===a.mat),dm=m&&visOf(a).some(r=>!visOf(m).includes(r));return e.length?"Visibile solo per: "+esc(visTxt(e)):"Solo uso interno"+(dm&&visOf(a).length?" (nascosto dal materiale "+esc(m.cod)+")":"")};
/* prezzo suggerito: solo pavimenti e rivestimenti, solo se compilato; mai a progettista, impresa, cliente */
const vSg=a=>a.prezzo_sugg!=null&&catOf(a.tip)==="pav"&&["admin","pdr","agente","rivenditore"].includes(RR());
function prezziH0(a){
 const ag=P.adm()?`<button class="sm" id="sitoAgg" title="Rilegge prezzi e prodotti dallo shop">↻ Aggiorna dal sito</button>`:"";
 if(a.prezzo_shop==null&&!(RR()==="cliente"&&a.prezzo_listino!=null)&&!(vSg(a)))return P.adm()?`<div class="przno"><span class="miss">Prezzo shop: ${a.wc_id?"senza prezzo sul sito":"non collegato al sito"}</span>${ag}</div>`:"";
 /* prezzi visibili: agente listino, shop, rivenditore · rivenditore e impresa listino, shop e il loro · progettista shop e progettista · cliente solo listino */
 const r=RR(),vL=r!=="progettista"&&a.prezzo_listino!=null,vR=["admin","pdr","agente","rivenditore"].includes(r)&&a.prezzo_riv!=null,vP=["admin","pdr","progettista"].includes(r)&&a.prezzo_prog!=null,vI=["admin","pdr","impresa"].includes(r)&&a.prezzo_imp!=null;
 const um=esc(perUm(a));
 return `${a.is_kit&&P.staff()?`<p class="note" style="margin:0 0 6px">Prezzi del kit = somma dei componenti${a.prezzo_sito!=null&&a.prezzo_shop!=null&&Math.abs(a.prezzo_sito-a.prezzo_shop)>0.004?` · <span class="rio">sul sito ${esc(eur(a.prezzo_sito))}: da aggiornare a ${esc(eur(a.prezzo_shop))}</span>`:""}</p>`:""}<div class="prz">${vL?pT("p-lis","Listino",eur(a.prezzo_listino),"+iva"+um):""}
 ${r==="cliente"||a.prezzo_shop==null?"":a.prezzo_shop_scontato!=null?pT("p-shop","Shop · in promozione",eur(a.prezzo_shop_scontato),"IVA inclusa"+um,eur(a.prezzo_shop)):pT("p-shop","Shop",eur(a.prezzo_shop),"IVA inclusa"+um)}
 ${rivSelH(a,um)||(vR?pT("p-riv","Rivenditore",eur(a.prezzo_riv),"+iva"+um+" · prezzo a te riservato"):"")}
 ${vI?pT("p-imp","Impresa",eur(a.prezzo_imp),"+iva"+um+(r==="impresa"?" · prezzo a te riservato":"")):""}
 ${vP?pT("p-prog","Progettista",eur(a.prezzo_prog),"IVA inclusa"+um):""}
 ${vSg(a)?pT("p-sug","Prezzo suggerito",eur(a.prezzo_sugg),um.trim()):""}</div>
 ${(a.solo_negozio&&r!=="cliente")||ag||sitoDiff(a)?`<div class="przno">${a.solo_negozio&&r!=="cliente"?`<span class="snote">Disponibile solo in negozio, non online</span>`:""}${sitoDiff(a)?`<span class="scwarn">Sul sito: ${esc(eur(a.prezzo_sito))} · da aggiornare</span>`:""}${ag}</div>`:""}`}
const sitoDiff=a=>P.staff()&&a.shop_man!=null&&a.prezzo_sito!=null&&Math.abs(a.shop_man-a.prezzo_sito)>0.004;
async function sitoAggiorna(b){b.disabled=true;const t0=b.textContent;b.textContent="Aggiornamento…";
 try{let r=await sb.rpc("sito_aggiorna",{avvia:true});if(r.error)throw r.error;
  for(let i=0;i<40;i++){await new Promise(z=>setTimeout(z,2500));r=await sb.rpc("sito_aggiorna",{avvia:false});if(r.error)throw r.error;if(r.data?.stato==="fatto")break}
  if(r.data?.stato!=="fatto")toast("Il sito risponde lentamente: riprova tra poco");else{toast("Prezzi aggiornati dal sito");await loadAll()}}
 catch(e){toast("Aggiornamento non riuscito: "+errMsg(e))}finally{b.disabled=false;b.textContent=t0}}
function scheda(a){const m=matOf(a.mat);
 const up=P.staff()?`<div class="fotobtn"><label class="sm fb" title="Scatta una foto con la fotocamera">📷 Scatta<input type="file" accept="image/*" capture="environment" hidden data-up></label><label class="sm fb" title="Carica una foto dal dispositivo">🖼 Da file<input type="file" accept="image/*" hidden data-up></label>${a.foto&&P.adm()?`<button class="sm rm" id="fotoX">Rimuovi foto</button>`:""}</div><div id="fotoBox"></div>`:"";
 return `<div class="sch"><div class="schtop"><div class="ph" id="ph">${a.foto?`<img src="${esc(a.fotoU)}" alt="Foto di ${esc(a.n)}" id="phI">`:`<span>Nessuna foto</span>`}</div>${up}</div>
 <div class="schinfo">${prezziH(a)}${problemi(a).length?`<div class="kobox"><b>Da sistemare</b><ul>${problemi(a).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}<dl class="fl"><dt>Codice</dt><dd>${a.cod?`<span class="codbox">${esc(a.cod).replace(/-/g,"-<wbr>")}</span>`:miss}${a.cod_sito&&a.cod_sito!==a.cod?`<br><small class="csito">codice sito / precedente: ${esc(a.cod_sito)}</small>`:""}</dd>${(a.ean||[]).length||P.staff()?`<dt>Codice a barre</dt><dd>${(a.ean||[]).map(e=>`<span class="codbox">${esc(e)}</span>`).join(" ")}${P.staff()?` <button class="sm" id="eanAdd" title="Scansiona il codice a barre della scatola per associarlo">+ Codice a barre</button>`:""}</dd>`:""}<dt>Dimensioni</dt><dd>${dimH(a)||miss}</dd>${(()=>{const w=pesoA(a);return w?`<dt>Peso</dt><dd>${w.pz!=null?`<b>${kg(w.pz)} kg</b> al pezzo · `:""}${kg(w.m2)} kg/m² <small class="note">circa${a.tip&&/^mosaic/i.test(a.tip)?", fughe comprese":""}</small></dd>`:""})()}${(()=>{const pm=m2Pacco(a),L=(Array.isArray(a.imb)?a.imb:[]).filter(lv=>!(pm!=null&&lv.tipo==="pacco"&&Math.abs((imbQ(a,lv)??-1)-pm)<0.01)).map(lv=>imbTxt(a,lv)).filter(Boolean),ch=P.staff()?colliH(a):"";return (L.length||pm?`<dt>Imballo standard</dt><dd class="imbdd">${pm!=null?`Pacco: ${a.comp.map(([n,l,h])=>`${fmt(+n)} pz ${fmt(+l)}×${fmt(+h)}`).join(" + ")} = ${fmt(Math.round(pm*1000)/1000)} m²${pesoA(a)?` · ${kg(pm*pesoA(a).m2)} kg`:""}${L.length?"<br>":""}`:""}${L.join("<br>")}</dd>`:"")+(ch?`<dt>Nei colli</dt><dd>${ch}</dd>`:"")})()}
 ${a.mat||catOf(a.tip)!=="acc"?`<dt>Materiale</dt><dd>${a.mat?`<button class="matlink" data-gomat="${esc(a.mat)}">${esc(a.mat)}${m?.nome?` <span>${esc(m.nome)}</span>`:""} →</button>`:miss}</dd>`:""}${a.fin||a.finit||catOf(a.tip)!=="acc"?`<dt>Finitura</dt><dd>${a.fin?esc(a.fin)+(a.finit?` (${esc(a.finit)})`:""):a.finit?esc(a.finit):miss}</dd>`:""}
 ${kitRows(a)}${codRows(a)}
 ${a.verifica&&P.staff()&&!P.adm()?`<dt>Da controllare</dt><dd class="err">${esc(a.verifica)}</dd>`:""}${a.lotto&&P.staff()?`<dt>Lotto</dt><dd>${esc(a.lotto)}</dd>`:""}${a.rif_forn&&P.staff()?`<dt>Rif. fornitore</dt><dd>${esc(a.rif_forn)}</dd>`:""}${a.sc&&P.staff()?`<dt>Annotazione vecchia</dt><dd>${esc(a.sc)}</dd>`:""}<dt>Tipologia</dt><dd>${esc(a.tip||"—")}</dd><dt>UM</dt><dd>${esc(a.um||"—")}</dd>${P.staff()?`<dt>Scorta minima</dt><dd>${minA(a)>0?`${fmt(minA(a))} ${esc(umL(a.um))}${riord(a)>0?` <span class="rio">sotto scorta: riordinare ${fmt(riord(a))}</span>`:sotto(a)?` <span class="rio ok">sotto scorta, già ordinato</span>`:""}`:'<span class="miss">non impostata</span>'}</dd>`:""}</dl>
 ${a.link?`<div class="btnrow">${linkBtn(a.link)}</div>`:""}
 ${P.staff()?`<div class="btnrow"><button class="sm" id="edB">Modifica scheda</button><button class="sm" id="cpB" title="Crea un nuovo articolo partendo da questo: cambi solo materiale, finitura o formato">⧉ Duplica</button>${P.adm()?`<button class="sm" id="kitB" title="Componenti del kit: il kit si vende, a magazzino si muovono i componenti">${a.is_kit?"Componenti del kit":"Rendi kit…"}</button><button class="sm" id="delB" style="border-color:var(--sca);color:var(--sca)">Elimina articolo</button>`:""}</div><div id="kitBox"></div><div id="delBox"></div>`:""}
 ${fornLinks("a",a.id,"Fornitori")}
 ${P.staff()?`<p class="note" style="margin:8px 0 0">${a.mod_il?`Scheda modificata da ${esc(a.mod_chi||"—")} il ${when(a.mod_il)}`:a.creato_chi?`Creato da ${esc(a.creato_chi)} il ${when(a.creato_il)}`:"Dati dal foglio Magazzino"}${a.foto_il?` · foto di ${esc(a.foto_chi||"—")} del ${new Date(a.foto_il).toLocaleDateString("it-IT")}`:""}</p>`:""}</div></div>`}
const selNew=(id,label,vals,cur,nuovo)=>{const all=[...new Set([...vals,cur].filter(Boolean))].sort((x,y)=>x.localeCompare(y,"it"));
 return `<label for="${id}">${label}</label><select id="${id}" data-nuovo="${id}N"><option value="">— nessuna —</option>${all.map(v=>`<option value="${esc(v)}" ${v===cur?"selected":""}>${esc(v)}</option>`).join("")}<option value="__new">+ ${nuovo}…</option></select><input id="${id}N" hidden placeholder="Scrivi ${nuovo.toLowerCase()}" style="margin-top:6px">`};
function imbForm(a){const L=Array.isArray(a.imb)?a.imb:[],r=i=>{const lv=L[i]||{};return `<div class="imbg"><div class="imbr"><select data-imt="${i}"><option value="">—</option>${TIPICOLLO.map(([k,l])=>`<option value="${k}" ${lv.tipo===k?"selected":""}>${l}</option>`).join("")}</select><input data-imq="${i}" inputmode="decimal" placeholder="quantità" value="${lv.q!=null?String(lv.q).replace(".",","):""}"><select data-imu="${i}"><option value="pz" ${!lv.u||lv.u==="pz"?"selected":""}>pezzi</option><option value="um" ${lv.u==="um"?"selected":""}>${esc(umL(a.um||"PZ"))}</option>${TIPICOLLO.map(([k])=>`<option value="${k}" ${lv.u===k?"selected":""}>${TIPIPL[k]}</option>`).join("")}</select></div><div class="imbr2"><input data-imn="${i}" placeholder="nota (es. cassa alta, produttore…)" value="${esc(lv.nota||"")}"><select data-imf="${i}" aria-label="Fornitore"><option value="">fornitore: —</option>${FORN.map(f=>`<option value="${f.id}" ${+lv.forn===f.id?"selected":""}>${esc(f.nome)}</option>`).join("")}</select></div></div>`};
 const cp=Array.isArray(a.comp)?a.comp.map(([n,l,h])=>`${fmt(+n)}×${fmt(+l)}×${fmt(+h)}`).join("; "):"";
 return `<div class="imbbox"><b>Imballi standard</b><p class="note" style="margin:2px 0 6px">Quanto contiene un collo pieno: es. Cassa 160 pezzi; Scatola 10 ${esc(umL(a.um||"PZ"))}; un collo che contiene altri colli, es. Pacco 0,74 ${esc(umL(a.um||"PZ"))} e Cassa 52 pacchi. Più colli dello stesso tipo (es. due casse diverse): distinguili con la nota o il fornitore.</p>${[0,1,2,3].map(r).join("")}
 <label for="eComp">Composizione del pacco (solo pacchi misti)</label><input id="eComp" value="${esc(cp)}" placeholder="es. 2×20,3×20,3; 1×20,3×40,6; 2×40,6×40,6; 1×40,6×61"></div>`}
function leggiImb(){const out=[];for(const i of [0,1,2,3]){const t=document.querySelector(`[data-imt="${i}"]`)?.value,q=pN(document.querySelector(`[data-imq="${i}"]`)?.value||""),u=document.querySelector(`[data-imu="${i}"]`)?.value,nota=(document.querySelector(`[data-imn="${i}"]`)?.value||"").trim(),forn=+(document.querySelector(`[data-imf="${i}"]`)?.value||0)||null;
  if(!t&&(q==null))continue;if(!t||q==null||Number.isNaN(q)||q<=0)return{err:"Imballi standard: scegli il tipo e scrivi una quantità maggiore di zero."};if(out.some(x=>x.tipo===t&&(x.nota||"")===nota&&(x.forn||null)===forn))return{err:"Imballi standard: due "+TIPIPL[t]+" uguali. Distinguile con la nota o il fornitore."};const o={tipo:t,q,u};if(nota)o.nota=nota;if(forn)o.forn=forn;out.push(o)}
 for(const x of out)if(isTipoC(x.u)){if(x.u===x.tipo)return{err:`Imballi standard: ${tipoL(x.tipo)} non può contenere ${TIPIPL[x.u]} dello stesso tipo.`};const i=out.find(y=>y.tipo===x.u);if(!i)return{err:`Imballi standard: ${tipoL(x.tipo)} contiene ${TIPIPL[x.u]}, ma manca la riga del ${tipoL(x.u).toLowerCase()} con il suo contenuto.`};let k=i,n=0;while(isTipoC(k.u)&&n++<6){if(k.u===x.tipo)return{err:"Imballi standard: i colli non possono contenersi a vicenda."};k=out.find(y=>y.tipo===k.u)||{}}}
 const c=($("eComp")?.value||"").trim();let comp=null;if(c){comp=[];for(const part of c.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean)){const m=part.replace(/,/g,".").match(/^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)$/i);if(!m)return{err:"Composizione del pacco: scrivi pezzi×lato×lato separati da punto e virgola (es. 2×20,3×20,3)."};comp.push([+m[1],+m[2],+m[3]])}}
 return{imb:out.length?out:null,comp}}
const tipSel=cur=>{const off=TIPOLOGIE.some(x=>x[1]===cur);
 return `<label for="eT">Tipologia</label><select id="eT" data-nuovo="eTN"><option value="">— nessuna —</option>${CATS.map(([k,l])=>{const T=TIPOLOGIE.filter(x=>x[0]===k);return T.length?`<optgroup label="${esc(l)}">${T.map(([,t])=>`<option value="${esc(t)}" ${t===cur?"selected":""}>${esc(t)}</option>`).join("")}</optgroup>`:""}).join("")}${cur&&!off?`<option value="${esc(cur)}" selected>${esc(cur)} (da sistemare)</option>`:""}${P.adm()?'<option value="__new">+ Nuova tipologia…</option>':""}</select><input id="eTN" hidden placeholder="Scrivi nuova tipologia" style="margin-top:6px">`};
const leggiSel=id=>$(id).value==="__new"?$(id+"N").value.trim():$(id).value;
const linkOk=u=>/^https:\/\/[^\s]+$/i.test(u||"");
const linkBtn=(u,t)=>linkOk(u)?`<a class="sm sitebtn" href="${esc(u)}" target="_blank" rel="noopener">${t||"Vedi sul sito"} ↗</a>`:"";
const normLink=v=>{v=(v||"").trim();if(!v)return null;if(!/^https?:\/\//i.test(v))v="https://"+v.replace(/^\/+/,"");return v.replace(/^http:/i,"https:")};
const dl_=(id,vals)=>`<datalist id="${id}">${vals.map(v=>`<option value="${esc(v)}">`).join("")}</datalist>`;
function editForm(a,cl){const nu=!a||!!cl;a=a||{um:"PZ"};const v=x=>x==null?"":esc(String(x).replace(".",","));
 const fins=[...new Set([...FINITURE,...ARTS.map(x=>x.fin)].filter(Boolean))].sort((x,y)=>x.localeCompare(y,"it")),tips=[...new Set(ARTS.map(x=>x.tip).filter(Boolean))].sort();
 return `<div class="card"><button class="sm back" id="bk">← Elenco</button><h2 style="font-size:22px">${cl?"Duplica articolo":nu?"Nuovo articolo":"Modifica scheda"}</h2>${cl?`<p class="note dupnote" style="margin:4px 0 0">Copia di <b>${esc(cl.srcN||"")}</b>. Cambia materiale, finitura o formato: il codice si ricompone da solo. Non si copiano foto, giacenze, prezzi, codice sito, lotto e collegamento al sito; i fornitori sì.</p>`:nu?"":`<p class="note" style="margin:4px 0 0">${esc(a.n)}</p>`}
 <form id="ef">
 <details class="efs" open><summary>Identità e codice</summary>
 <label for="eN">Nome articolo</label><input id="eN" value="${esc(a.n||"")}" required>
 <div class="row2"><div>${tipSel(a.tip||"")}</div>
 <div><label for="eCs">Codice sito / precedente</label><input id="eCs" value="${esc(a.cod_sito||"")}" placeholder="es. VA052CH"></div></div>
 ${cl?"":`<label for="eEan">Codici a barre (EAN), separati da virgola</label><input id="eEan" value="${esc((a.ean||[]).join(", "))}" placeholder="es. 8019952149998" inputmode="text" autocomplete="off">`}
 <label>Dimensioni</label><div class="row3"><input id="eL" inputmode="decimal" placeholder="L" aria-label="Lunghezza" value="${v(a.L)}"><input id="eH" inputmode="decimal" placeholder="H" aria-label="Altezza" value="${v(a.H)}"><input id="eS" inputmode="decimal" placeholder="SP" aria-label="Spessore" value="${v(a.SP)}"></div>
 <label for="eM">Materiale</label><select id="eM"><option value="">— nessuno —</option>${MATS.map(m=>`<option value="${esc(m.cod)}" ${m.cod===a.mat?"selected":""}>${esc(m.cod)}${m.nome?" — "+esc(m.nome):""}</option>`).join("")}<option value="__new">+ Nuovo materiale…</option></select>
 <div class="newm" id="nm" hidden><div class="row2"><div><label for="nmC" style="margin-top:0">Codice nuovo materiale</label><input id="nmC" placeholder="es. PDR151"></div><div><label for="nmN" style="margin-top:0">Nome</label><input id="nmN" placeholder="es. Travertino Silver"></div></div><p class="note" style="margin:6px 0 0">Verrà aggiunto all'elenco materiali con il tuo nome.</p></div>
 <div id="eCod">${codFields(a,fam(a.tip))}</div>
 <div class="row2"><div id="eFw">${finField(a,fam(a.tip),fins)}</div>
 <div><label for="eU">Unità di misura</label><select id="eU">${[...new Set([...UMS,a.um].filter(Boolean))].map(u=>`<option ${u===a.um?"selected":""}>${esc(u)}</option>`).join("")}</select></div></div>
 <label for="eC">Codice</label><input id="eC" value="${esc(a.cod||"")}" placeholder="si compone dai campi della codifica" data-man="${a.cod&&a.cod!==compCod(a)?1:""}"><p class="note" id="eCn" style="margin:4px 0 0"></p>
 </details>
 <details class="efs" open><summary>${P.adm()?"Prezzi":"Listino e visibilità"}</summary>
 ${P.adm()?`${a&&a.is_kit?`<p class="note" style="margin:0 0 10px"><b>Prezzi del kit:</b> sono la somma dei componenti${a.prezzo_listino!=null?` (listino ${esc(eur(a.prezzo_listino))} +iva, shop ${esc(eur(a.prezzo_shop))} IVA inclusa)`:" (manca il prezzo di qualche componente)"}. Per cambiarli modifica i prezzi dei componenti.</p>`:`<div class="row2"><div><label for="eLi">Prezzo listino (€, IVA esclusa)</label><input id="eLi" inputmode="decimal" placeholder="vuoto = ricavato dal prezzo shop" value="${v(a.listino_man)}"></div><div><label for="eSh">Prezzo shop del portale (€, IVA inclusa)</label><input id="eSh" inputmode="decimal" placeholder="vuoto = prezzo del sito" value="${v(a.shop_man)}"></div></div>
 <p class="note" style="margin:-4px 0 10px">Il prezzo shop del portale vale al posto di quello del sito: se sono diversi, l'articolo compare tra le cose da sistemare finché non aggiorni il sito${a.prezzo_sito!=null?` (oggi sul sito: ${esc(eur(a.prezzo_sito))})`:""}.</p>
 <div class="row2"><div><label for="eMp">Prezzo shop manuale (€, IVA inclusa)</label><input id="eMp" inputmode="decimal" placeholder="es. 450" value="${v(a.prezzo_man)}"></div><div><p class="note" style="margin:30px 0 0">${a.wc_id&&a.prezzo_shop!=null&&!a.solo_negozio?`Il sito ha già il prezzo (${esc(eur(a.prezzo_shop))}): conta quello. Il manuale vale solo se il sito non ce l'ha.`:"Per articoli senza prezzo sul sito: comparirà «Disponibile solo in negozio, non online». Rivenditore e progettista si calcolano da qui."}</p></div></div>`}
 ${nu||catOf(a.tip)==="pav"?`<div class="row2"><div><label for="eSg">Prezzo suggerito (€, pavimenti e rivestimenti)</label><input id="eSg" inputmode="decimal" placeholder="vuoto = non compare" value="${v(a&&a.prezzo_sugg)}"></div><div><p class="note" style="margin:30px 0 0">Lo vedono amministratore, utenti PDR, agenti e rivenditori. Mai progettisti, imprese e clienti.</p></div></div>`:""}
 </details>
 <details class="efs" open><summary>Listino e visibilità</summary>
 <div class="lsflag"><b>Listino pavimenti e rivestimenti</b><label class="chk"><input type="checkbox" id="eIl" ${!a||a.in_listino!==false?"checked":""}> In listino</label><label class="chk"><input type="checkbox" id="eSr" ${a&&a.su_richiesta?"checked":""}> Prezzo su richiesta</label><p class="note">Senza «In listino» l'articolo non compare nel listino (es. II scelta, Premium). Con «Prezzo su richiesta» il listino mostra «su richiesta» anche se il prezzo c'è.</p></div>`:""}
 ${P.staff()?visForm(a,"e",nu):""}
 <label class="chk" style="margin:4px 0 10px"><input type="checkbox" id="eDc" ${a.da_completare?"checked":""} ${a.da_completare&&!P.adm()?"disabled":""}> Da completare: nascondi a clienti, progettisti, imprese, agenti e rivenditori</label><p class="note" style="margin:-6px 0 10px">Si toglie da solo quando codice, tipologia, materiale e dimensioni sono compilati; altrimenti lo toglie solo l'amministratore.</p>
 <label for="eVe">Da controllare (nota per lo staff; vuoto = tutto a posto)</label><input id="eVe" value="${esc(a.verifica||"")}" placeholder="es. misura da verificare col fornitore">
 </details>
 <details class="efs" open><summary>Magazzino, imballi e sito</summary>
 <div class="row2"><div><label for="eMin">Scorta minima (facoltativa)</label><input id="eMin" inputmode="decimal" placeholder="es. 10" value="${v(a.minimo)}"></div><div><p class="note" style="margin:30px 0 0">Sotto questa quantità disponibile l'articolo va riordinato.</p></div></div>
 <div class="row2"><div><label for="eLo">Lotto (facoltativo)</label><input id="eLo" value="${esc(a.lotto||"")}" placeholder="es. arrivo 03/2026"></div><div><label for="eRf">Rif. scelta del fornitore</label><input id="eRf" value="${esc(a.rif_forn||"")}" placeholder="es. Cemar 106"></div></div>
 <label for="eSc">Annotazione vecchia (scelta / fornitore)</label><input id="eSc" value="${esc(a.sc||"")}">
 ${P.staff()?imbForm(a):""}
 <label for="eLk">Link al sito (facoltativo)</label><input id="eLk" type="url" inputmode="url" value="${esc(a.link||"")}" placeholder="https://www.pietredirapolano.com/…">
 ${P.staff()?`<p class="note" style="margin:4px 0 0">${a.wc_id?"✓ Collegato al prodotto del sito: prezzi e disponibilità arrivano da lì.":"Non collegato al sito. Incolla il link della pagina prodotto (o scrivi il codice sito, es. TR017BA) e salva: l'app lo collega da sola. Se il prodotto è nuovo sul sito, prima premi «↻ Aggiorna dal sito»."}</p>`:""}
 </details>
 <p class="err" id="eE"></p>
 <button type="button" class="go" id="eOk">${cl?"Crea la copia":nu?"Crea articolo":"Salva scheda"}</button><button type="button" class="go alt" id="eNo">Annulla</button></form></div>`}
function finField(a,F,fins){if(F){const L=CD("finitura").filter(c=>c.attiva||c.sig===a.finit);
  return `<label for="eFi">Finitura</label><select id="eFi" data-cc="1"><option value="">— scegli —</option>${L.map(c=>`<option value="${esc(c.sig)}" ${c.sig===a.finit?"selected":""}>${esc(c.sig)} — ${esc(c.nome)}</option>`).join("")}</select>`}
 fins=fins||[...new Set([...FINITURE,...ARTS.map(x=>x.fin)].filter(Boolean))].sort((x,y)=>x.localeCompare(y,"it"));return selNew("eF","Finitura",fins,a.fin||"","Nuova finitura")}
const dlC=(id,t)=>dl_(id,CD(t).filter(c=>c.attiva).map(c=>c.sig));
const varOpts=(mat,cur)=>{const vs=varDi(mat||"");return `<option value="">— nessuna —</option>${vs.map(v=>`<option value="${esc(v.sig)}" ${v.sig===cur?"selected":""}>${esc(v.sig)} — ${esc(v.nome||"")}</option>`).join("")}${cur&&!vs.some(v=>v.sig===cur)?`<option value="${esc(cur)}" selected>${esc(cur)}</option>`:""}`};
/* cambiando materiale nella scheda, la tendina delle varianti mostra quelle del nuovo materiale */
document.addEventListener("change",e=>{if(e.target.id!=="eM"||!$("eSel"))return;const s=$("eSel"),cur=s.value;s.innerHTML=varOpts(e.target.value,"");if(cur&&varOf(e.target.value,cur))s.value=cur;s.dispatchEvent(new Event("input",{bubbles:true}))});
function codFields(a,F){if(!F)return"";
 if(F==="M"){const st=spStd(leggiTip()||a.tip);
  return `<div class="row3"><div><label for="eSel">Variante materiale</label><select id="eSel" data-cc="1">${varOpts(a.mat,a.scelta)}</select></div>
  <div><label for="eFo">Formato</label><input id="eFo" data-cc="1" list="dlFo" value="${esc(a.formato||"")}" placeholder="es. 1224">${dlC("dlFo","formato")}</div>
  <div><label for="eSp">Spessore mm</label><input id="eSp" data-cc="1" inputmode="numeric" value="${esc(a.spess??"")}" placeholder="${st?st+" standard":"es. 12"}"></div></div>`}
 if(F==="L")return `<div class="row2"><div><label for="eMo">Modello</label><input id="eMo" data-cc="1" list="dlMo" value="${esc(a.modello||"")}" placeholder="es. VA052">${dlC("dlMo","modello")}</div>
  <div><label for="eVa">Variante (facoltativa)</label><input id="eVa" data-cc="1" list="dlVa" value="${esc(a.variante||"")}" placeholder="es. SL, 080120">${dlC("dlVa","variante")}</div></div>`;
 if(F==="B"){
  return `<div class="row2"><div><label for="eSel">Variante materiale</label><select id="eSel" data-cc="1">${varOpts(a.mat,a.scelta)}</select></div>
  <div><label for="eFo">Pezzo e misure</label><input id="eFo" data-cc="1" value="${esc(a.formato||"")}" placeholder="es. BO020020, BT0316, BP1324T/30"></div></div>
  <p class="note" style="margin:4px 0 0">Pezzi: ${esc(CD("pezzo").map(c=>c.sig+" "+c.nome.toLowerCase()).join(", "))}. Torelli e corner: sezione in mm a 3 cifre. Battiscopa e bordo piscina: pollici, /spessore in mm se serve, T se c'è il toro. Griglie, canaline, pozzini: pollici e sempre /spessore in mm (es. GL1024/30).</p>`}
 return `<label for="eFo">Formato mosaico (disegno + misure mm + posa)</label><input id="eFo" data-cc="1" value="${esc(a.formato||"")}" placeholder="es. QU050050S, RE025050B, SP020075, EX048048">
  <p class="note" style="margin:4px 0 0">Disegni: ${esc(CD("disegno").map(c=>c.sig).join(", "))}. Pose: ${esc(CD("posa").map(c=>c.sig+" "+c.nome.toLowerCase()).join(", "))}.</p>`}
const leggiTip=()=>$("eT")?leggiSel("eT"):"";
const pI=x=>{const s=String(x??"").trim();return s===""?null:/^\d+$/.test(s)?+s:NaN};
const up_=id=>{const v=($(id)?.value||"").trim().toUpperCase();return v||null};
function leggiCod(){return{tip:leggiTip(),mat:$("eM")?.value==="__new"?up_("nmC"):($("eM")?.value||null),scelta:$("eSel")?.value||null,formato:up_("eFo"),spess:$("eSp")?pI($("eSp").value):null,finit:$("eFi")?.value||null,modello:up_("eMo"),variante:up_("eVa")}}
function codAuto(){const n=$("eCn");if(!n)return;const f=leggiCod(),c=compCod({...f,spess:Number.isNaN(f.spess)?null:f.spess}),e=$("eC");
 if(c&&!e.dataset.man)e.value=c;
 n.textContent=!fam(f.tip)?"":c?(e.value===c?"Codice composto in automatico dai campi della codifica.":`Dai campi risulta ${c}: il codice scritto è diverso. Svuota il campo per usare quello composto.`):"Completa i campi della codifica per comporre il codice."}
function efTip(){const F=fam(leggiTip()),cur={...leggiCod(),fin:$("eF")?leggiSel("eF"):null};if(Number.isNaN(cur.spess))cur.spess=null;
 $("eCod").innerHTML=codFields(cur,F);$("eFw").innerHTML=finField(cur,F);codAuto()}
const pN=x=>{const s=x.replace(/\s/g,"").replace(",",".");return s===""?null:(isNaN(+s)?NaN:+s)};
async function saveEdit(){if(!P.staff())return;const a=sel==="__new"?null:ARTS.find(x=>x.id===sel);const E=$("eE");E.textContent="";
 const k=leggiCod(),F=fam(k.tip);
 const f={n:$("eN").value.trim(),cod:$("eC").value.trim(),tip:leggiSel("eT"),l:pN($("eL").value),h:pN($("eH").value),sp:pN($("eS").value),mat:$("eM").value,fin:F?(k.finit?cdN("finitura",k.finit)||k.finit:null):leggiSel("eF"),um:$("eU").value,sc:$("eSc").value.trim(),link:normLink($("eLk").value),minimo:pN($("eMin").value),
  cod_sito:$("eCs").value.trim(),...($("eEan")?{ean:$("eEan").value.split(/[,;\n]+/).map(eanNorm).filter(Boolean)}:{}),lotto:$("eLo").value.trim(),rif_forn:$("eRf").value.trim(),verifica:$("eVe")?$("eVe").value.trim():undefined,scelta:k.scelta,formato:k.formato,spess:k.spess,finit:k.finit,modello:k.modello,variante:k.variante};
 if(F&&!f.cod)f.cod=compCod({...k,mat:f.mat==="__new"?k.mat:f.mat})||"";
 if(!f.n){E.textContent="Il nome è obbligatorio.";return}
 if([f.l,f.h,f.sp].some(Number.isNaN)){E.textContent="Le dimensioni devono essere numeri (es. 30,5).";return}
 if(Number.isNaN(f.spess)){E.textContent="Lo spessore va scritto in millimetri, solo numero (es. 12).";return}
 if(Number.isNaN(f.minimo)||f.minimo<0){E.textContent="La scorta minima deve essere un numero (es. 10).";return}if(f.minimo===0)f.minimo=null;
 if(f.link&&!linkOk(f.link)){E.textContent="Il link al sito non è valido.";return}
 for(const[id,k]of[["eLi","listino"],["eSh","shop"]])if($(id)){f[k]=pN($(id).value);if(Number.isNaN(f[k])||f[k]<0){E.textContent="Il prezzo deve essere un numero in euro (es. 450 o 450,50).";return}if(f[k]===0)f[k]=null}
 if(P.staff()&&document.querySelector("[data-imt]")){const im=leggiImb();if(im.err){E.textContent=im.err;return}f.imb=im.imb;f.comp=im.comp}
 if($("eMp")){f.prezzo_man=pN($("eMp").value);if(Number.isNaN(f.prezzo_man)||f.prezzo_man<0){E.textContent="Il prezzo deve essere un numero in euro (es. 450 o 450,50).";return}if(f.prezzo_man===0)f.prezzo_man=null}
 let sgV;if($("eSg")){sgV=pN($("eSg").value);if(Number.isNaN(sgV)||sgV<0){E.textContent="Il prezzo suggerito deve essere un numero in euro (es. 85 o 85,50).";return}if(!sgV)sgV=null}
 if($("eDc")&&!$("eDc").disabled)f.da_completare=$("eDc").checked;
 if(document.querySelector("[data-evis]"))f.vis=visLeggi("e");
 if($("eIl")){f.in_listino=$("eIl").checked;f.su_richiesta=$("eSr").checked}
 const b=$("eOk");b.disabled=true;
 try{if(f.mat==="__new"){const c=$("nmC").value.trim().toUpperCase(),nn=$("nmN").value.trim();
   if(!c){E.textContent="Scrivi il codice del nuovo materiale.";return}
   if(!matOf(c)){const{error}=await sb.from("materiali").insert({cod:c,nome:nn});if(error)throw error}
   f.mat=c}
  for(const x of ["cod","tip","mat","fin","sc","cod_sito","lotto","rif_forn","verifica"])if(f[x]==="")f[x]=null;if(f.verifica===undefined)delete f.verifica;
  if(!a){if(f.cod){const dup=ARTS.find(x=>x.cod&&x.cod.toUpperCase()===f.cod.toUpperCase()&&(x.lotto||"").toUpperCase()===(f.lotto||"").toUpperCase());if(dup){E.textContent=`Esiste già un articolo con codice ${f.cod}${f.lotto?" e lotto "+f.lotto:""} (${dup.n}). Cambia materiale, finitura o formato; se è un altro lotto dello stesso articolo, scrivi il lotto.`;return}}
   const id="n"+rid(),riga=Math.max(0,...ARTS.map(x=>+x.riga||0))+1;
   const{error}=await sb.from("articoli").insert({id,riga,...f});if(error)throw error;if(sgV!=null)await salvaSugg(id,sgV);
   let fwarn="";if(CLONE){const fs=FA.filter(x=>x.art===CLONE.src).map(x=>({forn:x.forn,art:id}));if(fs.length){const r=await sb.from("fornitore_articoli").insert(fs);if(r.error)fwarn=" (fornitori non copiati: "+errMsg(r.error)+")"}}
   const wasClone=!!CLONE;CLONE=null;sel=id;edit=false;toast((wasClone?"Copia creata":"Articolo creato")+fwarn);await loadAll();detail();return}
  const S_=v=>v==null?null:typeof v==="object"?JSON.stringify(v):String(v);const ch={};for(const k in f){const o=a[k]??null,nv=f[k];if(S_(o)!==S_(nv))ch[k]=nv}
  const sgCh=sgV!==undefined&&(sgV??null)!==(a.prezzo_sugg??null);
  if(!Object.keys(ch).length&&!sgCh){edit=false;detail();return}
  if(Object.keys(ch).length){const{error}=await sb.from("articoli").update(ch).eq("id",a.id);if(error)throw error}
  if(sgCh)await salvaSugg(a.id,sgV);
  edit=false;toast("Scheda salvata");await loadAll();detail()}
 catch(e){E.textContent="Non salvato: "+errMsg(e)}finally{if($("eOk"))$("eOk").disabled=false}}

/* prezzo suggerito: tabella a parte, vuoto = si cancella */
async function salvaSugg(id,v){const r=v==null?await sb.from("articoli_sugg").delete().eq("art",id):await sb.from("articoli_sugg").upsert({art:id,prezzo:v,mod_chi:MYNAME,mod_il:new Date().toISOString()});if(r.error)throw r.error}
async function eliminaArt(){if(!P.adm())return;const a=ARTS.find(x=>x.id===sel);if(!a)return;
 const ni=impsOf(a).length,no=ordsOf(a).length,f=fis(a);
 const av=[f?`ha ancora <b>${fmt(f)} ${esc(umL(a.um))}</b> in giacenza (${esc(dove(a).map(([l,q])=>l+" "+fmt(q)).join(", "))})`:"",ni?`ha <b>${ni}</b> impegnativ${ni===1?"a":"e"} aperte, che verranno cancellate`:"",no?`ha <b>${no}</b> ordin${no===1?"e":"i"} fornitore in arrivo, che verranno cancellati`:""].filter(Boolean);
 $("delBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare «${esc(a.n)}»?</b>
 ${av.length?`<p class="err" style="margin:6px 0">Attenzione: l'articolo ${av.join("; ")}.</p>`:""}
 <p class="note" style="margin:6px 0">L'eliminazione non si può annullare. I movimenti passati restano nello storico e nel registro resta scritto chi l'ha eliminato.</p>
 <div class="btnrow"><button class="sm" id="delOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="delNo">Annulla</button></div></div>`}
async function eliminaOk(){const a=ARTS.find(x=>x.id===sel);if(!a)return;const b=$("delOk");b.disabled=true;
 try{const{data,error}=await sb.from("articoli").delete().eq("id",a.id).select("id");if(error)throw error;if(!data?.length)throw new Error("eliminazione non consentita");
  toast(`«${a.n}» eliminato`);sel=null;$("colL").hidden=false;$("colR").innerHTML="";await loadAll()}
 catch(e){toast("Non eliminato: "+errMsg(e));b.disabled=false}}

/* ---------- foto ---------- */
function rimuoviFoto(){$("fotoBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca);margin-top:8px"><b style="font-size:15px;font-family:inherit">Rimuovere la foto?</b><p class="note" style="margin:4px 0 8px">Non si può annullare; nel registro resta chi l'ha rimossa.</p><div class="btnrow"><button class="sm" id="fotoOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, rimuovi</button><button class="sm" id="fotoNo">Annulla</button></div></div>`}
async function rimuoviFotoOk(){const a=ARTS.find(x=>x.id===sel);if(!a||!P.adm())return;const path=a.foto;$("fotoOk").disabled=true;
 try{const{error}=await sb.from("articoli").update({foto:null}).eq("id",a.id);if(error)throw error;
  if(path&&!/^https?:/.test(path))await sb.storage.from("foto").remove([path]).catch(()=>{});
  toast("Foto rimossa");await loadAll();detail()}
 catch(e){toast("Non rimossa: "+errMsg(e));if($("fotoOk"))$("fotoOk").disabled=false}}
async function shrink(file){try{const bm=await createImageBitmap(file);const k=Math.min(1,1600/Math.max(bm.width,bm.height));const c=document.createElement("canvas");c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
 return await new Promise(r=>c.toBlob(b=>r(b||file),"image/jpeg",.84))}catch(e){return file}}
async function caricaFoto(artId,blob){const path=`${artId}/${Date.now()}.jpg`;
 const{error}=await sb.storage.from("foto").upload(path,blob,{contentType:"image/jpeg",upsert:false});if(error)throw error;
 const r=await sb.from("articoli").update({foto:path}).eq("id",artId);if(r.error)throw r.error}
async function upFoto(file){if(!P.staff())return;const a=ARTS.find(x=>x.id===sel);if(!a||!file)return;
 $("ph").innerHTML="<span>Caricamento…</span>";
 try{await caricaFoto(a.id,await shrink(file));toast("Foto salvata");await loadAll();detail()}
 catch(e){toast("Foto non salvata: "+errMsg(e));detail()}}

/* ---------- dettaglio e operazioni ---------- */
function detail(){const keep=opOpen&&$("opDlg")?.open?[...document.querySelectorAll("#op input,#op select")].map(e=>[e.id,e.type==="radio"?e.checked:e.value,e.type==="radio"?e.value:null]):null;
 detail0();
 const D=$("opDlg");if(!D)return;D.addEventListener("close",()=>{opOpen=false});D.addEventListener("click",e=>{if(e.target===D)D.close()});
 if(opOpen&&!D.open){D.showModal();
  if(keep){for(const[id,v,rv]of keep){if(rv!=null){const r=document.querySelector(`#op input[type=radio][value="${CSS.escape(rv)}"]`);if(r)r.checked=v}else if(id&&$(id))$(id).value=v}preview()}
  else ([$("fp"),$("fp2")].find(x=>x&&!x.value)||$("fq"))?.focus()}}
function detail0(){if(sel==="__new"||edit){const a=ARTS.find(x=>x.id===sel);$("colR").innerHTML=sel==="__new"&&CLONE?editForm(CLONE.a,CLONE):editForm(sel==="__new"?null:a);codAuto();return}
 const a=ARTS.find(x=>x.id===sel);if(!a)return;const u=esc(umL(a.um));miss=P.staff()?missS:"—";
 const ops=a.is_kit?P.ops().filter(t=>t==="impegnativa"):P.ops();
 if(ops.length&&!ops.includes(tipo))tipo=ops[0];
 const gp=POS.filter(([k])=>+a.g?.[k]);
 const needPos=tipo!=="impegnativa"&&tipo!=="ordine";
 const defPos=posSel||(tipo!=="carico"&&gp.length===1?gp[0][0]:"");
 const imps=impsOf(a),ords=ordsOf(a),oggi=isoOggi();
 $("colR").innerHTML=`<div class="card"><button class="sm back" id="bk">← Elenco</button>
 <div class="hrow"><h2 style="font-size:24px">${esc(a.n)}</h2><span class="hbtn">${P.etic()?'<button class="sm shr" data-lbl title="Stampa le etichette di questo articolo">Etichette</button>':""}<button class="sm shr" data-schstampa title="Stampa la scheda per un cliente">Stampa</button><button class="sm shr" data-share title="Condividi il link di questa scheda">Condividi</button></span>
 <div class="codtop">${a.cod?`<span class="codbox">${esc(a.cod).replace(/-/g,"-<wbr>")}</span>`:`<span class="note">${P.staff()?"codice da aggiungere":"—"}</span>`}${a.cod_sito&&a.cod_sito!==a.cod?`<small class="csito">codice sito / precedente: ${esc(a.cod_sito)}</small>`:""}</div></div>
 ${P.staff()?"":scheda(a)}
 ${a.is_kit&&P.staff()?`<div class="tot" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div>Impegnato<b>${fmt(impT(a))} ${u}</b></div><div>Disponibile<b>${fmt(disp(a))} ${u}</b></div></div><p class="note" style="margin:-6px 0 12px">Kit: disponibile calcolato dai componenti${kitLim(a)?`, limita <b>${esc(kitLim(a).cod||"")}</b>`:""}. Le impegnative impegnano i componenti; evasione e spedizione li scaricano.</p>`:""}${+a.imp_kit&&P.staff()?`<p class="note" style="margin:0 0 8px">Dell'impegnato, <b>${fmt(+a.imp_kit)} ${u}</b> tramite impegnative dei kit.</p>`:""}
 ${a.is_kit&&P.staff()?"":P.staff()?`<div class="tot"><div>Fisico<b>${fmt(fis(a))} ${u}</b></div><div>Impegnato<b>${fmt(impT(a))} ${u}</b></div><div>Disponibile<b>${fmt(disp(a))} ${u}</b></div><div>Ordinato<b>${fmt(ordT(a))} ${u}</b></div></div>`:`<div class="tot" style="grid-template-columns:minmax(0,1fr)"><div>Disponibile<b>${fmt(disp(a))} ${u}</b></div></div>`}
 ${ordT(a)&&P.staff()?`<p class="note" style="margin:-6px 0 12px">Con gli ordini in arrivo: <b>${fmt(disp(a)+ordT(a))} ${u}</b> disponibili, primo arrivo previsto il ${esc(dtL(prossimo(a)))}.</p>`:""}
 ${!P.staff()?"":`<h3 style="margin:6px 0 8px">Dove si trova</h3>`}
 ${!P.staff()?"":a.is_kit?`<p class="note" style="margin:0">È un kit: la giacenza è quella dei componenti (vedi sopra).</p>`:!gp.length?`<p class="note" style="margin:0">Nessuna giacenza registrata.</p>`:P.staff()?`<div class="pos">${gp.map(([k,l])=>`<button data-p="${k}" aria-pressed="${k===posSel}">${esc(l)} · <b>${fmt(a.g[k])}</b></button>`).join("")}</div><p class="note" style="margin:6px 0 0">Tocca una posizione e poi l'operazione: la trovi già scelta.</p>`:`<div class="it" style="all:unset"><span class="w" style="display:flex;flex-wrap:wrap;gap:6px">${doveH(a)}</span></div>`}
 ${ops.length?`<h3 style="margin:20px 0 8px">Nuova operazione</h3>
 <div class="seg ops">${ops.map(t=>`<button data-t="${t}" aria-haspopup="dialog">${TIPI[t]}</button>`).join("")}</div>
 <dialog id="opDlg" class="opdlg" data-t="${tipo}" aria-label="${esc(TIPI[tipo])}"><div class="opdh"><div><b>${esc(TIPI[tipo])}</b><span>${esc(a.n)}${a.cod?` · ${esc(a.cod)}`:""}</span></div><button type="button" class="opx" data-aiuto aria-label="Aiuto su questa operazione" style="margin-left:auto;margin-right:6px">?</button><button type="button" class="opx" id="opX" aria-label="Chiudi">✕</button></div>
 <form id="op">
  ${needPos?`<label for="fp">${tipo==="sposta"?"Da posizione":"Posizione"}</label><div class="selscan"><select id="fp"><option value="">— scegli —</option>${POS.map(([k,l])=>`<option value="${k}" ${k===defPos?"selected":""}>${esc(l)}${+a.g?.[k]?" ("+fmt(a.g[k])+")":""}</option>`).join("")}</select><button type="button" class="sm" data-scanpos="fp" aria-label="Scansiona l'etichetta della zona o del collo">📷 Scansiona</button></div>${tipo==="sposta"?`<label for="fp2">A posizione</label><div class="selscan"><select id="fp2"><option value="">— scegli —</option>${POS.map(([k,l])=>`<option value="${k}">${esc(l)}${+a.g?.[k]?" ("+fmt(a.g[k])+")":""}</option>`).join("")}</select><button type="button" class="sm" data-scanpos="fp2" aria-label="Scansiona l'etichetta della zona o del collo di arrivo">📷 Scansiona</button></div>`:""}`:""}
 ${tipo==="impegnativa"?`<div class="row2"><div><label for="fv">Venditore / agente</label><input id="fv" list="dlV" autocomplete="off" value="${esc(RR()==="agente"?MYNAME:"")}">${dl_("dlV",[...new Set([...VEND,MYNAME].filter(Boolean))])}</div><div><label for="fc">Conferma d'ordine</label><input id="fc" placeholder="es. CO 245/26"></div></div>`:""}
 ${tipo==="ordine"?`<div class="row2"><div><label for="ff">Fornitore</label>${FORN.length?`<select id="ff"><option value="">— scegli —</option>${(()=>{const fa=new Set(fornDi("a",a.id).map(f=>f.id)),fm=new Set(a.mat?fornDi("m",a.mat).map(f=>f.id):[]);const g1=FORN.filter(f=>fa.has(f.id)),g2=FORN.filter(f=>!fa.has(f.id)&&fm.has(f.id)),g3=FORN.filter(f=>!fa.has(f.id)&&!fm.has(f.id));
  const op=l=>l.map(f=>`<option>${esc(f.nome)}</option>`).join("");if(!g1.length&&!g2.length)return op(g3);
  return (g1.length?`<optgroup label="Fornitori di questo articolo">${op(g1)}</optgroup>`:"")+(g2.length?`<optgroup label="Forniscono il materiale ${esc(a.mat)}">${op(g2)}</optgroup>`:"")+(g3.length?`<optgroup label="Altri fornitori">${op(g3)}</optgroup>`:"")})()}</select>${P.adm()?"":`<p class="note" style="margin:4px 0 0">Manca un fornitore? Chiedi all'amministratore di aggiungerlo.</p>`}`:`<input id="ff" autocomplete="off" placeholder="es. CEMAR">`}</div><div><label for="fr">Rif. ordine (facoltativo)</label><input id="fr" placeholder="es. OF 112/26"></div></div><label>Arriva al magazzino di</label><div class="magseg" id="fmag" role="radiogroup">${Object.entries(MAG).map(([k,l])=>`<label class="segb"><input type="radio" name="fmag" value="${k}"> ${l}</label>`).join("")}</div><label for="fd">Data presunta di merce disponibile</label><input id="fd" type="date" min="${isoOggi()}">`:""}
 ${(()=>{const pu=pzUnit(a),m=qModo(a);return `<div class="qlab"><label for="fq" id="fqL">${tipo==="conta"?"Quantità contata":"Quantità"} (${m==="pz"?pu.n:u||"unità"})</label>${pu?`<span class="qmode" role="group" aria-label="Inserisci in"><button type="button" data-qm="pz" aria-pressed="${m==="pz"}">${pu.n==="pacchi"?"Pacchi":"Pezzi"}</button><button type="button" data-qm="um" aria-pressed="${m!=="pz"}">${u}</button></span>`:""}</div><input id="fq" inputmode="decimal" autocomplete="off" placeholder="0">${pu?`<p class="note qinfo">${pu.n==="pacchi"?"Pacco":"Pezzo"} ${pu.n==="pacchi"?"misto":esc(fmt(+a.L)+"×"+fmt(+a.H)+" cm")} = ${numIt(pu.area,0,4)} m²${tipo==="impegnativa"?" · in m² la quantità si corregge per eccesso a "+(pu.n==="pacchi"?"pacchi":"pezzi")+" interi":""}</p>`:""}`})()}
 <label for="fn">Nota (facoltativa)</label><input id="fn" placeholder="${tipo==="carico"?"es. DDT fornitore":tipo==="scarico"?"es. cliente / DDT":tipo==="ordine"?"es. container, conferma fornitore":""}">
 <div class="prev" id="pv"></div>
 <button type="button" class="go" id="gob" disabled>Registra</button></form></dialog>`:""}
 ${imps.length&&P.imp()?`<h3 style="margin:16px 0 6px">${P.staff()?"Impegnative aperte":"Le tue impegnative"}</h3><div class="rlist">${imps.map(i=>`<div class="ritem"><div class="rtop"><span class="rt"><b>${esc(i.venditore)}</b>${i.conferma?` · ${esc(i.conferma)}`:""}</span><b class="rq">${fmt(i.q)} ${u}</b></div><div class="rsub">${esc(dtL(i.data))}${i.collo?` · <a href="#/zone/${esc(i.collo)}">in ${esc(nomeP(i.collo))}</a>`:""}</div>${P.staff()||i.creato_da===me?`<div class="ract">${P.staff()?`${i.collo?"":`<button class="sm" data-pr="${i.id}">Prepara</button>`}<button class="sm" data-ev="${i.id}">Evadi</button>`:""}<button class="sm ann" data-an="${i.id}">Annulla impegnativa</button></div>`:""}</div>`).join("")}</div>`:""}
 ${ords.length&&P.staff()?`<h3 style="margin:16px 0 6px">Ordinato ai fornitori</h3><div class="rlist">${ords.map(o=>{const lt=o.data_prevista&&o.data_prevista<oggi;return `<div class="ritem"><div class="rtop"><span class="rt"><b>${esc(o.fornitore)}</b>${o.rif?` · ${esc(o.rif)}`:""}</span><b class="rq">${fmt(o.q)} ${u}</b></div><div class="rsub"><span class="${lt?"late":""}">Arrivo previsto ${esc(dtL(o.data_prevista))}${lt?" (in ritardo)":""}</span><span class="rmag">Arriva a ${magSel(o)}</span></div><div class="ract"><button class="sm" data-oa="${o.id}">Arrivato</button><button class="sm ann" data-ox="${o.id}">Annulla ordine</button></div></div>`}).join("")}</div>`:""}
 ${P.staff()?`<h3 style="margin:24px 0 8px">Scheda articolo</h3>${scheda(a)}`:""}</div>`;
 preview()}
function parseQ(){const v=($("fq")?.value||"").replace(/\s/g,"").replace(/\./g,"").replace(",",".");return v===""?NaN:+v}
/* articoli a m² con misure: si può inserire a pezzi (o a pacchi, se composizione) con calcolo automatico */
function pzUnit(a){if(!a||a.is_kit||umU(a)!=="M2")return null;const pm=m2Pacco(a);if(pm>0)return{n:"pacchi",s:"pacco",area:pm};if(dimOk(a))return{n:"pz",s:"pz",area:(+a.L)*(+a.H)/1e4};return null}
let QM={id:null,t:null,m:null};
function qModo(a){const pu=pzUnit(a);if(!pu)return"um";if(QM.id===a.id&&QM.t===tipo&&QM.m)return QM.m;return tipo==="conta"?"pz":"um"}
const r3=n=>Math.round(n*1000)/1000,m3=v=>numIt(v,0,3);
/* quantità da registrare (nell'unità dell'articolo) + spiegazione del calcolo */
function qCalc(a){const v=parseQ(),pu=pzUnit(a),m=qModo(a);if(isNaN(v)||!pu)return{q:v};
 if(m==="pz"){if(Math.abs(v-Math.round(v))>1e-9)return{q:NaN,err:`Inserisci un numero intero di ${pu.n==="pacchi"?"pacchi":"pezzi"}.`};const q=r3(v*pu.area);return{q,txt:`${fmt(v)} ${pu.n} = <b>${m3(q)} m²</b>`}}
 const n=v/pu.area;if(tipo==="impegnativa"&&v>0){const k=Math.ceil(n-1e-6),q=r3(k*pu.area);return{q,txt:Math.abs(q-v)>1e-9?`${m3(v)} m² corretti per eccesso a <b>${fmt(k)} ${pu.n} = ${m3(q)} m²</b>`:`${fmt(k)} ${pu.n} = ${m3(q)} m²`}}
 return{q:v,txt:v>0?`≈ ${numIt(n,0,1)} ${pu.n}`:""}}
function preview(){const a=ARTS.find(x=>x.id===sel);const pv=$("pv"),b=$("gob");if(!a||!pv)return;const u=esc(umL(a.um));
 const qc=qCalc(a),qv=qc.q,p=$("fp")?.value||"",cur=+a.g?.[p]||0;let h="",ok=false;
 if(tipo==="impegnativa"&&!($("fv")?.value||"").trim())h="Scrivi il venditore o l'agente.";
 else if(tipo==="ordine"&&!($("ff")?.value||"").trim())h="Scrivi il fornitore.";
 else if(tipo==="ordine"&&!document.querySelector('input[name=fmag]:checked'))h="Scegli il magazzino di arrivo: Firenze o Tivoli.";
 else if(tipo==="ordine"&&!$("fd")?.value)h="Indica la data presunta di merce disponibile.";
 else if(tipo!=="impegnativa"&&tipo!=="ordine"&&!p)h="Scegli la posizione.";
 else if(qc.err)h=qc.err;
 else if(isNaN(qv)||qv<0||(tipo!=="conta"&&qv===0))h="Inserisci una quantità"+(tipo==="conta"?" (anche 0).":" maggiore di 0.");
 else if(tipo==="sposta"){const p2=$("fp2")?.value||"",c2=+a.g?.[p2]||0;if(!p2)h="Scegli dove spostarlo.";else if(p2===p)h="Scegli una posizione diversa da quella di partenza.";else if(qv>cur+1e-9)h=`<span class="err">In ${esc(PL[p])} ci sono solo ${fmt(cur)} ${u}.</span>`;else{h=`${esc(PL[p])}: ${fmt(cur)} → <b>${fmt(cur-qv)}</b> · ${esc(PL[p2])}: ${fmt(c2)} → <b>${fmt(c2+qv)} ${u}</b>`;ok=true}}
 else if(tipo==="carico"){h=`${esc(PL[p])}: ${fmt(cur)} → <b>${fmt(cur+qv)} ${u}</b>`;ok=true}
 else if(tipo==="scarico"){if(qv>cur+1e-9)h=`<span class="err">In ${esc(PL[p])} ci sono solo ${fmt(cur)} ${u}.</span> Correggi la posizione o fai prima una conta fisica.`;else{h=`${esc(PL[p])}: ${fmt(cur)} → <b>${fmt(cur-qv)} ${u}</b>`;ok=true}}
 else if(tipo==="conta"){h=`${esc(PL[p])}: ${fmt(cur)} → <b>${fmt(qv)} ${u}</b> <span class="note">(differenza ${qv-cur>=0?"+":""}${fmt(qv-cur)}; sovrascrive il dato)</span>`;ok=true}
 else if(tipo==="ordine"){h=`Ordinato: ${fmt(ordT(a))} → <b>${fmt(ordT(a)+qv)} ${u}</b> <span class="note">(arrivo previsto ${esc(dtL($("fd").value))}; la giacenza fisica non cambia)</span>`;ok=true}
 else{const d=disp(a);h=`Disponibile: ${fmt(d)} → <b>${fmt(d-qv)} ${u}</b> <span class="note">(la giacenza fisica non cambia)</span>`;if(d-qv<0)h+=`<br><span class="err">Attenzione: disponibilità negativa.</span>`;ok=true}
 pv.innerHTML=(ok&&qc.txt?`<span class="qconv">${qc.txt}</span><br>`:"")+h;b.disabled=!ok;b.textContent=ok?(tipo==="sposta"?"Sposta":"Registra "+TIPI[tipo].toLowerCase()):"Registra"}
async function rpc(fn,args,okMsg){if(busy)return false;busy=true;
 try{const{error}=await sb.rpc(fn,args);if(error)throw error;toast(okMsg);await loadAll();return true}
 catch(e){toast("Non salvato: "+errMsg(e));return false}finally{busy=false}}
async function submit(){const a=ARTS.find(x=>x.id===sel);if(!a)return;const qv=qCalc(a).q;if(isNaN(qv))return;const p=$("fp")?.value||"",nota=$("fn").value.trim();let ok;
 if(tipo==="impegnativa")ok=await rpc("op_impegna",{p_art:a.id,p_venditore:$("fv").value.trim(),p_conferma:$("fc").value.trim(),p_q:qv,p_nota:nota},"Impegnativa registrata");
 else if(tipo==="ordine")ok=await rpc("op_ordine",{p_art:a.id,p_fornitore:$("ff").value.trim(),p_rif:$("fr").value.trim(),p_q:qv,p_data:$("fd").value,p_nota:nota,p_mag:document.querySelector('input[name=fmag]:checked')?.value||null},"Ordine registrato");
 else if(tipo==="sposta"){const p2=$("fp2").value;ok=await rpc("op_sposta",{p_art:a.id,p_da:p,p_a:p2,p_q:qv,p_nota:nota||null},"Spostato in "+(PL[p2]||p2))}
 else ok=await rpc("op_stock",{p_art:a.id,p_tipo:tipo,p_pos:p,p_q:qv,p_nota:nota},"Registrato: "+TIPI[tipo].toLowerCase());
 if(ok){opOpen=false;detail()}}

function kitEdit(a){const box=$("kitBox");if(!box||!a||!P.adm())return;if(box.innerHTML){box.innerHTML="";return}
 const R=(Array.isArray(a.kit)?a.kit:[]).map(r=>({cod:r.cod||"",q:r.q}));if(!R.length)R.push({cod:"",q:1});
 const opts=ARTS.filter(x=>x.id!==a.id&&!x.is_kit&&x.cod).map(x=>`<option value="${esc(x.cod)}">${esc(x.n)}</option>`).join("");
 const draw=()=>{box.innerHTML=`<div class="prev"><b>Componenti del kit</b><p class="note" style="margin:4px 0 8px">Il kit si vende, a magazzino si muovono i componenti: è disponibile quanto il componente più scarso. Svuota tutte le righe per non farne più un kit.</p>${R.map((r,i)=>`<div class="row2"><div><label for="kc${i}">Codice componente</label><input id="kc${i}" data-kc="${i}" list="dlKit" value="${esc(r.cod)}" autocomplete="off" placeholder="es. SH301-SU"></div><div><label for="kq${i}">Quantità per kit</label><input id="kq${i}" data-kq="${i}" inputmode="decimal" value="${esc(String(r.q??"").replace(".",","))}"></div></div>`).join("")}<datalist id="dlKit">${opts}</datalist><div style="margin-top:8px"><button class="sm" id="kitAdd">+ Riga</button> <button class="sm" id="kitOk">Salva</button> <button class="sm" id="kitNo">Annulla</button></div></div>`;
  box.querySelectorAll("[data-kc]").forEach(e=>e.oninput=()=>{R[+e.dataset.kc].cod=e.value});
  box.querySelectorAll("[data-kq]").forEach(e=>e.oninput=()=>{R[+e.dataset.kq].q=e.value});
  box.querySelector("#kitAdd").onclick=()=>{R.push({cod:"",q:1});draw();box.querySelector(`#kc${R.length-1}`)?.focus()};
  box.querySelector("#kitNo").onclick=()=>{box.innerHTML=""};
  box.querySelector("#kitOk").onclick=async()=>{const out=[];
   for(const r of R){const c=String(r.cod||"").trim();if(!c)continue;const x=ARTS.find(z=>(z.cod||"").toUpperCase()===c.toUpperCase());if(!x){toast("Codice non trovato: "+c);return}
    const qv=+String(r.q??"").replace(/\s/g,"").replace(",",".");if(!(qv>0)){toast("Quantità non valida per "+c);return}out.push({comp:x.id,q:qv})}
   if(await rpc("op_distinta",{p_kit:a.id,p_righe:out},out.length?"Componenti del kit salvati":"Non è più un kit"))detail()}};
 draw()}
function boxDopo(sel_,html){document.querySelectorAll(".prev.oa").forEach(x=>x.remove());const box=document.createElement("div");box.className="prev oa";box.innerHTML=html;const el_=document.querySelector(sel_);(el_.closest(".ritem")||el_.closest("table")||el_.parentElement).after(box);box.scrollIntoView({block:"nearest",behavior:"smooth"});box.querySelector("#noO").onclick=()=>box.remove();return box}
function impAction(id,kind){const a=ARTS.find(x=>x.id===sel);const it=IMPS.find(i=>String(i.id)===id);if(!it)return;
 if(kind==="an"){const box=boxDopo(`[data-an="${id}"]`,`Annullare l'impegnativa di <b>${esc(it.venditore)}</b> per ${fmt(it.q)}? La disponibilità torna su. <div style="margin-top:8px"><button class="sm" id="okO">Sì, annulla</button> <button class="sm" id="noO">No</button></div>`);
  box.querySelector("#okO").onclick=async()=>{if(await rpc("op_annulla_imp",{p_id:+id},"Impegnativa annullata"))detail()};return}
 const kit=!!a.is_kit,gp=kit?kitPos(a):POS.filter(([k])=>+a.g?.[k]),gq=k=>kit?"":" ("+fmt(a.g[k])+")",auto=kit?`<option value="">Automatico: dove ci sono i componenti</option>`:"";
 if(kind==="pr"){const sp=ZONE.filter(z=>z.tipo!=="zona"&&z.sped);
  const box=boxDopo(`[data-pr="${id}"]`,gp.length||kit?`<b>Prepara ${fmt(it.q)} ${esc(umL(a.um))} per ${esc(it.venditore)}${it.conferma?" · "+esc(it.conferma):""}</b>
  <div class="row2"><div><label for="prD">Prendi da</label><select id="prD">${auto}${gp.map(([k,l])=>`<option value="${k}">${esc(l)}${gq(k)}</option>`).join("")}</select></div><div><label for="prC">Nel collo</label><select id="prC"><option value="__n">Nuovo collo…</option>${sp.map(z=>`<option value="${z.cod.slice(1)}">${esc(z.nome)} · ${esc(z.sped)}</option>`).join("")}</select></div></div>
  <div class="row2" id="prNew"><div><label for="prN">Numero etichetta</label><input id="prN" inputmode="numeric" value="${nextCollo()}"></div><div><label for="prT">Tipo</label><select id="prT">${TIPICOLLO.map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div></div>
  <label for="prR">Riferimento spedizione</label><input id="prR" value="${esc(it.conferma||it.venditore||"")}">
  <div style="margin-top:8px"><button class="sm" id="okO">Prepara</button> <button class="sm" id="noO">Annulla</button></div><p class="note">${kit?"I componenti del kit (prima dalla posizione scelta, poi dalle altre) si spostano nel collo e restano impegnati.":"La merce si sposta nel collo e resta impegnata."} Alla consegna: Magazzino → Spedizioni → Spedita.</p>`:'<span class="err">Nessuna giacenza da cui prendere la merce.</span> <button class="sm" id="noO">Chiudi</button>');
  const sc=box.querySelector("#prC");if(sc)sc.onchange=()=>{box.querySelector("#prNew").hidden=sc.value!=="__n"};
  box.querySelector("#okO")?.addEventListener("click",async()=>{const nv=sc.value==="__n"?box.querySelector("#prN").value.trim():sc.value;if(!/^\d{1,6}$/.test(nv)){toast("Numero di etichetta non valido");return}
   const k="C"+nv.padStart(4,"0");if(sc.value==="__n"&&zRow(k)&&(ARTS.some(x=>+x.g?.[k])||casseIn(k).length)){toast("L'etichetta "+nv+" è già usata da un collo pieno");return}
   if(await rpc("op_prepara",{p_imp:+id,p_da:box.querySelector("#prD").value,p_n:nv,p_tipo:box.querySelector("#prT").value,p_rif:box.querySelector("#prR").value},"Preparato nel collo "+nCassa(nv)))detail()});return}
 const box=boxDopo(`[data-ev="${id}"]`,gp.length||kit?`Evadi <b>${fmt(it.q)}</b> per ${esc(it.venditore)}: scarica dalla posizione <select id="evP" style="margin:8px 0">${auto}${gp.map(([k,l])=>`<option value="${k}" ${k===it.collo?"selected":""}>${esc(l)}${gq(k)}</option>`).join("")}</select><div><button class="sm" id="okO">Scarica ed evadi</button> <button class="sm" id="noO">No</button></div><p class="note">${kit?"Scarica i componenti del kit: prima dalla posizione scelta, poi dalle altre.":"Per scaricare da più posizioni, fai gli scarichi a mano e poi annulla l'impegnativa."}</p>`:'<span class="err">Nessuna giacenza da cui scaricare.</span> <button class="sm" id="noO">Chiudi</button>');
 box.querySelector("#okO")?.addEventListener("click",async()=>{if(await rpc("op_evadi_imp",{p_id:+id,p_pos:box.querySelector("#evP").value},"Impegnativa evasa"))detail()})}
function ordAction(id,kind){const a=ARTS.find(x=>x.id===sel);const o=ORDS.find(i=>String(i.id)===id);if(!o)return;const u=esc(umL(a.um));
 if(kind==="ox"){const box=boxDopo(`[data-ox="${id}"]`,`Annullare l'ordine a <b>${esc(o.fornitore)}</b> di ${fmt(o.q)} ${u}? <div style="margin-top:8px"><button class="sm" id="okO">Sì, annulla</button> <button class="sm" id="noO">No</button></div>`);
  box.querySelector("#okO").onclick=async()=>{if(await rpc("op_annulla_ord",{p_id:+id},"Ordine annullato"))detail()};return}
 const box=boxDopo(`[data-oa="${id}"]`,`<b>Merce arrivata da ${esc(o.fornitore)}${o.magazzino?" a "+MAG[o.magazzino]:""}</b><div class="row2"><div><label for="oaP">Carica nella posizione</label><select id="oaP">${(()=>{const ps=POS.filter(([k])=>!o.magazzino||(o.magazzino==="TIVOLI")===isTiv(k));return (ps.length===1?"":`<option value="">— scegli —</option>`)+ps.map(([k,l])=>`<option value="${k}">${esc(l)}${+a.g?.[k]?" ("+fmt(a.g[k])+")":""}</option>`).join("")})()}</select></div><div><label for="oaQ">Quantità arrivata (${u})</label><input id="oaQ" inputmode="decimal" value="${esc(String(o.q).replace(".",","))}"></div></div><p class="note">Se arriva meno dell'ordinato, il resto rimane in arrivo.</p><div style="margin-top:8px"><button class="sm" id="okO">Carica</button> <button class="sm" id="colO">Arriva in colli…</button> <button class="sm" id="noO">Annulla</button></div>`);
 box.querySelector("#colO").onclick=()=>arrivoColli(box,a,o);
 box.querySelector("#okO").onclick=async()=>{const p=box.querySelector("#oaP").value,qs=box.querySelector("#oaQ").value.replace(/\s/g,"").replace(/\./g,"").replace(",","."),qv=+qs;
  if(!p){toast("Scegli la posizione");return}if(!qs||isNaN(qv)||qv<=0){toast("Quantità non valida");return}
  if(await rpc("op_arrivo",{p_id:+id,p_pos:p,p_q:qv},"Merce caricata"))detail()}}

/* arrivo in colli: N standard + personalizzati + sfusi */
const nextCollo=()=>Math.max(0,...ZONE.filter(z=>/^C\d+$/.test(z.cod)).map(z=>+z.cod.slice(1)))+1;
function arrivoColli(box,a,o){const L=Array.isArray(a.imb)&&a.imb.length?a.imb:[{tipo:"cassa",q:"",u:"pz"}],nf=String(o.fornitore||"").trim().toLowerCase(),lv=L.find(x=>x.forn&&nf&&(FORN.find(f=>f.id===+x.forn)?.nome||"").trim().toLowerCase()===nf)||L.find(x=>!isTipoC(x.u)&&x.tipo==="cassa")||L[0],u=esc(umL(a.um));
 const zs=POS.filter(([k])=>!isCollo(k)&&(!o.magazzino||(o.magazzino==="TIVOLI")===isTiv(k)));
 box.innerHTML=`<b>Merce arrivata in colli da ${esc(o.fornitore)}</b> <span class="note">ordinati ${fmt(o.q)} ${u}</span>
 <div class="row2"><div><label for="acZ">Zona di arrivo</label><select id="acZ"><option value="">— scegli —</option>${zs.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join("")}</select></div><div><label for="acN">Prima etichetta (numero)</label><input id="acN" inputmode="numeric" value="${nextCollo()}"></div></div>
 <div class="row2"><div><label for="acT">Tipo di collo</label><select id="acT">${TIPICOLLO.map(([k,l])=>`<option value="${k}" ${k===lv.tipo?"selected":""}>${l}</option>`).join("")}</select></div><div><label for="acU">Quantità per collo in</label><select id="acU"><option value="pz" ${!lv.u||lv.u==="pz"?"selected":""}>pezzi</option><option value="um" ${lv.u==="um"?"selected":""}>${u}</option>${(Array.isArray(a.imb)?a.imb:[]).filter(x=>imbQ(a,x)!=null).map(x=>`<option value="${x.tipo}" ${lv.u===x.tipo?"selected":""}>${TIPIPL[x.tipo]} (da ${fmt(r6(imbQ(a,x)))} ${u})</option>`).join("")}</select></div></div>
 <div class="row2"><div><label for="acS">Colli standard (quanti)</label><input id="acS" inputmode="numeric" value="0"></div><div><label for="acQ">Contenuto di un collo standard</label><input id="acQ" inputmode="decimal" value="${lv.q!==""&&lv.q!=null?String(lv.q).replace(".",","):""}"></div></div>
 <label for="acP">Colli personalizzati: contenuto di ognuno, separati da punto e virgola</label><input id="acP" placeholder="es. 87; 45">
 <label for="acF">Sfusi nella zona (${u})</label><input id="acF" inputmode="decimal" placeholder="0">
 <div class="res" id="acR"></div><p class="err" id="acE"></p><div style="margin-top:8px"><button class="sm" id="okC">Carica nei colli</button> <button class="sm" id="noO">Annulla</button></div>`;
 box.querySelector("#noO").onclick=()=>box.remove();
 const calc=()=>{const U=box.querySelector("#acU").value,conv=v=>U==="um"?v:isTipoC(U)?v*(imbQ(a,imbDi(a,U))||0):pzToQ(a,v),ns=+box.querySelector("#acS").value||0,qs=pN(box.querySelector("#acQ").value)||0,pers=box.querySelector("#acP").value.split(/[;\n]+/).map(x=>pN(x.trim())).filter(x=>x!=null),sf=pN(box.querySelector("#acF").value)||0,n0=+box.querySelector("#acN").value||0;
  const righe=[];let n=n0;for(let i=0;i<ns;i++)righe.push({n:String(n++),tipo:box.querySelector("#acT").value,q:r6(conv(qs))});pers.forEach(v=>righe.push({n:String(n++),tipo:box.querySelector("#acT").value,q:r6(conv(v))}));
  const tot=righe.reduce((s_,r)=>s_+r.q,0)+sf;box.querySelector("#acR").innerHTML=righe.length||sf?`${righe.length} colli (etichette ${nCassa(n0)}–${nCassa(n-1)}) + sfusi ${fmt(sf)} = <b>${fmt(r6(tot))} ${u}</b>${tot>o.q+1e-6?' <span class="err">più dell\'ordinato</span>':tot<o.q-1e-6?` · restano ${fmt(r6(o.q-tot))} in arrivo`:""}`:"";
  return{righe,sf,tot,bad:pers.some(Number.isNaN)||Number.isNaN(qs)}};
 box.addEventListener("input",calc);box.addEventListener("change",calc);calc();
 box.querySelector("#okC").onclick=async()=>{const E=box.querySelector("#acE"),z=box.querySelector("#acZ").value,c=calc();E.textContent="";
  if(!z){E.textContent="Scegli la zona di arrivo.";return}if(c.bad||(!c.righe.length&&!c.sf)){E.textContent="Controlla i numeri.";return}if(c.righe.some(r=>!(r.q>0))){E.textContent="Ogni collo deve avere un contenuto maggiore di zero.";return}
  const occ=c.righe.filter(r=>{const k="C"+r.n.padStart(4,"0");return zRow(k)&&(ARTS.some(x=>+x.g?.[k])||casseIn(k).length)});if(occ.length){E.textContent="Etichette già in uso: "+occ.map(r=>r.n).join(", ")+". Cambia la prima etichetta.";return}
  const b=box.querySelector("#okC");b.disabled=true;
  try{const{error}=await sb.rpc("op_arrivo_colli",{p_id:+o.id,p_zona:z,p_righe:c.righe,p_sfusi:c.sf||null});if(error)throw error;toast(`Merce caricata in ${c.righe.length} colli`);
   if(c.righe.length){ETRANGE=[+c.righe[0].n,+c.righe[c.righe.length-1].n];}await loadAll();detail();if(c.righe.length&&P.etic())$("colR").querySelector(".card")?.insertAdjacentHTML("afterbegin",`<div class="prev etdopo" style="margin-bottom:10px"><b>Merce caricata in ${c.righe.length} colli.</b> Etichette da stampare: <b>${nCassa(ETRANGE[0])}–${nCassa(ETRANGE[1])}</b><div class="btnrow" style="margin-top:8px"><button class="sm" data-etcolli>Stampa etichette colli</button><button class="sm" data-etno>Chiudi</button></div></div>`)}
  catch(e){E.textContent="Non caricato: "+errMsg(e);b.disabled=false}}}
let ETRANGE=null;
/* ---------- arrivi ---------- */
function ordini(){const oggi=isoOggi();const r=ORDS.map(o=>({o,a:ARTS.find(x=>x.id===o.art)})).filter(x=>x.a).sort((x,y)=>String(x.o.data_prevista).localeCompare(String(y.o.data_prevista)));
 $("cntO").textContent=r.length?`${r.length} ${r.length===1?"ordine aperto":"ordini aperti"} · ${r.filter(x=>x.o.data_prevista&&x.o.data_prevista<oggi).length} in ritardo`:"";
 $("ords").innerHTML=r.map(({a,o})=>`<tr class="cl" data-oo="${esc(a.id)}"><td class="${o.data_prevista&&o.data_prevista<oggi?"late":""}">${esc(dtL(o.data_prevista))}${o.data_prevista&&o.data_prevista<oggi?"<br>in ritardo":""}</td><td><b>${esc(a.n)}</b><br><span class="note">${esc([a.cod,a.mat].filter(Boolean).join(" · "))}</span></td><td>${P.staff()?esc(o.fornitore):"—"}</td><td>${P.staff()?esc(o.rif||""):"—"}</td><td>${o.magazzino?MAG[o.magazzino]:'<span class="miss">da indicare</span>'}</td><td class="num">${fmt(o.q)} ${esc(umL(a.um))}</td></tr>`).join("")||`<tr><td colspan="6" class="note">Nessun ordine ai fornitori in arrivo.</td></tr>`}

/* ---------- materiali ---------- */
let mTip="",mCat="",mDisp=true;
function mats(){const qq=$("qm").value.trim().toLowerCase();const okA=a=>a.mat&&(!mDisp||disp(a)>0)&&(!mCat||catOf(a.tip)===mCat)&&(!mTip||(a.tip||"")===mTip);const cnt={};ARTS.forEach(a=>{if(okA(a))cnt[a.mat]=(cnt[a.mat]||0)+1});
 const cs=CATS.filter(([k])=>ARTS.some(a=>a.mat&&catOf(a.tip)===k));if(mCat&&!cs.some(c=>c[0]===mCat)){mCat="";mTip=""}
 const fm=c=>c,nM=k=>new Set(ARTS.filter(a=>a.mat&&(!mDisp||disp(a)>0)&&catOf(a.tip)===k).map(a=>fm(a.mat))).size;
 let h=catBar(mCat,cs,nM,mDisp?new Set(ARTS.filter(a=>a.mat&&disp(a)>0).map(a=>fm(a.mat))).size:MATS.filter(m=>!matPadre(m.cod)).length);
 if(mCat){const ts=[...new Set(ARTS.filter(a=>a.mat&&catOf(a.tip)===mCat).map(a=>a.tip||""))].sort((x,y)=>x.localeCompare(y,"it"));if(mTip&&!ts.includes(mTip))mTip="";
  if(ts.length>1)h+=`<div class="chips tchips" role="group" aria-label="Tipologie">${[["","Tutte"],...ts.map(t=>[t,t?tipCorto(t):"Senza tipologia"])].map(([v,l])=>`<button data-mt="${esc(v)}" aria-pressed="${v===mTip}">${esc(l)} <span class="note">${new Set(ARTS.filter(a=>a.mat&&catOf(a.tip)===mCat&&(!v||(a.tip||"")===v)).map(a=>a.mat)).size}</span></button>`).join("")}</div>`}
 h+=`<div class="chips schips" style="flex-wrap:wrap;overflow:visible"><button class="dchip" data-mdisp="1" aria-pressed="${mDisp}">Disponibile</button></div>`;
 $("mchips").innerHTML=h;const filtro=mCat||mTip||mDisp,lab=mTip?tipCorto(mTip):(CATS.find(c=>c[0]===mCat)||[])[1];
 $("mthN").textContent=lab?"Articoli "+lab.toLowerCase():mDisp?"Articoli disponibili":"Articoli";
 const AF=ARTS.filter(okA),nOf=m=>artsDiMat(m,AF).length,txt=m=>[m.cod,m.sig,m.nome,m.note].join(" ").toLowerCase();
 const top=MATS.filter(m=>!matPadre(m.cod)),fam=m=>[m,...varDi(m.cod)];
 const r=top.filter(m=>(!filtro||nOf(m))&&(!qq||fam(m).some(x=>txt(x).includes(qq))));
 $("cntM").textContent=(filtro?`${r.length} materiali ${mDisp?"con merce disponibile":"con articoli"}${lab?` «${lab}»`:""} · `:"")+`${top.length} materiali`+(P.staff()?` · ${MATS.filter(m=>m.da_verificare&&!matPadre(m.cod)).length} con nome da verificare`:"");
 {const c=$("cntM");if(filtro&&r.length<top.length){const b=document.createElement("button");b.className="sm";b.style.marginLeft="8px";b.textContent="Mostra tutti i materiali";b.onclick=()=>{mDisp=false;mCat="";mTip="";mats()};c.appendChild(b)}}
 const famL=m=>FAM_L[m.famiglia]||"";
 const varChips=m=>{const vs=varDi(m.cod),gia=new Set(vs.map(v=>v.sig)),nV=sg=>AF.filter(x=>x.mat===m.cod&&x.scelta===sg).length,virt=[...new Set(AF.filter(x=>x.mat===m.cod&&x.scelta&&!gia.has(x.scelta)).map(x=>x.scelta))].sort();
  const L=[...vs.filter(v=>!filtro||nV(v.sig)).map(v=>[v.sig,v.nome,nV(v.sig)]),...virt.map(sg=>[sg,cdN("scelta",sg),nV(sg)])];
  return L.length?`<span class="w">${L.map(([sg,nm,n])=>`<span data-m="${esc(m.cod)}" data-mv="${esc(sg)}" title="${esc(nm||"")}">${esc(sg)} · ${n}</span>`).join("")}</span>`:""};
 const riga=m=>`<li><button class="it wf" data-m="${esc(m.cod)}" aria-current="${m.cod===matSel}">${m.foto?`<img src="${esc(fotoUrl(m.foto))}" alt="" loading="lazy" decoding="async">`:`<span class="ph0" aria-hidden="true"></span>`}<span><span class="n">${esc(m.cod)}${m.nome?` · ${esc(m.nome)}`:""}</span>${m.da_verificare&&P.staff()?' <span class="vf">da verificare</span>':""}<br><span class="m">${esc([famL(m),varDi(m.cod).length?varDi(m.cod).length+(varDi(m.cod).length===1?" variante":" varianti"):"",P.staff()?"aggiunto da "+(m.creato_chi||"importazione"):""].filter(Boolean).join(" · "))}</span>${varChips(m)}</span><span class="q">${nOf(m)}<small>${nOf(m)===1?"articolo":"articoli"}</small></span></button></li>`;
 $("mats").classList.toggle("griglia",VISTA==="griglia");vistaBtn();
 $("mats").innerHTML=r.map(riga).join("")||`<li class="note">Nessun materiale trovato.</li>`;
 matForm()}
function matFoto(m){const E=matEff(m),pp=matPadre(m.cod);return `<div class="mph"><div><div class="ph">${E.foto?`<img src="${esc(fotoUrl(E.foto))}" alt="Foto di ${esc(m.cod)}" id="mphI">`:`<span>Nessuna foto</span>`}</div>
 ${P.staff()?`<div class="fotobtn"><label class="sm fb" title="Scatta una foto con la fotocamera">📷 Scatta<input type="file" accept="image/*" capture="environment" hidden data-mup></label><label class="sm fb" title="Carica una foto dal dispositivo">🖼 Da file<input type="file" accept="image/*" hidden data-mup></label>${m.foto&&P.adm()?`<button class="sm rm" id="mfotoX">Rimuovi foto</button>`:""}</div>`:""}</div>
 <div><div class="hrow"><h2 style="font-size:26px">${esc(m.cod)}</h2><button class="sm shr" data-share title="Condividi il link di questo materiale">Condividi</button></div><p style="margin:4px 0">${esc(m.nome||"")}</p>${varDi(m.cod).length?`<p class="note" style="margin:4px 0">Varianti: ${varDi(m.cod).map(v=>`<a class="matlink" href="#var-${esc(v.sig)}" data-vgo="${esc(v.sig)}">${esc(v.sig)}</a>`).join(" · ")}</p>`:""}${m.note?`<p class="note">${esc(m.note)}</p>`:""}${E.link||E.album?`<div class="btnrow">${linkBtn(E.link)}${linkBtn(E.album,"Album foto")}</div>`:""}${m.foto_il&&P.staff()?`<p class="note">Foto di ${esc(m.foto_chi||"—")} del ${new Date(m.foto_il).toLocaleDateString("it-IT")}</p>`:""}</div></div>`}
let matDisp=false;
/* fornitori collegati a un articolo (k="a") o a un materiale (k="m"): nessuno, uno o più */
const LNK={a:{t:"fornitore_articoli",c:"art",L:()=>FA},m:{t:"fornitore_materiali",c:"mat",L:()=>FM}};
const fornDi=(k,key)=>LNK[k].L().filter(x=>x[LNK[k].c]===key).map(x=>FORN.find(f=>f.id===x.forn)).filter(Boolean).sort((x,y)=>x.nome.localeCompare(y.nome,"it"));
function fornLinks(k,key,titolo){if(!P.staff())return"";const fs=fornDi(k,key),ids=new Set(fs.map(f=>f.id)),altri=FORN.filter(f=>!ids.has(f.id));
 return `<h3 style="margin:16px 0 6px">${titolo} (${fs.length})</h3>${fs.length?`<div class="fchips">${fs.map(f=>`<span class="fchip"><button data-gof="${f.id}">${esc(f.nome)}</button><button class="x" data-fx="${k}|${esc(key)}|${f.id}" aria-label="Togli ${esc(f.nome)}" title="Togli">×</button></span>`).join("")}</div>`:`<p class="note" style="margin:0 0 6px">Nessun fornitore collegato (non è obbligatorio).</p>`}
 ${FORN.length?(altri.length?`<div class="fadd"><select id="fl_${k}" aria-label="Fornitore da collegare"><option value="">+ collega un fornitore…</option>${altri.map(f=>`<option value="${f.id}">${esc(f.nome)}</option>`).join("")}</select><button class="sm" data-fadd="${k}|${esc(key)}">Collega</button></div>`:""):`<p class="note">Nessun fornitore in elenco: ${P.adm()?"aggiungili":"l'amministratore li aggiunge"} dalla linguetta Fornitori.</p>`}`}
async function linkForn(k,key,forn,add){const L=LNK[k];if(!forn||!key)return;const f=FORN.find(x=>x.id===+forn);
 try{const{error}=add?await sb.from(L.t).insert({forn:+forn,[L.c]:key}):await sb.from(L.t).delete().eq("forn",+forn).eq(L.c,key);if(error)throw error;
  toast(add?`${f?.nome||"Fornitore"} collegato`:`${f?.nome||"Fornitore"} tolto`);await loadAll()}
 catch(e){toast("Non salvato: "+errMsg(e))}}
document.addEventListener("click",e=>{const t=e.target;
 const x=t.closest("[data-fx]");if(x){const[k,key,id]=x.dataset.fx.split("|");linkForn(k,key,id,false);return}
 const ad=t.closest("[data-fadd]");if(ad){const[k,key]=ad.dataset.fadd.split("|");const v=$("fl_"+k)?.value;if(!v){toast("Scegli prima il fornitore");return}linkForn(k,key,v,true);return}
 const gf=t.closest("[data-gof]");if(gf){fSel=+gf.dataset.gof;$("qf").value="";tab("F");if(innerWidth<900)$("fF").scrollIntoView();return}
 const fd=t.closest("[data-fdel]");if(fd){fSel=+fd.dataset.fdel;forns();eliminaForn();$("fDelBox")?.scrollIntoView({block:"center",behavior:"smooth"})}});

/* ---------- tipologie (solo amministratore) ---------- */
let ySel=null;
const tipList=()=>{const m=new Map();ARTS.forEach(a=>{if(!a.tip)return;if(!m.has(a.tip))m.set(a.tip,{n:0,mats:new Set(),disp:0});const o=m.get(a.tip);o.n++;if(a.mat)o.mats.add(a.mat)});return [...m.entries()].sort((x,y)=>x[0].localeCompare(y[0],"it"))};
function tipi(){if(!P.adm())return;const qq=$("qy").value.trim().toLowerCase(),L=tipList();if(ySel&&!L.some(([t])=>t===ySel))ySel=null;
 const senza=ARTS.filter(a=>!a.tip).length;
 $("cntY").textContent=`${L.length} tipologie`+(senza?` · ${senza} articoli senza tipologia`:"");
 $("tipi").innerHTML=L.filter(([t])=>!qq||t.toLowerCase().includes(qq)).map(([t,o])=>`<tr class="cl" data-y="${esc(t)}" aria-current="${t===ySel}"><td><b>${esc(t)}</b></td><td class="num">${o.n}</td><td class="num">${o.mats.size}</td></tr>`).join("")||`<tr><td colspan="3" class="note">Nessuna tipologia trovata.</td></tr>`;
 tipForm()}
function tipForm(){const el=$("yF"),L=tipList(),o=L.find(([t])=>t===ySel)?.[1];
 if(!o){el.innerHTML=`<h2 style="font-size:20px">Tipologie</h2><p class="note">Tocca una tipologia per rinominarla, unirla a un'altra o eliminarla. Le tipologie nuove si creano dalla scheda articolo con «+ Nuova…».</p>`;return}
 const altre=L.map(([t])=>t).filter(t=>t!==ySel);
 el.innerHTML=`<h2 style="font-size:26px">${esc(ySel)}</h2><p class="note" style="margin:4px 0 0">${o.n} articoli · ${o.mats.size} materiali</p>
 <div class="btnrow" style="margin:10px 0;flex-wrap:wrap">${[...o.mats].sort().map(c=>`<button class="sm" data-gomat="${esc(c)}">${esc(c)}${matOf(c)?.nome?" · "+esc(matOf(c).nome):""}</button>`).join("")}</div>
 <h3 style="margin:16px 0 0">Rinomina</h3>
 <label for="yN">Nuovo nome</label><input id="yN" value="${esc(ySel)}" autocomplete="off">
 <p class="note" id="yW" style="margin:4px 0 0"></p><p class="err" id="yE"></p>
 <button class="go" id="yOk">Rinomina</button>
 <h3 style="margin:22px 0 0;color:var(--sca)">Elimina tipologia</h3>
 <label for="yD">I suoi ${o.n} articoli passano a</label><select id="yD"><option value="">— nessuna tipologia —</option>${altre.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select>
 <button class="go alt" id="yDel" style="border-color:var(--sca);color:var(--sca)">Elimina «${esc(ySel)}»</button><div id="yDelBox"></div>
 <p class="note" style="margin-top:10px">Ogni operazione resta nel registro con chi l'ha fatta e quanti articoli ha cambiato.</p>`}
function yWarn(){const v=$("yN").value.trim().replace(/\s+/g," "),ex=tipList().find(([t])=>t!==ySel&&t.toLowerCase()===v.toLowerCase());
 $("yW").textContent=ex?`Esiste già «${ex[0]}»: le due tipologie verranno unite (${ex[1].n} + ${tipList().find(([t])=>t===ySel)[1].n} articoli).`:"";$("yOk").textContent=ex?"Unisci":"Rinomina"}
async function yRinomina(){let v=$("yN").value.trim().replace(/\s+/g," ");const E=$("yE");E.textContent="";if(!v){E.textContent="Scrivi il nuovo nome.";return}
 const ex=tipList().find(([t])=>t!==ySel&&t.toLowerCase()===v.toLowerCase());if(ex)v=ex[0];if(v===ySel)return;
 const b=$("yOk");b.disabled=true;
 try{const{data,error}=await sb.rpc("op_tip_rinomina",{p_old:ySel,p_new:v});if(error)throw error;toast(`${ex?"Unita a":"Rinominata in"} ${v}: ${data} articoli`);
  if(filt===ySel)filt=v;if(mTip===ySel)mTip=v;ySel=v;await loadAll()}
 catch(e){E.textContent="Non salvata: "+errMsg(e);b.disabled=false}}
function yElimina(){const d=$("yD").value,n=tipList().find(([t])=>t===ySel)?.[1].n||0;
 $("yDelBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare «${esc(ySel)}»?</b><p class="note" style="margin:6px 0">${n} articoli ${d?`passeranno a «${esc(d)}»`:"resteranno senza tipologia"}. Gli articoli non vengono cancellati.</p>
 <div class="btnrow"><button class="sm" id="yDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="yDelNo">Annulla</button></div></div>`}
async function yEliminaOk(){const d=$("yD").value||null,old=ySel;$("yDelOk").disabled=true;
 try{const{data,error}=await sb.rpc("op_tip_elimina",{p_old:old,p_dest:d});if(error)throw error;toast(`Tipologia ${old} eliminata (${data} articoli)`);
  if(filt===old)filt=d||"";if(mTip===old)mTip="";ySel=d;await loadAll()}
 catch(e){toast("Non eliminata: "+errMsg(e));$("yDelOk").disabled=false}}

/* ---------- codifiche (solo amministratore) ---------- */
const KF={scelta:"scelta",finitura:"finit",formato:"formato",modello:"modello",variante:"variante"};
const kUso=(t,s)=>t==="spessore"?ARTS.filter(a=>a.tip===s).length:t==="disegno"?ARTS.filter(a=>fam(a.tip)==="S"&&String(a.formato||"").startsWith(s)).length:t==="pezzo"?ARTS.filter(a=>fam(a.tip)==="B"&&String(a.formato||"").startsWith(s)).length:t==="posa"?ARTS.filter(a=>fam(a.tip)==="S"&&new RegExp("\\d"+s+"$").test(a.formato||"")).length:KF[t]?ARTS.filter(a=>a[KF[t]]===s).length:0;
function codif(){if(!P.adm())return;$("kseg").innerHTML=KT.map(([t,l])=>`<button data-kt="${t}" aria-pressed="${t===kTipo}">${l}</button>`).join("");
 const qq=$("qk").value.trim().toLowerCase(),L=CD(kTipo).filter(c=>!qq||(c.sig+" "+c.nome+" "+c.descr).toLowerCase().includes(qq));
 $("cntK").textContent=L.length+(L.length===1?" sigla":" sigle");$("kH").textContent=kTipo==="spessore"?"Tipologia":"Sigla";$("kH2").textContent=kTipo==="spessore"?"Standard (mm)":"Nome";
 $("kods").innerHTML=L.map(c=>`<tr class="cl${c.attiva?"":" off"}" data-k="${esc(c.sig)}" aria-current="${c.sig===kSel}"><td><b>${esc(c.sig)}</b></td><td>${esc(c.nome)}${c.attiva?"":' <span class="note">(non attiva)</span>'}${c.descr?`<br><span class="note">${esc(c.descr)}</span>`:""}</td><td class="num">${kUso(kTipo,c.sig)}</td></tr>`).join("")||`<tr><td colspan="3" class="note">Nessuna sigla.</td></tr>`;
 kForm()}
function kForm(){const el=$("kF"),nu=kSel==="__new",c=nu?{sig:"",nome:"",descr:"",attiva:true}:CD(kTipo).find(x=>x.sig===kSel);
 if(!c){kSel=null;el.innerHTML=`<p class="note" style="margin:0">Scegli una sigla dall'elenco per modificarla, oppure aggiungine una nuova.</p>${kTipo==="spessore"?'<p class="note">Spessori standard: per ogni tipologia lo spessore in mm. Nel codice lo spessore si scrive solo quando è diverso da questo.</p>':""}`;return}
 const n=nu?0:kUso(kTipo,c.sig),lab=KT.find(x=>x[0]===kTipo)[1],sp=kTipo==="spessore";
 el.innerHTML=`<h2 style="font-size:20px">${nu?"Nuova sigla":esc(c.sig)} <span class="note">${esc(lab)}</span></h2>
 <label for="kS">${sp?"Tipologia":"Sigla"}</label><input id="kS" value="${esc(c.sig)}" ${nu?"":"readonly"} ${sp?'list="dlKT"':""} autocomplete="off">${sp?dl_("dlKT",[...new Set(ARTS.map(a=>a.tip).filter(Boolean))]):""}
 ${nu?"":`<p class="note" style="margin:4px 0 0">${sp?"La tipologia non si cambia da qui.":`La sigla non si cambia: è dentro il codice di ${n} articol${n===1?"o":"i"}. Per cambiarla creane una nuova.`}</p>`}
 <label for="kN">${sp?"Spessore standard (mm)":"Nome"}</label><input id="kN" value="${esc(c.nome)}" ${sp?'inputmode="numeric"':""}>
 <label for="kD">Descrizione / note</label><input id="kD" value="${esc(c.descr)}">
 <label class="chk"><input type="checkbox" id="kA" ${c.attiva?"checked":""}> Attiva (proposta nelle schede)</label>
 <p class="err" id="kE"></p>
 <div class="btnrow"><button class="sm" id="kOk">${nu?"Aggiungi":"Salva"}</button><button class="sm" id="kNo">Annulla</button>${nu?"":`<button class="sm" id="kDel" style="border-color:var(--sca);color:var(--sca)">Elimina</button>`}</div><div id="kDelBox"></div>`}
async function kSave(){const E=$("kE");E.textContent="";const nu=kSel==="__new",sp=kTipo==="spessore";
 const sig=sp?$("kS").value.trim().replace(/\s+/g," "):$("kS").value.trim().toUpperCase(),nome=$("kN").value.trim(),descr=$("kD").value.trim(),attiva=$("kA").checked;
 if(!sig){E.textContent=sp?"Scrivi la tipologia.":"Scrivi la sigla.";return}
 if(sp&&!/^\d+$/.test(nome)){E.textContent="Scrivi lo spessore in mm (solo il numero).";return}
 if(!sp&&!/^[A-Z0-9+]+$/.test(sig)){E.textContent="La sigla può contenere solo lettere maiuscole, numeri e il segno +.";return}
 if(nu&&CD(kTipo).some(x=>x.sig===sig)){E.textContent="Questa sigla esiste già.";return}
 const b=$("kOk");b.disabled=true;
 try{const r=nu?await sb.from("codifiche").insert({tipo:kTipo,sig,nome,descr,attiva,ord:Math.max(0,...CD(kTipo).map(x=>x.ord||0))+1}):await sb.from("codifiche").update({nome,descr,attiva}).match({tipo:kTipo,sig});if(r.error)throw r.error;
  toast(nu?"Sigla aggiunta":"Sigla salvata");kSel=sig;await loadAll()}catch(e){E.textContent="Non salvato: "+errMsg(e)}finally{if($("kOk"))$("kOk").disabled=false}}
function kDel(){const n=kUso(kTipo,kSel);$("kDelBox").innerHTML=n?`<p class="err">Non si può eliminare: la usa${n===1?" 1 articolo":`no ${n} articoli`}. Puoi disattivarla togliendo la spunta «Attiva».</p>`:`<div class="prev" style="border:1px solid var(--sca)"><b style="font-family:inherit">Eliminare ${esc(kSel)}?</b><div class="btnrow" style="margin-top:8px"><button class="sm" id="kDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="kDelNo">Annulla</button></div></div>`}
async function kDelOk(){$("kDelOk").disabled=true;try{const{error}=await sb.from("codifiche").delete().match({tipo:kTipo,sig:kSel});if(error)throw error;toast("Sigla eliminata");kSel=null;await loadAll()}catch(e){toast("Non eliminata: "+errMsg(e))}}

/* ---------- gruppi delle zone (solo amministratore) ---------- */
let gSel=null;
const grpList=()=>GRUPPI.map(([g])=>{const zs=ZONE.filter(z=>z.gruppo===g).sort((x,y)=>x.ord-y.ord||x.nome.localeCompare(y.nome,"it",{numeric:true}));return {g,zs,piene:zs.filter(z=>inZona(z.cod).length).length}});
function gruppi(){if(!P.adm())return;const L=grpList();if(gSel&&!L.some(x=>x.g===gSel))gSel=null;
 $("cntG").textContent=`${L.length} gruppi · ${ZONE.length} zone`;
 $("grps").innerHTML=L.map((x,i)=>`<tr class="cl" data-g="${esc(x.g)}" aria-current="${x.g===gSel}"><td style="white-space:nowrap"><button class="sm ord" data-gu="${i}" ${i?"":"disabled"} aria-label="Sposta su">▲</button><button class="sm ord" data-gd="${i}" ${i<L.length-1?"":"disabled"} aria-label="Sposta giù">▼</button></td><td><b>${esc(x.g)}</b></td><td class="num">${x.zs.length}</td><td class="num">${x.piene}</td></tr>`).join("")||`<tr><td colspan="4" class="note">Nessun gruppo.</td></tr>`;
 grpForm()}
function grpForm(){const el=$("gF"),L=grpList(),x=L.find(y=>y.g===gSel);
 if(!x){el.innerHTML=`<h2 style="font-size:20px">Gruppi delle zone</h2><p class="note">I gruppi ordinano le zone nella linguetta Zone e nei menu «Posizione». Usa ▲ ▼ per cambiare l'ordine; tocca un gruppo per rinominarlo, unirlo a un altro o eliminarlo. I gruppi nuovi si creano da «+ Zona» o da «Modifica» di una zona.</p>`;return}
 const altri=L.map(y=>y.g).filter(g=>g!==gSel),tiv=x.zs.some(z=>z.cod==="TIVOLI");
 el.innerHTML=`<h2 style="font-size:26px">${esc(gSel)}</h2><p class="note" style="margin:4px 0 0">${x.zs.length} ${x.zs.length===1?"zona":"zone"} · ${x.piene} con merce${tiv?" · contiene la sede di Tivoli (usata per gli arrivi a Tivoli)":""}</p>
 <div class="btnrow" style="margin:10px 0;flex-wrap:wrap">${x.zs.map(z=>`<button class="sm" data-gz="${esc(z.cod)}">${esc(z.nome)}${inZona(z.cod).length?` · ${inZona(z.cod).length}`:""}</button>`).join("")}</div>
 <h3 style="margin:16px 0 0">Rinomina</h3>
 <label for="gN">Nuovo nome</label><input id="gN" value="${esc(gSel)}" autocomplete="off">
 <p class="note" id="gW" style="margin:4px 0 0"></p><p class="err" id="gE"></p>
 <button class="go" id="gOk">Rinomina</button>
 ${altri.length?`<h3 style="margin:22px 0 0;color:var(--sca)">Elimina gruppo</h3>
 <label for="gD">${x.zs.length===1?"La sua zona passa":`Le sue ${x.zs.length} zone passano`} al gruppo</label><select id="gD">${altri.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("")}</select>
 <button class="go alt" id="gDel" style="border-color:var(--sca);color:var(--sca)">Elimina «${esc(gSel)}»</button><div id="gDelBox"></div>`:""}
 <p class="note" style="margin-top:10px">Le zone e la merce non si toccano: cambia solo il raggruppamento. Ogni operazione resta nel registro.</p>`}
function gWarn(){const v=$("gN").value.trim().replace(/\s+/g," "),ex=grpList().find(y=>y.g!==gSel&&y.g.toLowerCase()===v.toLowerCase());$("gW").textContent=ex?`Esiste già «${ex.g}»: i due gruppi verranno uniti.`:"";$("gOk").textContent=ex?"Unisci":"Rinomina"}
async function gRpc(fn,args,msg,next){try{const{error}=await sb.rpc(fn,args);if(error)throw error;toast(msg);if(next!==undefined)gSel=next;await loadAll();return true}catch(e){toast("Non salvato: "+errMsg(e));return false}}
async function gRinomina(){let v=$("gN").value.trim().replace(/\s+/g," ");if(!v){$("gE").textContent="Scrivi il nuovo nome.";return}
 const ex=grpList().find(y=>y.g!==gSel&&y.g.toLowerCase()===v.toLowerCase());if(ex)v=ex.g;if(v===gSel)return;$("gOk").disabled=true;
 if(!await gRpc("op_gruppo_rinomina",{p_old:gSel,p_new:v,p_elimina:false},`${ex?"Unito a":"Rinominato in"} ${v}`,v))$("gOk").disabled=false}
function gElimina(){const d=$("gD").value;$("gDelBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare il gruppo «${esc(gSel)}»?</b><p class="note" style="margin:6px 0">Le sue zone passeranno a «${esc(d)}». Nessuna zona e nessuna giacenza viene cancellata.</p><div class="btnrow"><button class="sm" id="gDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="gDelNo">Annulla</button></div></div>`}
async function gSposta(i,d){const L=grpList().map(x=>x.g),j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];await gRpc("op_gruppi_ordina",{p_gruppi:L},"Ordine dei gruppi salvato")}

/* ---------- fornitori ---------- */
const ordForn=f=>ORDS.filter(o=>String(o.fornitore||"").trim().toUpperCase()===f.nome.toUpperCase());
function forns(){const qq=$("qf").value.trim().toLowerCase();$("newF").hidden=!P.adm();
 const r=FORN.filter(f=>!qq||[f.nome,f.contatto,f.email,f.note,...FM.filter(x=>x.forn===f.id).map(x=>x.mat+" "+(matOf(x.mat)?.nome||""))].join(" ").toLowerCase().includes(qq));
 $("cntF").textContent=`${FORN.length} fornitori`;
 $("forns").innerHTML=r.map(f=>{const nm=FM.filter(x=>x.forn===f.id).length,no=ordForn(f).length;return `<tr class="cl" data-fo="${f.id}" aria-current="${f.id===fSel}"><td><b>${esc(f.nome)}</b>${f.contatto?`<br><span class="note">${esc(f.contatto)}</span>`:""}</td><td class="num">${nm}</td><td class="num">${FA.filter(x=>x.forn===f.id).length}</td><td class="num">${no||""}</td>${P.adm()?`<td style="text-align:right"><button class="sm" data-fdel="${f.id}" style="border-color:var(--sca);color:var(--sca)">Elimina</button></td>`:""}</tr>`}).join("")||`<tr><td colspan="5" class="note">${FORN.length?"Nessun fornitore trovato.":"Nessun fornitore ancora."}</td></tr>`;
 fornForm()}
function fornForm(){const el=$("fF"),f=FORN.find(x=>x.id===fSel);
 if(fSel==="__new"&&P.adm()){el.innerHTML=`<h2 style="font-size:20px">Nuovo fornitore</h2><p class="note" style="margin:4px 0 0">Resterà registrato chi lo ha aggiunto e quando.</p>${fornCampi({})}<p class="err" id="fE"></p><button class="go" id="fOk">Aggiungi fornitore</button><button class="go alt" id="fNo">Annulla</button>`;$("fN").focus();return}
 if(!f){el.innerHTML=`<h2 style="font-size:20px">Fornitori</h2><p class="note">Tocca un fornitore per vedere i materiali che ci fornisce e gli ordini in arrivo.${P.adm()?" Con «+ Fornitore» ne aggiungi uno nuovo.":""}</p>`;return}
 const mats_=FM.filter(x=>x.forn===f.id).map(x=>matOf(x.mat)||{cod:x.mat}).sort((x,y)=>String(x.cod).localeCompare(String(y.cod),"it",{numeric:true}));
 const gia=new Set(mats_.map(m=>m.cod)),ords=ordForn(f);
 const sugg=[...new Set(ords.map(o=>ARTS.find(a=>a.id===o.art)?.mat).filter(c=>c&&!gia.has(c)))];
 const oggi=isoOggi();
 el.innerHTML=`<h2 style="font-size:26px">${esc(f.nome)}</h2>
 <p class="note" style="margin:4px 0 0">Aggiunto da ${esc(f.creato_chi||"—")}${f.creato_il?" il "+when(f.creato_il):""}${f.mod_il?` · modificato da ${esc(f.mod_chi||"—")} il ${when(f.mod_il)}`:""}</p>
 <h3 style="margin:16px 0 6px">Materiali che ci fornisce (${mats_.length})</h3>
 ${mats_.length?`<table class="stack mt"><tbody>${mats_.map(m=>`<tr><td>${m.foto?`<img class="mth" src="${esc(fotoUrl(m.foto))}" alt="" loading="lazy">`:`<span class="mth no"></span>`}</td><td><button class="matlink" data-gomat="${esc(m.cod)}"><b>${esc(m.cod)}</b></button></td><td>${esc(m.nome||"")}</td><td class="num">${ARTS.filter(a=>a.mat===m.cod).length} art.</td><td style="text-align:right"><button class="sm" data-fmx="${esc(m.cod)}" aria-label="Scollega ${esc(m.cod)}">Togli</button></td></tr>`).join("")}</tbody></table>`:`<p class="note">Nessun materiale collegato.</p>`}
 ${sugg.length?`<p class="note" style="margin:8px 0 4px">Dagli ordini in arrivo risultano anche:</p><div class="btnrow" style="flex-wrap:wrap">${sugg.map(c=>`<button class="sm" data-fma="${esc(c)}">+ ${esc(c)}${matOf(c)?.nome?" — "+esc(matOf(c).nome):""}</button>`).join("")}</div>`:""}
 <div class="row2" style="margin-top:8px;align-items:end"><div><label for="fmS">Collega un materiale</label><select id="fmS"><option value="">— scegli —</option>${MATS.filter(m=>!gia.has(m.cod)).map(m=>`<option value="${esc(m.cod)}">${esc(m.cod)}${m.nome?" — "+esc(m.nome):""}</option>`).join("")}</select></div><div><button class="sm" id="fmAdd" style="min-height:44px;width:100%">Collega materiale</button></div></div>
 ${(()=>{const as=FA.filter(x=>x.forn===f.id).map(x=>ARTS.find(a=>a.id===x.art)).filter(Boolean).sort((x,y)=>String(x.n).localeCompare(String(y.n),"it"));
  return `<h3 style="margin:18px 0 6px">Articoli che ci fornisce (${as.length})</h3>${as.length?`<table class="stack mt"><tbody>${as.map(a=>`<tr><td><button class="matlink" data-fart="${esc(a.id)}"><b>${esc(a.n)}</b></button><br><span class="note">${esc([a.cod,a.mat,form(a)].filter(Boolean).join(" · "))}</span></td><td style="text-align:right"><button class="sm" data-fx="a|${esc(a.id)}|${f.id}">Togli</button></td></tr>`).join("")}</tbody></table>`:""}<p class="note" style="margin:4px 0 0">Per collegare un articolo: aprilo e usa «collega un fornitore» nella scheda.</p>`})()}
 <h3 style="margin:18px 0 6px">Ordini in arrivo (${ords.length})</h3>
 ${ords.length?`<table class="stack"><thead><tr><th>Arrivo previsto</th><th>Articolo</th><th>Arriva a</th><th class="num">Quantità</th></tr></thead><tbody>${ords.sort((x,y)=>String(x.data_prevista).localeCompare(String(y.data_prevista))).map(o=>{const a=ARTS.find(x=>x.id===o.art);return a?`<tr class="cl" data-fart="${esc(a.id)}"><td class="${o.data_prevista&&o.data_prevista<oggi?"late":""}">${esc(dtL(o.data_prevista))}</td><td><b>${esc(a.n)}</b><br><span class="note">${esc([a.cod,a.mat,o.rif].filter(Boolean).join(" · "))}</span></td><td>${o.magazzino?MAG[o.magazzino]:"—"}</td><td class="num">${fmt(o.q)} ${esc(umL(a.um))}</td></tr>`:""}).join("")}</tbody></table>`:`<p class="note">Nessun ordine aperto con questo fornitore.</p>`}
 <h3 style="margin:18px 0 0">Dati del fornitore</h3>${fornCampi(f)}<p class="err" id="fE"></p>
 <button class="go" id="fOk">Salva dati</button>${P.adm()?'<button class="go alt" id="fDel" style="border-color:var(--sca);color:var(--sca)">Elimina fornitore</button><div id="fDelBox"></div>':""}`}
const fornCampi=f=>`<label for="fN">Nome</label><input id="fN" value="${esc(f.nome||"")}" placeholder="es. CEMAR" ${f.id&&!P.adm()?"readonly":""}>${f.id&&!P.adm()?'<p class="note" style="margin:4px 0 0">Solo l\'amministratore può cambiare il nome.</p>':""}
 <div class="row2"><div><label for="fCo">Referente</label><input id="fCo" value="${esc(f.contatto||"")}" placeholder="es. Mario Bianchi"></div><div><label for="fTe">Telefono</label><input id="fTe" type="tel" value="${esc(f.telefono||"")}"></div></div>
 <label for="fEm">Email</label><input id="fEm" type="email" value="${esc(f.email||"")}">
 <label for="fNt">Note</label><input id="fNt" value="${esc(f.note||"")}" placeholder="condizioni, tempi di consegna…">`;
async function saveForn(){const E=$("fE");E.textContent="";const f=FORN.find(x=>x.id===fSel);
 const v={nome:$("fN").value.trim().replace(/\s+/g," "),contatto:$("fCo").value.trim()||null,telefono:$("fTe").value.trim()||null,email:$("fEm").value.trim()||null,note:$("fNt").value.trim()||null};
 if(!v.nome){E.textContent="Il nome è obbligatorio.";return}
 if(FORN.some(x=>x.id!==f?.id&&x.nome.toUpperCase()===v.nome.toUpperCase())){E.textContent="Esiste già un fornitore con questo nome.";return}
 const b=$("fOk");b.disabled=true;
 try{if(!f){const{data,error}=await sb.from("fornitori").insert(v).select("id");if(error)throw error;fSel=data?.[0]?.id??null;toast(`Fornitore ${v.nome} aggiunto`)}
  else{if(!P.adm())delete v.nome;if(Object.keys(v).every(k=>(v[k]??null)===(f[k]??null))){b.disabled=false;return}
   const{error}=await sb.from("fornitori").update(v).eq("id",f.id);if(error)throw error;toast("Dati salvati")}
  await loadAll()}
 catch(e){E.textContent="Non salvato: "+errMsg(e);b.disabled=false}}
async function fornMat(cod,add){const f=FORN.find(x=>x.id===fSel);if(!f||!cod)return;
 try{const{error}=add?await sb.from("fornitore_materiali").insert({forn:f.id,mat:cod}):await sb.from("fornitore_materiali").delete().eq("forn",f.id).eq("mat",cod);if(error)throw error;
  toast(add?`${cod} collegato a ${f.nome}`:`${cod} tolto da ${f.nome}`);await loadAll()}
 catch(e){toast("Non salvato: "+errMsg(e))}}
function eliminaForn(){const f=FORN.find(x=>x.id===fSel);if(!f||!P.adm())return;const no=ordForn(f).length,nm=FM.filter(x=>x.forn===f.id).length;
 $("fDelBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare il fornitore ${esc(f.nome)}?</b>
 ${nm?`<p class="note" style="margin:6px 0">Verranno scollegati ${nm} materiali.</p>`:""}${no?`<p class="err" style="margin:6px 0">Ha ${no} ${no===1?"ordine aperto":"ordini aperti"}: restano in arrivo con il suo nome, ma non potrai fare nuovi ordini a questo fornitore.</p>`:""}
 <p class="note" style="margin:6px 0">L'eliminazione non si può annullare; nel registro resta chi l'ha fatta.</p>
 <div class="btnrow"><button class="sm" id="fDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="fDelNo">Annulla</button></div></div>`}
async function eliminaFornOk(){const f=FORN.find(x=>x.id===fSel);if(!f||!P.adm())return;$("fDelOk").disabled=true;
 try{const{data,error}=await sb.from("fornitori").delete().eq("id",f.id).select("id");if(error)throw error;if(!data?.length)throw new Error("eliminazione non consentita");
  toast(`Fornitore ${f.nome} eliminato`);fSel=null;await loadAll()}
 catch(e){toast("Non eliminato: "+errMsg(e));$("fDelOk").disabled=false}}
let mcTip=null,mcFor=null;
function matArts(m){if(mcFor!==m.cod){mcFor=m.cod;mcTip=null}const tip=mcTip??mTip;const tutti=artsDiMat(m),r=tutti.filter(a=>(!matDisp||disp(a)>0)&&(!tip||(tip==="!"?!a.tip:a.tip===tip))).sort((x,y)=>String(x.tip).localeCompare(String(y.tip),"it")||String(x.n).localeCompare(String(y.n),"it"));
 return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:16px 0 6px"><h3 style="margin:0">Articoli con questo materiale (${matDisp||tip?r.length+" di "+tutti.length:tutti.length})</h3><div class="chips" style="padding:0"><button class="dchip" data-md="1" aria-pressed="${matDisp}">Disponibile</button></div></div>${(()=>{const c=new Map();tutti.filter(a=>!matDisp||disp(a)>0).forEach(a=>{const k=a.tip||"!";c.set(k,(c.get(k)||0)+1)});if(c.size<2&&!tip)return"";const ks=[...c.keys()].sort((x,y)=>x==="!"?1:y==="!"?-1:x.localeCompare(y,"it"));
  return `<div class="chips mctip" style="padding:0 0 8px;flex-wrap:wrap;overflow:visible">${[["",[...c.values()].reduce((x,y)=>x+y,0)],...ks.map(k=>[k,c.get(k)])].map(([k,n])=>`<button aria-pressed="${(tip||"")===k}" data-mct="${esc(k)}">${k===""?"Tutte":k==="!"?"Senza tipologia":esc(k)} <span class="note">${n}</span></button>`).join("")}</div>`})()}${r.length?`<ul class="list">${(()=>{let prev;return r.map(a=>{const h=!tip&&a.tip!==prev?`<li class="grp">${esc(a.tip||"Senza tipologia")} <span class="note">${r.filter(x=>x.tip===a.tip).length}</span></li>`:"";prev=a.tip;return h+`<li><button class="it${a.foto?" wf":""}" data-ma="${esc(a.id)}">${a.foto?`<img src="${esc(a.fotoU)}" alt="" loading="lazy">`:""}<span><span class="n">${esc(a.n)}</span><br><span class="m">${esc([a.cod&&a.cod!==a.n?a.cod:"",a.tip,form(a),a.fin].filter(Boolean).join(" · "))}</span></span><span class="q">${fmt(P.staff()?fis(a):disp(a))} ${esc(umL(a.um))}<small>${P.staff()?"disp. "+fmt(disp(a)):"disponibile"}</small></span></button></li>`}).join("")})()}</ul>`:`<p class="note">${matDisp&&tutti.length?"Nessun articolo disponibile con questo materiale.":"Nessun articolo usa ancora questo materiale."}</p>`}`}
function matForm(){const m=MATS.find(x=>x.cod===matSel);
 if(!P.staff()){$("matF").innerHTML=m?matFoto(m)+varBox(m)+matArts(m):`<h2 style="font-size:20px">Materiali</h2><p class="note">Tocca un materiale per vederne la foto e gli articoli.</p>`;return}
 const na=m?ARTS.filter(a=>a.mat===m.cod).length:0;
 $("matF").innerHTML=`<h2 style="font-size:20px">${m?"Modifica materiale":"Nuovo materiale"}</h2>
 ${m?`<p class="note" style="margin:4px 0 0">Aggiunto da ${esc(m.creato_chi||"Importazione")}${m.creato_il?" il "+when(m.creato_il):""}${m.mod_il?` · modificato da ${esc(m.mod_chi||"—")} il ${when(m.mod_il)}`:""}${m.cod_prec?` · codice precedente ${esc(m.cod_prec)}`:""}</p>`:`<p class="note" style="margin:4px 0 0">Resterà registrato chi lo ha aggiunto e quando.</p>`}
 <label for="mC">Codice</label><input id="mC" value="${esc(m?.cod||"")}" placeholder="es. PDR151" ${m&&!P.code()?"readonly":""}>
 ${m?(P.code()?`<p class="note" style="margin:4px 0 0">Se cambi il codice, si aggiorna da solo anche sui ${na} articoli che usano questo materiale.</p>`:`<p class="note" style="margin:4px 0 0">Solo l'amministratore può cambiare il codice.</p>`):""}
 <label for="mN">Nome</label><input id="mN" value="${esc(m?.nome||"")}" placeholder="es. Travertino Silver">
 <label for="mFa">Famiglia</label><select id="mFa">${[["","— da indicare —"],...FAMIGLIE.map(f=>[f,FAM_L[f]])].map(([k,l])=>`<option value="${k}" ${(m?.famiglia||"")===k?"selected":""}>${esc(l)}</option>`).join("")}</select>
 ${visForm(m,"m",!m)}
 <label for="mO">Note</label><input id="mO" value="${esc(m?.note||"")}" placeholder="provenienza, fornitore…">
 <label for="mL">Link al sito (facoltativo)</label><input id="mL" type="url" inputmode="url" value="${esc(m?.link||"")}" placeholder="https://www.pietredirapolano.com/…">
 <label for="mA">Album Google Foto (facoltativo)</label><input id="mA" type="url" inputmode="url" value="${esc(m?.album||"")}" placeholder="https://photos.app.goo.gl/…">
 <p class="note" style="margin:4px 0 0">In Google Foto: apri l'album → Condividi → Crea link, poi incollalo qui.</p>
 <p class="err" id="mE"></p>
 <button class="go" id="mOk">${m?"Salva materiale":"Aggiungi materiale"}</button>${m?'<button class="go alt" id="mNo">Nuovo materiale</button>':""}${m&&P.adm()?'<button class="go alt" id="mDel" style="border-color:var(--sca);color:var(--sca)">Elimina materiale</button><div id="mDelBox"></div>':""}${m?fornLinks("m",m.cod,"Fornitori del materiale")+matArts(m):""}`;
 if(m)$("matF").insertAdjacentHTML("afterbegin",`<div id="mBox"></div>`+matFoto(m)+varBox(m))}
/* nuova sigla di scelta direttamente dai menu (solo amministratore) */
document.addEventListener("change",e=>{const s=e.target;if(s.tagName!=="SELECT"||s.value!=="__nsc")return;s.value="";if(document.getElementById("nscBox"))return;
 s.insertAdjacentHTML("afterend",`<div id="nscBox" class="nscbox"><div class="row2"><div><label for="nscS">Sigla</label><input id="nscS" maxlength="4" placeholder="es. EX" style="text-transform:uppercase"></div><div><label for="nscN">Nome</label><input id="nscN" placeholder="es. Extra"></div></div><label for="nscD">Descrizione (facoltativa)</label><input id="nscD" placeholder="es. Scelta superiore alla Premium"><p class="err" id="nscE"></p><div class="btns2"><button type="button" class="go" id="nscOk">Aggiungi scelta</button><button type="button" class="go alt" id="nscNo">Annulla</button></div></div>`);
 $("nscBox").dataset.sel=s.id;$("nscS").focus()},true);
document.addEventListener("click",async e=>{if(e.target.closest("#nscNo")){$("nscBox")?.remove();return}if(!e.target.closest("#nscOk"))return;
 const sig=$("nscS").value.trim().toUpperCase(),nome=$("nscN").value.trim(),descr=$("nscD").value.trim(),E=$("nscE"),selId=$("nscBox").dataset.sel;
 if(!/^[A-Z0-9]{1,4}$/.test(sig)){E.textContent="Sigla: da 1 a 4 lettere o cifre.";return}if(!nome){E.textContent="Scrivi il nome della scelta.";return}
 if(CD("scelta").some(c=>c.sig===sig)){E.textContent="La sigla "+sig+" esiste già.";return}
 const ord=Math.max(0,...CD("scelta").map(c=>+c.ord||0))+1;
 const{error}=await sb.from("codifiche").insert({tipo:"scelta",sig,nome,descr,ord,mod_chi:MYNAME,mod_il:new Date().toISOString()});if(error){E.textContent=errMsg(e=error);return}
 COD.push({tipo:"scelta",sig,nome,descr,ord,attiva:true});toast("Scelta "+sig+" aggiunta");
 const sel=$(selId),box=$("nscBox");if(sel){sel.querySelector('option[value="__nsc"]')?.insertAdjacentHTML("beforebegin",`<option value="${esc(sig)}">${esc(sig)} — ${esc(nome)}</option>`);sel.value=sig;sel.dispatchEvent(new Event("change",{bubbles:true}));sel.dispatchEvent(new Event("input",{bubbles:true}))}box?.remove()});

/* varianti del materiale: elenco con foto, sigla, nome, note, fornitore; sigla e nuove varianti solo all'amministratore */
function varBox(m){const vs=varDi(m.cod),adm=P.adm();if(!vs.length&&!adm)return"";
 return `<div class="varbox"><h3 style="margin:16px 0 4px">Varianti di ${esc(m.cod)} (${vs.length})</h3><p class="note" style="margin:0 0 8px">Scelta, cava, lotto…: la sigla entra nel codice articolo dopo il materiale, es. ${esc(m.cod)}-<b>PR</b>-1624-MO.</p>
 ${vs.map(v=>varCard(m,v)).join("")}${adm?`<details class="vnew"><summary>+ Nuova variante di ${esc(m.cod)}</summary><div data-vform="">${varFormH(m,null)}</div></details>`:""}</div>`}
function varCard(m,v){const n=ARTS.filter(a=>a.mat===m.cod&&a.scelta===v.sig).length,f=v.forn&&FORN.find(x=>x.id===v.forn);
 return `<div class="varc" id="var-${esc(v.sig)}"><div class="varph">${v.foto?`<img src="${esc(fotoUrl(v.foto))}" alt="Foto della variante ${esc(v.sig)}" loading="lazy" data-vimg>`:`<span>Nessuna foto</span>`}</div>
 <div class="vari"><div class="varh"><span class="codbox vsig">${esc(v.sig)}</span> <b>${esc(v.nome||"")}</b></div>${v.note&&P.staff()?`<p class="note" style="margin:4px 0">${esc(v.note)}</p>`:""}${f&&P.staff()?`<p class="note" style="margin:2px 0">Fornitore: <button class="matlink" data-gof="${f.id}">${esc(f.nome)}</button></p>`:""}<p class="note" style="margin:2px 0">${n} ${n===1?"articolo":"articoli"}</p>
 ${P.staff()?`<div class="btnrow vbtn"><button class="sm" data-vedit="${esc(v.sig)}">Modifica</button><label class="sm fb">🖼 Foto<input type="file" accept="image/*" hidden data-vup="${esc(v.sig)}"></label></div>`:""}<div data-vform="${esc(v.sig)}"></div></div></div>`}
function varFormH(m,v){const adm=P.adm(),n=v?ARTS.filter(a=>a.mat===m.cod&&a.scelta===v.sig).length:0;
 return `<div class="row2"><div><label>Sigla</label><input data-vf="sig" maxlength="4" value="${esc(v?.sig||"")}" ${adm?"":"readonly"} placeholder="es. PR, C2, L26" style="text-transform:uppercase" autocomplete="off"></div><div><label>Nome</label><input data-vf="nome" value="${esc(v?.nome||"")}" placeholder="es. Premium, Cava Nord, Lotto 03/2026"></div></div>
 <label>Note</label><input data-vf="note" value="${esc(v?.note||"")}" placeholder="cava, caratteristiche, differenze dal materiale base…">
 <label>Fornitore</label><select data-vf="forn"><option value="">— nessuno —</option>${FORN.map(f=>`<option value="${f.id}" ${v?.forn===f.id?"selected":""}>${esc(f.nome)}</option>`).join("")}</select>
 <p class="note" style="margin:4px 0">${!adm?"Solo l'amministratore può cambiare la sigla.":v&&n?`Se cambi la sigla, si aggiornano anche la variante e il codice dei ${n} articoli che la usano.`:"Sigla: da 1 a 4 lettere o cifre."}</p>
 <p class="err" data-vf="err"></p><div class="btnrow vbtn"><button class="sm" data-vsave="${esc(v?.sig||"")}">${v?"Salva variante":"Crea variante"}</button>${v?`<button class="sm" data-vno>Annulla</button>`:""}${v&&adm?`<button class="sm" data-vdel="${esc(v.sig)}" style="border-color:var(--sca);color:var(--sca)">Elimina</button>`:""}</div><div data-vdelbox></div>`}
async function varSave(btn){const m=MATS.find(x=>x.cod===matSel);if(!m)return;const box=btn.closest("[data-vform]"),g=k=>box.querySelector(`[data-vf="${k}"]`),E=g("err");E.textContent="";
 const old=btn.dataset.vsave,sig=g("sig").value.trim().toUpperCase(),nome=g("nome").value.trim(),note=g("note").value.trim()||null,forn=g("forn").value?+g("forn").value:null;
 if(!/^[A-Z0-9]{1,4}$/.test(sig)){E.textContent="Sigla: da 1 a 4 lettere o cifre.";return}if(!nome){E.textContent="Scrivi il nome della variante.";return}
 if(sig!==old&&varOf(m.cod,sig)){E.textContent=`La sigla ${sig} esiste già per ${m.cod}.`;return}
 btn.disabled=true;
 try{if(!old){const{error}=await sb.from("materiali_varianti").insert({mat:m.cod,sig,nome,note,forn,creato_chi:MYNAME});if(error)throw error;toast(`Variante ${m.cod} ${sig} creata`)}
  else{if(sig!==old){const{data,error}=await sb.rpc("variante_rinomina",{p_mat:m.cod,p_old:old,p_new:sig});if(error)throw error;toast(`Sigla cambiata in ${sig}`+(data?` · ${data} articol${data===1?"o aggiornato":"i aggiornati"}`:""))}
   const{error}=await sb.from("materiali_varianti").update({nome,note,forn,mod_chi:MYNAME,mod_il:new Date().toISOString()}).eq("mat",m.cod).eq("sig",sig);if(error)throw error;if(sig===old)toast("Variante salvata")}
  await loadAll();matForm()}
 catch(e){E.textContent="Non salvato: "+errMsg(e);btn.disabled=false}}
async function varDel(sig,ok){const m=MATS.find(x=>x.cod===matSel);if(!m||!P.adm())return;const box=document.querySelector(`[data-vform="${CSS.escape(sig)}"] [data-vdelbox]`),n=ARTS.filter(a=>a.mat===m.cod&&a.scelta===sig).length;
 if(n){box.innerHTML=`<p class="err" style="margin:6px 0">${n} articol${n===1?"o usa":"i usano"} questa variante: prima cambiagli la variante, oppure cambia qui la sigla.</p>`;return}
 if(!ok){box.innerHTML=`<p style="margin:6px 0"><b>Eliminare la variante ${esc(sig)}?</b> <button class="sm" data-vdelok="${esc(sig)}" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button></p>`;return}
 try{const v=varOf(m.cod,sig);const{data,error}=await sb.from("materiali_varianti").delete().eq("mat",m.cod).eq("sig",sig).select("sig");if(error)throw error;if(!data?.length)throw new Error("eliminazione non consentita");
  if(v?.foto&&!/^https?:/.test(v.foto))await sb.storage.from("foto").remove([v.foto]).catch(()=>{});toast(`Variante ${sig} eliminata`);await loadAll();matForm()}
 catch(e){box.innerHTML=`<p class="err">Non eliminata: ${esc(errMsg(e))}</p>`}}
async function varFoto(sig,file){const m=MATS.find(x=>x.cod===matSel);if(!m||!file||!P.staff())return;
 try{const b=await shrink(file);const path=`materiali/${m.cod.replace(/[^A-Za-z0-9_-]+/g,"_")}/var_${sig}_${Date.now()}.jpg`;
  const{error}=await sb.storage.from("foto").upload(path,b,{contentType:"image/jpeg",upsert:false});if(error)throw error;
  const old=varOf(m.cod,sig)?.foto;const r=await sb.from("materiali_varianti").update({foto:path,foto_chi:MYNAME,foto_il:new Date().toISOString()}).eq("mat",m.cod).eq("sig",sig);if(r.error)throw r.error;
  if(old&&!/^https?:/.test(old))await sb.storage.from("foto").remove([old]).catch(()=>{});toast("Foto della variante salvata");await loadAll();matForm()}
 catch(e){toast("Foto non salvata: "+errMsg(e))}}
async function saveMat(){if(!P.staff())return;const E=$("mE");E.textContent="";const m=MATS.find(x=>x.cod===matSel);
 const cod=$("mC").value.trim().toUpperCase(),nome=$("mN").value.trim(),note=$("mO").value.trim(),link=normLink($("mL").value),album=normLink($("mA").value),famiglia=$("mFa").value||null,vis=visLeggi("m");
 if(!cod){E.textContent="Il codice è obbligatorio.";return}
 if(link&&!linkOk(link)){E.textContent="Il link al sito non è valido.";return}
 if(album&&!linkOk(album)){E.textContent="Il link dell'album non è valido.";return}
 const b=$("mOk");b.disabled=true;
 try{if(!m){if(matOf(cod)){E.textContent="Questo codice esiste già.";return}
   const{error}=await sb.from("materiali").insert({cod,nome,note,link,album,famiglia,vis});if(error)throw error;toast("Materiale "+cod+" aggiunto");matSel=null}
  else{if(cod!==m.cod&&!P.code()){E.textContent="Solo l'amministratore può cambiare il codice.";return}
   if(cod!==m.cod&&matOf(cod)){E.textContent="Questo codice è già usato da un altro materiale.";return}
   if(cod===m.cod&&nome===(m.nome||"")&&note===(m.note||"")&&(link||null)===(m.link||null)&&(album||null)===(m.album||null)&&famiglia===(m.famiglia||null)&&vis.join()===visOf(m).join())return;
   const{error}=await sb.from("materiali").update({cod,nome,note,link,album,famiglia,vis}).eq("cod",m.cod);if(error)throw error;
   toast(cod!==m.cod?`Codice cambiato in ${cod}`:"Materiale salvato");matSel=cod}
  await loadAll()}
 catch(e){E.textContent="Non salvato: "+errMsg(e)}finally{if($("mOk"))$("mOk").disabled=false}}

async function upFotoMat(file){if(!P.staff())return;const m=MATS.find(x=>x.cod===matSel);if(!m||!file)return;
 const box=document.querySelector("#matF .ph");if(box)box.innerHTML="<span>Caricamento…</span>";
 try{const b=await shrink(file);const path=`materiali/${m.cod.replace(/[^A-Za-z0-9_-]+/g,"_")}/${Date.now()}.jpg`;
  const{error}=await sb.storage.from("foto").upload(path,b,{contentType:"image/jpeg",upsert:false});if(error)throw error;
  const r=await sb.from("materiali").update({foto:path}).eq("cod",m.cod);if(r.error)throw r.error;toast("Foto salvata");await loadAll()}
 catch(e){toast("Foto non salvata: "+errMsg(e));matForm()}}
function eliminaMat(){const m=MATS.find(x=>x.cod===matSel);if(!m||!P.adm())return;const n=ARTS.filter(a=>a.mat===m.cod).length;
 $("mDelBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare il materiale ${esc(m.cod)}${m.nome?" — "+esc(m.nome):""}?</b>
 ${n?`<p class="err" style="margin:6px 0">Attenzione: ${n} articol${n===1?"o usa":"i usano"} questo materiale e ${n===1?"resterà":"resteranno"} senza materiale (giacenze e schede non cambiano).</p>`:""}
 <p class="note" style="margin:6px 0">L'eliminazione non si può annullare; nel registro resta chi l'ha fatta.</p>
 <div class="btnrow"><button class="sm" id="mDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="mDelNo">Annulla</button></div></div>`}
async function eliminaMatOk(){const m=MATS.find(x=>x.cod===matSel);if(!m||!P.adm())return;const b=$("mDelOk");b.disabled=true;
 try{const{data,error}=await sb.from("materiali").delete().eq("cod",m.cod).select("cod");if(error)throw error;if(!data?.length)throw new Error("eliminazione non consentita");
  if(m.foto&&!/^https?:/.test(m.foto))await sb.storage.from("foto").remove([m.foto]).catch(()=>{});
  toast(`Materiale ${m.cod} eliminato`);matSel=null;await loadAll();matForm()}
 catch(e){toast("Non eliminato: "+errMsg(e));b.disabled=false}}
function rimuoviFotoMat(){$("mBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca);margin:0 0 8px"><b style="font-size:15px;font-family:inherit">Rimuovere la foto del materiale?</b><p class="note" style="margin:4px 0 8px">Non si può annullare; nel registro resta chi l'ha rimossa.</p><div class="btnrow"><button class="sm" id="mfotoOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, rimuovi</button><button class="sm" id="mfotoNo">Annulla</button></div></div>`}
async function rimuoviFotoMatOk(){const m=MATS.find(x=>x.cod===matSel);if(!m||!P.adm())return;const path=m.foto;
 try{const{error}=await sb.from("materiali").update({foto:null}).eq("cod",m.cod);if(error)throw error;if(path&&!/^https?:/.test(path))await sb.storage.from("foto").remove([path]).catch(()=>{});toast("Foto rimossa");await loadAll()}
 catch(e){toast("Non rimossa: "+errMsg(e))}}

/* ---------- zone ---------- */
let GRUPPI=[["Mostra",k=>k==="MOSTRA"],["Scaffalature H",k=>/^H(\d|_)/.test(k)],["Hangar casse",k=>k.startsWith("HANGAR")],["Logge",k=>k.startsWith("LOGGIA")],["Esterno e altro",k=>["CAPANNO_ATTREZZI","PIAZZALE"].includes(k)],["Altre zone",k=>k==="A"],["Sede Tivoli",k=>k==="TIVOLI"]];
/* zone dal database (tabella zone): ordine per gruppo, poi ord */
function setZone(z){if(!z?.length)return;ZONE=z;const go=new Map();z.forEach(x=>{if(!go.has(x.gruppo)||x.ord<go.get(x.gruppo))go.set(x.gruppo,x.ord)});
 const s=z.slice().sort((x,y)=>go.get(x.gruppo)-go.get(y.gruppo)||x.ord-y.ord||x.nome.localeCompare(y.nome,"it",{numeric:true}));
 const zm=Object.fromEntries(z.map(x=>[x.cod,x]));const lab=(c,n=0)=>{const x=zm[c];if(!x)return c;return x.tipo!=="zona"&&x.dentro&&n<12?x.nome+" · "+lab(x.dentro,n+1):x.nome};
 PL=Object.fromEntries(z.map(x=>[x.cod,lab(x.cod)]));
 POS=s.filter(x=>x.tipo==="zona"||x.dentro).map(x=>[x.cod,PL[x.cod]]);const gk=Object.fromEntries(s.map(x=>[x.cod,x.gruppo]));
 GRUPPI=[...go.keys()].sort((x,y)=>go.get(x)-go.get(y)).map(g=>[g,k=>gk[k]===g]);
 if(zSel&&!PL[zSel])zSel=null}
const codZona=n=>n.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_+|_+$/g,"");
function nuovaZona(){if(!P.adm())return;const gr=[...new Set(ZONE.map(z=>z.gruppo))];
 $("zNew").innerHTML=`<div class="prev" style="margin:8px 0 12px"><b style="font-size:16px;font-family:inherit">Nuova zona di stoccaggio</b>
 <label for="zN">Nome</label><input id="zN" placeholder="es. H19, LOGGIA#13, CASSONE 4" autocomplete="off">
 ${selNew("zG","Gruppo",gr,ZONE.find(z=>z.cod===zSel)?.gruppo||"","Nuovo gruppo").replace('<option value="">— nessuna —</option>','')}
 <p class="err" id="zE"></p><div class="btnrow"><button class="sm" id="zOk">Crea zona</button><button class="sm" id="zNo">Annulla</button></div></div>`;$("zN").focus()}
async function nuovaZonaOk(){const nome=$("zN").value.trim().replace(/\s+/g," "),gruppo=leggiSel("zG")||"Altre zone",cod=codZona(nome),E=$("zE");
 if(!nome||!cod){E.textContent="Scrivi il nome della zona.";return}
 if(POS.some(([k,l])=>k===cod||l.toUpperCase()===nome.toUpperCase())){E.textContent="Esiste già una zona con questo nome.";return}
 const b=$("zOk");b.disabled=true;
 try{const{error}=await sb.from("zone").insert({cod,nome,gruppo});if(error)throw error;toast(`Zona ${nome} creata`);$("zNew").innerHTML="";zSel=cod;await loadAll()}
 catch(e){E.textContent="Non creata: "+errMsg(e);b.disabled=false}}
function modZona(){if(!P.adm()||!zSel)return;const z=ZONE.find(x=>x.cod===zSel)||{nome:PL[zSel],gruppo:""};const gr=[...new Set(ZONE.map(x=>x.gruppo))];$("zDelBox").innerHTML="";
 $("zModBox").innerHTML=`<div class="prev" style="margin:8px 0 12px"><b style="font-size:16px;font-family:inherit">Modifica zona</b>
 <label for="zmN">Nome</label><input id="zmN" value="${esc(z.nome)}" autocomplete="off">
 ${selNew("zmG","Gruppo",gr,z.gruppo,"Nuovo gruppo").replace('<option value="">— nessuna —</option>','')}
 <p class="note" style="margin:4px 0 0">La merce resta dov'è: cambia solo il nome mostrato, anche nello storico.</p>
 <p class="err" id="zmE"></p><div class="btnrow"><button class="sm" id="zmOk">Salva</button><button class="sm" id="zmNo">Annulla</button></div></div>`;$("zmN").focus();$("zmN").select()}
async function modZonaOk(){const z=ZONE.find(x=>x.cod===zSel);if(!z)return;const nome=$("zmN").value.trim().replace(/\s+/g," "),gruppo=leggiSel("zmG")||z.gruppo,E=$("zmE");
 if(!nome){E.textContent="Scrivi il nome della zona.";return}
 if(ZONE.some(x=>x.cod!==z.cod&&x.nome.toUpperCase()===nome.toUpperCase())){E.textContent="Esiste già una zona con questo nome.";return}
 if(nome===z.nome&&gruppo===z.gruppo){$("zModBox").innerHTML="";return}
 const b=$("zmOk");b.disabled=true;
 try{const{data,error}=await sb.from("zone").update({nome,gruppo}).eq("cod",z.cod).select("cod");if(error)throw error;if(!data?.length)throw new Error("modifica non consentita");
  toast(`Zona salvata: ${nome}`);await loadAll()}
 catch(e){E.textContent="Non salvata: "+errMsg(e);b.disabled=false}}
function eliminaZona(){if($("zModBox"))$("zModBox").innerHTML="";if(!P.adm()||!zSel)return;const n=inZona(zSel).length+casseIn(zSel).length;
 $("zDelBox").innerHTML=n?`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">La zona ${esc(PL[zSel])} non è vuota</b><p class="note" style="margin:6px 0">Ci sono ${n} ${n===1?"articolo":"articoli"} con giacenza qui. Scarica o sposta prima la merce in un'altra zona, poi potrai eliminarla.</p><button class="sm" id="zDelNo">Ok</button></div>`
 :`<div class="prev" style="border:1px solid var(--sca)"><b style="font-size:16px;font-family:inherit">Eliminare la zona ${esc(PL[zSel])}?</b><p class="note" style="margin:6px 0">Sparirà dall'elenco delle posizioni. I movimenti passati restano nello storico e nel registro resta chi l'ha eliminata.</p>
 <div class="btnrow"><button class="sm" id="zDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" id="zDelNo">Annulla</button></div></div>`}
async function eliminaZonaOk(){if(!P.adm()||!zSel)return;const k=zSel,l=PL[k],b=$("zDelOk");b.disabled=true;
 try{const{data,error}=await sb.from("zone").delete().eq("cod",k).select("cod");if(error)throw error;if(!data?.length)throw new Error("eliminazione non consentita");
  toast(`Zona ${l} eliminata`);zSel=null;$("zR").innerHTML=`<h2 style="font-size:20px">Seleziona una zona</h2>`;if(innerWidth<900)$("zL").hidden=false;await loadAll()}
 catch(e){toast("Non eliminata: "+errMsg(e));b.disabled=false}}
const inZona=k=>ARTS.filter(a=>+a.g?.[k]).map(a=>({a,q:+a.g[k]}));
function nuovoCollo(n){if(!P.staff())return;tab("Z");
 $("zNew").innerHTML=`<div class="prev" style="margin:8px 0 12px"><b style="font-size:16px;font-family:inherit">Registra un collo</b>
 <div class="row2"><div><label for="cN2">Numero dell'etichetta</label><input id="cN2" inputmode="numeric" value="${esc(n||"")}" placeholder="es. 12"></div><div><label for="cT2">Tipo</label><select id="cT2">${TIPICOLLO.map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div></div>
 <label for="cD2">Dove si trova</label><select id="cD2"><option value="">— scegli —</option><optgroup label="Zone">${ZONE.filter(x=>x.tipo==="zona").map(x=>`<option value="${esc(x.cod)}">${esc(x.nome)}</option>`).join("")}</optgroup><optgroup label="Dentro un altro collo">${ZONE.filter(x=>x.tipo!=="zona"&&x.dentro).map(x=>`<option value="${esc(x.cod)}">${esc(PL[x.cod])}</option>`).join("")}</optgroup></select>
 <p class="note" style="margin:6px 0 0">Poi carichi la merce nel collo dalla scheda dell'articolo (Carico → posizione: il collo).</p>
 <p class="err" id="cE2"></p><div class="btnrow"><button class="sm" id="cOk2">Registra</button><button class="sm" id="cNo2">Annulla</button></div></div>`;$("cN2").focus()}
async function nuovoColloOk(){const n=$("cN2").value.trim(),d=$("cD2").value,E=$("cE2");if(!/^\d{1,6}$/.test(n)){E.textContent="Scrivi il numero dell'etichetta.";return}if(!d){E.textContent="Scegli dove si trova.";return}
 const c="C"+n.padStart(4,"0");if(zRow(c)){E.textContent="Il collo "+n.padStart(4,"0")+" esiste già: aprilo e usa «Sposta in».";return}
 if(await rpc("op_collo",{p_n:n,p_tipo:$("cT2").value,p_dove:d},"Collo registrato")){$("zNew").innerHTML="";zSel=c;location.hash="#/zone/"+c}}
function zones(){const qq=$("qz").value.trim().toLowerCase();$("zAdd").hidden=!P.adm();$("cAdd").hidden=!P.staff();
 $("zones").innerHTML=GRUPPI.map(([t,f])=>{const zs=POS.filter(([k,l])=>f(k)&&(!qq||l.toLowerCase().includes(qq)));if(!zs.length)return"";
  return `<h3 class="zg">${esc(t)}</h3><div class="zs">${zs.map(([k,l])=>{const n=inZona(k).length;return `<button data-z="${k}" aria-pressed="${k===zSel}" class="${n?"":"vuota"}">${esc(l)}<small>${n?n+(n===1?" articolo":" articoli"):"vuota"}</small></button>`}).join("")}</div>`}).join("")||'<p class="note">Nessuna zona trovata.</p>';
 $("cntZ").textContent=`${POS.length} zone · ${POS.filter(([k])=>inZona(k).length).length} occupate`;zona()}
function zExtra(){const z=zRow(zSel);if(!z)return"";const c=contaDi(zSel);let h="";
 if(z.tipo!=="zona"){const dent=discend(zSel).map(x=>x.cod),no=new Set([zSel,...dent]);
  h+=`<p style="margin:4px 0">${z.dentro?`Si trova in <a href="#/zone/${encodeURIComponent(z.dentro)}">${esc(PL[z.dentro]||z.dentro)}</a>`:"Non è in nessuna zona (vuoto)"}</p>`;
  const cont=[zSel,...dent].flatMap(p=>inZona(p).map(x=>({...x,p})));const kgT=cont.reduce((s,x)=>s+(kgDi(x.a,x.q)||0),0),sen=cont.filter(x=>kgDi(x.a,x.q)==null).length;
  const righe=inZona(zSel).map(({a,q})=>{const ss=imbStd(a,z.tipo);return `<li>${esc(a.n)} · <b>${fmt(q)} ${esc(umL(a.um))}</b> ${!ss.length?"":ss.some(x=>r6(x)===r6(q))?'<span class="pill ok">standard</span>':`<span class="pill">personalizzato (standard ${ss.map(x=>fmt(r6(x))).join(" o ")})</span>`}</li>`}).join("");
  if(righe||dent.length)h+=`<div class="prev" style="margin:6px 0"><b style="font-family:inherit">Contenuto</b><ul style="margin:6px 0;padding-left:18px">${righe||'<li class="note">nessun articolo sfuso</li>'}</ul>${casseIn(zSel).length?`<p style="margin:4px 0">Colli dentro: ${casseIn(zSel).map(x=>`<a href="#/zone/${encodeURIComponent(x.cod)}">${esc(x.nome)}</a>`).join(", ")}</p>`:""}${kgT?`<p class="note" style="margin:4px 0">Peso merce circa <b>${kg(kgT)} kg</b>${sen?` (senza ${sen} articoli di cui non so il peso)`:""}, imballo escluso.</p>`:""}</div>`;
  if(P.staff())h+=`<div class="row2" style="align-items:end;margin-bottom:8px"><div><label for="zSp">Spedizione (riferimento)</label><input id="zSp" value="${esc(z.sped||"")}" placeholder="vuoto = collo di magazzino"></div><button class="go alt" id="zSpOk" style="margin:0">Salva</button></div>`+`<div class="row2" style="align-items:end;margin-bottom:8px"><div><label for="zCt">Tipo</label><select id="zCt">${TIPICOLLO.map(([k,l])=>`<option value="${k}" ${k===z.tipo?"selected":""}>${l}</option>`).join("")}</select></div><button class="go alt" id="zCtOk" style="margin:0">Cambia tipo</button></div>
  <div class="row2" style="align-items:end;margin-bottom:8px"><div><label for="zCs">Sposta in</label><select id="zCs"><option value="">— scegli —</option><optgroup label="Zone">${ZONE.filter(x=>x.tipo==="zona").map(x=>`<option value="${esc(x.cod)}">${esc(x.nome)}</option>`).join("")}</optgroup><optgroup label="Dentro un altro collo">${ZONE.filter(x=>x.tipo!=="zona"&&x.dentro&&!no.has(x.cod)).map(x=>`<option value="${esc(x.cod)}">${esc(PL[x.cod])}</option>`).join("")}</optgroup></select></div><button class="go" id="zCsOk" style="margin:0">Sposta</button></div>`}
 else{const cs=casseIn(zSel);if(c)h+=`<p class="note" style="margin:4px 0">${c.stato==="aperta"?`<b style="color:#C68A00">In conta</b> da ${esc(c.chi||"")}: carichi e scarichi bloccati.`:`Contata da ${esc(c.chiusa_chi||"")} il ${when(c.chiusa_il)}.`} <a href="#/inventario/${encodeURIComponent(zSel)}">Inventario</a></p>`;
  if(cs.length)h+=`<p style="margin:6px 0 2px"><b>Colli in questa zona:</b> ${cs.map(x=>`<a href="#/zone/${encodeURIComponent(x.cod)}">${esc(x.nome)}</a>`).join(", ")}</p>`}
 return h}
function zona(){if(!zSel)return;const r=inZona(zSel).sort((x,y)=>String(x.a.n).localeCompare(String(y.a.n),"it"));
 const tot={};r.forEach(({a,q:qq})=>{const u=umL(a.um);tot[u]=(tot[u]||0)+qq});
 $("zR").innerHTML=`<button class="sm back" id="zbk">← Zone</button><h2 style="font-size:24px">${esc(PL[zSel])}</h2>${zExtra()}${P.adm()?`<div class="btnrow" style="margin:6px 0">${isCollo(zSel)?"":'<button class="sm" id="zMod">Modifica</button>'}<button class="sm" id="zDel" style="border-color:var(--sca);color:var(--sca)">${isCollo(zSel)?"Elimina collo":"Elimina zona"}</button></div><div id="zModBox"></div><div id="zDelBox"></div>`:""}
 <p class="note" style="margin:4px 0 12px">${r.length?`${r.length} ${r.length===1?"articolo":"articoli"} · ${Object.entries(tot).map(([u,qq])=>fmt(qq)+" "+esc(u)).join(" · ")}`:isCollo(zSel)?"Nessun articolo sfuso in questo collo.":"Zona vuota: nessuna giacenza registrata qui."}</p>
 ${r.length?`<ul class="list">${r.map(({a,q:qq})=>`<li><button class="it${a.foto?" wf":""}" data-za="${esc(a.id)}">${a.foto?`<img src="${esc(a.fotoU)}" alt="" loading="lazy">`:""}<span><span class="n">${esc(a.n)}</span><br><span class="m">${esc([a.cod&&a.cod!==a.n?a.cod:"",a.mat,form(a),a.fin].filter(Boolean).join(" · "))}</span></span><span class="q">${fmt(qq)} ${esc(umL(a.um))}<small>in questa zona</small></span></button></li>`).join("")}</ul>`:""}`}

/* ---------- movimenti e registro ---------- */
function movs(){
 $("mov").innerHTML=MOVS.map(m=>`<tr><td>${when(m.ts)}<br><span class="note">${esc(m.chi||"")}</span></td><td><span class="k ${esc(m.t)}">${esc(TIPI[m.t]||m.t)}</span></td><td>${esc(m.n)}</td><td>${esc(PL[m.p]||"")}${m.p?`<br><span class="note">${fmt(m.prima)} → ${fmt(m.dopo)}</span>`:""}</td><td class="num">${fmt(m.q)} ${esc(umL(m.um))}</td><td>${esc([m.v,m.c,m.dt?"arrivo previsto "+dtL(m.dt):"",m.nota].filter(Boolean).join(" · "))}</td></tr>`).join("")||`<tr><td colspan="6" class="note">Nessun movimento ancora registrato.</td></tr>`;
 $("reg").innerHTML=REG.map(r=>`<tr><td>${when(r.ts)}</td><td>${esc(r.chi||"")}</td><td>${esc(COSA[r.cosa]||r.cosa)}${r.n?`<br><span class="note">${esc(r.n)}</span>`:""}</td><td>${esc(r.det)}</td></tr>`).join("")||`<tr><td colspan="4" class="note">Nessuna modifica ancora.</td></tr>`}

/* ---------- utenti ---------- */
const rSel=(p)=>`<select data-ru="${esc(p.id)}" style="min-width:150px" ${p.id===me?"disabled":""}>${(P.adm()?["attesa","cliente","progettista","impresa","rivenditore","agente","pdr","admin"]:["attesa","cliente","progettista","impresa"]).map(r=>`<option value="${r}" ${r===p.ruolo?"selected":""}>${RUOLI[r]}</option>`).join("")}</select>`;
/* pagina utenti: gruppi per ruolo, ordine alfabetico, ricerca su tutti i campi */
const UGRP=[["attesa","In attesa di ruolo"],["admin","Amministratori"],["pdr","Utenti PDR"],["agente","Agenti"],["rivenditore","Rivenditori"],["impresa","Imprese"],["progettista","Progettisti"],["cliente","Clienti"]];
const uNome=p=>p.nome||p.email||"";
const uTxt=p=>[p.marketing?"newsletter email sì":"",p.nome,p.email,p.telefono,p.agente?"agente "+uNome(PROF.find(x=>x.id===p.agente)||{}):"",p.azienda,p.piva,p.piva?"P.IVA "+p.piva:"",RUOLI[p.ruolo],p.richiesta?RUOLI[p.richiesta]:"",rivScTxt(p),when(p.creato_il)].filter(Boolean).join(" ").toLowerCase();
/* registro accessi (solo amministratore) */
const dispTxt=()=>{const u=navigator.userAgent;const sis=/iPhone/.test(u)?"iPhone":/iPad/.test(u)?"iPad":/Android/.test(u)?(/Mobile/.test(u)?"Telefono Android":"Tablet Android"):/Windows/.test(u)?"Computer Windows":/Mac OS X/.test(u)?"Mac":/Linux/.test(u)?"Computer Linux":"Altro";
 const br=/Edg\//.test(u)?"Edge":/OPR\//.test(u)?"Opera":/SamsungBrowser/.test(u)?"Samsung Internet":/CriOS|Chrome\//.test(u)?"Chrome":/FxiOS|Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"";
 return sis+(br?" · "+br:"")+(matchMedia("(display-mode: standalone)").matches?" · app":"")};
let ACC=new Map(),accT=0,accF="",accOpen=false;
async function caricaAcc(forza){if(!P.adm())return;if(!forza&&Date.now()-accT<60000)return;accT=Date.now();
 const{data,error}=await sb.rpc("riepilogo_accessi");if(error)return;ACC=new Map((data||[]).map(r=>[r.uid,r]));utenti(true)}
const fa=ts=>{if(!ts)return"";const d=new Date(ts),o=new Date(),g=Math.round((new Date(o.toDateString())-new Date(d.toDateString()))/864e5),h=d.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"});
 return g===0?"oggi "+h:g===1?"ieri "+h:g<7?g+" giorni fa":d.toLocaleDateString("it-IT")};
const accRiga=p=>{if(!P.adm()||!ACC.size)return"";const r=ACC.get(p.id);const u=r&&(r.ultimo_accesso||r.ultimo_login);
 return u?` · <span title="Ultimo accesso ${esc(when(u))}">ultimo accesso <b>${esc(fa(u))}</b>${r.n30?` · ${r.n30} ${r.n30==1?"accesso":"accessi"} in 30 gg`:""}</span>`:' · <span>mai entrato</span>'};
async function registroAcc(){const box=$("uAcc");if(!box)return;if(!accOpen){box.innerHTML="";return}
 box.innerHTML='<p class="note">Carico…</p>';let q=sb.from("accessi").select("uid,ruolo,quando,disp").order("quando",{ascending:false}).limit(300);if(accF)q=q.eq("ruolo",accF);
 const{data,error}=await q;if(error){box.innerHTML=`<p class="err">${esc(errMsg(error))}</p>`;return}
 const nome=id=>{const p=PROF.find(x=>x.id===id);return p?uNome(p):"utente eliminato"};
 box.innerHTML=`<div class="btnrow" style="align-items:center;gap:8px"><label for="uAccF" class="note" style="margin:0">Tipo di utente</label><select id="uAccF" style="width:auto"><option value="">Tutti</option>${UGRP.filter(g=>g[0]!=="attesa").map(([r,t])=>`<option value="${r}" ${r===accF?"selected":""}>${esc(t)}</option>`).join("")}</select><span class="note">ultimi ${data.length} accessi${data.length===300?" (i più recenti)":""}</span></div>
 ${data.length?`<div class="tw"><table class="uacc"><thead><tr><th>Quando</th><th>Chi</th><th>Ruolo</th><th>Dispositivo</th></tr></thead><tbody>${data.map(a=>`<tr><td style="white-space:nowrap">${esc(when(a.quando))}</td><td><b>${esc(nome(a.uid))}</b></td><td>${esc(RUOLI[a.ruolo]||a.ruolo||"")}</td><td class="note">${esc(a.disp||"")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="note">Nessun accesso registrato.</p>'}
 <p class="note">Un accesso si registra ogni volta che la persona apre l'app (al massimo uno ogni 30 minuti). Si conservano 13 mesi.</p>`}
function uRow(p){const att=p.ruolo==="attesa";
 return `<li class="urow${att?" att":""}"><div class="uinfo"><b>${esc(uNome(p))}${p.id===me?' <span class="note">(tu)</span>':""}</b>
  ${p.azienda||p.piva?`<span class="uaz">${esc(p.azienda||"")}${p.azienda&&p.piva?" · ":""}${p.piva?"P.IVA "+esc(p.piva):""}</span>`:""}
  <span class="note">${esc(p.email)}${p.marketing?' · <b title="Ha accettato le email promozionali">✉ email sì</b>':""}${p.privacy_ver?"":' · <span title="Non ha ancora confermato l\'informativa">informativa da confermare</span>'}${p.email_ct?" · contatto "+esc(p.email_ct):""}${p.telefono?" · tel. "+esc(p.telefono):""}${accRiga(p)}${att?` · registrato il ${when(p.creato_il)}${p.richiesta?` · chiede: <b>${esc(RUOLI[p.richiesta]||"collaboratore")}</b>`:""}`:""}</span></div>
  <div class="uact">${att&&p.richiesta&&RUOLI[p.richiesta]&&p.richiesta!=="attesa"&&(P.adm()||["cliente","progettista","impresa"].includes(p.richiesta))?`<button class="sm appr" data-appr="${esc(p.id)}" data-r="${esc(p.richiesta)}">Approva come ${esc(RUOLI[p.richiesta])}</button>`:""}${rSel(p)}${pwBtn(p)}</div>${scRiv(p)}${agRiv(p)}${datiAg(p)}</li>`}
const NOSTAFF=["rivenditore","impresa","progettista","cliente"];
const agRiv=p=>!P.adm()||!NOSTAFF.includes(p.ruolo)?"":`<div class="scbox"><span class="sclab">Agente di riferimento</span><select data-ag="${esc(p.id)}" style="width:auto;min-width:180px"><option value="">— nessuno —</option>${PROF.filter(x=>x.ruolo==="agente").sort((a,b)=>uNome(a).localeCompare(uNome(b),"it")).map(x=>`<option value="${esc(x.id)}" ${x.id===p.agente?"selected":""}>${esc(uNome(x))}${x.azienda?" · "+esc(x.azienda):""}</option>`).join("")}</select>${p.ruolo==="rivenditore"&&!p.agente?'<span class="note">senza agente: lo vedono solo staff e amministratore</span>':""}</div>`;
const datiAg=p=>!P.adm()||p.ruolo!=="agente"?"":`<div class="scbox" data-dag="${esc(p.id)}"><span class="sclab">Scheda agente</span><input data-k="nome" placeholder="Nome e cognome" value="${esc(p.nome||"")}" style="width:auto;flex:1 1 160px"><input data-k="azienda" placeholder="Ditta (se presente)" value="${esc(p.azienda||"")}" style="width:auto;flex:1 1 160px"><input data-k="telefono" type="tel" placeholder="Telefono" value="${esc(p.telefono||"")}" style="width:auto;flex:1 1 120px"><input data-k="email" type="email" placeholder="Email" value="${esc(p.email_ct||p.email||"")}" style="width:auto;flex:1 1 180px"><button class="sm" data-dagok="${esc(p.id)}">Salva</button><span class="note">${PROF.filter(x=>x.agente===p.id).length} clienti seguiti</span></div>`;
function utenti(daAcc){if(!P.utenti())return;$("uurl").textContent=location.origin+location.pathname;$("imp").hidden=!P.adm();
 if(!daAcc)caricaAcc();if($("uAccB"))$("uAccB").hidden=!P.adm();
 const q=($("uQ").value||"").toLowerCase().split(/\s+/).filter(Boolean);
 const L=PROF.filter(p=>q.every(w=>uTxt(p).includes(w))).sort((a,b)=>uNome(a).localeCompare(uNome(b),"it",{sensitivity:"base"}));
 $("uN").textContent=q.length?`${L.length} di ${PROF.length}`:`${PROF.length} ${PROF.length===1?"persona":"persone"}`;
 $("ureq").innerHTML="";
 const G=UGRP.concat([["",""]]).map(([r,t])=>{const R=r?L.filter(p=>p.ruolo===r):L.filter(p=>!UGRP.some(g=>g[0]===p.ruolo));
  return R.length?`<section class="ugrp${r==="attesa"?" att":""}"><h3>${esc(t||"Altri")} <span>${R.length}</span></h3><ul class="ulist">${R.map(uRow).join("")}</ul></section>`:""}).join("");
 $("ulist").innerHTML=G||`<p class="note">${q.length?"Nessuno corrisponde alla ricerca.":"Nessuno ancora."}</p>`}
const pwBtn=p=>p.id===me||!P.adm()?"":`<button class="sm" data-pw="${esc(p.id)}">Password</button>`;
const pwGen=()=>{const c="abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789",a=new Uint32Array(10);crypto.getRandomValues(a);return [...a].map(x=>c[x%c.length]).join("")};
function pwForm(uid){const p=PROF.find(x=>x.id===uid);if(!p)return;let box=document.querySelector(`[data-pwrow="${CSS.escape(uid)}"]`);
 if(!box){$("vU").querySelectorAll(".pwbox").forEach(x=>x.remove());const li=document.querySelector(`[data-pw="${CSS.escape(uid)}"]`).closest("li");li.insertAdjacentHTML("beforeend",'<div class="pwbox" style="flex-basis:100%"></div>');box=li.querySelector(".pwbox")}else{document.querySelectorAll("[data-pwrow]").forEach(r=>{if(r!==box)r.hidden=true});box.hidden=false;box=box.firstElementChild}
 box.innerHTML=`<div class="prev" style="margin:6px 0"><b style="font-size:15px;font-family:inherit">Nuova password per ${esc(p.nome||p.email)}</b>
 <div class="row2" style="align-items:end"><div><label for="pwI">Password temporanea (almeno 8 caratteri)</label><input id="pwI" value="${pwGen()}" autocomplete="off" spellcheck="false" style="font-family:monospace"></div><div class="btnrow" style="margin:0"><button class="sm" id="pwOk" data-uid="${esc(uid)}">Imposta</button><button class="sm" id="pwNo">Annulla</button></div></div>
 <p class="note" style="margin:6px 0 0">Comunicala al collega a voce o in chat: entra con questa e poi la cambia da «Cambia password» in alto.</p><p class="err" id="pwE"></p></div>`}
async function pwOk(uid){const v=$("pwI").value.trim(),E=$("pwE");if(v.length<8){E.textContent="Almeno 8 caratteri.";return}
 const b=$("pwOk");b.disabled=true;let ok=false;try{const{error}=await sb.rpc("admin_set_password",{p_uid:uid,p_pw:v});if(error)throw error;ok=true;toast("Password impostata")}catch(e){E.textContent="Non impostata: "+errMsg(e)}
 if(ok){b.closest(".prev").innerHTML=`<b style="font-family:inherit">Password impostata.</b> <span class="note">Comunica al collega: <code style="font-size:15px;user-select:all">${esc(v)}</code> — poi chiudi questo riquadro.</span> <button class="sm" id="pwNo">Chiudi</button>`}else b.disabled=false}
const scRiv=p=>!P.adm()||p.ruolo!=="rivenditore"?"":`<div class="scbox" data-scid="${esc(p.id)}"><span class="sclab">Sconti sul listino</span><span class="scin">${[1,2,3].map(i=>`<input data-sc="${i}" inputmode="decimal" aria-label="Sconto ${i}" placeholder="0" value="${p["sc"+i]==null?"":String(+p["sc"+i]).replace(".",",")}">${i<3?"<i>+</i>":"<i>%</i>"}`).join("")}</span>${p.sc1!=null?`<span class="note">totale ${esc(String(Math.round((1-rivCoeff(p))*1000)/10).replace(".",","))}%</span>`:`<span class="scwarn">non inseriti: non vede prezzi rivenditore</span>`}<button class="sm" data-scok="${esc(p.id)}">Salva sconti</button></div>`;
async function setSconti(uid){const b=document.querySelector(`[data-scid="${CSS.escape(uid)}"]`);if(!b)return;
 const v=[1,2,3].map(i=>{const t=b.querySelector(`[data-sc="${i}"]`).value.trim().replace("%","").replace(",",".");return t===""?null:+t});
 if(v.some(x=>x!=null&&(!isFinite(x)||x<0||x>100))){toast("Gli sconti devono essere numeri tra 0 e 100");return}
 await rpc("set_sconti",{p_uid:uid,p1:v[0],p2:v[1],p3:v[2]},"Sconti salvati")}
async function salvaDati(uid,box){const g=k=>box.querySelector(`[data-k="${k}"]`).value.trim();
 const em=box.querySelector('[data-k="email"]');if(em&&em.value.trim()&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())){toast("Email non valida");return false}
 return await rpc("set_contatto",{p_uid:uid,p_nome:g("nome"),p_azienda:g("azienda"),p_telefono:g("telefono"),p_email:em?em.value.trim():null},"Dati salvati")}
async function setRole(uid,r){await rpc("set_ruolo",{p_uid:uid,p_ruolo:r},"Ruolo salvato")}
function chiediRuolo(s){const old=s.querySelector("option[selected]")?.value||"",r=s.value,uid=s.dataset.ru;document.querySelectorAll(".prev.ruok").forEach(x=>x.remove());if(r===old)return;
 const p=PROF.find(x=>x.id===uid)||{},att=old==="attesa",conSc=P.adm()&&r==="rivenditore",conAg=P.adm()&&NOSTAFF.includes(r);
 const scH=conSc?`<div class="scbox" style="margin-top:8px"><span class="sclab">Sconti sul listino</span><span class="scin">${[1,2,3].map(i=>`<input data-aps="${i}" inputmode="decimal" aria-label="Sconto ${i}" placeholder="0" value="${p["sc"+i]==null?"":String(+p["sc"+i]).replace(".",",")}">${i<3?"<i>+</i>":"<i>%</i>"}`).join("")}</span><span class="note">vuoti = non vede prezzi rivenditore</span></div>`:"";
 const agH=conAg?`<div class="scbox"><span class="sclab">Agente di riferimento</span><select data-apag style="width:auto;min-width:180px"><option value="">— nessuno —</option>${PROF.filter(x=>x.ruolo==="agente").sort((a,b)=>uNome(a).localeCompare(uNome(b),"it")).map(x=>`<option value="${esc(x.id)}" ${x.id===p.agente?"selected":""}>${esc(uNome(x))}</option>`).join("")}</select></div>`:"";
 const box=document.createElement("div");box.className="prev ruok";box.style.marginTop="8px";box.style.flexBasis="100%";box.innerHTML=`${att?"Attivare":"Assegnare il ruolo"} <b>${esc(RUOLI[r]||r)}</b>${att?` per ${esc(uNome(p))}`:old?` (ora: ${esc(RUOLI[old]||old)})`:""}?${r==="admin"?`<br><span class="err">L'amministratore ha tutti i poteri, anche sui codici e sugli utenti.</span>`:""}${scH}${agH}<div style="margin-top:8px"><button class="sm" data-rok>${att?"Sì, approva e attiva":"Sì, assegna"}</button> <button class="sm" data-rno>No</button></div>`;
 (s.closest(".uact")||s).after(box);box.querySelector("[data-rno]").onclick=()=>{s.value=old;box.remove()};
 box.querySelector("[data-rok]").onclick=()=>{if(!conSc&&!conAg){box.remove();setRole(uid,r);return}
  const sc=conSc?[1,2,3].map(i=>{const t=box.querySelector(`[data-aps="${i}"]`).value.trim().replace("%","").replace(",",".");return t===""?null:+t}):null;
  if(sc&&sc.some(x=>x!=null&&(!isFinite(x)||x<0||x>100))){toast("Gli sconti devono essere numeri tra 0 e 100");return}
  const ag=conAg?box.querySelector("[data-apag]").value||null:undefined;box.remove();approva(uid,r,sc,ag)}}
async function approva(uid,r,sc,ag){if(busy)return false;busy=true;let ok=false;
 try{let x=await sb.rpc("set_ruolo",{p_uid:uid,p_ruolo:r});if(x.error)throw x.error;
  if(sc&&sc.some(v=>v!=null)){x=await sb.rpc("set_sconti",{p_uid:uid,p1:sc[0],p2:sc[1],p3:sc[2]});if(x.error)throw x.error}
  if(ag!==undefined){x=await sb.rpc("set_agente",{p_uid:uid,p_agente:ag});if(x.error)throw x.error}
  ok=true;toast("Fatto: "+(RUOLI[r]||r))}
 catch(e){toast("Non completato: "+errMsg(e))}finally{busy=false;try{await loadAll()}catch{}}return ok}


/* ---------- spedizioni ---------- */
let spSel=null;
function contenuto(c){return [c,...discend(c).map(x=>x.cod)].flatMap(p=>inZona(p).map(x=>({...x,p})))}
function spedizioni(){if(!P.staff())return;const G={};ZONE.filter(z=>z.tipo!=="zona"&&z.sped).forEach(z=>{(G[z.sped]=G[z.sped]||[]).push(z)});
 const R=Object.keys(G).sort((x,y)=>x.localeCompare(y,"it"));if(spSel&&!G[spSel])spSel=null;
 let h=`<h2 style="font-size:24px">Spedizioni</h2><p class="note">I colli preparati per un cliente: dalla scheda articolo, impegnativa → <b>Prepara</b>, oppure scrivendo il riferimento nella pagina del collo.</p>`;
 h+=R.length?`<div class="ctg">${R.map(r=>{const cs=G[r],kgT=cs.flatMap(z=>contenuto(z.cod)).reduce((s_,x)=>s_+(kgDi(x.a,x.q)||0),0);return `<button class="ctc" data-sp="${esc(r)}" style="text-align:left;cursor:pointer;${r===spSel?"border:2px solid var(--ink)":""}"><span class="ctt">Spedizione</span><b>${esc(r)}</b><span>${cs.length} ${cs.length===1?"collo":"colli"}${kgT?` · circa ${kg(kgT)} kg`:""}</span></button>`}).join("")}</div>`:'<p class="note">Nessuna spedizione in preparazione.</p>';
 if(spSel){const cs=G[spSel].sort((x,y)=>x.cod.localeCompare(y.cod));let tot=0;
  h+=`<h3 class="cth">Lista colli · ${esc(spSel)}</h3>${cs.map(z=>{const c=contenuto(z.cod),k_=c.reduce((s_,x)=>s_+(kgDi(x.a,x.q)||0),0);tot+=k_;return `<div class="ctme" style="margin-bottom:8px"><b><a href="#/zone/${esc(z.cod)}">${esc(z.nome)}</a></b> <span class="note">${esc(PL[z.dentro]||"non in zona")}${k_?` · circa ${kg(k_)} kg`:""}</span><ul style="margin:6px 0;padding-left:18px">${c.map(x=>`<li>${esc(x.a.cod||"")} · ${esc(x.a.n)} · <b>${fmt(x.q)} ${esc(umL(x.a.um))}</b>${x.p!==z.cod?` <span class="note">(in ${esc(nomeP(x.p))})</span>`:""}</li>`).join("")||'<li class="note">vuoto</li>'}</ul></div>`}).join("")}
  <p><b>Totale: ${cs.length} ${cs.length===1?"collo":"colli"}${tot?` · circa ${kg(tot)} kg di merce`:""}</b> <span class="note">(imballi esclusi)</span></p>
  <div class="ctme" style="margin:10px 0"><b>Segnacolli</b><p class="note" style="margin:4px 0 6px">Uno per collo, formato A6: 4 per foglio A4 su carta normale da ritagliare, oppure su etichette Avery L7169. Il destinatario resta salvato su questo dispositivo; se lo lasci vuoto, il riquadro si compila a penna.</p>
  <label for="spDest">Destinatario (nome, indirizzo, CAP, città, telefono)</label><textarea id="spDest" rows="4" placeholder="es. Edilpietra srl&#10;Via Roma 12&#10;00100 Roma (RM)&#10;tel. 06 1234567">${esc(lsGet("pdr.dest."+spSel,""))}</textarea>
  <button class="go alt" id="spSeg" style="max-width:360px">Stampa segnacolli (PDF)</button></div>
  <div class="btnrow"><button class="go" id="spPdf">Scarica lista colli (PDF)</button><button class="go alt" id="spOk">Spedita: scarica ed evadi</button></div><div id="spBox"></div>`}
 $("spB").innerHTML=h}
async function spPdf(){const cs=ZONE.filter(z=>z.tipo!=="zona"&&z.sped===spSel).sort((x,y)=>x.cod.localeCompare(y.cod));const L=await pdfLibs(),LOGOB=await imgData("logo.png");
 const d=new jspdf.jsPDF({unit:"mm",format:"a4"}),W=210,M=14;let y=0,pg=0,tot=0;{const T0=d.text.bind(d);d.text=(t,...r)=>T0(typeof t==="string"?t.replace(/²/g,"q"):t,...r)}
 const testa=()=>{if(pg)d.addPage();pg++;d.setFillColor(27,26,25);d.rect(0,0,W,22,"F");try{d.addImage(LOGOB,"PNG",M,5,45,10.3)}catch{}d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(14);d.text("Lista colli",W-M,11,{align:"right"});d.setFont("helvetica","normal");d.setFontSize(9);d.text(spSel+" · "+new Date().toLocaleDateString("it-IT"),W-M,16.5,{align:"right"});d.setTextColor(30);y=32};
 testa();
 for(const z of cs){const c=contenuto(z.cod),k_=c.reduce((s_,x)=>s_+(kgDi(x.a,x.q)||0),0);tot+=k_;if(y+14+c.length*5>282)testa();
  d.setFillColor(240,238,234);d.rect(M,y-4.5,W-2*M,7,"F");d.setFont("helvetica","bold");d.setFontSize(10.5);d.text(z.nome,M+2,y);d.setFont("helvetica","normal");d.setFontSize(9);d.text(k_?"circa "+kg(k_)+" kg":"",W-M-2,y,{align:"right"});y+=6.5;
  c.forEach(x=>{d.setFont("courier","normal");d.setFontSize(8.5);d.text(String(x.a.cod||""),M+2,y);d.setFont("helvetica","normal");d.setFontSize(9);d.text(String(x.a.n).slice(0,60),M+52,y);d.setFont("helvetica","bold");d.text(fmt(x.q)+" "+umL(x.a.um),W-M-2,y,{align:"right"});y+=5});y+=4}
 d.setFont("helvetica","bold");d.setFontSize(11);d.text(`Totale ${cs.length} ${cs.length===1?"collo":"colli"}${tot?" · circa "+kg(tot)+" kg di merce (imballi esclusi)":""}`,M,y+4);
 d.save("Lista colli "+spSel.replace(/[^\w\s-]/g,"")+".pdf")}
$("vS").addEventListener("click",async e=>{const b=e.target.closest("[data-sp]");if(b){spSel=b.dataset.sp;spedizioni();return}
 if(e.target.closest("#spPdf")){try{await spPdf()}catch(er){toast("PDF non creato: "+errMsg(er))}return}
 if(e.target.closest("#spSeg")){try{await spSegna()}catch(er){toast("PDF non creato: "+errMsg(er))}return}
 if(e.target.closest("#spOk")){$("spBox").innerHTML=`<div class="prev" style="margin-top:8px">Spedita <b>${esc(spSel)}</b>? Scarico tutta la merce dei colli ed evado le impegnative collegate. <div class="btnrow"><button class="sm" id="spSi">Sì, è partita</button><button class="sm" id="spNo">No</button></div><p class="note">La merce senza impegnativa resta nei colli: scaricala a mano.</p></div>`;return}
 if(e.target.closest("#spNo")){$("spBox").innerHTML="";return}
 if(e.target.closest("#spSi")){const r=spSel;if(await rpc("op_spedisci",{p_rif:r},"Spedizione evasa: "+r)){spSel=null;spedizioni()}}});

/* ---------- contatti ---------- */
const SEDI=[["Sede / Sala Mostra","Via delle Cinque Vie 71/E, 50125 Firenze (FI)",["+39 055 232 6120"]],
 ["Deposito","Via dei Catinai 88, 50125 Firenze (FI)",["+39 055 232 6120"]],
 ["Deposito / Esposizione Lazio","Via Lago del Trasimeno 2, 00010 Tivoli (RM)",["+39 0774 190 7044"]]];
const telA=t=>`<a href="tel:${esc(t.replace(/[^\d+]/g,""))}">${esc(t)}</a>`,mailA=m=>`<a href="mailto:${esc(m)}">${esc(m)}</a>`;
const ctCard=(tit,nome,righe,cls="")=>`<div class="ctc ${cls}"><span class="ctt">${esc(tit)}</span>${nome?`<b>${esc(nome)}</b>`:""}${righe.filter(Boolean).map(r=>`<span>${r}</span>`).join("")}</div>`;
async function contatti(){const B=$("ctB");B.innerHTML='<p class="note">Carico…</p>';
 const[ag,mio,cli]=await Promise.all([sb.rpc("mio_agente").then(r=>r.data?.[0]||null,()=>null),sb.from("profili").select("*").eq("id",me).maybeSingle().then(r=>r.data,()=>null),ROLE==="agente"?sb.rpc("miei_clienti").then(r=>r.data||[],()=>[]):Promise.resolve([])]);
 let h="";
 if(ag)h+=`<h3 class="cth">Il tuo agente di riferimento</h3><div class="ctg">${ctCard("Agente",ag.nome,[ag.azienda?esc(ag.azienda):"",ag.telefono?"Tel. "+telA(ag.telefono):"",ag.email?mailA(ag.email):""],"ag")}</div>`;
 else if(NOSTAFF.includes(ROLE))h+=`<p class="note">Non hai ancora un agente di riferimento: contatta direttamente Pietre di Rapolano.</p>`;
 if(ROLE==="agente")h+=`<h3 class="cth">I tuoi clienti <span class="note">${cli.length}</span></h3>${cli.length?`<div class="ctg">${cli.map(c=>ctCard(RUOLI[c.ruolo]||"",c.nome,[c.azienda?esc(c.azienda)+(c.piva?" · P.IVA "+esc(c.piva):""):"",c.telefono?"Tel. "+telA(c.telefono):"",c.email?mailA(c.email):""])).join("")}</div>`:'<p class="note">Nessun cliente assegnato a te per ora: li assegna l\'amministratore.</p>'}`;
 h+=`<h3 class="cth">Pietre di Rapolano</h3><div class="ctg">${SEDI.map(([t,ind,tel])=>ctCard(t,"",[`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ind)}" target="_blank" rel="noopener">${esc(ind)}</a>`,...tel.map(x=>"Tel. "+telA(x))])).join("")}${ctCard("Email e sito","PDR srl Pietre di Rapolano",[mailA("info@pietredirapolano.com"),'<a href="https://www.pietredirapolano.com" target="_blank" rel="noopener">www.pietredirapolano.com</a>',"P.IVA IT05909170481"])}</div>`;
 if(mio)h+=`<p class="note" style="margin-top:18px">I tuoi dati, la password e la privacy sono in <button class="matlink" data-accapri>Il mio account</button>, toccando il tuo nome in alto.</p>`;
 B.innerHTML=h}
$("vC").addEventListener("click",async e=>{const d=e.target.closest("[data-dagok]");if(d&&await salvaDati(d.dataset.dagok,d.closest("[data-dag]")))contatti()});

/* ---------- listino ---------- */
const LISTINO_SOLO_SHOP=false; // true = tutti vedono e stampano solo il prezzo shop
const LT={listino:"Solo prezzo listino",shop:"Listino + prezzo shop",prog:"Listino + prezzo progettista",riv:"Listino + prezzo rivenditore",imp:"Listino + prezzo impresa"};
const LT2={shop:"Shop",prog:"Progettista",riv:"Rivenditore",imp:"Impresa"};
let lsTipo=null;
function lsTipi(){const r=RR();if(LISTINO_SOLO_SHOP)return["listino"];
 if(["admin","pdr"].includes(r))return["listino","shop","prog","imp","riv"];
 return {agente:["listino","shop","riv"],rivenditore:["riv","shop"],impresa:["imp","shop"],progettista:["prog"],cliente:["listino"]}[r]||["listino"]}
/* prezzo principale: listino, tranne il progettista che non vede il listino e parte dal prezzo shop */
const lsBase=()=>RR()==="progettista"?"shop":"listino";
const lsBaseTxt=()=>lsBase()==="shop"?"Prezzi shop IVA inclusa":"Prezzi di listino IVA esclusa";
/* unità di misura sempre accanto al prezzo: al pz, al m², al ml… */
const perUm=a=>{const u=String(a.um||"").toUpperCase();return u?" "+({PZ:"al pz",M2:"al m²",ML:"al ml",MTL:"al ml",FOGLI:"al foglio",BOX:"a box",PAC:"a pacco"}[u]||"al "+umL(a.um)):""};
function lsPrezzo(a,t){const r=lsPrezzo0(a,t);if(r)r.sub+=perUm(a);return r}
function lsPrezzo0(a,t){
 if(a.su_richiesta)return null;
 if(t==="listino")return a.prezzo_listino!=null?{v:a.prezzo_listino,txt:eur(a.prezzo_listino),sub:"+iva"}:null;
 if(t==="riv")return a.prezzo_riv!=null?{v:a.prezzo_riv,txt:eur(a.prezzo_riv),sub:"+iva"}:null;
 if(t==="imp")return a.prezzo_imp!=null?{v:a.prezzo_imp,txt:eur(a.prezzo_imp),sub:"+iva"}:null;
 if(t==="prog")return a.prezzo_prog!=null?{v:a.prezzo_prog,txt:eur(a.prezzo_prog),sub:"IVA inclusa"}:null;
 if(a.prezzo_shop==null)return null;
 return a.prezzo_shop_scontato!=null?{v:a.prezzo_shop_scontato,txt:eur(a.prezzo_shop_scontato),old:eur(a.prezzo_shop),sub:"IVA inclusa · in promozione"}:{v:a.prezzo_shop,txt:eur(a.prezzo_shop),sub:"IVA inclusa"}}
const tipGrp=a=>{const i=tipIdx(a.tip);return i<99?TIPOLOGIE[i][1]:(CATS.find(x=>x[0]===catOf(a.tip))?.[1]||"")};
/* ordine di stampa: travertini, ceppo, marmi, pietre, poi miscele e il resto */
const FAMIGLIE=["travertino","ceppo","marmo","pietra","miscela"],FAM_L={travertino:"Travertino",ceppo:"Ceppo",marmo:"Marmo",pietra:"Pietra",miscela:"Miscela per mosaico"};
/* nome del materiale per l'ordine alfabetico: solo la parte fra virgolette ("Light Blend"), altrimenti il nome senza la parola iniziale della famiglia */
const matKey=a=>{const n=String(matOf(a.mat)?.nome||"");const q=n.match(/[“"«]([^”"»]+)[”"»]/);return (q?q[1]:n.replace(/^(travertino|marmo|pietra|breccia|miscela per mosaico)\s+(in falda|controfalda)?\s*/i,"")).trim()};
/* nome dell'articolo per l'ordine alfabetico: solo la parte fra virgolette ("Ball", "Fiano EM") */
const artKey=a=>{const n=String(a.n||"");const q=n.match(/[“"«]([^”"»]+)[”"»]/);return (q?q[1]:n).trim()};
const cmpNome=(x,y)=>artKey(x).localeCompare(artKey(y),"it",{sensitivity:"base",numeric:true})||matKey(x).localeCompare(matKey(y),"it",{sensitivity:"base"});
const famR=a=>{const i=FAMIGLIE.indexOf(matOf(a.mat)?.famiglia);return i<0?9:i};
const ordA=a=>{const i=tipIdx(a.tip);return i<99?i:50+CATS.findIndex(x=>x[0]===catOf(a.tip))};
function lsRighe(){const q=($("lsQ").value||"").toLowerCase().split(/\s+/).filter(Boolean),c=$("lsC").value,d=$("lsD").checked;
 const okC=a=>!c||(c.startsWith("c:")?catOf(a.tip)===c.slice(2):c.startsWith("t:")?String(a.tip||"").toLowerCase()===c.slice(2).toLowerCase():catOf(a.tip)===c);
 return ARTS.filter(a=>a.in_listino!==false&&!a.da_completare&&(!P.staff()||effVis(a).length)&&okC(a)&&(!d||disp(a)>0)&&q.every(w=>[a.n,a.cod,a.mat,matOf(a.mat)?.nome,a.fin,a.tip].join(" ").toLowerCase().includes(w)))
  .sort((x,y)=>(ordA(x)-ordA(y))||(famR(x)-famR(y))||cmpNome(x,y)||String(x.n).localeCompare(String(y.n),"it",{numeric:true}))}
const matTxt=a=>a.mat?[a.mat,matOf(a.mat)?.nome].filter(Boolean).join(" "):"";
const finTxt=a=>a.fin||a.finit||"";
function listino(){const T=lsTipi();if(!T.includes(lsTipo))lsTipo=T[0];
 const C=$("lsC");if(!C.options.length)C.innerHTML=`<option value="">Tutte le categorie</option>`+CATS.map(([k,l])=>{const T=TIPOLOGIE.filter(x=>x[0]===k&&x[1]!==l);return T.length?`<optgroup label="${esc(l)}"><option value="c:${k}">${esc(l)} — tutto</option>${T.map(([,t])=>`<option value="t:${esc(t)}">${esc(t)}</option>`).join("")}</optgroup>`:`<option value="c:${k}">${esc(l)}</option>`}).join("");
 const S=$("lsT");S.hidden=T.length<2;
 const RS=$("lsR"),RW=RIVS.filter(d=>d.sc1!=null);RS.hidden=!(lsTipo==="riv"&&["admin","pdr","agente"].includes(ROLE));
 RS.innerHTML=RW.length?RW.map(d=>`<option value="${esc(d.id)}" ${d.id===rivCur()?.id?"selected":""}>${esc(d.nome)} · ${esc(rivScTxt(d))}</option>`).join(""):`<option value="">Nessun rivenditore con sconti</option>`;S.innerHTML=T.map(t=>`<option value="${t}" ${t===lsTipo?"selected":""}>${esc(LT[t])}</option>`).join("");
 $("lsP").textContent=lsBaseTxt()+(lsTipo!=="listino"?" · con prezzo "+lt2(lsTipo).replace(/^Rivenditore/,"rivenditore").replace(/^(Shop|Progettista|Impresa)$/,m=>m.toLowerCase()):"")+" · aggiornato al "+new Date().toLocaleDateString("it-IT");
 const R=lsRighe();let cur=null,h="";
 for(const a of R){const k=tipGrp(a);if(k!==cur){cur=k;const ml=CATS.find(x=>x[0]===catOf(a.tip))?.[1]||"";h+=`<li class="lcat">${esc(ml===k?k:ml+" · "+k)}</li>`}
  const p=lsPrezzo(a,lsBase()),p2=lsTipo!=="listino"?lsPrezzo(a,lsTipo):null;
  h+=`<li><button class="it wf" data-goart="${esc(a.id)}">${a.foto?`<img src="${esc(a.foto_m||a.fotoU)}" alt="" loading="lazy" decoding="async">`:`<span class="ph0" aria-hidden="true"></span>`}<span><span class="n">${esc(a.n)}</span>${a.solo_negozio?` <small class="snote">solo in negozio</small>`:""}<br><span class="m">${esc([a.cod,dimT(a),matTxt(a),finTxt(a)].filter(Boolean).join(" · "))}</span></span><span class="q">${p?`${esc(p.txt)}<small>${esc(p.sub)}</small>`:`<span class="sr">su richiesta</span>`}${p2?`<small class="p2">${esc(lt2(lsTipo))}: ${p2.old?`<s>${esc(p2.old)}</s> `:""}<b>${esc(p2.txt)}</b> ${esc(p2.sub.replace(" · in promozione",""))}</small>`:""}</span></button></li>`}
 const nx=P.staff()?ARTS.filter(a=>a.in_listino===false||a.da_completare).length:0;$("lsN").textContent=`${R.length} ${R.length===1?"articolo":"articoli"}`+(nx?` · ${nx} ${nx===1?"articolo escluso":"articoli esclusi"} dal listino (si cambia nella scheda articolo)`:"");
 $("lsB").innerHTML=R.length?`<ul class="list${VISTA==="griglia"?" griglia":""}" id="lsL">${h}</ul>`:`<p class="note">Nessun articolo.</p>`;vistaBtn()}
$("lsQ").addEventListener("input",listino);$("uQ").addEventListener("input",()=>utenti(true));
$("uAccB").addEventListener("click",()=>{accOpen=!accOpen;$("uAccB").setAttribute("aria-expanded",accOpen);$("uAccB").textContent=accOpen?"Chiudi registro accessi":"Registro accessi";if(accOpen)caricaAcc(true);registroAcc()});
$("uAcc").addEventListener("change",e=>{if(e.target.id==="uAccF"){accF=e.target.value;registroAcc()}});$("lsC").addEventListener("change",listino);$("lsD").addEventListener("change",listino);
$("lsT").addEventListener("change",e=>{lsTipo=e.target.value;listino()});
$("lsR").addEventListener("change",e=>{RIVSEL=e.target.value;try{localStorage.setItem("pdr-rivsel",RIVSEL)}catch{};applyRiv();listino()});
/* foto per il PDF: miniatura 300x300 del sito via proxy (CORS), ridotta e compressa */
const thumb300=u=>u.replace(/(\.(jpe?g|png|webp))$/i,"-300x300$1");
/* inquadratura: trova l'oggetto (zona con più dettaglio) e lo centra nel riquadro; fondo = foto sfocata */
function inquadra(bm,CW,CH){const W=bm.width,H=bm.height,S=96,sw=S,sh=Math.max(8,Math.round(S*H/W)),c0=document.createElement("canvas");c0.width=sw;c0.height=sh;
 const g0=c0.getContext("2d",{willReadFrequently:true});g0.drawImage(bm,0,0,sw,sh);const D=g0.getImageData(0,0,sw,sh).data,Lm=new Float32Array(sw*sh);
 for(let k=0;k<sw*sh;k++)Lm[k]=.299*D[k*4]+.587*D[k*4+1]+.114*D[k*4+2];
 const E=new Float32Array(sw*sh);let tot=0;const bx=Math.round(sw*.03),by=Math.round(sh*.03);
 for(let y=1+by;y<sh-1-by;y++)for(let x=1+bx;x<sw-1-bx;x++){const k=y*sw+x,gx=Lm[k+1]-Lm[k-1],gy=Lm[k+sw]-Lm[k-sw],e=gx*gx+gy*gy;E[k]=e;tot+=e}
 /* toglie linee che attraversano tutta la foto (bordo mensola, fughe del muro): resta l'oggetto */
 {const med=v=>{const t=[...v].sort((p,q)=>p-q);return t[Math.floor(t.length*.6)]};const rm=new Float32Array(sh),cm=new Float32Array(sw);
  for(let y=0;y<sh;y++)rm[y]=med(E.subarray(y*sw,y*sw+sw));for(let x=0;x<sw;x++){const col=new Float32Array(sh);for(let y=0;y<sh;y++)col[y]=E[y*sw+x];cm[x]=med(col)}
  tot=0;for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const k=y*sw+x,v=Math.max(0,E[k]-rm[y]-cm[x]);E[k]=v;tot+=v}}
 let ox=W/2,oy=H/2,ow=W,oh=H;
 if(tot>0){const cx=new Float32Array(sw),cy=new Float32Array(sh);for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){cx[x]+=E[y*sw+x];cy[y]+=E[y*sw+x]}
  const q=(arr,f)=>{let acc=0;for(let k=0;k<arr.length;k++){acc+=arr[k];if(acc>=tot*f)return k}return arr.length-1};
  const x0=q(cx,.08),x1=q(cx,.92),y0=q(cy,.08),y1=q(cy,.92);
  ox=(x0+x1+1)/2*W/sw;oy=(y0+y1+1)/2*H/sh;ow=Math.max(W*.25,(x1-x0+1)*W/sw);oh=Math.max(H*.25,(y1-y0+1)*H/sh)}
 const cover=Math.max(CW/W,CH/H),contain=Math.min(CW/W,CH/H);let k=Math.min(.86*CW/ow,.86*CH/oh);k=Math.max(contain,Math.min(cover*1.6,k));
 let dx=CW/2-ox*k,dy=CH/2-oy*k;const iw=W*k,ih=H*k;
 dx=iw>=CW?Math.min(0,Math.max(CW-iw,dx)):(CW-iw)/2;dy=ih>=CH?Math.min(0,Math.max(CH-ih,dy)):(CH-ih)/2;
 const cv=document.createElement("canvas");cv.width=CW;cv.height=CH;const x=cv.getContext("2d");
 if(iw<CW||ih<CH){x.filter="blur(14px)";const kc=cover*1.1;x.drawImage(bm,(CW-W*kc)/2,(CH-H*kc)/2,W*kc,H*kc);x.filter="none";x.fillStyle="rgba(255,255,255,.25)";x.fillRect(0,0,CW,CH)}
 x.drawImage(bm,dx,dy,iw,ih);return cv.toDataURL("image/jpeg",.8)}
async function fotoPdf(a,CW=480,CH=300){if(!a.foto)return null;const u=a.fotoU,sito=v=>/^https:\/\/www\.pietredirapolano\.com\//.test(v);
 const tryGet=async src=>{let r;if(sito(src)){const{data:{session}}=await sb.auth.getSession();
   r=await fetch(`${PDR_CONFIG.SUPABASE_URL}/functions/v1/img?u=${encodeURIComponent(src)}`,{headers:{Authorization:"Bearer "+(session?.access_token||""),apikey:PDR_CONFIG.SUPABASE_ANON_KEY}})}else r=await fetch(src);
  if(!r.ok)throw new Error(r.status);return await r.blob()};
 const prove=sito(u)?[a.foto_m,u,thumb300(u)].filter(Boolean):[u];let b=null;
 for(const src of prove){try{b=await tryGet(src);break}catch{}}if(!b)return null;
 try{const bm=await createImageBitmap(b);return inquadra(bm,CW,CH)}catch{return null}}
const famMat=a=>{const fm=matOf(a.mat)?.famiglia;if(fm)return FAM_L[fm];const n=(matOf(a.mat)?.nome||"")+" "+(a.tip||"");return /travertin/i.test(n)?"Travertino":/marm/i.test(n)?"Marmo":/basalt|pietra|ceppo|onice|ardesia|quarz/i.test(n)?"Pietra":""};
const dimCat=a=>{const L=[["",a.L],["",a.H],["h",a.SP]].filter(x=>x[1]!=null);return L.length?L.map(([p,v])=>p+fmt(v)).join("×")+" cm":""};
/* raggruppa per card: stesso modello, materiale e finitura (es. Akei grande e piccolo) */
function lsCard(R){const out=[],idx=new Map();
 for(const a of R){const fam1=["bag","cuc","doc","vas"].includes(catOf(a.tip))&&a.modello;
  const k=fam1?[a.tip,famMat(a),a.mat,a.modello,a.finit].join("|"):"#"+a.id;
  if(idx.has(k))out[idx.get(k)].items.push(a);else{idx.set(k,out.length);out.push({k,items:[a]})}}
 const dimO=(p,q)=>((+p.L||0)-(+q.L||0))||((+p.H||0)-(+q.H||0))||((+p.SP||0)-(+q.SP||0));
 return out.flatMap(C=>{const it=[...C.items].sort(dimO);if(it.length<=2)return [{...C,items:it}];const r=[];for(let i=0;i<it.length;i+=2)r.push({k:C.k+"#"+i,items:it.slice(i,i+2)});return r})}
const nomeVirg=n=>{const m=String(n||"").match(/[“"«]([^”"»]+)[”"»]/);return m?m[1].trim():""};
const cardTit=C=>{const a=C.items[0];if(["bag","cuc"].includes(catOf(a.tip))){const q=nomeVirg(a.n)||(a.modello&&cdN("modello",a.modello))||a.n;return q}
 const mn=["bag","cuc","doc","vas"].includes(catOf(a.tip))&&a.modello?cdN("modello",a.modello):"";return C.items.length>1?(mn||a.n)+" ["+a.modello+"]":mn?mn+" ["+(a.cod_sito||a.modello)+"]":a.n};
const fE=v=>v%1?numIt(v,2,2):numIt(v,0,0);
async function listinoPdf(){const b=$("lsPdf");if(b.disabled)return;{const T=lsTipi();if(!T.includes(lsTipo))lsTipo=T[0]}/* si stampa solo un prezzo che il ruolo visibile può vedere */const R=lsRighe();if(!R.length){toast("Nessun articolo da stampare");return}
 b.disabled=true;const t0=b.textContent;
 try{b.textContent="Preparo…";const L=await pdfLibs(),LOGOB=await imgData("logo.png");
  const CARDS=lsCard(R).sort((x,y)=>{const a=x.items[0],c=y.items[0];return (ordA(a)-ordA(c))||(famR(a)-famR(c))||cmpNome(a,c)||cardTit(x).localeCompare(cardTit(y),"it",{numeric:true})});
  const FT=new Array(CARDS.length),FC={};let i=0,done=0;
  await Promise.all(Array.from({length:6},async()=>{while(i<CARDS.length){const j=i++;const f=CARDS[j].items.find(a=>a.foto)||CARDS[j].items[0];const fk=f.foto||f.id;FT[j]=await (FC[fk]||(FC[fk]=fotoPdf(f)));done++;b.textContent=`Foto ${done}/${CARDS.length}…`}}));
  b.textContent="Impagino…";
  const d=new jspdf.jsPDF({unit:"mm",format:"a4",orientation:"landscape"}),W=297,H=210,M=10,G=5,COLS=4,ROWS=2,TOP=24,BOT=16;{const T0=d.text.bind(d);d.text=(t,...r)=>T0(typeof t==="string"?t.replace(/²/g,"q"):t,...r)}
  const CW=(W-2*M-(COLS-1)*G)/COLS,CH=(H-TOP-BOT-4-(ROWS-1)*G)/ROWS,oggi=new Date().toLocaleDateString("it-IT"),stampa=new Date().toLocaleString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).replace(","," alle ore"),nb=t=>String(t).replace(/ /g," ");
  const fit=(t,w)=>{t=String(t||"");while(t&&d.getTextWidth(t)>w)t=t.slice(0,-2)+"…";return t};
  let pg=0,slot=COLS*ROWS,curK=null;
  const pagina=(cat,fm,tg)=>{if(pg)d.addPage();pg++;slot=0;
   d.setFillColor(27,26,25);d.rect(0,0,W,16,"F");try{d.addImage(LOGOB,"PNG",W-M-48,3.2,48,11)}catch{}
   d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(15);{const t0=tg||CATS.find(x=>x[0]===cat)?.[1]||"",t1=t0.charAt(0).toUpperCase()+t0.slice(1).toLowerCase();d.text(t1+(fm&&!t0.toLowerCase().includes(fm.toLowerCase())?" in "+fm:""),M,10.5)}
   d.setFont("helvetica","normal");d.setFontSize(8);d.text((lsBase()==="shop"?"Listino prezzi shop IVA inclusa":"Listino prezzi IVA esclusa")+(lsTipo!=="listino"?" · con prezzo "+lt2(lsTipo).replace(/^Rivenditore/,"rivenditore").replace(/^(Shop|Progettista|Impresa)$/,m=>m.toLowerCase()):"")+" · "+oggi,M,14);
   d.setFillColor(86,84,92);d.rect(M,H-BOT+2,W-2*M,9,"F");d.setFont("helvetica","bold");d.setFontSize(11);
   const ml=CATS.find(x=>x[0]===cat)?.[1]||"";d.text((tg&&tg!==ml?tg:ml+(fm?" - "+fm:"")).toUpperCase(),W/2,H-BOT+8,{align:"center"});
   d.setFont("helvetica","normal");d.setFontSize(7);d.text(String(pg),W-M-2,H-BOT+8,{align:"right"});d.setFont("helvetica","italic");d.setFontSize(6);d.setTextColor(215);d.text("Stampato il "+stampa,W-M-9,H-BOT+8,{align:"right"});d.setTextColor(255);
   d.setTextColor(120);d.setFontSize(6.5);d.text("Pietre di Rapolano · pietredirapolano.com · prezzi soggetti a variazione e salvo disponibilità",M,H-2.5);d.setTextColor(30)};
  CARDS.forEach((C,j)=>{const a=C.items[0],cat=catOf(a.tip),tg=tipGrp(a),ml=CATS.find(x=>x[0]===cat)?.[1]||"",fm=tg!==ml?"":famMat(a),k=tg+"|"+fm;
   if(k!==curK||slot>=COLS*ROWS){curK=k;pagina(cat,fm,tg)}
   const c=slot%COLS,r=Math.floor(slot/COLS),x=M+c*(CW+G),y=TOP+r*(CH+G);slot++;
   d.setDrawColor(200);d.setLineWidth(.3);d.rect(x,y,CW,CH);
   // testata
   d.setFillColor(214,213,218);d.rect(x,y,CW,8,"F");d.setTextColor(30);d.setFont("helvetica","bold");d.setFontSize(8.5);
   const tit=cardTit(C);d.text(fit(tit,CW-4),x+CW/2,y+5.4,{align:"center"});
   // foto
   const VAR=C.items.length>1,NC=VAR&&C.items.length>5?2:1,MAXR=7,its=VAR?[...C.items].sort((p,q)=>((+p.L||0)-(+q.L||0))||((+p.H||0)-(+q.H||0))).slice(0,NC*MAXR):[],NR=Math.ceil(its.length/NC),RH=7.4;
   const PH=Math.min(CH*0.5,CH-8-4.6-3.8-2*RH-5),f=FT[j];if(f){try{d.addImage(f,"JPEG",x+.3,y+8,CW-.6,PH)}catch{}}else{d.setFillColor(244,243,240);d.rect(x+.3,y+8,CW-.6,PH,"F");d.setFontSize(7);d.setTextColor(150);d.setFont("helvetica","normal");d.text("foto non disponibile",x+CW/2,y+8+PH/2,{align:"center"})}
   let yy=y+8+PH;d.setFillColor(232,231,235);d.rect(x+.3,yy,CW-.6,CH-(yy-y)-.3,"F");yy+=4.6;
   const mf=[matTxt(a),finTxt(a)].filter(Boolean).join(" · ");
   d.setTextColor(60);d.setFont("helvetica","normal");d.setFontSize(6.8);if(mf){d.text(fit(mf,CW-4),x+CW/2,yy,{align:"center"});yy+=3.8}
   if(C.items.length===1){
    if(dimCat(a)){d.setFont("helvetica","bold");d.setFontSize(8);d.setTextColor(40);d.text(fit("Dimensioni: "+dimCat(a),CW-4),x+CW/2,yy,{align:"center"});yy+=3.8}
    if(a.cod){d.setFont("courier","bold");d.setFontSize(6.5);const t=fit(a.cod,CW-10),tw=d.getTextWidth(t)+4;d.setFillColor(196,195,200);d.roundedRect(x+CW/2-tw/2,yy-2.8,tw,4,.7,.7,"F");d.setTextColor(30);d.text(t,x+CW/2,yy,{align:"center"})}
    // riquadro prezzo
    const by=y+CH-12.5;d.setFillColor(255,255,255);d.rect(x+2,by,CW-4,10.5,"F");const p=lsPrezzo(a,lsBase()),p2=lsTipo!=="listino"?lsPrezzo(a,lsTipo):null;
    if(p){d.setFont("helvetica","bold");d.setFontSize(13);d.setTextColor(30);d.text("€ "+fE(p.v)+(p.v%1?"":""),x+CW/2-(p2?CW/4:0),by+6.4,{align:"center"});d.setFont("helvetica","normal");d.setFontSize(6);d.setTextColor(110);d.text(p.sub,x+CW/2-(p2?CW/4:0),by+9.4,{align:"center"})}
    else{d.setFont("helvetica","italic");d.setFontSize(9);d.setTextColor(110);d.text("su richiesta",x+CW/2,by+6.6,{align:"center"})}
    if(p&&p2){d.setFont("helvetica","bold");d.setFontSize(9);d.setTextColor(36,105,47);d.text("€ "+fE(p2.v),x+CW*3/4,by+5.6,{align:"center"});d.setFont("helvetica","normal");d.setFontSize(5.8);d.text(lt2(lsTipo)+" "+p2.sub.replace(" · in promozione","").replace("IVA inclusa","IVA incl."),x+CW*3/4,by+8.8,{align:"center"})}
    if(a.solo_negozio){d.setFontSize(5.8);d.setTextColor(140,93,16);d.text("solo in negozio",x+CW-3,by-1,{align:"right"})}
   }else{
    const cw=(CW-4-(NC-1)*1.5)/NC;yy-=1.6;
    its.forEach((it,n)=>{const c2=n%NC,r2=Math.floor(n/NC),rx=x+2+c2*(cw+1.5),ry=yy+r2*RH;d.setFillColor(255,255,255);d.rect(rx,ry,cw,RH-.9,"F");
     const p=lsPrezzo(it,lsBase()),p2=lsTipo!=="listino"?lsPrezzo(it,lsTipo):null,fs=NC>1?.82:1;
     d.setFont("helvetica","bold");d.setFontSize(9*fs);d.setTextColor(30);const pt=p?"€ "+fE(p.v):"";
     if(p)d.text(pt,rx+cw-1.2,ry+(p2?2.9:3.9),{align:"right"});else{d.setFont("helvetica","italic");d.setFontSize(6.5*fs);d.setTextColor(110);d.text("su richiesta",rx+cw-1.2,ry+3.9,{align:"right"})}
     d.setFont("helvetica","bold");const pw=p?(d.setFontSize(9*fs),d.getTextWidth(pt)):(d.setFontSize(6.5*fs),d.getTextWidth("su richiesta"));
     let p2w=0;if(p2){d.setFont("helvetica","bold");d.setFontSize(6.8*fs);d.setTextColor(36,105,47);d.text("€ "+fE(p2.v),rx+cw-1.2,ry+5.7,{align:"right"});p2w=d.getTextWidth("€ "+fE(p2.v))+2}
     const wl=cw-pw-3.5;d.setFont("helvetica","bold");d.setFontSize(7*fs);d.setTextColor(40);d.text(fit((dimCat(it)||it.variante||it.n)+"",wl),rx+1.2,ry+2.9);
     d.setFont("courier","bold");d.setFontSize(5.6*fs);d.setTextColor(27,26,25);d.text(fit(it.cod||"",cw-2.4-p2w),rx+1.2,ry+5.6)});
    if(C.items.length>its.length){d.setFont("helvetica","italic");d.setFontSize(5.8);d.setTextColor(110);d.text("+ altre "+(C.items.length-its.length)+" misure nell'app",x+CW-2.5,y+CH-1.2,{align:"right"})}
    d.setFont("helvetica","normal");d.setFontSize(5.8);d.setTextColor(110);d.text((lsBase()==="shop"?"prezzi shop IVA inclusa":"prezzi listino +iva")+(lsTipo!=="listino"?" · in verde "+lt2(lsTipo).replace(/^Rivenditore/,"rivenditore").replace(/^(Shop|Progettista|Impresa)$/,m=>m.toLowerCase()):""),x+CW/2,y+CH-1.2,{align:"center"})}
  });
  // ultima pagina: dati aziendali
  d.addPage();d.setFillColor(27,26,25);d.rect(0,0,W,H,"F");try{d.addImage(LOGOB,"PNG",W/2-45,30,90,20.6)}catch{}
  d.setDrawColor(90);d.setLineWidth(.3);d.line(W/2-60,62,W/2+60,62);
  d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(13);d.text("PDR srl PIETRE DI RAPOLANO",W/2,74,{align:"center"});
  d.setFont("helvetica","normal");d.setFontSize(9);d.setTextColor(210);
  d.text("P.IVA IT05909170481  ·  PEC: pdr.srl@pec.it  ·  Iscrizione REA 585110  ·  SDI: fatture.pdr@pec.it",W/2,81,{align:"center"});
  d.text("www.pietredirapolano.com  ·  info@pietredirapolano.com",W/2,87,{align:"center"});
  const sedi=[["Sede / Sala Mostra",["Via delle Cinque Vie 71/E","50125 Firenze (FI)","Tel. +39 055 232 6120"]],
   ["Deposito",["Via dei Catinai 88","50125 Firenze (FI)","Tel. +39 055 232 6120"]],
   ["Deposito / Esposizione Lazio",["Via Lago del Trasimeno 2","00010 Tivoli (RM)","Tel. +39 0774 190 7044"]]];
  const cw3=(W-2*M-2*10)/3;sedi.forEach(([t,r],n)=>{const x0=M+n*(cw3+10);d.setDrawColor(80);d.rect(x0,104,cw3,46);
   d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(11);d.text(t,x0+cw3/2,114,{align:"center"});
   d.setFont("helvetica","normal");d.setFontSize(9.5);d.setTextColor(215);r.forEach((l,k)=>d.text(l,x0+cw3/2,123+k*6,{align:"center"}))});
  d.setFontSize(7);d.setTextColor(140);d.text("Listino prezzi IVA esclusa · "+oggi+" · prezzi soggetti a variazione e salvo disponibilità",W/2,H-10,{align:"center"});
  const nome=`Listino PDR${lsTipo!=="listino"?" "+({shop:"shop",prog:"progettista",riv:"rivenditore",imp:"impresa"})[lsTipo]:""} ${new Date().toISOString().slice(0,10)}.pdf`;
  d.save(nome);const nf=FT.filter((x,j)=>!x&&CARDS[j].items.some(a=>a.foto)).length;toast(nf?`PDF pronto (${nf} foto non caricate)`:"PDF pronto")}
 catch(e){toast("PDF non creato: "+errMsg(e))}finally{b.disabled=false;b.textContent=t0}}
$("lsPdf").addEventListener("click",listinoPdf);
/* ---------- importazione dal vecchio magazzino ---------- */
async function importa(file){if(!P.adm()||!file)return;const N=$("impN");N.textContent="Lettura del file…";
 try{const zip=await JSZip.loadAsync(file);const dj=zip.file("dati.json");if(!dj)throw new Error("Nel file manca dati.json");
  const dati=JSON.parse(await dj.async("string"));
  N.textContent="Importo materiali e articoli…";
  const{data,error}=await sb.rpc("importa_dati",{p:dati});if(error)throw error;
  const foto=Object.keys(zip.files).filter(n=>/^foto\/.+\.(jpe?g|png|webp)$/i.test(n));let ok=0,ko=0,lastErr="";
  for(const n of foto){const art=n.split("/")[1].replace(/\.[^.]+$/,"");N.textContent=`${data}. Carico le foto: ${ok+ko+1} di ${foto.length}…`;
   try{const b=await zip.file(n).async("blob");await caricaFoto(art,new Blob([b],{type:"image/jpeg"}));ok++}catch(e){console.error(n,e);ko++;lastErr=errMsg(e)}}
  N.textContent=`${data}. Foto caricate: ${ok}${ko?`, non riuscite: ${ko} (${lastErr})`:""}.`;await loadAll()}
 catch(e){N.textContent="Importazione non riuscita: "+errMsg(e)}}

/* ---------- esporta ---------- */
const csvc=v=>{const s=typeof v==="number"?String(v).replace(".",","):String(v??"");return /[;"\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
function dl(name,rows){const data="﻿"+rows.map(r=>r.map(csvc).join(";")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);$("expN").textContent="File pronto: "+name}
/* ---------- esportazioni Excel (.xlsx) formattate ---------- */
let XLP=null;
const xlLib=()=>XLP||(XLP=new Promise((ok,ko)=>{if(window.ExcelJS)return ok(window.ExcelJS);const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";s.onload=()=>ok(window.ExcelJS);s.onerror=()=>{XLP=null;ko(new Error("libreria Excel non caricata: controlla la connessione"))};document.head.appendChild(s)}));
const XC={hd:"FF1B1A19",tit:"FF1B1A19",zebra:"FFF4F3F1",line:"FFD9D6D0",tot:"FF24692F",pos:"FF55524D",imp:"FF8A5D10",ord:"FF6A4A9C",red:"FFD11916"};
/* Excel non ha fusi orari: scrivo le date come "ora locale" vista in UTC */
const isoD=s=>{if(!s)return null;const t=String(s);if(/^\d{4}-\d{2}-\d{2}$/.test(t)){const[y,m,d]=t.split("-").map(Number);return new Date(Date.UTC(y,m-1,d))}const d=t instanceof Date?t:new Date(t);return isNaN(d)?null:new Date(d.getTime()-d.getTimezoneOffset()*60000)};
/* colonne: {h:intestazione, w:larghezza, t:"s"|"n"|"d"|"dt", c:colore intestazione, b:grassetto, neg:rosso se negativo} */
function xlFoglio(wb,nome,titolo,cols,rows,fz=2){const ws=wb.addWorksheet(nome,{views:[{state:"frozen",xSplit:fz,ySplit:4}],pageSetup:{orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9,printTitlesRow:"4:4"},headerFooter:{oddFooter:"&LPietre di Rapolano · "+nome+"&RPagina &P di &N"}});
 const nc=cols.length;
 ws.mergeCells(1,1,1,Math.max(nc,4));const t=ws.getCell(1,1);t.value="PIETRE DI RAPOLANO · "+titolo;t.font={name:"Calibri",size:16,bold:true,color:{argb:XC.tit}};ws.getRow(1).height=26;
 ws.mergeCells(2,1,2,Math.max(nc,4));const s=ws.getCell(2,1);s.value=`Aggiornato al ${new Date().toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"})} · esportato da ${MYNAME||"—"} · ${rows.length} righe`;s.font={size:10,italic:true,color:{argb:"FF7C7C7C"}};
 const hr=ws.getRow(4);cols.forEach((c,i)=>{const cell=hr.getCell(i+1);cell.value=c.h;cell.font={bold:true,color:{argb:"FFFFFFFF"},size:10};cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:c.c||XC.hd}};cell.alignment={vertical:"middle",horizontal:c.t==="n"?"right":"left",wrapText:true};cell.border={bottom:{style:"medium",color:{argb:"FF000000"}}};ws.getColumn(i+1).width=c.w||12});
 hr.height=34;
 rows.forEach((r,ri)=>{const row=ws.getRow(5+ri);cols.forEach((c,i)=>{let v=r[i];if(v===""||v===undefined)v=null;
   if(c.t==="n"&&v!=null){v=+v;if(isNaN(v))v=null}
   if((c.t==="d"||c.t==="dt")&&v!=null)v=v instanceof Date?new Date(v.getTime()-v.getTimezoneOffset()*60000):isoD(v);
   const cell=row.getCell(i+1);cell.value=v;
   if(c.t==="n")cell.numFmt='#,##0.##;[Red]-#,##0.##;""';if(c.t==="d")cell.numFmt="dd/mm/yyyy";if(c.t==="dt")cell.numFmt="dd/mm/yyyy hh:mm";
   cell.font={size:10,bold:!!c.b,color:c.neg&&v<0?{argb:XC.red}:undefined};cell.alignment={vertical:"top",wrapText:!!c.wrap};
   cell.border={bottom:{style:"hair",color:{argb:XC.line}}};if(ri%2)cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:XC.zebra}}})});
 ws.autoFilter={from:{row:4,column:1},to:{row:4+rows.length,column:nc}};
 return ws}
async function xlScarica(nomeFile,fogli){const b=document.activeElement;try{if(b?.tagName==="BUTTON")b.disabled=true;toast("Preparo il file Excel…");
  const E=await xlLib(),wb=new E.Workbook();wb.creator="Magazzino PDR";wb.created=new Date();
  for(const f of fogli)xlFoglio(wb,f.nome,f.titolo,f.cols,f.rows,f.fz);
  const buf=await wb.xlsx.writeBuffer();const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  a.download=nomeFile.replace(/[\/\\:*?"<>|]/g,"-")+".xlsx";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast("File Excel scaricato")}
 catch(e){toast("Esportazione non riuscita: "+errMsg(e))}finally{if(b?.tagName==="BUTTON")b.disabled=false}}
const dataF=()=>new Date().toISOString().slice(0,10);
const artCols=()=>[{h:"CODICE",w:20,b:1},{h:"CODICE SITO",w:14},{h:"NOME ARTICOLO",w:34,b:1,wrap:1},{h:"MATERIALE",w:11},{h:"NOME MATERIALE",w:22,wrap:1},{h:"TIPOLOGIA",w:16},{h:"FINITURA",w:13},{h:"L",w:7,t:"n"},{h:"H",w:7,t:"n"},{h:"SP",w:6,t:"n"},{h:"UM",w:7}];
const artVals=a=>[a.cod||a.id,a.cod_sito||"",a.n,a.mat,matOf(a.mat)?.nome||"",a.tip,a.fin,a.L,a.H,a.SP,umL(a.um)];
const ordArts=()=>ARTS.slice().sort((x,y)=>String(x.tip||"").localeCompare(String(y.tip||""),"it")||String(x.n).localeCompare(String(y.n),"it",{numeric:true}));
$("exp").onclick=()=>{
 if(!P.staff()){xlScarica("Disponibilita PDR "+dataF(),[{nome:"Disponibilità",titolo:"Disponibilità articoli",cols:[...artCols(),{h:"DISPONIBILE",w:13,t:"n",b:1,c:XC.tot,neg:1}],rows:ordArts().map(a=>[...artVals(a),r6(disp(a))])}]);return}
 const pos=POS.filter(([k])=>ARTS.some(a=>+a.g?.[k]));
 const giac={nome:"Giacenze",titolo:"Giacenze di magazzino",cols:[...artCols(),{h:"FISICO TOTALE",w:11,t:"n",b:1,c:XC.tot},{h:"FIRENZE",w:10,t:"n",c:XC.tot},{h:"TIVOLI",w:9,t:"n",c:XC.tot},{h:"IMPEGNATO",w:11,t:"n",c:XC.imp},{h:"DISPONIBILE",w:12,t:"n",b:1,c:XC.tot,neg:1},{h:"ORDINATO",w:10,t:"n",c:XC.ord},{h:"PRIMO ARRIVO",w:12,t:"d",c:XC.ord},{h:"FORNITORI",w:20,wrap:1},...pos.map(([,l])=>({h:l,w:Math.max(8,Math.min(14,l.length+2)),t:"n",c:XC.pos}))],
  rows:ordArts().map(a=>[...artVals(a),r6(fis(a)),r6(fisFI(a)),+a.g?.TIVOLI||0,r6(impT(a)),r6(disp(a)),r6(ordT(a)),prossimo(a)||null,fornDi("a",a.id).map(f=>f.nome).join(", "),...pos.map(([k])=>+a.g?.[k]||null)])};
 const AR=id=>ARTS.find(a=>a.id===id)||{n:"(articolo eliminato)"};
 const imp={nome:"Impegnative",titolo:"Impegnative aperte",fz:3,cols:[{h:"DATA",w:11,t:"d"},{h:"ID ARTICOLO",w:16,b:1},{h:"NOME ARTICOLO",w:34,b:1,wrap:1},{h:"MATERIALE",w:11},{h:"VENDITORE",w:18},{h:"CONFERMA",w:16},{h:"QUANTITÀ",w:11,t:"n",b:1,c:XC.imp},{h:"UM",w:7},{h:"INSERITA DA",w:16}],
  rows:IMPS.slice().sort((x,y)=>String(x.data).localeCompare(String(y.data))).map(i=>{const a=AR(i.art);return[i.data,a.cod||a.id,a.n,a.mat,i.venditore,i.conferma,i.q,umL(a.um),i.creato_chi]})};
 const arr={nome:"In arrivo",titolo:"Ordini ai fornitori in arrivo",fz:3,cols:[{h:"ARRIVO PREVISTO",w:12,t:"d",b:1},{h:"ID ARTICOLO",w:16,b:1},{h:"NOME ARTICOLO",w:34,b:1,wrap:1},{h:"MATERIALE",w:11},{h:"FORNITORE",w:18},{h:"RIF. ORDINE",w:14},{h:"ARRIVA A",w:10},{h:"QUANTITÀ",w:11,t:"n",b:1,c:XC.ord},{h:"UM",w:7},{h:"ORDINATO DA",w:16}],
  rows:ORDS.slice().sort((x,y)=>String(x.data_prevista).localeCompare(String(y.data_prevista))).map(o=>{const a=AR(o.art);return[o.data_prevista,a.cod||a.id,a.n,a.mat,o.fornitore,o.rif,MAG[o.magazzino]||"",o.q,umL(a.um),o.creato_chi]})};
 xlScarica("Magazzino PDR "+dataF(),[giac,imp,arr])};
$("expM").onclick=async()=>{let mv=MOVS;try{mv=await q(sb.from("movimenti").select("*").order("ts",{ascending:false}).range(0,19999))}catch(e){}
 xlScarica("Movimenti PDR "+dataF(),[{nome:"Movimenti",titolo:"Movimenti di magazzino",fz:1,cols:[{h:"DATA E ORA",w:16,t:"dt"},{h:"CHI",w:14},{h:"OPERAZIONE",w:18,b:1},{h:"ID ARTICOLO",w:16},{h:"NOME ARTICOLO",w:32,b:1,wrap:1},{h:"POSIZIONE",w:14},{h:"QUANTITÀ",w:10,t:"n",b:1},{h:"UM",w:7},{h:"PRIMA",w:9,t:"n"},{h:"DOPO",w:9,t:"n"},{h:"VENDITORE / FORNITORE",w:20},{h:"CONFERMA / RIF.",w:16},{h:"ARRIVO PREVISTO",w:12,t:"d"},{h:"NOTA",w:30,wrap:1}],
  rows:mv.map(m=>[m.ts,m.chi,TIPI[m.t]||m.t,ARTS.find(a=>a.id===m.art)?.cod||"",m.n,PL[m.p]||m.p||"",m.q,umL(m.um),m.prima,m.dopo,m.v,m.c,m.dt,m.nota])}])};
const fornTxt=a=>{const fa=fornDi("a",a.id).map(f=>f.nome);if(fa.length)return fa.join(", ");const fm=a.mat?fornDi("m",a.mat).map(f=>f.nome):[];return fm.length?fm.join(", ")+" (del materiale)":""};
function xlRiordino(){const cols=[{h:"FORNITORE",w:22,b:1,wrap:1},...artCols(),{h:"SCORTA MINIMA",w:10,t:"n",c:XC.imp},{h:"FISICO",w:9,t:"n",c:XC.tot},{h:"IMPEGNATO",w:12,t:"n",c:XC.imp},{h:"DISPONIBILE",w:13,t:"n",c:XC.tot,neg:1},{h:"GIÀ ORDINATO",w:12,t:"n",c:XC.ord},{h:"PRIMO ARRIVO",w:12,t:"d",c:XC.ord}];
 const ord=l=>l.slice().sort((x,y)=>(fornTxt(x)||"~").localeCompare(fornTxt(y)||"~","it")||String(x.n).localeCompare(String(y.n),"it",{numeric:true}));
 const row=a=>[fornTxt(a)||"— da definire —",...artVals(a),minA(a),r6(fis(a)),r6(impT(a)),r6(disp(a)),r6(ordT(a))||null,prossimo(a)||null];
 const da=ord(ARTS.filter(a=>riord(a)>0)),cop=ord(ARTS.filter(a=>sotto(a)&&riord(a)<=0));
 if(!da.length&&!cop.length){toast("Nessun articolo sotto la scorta minima");return}
 const fogli=[{nome:"Da riordinare",titolo:"Proposta di riordino",fz:3,cols:[...cols,{h:"DA ORDINARE",w:12,t:"n",b:1,c:XC.red}],rows:da.map(a=>[...row(a),riord(a)])}];
 if(cop.length)fogli.push({nome:"Sotto scorta già ordinati",titolo:"Sotto scorta, coperti da ordini in arrivo",fz:3,cols,rows:cop.map(row)});
 xlScarica("Riordino PDR "+dataF(),fogli)}
$("expR").onclick=xlRiordino;$("expR2").onclick=xlRiordino;
/* ---------- stampa articoli impegnati ---------- */
function impCard(){const c=$("impC");if(!c)return;c.hidden=!P.staff();if(!P.staff())return;
 const V=[...new Set(IMPS.map(i=>(i.venditore||"").trim()).filter(Boolean))].sort((x,y)=>x.localeCompare(y,"it")),el=$("impV"),cur=el.value;
 el.innerHTML=`<option value="">Tutti</option>`+V.map(v=>`<option ${v===cur?"selected":""}>${esc(v)}</option>`).join("");
 $("impN").textContent=IMPS.length?`${IMPS.length} impegnativ${IMPS.length===1?"a aperta":"e aperte"} su ${new Set(IMPS.map(i=>i.art)).size} articoli`:"Nessuna impegnativa aperta."}
function impStampa(){const G=$("impG").value,V=$("impV").value,soloDaP=$("impP").checked;
 const R=IMPS.filter(i=>(!V||(i.venditore||"").trim()===V)&&(!soloDaP||!i.collo)).map(i=>({i,a:ARTS.find(x=>x.id===i.art)||{id:i.art,n:"(articolo non visibile)",um:""}}));
 if(!R.length){toast("Nessuna impegnativa da stampare");return}
 const w=open("","_blank");if(!w){toast("Consenti le finestre a comparsa per stampare");return}
 const u=a=>esc(umL(a.um)),qn=(v,a)=>`${fmt(r6(v))} ${u(a)}`,
  /* m²: pezzi (o pacchi se composizione) e casse dalla cassa standard */
  pzc=(v,a)=>{if(String(a.um||"").toUpperCase()!=="M2"||!(+v>0))return"";const o=[],pm=m2Pacco(a);
   if(pm>0)o.push(`${fmt(Math.ceil(v/pm-1e-6))} pacchi`);else if(dimOk(a)){const m=(+a.L)*(+a.H)/1e4;if(m>0)o.push(`${fmt(Math.ceil(v/m-1e-6))} pz`)}
   const lv=imbDi(a,"cassa"),cq=lv?imbQ(a,lv):null;if(cq>0){const n=Math.round(v/cq*100)/100;o.push(`${String(n).replace(".",",")} ${n===1?"cassa":"casse"} <span class="m">(da ${fmt(r6(cq))} ${u(a)})</span>`)}
   return o.length?"≈ "+o.join(" · "):""},
  qx=(v,a,b)=>{const x=pzc(v,a);return `${b?"<b>":""}${qn(v,a)}${b?"</b>":""}${x?`<br><span class="pc">${x}</span>`:""}`},pos=i=>i.collo?"in "+esc(nomeP(i.collo)):"da preparare",
  art=a=>`<b>${esc(a.cod||a.id)}</b><br>${esc(a.n)}`,
  giac=a=>a.is_kit?`kit · disp. ${qn(disp(a),a)}`:`${qn(fis(a),a)}${dove(a).length?`<br><span class="m">${esc(dove(a).map(([l,q])=>l+" "+fmt(q)).join(", "))}</span>`:""}`;
 let body="";
 if(G==="conf"){const M=new Map();R.forEach(x=>{const k=(x.i.venditore||"—")+"\u0001"+(x.i.conferma||"—");(M.get(k)||M.set(k,[]).get(k)).push(x)});
  [...M.entries()].sort(([a],[b])=>a.localeCompare(b,"it",{numeric:true})).forEach(([k,L])=>{const[v,c]=k.split("\u0001");L.sort((x,y)=>String(x.a.n).localeCompare(String(y.a.n),"it",{numeric:true}));
   body+=`<div class="gr"><h2>${esc(c)} <span>· ${esc(v)}</span></h2><table><tr><th style="width:34%">Articolo</th><th class="n" style="width:12%">Impegnato</th><th style="width:11%">Data</th><th style="width:15%">Posizione</th><th style="width:22%">Giacenza attuale</th><th style="width:6%">✓</th></tr>${L.map(({i,a})=>`<tr><td>${art(a)}</td><td class="n">${qx(i.q,a,1)}</td><td>${esc(dtL(i.data))}</td><td>${pos(i)}</td><td>${giac(a)}</td><td></td></tr>`).join("")}</table></div>`})}
 else{const M=new Map();R.forEach(x=>{(M.get(x.a.id)||M.set(x.a.id,[]).get(x.a.id)).push(x)});
  [...M.values()].sort((x,y)=>String(x[0].a.tip||"").localeCompare(String(y[0].a.tip||""),"it")||String(x[0].a.n).localeCompare(String(y[0].a.n),"it",{numeric:true})).forEach(L=>{const a=L[0].a,t=L.reduce((s,x)=>s+(+x.i.q||0),0);
   body+=`<div class="gr"><h2>${esc(a.cod||a.id)} <span>· ${esc(a.n)}</span></h2><p class="tt">Totale impegnato <b>${qn(impT(a),a)}</b>${pzc(impT(a),a)?` (${pzc(impT(a),a)})`:""}${Math.abs(impT(a)-t)>1e-6?` (in questa lista ${qn(t,a)})`:""} · giacenza ${a.is_kit?"kit":qn(fis(a),a)} · disponibile ${qn(disp(a),a)}${!a.is_kit&&dove(a).length?` · ${esc(dove(a).map(([l,q])=>l+" "+fmt(q)).join(", "))}`:""}</p><table><tr><th style="width:24%">Conferma d'ordine</th><th style="width:22%">Venditore</th><th class="n" style="width:14%">Quantità</th><th style="width:12%">Data</th><th style="width:20%">Posizione</th><th style="width:6%">✓</th></tr>${L.sort((x,y)=>String(x.i.data).localeCompare(String(y.i.data))).map(({i})=>`<tr><td>${esc(i.conferma||"—")}</td><td>${esc(i.venditore||"—")}</td><td class="n">${qx(i.q,a,1)}</td><td>${esc(dtL(i.data))}</td><td>${pos(i)}</td><td></td></tr>`).join("")}<tr class="tot"><td colspan="2">Totale impegnato</td><td class="n">${qx(t,a,1)}</td><td colspan="3"></td></tr></table></div>`})}
 const filtri=[G==="conf"?"per conferma d'ordine":"per articolo",V?"venditore "+esc(V):"",soloDaP?"solo da preparare":""].filter(Boolean).join(" · ");
 w.document.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Articoli impegnati ${new Date().toISOString().slice(0,10)}</title><style>@page{size:A4;margin:12mm}body{font:9.5pt Arial,sans-serif;color:#111}h1{font-size:18pt;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:10px}.top img{height:34px}.gr{break-inside:avoid;margin-bottom:12px}h2{font-size:11.5pt;margin:0 0 3px}h2 span{font-weight:400;color:#444}.tt{margin:0 0 3px;color:#333}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}th{background:#eee;font-size:8.5pt}td.n,th.n{text-align:right;white-space:nowrap}.m{color:#555;font-size:8pt}tr.tot td{background:#f3f3f3;font-weight:700}.pc{font-size:8pt;color:#333;font-weight:400}.foot{margin-top:10px;color:#555;font-size:8pt}</style></head><body>
 <div class="top"><div><h1>Articoli impegnati</h1><div>${filtri} · ${R.length} impegnativ${R.length===1?"a":"e"} · stampato il ${new Date().toLocaleString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).replace(","," alle ore")} da ${esc(MYNAME)}</div></div><img src="${new URL("logo.png",location.href).href}" alt="Pietre di Rapolano"></div>
 ${body}<div class="foot">Magazzino PDR · le quantità impegnate restano in giacenza finché l'impegnativa non viene evasa.</div>
 <script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close()}
$("impS").onclick=impStampa;

$("expT").onclick=()=>{const cnt={};ARTS.forEach(a=>{if(a.mat)cnt[a.mat]=(cnt[a.mat]||0)+1});
 const fogli=[{nome:"Materiali",titolo:"Elenco materiali",fz:1,cols:[{h:"CODICE",w:12,b:1},{h:"NOME",w:28,b:1},{h:"ARTICOLI",w:10,t:"n"},...(P.staff()?[{h:"FORNITORI",w:26,wrap:1}]:[]),{h:"NOTE",w:30,wrap:1},{h:"LINK SITO",w:30},{h:"ALBUM FOTO",w:30},{h:"AGGIUNTO DA",w:16},{h:"DATA",w:11,t:"d"}],
  rows:MATS.map(m=>[m.cod,m.nome,cnt[m.cod]||0,...(P.staff()?[fornDi("m",m.cod).map(f=>f.nome).join(", ")]:[]),m.note,m.link,m.album,m.creato_chi||"Importazione",m.creato_il])}];
 if(P.staff()&&FORN.length)fogli.push({nome:"Fornitori",titolo:"Fornitori",fz:1,cols:[{h:"FORNITORE",w:22,b:1},{h:"REFERENTE",w:18},{h:"TELEFONO",w:15},{h:"EMAIL",w:24},{h:"MATERIALI FORNITI",w:34,wrap:1},{h:"ARTICOLI FORNITI",w:40,wrap:1},{h:"ORDINI APERTI",w:10,t:"n"},{h:"NOTE",w:28,wrap:1}],
  rows:FORN.map(f=>[f.nome,f.contatto,f.telefono,f.email,FM.filter(x=>x.forn===f.id).map(x=>x.mat+(matOf(x.mat)?.nome?" "+matOf(x.mat).nome:"")).join(", "),FA.filter(x=>x.forn===f.id).map(x=>ARTS.find(a=>a.id===x.art)?.n).filter(Boolean).join(", "),ordForn(f).length,f.note])});
 xlScarica("Materiali PDR "+dataF(),fogli)};

/* ---------- navigazione ed eventi ---------- */
const VIEWS=[["A","vA"],["T","vT"],["P","vP"],["C","vC"],["S","vS"],["B","vB"],["F","vF"],["Y","vY"],["K","vK"],["G","vG"],["Z","vZ"],["O","vO"],["M","vM"],["E","vE"],["I","vI"],["Q","vQ"],["H","vH"],["U","vU"]];
/* sezioni: Catalogo, Magazzino, Contatti, Guida, Gestione */
const SEZ=[["cat","Catalogo",["A","T","P"],'<path d="M4 5h16v14H4z"/><path d="M4 10h16M10 10v9"/>'],
 ["mag","Magazzino",["Z","B","O","S","M","I","Q"],'<path d="M3 9l9-5 9 5v11H3z"/><path d="M8 20v-6h8v6"/>'],
 ["ct","Contatti",["C"],'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z"/>'],
 ["gd","Guida",["H"],'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 3.5M12 17h.01"/>'],
 ["gest","Gestione",["U","F","Y","K","G","E"],'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>']];
const sezDi=w=>SEZ.find(x=>x[2].includes(w));
const tabVis=k=>{const b=$("tab"+k);return b&&!b.hidden};
let SEZULT={};
function sezRefresh(){const S=$("sez"),N=$("nav");if(!S||!N)return;const on=!N.hidden;S.hidden=!on;document.body.classList.toggle("consez",on);if(!on)return;
 const cur=sezDi(curV)||SEZ[0];
 S.innerHTML=SEZ.filter(x=>x[2].some(tabVis)).map(([k,l,T,ic])=>`<button data-sez="${k}" aria-pressed="${k===cur[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join("");
 VIEWS.forEach(([k])=>$("tab"+k).classList.toggle("fuori",!cur[2].includes(k)));
 N.classList.toggle("solo",cur[2].filter(tabVis).length<2)}
function sezVai(k){const z=SEZ.find(x=>x[0]===k);if(!z)return;const T=z[2].filter(tabVis);if(!T.length)return;const w=T.includes(SEZULT[k])?SEZULT[k]:T[0];tab(w);if(typeof urlSync==="function")urlSync()}
function views(w){curV=w;{const z=sezDi(w);if(z)SEZULT[z[0]]=w;setTimeout(sezRefresh)}$("vL").hidden=true;VIEWS.forEach(([k,v])=>{$("tab"+k).setAttribute("aria-pressed",k===w);$(v).hidden=k!==w})}
const tab=w=>{views(w);({T:mats,F:forns,Y:tipi,K:codif,G:gruppi,Z:zones,O:ordini,M:movs,U:utenti,H:guida,Q:()=>{stampeIdx();gzCard();etichette();impCard()},I:inventario,P:listino,C:contatti,S:spedizioni,B:blocchi})[w]?.();pendenti()};
VIEWS.forEach(([k])=>$("tab"+k).onclick=()=>tab(k));
$("sez").addEventListener("click",e=>{const b=e.target.closest("[data-sez]");if(b){sezVai(b.dataset.sez);window.scrollTo(0,0)}});
new MutationObserver(()=>sezRefresh()).observe($("nav"),{attributes:true,subtree:true,attributeFilter:["hidden"]});
$("q").addEventListener("input",list);$("ord").addEventListener("change",e=>{ORD=e.target.value;list()});$("qm").addEventListener("input",mats);$("qz").addEventListener("input",zones);
$("chips").addEventListener("click",e=>{const t=e.target;let b;
 if(t.closest("[data-d]"))soloDisp=!soloDisp;
 else if(b=t.closest("[data-c]")){if(cat!==b.dataset.c){SUB={};filt=""}cat=b.dataset.c}
 else if(b=t.closest("[data-tp]")){if(filt!==b.dataset.tp)SUB={};filt=b.dataset.tp}
 else if(b=t.closest("[data-s]"))svc=svc===b.dataset.s?"":b.dataset.s;
 else return;chips();sub();list()});
$("sub").addEventListener("change",e=>{const s=e.target.closest("[data-sf]");if(!s)return;SUB[s.dataset.sf]=s.value===""?null:s.value;sub();list()});
$("sub").addEventListener("click",e=>{if(e.target.closest("#sfR")){SUB={};sub();list()}});
/* ---------- etichette (PDF sui fogli Avery) ---------- */
const FOGLI={piccola:{nome:"Avery L4773 · 63,5×33,9 mm · 24 per foglio",w:63.5,h:33.9,c:3,r:8,x:6.46,y:12.9,px:66.04,py:33.9},
 grande:{nome:"Avery L4776 · 99,1×42,3 mm · 12 per foglio",w:99.1,h:42.3,c:2,r:6,x:4.65,y:21.6,px:101.6,py:42.3},
 mostra:{nome:"Cartellini sala mostra · A6 10,5×14,8 cm · 4 per foglio A4 di carta normale (o cartoncino), da ritagliare e plastificare",w:105,h:148.5,c:2,r:2,x:0,y:0,px:105,py:148.5}};
let eMPrz=(()=>{try{return localStorage.getItem("pdr-mprz")||"ivato"}catch{return "ivato"}})();/* cartellini: ivato | netto | no */
let eTipo="articoli",eSel=new Map(),eZone=new Set(),eStart=1,eQ="";
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const baseUrl=()=>location.origin+location.pathname.replace(/index\.html$/,"");
const urlArt=id=>baseUrl()+"#/articoli/"+encodeURIComponent(id),urlZona=c=>baseUrl()+"#/zone/"+encodeURIComponent(c),urlCassa=n=>baseUrl()+"#/casse/"+n;
const nCassa=n=>String(n).padStart(4,"0");
const libs={};
const carica=src=>libs[src]||(libs[src]=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{delete libs[src];ko(new Error("libreria non caricata"))};document.head.appendChild(s)}));
const imgData=u=>libs[u]||(libs[u]=fetch(u).then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)})));
async function pdfLibs(){await Promise.all([carica("https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"),carica("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js")]);
 return {Q:await imgData("logo-q.png"),W:await imgData("logo-n.png")}}
function qrDraw(d,url,x,y,S,logo){const q=qrcode(0,"H");q.addData(url);q.make();const n=q.getModuleCount(),s=S/n;d.setFillColor(17,17,17);
 for(let r=0;r<n;r++){let c=0;while(c<n){if(q.isDark(r,c)){let e=c;while(e+1<n&&q.isDark(r,e+1))e++;d.rect(x+c*s,y+r*s,(e-c+1)*s+.01,s+.01,"F");c=e+1}else c++}}
 const l=S*.2,cx=x+S/2,cy=y+S/2;d.setFillColor(255,255,255);d.roundedRect(cx-l*.55,cy-l*.62,l*1.1,l*1.24,.4,.4,"F");d.addImage(logo,"PNG",cx-l*.45,cy-l*.52,l*.9,l*1.04)}
function fitText(d,t,maxW,size,minSize,style){d.setFont("helvetica",style||"normal");let s=size;d.setFontSize(s);while(s>minSize&&d.getTextWidth(t)>maxW){s-=.25;d.setFontSize(s)}
 let tt=t;if(d.getTextWidth(tt)>maxW){while(tt.length>3&&d.getTextWidth(tt+"…")>maxW)tt=tt.slice(0,-1);tt+="…"}return tt}
const pt=mm=>mm*2.835;
function lblArt(d,x,y,a,L){const S=30.9;qrDraw(d,urlArt(a.id),x+1.5,y+1.5,S,L.Q);
 d.setFillColor(17,17,17);d.roundedRect(x+33.8,y+1.5,28.2,6,.7,.7,"F");d.setTextColor(255,255,255);const cod=a.cod||a.id;const t=fitText(d,cod,26.4,pt(2.9),5,"bold");d.text(t,x+47.9,y+5.6,{align:"center"});
 d.setTextColor(17,17,17);d.setFont("helvetica","normal");d.setFontSize(pt(2.6));const righe=d.splitTextToSize(String(a.n||""),27.8).slice(0,2);
 if(d.splitTextToSize(String(a.n||""),27.8).length>2)righe[1]=fitText(d,righe[1]+"…",27.8,pt(2.6),pt(2.6));d.setFontSize(pt(2.6));d.text(righe,x+34,y+10.8,{lineHeightFactor:1.1});
 d.setTextColor(95,94,90);const yy=y+10.8+righe.length*2.9+.6;const m=matOf(a.mat);
 const r1=[a.mat,m?.nome].filter(Boolean).join(" ");if(r1)d.text(fitText(d,r1,27.8,pt(2),pt(1.6)),x+34,yy);
 if(a.cod_sito&&a.cod_sito!==a.cod)d.text(fitText(d,"sito: "+a.cod_sito,27.8,pt(2),pt(1.6)),x+34,yy+2.6);
 d.addImage(L.W,"PNG",x+33.8,y+25.6,28.2*.92,28.2*.92*160/700)}
/* cartellino sala mostra: A6 verticale, si stampa su carta normale e si plastifica */
function taglio(d){d.setDrawColor(190);d.setLineWidth(.15);d.setLineDashPattern([1.5,1.5],0);d.line(105,0,105,297);d.line(0,148.5,210,148.5);d.setLineDashPattern([],0)}
function lblMostra(d,x,y,a,L){const M=7,W=105-2*M,cx=x+52.5,mq=t=>String(t).replace(/m²/g,"mq");
 d.addImage(L.W,"PNG",cx-20,y+M,40,40*160/700);
 d.setDrawColor(200,190,175);d.setLineWidth(.3);d.line(x+M,y+18.5,x+105-M,y+18.5);
 const PY=y+20.5,PH=48,f=L.F&&L.F[a.id];
 if(f){try{d.addImage(f,"JPEG",x+M,PY,W,PH)}catch{}}else{d.setFillColor(244,243,240);d.rect(x+M,PY,W,PH,"F");d.setFont("helvetica","normal");d.setFontSize(8);d.setTextColor(150);d.text("foto non disponibile",cx,PY+PH/2,{align:"center"})}
 let yy=PY+PH+8.5;d.setTextColor(17,17,17);d.setFont("helvetica","bold");d.setFontSize(16);
 const nA=d.splitTextToSize(String(a.n||"").toUpperCase(),W),nm=nA.slice(0,2);if(nA.length>2)nm[1]=fitText(d,nm[1]+"…",W,16,16,"bold");d.setFontSize(16);
 d.text(nm,cx,yy,{align:"center",lineHeightFactor:1.15});yy+=nm.length*6.5+.5;
 const cod=a.cod||a.id;d.setFontSize(9);const cw=Math.min(W,d.getTextWidth(cod)+8);d.setFillColor(17,17,17);d.roundedRect(cx-cw/2,yy-4.4,cw,6.2,1,1,"F");d.setTextColor(255,255,255);d.text(fitText(d,cod,W-6,9,6,"bold"),cx,yy,{align:"center"});yy+=8;
 const dims=[a.L,a.H,a.SP].filter(v=>v!=null).map(v=>fmt(v)).join(" × "),fin=finTxt(a),fn=fin?(cdN("finitura",fin)||fin):"",m=matOf(a.mat);
 const righe=[["Misure",dims?dims+" cm":""],["Materiale",m?.nome||a.mat||""],["Finitura",fn]].filter(r=>r[1]);
 d.setFontSize(9);for(const[l,v]of righe){d.setFont("helvetica","normal");d.setTextColor(120,116,110);d.text(l,x+M,yy);d.setTextColor(17,17,17);d.setFont("helvetica","bold");d.text(fitText(d,v,W-22,9,6.5,"bold"),x+M+22,yy);yy+=5}
 const qs=26,by=y+148.5-M-qs;qrDraw(d,urlArt(a.id),x+105-M-qs,by,qs,L.Q);
 d.setFont("helvetica","normal");d.setFontSize(6.5);d.setTextColor(120,116,110);d.text("Inquadra il QR: scheda e disponibilità",x+M,by+qs);
 if(eMPrz!=="no"){const lis=a.prezzo_listino,ok=lis!=null&&!a.su_richiesta;d.setTextColor(17,17,17);
  if(!ok){d.setFont("helvetica","bold");d.setFontSize(13);d.text("Prezzo su richiesta",x+M,by+11)}
  else{const v=eMPrz==="ivato"?Math.round(lis*1.22*100)/100:lis;d.setFont("helvetica","bold");d.setFontSize(22);d.text(fitText(d,eur(v).replace(" "," "),W-qs-4,22,13,"bold"),x+M,by+11);
   d.setFont("helvetica","normal");d.setFontSize(8.5);d.setTextColor(95,94,90);d.text(mq((eMPrz==="ivato"?"IVA inclusa":"+ IVA")+perUm(a)),x+M,by+17)}}}
function lblBig(d,x,y,kind,code,url,sub,L){const S=38.3;qrDraw(d,url,x+2,y+2,S,L.Q);
 d.setTextColor(95,94,90);d.setFont("helvetica","normal");d.setFontSize(pt(3.4));d.text(kind,x+43,y+8,{charSpace:.8});
 d.setTextColor(17,17,17);const t=fitText(d,code,53,pt(14),pt(5),"bold");d.text(t,x+43,y+24.5);
 d.setTextColor(95,94,90);d.setFont("helvetica","normal");d.setFontSize(pt(2.5));d.text(fitText(d,sub,53,pt(2.5),pt(1.8)),x+43,y+30);
 d.addImage(L.W,"PNG",x+43,y+33,40,40*160/700)}
function eLista(){if(eTipo==="articoli"||eTipo==="mostra"){const k=eTipo==="mostra"?"m":"a";return [...eSel].flatMap(([id,n])=>{const a=ARTS.find(x=>x.id===id);return a?Array(n).fill([k,a]):[]})}
 if(eTipo==="zone")return POS.filter(([k])=>eZone.has(k)).map(([k,l])=>["z",k,l]);
 const da=+($("eDa")?.value||0),aa=+($("eA")?.value||0);if(!da||!aa||aa<da)return[];return Array.from({length:Math.min(aa-da+1,600)},(_,i)=>["c",da+i])}
const eFoglio=()=>FOGLI[eTipo==="articoli"?"piccola":eTipo==="mostra"?"mostra":"grande"];
async function ePdf(prova){const B=$("ePdf"),E=$("eErr");E.textContent="";const F=eFoglio(),cal=lsGet("pdr.cal",{x:0,y:0}),items=prova?Array(F.c*F.r).fill(["p"]):eLista();
 if(!items.length){E.textContent="Scegli cosa stampare.";return}
 B.disabled=true;const old=B.textContent;B.textContent="Preparo il PDF…";
 try{const L=await pdfLibs();const d=new jspdf.jsPDF({unit:"mm",format:"a4"});const per=F.c*F.r;let pos=prova?0:eStart-1;
  L.F={};const mA=[...new Map(items.filter(t=>t[0]==="m").map(t=>[t[1].id,t[1]])).values()];let fi=0,fd=0;
  await Promise.all(Array.from({length:4},async()=>{while(fi<mA.length){const a=mA[fi++];L.F[a.id]=await fotoPdf(a,728,384).catch(()=>null);B.textContent=`Foto ${++fd}/${mA.length}…`}}));
  for(const it of items){if(pos>=per){d.addPage();pos=0}const c=pos%F.c,r=Math.floor(pos/F.c),x=F.x+c*F.px+(+cal.x||0),y=F.y+r*F.py+(+cal.y||0);
   if(it[0]==="p"){d.setDrawColor(150);d.setLineWidth(.2);d.roundedRect(x,y,F.w,F.h,1.5,1.5,"S");d.setFontSize(7);d.setTextColor(120);d.text("prova "+(pos+1),x+2,y+4)}
   else if(it[0]==="m"){if(pos===0||pos===(prova?0:eStart-1))taglio(d);lblMostra(d,x,y,it[1],L)}
   else if(it[0]==="a")lblArt(d,x,y,it[1],L);else if(it[0]==="z")lblBig(d,x,y,"ZONA",it[2],urlZona(it[1]),"Magazzino PDR",L);else lblBig(d,x,y,"COLLO",nCassa(it[1]),urlCassa(nCassa(it[1])),"Scansiona per vedere il contenuto",L);
   pos++}
  if(!prova&&eTipo==="casse")lsSet("pdr.ultimaCassa",Math.max(lsGet("pdr.ultimaCassa",0),+$("eA").value));
  const nome=prova?"Foglio di prova":eTipo==="mostra"?"Cartellini sala mostra":eTipo==="articoli"?"Etichette articoli":eTipo==="zone"?"Etichette zone":"Etichette colli "+nCassa($("eDa").value)+"-"+nCassa($("eA").value);
  const blob=d.output("blob"),u=URL.createObjectURL(blob),w=open(u,"_blank");if(!w){const l=document.createElement("a");l.href=u;l.download=nome+".pdf";l.click()}
  toast(prova?"Foglio di prova pronto: stampalo su carta normale al 100% e appoggialo su un foglio di etichette":"PDF pronto: stampa al 100% (senza adattare alla pagina)")}
 catch(e){E.textContent="PDF non creato: "+errMsg(e)}finally{B.disabled=false;B.textContent=old}}
function etichette(){if(!P.etic())return;if(!P.staff())eTipo="articoli";const F=eFoglio(),per=F.c*F.r;if(eStart>per)eStart=1;
 $("eseg").hidden=!P.staff();$("eseg").innerHTML=[["articoli","Articoli"],["mostra","Sala mostra"],["zone","Zone"],["casse","Colli"]].map(([k,l])=>`<button data-et="${k}" aria-pressed="${k===eTipo}">${l}</button>`).join("");
 $("eFmt").textContent=F.nome;let h="";
 if(eTipo==="articoli"||eTipo==="mostra"){const qq=eQ.toLowerCase().split(/\s+/).filter(Boolean);const L=ARTS.filter(a=>qq.every(w=>[a.n,a.cod,a.cod_sito,a.mat].join(" ").toLowerCase().includes(w))).slice(0,qq.length?80:0);
  h=`${eTipo==="mostra"?`<label for="eMp">Prezzo sul cartellino</label><select id="eMp"><option value="ivato" ${eMPrz==="ivato"?"selected":""}>Listino IVA inclusa</option><option value="netto" ${eMPrz==="netto"?"selected":""}>Listino + IVA</option><option value="no" ${eMPrz==="no"?"selected":""}>Senza prezzo</option></select>`:""}<input id="eQ" type="search" placeholder="Cerca articolo da aggiungere (nome o codice)" value="${esc(eQ)}" autocomplete="off">
  ${L.length?`<ul class="elist">${L.map(a=>`<li><button data-ea="${esc(a.id)}">${esc(a.cod||"—")} <span class="note">${esc(a.n)}</span></button></li>`).join("")}</ul>`:""}
  <h3 style="margin:14px 0 6px">Da stampare</h3>${eSel.size?`<table class="stack"><tbody>${[...eSel].map(([id,n])=>{const a=ARTS.find(x=>x.id===id);return a?`<tr><td><b>${esc(a.cod||"—")}</b><br><span class="note">${esc(a.n)}</span></td><td style="white-space:nowrap"><label class="note" for="ec_${esc(id)}">copie</label> <input id="ec_${esc(id)}" class="ecop" data-ec="${esc(id)}" inputmode="numeric" value="${n}" style="width:64px"> <button class="sm" data-ex="${esc(id)}" aria-label="Togli">×</button></td></tr>`:""}).join("")}</tbody></table>`:'<p class="note">Cerca un articolo e toccalo per aggiungerlo. Dalla scheda di un articolo c\'è anche il pulsante «Etichette».</p>'}`}
 else if(eTipo==="zone"){h=`<div class="btnrow"><button class="sm" id="eZall">Tutte</button><button class="sm" id="eZnone">Nessuna</button></div><div class="ezone">${GRUPPI.map(([g,f])=>{const zs=POS.filter(([k])=>f(k)&&!isCollo(k));return zs.length?`<h3>${esc(g)}</h3><div class="chips" style="flex-wrap:wrap;overflow:visible">${zs.map(([k,l])=>`<button data-ez="${esc(k)}" aria-pressed="${eZone.has(k)}">${esc(l)}</button>`).join("")}</div>`:""}).join("")}</div>`}
 else{const u=ETRANGE?ETRANGE[0]-1:lsGet("pdr.ultimaCassa",0);h=`<p class="note">I colli (casse, pallet, legacci, pacchi, scatole) si stampano come numeri in serie: il collo prende vita la prima volta che lo scansioni (in inventario o dalla scansione: scegli tipo e posizione). ${u?`Ultimo numero stampato da questo dispositivo: <b>${nCassa(u)}</b>.`:""}</p>
  <div class="row2"><div><label for="eDa">Dal numero</label><input id="eDa" inputmode="numeric" value="${u+1}"></div><div><label for="eA">Al numero</label><input id="eA" inputmode="numeric" value="${ETRANGE?ETRANGE[1]:u+F.c*F.r}"></div></div>`}
 $("eBody").innerHTML=h;
eAgg();
 const cal=lsGet("pdr.cal",{x:0,y:0});$("eCx").value=cal.x;$("eCy").value=cal.y}
function eAgg(){const F=eFoglio(),per=F.c*F.r;const n=eLista().length,fogli=Math.ceil((n+eStart-1)/per)||0;
 $("eGrid").style.gridTemplateColumns=`repeat(${F.c},1fr)`;$("eGrid").innerHTML=Array.from({length:per},(_,i)=>`<button data-es="${i+1}" class="${i+1<eStart?"usata":i+1<eStart+n?"pien":""}" aria-label="Inizia dall'etichetta ${i+1}">${i+1}</button>`).join("");
 $("eRiep").textContent=n?`${n} etichette · ${fogli} ${fogli===1?"foglio":"fogli"}${eStart>1?` · si parte dall'etichetta ${eStart}`:""}`:"Niente da stampare"}

$("eseg").addEventListener("click",e=>{const b=e.target.closest("[data-et]");if(!b)return;eTipo=b.dataset.et;eStart=1;etichette()});
$("eBody").addEventListener("change",e=>{if(e.target.id==="eMp"){eMPrz=e.target.value;try{localStorage.setItem("pdr-mprz",eMPrz)}catch{}}});
$("eBody").addEventListener("input",e=>{const t=e.target;if(t.id==="eQ"){eQ=t.value;etichette();const q=$("eQ");q.focus();q.setSelectionRange(q.value.length,q.value.length)}
 else if(t.dataset.ec){const v=Math.max(1,Math.min(500,parseInt(t.value)||1));eSel.set(t.dataset.ec,v);eAgg()}else if(t.id==="eDa"||t.id==="eA")eAgg()});
$("eBody").addEventListener("click",e=>{let b;if(b=e.target.closest("[data-ea]")){eSel.set(b.dataset.ea,(eSel.get(b.dataset.ea)||0)+1);etichette()}
 else if(b=e.target.closest("[data-ex]")){eSel.delete(b.dataset.ex);etichette()}
 else if(b=e.target.closest("[data-ez]")){const k=b.dataset.ez;eZone.has(k)?eZone.delete(k):eZone.add(k);b.setAttribute("aria-pressed",eZone.has(k));eAgg()}
 else if(e.target.closest("#eZall")){POS.forEach(([k])=>eZone.add(k));etichette()}else if(e.target.closest("#eZnone")){eZone.clear();etichette()}});
$("eGrid").addEventListener("click",e=>{const b=e.target.closest("[data-es]");if(!b)return;eStart=+b.dataset.es;eAgg()});
for(const id of["eCx","eCy"])$(id).addEventListener("change",()=>{const n=v=>{const x=parseFloat(String(v).replace(",","."));return isNaN(x)?0:Math.max(-10,Math.min(10,x))};lsSet("pdr.cal",{x:n($("eCx").value),y:n($("eCy").value)});toast("Spostamento salvato su questo dispositivo")});
$("ePdf").onclick=()=>ePdf(false);$("eProva").onclick=()=>ePdf(true);

/* ---------- scansione QR e codici a barre con la fotocamera ---------- */
let SC=null; // {stream,timer,cb,last,lastT}
const F_BARRE=["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"];
/* lettore di codici a barre per i telefoni senza BarcodeDetector (es. iPhone) */
function zxLettore(){const Z=window.ZXing;if(!Z)return null;const B=Z.BarcodeFormat,h=new Map();h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[B.EAN_13,B.EAN_8,B.UPC_A,B.UPC_E,B.CODE_128,B.CODE_39,B.ITF]);h.set(Z.DecodeHintType.TRY_HARDER,true);const r=new Z.MultiFormatReader();r.setHints(h);
 return(d,w,hh)=>{const l=new Uint8ClampedArray(w*hh);for(let i=0,j=0;i<l.length;i++,j+=4)l[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;try{return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(l,w,hh)))).getText()}catch{return null}}}
/* EAN-8, UPC-A (12), EAN-13, GTIN-14: cifra di controllo giusta? */
function eanOk(t){if(!/^(\d{8}|\d{12,14})$/.test(t))return false;const d=[...t].map(Number),c=d.pop();let s=0;d.reverse().forEach((x,i)=>{s+=x*(i%2===0?3:1)});return(10-s%10)%10===c}
const eanNorm=t=>String(t||"").toUpperCase().replace(/\s+/g,"");
/* articolo con quel codice a barre (un UPC-A da 12 cifre vale anche come EAN-13 con lo 0 davanti) */
function artDaEan(t){const u=eanNorm(t);if(!u)return null;const alt=/^\d{12}$/.test(u)?"0"+u:/^0\d{12}$/.test(u)?u.slice(1):null;return ARTS.find(a=>(a.ean||[]).some(e=>e===u||e===alt))||null}
async function eanAggiungi(a,e){if(!P.staff())throw new Error("Solo gli utenti PDR possono associare i codici a barre");const{error}=await sb.from("articoli").update({ean:[...(a.ean||[]),eanNorm(e)]}).eq("id",a.id);if(error)throw error;await loadAll()}
function eanScan(a){scanApri((c,txt)=>{const e=eanNorm(c?.ean||c?.t||txt);
  if(c?.k==="art"&&c.ean){if(c.id===a.id){scanMsg("Questo codice è già associato all'articolo");return true}const o=ARTS.find(x=>x.id===c.id);scanMsg(`Il codice ${e} è già associato a ${o?.cod||o?.n||"un altro articolo"}`,false);return true}
  if(!c||!["ean","?"].includes(c.k)||!/^[0-9A-Z.\-/]{4,40}$/.test(e)){scanMsg("Inquadra il codice a barre della scatola",false);return true}
  (async()=>{try{await eanAggiungi(a,e);scanChiudi();toast(`Codice a barre ${e} associato`);detail()}catch(er){scanMsg(errMsg(er),false)}})();return true},"Scansiona il codice a barre di "+(a.cod||a.n))}
function leggiCodice(txt){const t=String(txt||"").trim();if(!t)return null;
 const h=t.indexOf("#/");if(h>=0){const [path]=t.slice(h+2).split("?");const p=path.split("/").map(x=>{try{return decodeURIComponent(x)}catch{return x}});
  if(p[0]==="articoli"&&p[1])return{k:"art",id:p[1]};if(p[0]==="zone"&&p[1])return{k:"zona",cod:p[1]};if((p[0]==="casse"||p[0]==="colli")&&p[1])return{k:"cassa",n:p[1].padStart(4,"0")};if(p[0]==="imp"&&p[1])return{k:"imp",n:p[1]};
  return{k:"link",hash:"#/"+t.slice(h+2)}}
 const m=t.match(/[?&]a=([^&#]+)/);if(m)return{k:"art",id:decodeURIComponent(m[1])};
 const u=t.toUpperCase().replace(/\s+/g," ");
 const ea=artDaEan(u);if(ea)return{k:"art",id:ea.id,ean:eanNorm(u)};if(eanOk(eanNorm(u)))return{k:"ean",t:eanNorm(u)};
 const cm=u.match(/^(?:(?:CASSA|COLLO|PALLET|LEGACCIO|PACCO|SCATOLA)\s*|C)?(\d{1,6})$/);if(cm)return{k:"cassa",n:cm[1].padStart(4,"0")};
 const a=ARTS.find(x=>String(x.cod||"").toUpperCase()===u)||ARTS.find(x=>String(x.cod_sito||"").toUpperCase()===u);if(a)return{k:"art",id:a.id};
 const z=POS.find(([k,l])=>k===u.replace(/[ #-]/g,"_")||String(l).toUpperCase()===u);if(z)return{k:"zona",cod:z[0]};
 return{k:"?",t}}
const cassaCod=n=>"C"+n;
function apriCodice(c){if(!c)return;
 if(c.k==="art"){if(!ARTS.some(a=>a.id===c.id)){toast("Articolo non trovato");return}location.hash="#/articoli/"+encodeURIComponent(c.id)}
 else if(c.k==="zona"){if(PL[c.cod]==null){toast("Zona "+c.cod+" non trovata");return}location.hash="#/zone/"+encodeURIComponent(c.cod)}
 else if(c.k==="cassa"){if(PL[cassaCod(c.n)]==null){if(P.staff()){nuovoCollo(String(+c.n));toast("Collo "+c.n+" nuovo: scegli tipo e posizione")}else toast("Il collo "+c.n+" non è ancora registrato");return}location.hash="#/zone/"+cassaCod(c.n)}
 else if(c.k==="link")location.hash=c.hash;
 else if(c.k==="ean")toast(`Codice a barre ${c.t} non associato a nessun articolo${P.staff()?": apri la scheda dell'articolo e tocca «+ Codice a barre»":""}`);
 else toast("Codice non riconosciuto: "+c.t)}
async function scanApri(cb,titolo){const o=$("scan");o.hidden=false;try{if(o.showPopover){if(o.matches(":popover-open"))o.hidePopover();o.showPopover()}}catch{}$("scanT").textContent=titolo||"Inquadra il QR o il codice a barre";$("scanM").value="";$("scanR").textContent="";$("scanE").textContent="";
 SC={cb:cb||(c=>{apriCodice(c);return false}),last:"",lastT:0};
 try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false});
  if(!SC){st.getTracks().forEach(t=>t.stop());return}SC.stream=st;const v=$("scanV");v.srcObject=st;await v.play();
  let det=null,lin=false,zx=null,turno=0;if("BarcodeDetector" in window){try{const sup=await BarcodeDetector.getSupportedFormats();if(sup.includes("qr_code")){const fm=["qr_code",...F_BARRE.filter(f=>sup.includes(f))];det=new BarcodeDetector({formats:fm});lin=fm.includes("ean_13")}}catch{}}
  if(!det)await carica("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js");
  if(!lin){try{await carica("https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js");zx=zxLettore()}catch{}}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  const giro=async()=>{if(!SC||!SC.stream)return;let txt=null;turno++;
   try{if(det){const r=await det.detect(v);txt=r[0]?.rawValue||null}
    if(!txt&&v.videoWidth&&(!det||(zx&&turno%2===0))){const w=Math.min(800,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);const img=cx.getImageData(0,0,w,h);
     if(!det){const r=jsQR(img.data,w,h,{inversionAttempts:"dontInvert"});txt=r?.data||null}
     if(!txt&&zx&&(det||turno%2===0))txt=zx(img.data,w,h)}}catch{}
   if(txt&&!(txt===SC.last&&Date.now()-SC.lastT<2500)){SC.last=txt;SC.lastT=Date.now();scanEsito(txt)}
   if(SC&&SC.stream)SC.timer=setTimeout(giro,det?120:200)};giro()}
 catch(e){$("scanE").textContent=(e&&e.name==="NotAllowedError")?"La fotocamera non è permessa: consentila dalle impostazioni del browser, oppure scrivi il codice qui sotto.":"Fotocamera non disponibile ("+errMsg(e)+"). Puoi scrivere il codice qui sotto."}}
function scanEsito(txt){if(!SC)return;try{navigator.vibrate?.(60)}catch{}const c=leggiCodice(txt);const resta=SC.cb(c,txt);if(!resta)scanChiudi()}
function scanChiudi(){if(!SC)return;clearTimeout(SC.timer);SC.stream?.getTracks().forEach(t=>t.stop());SC=null;$("scanV").srcObject=null;$("scan").hidden=true;try{if($("scan").matches(":popover-open"))$("scan").hidePopover()}catch{}}
const scanMsg=(t,ok)=>{const r=$("scanR");r.textContent=t;r.className=ok===false?"err":"scok"};
$("scanX").onclick=scanChiudi;
$("scanF").addEventListener("submit",e=>{e.preventDefault();const v=$("scanM").value.trim();if(v){SC&&(SC.last="");scanEsito(v);$("scanM").value=""}});
$("qScan").onclick=()=>scanApri();
$("fabScan").onclick=()=>{if(curV==="I"){if(iZona&&contaDi(iZona)?.stato==="aperta"){const b=$("iScan");if(b)b.click();else scanApri(iScanCb,"Scansiona casse, scatole e pezzi")}else $("iScanAll").click();return}scanApri()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&SC)scanChiudi()});

/* ---------- inventario per zona ---------- */
let CONTE=[],CRIGHE=[],iZona=null,iCassa=null,iForm=null,iOpen=null,iChiudi=false;
const zRow=c=>ZONE.find(z=>z.cod===c);
const TIPICOLLO=[["cassa","Cassa"],["pallet","Pallet"],["legaccio","Legaccio"],["pacco","Pacco"],["scatola","Scatola"]];
const TIPIPL={cassa:"casse",pallet:"pallet",legaccio:"legacci",pacco:"pacchi",scatola:"scatole"};
const isTipoC=u=>Object.prototype.hasOwnProperty.call(TIPIPL,u||"");
/* unità di un livello d'imballo: pz, um (unità dell'articolo) o un altro livello (es. Cassa = 52 pacchi) */
const imbUL=(a,u)=>u==="um"?umL(a.um||"PZ"):isTipoC(u)?TIPIPL[u]:"pz";
const tipoL=t=>(TIPICOLLO.find(x=>x[0]===t)||["","Collo"])[1];
const isCollo=c=>{const t=zRow(c)?.tipo;return !!t&&t!=="zona"};
const isCassa=isCollo;
const casseIn=z=>ZONE.filter(x=>x.tipo!=="zona"&&x.dentro===z);
const discend=c=>{const r=[],seen=new Set();const go=k=>casseIn(k).forEach(x=>{if(seen.has(x.cod))return;seen.add(x.cod);r.push(x);go(x.cod)});go(c);return r};
const posDi=z=>[z,...discend(z).map(c=>c.cod)];
const zonaDiF=c=>{let k=c,n=0;while(isCollo(k)&&zRow(k).dentro&&n++<12)k=zRow(k).dentro;return k};
/* imballi standard: quantità in unità dell'articolo */
const umU=a=>String(a.um||"").toUpperCase();
function m2Pacco(a){const c=Array.isArray(a.comp)?a.comp:null;if(!c||!c.length)return null;return c.reduce((s,[n,l,h])=>s+(+n)*(+l)*(+h)/1e4,0)}
function imbQ(a,lv,d=0){if(!lv||!(+lv.q>0)||d>4)return null;if(lv.u==="um")return +lv.q;if(isTipoC(lv.u)){const i=imbDi(a,lv.u);if(!i||i===lv)return null;const qi=imbQ(a,i,d+1);return qi==null?null:(+lv.q)*qi}return pzToQ(a,+lv.q)}
const imbDi=(a,tipo)=>(Array.isArray(a.imb)?a.imb:[]).find(x=>x.tipo===tipo)||null;
const imbTutti=(a,tipo)=>(Array.isArray(a.imb)?a.imb:[]).filter(x=>x.tipo===tipo);
/* è standard se corrisponde a uno degli imballi di quel tipo */
const imbStd=(a,tipo,q)=>imbTutti(a,tipo).map(lv=>imbQ(a,lv)).filter(x=>x!=null);
const imbLab=lv=>[lv.nota,lv.forn&&FORN.find(f=>f.id===+lv.forn)?.nome].filter(Boolean).join(" · ");
function m2Di(a,q){const u=umU(a);if(u==="M2")return q;if(u==="PAC"){const m=m2Pacco(a);return m!=null?q*m:null}if(u==="PZ"&&dimOk(a))return q*(+a.L)*(+a.H)/1e4;return null}
function kgDi(a,q){const w=pesoA(a);if(!w)return null;const m=m2Di(a,q);return m!=null?m*w.m2:null}
function imbTxt(a,lv){const q=imbQ(a,lv);if(q==null)return "";const m=m2Di(a,q),k=kgDi(a,q);
 return `${tipoL(lv.tipo)} da ${fmt(+lv.q)} ${esc(imbUL(a,lv.u))}${lv.u!=="um"&&(umU(a)!=="PZ"||isTipoC(lv.u))?` = ${fmt(r6(q))} ${esc(umL(a.um))}`:""}${m!=null&&umU(a)!=="M2"?` · ${fmt(Math.round(m*100)/100)} m²`:""}${k!=null?` · ${kg(k)} kg`:""}${imbLab(lv)?` <span class="note">(${esc(imbLab(lv))})</span>`:""}`}
/* colli dove si trova l'articolo: standard o personalizzati */
function colliArt(a){const L=Object.entries(a.g||{}).filter(([k,v])=>+v&&isCollo(k)).map(([k,v])=>{const z=zRow(k);return{k,z,q:+v,std:imbStd(a,z.tipo).some(x=>r6(x)===r6(+v))}});
 const sf=Object.entries(a.g||{}).filter(([k,v])=>+v&&!isCollo(k)).reduce((s,[,v])=>s+(+v),0);return{L,sf}}
function colliH(a){const{L,sf}=colliArt(a);if(!L.length)return "";const g={};L.forEach(x=>{const k=x.z.tipo+"|"+(x.std?"s":fmt(x.q));(g[k]=g[k]||{t:x.z.tipo,std:x.std,q:x.q,n:0}).n++});
 return Object.values(g).map(x=>`${x.n} ${(x.n===1?{cassa:"cassa",pallet:"pallet",legaccio:"legaccio",pacco:"pacco",scatola:"scatola"}:{cassa:"casse",pallet:"pallet",legaccio:"legacci",pacco:"pacchi",scatola:"scatole"})[x.t]||"colli"} ${x.std?"standard":"da "+fmt(x.q)+" "+esc(umL(a.um))}`).join(", ")+(sf?`, sfusi ${fmt(sf)} ${esc(umL(a.um))}`:"")}
const contaDi=z=>CONTE.find(c=>c.zona===z);
const nomeP=p=>zRow(p)?.nome||p;
/* come si conta un articolo */
const dimOk=a=>+a.L>0&&+a.H>0;
function modoConta(a){const F=fam(a.tip),u=String(a.um||"").toUpperCase();
 if(F==="M"||(u==="M2"&&F!=="S"))return(/^COMP/i.test(a.formato||"")||!dimOk(a))?"m2":"pacchi";
 if(a.pz_conf||F==="S"||F==="B")return"scatola";
 return"singolo"}
function pzToQ(a,pz){const u=String(a.um||"").toUpperCase();if(u==="M2"&&dimOk(a))return pz*(+a.L)*(+a.H)/10000;if((u==="ML"||u==="MTL")&&(+a.L||+a.H))return pz*Math.max(+a.L||0,+a.H||0)/100;return pz}
const pzPacco=(a,pos)=>{const z=zRow(pos);return +(z?.pzconf?.[a.id])||+a.pz_conf||null};
function attesi(z){const P_=posDi(z),r=[];ARTS.forEach(a=>P_.forEach(p=>{const v=+a.g?.[p];if(v)r.push({a,pos:p,q:v})}));return r}
function contati(z){const m=new Map();CRIGHE.filter(r=>r.zona===z).forEach(r=>{const k=r.art+"|"+r.pos;const o=m.get(k)||{art:r.art,pos:r.pos,q:0,righe:[]};o.q+=+r.q;o.righe.push(r);m.set(k,o)});return m}
function righeZona(z){const at=attesi(z),ct=contati(z),m=new Map();
 at.forEach(x=>m.set(x.a.id+"|"+x.pos,{a:x.a,pos:x.pos,att:x.q,cnt:0,righe:[]}));
 ct.forEach((o,k)=>{const a=ARTS.find(x=>x.id===o.art);if(!a)return;const e=m.get(k)||{a,pos:o.pos,att:0,cnt:0,righe:[]};e.cnt=o.q;e.righe=o.righe;m.set(k,e)});
 return [...m.values()].sort((x,y)=>String(x.a.n).localeCompare(String(y.a.n),"it"))}
async function irpc(fn,args){const{data,error}=await sb.rpc(fn,args);if(error)throw error;return data}
function inventario(){if(!P.staff())return;const zs=ZONE.filter(z=>z.tipo==="zona"&&z.gruppo!=="Laboratori esterni"),ch=zs.filter(z=>contaDi(z.cod)?.stato==="chiusa").length;
 $("iProg").innerHTML=`<b>${ch}</b> zone contate su ${zs.length}<div class="iprog"><i style="width:${zs.length?ch/zs.length*100:0}%"></i></div>`;
 $("iZone").innerHTML=GRUPPI.map(([g,f])=>{const L=zs.filter(z=>f(z.cod));if(!L.length)return"";return `<h3>${esc(g)}</h3><div class="izg">${L.map(z=>{const c=contaDi(z.cod),st=c?.stato==="chiusa"?"ok":c?"wip":"";
  return `<button data-iz="${esc(z.cod)}" class="iz ${st}" aria-current="${z.cod===iZona}"><b>${esc(z.nome)}</b><small>${c?.stato==="chiusa"?"contata ✓":c?"in conta · "+esc(c.chi||""):"da contare"}</small></button>`}).join("")}</div>`}).join("");
 izona();visBlocco()}
/* ---------- visibilità in blocco (amministratore): si parte da ciò che è codificato e inventariato ---------- */
let vbG="ok";const VB_VIS=new Set(VIS_R);
const codificato=a=>!a.da_completare&&!!a.cod&&(!fam(a.tip)||compCod(a)===a.cod);
const invSet=()=>new Set(CRIGHE.filter(r=>r.art&&contaDi(r.zona)?.stato==="chiusa").map(r=>r.art));
const VB_G=[["ok","Codificati e inventariati"],["no","Non codificati o non inventariati"],["cod","Codificati"],["inv","Inventariati"],["tutti","Tutti gli articoli"]];
function vbArts(){const I=invSet();return ARTS_ALL.filter(a=>{const c=codificato(a),i=I.has(a.id);return vbG==="ok"?c&&i:vbG==="no"?!(c&&i):vbG==="cod"?c:vbG==="inv"?i:true})}
function visBlocco(){const el=$("iVis");if(!el)return;el.hidden=!P.adm()||!!SIM;if(el.hidden)return;
 const L=vbArts(),v=VIS_R.filter(r=>VB_VIS.has(r)),cambia=L.filter(a=>visOf(a).join()!==v.join()).length,I=invSet(),ok=ARTS_ALL.filter(a=>codificato(a)&&I.has(a.id)).length;
 el.innerHTML=`<h3 style="margin:0 0 4px">Visibilità in blocco</h3><p class="note" style="margin:0 0 8px">${ok} articoli su ${ARTS_ALL.length} sono codificati (codice conforme, non da completare) e contati in una zona chiusa. Amministratore e utenti PDR vedono sempre tutto.</p>
 <label for="vbG">Articoli</label><select id="vbG">${VB_G.map(([k,l])=>`<option value="${k}" ${k===vbG?"selected":""}>${esc(l)}</option>`).join("")}</select>
 <div class="lsflag" style="margin-top:10px"><b>Visibile per</b>${VIS_R.map(r=>`<label class="chk"><input type="checkbox" data-vb="${r}" ${VB_VIS.has(r)?"checked":""}> ${esc(RUOLI[r])}</label>`).join("")}<p class="note">Nessuna casella = solo uso interno. Un materiale nascosto a un ruolo nasconde anche i suoi articoli.</p></div>
 <p class="note">${L.length} articoli nel gruppo, ${cambia} da cambiare → ${esc(visTxt(v))}.</p><button class="go" id="vbOk" ${cambia?"":"disabled"}>Applica a ${cambia} articoli</button><p class="err" id="vbE"></p>`}
$("iVis").addEventListener("change",e=>{if(e.target.id==="vbG"){vbG=e.target.value;visBlocco()}const c=e.target.closest("[data-vb]");if(c){c.checked?VB_VIS.add(c.dataset.vb):VB_VIS.delete(c.dataset.vb);visBlocco()}});
$("iVis").addEventListener("click",async e=>{const b=e.target.closest("#vbOk");if(!b||b.disabled)return;const v=VIS_R.filter(r=>VB_VIS.has(r)),ids=vbArts().filter(a=>visOf(a).join()!==v.join()).map(a=>a.id);
 if(b.dataset.ok!=="1"){b.dataset.ok="1";b.textContent=`Confermi? ${ids.length} articoli → ${visTxt(v)}`;return}
 b.disabled=true;try{const{data,error}=await sb.rpc("set_visibilita",{p_ids:ids,p_vis:v});if(error)throw error;toast(`Visibilità aggiornata su ${data} articoli`);await loadAll();visBlocco()}catch(err){$("vbE").textContent="Non salvato: "+errMsg(err);b.disabled=false}});
function izona(){const el=$("iR");if(!iZona||!zRow(iZona)){el.innerHTML=`<p class="note" style="margin:0">Scansiona l'etichetta di una zona, o toccala nell'elenco, per iniziare.</p><button class="go" id="iScanZ">Scansiona zona</button>`;return}
 const z=zRow(iZona),c=contaDi(iZona),R=righeZona(iZona),ap=c?.stato==="aperta";
 let h=`<button class="sm back" id="ibk">← Zone</button><div class="hrow"><h2 style="font-size:24px">${esc(z.nome)}</h2>${ap?'<span class="pill wip">in conta</span>':c?.stato==="chiusa"?'<span class="pill ok">contata</span>':""}</div>`;
 if(!ap){h+=`<p class="note">${c?.stato==="chiusa"?`Contata da ${esc(c.chiusa_chi||"")} il ${when(c.chiusa_il)}.`:"Non ancora contata."} ${R.length?`Secondo l'app contiene ${R.length} ${R.length===1?"articolo":"articoli"}${casseIn(iZona).length?` e ${casseIn(iZona).length} casse`:""}.`:"Secondo l'app è vuota."}</p>
  <button class="go" id="iApri">${c?.stato==="chiusa"?"Riapri e riconta":"Inizia la conta"}</button>${c?.stato==="chiusa"?'<button class="go alt" id="iFoglio">Stampa il foglio della zona</button>':""}
  <p class="note">Durante la conta, carichi e scarichi in questa zona sono bloccati.</p>`;el.innerHTML=h;return}
 h+=`<p class="note" style="margin:2px 0 10px">Aperta da ${esc(c.chi||"")} ${when(c.aperta_il)} · carichi e scarichi qui sono bloccati.</p>`;
 if(iCassa){const cz=zRow(iCassa),RC=R.filter(r=>r.pos===iCassa);
  const sub=casseIn(iCassa);
  h+=`<div class="icassa"><div class="hrow"><h3 style="margin:0">${esc(cz?.nome||iCassa)}</h3><button class="sm" id="iCassaOk">${cz?.dentro&&isCollo(cz.dentro)?"Fatto: torna a "+esc(nomeP(cz.dentro)):"Collo contato"}</button></div>
  ${sub.length?`<h3>Colli dentro (${sub.length})</h3>${sub.map(x=>{const rr=R.filter(r=>r.pos===x.cod),fatto=rr.some(r=>r.righe.length);return `<button class="irow ${fatto?"ok":""}" data-ic="${esc(x.cod)}"><span><b>${esc(x.nome)}</b><br><span class="note">${rr.length} ${rr.length===1?"articolo":"articoli"}</span></span><span class="q">${fatto?"contato ✓":"da contare"}</span></button>`}).join("")}`:""}
  ${RC.length?RC.map(r=>irow(r)).join(""):(sub.length?"":'<p class="note">Collo vuoto secondo l\'app: aggiungi gli articoli che contiene o scansiona i colli che ci sono dentro.</p>')}
  <div class="btns2"><button class="go alt" id="iAddA">+ Articolo</button><button class="go alt" id="iScan">Scansiona</button></div></div>`}
 else{const dir=R.filter(r=>r.pos===iZona),cs=casseIn(iZona);
  h+=`<div class="btns2"><button class="go" id="iScan">Scansiona</button><button class="go alt" id="iAddA">+ Articolo</button></div>
  ${cs.length?`<h3>Colli (${cs.length})</h3>${cs.map(x=>{const rr=R.filter(r=>r.pos===x.cod),fatto=rr.some(r=>r.righe.length);return `<button class="irow ${fatto?"ok":""}" data-ic="${esc(x.cod)}"><span><b>${esc(x.nome)}</b><br><span class="note">${rr.length} ${rr.length===1?"articolo":"articoli"}</span></span><span class="q">${fatto?"contato ✓":"da contare"}</span></button>`}).join("")}`:""}
  <h3>Articoli (${dir.length})</h3>${dir.length?dir.map(r=>irow(r)).join(""):'<p class="note">Nessun articolo sfuso in questa zona secondo l\'app.</p>'}
  <button class="go k" id="iChiudi">Chiudi zona</button>`}
 h+=`<div id="iBox"></div>`;el.innerHTML=h;if(iForm)iFormDraw();if(iChiudi)iChiudiDraw()}
function irow(r){const u=esc(umL(r.a.um)),k=r.a.id+"|"+r.pos,cls=r.righe.length?(r6(r.cnt)===r6(r.att)?"ok":"wip"):"";
 return `<div class="irow ${cls}"><button class="irb" data-io="${esc(k)}"><span><b>${esc(r.a.n)}</b><br><span class="note">${esc(r.a.cod||"")} · attesi ${fmt(r.att)} ${u}</span></span><span class="q">${r.righe.length?`contati<br><b>${fmt(r.cnt)} ${u}</b>`:"—"}</span></button>
 ${iOpen===k?`<div class="irighe">${r.righe.map(x=>`<div><span>${fmt(x.q)} ${u}${x.pz!=null&&String(r.a.um).toUpperCase()!=="PZ"?` <span class="note">(${fmt(x.pz)} pz)</span>`:""} <span class="note">· ${esc(x.chi||"")}</span></span><button class="sm" data-idel="${x.id}" aria-label="Togli">×</button></div>`).join("")}<button class="sm" data-iadd="${esc(k)}">+ Aggiungi</button></div>`:""}</div>`}
/* modulo di conteggio */
function iFormApri(a,pos){iForm={a,pos};iChiudi=false;izona();$("iBox").scrollIntoView({behavior:"smooth",block:"center"})}
function iFormDraw(){const {a,pos}=iForm,m=modoConta(a),u=esc(umL(a.um)),pp=pzPacco(a,pos);let h=`<div class="ibox"><b>${esc(a.n)}</b><p class="note" style="margin:2px 0 8px">${esc(a.cod||"")} · in ${esc(nomeP(pos))}</p>`;
 {const z=zRow(pos),Ls=z&&z.tipo!=="zona"?imbTutti(a,z.tipo).filter(lv=>imbQ(a,lv)!=null):[];if(Ls.length)h+=`<div class="seg2" style="flex-wrap:wrap">${Ls.map(lv=>{const sq=imbQ(a,lv);return `<button class="go" data-fstd="1" data-q="${sq}" data-pz="${!lv.u||lv.u==="pz"?lv.q:""}">${esc(tipoL(z.tipo))} standard · ${fmt(+lv.q)} ${esc(imbUL(a,lv.u))}${isTipoC(lv.u)?` = ${fmt(r6(sq))} ${u}`:""}${imbLab(lv)?` (${esc(imbLab(lv))})`:""}</button>`}).join("")}</div><p class="note" style="margin:4px 0 8px">Se non è piena, scrivi sotto quanto contiene.</p>`}
 if(m==="pacchi"){const area=(+a.L)*(+a.H)/10000;h+=`<p class="note" style="margin:0 0 6px">${fmt(+a.L)}×${fmt(+a.H)} cm = ${fmt(area)} m² al pezzo</p><div class="icalc"><div><label for="fPa">Pacchi</label><input id="fPa" inputmode="numeric" value="0"></div><b>×</b><div><label for="fPp">Pezzi per pacco</label><input id="fPp" inputmode="numeric" value="${pp||""}"></div><b>+</b><div><label for="fSf">Sfusi</label><input id="fSf" inputmode="numeric" value="0"></div></div>`}
 else if(m==="scatola"){h+=pp?`<div class="seg2"><button class="go" id="fPiena">Scatola piena · ${fmt(pp)}</button></div><label for="fPz">Scatola aperta: quanti ne restano</label><input id="fPz" inputmode="numeric" placeholder="es. 7">`:
  `<label for="fPp">Quanti pezzi (o fogli) in una scatola piena?</label><input id="fPp" inputmode="numeric" placeholder="es. 11"><p class="note">Lo scrivo nella scheda dell'articolo: le prossime volte la scatola piena è già proposta.</p><label for="fPz">Pezzi in questa scatola (vuoto = piena)</label><input id="fPz" inputmode="numeric">`}
 else if(m==="m2")h+=`<label for="fQ">Metri quadri</label><input id="fQ" inputmode="decimal" placeholder="es. 2,98"><p class="note">${/^COMP/i.test(a.formato||"")?"Composizione: scrivi i m² indicati sui pacchi.":"Mancano le misure del pezzo nella scheda: scrivi i m²."}</p>`;
 else h+=`<label for="fPz">Pezzi</label><input id="fPz" inputmode="numeric" value="1">`;
 h+=`<div class="res" id="fRes"></div><p class="err" id="fErr"></p><div class="btns2"><button class="go" id="fOk">Aggiungi</button><button class="go alt" id="fNo">Annulla</button></div></div>`;
 $("iBox").innerHTML=h;iFormCalc()}
const nIn=id=>{const v=$(id)?.value;if(v==null||String(v).trim()==="")return null;const x=parseFloat(String(v).replace(",","."));return isNaN(x)?NaN:x};
function iFormCalc(){if(!iForm||!$("fRes"))return null;const {a,pos}=iForm,m=modoConta(a),u=umL(a.um);let pz=null,q=null,det={};
 if(m==="pacchi"){const pa=nIn("fPa")||0,pp=nIn("fPp")||0,sf=nIn("fSf")||0;pz=pa*pp+sf;q=pzToQ(a,pz);det={pacchi:pa,pzpacco:pp,sfusi:sf}}
 else if(m==="scatola"){const pp=nIn("fPp")??pzPacco(a,pos),x=nIn("fPz");pz=x==null?pp:x;q=pz==null?null:pzToQ(a,pz);det={scatola:x==null?"piena":"aperta",pzscatola:pp}}
 else if(m==="m2"){q=nIn("fQ");det={m2:true}}else{pz=nIn("fPz");q=pz==null?null:pzToQ(a,pz)}
 $("fRes").textContent=q==null||isNaN(q)?"":(pz!=null&&String(a.um).toUpperCase()!=="PZ"?`${fmt(pz)} pezzi = `:"")+`${fmt(q)} ${u}`;return{q,pz,det}}
async function iFormStd(b){const {a,pos}=iForm,q=+b.dataset.q,pz=b.dataset.pz?+b.dataset.pz:null;b.disabled=true;
 try{const id=await irpc("op_conta_riga",{p_zona:iZona,p_pos:pos,p_art:a.id,p_q:r6(q),p_pz:pz,p_det:{collo:"standard"}});CRIGHE.push({id,zona:iZona,pos,art:a.id,q:r6(q),pz,det:{collo:"standard"},chi:MYNAME,ts:new Date().toISOString()});
  toast(`${a.n}: +${fmt(q)} ${umL(a.um)}`);iForm=null;izona()}catch(e){$("fErr").textContent=errMsg(e);b.disabled=false}}
async function iFormOk(piena){const {a,pos}=iForm,m=modoConta(a),E=$("fErr");E.textContent="";
 if(piena&&$("fPz"))$("fPz").value="";const v=iFormCalc();if(!v||v.q==null||isNaN(v.q)||v.q<0){E.textContent="Controlla i numeri.";return}
 const pp=nIn("fPp");
 try{if(pp>0&&(m==="pacchi"||m==="scatola")){if(!a.pz_conf){const{error}=await sb.from("articoli").update({pz_conf:pp}).eq("id",a.id);if(error)throw error;a.pz_conf=pp}
   else if(isCassa(pos)&&+pp!==+pzPacco(a,pos)){await irpc("op_cassa_pz",{p_cassa:pos,p_art:a.id,p_n:pp});const z=zRow(pos);if(z){z.pzconf={...(z.pzconf||{}),[a.id]:pp}}}}
  const id=await irpc("op_conta_riga",{p_zona:iZona,p_pos:pos,p_art:a.id,p_q:r6(v.q),p_pz:v.pz,p_det:v.det});
  CRIGHE.push({id,zona:iZona,pos,art:a.id,q:r6(v.q),pz:v.pz,det:v.det,chi:MYNAME,ts:new Date().toISOString()});
  toast(`${a.n}: +${fmt(v.q)} ${umL(a.um)}`);iForm=null;izona()}
 catch(e){E.textContent=errMsg(e)}}
/* scansione dentro la zona */
function iScanCb(c){if(!c)return true;
 if(c.k==="zona"){if(c.cod===iZona){scanMsg("Sei già in "+nomeP(c.cod));return true}iZona=c.cod;iCassa=null;iForm=null;inventario();return false}
 if(c.k==="cassa"){(async()=>{try{const cod=await irpc("op_collo",{p_n:c.n,p_tipo:null,p_dove:iCassa||iZona});await loadAll();iCassa=cod;iForm=null;izona()}catch(e){toast(errMsg(e))}})();return false}
 if(c.k==="art"){const a=ARTS.find(x=>x.id===c.id);if(!a){scanMsg("Articolo non trovato",false);return true}const pos=iCassa||iZona;
  if(modoConta(a)==="singolo"){(async()=>{try{const id=await irpc("op_conta_riga",{p_zona:iZona,p_pos:pos,p_art:a.id,p_q:pzToQ(a,1),p_pz:1});CRIGHE.push({id,zona:iZona,pos,art:a.id,q:pzToQ(a,1),pz:1,chi:MYNAME});
   const tot=contati(iZona).get(a.id+"|"+pos)?.q||0;scanMsg(`${a.n} +1 · contati ${fmt(tot)} ${umL(a.um)}`);izona()}catch(e){scanMsg(errMsg(e),false)}})();return true}
  iFormApri(a,pos);return false}
 if(c.k==="ean"){if(!P.staff()){scanMsg("Codice a barre "+c.t+" non associato a nessun articolo",false);return true}iEan=c.t;iCerca();return false}
 scanMsg("Codice non riconosciuto",false);return true}
/* chiusura */
function iChiudiDraw(){const R=righeZona(iZona),ug=R.filter(r=>r.righe.length&&r6(r.cnt)===r6(r.att)),df=R.filter(r=>r.righe.length&&r6(r.cnt)!==r6(r.att)),nt=R.filter(r=>!r.righe.length&&r.att>0);
 const sg=x=>(x>0?"+":"")+fmt(x);
 $("iBox").innerHTML=`<div class="ibox"><b style="font-size:17px">Chiudere ${esc(nomeP(iZona))}?</b>
 <div class="irow ok"><span><b>Uguali</b></span><span class="q">${ug.length}</span></div>
 <div class="irow wip"><span><b>Differenze</b>${df.map(r=>`<br><span class="note">${esc(r.a.n)}${r.pos!==iZona?" ("+esc(nomeP(r.pos))+")":""}: ${sg(r6(r.cnt-r.att))} ${esc(umL(r.a.um))}</span>`).join("")}</span><span class="q">${df.length}</span></div>
 <div class="irow ko"><span><b>Non trovati → 0</b>${nt.map(r=>`<br><span class="note">${esc(r.a.n)}${r.pos!==iZona?" ("+esc(nomeP(r.pos))+")":""}: ${fmt(r.att)} ${esc(umL(r.a.um))}</span>`).join("")}</span><span class="q">${nt.length}</span></div>
 ${nt.length?'<p class="note">Controlla i non trovati: se un articolo c\'è ma l\'hai saltato, torna indietro e contalo.</p>':""}
 <p class="err" id="cErr"></p><div class="btns2"><button class="go" id="cOk">Conferma chiusura</button><button class="go alt" id="cNo">Torna alla conta</button></div>
 <button class="sm" id="cAnn" style="margin-top:10px">Annulla la conta senza cambiare le giacenze</button></div>`}
async function iChiudiOk(){const B=$("cOk");B.disabled=true;try{const n=await irpc("op_conta_chiudi",{p_zona:iZona});iChiudi=false;iCassa=null;toast(`Zona chiusa: ${n} giacenze aggiornate`);await loadAll()}catch(e){$("cErr").textContent=errMsg(e);B.disabled=false}}
/* foglio della zona da stampare */
function iFoglio(){const z=zRow(iZona),c=contaDi(iZona),R=attesi(iZona).sort((x,y)=>String(x.a.n).localeCompare(String(y.a.n),"it"));
 const w=open("","_blank");if(!w){toast("Consenti le finestre a comparsa per stampare");return}
 w.document.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Foglio zona ${esc(z.nome)}</title><style>@page{size:A4;margin:12mm}body{font:10pt Arial,sans-serif;color:#111}h1{font-size:20pt;margin:0}table{border-collapse:collapse;width:100%;margin:8px 0 14px}th,td{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eee}.mv td{height:22px}.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:8px}</style></head><body>
 <div class="top"><div><h1>Zona ${esc(z.nome)}</h1><div>Contata ${c?.chiusa_il?"il "+new Date(c.chiusa_il).toLocaleDateString("it-IT")+" da "+esc(c.chiusa_chi||""):"—"} · stampato il ${new Date().toLocaleDateString("it-IT")}</div></div><div>Magazzino PDR</div></div>
 <table><tr><th>Codice</th><th>Articolo</th><th>Cassa</th><th>Quantità</th></tr>${R.map(r=>`<tr><td>${esc(r.a.cod||"")}</td><td>${esc(r.a.n)}</td><td>${r.pos===iZona?"—":esc(nomeP(r.pos))}</td><td>${fmt(r.q)} ${esc(umL(r.a.um))}</td></tr>`).join("")||'<tr><td colspan="4">Zona vuota</td></tr>'}</table>
 <b>Movimenti fatti senza telefono</b> — scrivi una riga e registrala nell'app appena puoi, poi spunta l'ultima colonna
 <table class="mv"><tr><th style="width:12%">Data</th><th style="width:15%">Nome</th><th style="width:16%">Movimento</th><th>Articolo</th><th style="width:10%">Quantità</th><th style="width:8%">App ✓</th></tr>${"<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>".repeat(14)}</table>
 <script>onload=()=>print()<\/script></body></html>`);w.document.close()}
/* eventi */
$("iZone").addEventListener("click",e=>{const b=e.target.closest("[data-iz]");if(!b)return;iZona=b.dataset.iz;iCassa=null;iForm=null;iChiudi=false;iOpen=null;inventario();if(innerWidth<900){$("iL").hidden=true;scrollTo(0,0)}});
$("iScanAll").onclick=()=>scanApri(c=>{if(c?.k==="zona"){iZona=c.cod;iCassa=null;iForm=null;inventario();if(innerWidth<900)$("iL").hidden=true;return false}if(c?.k==="cassa"){const z=zRow("C"+c.n);if(z?.dentro){iZona=z.dentro;iCassa=null;inventario();if(innerWidth<900)$("iL").hidden=true;return false}}scanMsg("Scansiona l'etichetta di una zona",false);return true},"Scansiona la zona");
$("iR").addEventListener("click",async e=>{const t=e.target;let b;
 if(t.closest("#ibk")){$("iL").hidden=false;iZona=null;iCassa=null;iForm=null;iChiudi=false;izona();return}
 if(t.closest("#iScanZ")){$("iScanAll").click();return}
 if(t.closest("#iApri")){t.closest("#iApri").disabled=true;try{await irpc("op_conta_apri",{p_zona:iZona});await loadAll()}catch(er){toast(errMsg(er))}return}
 if(t.closest("#iFoglio")){iFoglio();return}
 if(t.closest("#iScan")){iForm=null;scanApri(iScanCb,iCassa?"Scansiona gli articoli della "+nomeP(iCassa):"Scansiona casse, scatole e pezzi");return}
 if(t.closest("#iCassaOk")){const cz=zRow(iCassa);iCassa=cz?.dentro&&isCollo(cz.dentro)?cz.dentro:null;iForm=null;izona();return}
 if(t.closest("#iAddA")){iCerca();return}
 if(b=t.closest("[data-ic]")){iCassa=b.dataset.ic;iForm=null;izona();return}
 if(b=t.closest("[data-io]")){iOpen=iOpen===b.dataset.io?null:b.dataset.io;izona();return}
 if(b=t.closest("[data-iadd]")){const [id,pos]=b.dataset.iadd.split("|");const a=ARTS.find(x=>x.id===id);if(a)iFormApri(a,pos);return}
 if(b=t.closest("[data-idel]")){try{await irpc("op_conta_togli",{p_id:+b.dataset.idel});CRIGHE=CRIGHE.filter(r=>r.id!=b.dataset.idel);izona()}catch(er){toast(errMsg(er))}return}
 if(b=t.closest("[data-isel]")){const a=ARTS.find(x=>x.id===b.dataset.isel);if(!a)return;
  if(iEan){const e=iEan;iEan=null;try{await eanAggiungi(a,e);toast(`Codice a barre ${e} associato a ${a.cod||a.n}`)}catch(er){toast(errMsg(er))}}
  const a2=ARTS.find(x=>x.id===b.dataset.isel)||a;iFormApri(a2,iCassa||iZona);return}
 if(t.closest("#fOk")){iFormOk(false);return}if(t.closest("#fPiena")){iFormOk(true);return}if(t.closest("[data-fstd]")){iFormStd(t.closest("[data-fstd]"));return}if(t.closest("#fNo")){iForm=null;iEan=null;izona();return}
 if(t.closest("#iChiudi")){iForm=null;iChiudi=true;izona();$("iBox").scrollIntoView({behavior:"smooth",block:"center"});return}
 if(t.closest("#cNo")){iChiudi=false;izona();return}if(t.closest("#cOk")){iChiudiOk();return}
 if(t.closest("#cAnn")){if(!confirmBox("cAnn","Annullare la conta? Le scansioni fatte si perdono e le giacenze restano come prima."))return;try{await irpc("op_conta_annulla",{p_zona:iZona});iChiudi=false;await loadAll()}catch(er){toast(errMsg(er))}return}});
$("iR").addEventListener("input",e=>{if(e.target.closest(".ibox"))iFormCalc();if(e.target.id==="iQ")iCercaList()});
let iEan=null;
function iCerca(){iForm=null;iChiudi=false;$("iBox").innerHTML=`<div class="ibox">${iEan?`<p class="note" style="margin:0 0 6px"><b>Codice a barre ${esc(iEan)}</b> non ancora associato. Scegli l'articolo: il codice resta associato e la prossima volta basta scansionarlo.</p>`:""}<label for="iQ">Cerca l'articolo da aggiungere${iCassa?" alla "+esc(nomeP(iCassa)):""}</label><input id="iQ" type="search" autocomplete="off" placeholder="nome o codice"><ul class="elist" id="iQL"></ul><button class="go alt" id="fNo">Annulla</button></div>`;$("iQ").focus()}
function iCercaList(){const qq=$("iQ").value.trim().toLowerCase().split(/\s+/).filter(Boolean);const L=qq.length?ARTS.filter(a=>qq.every(w=>[a.n,a.cod,a.cod_sito,a.mat,...(a.ean||[])].join(" ").toLowerCase().includes(w))).slice(0,40):[];
 $("iQL").innerHTML=L.map(a=>`<li><button data-isel="${esc(a.id)}">${esc(a.cod||"—")} <span class="note">${esc(a.n)}</span></button></li>`).join("")}
let cbArm=null;function confirmBox(id,msg){if(cbArm===id){cbArm=null;return true}cbArm=id;toast(msg+" Tocca di nuovo per confermare.");setTimeout(()=>{if(cbArm===id)cbArm=null},4000);return false}

/* ---------- indirizzi: ogni pagina ha il suo link ---------- */
const VN={B:"blocchi",S:"spedizioni",C:"contatti",P:"listino",I:"inventario",Q:"etichette",A:"articoli",T:"materiali",F:"fornitori",Y:"tipologie",K:"codifiche",G:"gruppi",Z:"zone",O:"arrivi",M:"movimenti",E:"esporta",H:"guida",U:"utenti"};
let curV="A",routing=false;
function hashOf(){const v=curV,p=[VN[v]],q=new URLSearchParams();if(!p[0])return location.hash;
 if(v==="A"){if(sel&&sel!=="__new")p.push(sel);if(cat)q.set("cat",cat);if(filt)q.set("tip",filt);if(svc)q.set("f",svc.slice(1));if(soloDisp)q.set("disp","1")}
 if(v==="T"){if(matSel)p.push(matSel);if(mCat)q.set("cat",mCat);if(mTip)q.set("tip",mTip)}
 if(v==="F"&&fSel!=null)p.push(fSel);if(v==="Y"&&ySel)p.push(ySel);if(v==="G"&&gSel)p.push(gSel);if(v==="Z"&&zSel)p.push(zSel);if(v==="B"&&bSel)p.push(bSel);
 if(v==="K"){p.push(kTipo);if(kSel&&kSel!=="__new")p.push(kSel)}
 if(v==="H")p.push(gParte);if(v==="I"&&iZona)p.push(iZona);
 const qs=q.toString();return "#/"+p.map(x=>encodeURIComponent(x)).join("/")+(qs?"?"+qs:"")}
function urlSync(){if(routing||!me||!curV)return;const h=hashOf();if(location.hash===h)return;
 const k=x=>String(x).split("?")[0];history[k(h)!==k(location.hash)?"pushState":"replaceState"](null,"",h);
 document.title="Magazzino PDR"+(curV==="A"&&sel&&ARTS.find(a=>a.id===sel)?" · "+ARTS.find(a=>a.id===sel).n:curV==="T"&&matSel?" · "+matSel:"")}
const vaiSu=id=>{if(innerWidth<900)$(id)?.scrollIntoView()};
function applyHash(){const h=location.hash;if(!h.startsWith("#/")||!me)return false;if(h===hashOf()&&!$(VIEWS.find(x=>x[0]===curV)?.[1]||"vA").hidden)return true;
 const [path,qs]=h.slice(2).split("?"),p=path.split("/").map(x=>{try{return decodeURIComponent(x)}catch{return x}}),q=new URLSearchParams(qs||"");
 if(p[0]==="casse"&&p[1]){p[0]="zone";p[1]="C"+String(p[1]).padStart(4,"0")}
 const v=Object.keys(VN).find(k=>VN[k]===p[0]);if(!v||$("tab"+v).hidden)return false;
 routing=true;try{
  if(v==="A"){cat=q.get("cat")||"";filt=q.get("tip")||"";svc=q.get("f")?"!"+q.get("f"):"";soloDisp=q.get("disp")==="1";SUB={};
   if(p[1]&&ARTS.some(a=>a.id===p[1])){if(sel!==p[1])posSel="";sel=p[1];edit=false;tab("A");chips();sub();list();detail();openR()}
   else{sel=null;edit=false;$("colL").hidden=false;$("colR").innerHTML="";tab("A");chips();sub();list()}}
  else{if(v==="T"){mCat=q.get("cat")||"";mTip=q.get("tip")||"";matSel=p[1]&&MATS.some(m=>m.cod===p[1])?p[1]:null}
   if(v==="F")fSel=p[1]!=null&&p[1]!==""?(isNaN(+p[1])?p[1]:+p[1]):null;
   if(v==="Y")ySel=p[1]||null;if(v==="G")gSel=p[1]||null;
   if(v==="K"){kTipo=KT.some(x=>x[0]===p[1])?p[1]:"finitura";kSel=p[2]||null}
   if(v==="Z"){zSel=p[1]&&PL[p[1]]!=null?p[1]:null;$("zL").hidden=!!(zSel&&innerWidth<900);if(!zSel)$("zR").innerHTML=""}
   if(v==="B"){bSel=p[1]&&PIETRE.some(x=>x.cod===p[1])?p[1]:null;bForm=null}
   if(v==="H")gParte=["codici","magazzino"].includes(p[1])?p[1]:"manuale";
   if(v==="I"){iZona=p[1]&&zRow(p[1])&&!isCassa(p[1])?p[1]:null;iCassa=null;iForm=null;iChiudi=false;$("iL").hidden=!!(iZona&&innerWidth<900)}
   tab(v);
   if(v==="T"&&matSel)vaiSu("matF");if(v==="F"&&fSel!=null)vaiSu("fF");if(v==="Y"&&ySel)vaiSu("yF");if(v==="K"&&kSel)vaiSu("kF");if(v==="G"&&gSel)vaiSu("gF")}
 }finally{routing=false}
 urlSync();return true}
addEventListener("popstate",()=>applyHash());addEventListener("hashchange",()=>applyHash());
for(const ev of["click","change"])document.addEventListener(ev,()=>setTimeout(urlSync,30));
async function condividi(){urlSync();const u=location.href,t=document.title;
 try{if(navigator.share){await navigator.share({title:t,url:u});return}await navigator.clipboard.writeText(u);toast("Link copiato")}catch(e){if(e?.name!=="AbortError")prompt("Copia il link:",u)}}
document.addEventListener("click",e=>{if(e.target.closest("[data-share]"))condividi();if(e.target.closest("[data-lbl]")&&sel&&sel!=="__new"){eTipo="articoli";if(!eSel.has(sel))eSel.set(sel,1);eStart=1;tab("Q");scrollTo(0,0)}});
const openR=()=>{if(innerWidth<900){$("colL").hidden=true;scrollTo(0,0)}};
const apri=id=>{CLONE=null;sel=id;edit=false;tab("A");list();detail();openR()};
$("list").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(!b)return;if(sel!==b.dataset.id){posSel=""}apri(b.dataset.id)});
$("newA").onclick=()=>{CLONE=null;sel="__new";edit=false;list();detail();openR();$("eN")?.focus()};
$("colR").addEventListener("click",e=>{const t=e.target;
 if(t.closest("#bk")){CLONE=null;$("colL").hidden=false;sel=null;edit=false;list();$("colR").innerHTML="";return}
 if(t.closest("#phI")){const l=$("lb");l.querySelector("img").src=t.closest("#phI").src;l.hidden=false;return}
 const gm=t.closest("[data-gomat]");if(gm){matSel=gm.dataset.gomat;matDisp=false;$("qm").value="";tab("T");if(innerWidth<900)$("matF").scrollIntoView();else document.querySelector(`[data-m="${CSS.escape(matSel)}"]`)?.scrollIntoView({block:"center"});return}
 if(t.closest("#edB")){edit=true;detail();return}
 if(t.closest("#cpB")){const a=ARTS.find(x=>x.id===sel);if(!a||!P.staff())return;CLONE=cloneOf(a);sel="__new";edit=false;detail();scrollTo(0,0);$("eN")?.focus();return}
 if(t.closest("#sitoAgg")){sitoAggiorna(t.closest("#sitoAgg"));return}
 if(t.closest("#delB")){eliminaArt();return}
 if(t.closest("#kitB")){kitEdit(ARTS.find(x=>x.id===sel));return}
 const ga=t.closest("[data-goart]");if(ga){if(ARTS.some(x=>x.id===ga.dataset.goart)){posSel="";apri(ga.dataset.goart)}return}
 if(t.closest("#eanAdd")){const a=ARTS.find(x=>x.id===sel);if(a)eanScan(a);return}
 if(t.closest("#fotoX")){rimuoviFoto();return}
 if(t.closest("#fotoNo")){$("fotoBox").innerHTML="";return}
 if(t.closest("#fotoOk")){rimuoviFotoOk();return}
 if(t.closest("#delNo")){$("delBox").innerHTML="";return}
 if(t.closest("#delOk")){eliminaOk();return}
 if(t.closest("#eOk")){saveEdit();return}
 if(t.closest("#eNo")){if(sel==="__new"&&CLONE&&ARTS.some(x=>x.id===CLONE.src)){sel=CLONE.src;CLONE=null;edit=false;list();detail();return}if(sel==="__new"){CLONE=null;sel=null;$("colL").hidden=false;$("colR").innerHTML="";list()}else{edit=false;detail()}return}
 if(t.closest("#opX")){$("opDlg")?.close();return}
 const qm=t.closest("[data-qm]");if(qm){const a=ARTS.find(x=>x.id===sel),pu=pzUnit(a),nm=qm.dataset.qm,old=qModo(a);if(!pu||nm===old)return;const v=parseQ();QM={id:a.id,t:tipo,m:nm};
  if(!isNaN(v)&&$("fq").value.trim()!==""){$("fq").value=String(nm==="pz"?Math.ceil(v/pu.area-1e-6):r3(v*pu.area)).replace(".",",")}
  document.querySelectorAll("[data-qm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.qm===nm));$("fqL").textContent=`${tipo==="conta"?"Quantità contata":"Quantità"} (${nm==="pz"?pu.n:umL(a.um)})`;$("fq").focus();preview();return}
 const s=t.closest(".seg [data-t]");if(s){tipo=s.dataset.t;opOpen=true;$("opDlg")?.close();detail();return}
 const p=t.closest("[data-p]");if(p&&P.staff()){posSel=p.dataset.p;if(tipo==="impegnativa"||tipo==="ordine")tipo="scarico";detail();$("fq")?.focus();return}
 if(t.closest("#gob")){if(!t.closest("#gob").disabled)submit();return}
 const ev=t.closest("[data-ev]");if(ev){impAction(ev.dataset.ev,"ev");return}const pr=t.closest("[data-pr]");if(pr){impAction(pr.dataset.pr,"pr");return}
 const an=t.closest("[data-an]");if(an){impAction(an.dataset.an,"an");return}
 const oa=t.closest("[data-oa]");if(oa){ordAction(oa.dataset.oa,"oa");return}
 const ox=t.closest("[data-ox]");if(ox){ordAction(ox.dataset.ox,"ox")}});
$("colR").addEventListener("input",e=>{if(e.target.closest("#ef")){const t=e.target;if(t.id==="eC")t.dataset.man=t.value.trim()?"1":"";if(t.id==="eTN")efTip();else if(t.dataset.cc||t.id==="nmC"||t.id==="eC")codAuto();return}if(e.target.id==="fp")posSel=e.target.value;if(e.target.closest(".oa"))return;preview()});
$("colR").addEventListener("change",e=>{const t=e.target;
 if(t.matches("[data-rivsel]")){RIVSEL=t.value;try{localStorage.setItem("pdr-rivsel",RIVSEL)}catch{};applyRiv();detail();return}
 if(t.dataset.om){if(t.value)rpc("op_ord_mag",{p_id:+t.dataset.om,p_mag:t.value},"Magazzino di arrivo: "+MAG[t.value]).then(ok=>{if(ok)detail()});return}
 if(t.name==="fmag"){preview();return}if(t.id==="fp"){posSel=t.value;preview()}if(t.id==="fp2")preview();
 if(t.id==="eM"){$("nm").hidden=t.value!=="__new";if(t.value==="__new")$("nmC").focus();codAuto()}
 if(t.id==="eT")setTimeout(efTip);if(t.dataset.cc)codAuto();
 if(t.dataset.nuovo){const n=$(t.dataset.nuovo);n.hidden=t.value!=="__new";if(!n.hidden)n.focus()}
 if(t.matches("[data-up]")&&t.files?.[0])upFoto(t.files[0])});
$("colR").addEventListener("submit",e=>e.preventDefault());
$("colR").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("#op input")){e.preventDefault();if(!$("gob").disabled)submit()}});
$("lb").onclick=()=>{$("lb").hidden=true};
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("lb").hidden=true});
$("qf").addEventListener("input",forns);
$("qy").addEventListener("input",tipi);
$("qk").addEventListener("input",codif);
$("gdBody").addEventListener("click",e=>{const b=e.target.closest("[data-mshare]");if(b)condividiFile("guida/manuale-"+b.dataset.mshare+".pdf",b.dataset.mt)});
$("gseg").addEventListener("click",e=>{const b=e.target.closest("[data-gp]");if(!b)return;gParte=b.dataset.gp;guida()});
$("kseg").addEventListener("click",e=>{const b=e.target.closest("[data-kt]");if(!b)return;kTipo=b.dataset.kt;kSel=null;$("qk").value="";codif()});
$("kods").addEventListener("click",e=>{const r=e.target.closest("[data-k]");if(!r)return;kSel=r.dataset.k;codif();if(innerWidth<900)$("kF").scrollIntoView({behavior:"smooth"})});
$("newK").onclick=()=>{kSel="__new";kForm();$("kS")?.focus();if(innerWidth<900)$("kF").scrollIntoView({behavior:"smooth"})};
$("kF").addEventListener("click",e=>{const t=e.target;if(t.closest("#kOk")){kSave();return}if(t.closest("#kNo")){kSel=null;codif();return}if(t.closest("#kDel")){kDel();return}if(t.closest("#kDelNo")){$("kDelBox").innerHTML="";return}if(t.closest("#kDelOk"))kDelOk()});
$("pend").addEventListener("click",e=>{if(e.target.closest("#pendGo")){tab("U");$("pend").hidden=true}});
$("grps").addEventListener("click",e=>{const u=e.target.closest("[data-gu]");if(u){gSposta(+u.dataset.gu,-1);return}const d=e.target.closest("[data-gd]");if(d){gSposta(+d.dataset.gd,1);return}
 const r=e.target.closest("[data-g]");if(!r)return;gSel=r.dataset.g;gruppi();if(innerWidth<900)$("gF").scrollIntoView({behavior:"smooth"})});
$("gF").addEventListener("input",e=>{if(e.target.id==="gN")gWarn()});
$("gF").addEventListener("change",e=>{if(e.target.id==="gD")$("gDelBox").innerHTML=""});
$("gF").addEventListener("click",e=>{const t=e.target;if(t.closest("#gOk")){gRinomina();return}if(t.closest("#gDel")){gElimina();return}if(t.closest("#gDelNo")){$("gDelBox").innerHTML="";return}
 if(t.closest("#gDelOk")){const d=$("gD").value;t.closest("#gDelOk").disabled=true;gRpc("op_gruppo_rinomina",{p_old:gSel,p_new:d,p_elimina:true},`Gruppo eliminato: zone spostate in ${d}`,d);return}
 const z=t.closest("[data-gz]");if(z){zSel=z.dataset.gz;$("qz").value="";tab("Z")}});
$("tipi").addEventListener("click",e=>{const r=e.target.closest("[data-y]");if(!r)return;ySel=r.dataset.y;tipi();if(innerWidth<900)$("yF").scrollIntoView({behavior:"smooth"})});
$("yF").addEventListener("input",e=>{if(e.target.id==="yN")yWarn()});
$("yF").addEventListener("change",e=>{if(e.target.id==="yD")$("yDelBox").innerHTML=""});
$("yF").addEventListener("click",e=>{const t=e.target;if(t.closest("#yOk")){yRinomina();return}if(t.closest("#yDel")){yElimina();return}if(t.closest("#yDelNo")){$("yDelBox").innerHTML="";return}if(t.closest("#yDelOk")){yEliminaOk();return}
 const gm=t.closest("[data-gomat]");if(gm){matSel=gm.dataset.gomat;mcFor=matSel;mcTip=ySel;matDisp=false;$("qm").value="";tab("T")}});
$("newF").onclick=()=>{fSel="__new";forns();if(innerWidth<900)$("fF").scrollIntoView({behavior:"smooth"})};
$("forns").addEventListener("click",e=>{if(e.target.closest("[data-fdel]"))return;const r=e.target.closest("[data-fo]");if(!r)return;fSel=+r.dataset.fo;forns();if(innerWidth<900)$("fF").scrollIntoView({behavior:"smooth"})});
$("fF").addEventListener("click",e=>{const t=e.target;if(t.closest("[data-fx],[data-gof]"))return;
 if(t.closest("#fOk")){saveForn();return}if(t.closest("#fNo")){fSel=null;forns();return}
 if(t.closest("#fDel")){eliminaForn();return}if(t.closest("#fDelNo")){$("fDelBox").innerHTML="";return}if(t.closest("#fDelOk")){eliminaFornOk();return}
 if(t.closest("#fmAdd")){fornMat($("fmS").value,true);return}
 const x=t.closest("[data-fmx]");if(x){fornMat(x.dataset.fmx,false);return}
 const s=t.closest("[data-fma]");if(s){fornMat(s.dataset.fma,true);return}
 const gm=t.closest("[data-gomat]");if(gm){matSel=gm.dataset.gomat;matDisp=false;$("qm").value="";tab("T");if(innerWidth<900)$("matF").scrollIntoView();return}
 const ar=t.closest("[data-fart]");if(ar){posSel="";apri(ar.dataset.fart)}});
$("mchips").addEventListener("click",e=>{let b;if(e.target.closest("[data-mdisp]")){mDisp=!mDisp;mats();return}if(b=e.target.closest("[data-c]")){if(mCat!==b.dataset.c)mTip="";mCat=b.dataset.c}else if(b=e.target.closest("[data-mt]"))mTip=b.dataset.mt;else return;mats()});
$("matF").addEventListener("click",e=>{if(e.target.closest("#scNuova")){kTipo="scelta";kSel="__new";tab("K");return}const g2=e.target.closest("[data-gomat2]");if(g2){matSel=g2.dataset.gomat2;mats();return}const c=e.target.closest("[data-mct]");if(c){mcTip=c.dataset.mct;matForm();return}const b=e.target.closest("[data-mt]");if(!b)return;mTip=b.dataset.mt;mats()});
$("mats").addEventListener("click",e=>{const r=e.target.closest("[data-m]");if(!r)return;matSel=r.dataset.m;matForm();document.querySelectorAll("#mats .it").forEach(b=>b.setAttribute("aria-current",b.dataset.m===matSel));const vc=r.dataset.mv&&document.getElementById("var-"+r.dataset.mv);if(vc)vc.scrollIntoView({behavior:"smooth",block:"center"});else if(innerWidth<900)$("matF").scrollIntoView({behavior:"smooth"})});
$("matF").addEventListener("click",e=>{const t=e.target;if(t.closest("[data-gof],[data-fx],[data-fadd]"))return;if(t.closest("#mOk"))saveMat();if(t.closest("#mNo")){matSel=null;matForm()}
 if(t.closest("#mphI")){const l=$("lb");l.querySelector("img").src=t.closest("#mphI").src;l.hidden=false}
 if(t.closest("#mfotoX"))rimuoviFotoMat();if(t.closest("#mfotoNo"))$("mBox").innerHTML="";if(t.closest("#mfotoOk"))rimuoviFotoMatOk();
 if(t.closest("[data-md]")){matDisp=!matDisp;matForm();return}
 if(t.closest("#mDel")){eliminaMat();return}if(t.closest("#mDelNo")){$("mDelBox").innerHTML="";return}if(t.closest("#mDelOk")){eliminaMatOk();return}
 const a=t.closest("[data-ma]");if(a){posSel="";apri(a.dataset.ma);return}
 const ve=t.closest("[data-vedit]");if(ve){const m=MATS.find(x=>x.cod===matSel),v=m&&varOf(m.cod,ve.dataset.vedit),f=document.querySelector(`[data-vform="${CSS.escape(ve.dataset.vedit)}"]`);if(v&&f)f.innerHTML=varFormH(m,v);return}
 const vn=t.closest("[data-vno]");if(vn){vn.closest("[data-vform]").innerHTML="";return}
 const vs=t.closest("[data-vsave]");if(vs){varSave(vs);return}
 const vd=t.closest("[data-vdel]");if(vd){varDel(vd.dataset.vdel,false);return}
 const vk=t.closest("[data-vdelok]");if(vk){varDel(vk.dataset.vdelok,true);return}
 const vg=t.closest("[data-vgo]");if(vg){e.preventDefault();document.getElementById("var-"+vg.dataset.vgo)?.scrollIntoView({behavior:"smooth",block:"center"});return}
 const vi=t.closest("[data-vimg]");if(vi){const l=$("lb");l.querySelector("img").src=vi.src;l.hidden=false}});
$("matF").addEventListener("change",e=>{if(e.target.matches("[data-mup]")&&e.target.files?.[0])upFotoMat(e.target.files[0]);if(e.target.matches("[data-vup]")&&e.target.files?.[0])varFoto(e.target.dataset.vup,e.target.files[0])});
$("zones").addEventListener("click",e=>{const b=e.target.closest("[data-z]");if(!b)return;zSel=b.dataset.z;zones();if(innerWidth<900){$("zL").hidden=true;scrollTo(0,0)}});
$("zAdd").addEventListener("click",nuovaZona);$("cAdd").addEventListener("click",()=>nuovoCollo(""));
$("zNew").addEventListener("click",e=>{if(e.target.closest("#cOk2"))nuovoColloOk();if(e.target.closest("#cNo2"))$("zNew").innerHTML=""});
$("zNew").addEventListener("click",e=>{if(e.target.closest("#zOk"))nuovaZonaOk();if(e.target.closest("#zNo"))$("zNew").innerHTML=""});
$("zNew").addEventListener("change",e=>{if(e.target.id==="zG")$("zGN").hidden=e.target.value!=="__new"});
$("zR").addEventListener("change",e=>{if(e.target.id==="zmG")$("zmGN").hidden=e.target.value!=="__new"});
$("zR").addEventListener("click",e=>{if(e.target.closest("#zMod")){modZona();return}if(e.target.closest("#zmOk")){modZonaOk();return}if(e.target.closest("#zmNo")){$("zModBox").innerHTML="";return}if(e.target.closest("#zDel")){eliminaZona();return}if(e.target.closest("#zDelNo")){$("zDelBox").innerHTML="";return}if(e.target.closest("#zDelOk")){eliminaZonaOk();return}
 if(e.target.closest("#zCsOk")){const d=$("zCs").value;if(!d){toast("Scegli dove spostarlo");return}rpc("op_collo",{p_n:zSel.replace(/^C/,""),p_tipo:null,p_dove:d},"Collo spostato");return}
 if(e.target.closest("#zSpOk")){rpc("op_collo_sped",{p_cod:zSel,p_rif:$("zSp").value},"Spedizione salvata");return}
 if(e.target.closest("#zCtOk")){rpc("op_collo",{p_n:zSel.replace(/^C/,""),p_tipo:$("zCt").value,p_dove:null},"Tipo cambiato");return}
 if(e.target.closest("#cOk2")){nuovoColloOk();return}if(e.target.closest("#cNo2")){$("zNew").innerHTML="";return}
 if(e.target.closest("#zbk")){$("zL").hidden=false;zSel=null;zones();$("zR").innerHTML="";return}
 const b=e.target.closest("[data-za]");if(!b)return;posSel=zSel;tipo=P.staff()?"scarico":tipo;apri(b.dataset.za)});
$("ords").addEventListener("click",e=>{const r=e.target.closest("[data-oo]");if(r){posSel="";apri(r.dataset.oo)}});
$("vU").addEventListener("click",e=>{const t=e.target;const b=t.closest("[data-pw]");if(b){pwForm(b.dataset.pw);return}
 if(t.closest("#pwOk")){pwOk(t.closest("#pwOk").dataset.uid);return}
 if(t.closest("#pwNo")){const r=t.closest("[data-pwrow]");if(r)r.hidden=true;t.closest(".pwbox,.prev")?.remove()}});
$("vU").addEventListener("click",e=>{const b=e.target.closest("[data-scok]");if(b)setSconti(b.dataset.scok);const d=e.target.closest("[data-dagok]");if(d)salvaDati(d.dataset.dagok,d.closest("[data-dag]"))});
$("vU").addEventListener("change",e=>{const s=e.target.closest("[data-ag]");if(s)rpc("set_agente",{p_uid:s.dataset.ag,p_agente:s.value||null},"Agente di riferimento salvato")});
$("vU").addEventListener("change",e=>{if(e.target.closest("[data-sc]"))return;const s=e.target.closest("[data-ru]");if(s)chiediRuolo(s);if(e.target.id==="impF"&&e.target.files?.[0])importa(e.target.files[0])});
$("whoami").addEventListener("change",e=>{if(e.target.id==="simSel")simula(e.target.value)});
$("simbar").addEventListener("click",e=>{if(e.target.closest("#simX"))simula(null)});
$("whoami").addEventListener("click",e=>{if(e.target.closest("#accB"))accDlg()});

/* ---------- ruolo visibile (l'amministratore può simulare le altre viste) ---------- */
let EXPT=null;
function applyRole(){const E=$("exp");if(!EXPT)EXPT=[E.textContent,E.previousElementSibling.textContent];
 $("nav").hidden=false;$("fabScan").hidden=false;$("tabM").hidden=!P.staff();$("tabS").hidden=!P.staff();$("tabB").hidden=!P.staff();$("tabF").hidden=!P.staff();$("tabY").hidden=!P.adm();$("tabK").hidden=!P.adm();$("tabG").hidden=!P.adm();$("expM").hidden=!P.staff();$("tabU").hidden=!P.utenti();$("expR").hidden=!P.staff();$("newA").hidden=!P.staff();
 $("tabE").hidden=!P.staff();$("tabQ").hidden=!P.etic();$("tabI").hidden=!P.staff();$("tabO").hidden=!P.staff();$("tabZ").hidden=!P.staff();
 E.textContent=P.staff()?EXPT[0]:"Scarica Excel disponibilità";E.previousElementSibling.textContent=P.staff()?EXPT[1]:"Scarica un file Excel con un articolo per riga: dati della scheda e disponibilità totale, con filtri già attivi.";
 document.body.classList.toggle("adm",P.adm());if(!P.utenti())$("pend").hidden=true;
 /* durante la simulazione il menu «Vedi come» sparisce: la vista è identica a quella del ruolo simulato (un cliente non ha scelte di vista) */
 if($("simSel"))$("simSel").hidden=!!SIM;
 const b=$("simbar");b.hidden=!SIM;b.innerHTML=SIM?`Stai vedendo l'app come la vede un <b>${esc(RUOLI[SIM])}</b>. I dati sono quelli veri: quello che registri resta a tuo nome. <button id="simX">Torna alla tua vista</button>`:""}
function simula(r){SIM=r&&r!==ROLE&&(SOTTO[ROLE]||[]).includes(r)?r:null;applySim();lsTipo=null;sel=null;edit=false;filt="";cat="";svc="";SUB={};mCat="";mTip="";$("colL").hidden=false;$("colR").innerHTML="";if($("simSel"))$("simSel").value=SIM||ROLE;applyRole();tab("A");render();scrollTo(0,0)}

/* ---------- avvio ---------- */
let starting=false;
async function start(){if(starting)return;starting=true;try{await start0()}finally{starting=false}}
async function start0(){
 const{data:{session}}=await sb.auth.getSession();
 if(!session){mostraLogin("in");return}
 me=session.user.id;
 const{data:pr,error:prE}=await sb.from("profili").select("*").eq("id",me).maybeSingle();
 if(prE){views(null);$("nav").hidden=true;$("vL").hidden=false;$("lf").innerHTML=`<h2 style="font-size:24px">Connessione non riuscita</h2><p>Non riesco a leggere il tuo profilo (${esc(errMsg(prE))}).</p><button class="go" onclick="location.reload()">Riprova</button>`;return}
 ROLE=pr?.ruolo||"attesa";MYNAME=pr?.nome||session.user.email;MYPROF=pr;
 if(pr)sb.rpc("segna_accesso",{p_disp:dispTxt()}).then(()=>{},()=>{});
 const w=$("whoami");w.hidden=false;w.innerHTML=`<button class="sm acctb" id="accB" aria-haspopup="dialog" title="Il mio account: dati, password, privacy, esci"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg><span>${esc(MYNAME)}</span></button>`;$("infoB").hidden=false;
 if(ROLE==="attesa"){views(null);$("nav").hidden=true;$("kp").innerHTML="";$("vL").hidden=false;
  $("lf").innerHTML=`<h2 style="font-size:26px">Registrazione ricevuta</h2><p>Ciao ${esc(MYNAME)}, il tuo account è attivo ma l'amministratore non ti ha ancora assegnato un ruolo. Appena lo farà questa pagina si aggiornerà da sola: puoi lasciarla aperta.</p><button class="go alt" onclick="location.reload()">Ricarica</button>`;
  const tA=setInterval(async()=>{try{const{data}=await sb.rpc("mio_ruolo");if(data&&data!=="attesa"){clearInterval(tA);location.reload()}}catch{}},20000);return}
 applyRole();
 tab("A");$("kp").innerHTML="<span>Caricamento…</span>";
 try{await loadAll()}catch(e){$("kp").innerHTML=`<span class="err">Errore di lettura: ${esc(errMsg(e))}</span>`;$("kp").hidden=false;return}
 if(!applyHash())urlSync();
 if(MYPROF&&!MYPROF.privacy_ver)setTimeout(()=>privacyDlg(true),600);
 sb.channel("magazzino").on("postgres_changes",{event:"*",schema:"public"},ricarica).subscribe()}

const cfg=window.PDR_CONFIG||{};
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||/INCOLLA/.test(cfg.SUPABASE_URL+cfg.SUPABASE_ANON_KEY)){
 $("vL").hidden=false;$("lf").innerHTML=`<h2 style="font-size:24px">App da configurare</h2><p>Manca il collegamento a Supabase: compila <b>config.js</b> con l'URL del progetto e la chiave pubblica (anon). Le istruzioni sono nel README.</p>`}
else{sb=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 sb.auth.onAuthStateChange((ev)=>{if(ev==="PASSWORD_RECOVERY")mostraLogin("nuova");else if(ev==="SIGNED_IN"&&!me)start();else if(ev==="SIGNED_OUT"){me=null}});
 if(!/type=recovery/.test(location.hash))start()}

/* scansione della posizione dentro il dialogo operazione */
document.addEventListener("click",e=>{const b=e.target.closest("[data-scanpos]");if(!b)return;const id=b.dataset.scanpos;
 scanApri(c=>{let k=null;if(c&&c.k==="zona")k=c.cod;else if(c&&c.k==="cassa")k=cassaCod(c.n);
  if(!k||PL[k]==null){scanMsg(c&&c.k==="art"?"Questa è l'etichetta di un articolo: inquadra quella della zona o del collo.":"Zona o collo non trovato: riprova o scegli dal menu.",false);return true}
  const s=$(id);if(s){s.value=k;if(id==="fp")posSel=k;preview()}toast("Posizione: "+PL[k]);return false},"Inquadra l'etichetta della zona o del collo")});
document.addEventListener("click",e=>{const b=e.target.closest("[data-appr]");if(!b)return;const s=document.querySelector(`[data-ru="${CSS.escape(b.dataset.appr)}"]`);if(!s)return;s.value=b.dataset.r;chiediRuolo(s)});
document.addEventListener("click",e=>{if(e.target.closest("[data-etno]")){e.target.closest(".etdopo")?.remove();return}if(e.target.closest("[data-etcolli]")){eTipo="casse";eStart=1;tab("Q");scrollTo(0,0)}});

/* aiuto contestuale: apre il manuale del ruolo alla sezione giusta */
function aiutoDove(){const r=manRuolo(),man=(MANUALI.find(m=>m[0]===r)||[])[1]||"cliente",staff=["admin","pdr"].includes(r);
 const v=[...document.querySelectorAll("#nav button[aria-pressed=true]")].map(b=>b.id.slice(3))[0]||"A";
 const dlg=document.querySelector("#opDlg[open]");
 if($("scan")&&!$("scan").hidden)return[man,"Scansionare un'etichetta"];
 if(dlg)return tipo==="impegnativa"?[man,"Impegnative"]:staff?["magazzino","Operazioni di magazzino"]:[man,"La scheda dell'articolo"];
 if(v==="I")return["inventario",null];
 if(v==="Z"||v==="S")return["colli",null];
 if(v==="Q")return r==="agente"?[man,"Etichette per campioni e consegne"]:staff?["inventario","Le etichette"]:[man,null];
 if(v==="U"||v==="F"||v==="Y"||v==="K"||v==="G")return r==="admin"?["amministratore","Amministrazione"]:[man,null];
 if(v==="P")return[man,"I prezzi"];if(v==="T")return[man,"Materiali"];if(v==="E")return[man,"Impegnative"];
 if(v==="A"&&sel&&sel!=="__new")return[man,"La scheda dell'articolo"];if(v==="A")return[man,"Trovare un articolo"];
 return[man,null]}
function aiuto(){const[m,h]=aiutoDove();window.open(`guida/manuale-${m}.html${h?"#:~:text="+encodeURIComponent(h):""}`,"_blank","noopener")}
document.addEventListener("click",e=>{if(e.target.closest("[data-aiuto]")){e.preventDefault();aiuto()}});
(()=>{const b=document.createElement("button");b.type="button";b.className="aiuto";b.dataset.aiuto="1";b.setAttribute("aria-label","Aiuto su questa schermata");b.title="Aiuto su questa schermata";b.textContent="?";b.hidden=true;document.body.appendChild(b);
 const mo=()=>{b.hidden=!me||ROLE==="attesa"||!$("vL").hidden};setInterval(mo,1500);mo()})();

/* vista dell'elenco articoli: elenco o griglia con foto grandi (ricordata sul dispositivo) */
function vistaBtn(){const g=VISTA==="griglia";document.querySelectorAll(".vistab").forEach(b=>{b.setAttribute("aria-pressed",g);b.title=g?"Mostra come elenco":"Mostra come griglia con foto grandi";b.innerHTML=g?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Elenco</span>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg><span>Griglia</span>'})}
document.addEventListener("click",e=>{if(!e.target.closest(".vistab"))return;VISTA=VISTA==="griglia"?"elenco":"griglia";lsSet("pdr.vista",VISTA);list();if(!$("vT").hidden)mats();if(!$("vP").hidden)listino()});
/* dal listino si apre la scheda dell'articolo */
document.addEventListener("click",e=>{const b=e.target.closest("[data-goart]");if(b)location.hash="#/articoli/"+encodeURIComponent(b.dataset.goart)});

/* ---------- area "Il mio account": dati, password, privacy, uscita ---------- */
async function accDlg(){let D=$("accDlg");if(!D){D=document.createElement("dialog");D.id="accDlg";D.className="opdlg";D.style.setProperty("--oc","#1b1a19");document.body.appendChild(D);D.addEventListener("click",e=>{if(e.target===D)D.close()})}
 const p=MYPROF||{};const esterno=["rivenditore","impresa","progettista","cliente"].includes(ROLE);
 D.innerHTML=`<div class="opdh"><div><b>Il mio account</b><span>${esc(p.email||"")} · ${esc(RUOLI[ROLE]||"")}</span></div><button type="button" class="opx" data-accx aria-label="Chiudi">✕</button></div>
 <div style="padding:14px 18px 18px;overflow:auto;max-height:calc(100dvh - 120px)">
  <h3 class="acch">I miei dati</h3>
  <div data-dag="${esc(me)}"><div class="row2"><div><label>Nome e cognome</label><input data-k="nome" value="${esc(p.nome||"")}"></div><div><label>${ROLE==="agente"?"Ditta (se presente)":"Azienda"}</label><input data-k="azienda" value="${esc(p.azienda||"")}"></div></div>
  <div class="row2"><div><label>Telefono</label><input data-k="telefono" type="tel" value="${esc(p.telefono||"")}"></div><div><label>Email di contatto</label><input data-k="email" type="email" value="${esc(p.email_ct||p.email||"")}"></div></div>
  ${esterno&&p.piva?`<p class="note" style="margin:6px 0 0">P.IVA ${esc(p.piva)}: per cambiarla scrivi a Pietre di Rapolano.</p>`:""}
  <p class="note" style="margin:6px 0 0">Per entrare nell'app resta ${esc(p.email||"")}.${ROLE==="agente"?" Questi dati li vedono i clienti che segui.":""}</p>
  <button class="sm" data-accsalva style="margin-top:10px">Salva i miei dati</button></div>
  ${(SOTTO[ROLE]||[]).length?`<h3 class="acch">Vedi l'app come</h3><select id="simSel" aria-label="Vedi l'app come"><option value="${ROLE}">La mia vista (${esc(RUOLI[ROLE])})</option>${SOTTO[ROLE].map(r=>`<option value="${r}" ${r===SIM?"selected":""}>${esc(RUOLI[r])}</option>`).join("")}</select><p class="note" style="margin:6px 0 0">Per aiutare un collega: vedi l'app con le sue sezioni e i suoi prezzi.</p>`:""}
  <h3 class="acch">Accesso e privacy</h3>
  <div class="btnrow"><button class="sm" data-accpw>Cambia password</button><button class="sm" data-accpriv>Privacy e consensi</button></div>
  <p class="note" style="margin:6px 0 0">${p.privacy_ver?"Informativa confermata"+(p.marketing?" · email promozionali: sì":" · email promozionali: no"):"Informativa ancora da confermare"}.</p>
  <h3 class="acch">Uscita</h3>
  <button class="sm accesci" data-accesci>Esci da questo dispositivo</button>
 </div>`;
 if(!D.open)D.showModal()}
document.addEventListener("click",async e=>{const t=e.target;
 if(t.closest("[data-accapri]")){accDlg();return}
 const D=$("accDlg");if(!D||!D.contains(t))return;
 if(t.closest("[data-accx]")){D.close();return}
 if(t.closest("[data-accpw]")){D.close();mostraLogin("nuova");return}
 if(t.closest("[data-accpriv]")){D.close();privacyDlg(false);return}
 if(t.closest("[data-accesci]")){D.close();esci();return}
 if(t.closest("[data-accsalva]")){const box=D.querySelector("[data-dag]");if(await salvaDati(me,box)){try{const{data:pr}=await sb.from("profili").select("*").eq("id",me).maybeSingle();if(pr){MYPROF=pr;MYNAME=pr.nome||MYNAME;const s=$("accB")?.querySelector("span");if(s)s.innerHTML=`${esc(MYNAME)} · <b>${esc(RUOLI[ROLE])}</b>`}}catch{}accDlg()}}});

/* ---------- Stampe: indice di tutto quello che si stampa, per lavoro ---------- */
function stampeIdx(){const B=$("stIdx");if(!B)return;const st=P.staff();
 const v=(t,d,az,cond=true)=>cond?`<div class="sti"><b>${t}</b><span>${d}</span>${az}</div>`:"";
 const go=(k,l)=>tabVis(k)?`<button class="sm" data-stgo="${k}">${l} →</button>`:"";
 const qui=(id,l)=>`<button class="sm" data-stqui="${id}">${l} ↓</button>`;
 B.innerHTML=`<h2 style="font-size:22px">Stampe</h2><p class="note" style="margin:4px 0 12px">Tutto quello che si stampa, diviso per lavoro. Ogni stampa si fa anche dal punto in cui serve (scheda articolo, arrivo merce, inventario, spedizioni).</p>
 <div class="stgrid">
  <div class="stg"><h3>Etichette e cartellini</h3>
   ${v("Etichette articoli","Fogli Avery, laser al 100%: su pezzi, scatole, campioni.",qui("eseg","Prepara"))}
   ${v("Zone e colli","Una volta per zona; colli in serie numerata, all'arrivo merce.",qui("eseg","Prepara"),st)}
   ${v("Cartellini sala mostra","A6 su carta normale, da plastificare, con o senza prezzo.",qui("eseg","Prepara"),st)}</div>
  <div class="stg"><h3>Lavoro in magazzino</h3>
   ${v("Giacenze di magazzino","Completo, per area o per zona: da tenere sulla scrivania e per le verifiche al volo.",qui("gzC","Prepara"),st)}
   ${v("Lista di prelievo","Impegnative aperte con posizione e casella ✓.",qui("impC","Prepara"),st)}
   ${v("Lista colli e segnacolli","Lista dei colli con peso per il trasportatore e il DDT; segnacollo A6 per ogni collo (destinatario, riferimento, collo 1/N).",go("S","Spedizioni"),st)}
   ${v("Blocchi e lastre presso i laboratori","Elenco A4 per laboratorio con misure, peso o m² e casella «Visto», da confrontare con l'elenco che manda il laboratorio.",go("B","Blocchi e lastre"),st)}
   ${v("Foglio della zona","Inventario: cosa c'è in una zona, da firmare e archiviare.",go("I","Inventario"),st)}
   ${v("Riepilogo inventario","Zone contate, differenze trovate e zone ancora da contare: da firmare per la chiusura.",'<button class="sm" data-rinv>Stampa</button>',st)}</div>
  <div class="stg"><h3>Per clienti e ufficio</h3>
   ${v("Listino prezzi","PDF a schede con foto, con i prezzi del tuo ruolo.",go("P","Listino"))}
   ${v("Scheda articolo","Una pagina con foto, misure e i prezzi che scegli: dalla scheda dell'articolo, pulsante Stampa.",go("A","Articoli"))}
   ${v("Manuali e codici","Il manuale del tuo ruolo e la spiegazione dei codici.",go("H","Guida"))}
   ${v("File Excel","Giacenze, riordino, movimenti, materiali: per controlli e contabilità, non per la stampa.",go("E","Esporta"),st)}</div>
 </div>`}
document.addEventListener("click",e=>{const g=e.target.closest("[data-stgo]");if(g){tab(g.dataset.stgo);scrollTo(0,0);return}
 const q=e.target.closest("[data-stqui]");if(q){$(q.dataset.stqui)?.closest("section")?.scrollIntoView({behavior:"smooth",block:"start"})}});

/* pannello Informazioni (numeri del magazzino) e scelta "Vedi come" dal pannello account */
document.addEventListener("click",e=>{const b=e.target.closest("#infoB");const k=$("kp");if(!k)return;
 if(b){k.hidden=!k.hidden;b.setAttribute("aria-expanded",!k.hidden);return}
 if(!k.hidden&&!e.target.closest("#kp")){k.hidden=true;$("infoB")?.setAttribute("aria-expanded","false")}});
document.addEventListener("change",e=>{if(e.target.id!=="simSel"||!e.target.closest("#accDlg"))return;$("accDlg").close();simula(e.target.value)});

/* ---------- stampa giacenze di magazzino: completo, per area, per zona ---------- */
let gzMode="tutto",gzSel=new Set(),gzOrd="zona",gzVer=true;
const gzZone=()=>ZONE.filter(z=>z.tipo==="zona");
const gzAree=()=>GRUPPI.map(([g,f])=>[g,gzZone().filter(z=>f(z.cod))]).filter(x=>x[1].length);
function gzZoneScelte(){if(gzMode==="area")return gzAree().filter(([g])=>gzSel.has("g:"+g)).flatMap(x=>x[1]);if(gzMode==="zona")return gzZone().filter(z=>gzSel.has("z:"+z.cod));return gzAree().flatMap(x=>x[1])}
function gzCard(){const B=$("gzC");if(!B)return;B.hidden=!P.staff();if(!P.staff())return;
 const chip=(k,l,n)=>`<button type="button" data-gzs="${esc(k)}" aria-pressed="${gzSel.has(k)}">${esc(l)}${n!=null?` <span class="note">${n}</span>`:""}</button>`;
 const pieno=z=>attesi(z.cod).length;
 let scelta="";
 if(gzMode==="area")scelta=`<div class="chips gzch">${gzAree().map(([g,zs])=>chip("g:"+g,g,zs.filter(pieno).length+"/"+zs.length)).join("")}</div>`;
 if(gzMode==="zona")scelta=gzAree().map(([g,zs])=>`<p class="note" style="margin:8px 0 4px"><b>${esc(g)}</b></p><div class="chips gzch">${zs.map(z=>chip("z:"+z.cod,z.nome,pieno(z)||"vuota")).join("")}</div>`).join("");
 const Z=gzZoneScelte(),righe=Z.reduce((s,z)=>s+attesi(z.cod).length,0);
 B.innerHTML=`<h2 style="font-size:22px">Giacenze di magazzino</h2><p class="note" style="margin:4px 0 10px">Su A4, da tenere sulla scrivania o in mano per le verifiche al volo. È la situazione del momento della stampa.</p>
 <label>Cosa stampare</label><div class="gseg" role="group">${[["tutto","Tutto il magazzino"],["area","Per area"],["zona","Per zona"]].map(([k,l])=>`<button type="button" data-gzm="${k}" aria-pressed="${k===gzMode}">${l}</button>`).join("")}</div>
 ${scelta}
 <label style="margin-top:12px">Ordine</label><div class="gseg" role="group"><button type="button" data-gzo="zona" aria-pressed="${gzOrd==="zona"}">Per zona: giro di verifica</button><button type="button" data-gzo="art" aria-pressed="${gzOrd==="art"}">Per articolo: totali e posizioni</button></div>
 <label class="chk" style="margin:10px 0 0"><input type="checkbox" id="gzVer" ${gzVer?"checked":""}> Colonna «Contato» da compilare a penna</label>
 <p style="font-weight:600;margin:12px 0 4px">${Z.length?`${Z.length} ${Z.length===1?"zona":"zone"} · ${righe} ${righe===1?"riga":"righe"}`:"Scegli almeno un'area o una zona."}</p>
 <button class="go" id="gzOk" style="max-width:360px" ${Z.length?"":"disabled"}>Stampa giacenze</button>`}
function gzStampa(){const Z=gzZoneScelte();if(!Z.length){toast("Scegli cosa stampare");return}
 const w=open("","_blank");if(!w){toast("Consenti le finestre a comparsa per stampare");return}
 const qn=(v,a)=>`${fmt(r6(v))} ${esc(umL(a.um))}`,ver=gzVer?'<td class="v"></td>':"",verH=gzVer?'<th class="v">Contato</th>':"";
 const titolo=gzMode==="tutto"?"Giacenze · tutto il magazzino":gzMode==="area"?"Giacenze · "+gzAree().filter(([g])=>gzSel.has("g:"+g)).map(x=>x[0]).join(", "):"Giacenze · "+(Z.length<=6?Z.map(z=>z.nome).join(", "):Z.length+" zone");
 const quando=new Date().toLocaleString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
 let body="",nR=0;
 if(gzOrd==="zona"){const aree=gzAree().map(([g,zs])=>[g,zs.filter(z=>Z.includes(z))]).filter(x=>x[1].length);
  for(const[g,zs]of aree){body+=`<h2>${esc(g)}</h2>`;
   for(const z of zs){const R=attesi(z.cod).filter(r=>!r.a.is_kit).sort((x,y)=>(x.pos===z.cod?0:1)-(y.pos===z.cod?0:1)||String(nomeP(x.pos)).localeCompare(String(nomeP(y.pos)),"it",{numeric:true})||String(x.a.cod||x.a.n).localeCompare(String(y.a.cod||y.a.n),"it",{numeric:true}));nR+=R.length;
    body+=`<div class="z"><h3>${esc(z.nome)} <small>${R.length?R.length+(R.length===1?" riga":" righe"):"vuota"}</small></h3>${R.length?`<table><tr><th style="width:24%">Codice</th><th>Articolo</th><th style="width:17%">Collo</th><th class="n" style="width:13%">Quantità</th>${verH}</tr>${R.map(r=>`<tr><td class="c">${esc(r.a.cod||"")}</td><td>${esc(r.a.n)}</td><td>${r.pos===z.cod?"":esc(zRow(r.pos)?.nome||r.pos)}</td><td class="n">${qn(r.q,r.a)}</td>${ver}</tr>`).join("")}</table>`:""}</div>`}}}
 else{const pos=new Set(Z.flatMap(z=>posDi(z.cod)));const tutto=gzMode==="tutto";
  const L=ARTS.filter(a=>!a.is_kit).map(a=>{const ps=Object.entries(a.g||{}).filter(([k,v])=>+v&&pos.has(k));return{a,ps,tot:ps.reduce((s,[,v])=>s+(+v),0)}}).filter(x=>x.tot>0)
   .sort((x,y)=>(ordA(x.a)-ordA(y.a))||String(x.a.cod||x.a.n).localeCompare(String(y.a.cod||y.a.n),"it",{numeric:true}));nR=L.length;let cur=null;
  body+=`<table><tr><th style="width:17%">Codice</th><th>Articolo</th><th style="width:22%">Dove</th><th class="n" style="width:10%">${tutto?"Fisico":"Qui"}</th>${tutto?'<th class="n" style="width:8%">Impegn.</th><th class="n" style="width:8%">Dispon.</th>':""}${verH}</tr>`;
  for(const x of L){const k=tipGrp(x.a);if(k!==cur){cur=k;body+=`<tr class="g"><td colspan="${(tutto?6:4)+(gzVer?1:0)}">${esc(k)}</td></tr>`}
   body+=`<tr><td class="c">${esc(x.a.cod||"")}</td><td>${esc(x.a.n)}</td><td class="d">${x.ps.map(([k,v])=>`${esc(PL[k]||k)} <b>${fmt(v)}</b>`).join(" · ")}</td><td class="n">${qn(x.tot,x.a)}</td>${tutto?`<td class="n">${impT(x.a)?fmt(impT(x.a)):""}</td><td class="n">${fmt(disp(x.a))}</td>`:""}${ver}</tr>`}
  body+="</table>"}
 w.document.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${esc(titolo)}</title><style>@page{size:A4;margin:11mm 10mm 12mm}body{font:9pt Arial,sans-serif;color:#111;margin:0}
 .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:5px;margin-bottom:6px}h1{font-size:16pt;margin:0}.top small{color:#555}
 h2{font-size:11pt;text-transform:uppercase;letter-spacing:.06em;margin:12px 0 4px;border-bottom:1.5px solid #111;padding-bottom:2px}h3{font-size:10.5pt;margin:8px 0 3px}h3 small{font-weight:400;color:#666}
 .z{break-inside:avoid}table{border-collapse:collapse;width:100%;margin:0 0 4px}th,td{border:1px solid #aaa;padding:2.5px 5px;text-align:left;vertical-align:top}th{background:#eee;font-size:8pt}
 td.n,th.n{text-align:right;white-space:nowrap}td.c{font-family:"Courier New",monospace;font-size:8pt}td.d{font-size:8pt}th.v,td.v{width:10%}tr{break-inside:avoid}tr.g td{background:#f3f3f3;font-weight:700;text-transform:uppercase;font-size:8pt;letter-spacing:.05em}
 .fine{margin-top:10px;font-size:8pt;color:#555;display:flex;justify-content:space-between}</style></head><body>
 <div class="top"><div><h1>${esc(titolo)}</h1><small>${gzOrd==="zona"?"Ordinato per zona":"Ordinato per articolo"} · ${nR} ${nR===1?"riga":"righe"} · situazione del ${esc(quando)}</small></div><div><b>Pietre di Rapolano</b><br><small>Magazzino PDR · ${esc(MYNAME)}</small></div></div>
 ${body||"<p>Nessuna giacenza nelle zone scelte.</p>"}
 <div class="fine"><span>Le quantità sono quelle registrate nell'app al momento della stampa. Le differenze si correggono nell'app con una conta fisica.</span><span>Verificato da ______________ il ________</span></div>
 <script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close()}
document.addEventListener("click",e=>{const t=e.target;if(!t.closest("#gzC"))return;let b;
 if(b=t.closest("[data-gzm]")){gzMode=b.dataset.gzm;gzSel=new Set();gzCard();return}
 if(b=t.closest("[data-gzo]")){gzOrd=b.dataset.gzo;gzCard();return}
 if(b=t.closest("[data-gzs]")){const k=b.dataset.gzs;gzSel.has(k)?gzSel.delete(k):gzSel.add(k);gzCard();return}
 if(t.closest("#gzOk")){gzStampa();return}});
document.addEventListener("change",e=>{if(e.target.id==="gzVer")gzVer=e.target.checked});

/* ---------- segnacollo di spedizione: A6, 4 per foglio A4 ---------- */
document.addEventListener("input",e=>{if(e.target.id==="spDest"&&spSel)lsSet("pdr.dest."+spSel,e.target.value)});
async function spSegna(){const cs=ZONE.filter(z=>z.tipo!=="zona"&&z.sped===spSel).sort((x,y)=>x.cod.localeCompare(y.cod));if(!cs.length){toast("Nessun collo");return}
 const L=await pdfLibs(),LOGOB=await imgData("logo.png");const d=new jspdf.jsPDF({unit:"mm",format:"a4"});{const T0=d.text.bind(d);d.text=(t,...r)=>T0(typeof t==="string"?t.replace(/²/g,"q"):t,...r)}
 const dest=String($("spDest")?.value||"").split(/\n/).map(s=>s.trim()).filter(Boolean).slice(0,6),N=cs.length,CW=105,CH=148.5,M=5;
 const tip=Object.fromEntries(TIPICOLLO);
 cs.forEach((z,i)=>{const k=i%4;if(i&&!k)d.addPage();const x0=(k%2)*CW,y0=Math.floor(k/2)*CH,x=x0+M,w=CW-2*M;let y=y0+M;
  const root=zonaDiF(z.cod),tiv=root==="TIVOLI"||/tivoli/i.test(zRow(root)?.gruppo||"");
  const c=contenuto(z.cod),kgT=c.reduce((s,x)=>s+(kgDi(x.a,x.q)||0),0);
  /* testata */
  d.setFillColor(27,26,25);d.rect(x,y,w,13,"F");try{d.addImage(LOGOB,"PNG",x+3,y+2.6,34,7.8)}catch{}
  d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(11);d.text("SEGNACOLLO",x+w-3,y+8.3,{align:"right"});d.setTextColor(30);y+=18;
  /* mittente */
  d.setFont("helvetica","normal");d.setFontSize(6.5);d.setTextColor(110);d.text("MITTENTE",x,y);d.setTextColor(30);y+=4;
  d.setFont("helvetica","bold");d.setFontSize(8.5);d.text("PDR srl Pietre di Rapolano",x,y);y+=3.8;d.setFont("helvetica","normal");d.setFontSize(8);
  d.text(tiv?"Via Lago del Trasimeno 2, 00010 Tivoli (RM)":"Via dei Catinai 88, 50125 Firenze (FI)",x,y);y+=3.6;d.text("info@pietredirapolano.com",x,y);y+=6;
  /* destinatario */
  d.setFontSize(6.5);d.setTextColor(110);d.text("DESTINATARIO",x,y);d.setTextColor(30);y+=1.5;
  d.setDrawColor(30);d.setLineWidth(.5);d.rect(x,y,w,44);
  if(dest.length){let yy=y+7;dest.forEach((r,j)=>{d.setFont("helvetica",j?"normal":"bold");d.setFontSize(j?11:13);const t=d.splitTextToSize(r,w-6)[0];d.text(t,x+3,yy);yy+=j?6:7})}
  y+=50;
  /* riferimento, collo n/N, peso, QR */
  const qS=30,qx=x+w-qS;try{qrDraw(d,urlCassa(z.cod.replace(/^C/,"")),qx,y,qS,L.Q)}catch{}
  d.setFontSize(6.5);d.setTextColor(110);d.text("RIFERIMENTO",x,y+2);d.setTextColor(30);d.setFont("helvetica","bold");d.setFontSize(12);d.text(d.splitTextToSize(String(spSel),w-qS-4)[0],x,y+8);
  d.setFont("helvetica","normal");d.setFontSize(6.5);d.setTextColor(110);d.text("COLLO",x,y+15);d.setTextColor(30);d.setFont("helvetica","bold");d.setFontSize(26);d.text(`${i+1} / ${N}`,x,y+26);
  d.setFont("helvetica","normal");d.setFontSize(8.5);d.text(`${tip[z.tipo]||"Collo"} ${z.nome}${kgT?" · circa "+kg(kgT)+" kg di merce":""}`,x,y+32);
  /* linee di taglio */
  d.setDrawColor(170);d.setLineWidth(.2);d.setLineDashPattern([1.5,1.5],0);if(k%2===0)d.line(CW,y0+2,CW,y0+CH-2);if(k<2)d.line(x0+2,CH,x0+CW-2,CH);d.setLineDashPattern([],0)});
 d.save("Segnacolli "+String(spSel).replace(/[^\w\s-]/g,"")+".pdf");toast("PDF pronto: stampa al 100%")}

/* ---------- riepilogo di fine inventario: zone contate, differenze, zone da contare ---------- */
async function riepInv(){if(!P.staff())return;const w=open("","_blank");if(!w){toast("Consenti le finestre a comparsa per stampare");return}
 w.document.write('<p style="font:14px Arial">Preparo il riepilogo…</p>');
 let M=[];try{const{data,error}=await sb.from("movimenti").select("*").eq("t","conta").like("nota","Inventario zona %").order("ts");if(error)throw error;M=data||[]}catch(e){w.document.body.innerHTML=`<p style="font:14px Arial">Riepilogo non creato: ${esc(errMsg(e))}</p>`;return}
 const zs=ZONE.filter(z=>z.tipo==="zona"),quando=new Date().toLocaleString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
 const chiuse=zs.filter(z=>contaDi(z.cod)?.stato==="chiusa"),incorso=zs.filter(z=>contaDi(z.cod)&&contaDi(z.cod).stato!=="chiusa"),dafare=zs.filter(z=>!contaDi(z.cod));
 const art=id=>ARTS_ALL.find(a=>a.id===id)||ARTS.find(a=>a.id===id);
 let nDiff=0,body="";
 for(const[g,f]of GRUPPI){const L=chiuse.filter(z=>f(z.cod));if(!L.length)continue;body+=`<h2>${esc(g)}</h2>`;
  for(const z of L){const c=contaDi(z.cod),t0=c.chiusa_il?new Date(c.chiusa_il).getTime():0;
   const D=M.filter(m=>m.nota==="Inventario zona "+z.cod&&(!t0||Math.abs(new Date(m.ts).getTime()-t0)<5000));nDiff+=D.length;
   const nr=CRIGHE.filter(r=>r.zona===z.cod).length;
   body+=`<div class="z"><h3>${esc(z.nome)} <small>chiusa il ${c.chiusa_il?new Date(c.chiusa_il).toLocaleDateString("it-IT"):"—"}${c.chiusa_chi?" da "+esc(c.chiusa_chi):""} · ${nr} ${nr===1?"riga contata":"righe contate"} · ${D.length?D.length+(D.length===1?" differenza":" differenze"):"nessuna differenza"}</small></h3>
   ${D.length?`<table><tr><th style="width:20%">Codice</th><th>Articolo</th><th style="width:15%">Posizione</th><th class="n" style="width:11%">Registrato</th><th class="n" style="width:11%">Contato</th><th class="n" style="width:11%">Differenza</th></tr>${D.map(m=>{const a=art(m.art)||{},df=(+m.dopo||0)-(+m.prima||0);return `<tr><td class="c">${esc(a.cod||"")}</td><td>${esc(m.n||a.n||"")}</td><td>${esc(m.p===z.cod?"—":(zRow(m.p)?.nome||m.p||""))}</td><td class="n">${fmt(m.prima)}</td><td class="n">${fmt(m.dopo)}</td><td class="n ${df<0?"neg":"pos"}">${df>0?"+":""}${fmt(df)} ${esc(umL(m.um||a.um))}</td></tr>`}).join("")}</table>`:""}</div>`}}
 const lista=L=>L.map(z=>esc(z.nome)).join(", ")||"nessuna";
 w.document.open();w.document.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Riepilogo inventario ${esc(new Date().toLocaleDateString("it-IT"))}</title><style>@page{size:A4;margin:11mm 10mm 12mm}body{font:9pt Arial,sans-serif;color:#111;margin:0}
 .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:5px;margin-bottom:8px}h1{font-size:16pt;margin:0}.top small{color:#555}
 .sum{display:flex;gap:18px;margin:6px 0 10px}.sum div{border:1px solid #aaa;padding:6px 10px}.sum b{display:block;font-size:15pt}
 h2{font-size:11pt;text-transform:uppercase;letter-spacing:.06em;margin:12px 0 4px;border-bottom:1.5px solid #111;padding-bottom:2px}h3{font-size:10.5pt;margin:8px 0 3px}h3 small{font-weight:400;color:#555}
 .z{break-inside:avoid}table{border-collapse:collapse;width:100%;margin:0 0 4px}th,td{border:1px solid #aaa;padding:2.5px 5px;text-align:left}th{background:#eee;font-size:8pt}td.n,th.n{text-align:right;white-space:nowrap}td.c{font-family:"Courier New",monospace;font-size:8pt}td.neg{color:#b00;font-weight:700}td.pos{font-weight:700}tr{break-inside:avoid}
 .alt{margin-top:12px}.alt p{margin:3px 0}.firme{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:22px}.firme div{border-top:1px solid #111;padding-top:3px;font-size:8pt;color:#555}</style></head><body>
 <div class="top"><div><h1>Riepilogo inventario</h1><small>situazione del ${esc(quando)}</small></div><div><b>Pietre di Rapolano</b><br><small>Magazzino PDR · ${esc(MYNAME)}</small></div></div>
 <div class="sum"><div><b>${chiuse.length} / ${zs.length}</b>zone contate</div><div><b>${incorso.length}</b>in conta</div><div><b>${dafare.length}</b>da contare</div><div><b>${nDiff}</b>giacenze corrette</div></div>
 ${body||"<p>Nessuna zona ancora chiusa.</p>"}
 <div class="alt"><p><b>In conta (non chiuse):</b> ${lista(incorso)}</p><p><b>Da contare:</b> ${lista(dafare)}</p></div>
 <p style="font-size:8pt;color:#555;margin-top:8px">«Registrato» è la quantità che l'app aveva prima della conta, «Contato» quella trovata: alla chiusura della zona l'app ha corretto la giacenza. Le righe senza differenza non sono elencate.</p>
 <div class="firme"><div>Contato da</div><div>Verificato da</div><div>Data</div></div>
 <script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close()}
document.addEventListener("click",e=>{if(e.target.closest("[data-rinv]"))riepInv()});

/* ---------- scheda articolo stampabile (A4, per il cliente) ---------- */
async function schedaStampa(){const a=ARTS.find(x=>x.id===sel);if(!a)return;const w=open("","_blank");if(!w){toast("Consenti le finestre a comparsa per stampare");return}
 w.document.write('<p style="font:14px Arial">Preparo la scheda…</p>');
 let qr="";try{await carica("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js");const q=qrcode(0,"M");q.addData(urlArt(a.id));q.make();qr=q.createDataURL(4,0)}catch{}
 const st=P.staff(),T=lsTipi(),nomeT=t=>t==="listino"?"Listino":lt2(t);
 const PR=T.map(t=>[t,lsPrezzo(a,t)]).filter(x=>x[1]);
 const m=matOf(a.mat),righe=[["Codice",a.cod],["Codice sito / precedente",a.cod_sito&&a.cod_sito!==a.cod?a.cod_sito:""],["Dimensioni",dimT(a)?dimT(a)+" cm":""],["Materiale",matTxt(a)],["Finitura",finTxt(a)],["Tipologia",a.tip],["Unità di vendita",umL(a.um)]].filter(x=>x[1]);
 const oggi=new Date().toLocaleDateString("it-IT");
 w.document.open();w.document.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${esc(a.n)} · Pietre di Rapolano</title><style>@page{size:A4;margin:12mm}body{font:10.5pt Arial,sans-serif;color:#111;margin:0}
 .bar{position:sticky;top:0;background:#f3f3f3;border-bottom:1px solid #ccc;padding:8px 12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:13px}.bar button{font:600 13px Arial;padding:7px 16px;border-radius:99px;border:0;background:#1b1a19;color:#fff;cursor:pointer}
 @media print{.bar{display:none}}
 .pg{max-width:186mm;margin:0 auto;padding:10px 0}.hd{display:flex;justify-content:space-between;align-items:center;background:#1b1a19;color:#fff;padding:10px 14px}.hd img{height:34px}.hd span{font-size:9pt;letter-spacing:.1em;text-transform:uppercase}
 h1{font:400 24pt Georgia,serif;margin:14px 0 4px}.cod{display:inline-block;background:#111;color:#fff;font:700 11pt "Courier New",monospace;padding:3px 8px;border-radius:3px}
 .foto{margin:12px 0;height:105mm;background:#f2f0ec;display:grid;place-items:center;overflow:hidden}.foto img{max-width:100%;max-height:105mm;object-fit:contain}.foto span{color:#888}
 .cols{display:grid;grid-template-columns:1fr 62mm;gap:8mm;align-items:start}table{border-collapse:collapse;width:100%}td{padding:5px 6px;border-bottom:1px solid #ddd;vertical-align:top}td:first-child{color:#666;width:40%}
 .pz{border:1px solid #bbb;padding:8px 10px;margin-bottom:6px}.pz small{display:block;color:#666;font-size:8pt;text-transform:uppercase;letter-spacing:.06em}.pz b{font:400 17pt Georgia,serif}.pz i{font-style:normal;color:#555;font-size:8.5pt;display:block}
 .qr{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:8pt;color:#555}.qr img{width:24mm;height:24mm}
 .pie{margin-top:12mm;border-top:1px solid #111;padding-top:5px;font-size:8pt;color:#555;display:flex;justify-content:space-between;gap:10px}</style></head><body>
 <div class="bar"><b>Prezzi da stampare:</b>${PR.map(([t])=>`<label><input type="checkbox" data-pt="${t}" ${!st||t==="listino"?"checked":""}> ${esc(nomeT(t))}</label>`).join("")||"nessuno"}<button onclick="print()">Stampa</button></div>
 <div class="pg"><div class="hd"><img src="${esc(new URL("logo.png",location.href).href)}" alt="Pietre di Rapolano"><span>Scheda prodotto</span></div>
 <h1>${esc(a.n)}</h1>${a.cod?`<span class="cod">${esc(a.cod)}</span>`:""}
 <div class="foto">${a.foto?`<img src="${esc(a.fotoU)}" alt="">`:"<span>Foto non disponibile</span>"}</div>
 <div class="cols"><div><table>${righe.map(([l,v])=>`<tr><td>${esc(l)}</td><td>${esc(v)}</td></tr>`).join("")}</table></div>
 <div>${PR.map(([t,p])=>`<div class="pz" data-pz="${t}"><small>${esc(nomeT(t))}</small>${p.old?`<s style="color:#888">${esc(p.old)}</s> `:""}<b>${esc(p.txt)}</b><i>${esc(p.sub)}</i></div>`).join("")||(a.su_richiesta?'<div class="pz"><b>Prezzo su richiesta</b></div>':"")}
 ${qr?`<div class="qr"><img src="${qr}" alt=""><span>Inquadra per aprire la scheda aggiornata (serve un account del portale).</span></div>`:""}</div></div>
 <div class="pie"><span><b>PDR srl Pietre di Rapolano</b> · Via delle Cinque Vie 71/E, 50125 Firenze · info@pietredirapolano.com · www.pietredirapolano.com</span><span>Prezzi al ${oggi}</span></div></div>
 <script>const up=()=>document.querySelectorAll("[data-pt]").forEach(c=>{const e=document.querySelector('[data-pz="'+c.dataset.pt+'"]');if(e)e.style.display=c.checked?"":"none"});document.addEventListener("change",up);up()<\/script></body></html>`);w.document.close()}
document.addEventListener("click",e=>{if(e.target.closest("[data-schstampa]"))schedaStampa()});
/* ---------- blocchi e lastre presso laboratori e aziende terze (solo amministratore e utenti PDR) ---------- */
const LABG="Laboratori esterni",FAMP=["travertino","marmo","pietra","ceppo"],DENS={travertino:2.5,marmo:2.7,pietra:2.7,ceppo:2.7};
const STATOL={presente:"Presente",tagliato:"Tagliato",uscito:"Uscito"};
const pRow=c=>PIETRE.find(x=>x.cod===c);
const pM3=x=>x.l&&x.h&&x.p?x.l*x.h*x.p/1e6:null;
const pM2=x=>x.l&&x.h?x.l*x.h/1e4:null;
const pTon=x=>x.ton!=null?{v:+x.ton,st:false}:pM3(x)&&DENS[x.famiglia]?{v:pM3(x)*DENS[x.famiglia],st:true}:null;
const pMis=x=>[x.l,x.h,x.p].every(v=>v!=null)?`${fmt(x.l)}×${fmt(x.h)}×${fmt(x.p)} cm`:[x.l,x.h].every(v=>v!=null)?`${fmt(x.l)}×${fmt(x.h)} cm`:"";
const pTit=x=>(x.tipo==="blocco"?"Blocco ":"Lastra ")+x.cod;
const pDesc=x=>[x.famiglia,x.provenienza,x.tipo==="lastra"&&x.mat?x.mat+(matOf(x.mat)?" "+matOf(x.mat).nome:""):"",x.finitura,x.descr].filter(Boolean).join(" · ");
const pQta=x=>{if(x.tipo==="blocco"){const t=pTon(x),m=pM3(x);return [t?`${t.st?"circa ":""}${numIt(t.v,2,2)} t`:"",m?`${numIt(m,2,2)} m³${x.ton!=null?"":""}`:""].filter(Boolean).join(" · ")}const m=pM2(x);return m?numIt(m,2,2)+" m²":""};
const labZone=()=>ZONE.filter(z=>z.tipo==="zona"&&z.gruppo===LABG).sort((a,b)=>a.nome.localeCompare(b.nome,"it",{numeric:true}));
const zOpts=(v,vuota)=>{const L=labZone(),A=POS.filter(([k])=>zRow(k)?.tipo==="zona"&&zRow(k)?.gruppo!==LABG);
 return (vuota?`<option value="">${vuota}</option>`:"")+(L.length?`<optgroup label="${LABG}">${L.map(z=>`<option value="${esc(z.cod)}" ${z.cod===v?"selected":""}>${esc(z.nome)}</option>`).join("")}</optgroup>`:"")+`<optgroup label="Nostre zone">${A.map(([k,l])=>`<option value="${esc(k)}" ${k===v?"selected":""}>${esc(l)}</option>`).join("")}</optgroup>`};
const matOpts=v=>`<option value="">— da assegnare —</option>`+MATS.map(m=>`<option value="${esc(m.cod)}" ${m.cod===v?"selected":""}>${esc(m.cod)} ${esc(m.nome||"")}</option>`).join("");
const pNum=v=>{const s=String(v??"").trim().replace(/\s/g,"").replace(",",".");if(!s)return null;const n=+s;return isFinite(n)&&n>0?n:NaN};
function pFilt(){const qq=bF.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return PIETRE.filter(x=>(!bF.t||x.tipo===bF.t)&&(!bF.z||(bF.z==="__noi"?zRow(x.zona)?.gruppo!==LABG:x.zona===bF.z))&&(bF.s==="tutti"||(bF.s==="presente"?x.stato==="presente":x.stato!=="presente"))
  &&qq.every(w=>[x.cod,x.num_ext,x.famiglia,x.provenienza,x.descr,x.mat,matOf(x.mat)?.nome,x.finitura,x.riservato,x.blocco,nomeP(x.zona)].join(" ").toLowerCase().includes(w)))}
function pTot(L){const B=L.filter(x=>x.tipo==="blocco"),S=L.filter(x=>x.tipo==="lastra"),t=B.reduce((s,x)=>s+(pTon(x)?.v||0),0),st=B.some(x=>x.ton==null&&pTon(x)),m3=B.reduce((s,x)=>s+(pM3(x)||0),0),m2=S.reduce((s,x)=>s+(pM2(x)||0),0);
 return [B.length?`<b>${B.length}</b> ${B.length===1?"blocco":"blocchi"}${t?` · ${st?"circa ":""}${numIt(t,1,1)} t`:""}${m3?` · ${numIt(m3,2,2)} m³`:""}`:"",S.length?`<b>${S.length}</b> ${S.length===1?"lastra":"lastre"}${m2?` · ${numIt(m2,2,2)} m²`:""}`:""].filter(Boolean).join("<br>")||"Nessun blocco o lastra."}
function blocchi(){if(!P.staff())return;const L=pFilt();
 const chip=(k,v,l)=>`<button data-bf="${k}" data-bv="${v}" aria-pressed="${bF[k]===v}">${l}</button>`;
 let h=`<div class="card"><h2 style="font-size:22px">Blocchi e lastre</h2><p class="note" style="margin:4px 0 10px">Presso laboratori e aziende terze. Solo uso interno: li vedono l'amministratore e gli utenti PDR.</p>
 <div class="btnrow" style="margin:0 0 8px"><button class="sm" data-bnew="blocco">+ Blocco</button><button class="sm" data-bnew="lastra">+ Lastre</button><button class="sm" id="bLab">+ Laboratorio</button><button class="sm" id="bPdf">Stampa elenco</button></div><div id="bLabBox"></div>
 <input id="bQ" type="search" placeholder="Cerca codice, numero, cava, materiale, cliente…" aria-label="Cerca blocchi e lastre" value="${esc(bF.q)}">
 <div class="chips tchips">${chip("t","","Tutti")+chip("t","blocco","Blocchi")+chip("t","lastra","Lastre")}</div>
 <div class="chips tchips">${chip("s","presente","Presenti")+chip("s","usciti","Tagliati e usciti")+chip("s","tutti","Tutti")}</div>
 <label for="bZ">Dove</label><select id="bZ"><option value="">Tutti i laboratori e le zone</option>${labZone().map(z=>`<option value="${esc(z.cod)}" ${z.cod===bF.z?"selected":""}>${esc(z.nome)}</option>`).join("")}<option value="__noi" ${bF.z==="__noi"?"selected":""}>Nelle nostre zone</option></select>
 <p class="note" style="margin:8px 0 0">${pTot(L)}</p></div>`;
 const G=new Map();L.forEach(x=>{const k=x.zona||"";if(!G.has(k))G.set(k,[]);G.get(k).push(x)});
 const gk=[...G.keys()].sort((a,b)=>(zRow(a)?.gruppo===LABG?0:1)-(zRow(b)?.gruppo===LABG?0:1)||nomeP(a).localeCompare(nomeP(b),"it",{numeric:true}));
 h+=`<ul class="list">${gk.map(k=>`<li class="lcat">${esc(k?nomeP(k):"Senza posizione")}</li>`+G.get(k).sort((a,b)=>a.tipo.localeCompare(b.tipo)||a.cod.localeCompare(b.cod,"it",{numeric:true})).map(x=>`<li><button class="it wf${x.stato!=="presente"?" fuoriuso":""}" data-pc="${esc(x.cod)}" aria-current="${x.cod===bSel}">${x.foto?.[0]?`<img src="${esc(fotoUrl(x.foto[0]))}" alt="" loading="lazy">`:`<span class="ph0" aria-hidden="true"></span>`}<span><span class="n">${esc(pTit(x))}${x.num_ext?` <small class="note">n. ${esc(x.num_ext)}</small>`:""}</span><br><span class="m">${esc([pMis(x),pDesc(x)].filter(Boolean).join(" · "))}</span>${x.riservato?`<span class="kol" style="color:var(--car)">Riservato: ${esc(x.riservato)}</span>`:""}${x.stato!=="presente"?`<span class="kol">${esc(STATOL[x.stato])}${x.uscita_nota?" · "+esc(x.uscita_nota):""}</span>`:""}</span><span class="q">${esc(pQta(x))}</span></button></li>`).join("")).join("")||'<li class="note">Nessun blocco o lastra con questi filtri.</li>'}</ul>`;
 $("bL").innerHTML=h;$("bL").hidden=!!((bSel||bForm)&&innerWidth<900);bDet()}
function bDet(){const R=$("bR");if(bForm){R.innerHTML=bForm();return}const x=pRow(bSel);
 if(!x){R.innerHTML=`<h2 style="font-size:20px">Blocchi e lastre</h2><p class="note">Tocca un blocco o una lastra per vedere la scheda. Con <b>+ Laboratorio</b> crei la zona del laboratorio; con <b>+ Blocco</b> e <b>+ Lastre</b> registri quello che ci sta.</p><p class="note">Quando un blocco viene segato usa <b>Taglia</b> nella sua scheda: il blocco passa a «tagliato» e le lastre nascono collegate al blocco. Il materiale PDR si assegna alle lastre.</p>`;return}
 const fig=PIETRE.filter(y=>y.blocco===x.cod).sort((a,b)=>a.cod.localeCompare(b.cod,"it",{numeric:true})),t=pTon(x),dd=(l,v)=>v?`<dt>${l}</dt><dd>${v}</dd>`:"";
 R.innerHTML=`<button class="sm back" data-bbk>← Elenco</button><h2 style="font-size:24px">${esc(pTit(x))} <span class="pill ${x.stato==="presente"?"ok":""}" style="font-family:Roboto,sans-serif;vertical-align:middle">${esc(STATOL[x.stato])}</span></h2>
 <div class="pfoto">${(x.foto||[]).map((f,i)=>`<span><img src="${esc(fotoUrl(f))}" alt="" data-pzoom="${esc(fotoUrl(f))}"><button class="sm" data-pfdel="${i}" aria-label="Togli la foto">×</button></span>`).join("")}<label class="sm fb">+ Foto<input type="file" accept="image/*" id="bFoto" hidden multiple></label></div>
 <dl class="fl" style="margin-top:10px">${dd("Dove",x.zona?`<a href="#/zone/${esc(x.zona)}">${esc(nomeP(x.zona))}</a>`:"")}${dd("Numero",esc(x.num_ext||""))}${dd("Famiglia",esc(x.famiglia||""))}${dd("Cava / provenienza",esc(x.provenienza||""))}
 ${x.tipo==="lastra"?dd("Materiale PDR",x.mat?`<a href="#/materiali/${esc(x.mat)}">${esc(x.mat)} ${esc(matOf(x.mat)?.nome||"")}</a>`:'<span class="miss">da assegnare</span>')+dd("Finitura",esc(x.finitura||"")):""}
 ${dd("Descrizione",esc(x.descr||""))}${dd("Misure",esc(pMis(x)))}${x.tipo==="blocco"?dd("Peso",t?`${t.st?"circa ":""}${numIt(t.v,2,2)} t${t.st?` <small class="note">stimato dalle misure (${fmt(DENS[x.famiglia])} t/m³)</small>`:""}`:"")+dd("Volume",pM3(x)?`${numIt(pM3(x),2,2)} m³ <small class="note">indicativo</small>`:""):dd("Superficie",pM2(x)?numIt(pM2(x),2,2)+" m²":"")}
 ${dd("Dal blocco",x.blocco?`<button class="matlink" data-pc="${esc(x.blocco)}">${esc(x.blocco)} →</button>`:"")}${dd("Riservato per",x.riservato?`<b style="color:var(--car)">${esc(x.riservato)}</b>`:"")}${dd("Note",esc(x.note||""))}
 ${x.stato!=="presente"?dd(STATOL[x.stato],esc([dtL(x.uscita_il),x.uscita_nota].filter(Boolean).join(" · "))):""}${dd("Registrato",esc([x.creato_chi,when(x.creato_il)].filter(Boolean).join(" · ")))}${x.mod_il?dd("Modificato",esc([x.mod_chi,when(x.mod_il)].filter(Boolean).join(" · "))):""}</dl>
 ${fig.length?`<h3 style="margin:16px 0 6px">Lastre ottenute (${fig.length}${fig.reduce((s,y)=>s+(pM2(y)||0),0)?" · "+numIt(fig.reduce((s,y)=>s+(pM2(y)||0),0),2,2)+" m²":""})</h3><div class="btnrow">${fig.map(y=>`<button class="sm" data-pc="${esc(y.cod)}">${esc(y.cod)}${y.mat?" · "+esc(y.mat):""}${y.stato!=="presente"?" · "+esc(STATOL[y.stato].toLowerCase()):""}</button>`).join("")}</div>`:""}
 <div class="btnrow" style="margin-top:16px"><button class="sm" data-bmod>Modifica</button>${x.stato==="presente"?`<button class="sm" data-bsp>Sposta</button>${x.tipo==="blocco"?`<button class="sm" data-btaglio>Taglia</button>`:""}<button class="sm" data-besce>${x.tipo==="blocco"?"Esce senza taglio":"Esce (lavorata, venduta…)"}</button>`:x.stato==="uscito"?`<button class="sm" data-brimetti>Rimetti presente</button>`:""}${P.adm()&&!fig.length?`<button class="sm" data-bdel style="border-color:var(--sca);color:var(--sca)">Elimina</button>`:""}</div><div id="bBox"></div>`}
/* modulo nuovo / modifica */
function bFormH(tipo,x){x=x||{};const nuovo=!x.cod,bl=tipo==="blocco";return ()=>`<button class="sm back" data-bann>← Annulla</button><h2 style="font-size:22px">${nuovo?(bl?"Nuovo blocco":"Nuove lastre"):"Modifica "+esc(pTit(x))}</h2>
 ${nuovo?`<p class="note">Il codice (${bl?"BL0001, BL0002…":"LA0001, LA0002…"}) lo assegna l'app.</p>`:""}
 <label for="pZ">Dove si trova</label><select id="pZ">${zOpts(x.zona||(bF.z&&bF.z!=="__noi"?bF.z:""),"— scegli —")}</select>
 <div class="row2"><div><label for="pN">${bl?"Numero del blocco (cava o laboratorio)":nuovo?"Numero del laboratorio (della prima)":"Numero del laboratorio"}</label><input id="pN" value="${esc(x.num_ext||"")}"></div>
 <div><label for="pF">Famiglia</label><select id="pF"><option value=""></option>${FAMP.map(f=>`<option ${f===x.famiglia?"selected":""}>${f}</option>`).join("")}</select></div></div>
 <label for="pP">Cava / provenienza</label><input id="pP" value="${esc(x.provenienza||"")}">
 <label for="pD">Descrizione</label><input id="pD" value="${esc(x.descr||"")}" placeholder="colore, venatura, difetti…">
 <div class="row3"><div><label for="pL">Lunghezza (cm)</label><input id="pL" inputmode="decimal" value="${x.l!=null?esc(String(x.l).replace(".",",")):""}"></div><div><label for="pH">Altezza (cm)</label><input id="pH" inputmode="decimal" value="${x.h!=null?esc(String(x.h).replace(".",",")):""}"></div><div><label for="pS">${bl?"Profondità (cm)":"Spessore (cm)"}</label><input id="pS" inputmode="decimal" value="${x.p!=null?esc(String(x.p).replace(".",",")):""}"></div></div>
 ${bl?`<label for="pT">Peso (tonnellate)</label><input id="pT" inputmode="decimal" value="${x.ton!=null?esc(String(x.ton).replace(".",",")):""}" placeholder="se vuoto si stima dalle misure"><p class="note" id="pStima"></p>`
 :`<div class="row2"><div><label for="pM">Materiale PDR</label><select id="pM">${matOpts(x.mat)}</select></div><div><label for="pFi">Finitura</label><input id="pFi" value="${esc(x.finitura||"")}"></div></div>${nuovo?`<label for="pQ">Quante lastre uguali</label><input id="pQ" inputmode="numeric" value="1"><p class="note">Con più lastre il numero del laboratorio sale di uno per lastra (se è un numero).</p>`:""}`}
 <label for="pR">Riservato per (cliente, commessa)</label><input id="pR" value="${esc(x.riservato||"")}">
 <label for="pNo">Note</label><input id="pNo" value="${esc(x.note||"")}">
 <p class="err" id="pE"></p><button class="go" data-bsalva="${esc(tipo)}" data-bcod="${esc(x.cod||"")}">Salva</button>`}
function bLeggi(bl){const v=id=>($(id)?.value||"").trim(),E=$("pE");E.textContent="";
 const r={zona:v("pZ")||null,num_ext:v("pN")||null,famiglia:v("pF")||null,provenienza:v("pP")||null,descr:v("pD")||null,l:pNum(v("pL")),h:pNum(v("pH")),p:pNum(v("pS")),riservato:v("pR")||null,note:v("pNo")||null};
 if(bl)r.ton=pNum(v("pT"));else{r.mat=v("pM")||null;r.finitura=v("pFi")||null}
 if(!r.zona){E.textContent="Scegli dove si trova.";return null}
 if(["l","h","p","ton"].some(k=>Number.isNaN(r[k]))){E.textContent="Controlla le misure: numeri maggiori di zero.";return null}return r}
async function bSalva(tipo,cod){const r=bLeggi(tipo==="blocco");if(!r||busy)return;busy=true;
 try{if(cod){const{error}=await sb.from("pietre").update(r).eq("cod",cod);if(error)throw error;toast("Salvato");bSel=cod}
  else{let n=tipo==="lastra"?+($("pQ")?.value||1):1;if(!(n>=1&&n<=200&&Number.isInteger(n))){$("pE").textContent="Quante lastre: un numero intero da 1 a 200.";busy=false;return}
   const base=r.num_ext&&/^\d+$/.test(r.num_ext)?+r.num_ext:null,rows=Array.from({length:n},(_,i)=>({...r,tipo,num_ext:base!=null&&n>1?String(base+i):r.num_ext}));
   const{data,error}=await sb.from("pietre").insert(rows).select("cod");if(error)throw error;toast(n>1?`${n} lastre registrate (${data[0].cod}–${data[data.length-1].cod})`:tipo==="blocco"?`Blocco ${data[0].cod} registrato`:`Lastra ${data[0].cod} registrata`);bSel=data[0].cod}
  bForm=null;busy=false;await loadAll();blocchi()}
 catch(e){busy=false;$("pE").textContent="Non salvato: "+errMsg(e)}}
/* taglio di un blocco: gruppi di lastre uguali */
function bTaglioH(x){bForm=null;$("bBox").innerHTML=`<div class="prev"><b style="font-size:16px;font-family:inherit">Taglia ${esc(x.cod)} in lastre</b><p class="note" style="margin:4px 0 8px">Scrivi le lastre uscite, a gruppi di misure uguali. Il materiale PDR si può assegnare anche dopo, lastra per lastra.</p>
 <label for="tZ">Le lastre stanno</label><select id="tZ">${zOpts(x.zona)}</select><div id="tG">${tRiga()}</div><button class="sm" id="tAdd" style="margin-top:6px">+ Altro gruppo di misure</button>
 <p id="tRis" style="font-weight:600;margin:10px 0 4px"></p><p class="err" id="tE"></p><div class="btnrow"><button class="sm" id="tOk">Taglia e registra le lastre</button><button class="sm" data-bboxno>Annulla</button></div></div>`;tCalc()}
const tRiga=()=>`<div class="tgr"><div class="row3"><div><label>Quante</label><input data-tq inputmode="numeric"></div><div><label>Lungh. (cm)</label><input data-tl inputmode="decimal"></div><div><label>Altezza (cm)</label><input data-th inputmode="decimal"></div></div>
 <div class="row3"><div><label>Spessore (cm)</label><input data-ts inputmode="decimal"></div><div><label>N. della prima</label><input data-tn inputmode="numeric" placeholder="facoltativo"></div><div><label>Materiale</label><select data-tm>${matOpts("")}</select></div></div></div>`;
function tLeggi(){const out=[];let bad=false;document.querySelectorAll("#tG .tgr").forEach(g=>{const v=s=>g.querySelector(s).value.trim(),n=v("[data-tq]");if(!n&&!v("[data-tl]"))return;
 const q=+n,l=pNum(v("[data-tl]")),h=pNum(v("[data-th]")),p=pNum(v("[data-ts]")),n0=v("[data-tn]");if(!(Number.isInteger(q)&&q>0)||[l,h,p].some(Number.isNaN)){bad=true;return}
 for(let i=0;i<q;i++)out.push({l,h,p,mat:v("[data-tm]"),num_ext:n0&&/^\d+$/.test(n0)?String(+n0+i):i?"":n0})});return{out,bad}}
function tCalc(){const{out,bad}=tLeggi(),m2=out.reduce((s,y)=>s+(pM2(y)||0),0);$("tRis").textContent=bad?"":out.length?`${out.length} ${out.length===1?"lastra":"lastre"}${m2?" · "+numIt(m2,2,2)+" m²":""}`:""}
async function tOk(){const{out,bad}=tLeggi(),E=$("tE");if(bad){E.textContent="Controlla i numeri: quante (intero) e misure maggiori di zero.";return}if(!out.length){E.textContent="Scrivi almeno un gruppo di lastre.";return}
 if(busy)return;busy=true;$("tOk").disabled=true;try{const{data,error}=await sb.rpc("op_taglio",{p_blocco:bSel,p_lastre:out,p_zona:$("tZ").value||null});if(error)throw error;toast(`Blocco tagliato: ${data.length} lastre (${data[0]}${data.length>1?"–"+data[data.length-1]:""})`);busy=false;await loadAll();blocchi()}
 catch(e){busy=false;E.textContent="Non registrato: "+errMsg(e);$("tOk").disabled=false}}
async function bUpd(cod,r,msg){if(busy)return;busy=true;try{const{error}=await sb.from("pietre").update(r).eq("cod",cod);if(error)throw error;toast(msg);busy=false;await loadAll();blocchi()}catch(e){busy=false;toast("Non salvato: "+errMsg(e))}}
async function bFotoUp(files){const x=pRow(bSel);if(!x||!files?.length)return;toast("Caricamento foto…");
 try{const nuove=[];for(const f of files){const path=`pietre/${x.cod}/${Date.now()}-${nuove.length}.jpg`;const{error}=await sb.storage.from("foto").upload(path,await shrink(f),{contentType:"image/jpeg",upsert:false});if(error)throw error;nuove.push(path)}
  await bUpd(x.cod,{foto:[...(x.foto||[]),...nuove]},nuove.length>1?"Foto salvate":"Foto salvata")}catch(e){toast("Foto non salvata: "+errMsg(e))}}
/* elenco stampabile per laboratorio: da confrontare con l'elenco che manda il laboratorio */
async function bPdf(){const L=pFilt().filter(x=>x.stato==="presente"||bF.s!=="presente");if(!L.length){toast("Nessun blocco o lastra da stampare con questi filtri");return}
 const b=$("bPdf");b.disabled=true;b.textContent="Preparo…";
 try{await pdfLibs();const LOGOB=await imgData("logo.png"),d=new jspdf.jsPDF({unit:"mm",format:"a4"}),W=210,M=12;let y=0,pg=0;
  const sup=t=>String(t).replace(/m²/g,"mq").replace(/m³/g,"mc"),testa=t=>{if(pg)d.addPage();pg++;d.setFillColor(27,26,25);d.rect(0,0,W,22,"F");try{d.addImage(LOGOB,"PNG",M,5,45,10.3)}catch{}d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(13);d.text("Blocchi e lastre",W-M,11,{align:"right"});d.setFont("helvetica","normal");d.setFontSize(9);d.text(t+" · "+new Date().toLocaleDateString("it-IT"),W-M,16.5,{align:"right"});d.setTextColor(30);y=30};
  const C=[[M,"Codice"],[M+18,"Numero"],[M+36,"Descrizione"],[M+118,"Misure cm"],[M+150,"t / mq"],[M+173,"Visto"]];
  const intest=()=>{d.setFont("helvetica","bold");d.setFontSize(8);C.forEach(([x,t])=>d.text(t,x,y));d.setDrawColor(30);d.line(M,y+1.5,W-M,y+1.5);y+=6;d.setFont("helvetica","normal")};
  const G=new Map();L.forEach(x=>{const k=x.zona||"";if(!G.has(k))G.set(k,[]);G.get(k).push(x)});
  for(const [k,R] of G){testa(k?nomeP(k):"Senza posizione");d.setFont("helvetica","bold");d.setFontSize(14);d.text(k?nomeP(k):"Senza posizione",M,y);y+=5;d.setFont("helvetica","normal");d.setFontSize(9);d.setTextColor(90);d.text(sup(pTot(R)).replace(/<br>/g,"  ·  ").replace(/<[^>]+>/g,""),M,y);d.setTextColor(30);y+=7;intest();
   R.sort((a,b)=>a.tipo.localeCompare(b.tipo)||a.cod.localeCompare(b.cod,"it",{numeric:true})).forEach(x=>{const ds=d.splitTextToSize(sup([pDesc(x),x.riservato?"RISERVATO: "+x.riservato:"",x.stato!=="presente"?STATOL[x.stato]:""].filter(Boolean).join(" · ")||"—"),78),hh=Math.max(6,ds.length*3.8+2.5);
    if(y+hh>280){testa(k?nomeP(k):"Senza posizione");intest()}d.setFontSize(8.5);d.setFont("helvetica","bold");d.text(x.cod,C[0][0],y);d.setFont("helvetica","normal");d.text(String(x.num_ext||""),C[1][0],y);d.text(ds,C[2][0],y);d.text(pMis(x).replace(" cm",""),C[3][0],y);d.text(sup(pQta(x).replace(/ · .*$/,"")),C[4][0],y);d.rect(C[5][0]+2,y-3,3.5,3.5);d.setDrawColor(220);d.line(M,y+hh-3.6,W-M,y+hh-3.6);d.setDrawColor(30);y+=hh});
   if(y>262){testa(k?nomeP(k):"Senza posizione")}y+=8;d.setFontSize(9);d.text("Elenco del laboratorio ricevuto il ____________   Verificato da ______________________   Firma ______________",M,y)}
  d.save("Blocchi e lastre "+dataF()+".pdf");toast("PDF pronto")}
 catch(e){toast("PDF non creato: "+errMsg(e))}finally{b.disabled=false;b.textContent="Stampa elenco"}}
function bApri(c){bForm=null;bSel=c;blocchi();if(innerWidth<900)scrollTo(0,0)}
$("vB").addEventListener("input",e=>{if(e.target.id==="bQ"){bF.q=e.target.value;blocchi();const q=$("bQ");q.focus();q.setSelectionRange(q.value.length,q.value.length);return}
 if(e.target.closest("#tG"))tCalc();
 if(["pL","pH","pS","pF"].includes(e.target.id)&&$("pStima")){const r={l:pNum($("pL").value),h:pNum($("pH").value),p:pNum($("pS").value),famiglia:$("pF").value},m=pM3(r);$("pStima").textContent=m?`Volume ${numIt(m,2,2)} m³${DENS[r.famiglia]?` · peso stimato circa ${numIt(m*DENS[r.famiglia],2,2)} t`:""}`:""}});
$("vB").addEventListener("change",e=>{const t=e.target;if(t.id==="bZ"){bF.z=t.value;blocchi()}else if(t.id==="bFoto")bFotoUp([...t.files]);else if(t.id==="pF")t.dispatchEvent(new Event("input",{bubbles:true}))});
$("vB").addEventListener("click",e=>{const t=e.target,x=pRow(bSel);let b;
 if(b=t.closest("[data-bf]")){bF[b.dataset.bf]=b.dataset.bv;blocchi();return}
 if(b=t.closest("[data-pc]")){bApri(b.dataset.pc);return}
 if(t.closest("[data-bbk]")){bSel=null;bForm=null;blocchi();return}
 if(b=t.closest("[data-bnew]")){bSel=null;bForm=bFormH(b.dataset.bnew);blocchi();$("bR").scrollIntoView?.();return}
 if(t.closest("[data-bann]")){bForm=null;blocchi();return}
 if(b=t.closest("[data-bsalva]")){bSalva(b.dataset.bsalva,b.dataset.bcod);return}
 if(t.closest("#bPdf")){bPdf();return}
 if(t.closest("#bLab")){$("bLabBox").innerHTML=`<div class="prev" style="margin:0 0 10px"><label for="bLabN">Nome del laboratorio o dell'azienda</label><input id="bLabN"><p class="note">Diventa una zona del gruppo «${LABG}». Non entra nell'inventario delle zone: si controlla con l'elenco stampato.</p><div class="btnrow"><button class="sm" id="bLabOk">Crea</button><button class="sm" id="bLabNo">Annulla</button></div></div>`;$("bLabN").focus();return}
 if(t.closest("#bLabNo")){$("bLabBox").innerHTML="";return}
 if(t.closest("#bLabOk")){(async()=>{try{const{data,error}=await sb.rpc("op_laboratorio",{p_nome:$("bLabN").value});if(error)throw error;toast("Laboratorio creato");await loadAll();bF.z=data;blocchi()}catch(e){toast("Non creato: "+errMsg(e))}})();return}
 if(b=t.closest("[data-pzoom]")){const l=$("lb");if(l){l.querySelector("img").src=b.dataset.pzoom;l.hidden=false}return}
 if(!x)return;
 if(t.closest("[data-bmod]")){bForm=bFormH(x.tipo,x);blocchi();return}
 if(t.closest("[data-bboxno]")){$("bBox").innerHTML="";return}
 if(b=t.closest("[data-pfdel]")){const f=[...(x.foto||[])];f.splice(+b.dataset.pfdel,1);bUpd(x.cod,{foto:f},"Foto tolta");return}
 if(t.closest("[data-btaglio]")){bTaglioH(x);return}
 if(t.closest("#tAdd")){$("tG").insertAdjacentHTML("beforeend",tRiga());return}
 if(t.closest("#tOk")){tOk();return}
 if(t.closest("[data-bsp]")){$("bBox").innerHTML=`<div class="prev"><label for="bSpZ">Sposta in</label><select id="bSpZ">${zOpts(x.zona)}</select><div class="btnrow"><button class="sm" id="bSpOk">Sposta</button><button class="sm" data-bboxno>Annulla</button></div></div>`;return}
 if(t.closest("#bSpOk")){bUpd(x.cod,{zona:$("bSpZ").value},"Spostato");return}
 if(t.closest("[data-besce]")){$("bBox").innerHTML=`<div class="prev"><label for="bEsN">Perché esce</label><input id="bEsN" placeholder="${x.tipo==="blocco"?"venduto, reso, rotto…":"lavorata per la commessa…, venduta, rotta…"}"><p class="note">Resta nello storico ma non conta più tra i presenti.</p><div class="btnrow"><button class="sm" id="bEsOk">Conferma</button><button class="sm" data-bboxno>Annulla</button></div></div>`;$("bEsN").focus();return}
 if(t.closest("#bEsOk")){const n=$("bEsN").value.trim();if(!n){toast("Scrivi perché esce");return}bUpd(x.cod,{stato:"uscito",uscita_nota:n},"Segnato come uscito");return}
 if(t.closest("[data-brimetti]")){bUpd(x.cod,{stato:"presente"},"Di nuovo presente");return}
 if(t.closest("[data-bdel]")){$("bBox").innerHTML=`<div class="prev" style="border:1px solid var(--sca)"><b>Eliminare ${esc(pTit(x))}?</b><p class="note">Solo per registrazioni sbagliate: per ciò che esce usa «Esce». Nel registro resta chi l'ha eliminato.</p><div class="btnrow"><button class="sm" id="bDelOk" style="background:var(--sca);border-color:var(--sca);color:#fff">Sì, elimina</button><button class="sm" data-bboxno>Annulla</button></div></div>`;return}
 if(t.closest("#bDelOk")){(async()=>{try{const{error}=await sb.from("pietre").delete().eq("cod",x.cod);if(error)throw error;toast("Eliminato");bSel=null;await loadAll();blocchi()}catch(e){toast("Non eliminato: "+errMsg(e))}})();return}});

}
