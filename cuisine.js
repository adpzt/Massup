"use strict";
/* ═══ CUISINE — « Plats de la semaine » (29/11/2026, brief du coach nutrition) ═══
   L'onglet 🍳 n'avait qu'un usage réel : cuisiner les plats validés avec le coach dans VS Code.
   Le coach produit un JSON au format fixe « massup-plats-semaine » v1 (voir contexte/app-massup.md),
   Adrien le colle ici (📥 Importer la semaine) → liste de la semaine + fiche à lire en cuisinant.
   Données : DB.nutriA.pw = { weeks:{ 'YYYY-MM-DD': {data, at} }, keep:{ id: {plat, at, off} } }
   (défauts app-1 + loadDB via nutriA + fusion dans mergeBackupIntoDB : la version la plus récente (at) gagne).
   Aucune recette perso en dur ici : tout vient de l'état utilisateur. Cases cochées = confort, par appareil (localStorage).
   Cibles nutrition : par date (palier lipides 01/12, sèche 04/01) ou celles de la dernière semaine importée (champ cibles).
   Dépend de app-1 (DB, saveDB, showToast, todayStr). Utilisé par nutria.js (overlay #nutria) et bilan.js (alerte du soir). */
var CUISINE=(function(){
  var $=function(id){ return document.getElementById(id); };
  var FMT='massup-plats-semaine', VER=1, LSK='massup_cu_chk';
  var view={t:'list'}, imp=null, wl=null;
  var J3=['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'], MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function today(){ return (typeof todayStr==='function')?todayStr():new Date().toISOString().slice(0,10); }
  function isDate(s){ return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+'T12:00:00')); }
  function addD(s,n){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function dLbl(s){ var d=new Date(s+'T12:00:00'); return J3[d.getDay()].toLowerCase()+' '+d.getDate()+(d.getDate()===1?'er':''); }
  function dLong(s){ var d=new Date(s+'T12:00:00'); return d.getDate()+(d.getDate()===1?'er':'')+' '+MOIS[d.getMonth()]; }
  function num(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' '); }

  /* ───────── Stockage ───────── */
  function store(){
    if(!DB.nutriA) DB.nutriA={day:{},favs:[]};
    var a=DB.nutriA; if(!a.pw||typeof a.pw!=='object') a.pw={};
    if(!a.pw.weeks) a.pw.weeks={}; if(!a.pw.keep) a.pw.keep={};
    return a.pw;
  }
  function weekKeys(){ return Object.keys(store().weeks).filter(function(k){ var w=store().weeks[k]; return w&&w.data&&Array.isArray(w.data.plats); }).sort(); }
  // Semaine « en cours » : la plus récente qui a commencé ; sinon la prochaine (import fait la veille).
  function currentKey(){
    var ks=weekKeys(), t=today(), cur=null;
    ks.forEach(function(k){ if(k<=t) cur=k; });
    if(cur){ // une semaine finie depuis plus de 2 jours laisse la place à une suivante déjà importée
      var w=store().weeks[cur].data, last=lastDay(w);
      if(last<addD(t,-2)){ var nx=ks.filter(function(k){ return k>cur; })[0]; if(nx) cur=nx; }
      return cur;
    }
    return ks[0]||null;
  }
  function lastDay(w){ var m=w.semaine_du; (w.plats||[]).forEach(function(p){ if(p.date_cuisine>m) m=p.date_cuisine; }); return addD(m,1); }
  function weekOf(k){ var w=k&&store().weeks[k]; return w?w.data:null; }

  /* ───────── Cibles (le brief §2 : plus en dur, elles changent tous les 1–2 mois) ───────── */
  // Source : Prise2mass/nutrition.md §3. Prise jusqu'au 03/01 (lipides ≤ 85 jusqu'au 30/11, ≤ 75 dès le 01/12),
  // stabilisation du 17/12 au 03/01 (paliers de saison.js : kcal, glucides, lipides, par plat),
  // sèche dès le 04/01/2027 (~2 250 kcal · 160 P · 60–65 L, glucides = le reste).
  function ciblesDate(d){
    d=d||today();
    if(d>='2027-01-04') return {kcal:2300,glucides:275,proteines:160,lipides:62,pPlancher:140,lPlancher:55,platKMin:800,platKMax:950,platLMax:25,saison:'sèche'};
    if(typeof SAISON!=='undefined'&&d>=SAISON.STAB.start){ var s=SAISON.cfg(d); if(s.stab) return {kcal:s.nut.kcal.goal,glucides:s.nut.glu.goal,proteines:s.nut.prot.goal,lipides:s.nut.lip.goal,pPlancher:s.nut.prot.low,lPlancher:55,
      platKMin:s.plat.kMin,platKMax:s.plat.kMax,platLMax:s.plat.lMax,platLVise:s.plat.lVise,saison:'stabilisation',from:s.from}; }
    var l=d>='2026-12-01'?75:85;
    return {kcal:3000,glucides:400,proteines:160,lipides:l,pPlancher:140,lPlancher:55,platKMin:1150,platKMax:1400,platLMax:d>='2026-12-01'?30:35,saison:'prise'};
  }
  // Les cibles d'une semaine importée priment (kcal, glucides, protéines, lipides), sauf si elle date d'avant le palier en cours
  // (17/12 : la semaine du 29/11 imposait encore 3 000 kcal). 2 jours de marge : une semaine de plats commence le dimanche.
  function cibles(){
    var c=ciblesDate(), w=weekOf(currentKey());
    var old=c.from&&w&&(w.semaine_du||'')<addD(c.from,-2);
    if(w&&w.cibles&&!old){ ['kcal','glucides','proteines','lipides'].forEach(function(k){ var v=+w.cibles[k]; if(v>0) c[k]=v; }); c.src='semaine'; }
    return c;
  }
  // Pousse les cibles dans l'objet CIBLES de nutria_data (simulateur de journée, calcul de plat, fiches).
  function applyTo(C){
    var c=cibles();
    C.kcal=c.kcal; C.gMin=C.gMax=c.glucides; C.pMin=C.pMax=c.proteines; C.pFloor=c.pPlancher; C.lMax=c.lipides;
    C.platKMin=c.platKMin; C.platKMax=c.platKMax; C.platLMax=c.platLMax;
  }

  /* ───────── Validation du JSON du coach ───────── */
  function isStrArr(a){ return Array.isArray(a)&&a.every(function(x){ return typeof x==='string'; }); }
  function badIng(list,where){
    if(!Array.isArray(list)||!list.length) return where+' : liste d’ingrédients vide ou absente';
    for(var i=0;i<list.length;i++){ var g=list[i]; if(!g||typeof g.nom!=='string'||!g.nom.trim()||typeof g.quantite!=='string') return where+' : ingrédient n°'+(i+1)+' sans « nom » ou « quantite » (texte)'; }
    return null;
  }
  function validate(text){
    var o;
    try{ o=JSON.parse(String(text||'').trim().replace(/^```(?:json)?\s*|\s*```$/g,'')); }
    catch(e){ return {ok:false,err:'Ce n’est pas du JSON valide (copie bien tout le bloc, de { à }).'}; }
    if(!o||typeof o!=='object') return {ok:false,err:'JSON vide.'};
    if(o.format!==FMT) return {ok:false,err:'Champ « format » attendu : "'+FMT+'".'};
    if(o.version!==VER) return {ok:false,err:'Version '+esc(o.version)+' inconnue (l’app lit la version '+VER+').'};
    if(!isDate(o.semaine_du)) return {ok:false,err:'« semaine_du » doit être une date AAAA-MM-JJ.'};
    if(!Array.isArray(o.plats)||!o.plats.length) return {ok:false,err:'Aucun plat dans « plats ».'};
    if(o.cibles!=null&&typeof o.cibles!=='object') return {ok:false,err:'« cibles » doit être un objet ou être absent.'};
    if(o.creneaux_dehors!=null&&(!Array.isArray(o.creneaux_dehors)||o.creneaux_dehors.some(function(c){ return !c||typeof c.creneau!=='string'; }))) return {ok:false,err:'« creneaux_dehors » : chaque élément a besoin d’un « creneau » (texte).'};
    if(o.reste_frigo!=null&&!isStrArr(o.reste_frigo)) return {ok:false,err:'« reste_frigo » doit être une liste de textes.'};
    var ids={};
    for(var i=0;i<o.plats.length;i++){
      var p=o.plats[i], w='Plat n°'+(i+1);
      if(!p||typeof p!=='object') return {ok:false,err:w+' illisible.'};
      if(typeof p.id!=='string'||!p.id.trim()) return {ok:false,err:w+' : « id » manquant.'};
      if(ids[p.id]) return {ok:false,err:w+' : « id » en double ('+esc(p.id)+').'};
      ids[p.id]=1;
      if(typeof p.titre!=='string'||!p.titre.trim()) return {ok:false,err:w+' : « titre » manquant.'};
      w='« '+esc(p.titre)+' »';
      if(!isDate(p.date_cuisine)) return {ok:false,err:w+' : « date_cuisine » doit être une date AAAA-MM-JJ.'};
      if(!isStrArr(p.creneaux)) return {ok:false,err:w+' : « creneaux » doit être une liste de textes.'};
      if(!(p.portions>0)) return {ok:false,err:w+' : « portions » doit être un nombre.'};
      var m=p.macros_portion;
      if(!m||['kcal','glucides','proteines','lipides'].some(function(k){ return typeof m[k]!=='number'; })) return {ok:false,err:w+' : « macros_portion » a besoin de kcal, glucides, proteines, lipides (nombres).'};
      var bi=badIng(p.ingredients,w); if(bi) return {ok:false,err:bi+'.'};
      if(p.sauce!=null){ if(typeof p.sauce.nom!=='string') return {ok:false,err:w+' : la sauce a besoin d’un « nom ».'}; var bs=badIng(p.sauce.ingredients,w+' (sauce)'); if(bs) return {ok:false,err:bs+'.'}; }
      if(!Array.isArray(p.etapes)||!p.etapes.length) return {ok:false,err:w+' : aucune étape.'};
      for(var j=0;j<p.etapes.length;j++){ var e=p.etapes[j];
        if(!e||typeof e.texte!=='string') return {ok:false,err:w+' : étape '+(j+1)+' sans « texte ».'};
        if(e.plaque!=null&&!(e.plaque>=1&&e.plaque<=9)) return {ok:false,err:w+' : étape '+(j+1)+', « plaque » doit aller de 1 à 9 (ou null).'};
        if(e.minutes!=null&&!(e.minutes>=0)) return {ok:false,err:w+' : étape '+(j+1)+', « minutes » doit être un nombre (ou null).'};
      }
      if(p.notes!=null&&!isStrArr(p.notes)) return {ok:false,err:w+' : « notes » doit être une liste de textes.'};
    }
    var pl=o.plats.slice().sort(function(a,b){ return a.date_cuisine<b.date_cuisine?-1:a.date_cuisine>b.date_cuisine?1:0; });
    var resume=pl.length+' plat'+(pl.length>1?'s':'')+', du '+dLbl(pl[0].date_cuisine)+' au '+dLbl(pl[pl.length-1].date_cuisine);
    return {ok:true,data:o,resume:resume,replace:!!store().weeks[o.semaine_du]};
  }
  // Enregistre (jamais appelé avec un JSON invalide : une erreur laisse la semaine existante intacte).
  function saveWeek(o){
    var data=JSON.parse(JSON.stringify(o));
    data.plats.sort(function(a,b){ return a.date_cuisine<b.date_cuisine?-1:a.date_cuisine>b.date_cuisine?1:0; });
    store().weeks[o.semaine_du]={data:data,at:Date.now()};
    saveDB();
  }

  /* ───────── Favoris : « ⭐ Garder dans mes recettes » ───────── */
  function isKept(id){ var k=store().keep[id]; return !!(k&&!k.off); }
  function toggleKeep(p){
    var s=store(), k=s.keep[p.id];
    if(k&&!k.off){ k.off=true; k.at=Date.now(); showToast('Retiré de tes recettes'); }
    else { s.keep[p.id]={plat:JSON.parse(JSON.stringify(p)),at:Date.now()}; showToast('⭐ Gardé dans tes recettes'); }
    saveDB();
    if(typeof NUTRIA!=='undefined'&&NUTRIA._syncKept) NUTRIA._syncKept();
  }
  function keptList(){ var s=store(); return Object.keys(s.keep).filter(isKept).map(function(id){ return s.keep[id].plat; }); }

  /* ───────── Cases cochées (par appareil) ───────── */
  function chkAll(){ try{ return JSON.parse(localStorage.getItem(LSK)||'{}')||{}; }catch(e){ return {}; } }
  function chkGet(pid){ var a=chkAll(); return a[pid]||{}; }
  function chkSet(pid,key){
    var a=chkAll(), c=a[pid]||(a[pid]={}); c[key]=!c[key]; c._t=Date.now();
    var ks=Object.keys(a); if(ks.length>40){ ks.sort(function(x,y){ return (a[x]._t||0)-(a[y]._t||0); }).slice(0,ks.length-40).forEach(function(k){ delete a[k]; }); }
    try{ localStorage.setItem(LSK,JSON.stringify(a)); }catch(e){}
  }

  /* ───────── Écran allumé pendant la recette (Wake Lock si dispo) ───────── */
  function wakeOn(){ try{ if(navigator.wakeLock&&!wl) navigator.wakeLock.request('screen').then(function(l){ wl=l; l.addEventListener('release',function(){ wl=null; }); }).catch(function(){}); }catch(e){} }
  function wakeOff(){ try{ if(wl) wl.release(); }catch(e){} wl=null; }
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible'&&view.t==='plat'&&isOpen()) wakeOn(); });
  function isOpen(){ var n=$('nutria'), p=$('na-p-cuisine'); return !!(n&&n.classList.contains('on')&&p&&p.classList.contains('on')); }

  /* ───────── Rendu ───────── */
  function host(){ return $('na-p-cuisine'); }
  function etat(p){ var t=today(); return p.date_cuisine<t?'past':p.date_cuisine===t?'today':'next'; }
  function lipCls(l,c){ return l>c.platLMax?' cu-over':''; }

  function platCard(p,wk,c,state){
    var m=p.macros_portion;
    return '<button type="button" class="cu-card cu-'+state+'" data-plat="'+esc(p.id)+'" data-wk="'+esc(wk)+'">'
      +(state==='today'?'<span class="cu-badge">Ce soir</span>':'')
      +'<span class="cu-slots">'+esc((p.creneaux||[]).join(' + '))+'</span>'
      +'<span class="cu-title">'+esc(p.titre)+'</span>'
      +'<span class="cu-meta"><b class="num">'+num(m.kcal)+'</b> kcal · <b class="num'+lipCls(m.lipides,c)+'">'+num(m.lipides)+'</b> g lip. · '+(p.temps_min?esc(p.temps_min)+' min':'')+(p.portions?' · '+esc(p.portions)+' portions':'')+'</span>'
      +'</button>';
  }

  function listHtml(){
    var c=cibles(), k=currentKey(), w=weekOf(k), h='';
    h+='<div class="card hero cu-head"><p class="eyebrow">🍳 Plats de la semaine</p>';
    if(!w){
      h+='<p class="cu-empty">Aucune semaine pour l’instant. Valide tes plats avec le coach, copie le bloc JSON qu’il te donne, puis importe-le ici.</p>';
    } else {
      var t=today(), td=w.plats.filter(function(p){ return p.date_cuisine===t; })[0];
      h+='<p class="cu-sub">Semaine du '+dLong(w.semaine_du)+(td?'':' · '+w.plats.filter(function(p){ return p.date_cuisine>t; }).length+' plat(s) à venir')+'</p>';
    }
    h+='<button type="button" class="cu-import" data-cu="imp">📥 Importer la semaine</button></div>';
    if(imp) h+=importHtml();
    if(w){
      h+='<div class="cu-list">'+w.plats.map(function(p){ return platCard(p,k,c,etat(p)); }).join('')+'</div>';
      if(w.creneaux_dehors&&w.creneaux_dehors.length)
        h+='<div class="cu-out">'+w.creneaux_dehors.map(function(o){ return '<div class="cu-outrow"><span aria-hidden="true">🍽️</span><span><b>'+esc(o.creneau)+'</b>'+(o.note?' : '+esc(o.note):'')+'</span></div>'; }).join('')+'</div>';
      if(w.reste_frigo&&w.reste_frigo.length)
        h+='<p class="cu-frigo"><b>Il reste au frigo pour le week-end :</b> '+w.reste_frigo.map(esc).join(' · ')+'</p>';
    }
    var older=weekKeys().filter(function(x){ return x!==k; });
    if(older.length||keptList().length) h+='<button type="button" class="cu-link" data-cu="arch"><span>🗂️ Semaines passées'+(older.length?' ('+older.length+')':'')+'</span><span aria-hidden="true">›</span></button>';
    h+=foldsHtml(c);
    return h;
  }

  function importHtml(){
    var h='<div class="card cu-imp"><p class="eyebrow">Coller le JSON du coach</p>'
      +'<textarea id="cu-json" class="cu-ta" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="{ &quot;format&quot;: &quot;massup-plats-semaine&quot;, … }">'+esc(imp.text||'')+'</textarea>'
      +'<div class="cu-row">'
      +(navigator.clipboard&&navigator.clipboard.readText?'<button type="button" class="cu-btn" data-cu="paste">📋 Coller</button>':'')
      +'<button type="button" class="cu-btn cu-btn--go" data-cu="check">Vérifier</button>'
      +'<button type="button" class="cu-btn" data-cu="cancel">Annuler</button></div>';
    if(imp.err) h+='<p class="cu-err" role="alert">'+imp.err+'</p>';
    if(imp.ok) h+='<div class="cu-ok"><p><b>'+esc(imp.ok.resume)+'</b>'+(imp.ok.replace?'<br>Remplace la semaine du '+dLong(imp.ok.data.semaine_du)+' déjà enregistrée.':'')+'</p>'
      +'<button type="button" class="cu-btn cu-btn--go" data-cu="save">Enregistrer</button></div>';
    return h+'</div>';
  }

  function foldsHtml(c){
    var h='';
    // Sauces : la bibliothèque existante (nutria_data), classée par lipides
    if(typeof NUTA!=='undefined'&&NUTA.SAUCES){
      h+='<details class="cu-fold"><summary>🥣 Sauces · classées par lipides</summary><div class="cu-fold__in">'
        +NUTA.SAUCES.map(function(s){ var cl=s.l<=2?'ok':(s.l<=11?'mid':'hi');
          return '<div class="srow"><div class="sl '+cl+'"><b>'+s.l+'</b><small>g lip.</small></div><div class="sb"><b>'+esc(s.n)+(s.riche?' · <i>1×/sem, coupée au skyr</i>':'')+'</b><span>'+esc(s.compo)+'</span></div></div>'; }).join('')
        +'<p class="hint cu-hint">Crème → skyr 0 % : −15 g de lipides par 100 g, hors du feu ou plaque 2 max. Toute sauce crémeuse : 1 càs de soja + 1 càc de paprika fumé.</p></div></details>';
    }
    h+='<details class="cu-fold"><summary>🧰 Outils</summary><div class="cu-fold__in cu-tools">'
      +'<button type="button" class="cu-link" data-go="calcul"><span>🧮 Calcul d’un plat</span><span aria-hidden="true">›</span></button>'
      +'<button type="button" class="cu-link" data-go="recettes"><span>📖 Toutes les recettes</span><span aria-hidden="true">›</span></button>'
      +'<button type="button" class="cu-link" data-go="journee"><span>📅 Simulateur de journée</span><span aria-hidden="true">›</span></button>'
      +'<button type="button" class="cu-link" data-go="semaine"><span>🗓️ Semaine type et courses</span><span aria-hidden="true">›</span></button>'
      +'</div></details>';
    h+='<details class="cu-fold"><summary>📌 Mes bases</summary><div class="cu-fold__in">'+basesHtml(c)+'</div></details>';
    return h;
  }

  function basesHtml(c){
    var se=c.saison==='sèche', st=c.saison==='stabilisation';
    return '<p class="cu-bt">Cibles '+(se?'sèche':st?'stabilisation':'prise de masse')+(c.src==='semaine'?' (semaine importée)':'')+'</p>'
      +'<div class="macros"><div class="m t c"><b>'+num(c.kcal)+'</b><small>kcal</small></div><div class="m t a"><b>'+c.glucides+'</b><small>gluc.</small></div><div class="m t b"><b>'+c.proteines+'</b><small>prot.</small></div><div class="m t d"><b>'+c.lipides+'</b><small>lip. max</small></div></div>'
      +'<p class="hint cu-hint">Protéines : plancher '+c.pPlancher+' g. Lipides : jamais sous '+c.lPlancher+' g sur la semaine. Plat : '+(se?'~850 kcal':st?num(c.platKMin)+' à '+num(c.platKMax)+' kcal':'≥ 1 150 kcal')+', '+(st?c.platLVise+' g de lipides visés, '+c.platLMax+' au maximum':'≤ '+c.platLMax+' g de lipides')+'.</p>'
      +'<p class="cu-bt">🥤 Shaker (V3, 29/11)</p>'
      +'<div class="li">300 ml boisson soja enrichie en calcium (Alpro)</div><div class="li">1 banane (~115 g) · 40–50 g fruits rouges surgelés</div><div class="li">25 g flocons d’avoine · 30 g whey framboise · 5 g créatine</div><div class="li">+ 1 dose de collagène · 1 kiwi à part</div>'
      +'<div class="macros"><div class="m t c"><b>~460</b><small>kcal</small></div><div class="m t a"><b>~65</b><small>gluc.</small></div><div class="m t b"><b>~36</b><small>prot.</small></div><div class="m t d"><b>~8</b><small>lip.</small></div></div>'
      +'<p class="hint cu-hint">Le shaker fait le petit-déj. Jour sans shaker : 5 g de créatine + collagène dans l’eau, 1 kiwi.</p>'
      +'<p class="cu-bt">Règles</p>'
      +'<div class="li">'+(st?'Lipides : '+c.lipides+' g en moyenne sur la semaine. Une commande par semaine passe.':se?'Les lipides baissent en premier, les protéines jamais.':'Surplus en glucides (pâtes, riz, miel), pas en gras.')+'</div>'
      +'<div class="li">Sauce crémeuse : 1×/semaine, coupée au skyr.</div>'
      +'<div class="li">Jamais : fromage, beurre de cacahuète, chocolat, lait de vache, dinde, plats froids.</div>';
  }

  function ingRows(list,pid,pre,chk){
    return list.map(function(g,i){ var key=pre+i, on=!!chk[key];
      return '<button type="button" class="cu-ing'+(on?' on':'')+'" data-chk="'+key+'" aria-pressed="'+on+'"><span class="cu-box" aria-hidden="true">'+(on?'✓':'')+'</span><span class="cu-ingt"><b>'+esc(g.quantite)+'</b> '+esc(g.nom)+'</span></button>';
    }).join('');
  }
  function plaqueBadge(n){ if(n==null) return ''; var cl=n<=3?'lo':n<=6?'mid':'hi'; return '<span class="lvl '+cl+'" style="--na-fire:'+Math.round(n/9*100)+'%">N'+n+'</span>'; }

  function platHtml(p,wk,kept){
    var c=cibles(), m=p.macros_portion, chk=chkGet(p.id), st=wk?etat(p):'kept';
    var h='<div class="cu-bar"><button type="button" class="cu-back" data-cu="back">‹ '+(view.back==='recettes'?'Recettes':view.back==='arch'?'Semaines passées':'Plats de la semaine')+'</button></div>';
    h+='<article class="cu-rec">'
      +'<p class="cu-slots">'+esc((p.creneaux||[]).join(' + '))+'</p>'
      +'<h2 class="cu-h">'+esc(p.titre)+'</h2>'
      +'<p class="cu-sub">'+esc(p.portions)+' portions'+(p.temps_min?' · '+esc(p.temps_min)+' min':'')+'</p>'
      +'<p class="cu-bt cu-bt--mac">Par portion</p>'
      +'<div class="macros cu-mac"><div class="m t c"><b>'+num(m.kcal)+'</b><small>kcal</small></div><div class="m t a"><b>'+num(m.glucides)+'</b><small>gluc.</small></div><div class="m t b"><b>'+num(m.proteines)+'</b><small>prot.</small></div><div class="m t d'+(m.lipides>c.platLMax?' over':'')+'"><b>'+num(m.lipides)+'</b><small>lip.</small></div></div>';
    h+='<p class="eyebrow cu-eb">Ingrédients</p>'+ingRows(p.ingredients,p.id,'i',chk);
    if(p.sauce) h+='<div class="cu-sauce"><p class="cu-sauce__t">🥣 '+esc(p.sauce.nom)+'</p>'+ingRows(p.sauce.ingredients,p.id,'s',chk)+'</div>';
    h+='<p class="eyebrow cu-eb">Étapes</p><ol class="cu-steps">'+p.etapes.map(function(e,i){ var key='e'+i, on=!!chk[key];
      return '<li><button type="button" class="cu-step'+(on?' on':'')+'" data-chk="'+key+'" aria-pressed="'+on+'">'
        +'<span class="cu-n num">'+(i+1)+'</span>'
        +'<span class="cu-stx">'+esc(e.texte)+((e.plaque!=null||e.minutes!=null)?'<span class="cu-tags">'+plaqueBadge(e.plaque)+(e.minutes!=null?'<span class="cu-min">⏱ '+esc(e.minutes)+' min</span>':'')+'</span>':'')+'</span>'
        +'</button></li>'; }).join('')+'</ol>';
    if(p.notes&&p.notes.length) h+='<div class="cu-notes"><p class="cu-sauce__t">⚠️ Notes du coach</p>'+p.notes.map(function(n){ return '<p>'+esc(n)+'</p>'; }).join('')+'</div>';
    if(st==='past'||kept||isKept(p.id)) h+='<button type="button" class="cu-keep'+(isKept(p.id)?' on':'')+'" data-cu="keep">'+(isKept(p.id)?'⭐ Dans mes recettes · retirer':'⭐ Garder dans mes recettes')+'</button>';
    h+='<p class="hint cu-hint cu-wake">L’écran reste allumé tant que la recette est ouverte.</p>';
    return h+'</article>';
  }

  function archHtml(){
    var k=currentKey(), h='<div class="cu-bar"><button type="button" class="cu-back" data-cu="back">‹ Plats de la semaine</button></div>';
    var ks=weekKeys().filter(function(x){ return x!==k; }).reverse(), c=cibles();
    if(!ks.length) h+='<p class="cu-empty">Pas encore de semaine archivée.</p>';
    ks.forEach(function(wk){ var w=weekOf(wk);
      h+='<p class="eyebrow cu-eb">Semaine du '+dLong(wk)+'</p><div class="cu-list">'+w.plats.map(function(p){ return platCard(p,wk,c,'arch'); }).join('')+'</div>';
    });
    var kl=keptList();
    if(kl.length) h+='<p class="eyebrow cu-eb">⭐ Gardés dans mes recettes</p><div class="cu-list">'+kl.map(function(p){ return platCard(p,'',c,'arch').replace('data-wk=""','data-kept="1"'); }).join('')+'</div>';
    return h;
  }

  function findPlat(wk,id){
    if(wk){ var w=weekOf(wk); if(w) for(var i=0;i<w.plats.length;i++) if(w.plats[i].id===id) return w.plats[i]; }
    var k=store().keep[id]; return k?k.plat:null;
  }

  function render(){
    var el=host(); if(!el) return;
    var h;
    if(view.t==='plat'){ var p=findPlat(view.wk,view.id); if(!p){ view={t:'list'}; return render(); } h=platHtml(p,view.wk,!view.wk); wakeOn(); }
    else { wakeOff(); h=view.t==='arch'?archHtml():listHtml(); }
    var keep=[]; el.querySelectorAll('details.cu-fold').forEach(function(d,i){ keep[i]=d.open; });
    el.innerHTML=h;
    el.querySelectorAll('details.cu-fold').forEach(function(d,i){ if(keep[i]) d.open=true; });
  }
  function scrollTop(){ var n=$('nutria'); if(n) n.scrollTop=0; }

  function onClick(e){
    var b=e.target.closest('[data-cu],[data-plat],[data-chk],[data-go]'); if(!b) return;
    if(b.dataset.go){ goPane(b.dataset.go); return; }
    if(b.dataset.plat){ view={t:'plat',wk:b.dataset.wk||'',id:b.dataset.plat,back:view.t==='arch'?'arch':'list'}; render(); scrollTop(); return; }
    if(b.dataset.chk){ chkSet(view.id,b.dataset.chk); var on=!b.classList.contains('on'); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); var bx=b.querySelector('.cu-box'); if(bx) bx.textContent=on?'✓':''; return; }
    var a=b.dataset.cu;
    if(a==='imp'){ imp=imp?null:{text:''}; render(); if(imp){ var t=$('cu-json'); if(t) t.focus(); } return; }
    if(a==='cancel'){ imp=null; render(); return; }
    if(a==='paste'){ navigator.clipboard.readText().then(function(t){ imp={text:t}; check(); }).catch(function(){ showToast('Colle le texte dans le champ (appui long › Coller)'); }); return; }
    if(a==='check'){ var ta=$('cu-json'); imp={text:ta?ta.value:''}; check(); return; }
    if(a==='save'){ if(imp&&imp.ok){ var v=validate(imp.text); if(v.ok){ saveWeek(v.data); imp=null; view={t:'list'}; showToast('✓ Semaine du '+dLong(v.data.semaine_du)+' enregistrée'); if(typeof NUTRIA!=='undefined'&&NUTRIA._cibles) NUTRIA._cibles(); render(); scrollTop(); } } return; }
    if(a==='back'){ if(view.back==='recettes'){ view={t:'list'}; render(); goPane('recettes'); return; } view=view.back==='arch'?{t:'arch'}:{t:'list'}; render(); scrollTop(); return; }
    if(a==='arch'){ view={t:'arch'}; render(); scrollTop(); return; }
    if(a==='keep'){ var p=findPlat(view.wk,view.id); if(p){ toggleKeep(p); render(); } return; }
  }
  function check(){ var v=validate(imp.text); if(v.ok){ imp.ok=v; imp.err=null; } else { imp.ok=null; imp.err=v.err; } render(); }

  function goPane(p){ var t=document.querySelector('#nutria .tab[data-p="'+p+'"]'); if(t) t.click(); }

  function bind(){ var el=host(); if(el&&!el._cu){ el._cu=1; el.addEventListener('click',onClick); } }
  function show(){ bind(); render(); }
  function leave(){ wakeOff(); }
  // Ouvre la fiche d'un plat gardé (depuis le catalogue Recettes)
  function openKept(id){ view={t:'plat',wk:'',id:id,back:'recettes'}; goPane('cuisine'); scrollTop(); }
  // Depuis le Bilan : ouvre directement la fiche du plat du soir
  function openToday(){
    var p=todayPlat();
    if(typeof nutriAOpen==='function') nutriAOpen();
    view=p?{t:'plat',wk:currentKey(),id:p.id,back:'list'}:{t:'list'};
    goPane('cuisine'); scrollTop();
  }
  function todayPlat(){ var k=currentKey(), w=weekOf(k), t=today(); if(!w) return null; return w.plats.filter(function(p){ return p.date_cuisine===t; })[0]||null; }

  return {show:show,render:render,leave:leave,validate:validate,saveWeek:saveWeek,cibles:cibles,ciblesDate:ciblesDate,applyTo:applyTo,
    keptList:keptList,openKept:openKept,openToday:openToday,todayPlat:todayPlat,currentKey:currentKey,_store:store,_view:function(v){ if(v) view=v; return view; }};
})();
