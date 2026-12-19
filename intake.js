/* ═══ 🍽 NUTRITION DU JOUR (02/11/2026) — MASSUP Adrien ═══
   Les totaux du jour viennent de Yazio → app Santé → raccourci « MASSUP Santé » (1 copie par mesure)
   → /api/health → health_days (clés nu_kcal, nu_glu, nu_prot, nu_lip, nu_fib, nu_sucre, nu_sat, nu_sodium, nu_potassium, nu_calcium).
   Ces données NE vont PAS dans DB (le snapshot cloud resterait gonflé à chaque sauvegarde) : le serveur est la
   source, l'app en garde une copie locale (localStorage « massup_intake ») pour l'affichage hors ligne.
   Un jour est « noté » si ses calories > 0 ; un 0 sur une autre mesure = non renseigné par Yazio.
   Demandes d'Adrien (02/11) : moyenne sur 15 jours (02/11 soir, avant 7 ; jamais un « reste à manger » négatif), G · P · L
   toujours dans cet ordre avec l'objectif écrit, page détaillée sur le modèle de l'écran Pas.
   DA Graphite Énergie (02/11, Claude Design) : la section du Bilan est rendue par bilan.js ; ce fichier garde
   les données, la page Nutrition (sans cartes, préfixe bl-) et la carte de la fiche du calendrier (.bl-daycard). */
var INTAKE=(function(){
  var A=null, $=function(id){ return document.getElementById(id); };
  var LS='massup_intake';
  // Valeurs de secours seulement (17/12) : les vrais objectifs viennent de saison.js, par date (goalAt / syncGoals).
  // Objectifs : 3 000 kcal depuis le 06/11 (Adrien : poids à plat ~74,2 kg depuis le 14/10 avec ~2 780 kcal de moyenne ;
  // +200 kcal en glucides → 410 G ; avant : 2 900 kcal du 24/08, confirmé 02/11, avec 360 G) · 150 P · lipides 75 visés (dès 60 c'est très bien), 85 = le gros
  // max acceptable un jour de fast-food — c'est la MOYENNE qui compte, pas un jour (Adrien, 02/11 soir)
  // Sucres = sucres TOTAUX de Yazio (fruits, lait, céréales, sauces) : repère UE 90 g pour 2 000 kcal → ~130 g max à 2 900 kcal (03/11).
  // Potassium : simple repère (info) — Yazio ne le renseigne pas pour beaucoup d'aliments, le total est sous-estimé.
  // low = sous ce seuil, la journée est « pas bonne » (chiffre en orange) — ex. protéines : 150 c'est bien, ~140 ça va, < 130 non (Adrien, 02/11)
  var NUT=[
    {k:'kcal',lbl:'Calories',pick:'G\u00e9n\u00e9ral',short:'kcal',u:'kcal',goal:2700,low:2600,max:2800,kind:'target',col:'kcal'},
    {k:'glu',lbl:'Glucides',short:'G',u:'g',goal:360,low:280,kind:'min',col:'glu'},
    {k:'prot',lbl:'Protéines',short:'P',u:'g',goal:160,low:140,kind:'min',col:'prot'},
    {k:'lip',lbl:'Lipides',short:'L',u:'g',goal:70,max:80,kind:'target',col:'lip'}
    // 23/11 (Adrien : « avec Yazio, tant de fois les aliments n'ont pas d'infos autres que glucides, protéines, lipides ») :
    // fibres (30 g min), sucres (130 g max), graisses saturées (30 g max) et sodium (2 300 mg max) RETIRÉS de l'affichage
    // et des conseils, comme le calcium et le potassium le 18/11. Toujours reçus (nu_fib, nu_sucre, nu_sat, nu_sodium) et exportés.
    // 18/11 (Adrien) : potassium et calcium RETIRÉS de l'affichage — Yazio ne les connaît que pour une partie des aliments
    // (étiquettes sans micronutriments → 0), le chiffre trompe. Les données restent reçues (nu_potassium, nu_calcium) et dans l'export.
  ];
  var BY={}; NUT.forEach(function(n){ BY[n.k]=n; });
  // Objectifs de la SAISON affichée (04/11, saison.js) : masse 3 000 kcal (06/11) · 400 G · 160 P (29/11) · lipides 75/85 ; Sèche 2 250 kcal (2 600 max, 29/11) ·
  // 160 P · lipides 65/75. Les valeurs de NUT ci-dessus = la masse ; syncGoals les ajuste avant chaque rendu (aperçu compris).
  var BASE={}; NUT.forEach(function(n){ BASE[n.k]={goal:n.goal,low:n.low,max:n.max,kind:n.kind}; });
  function fillGoals(n,d){
    var c=(typeof SAISON!=='undefined')?SAISON.cfg(d).nut:null, b=BASE[n.k], o=(c&&c[n.k])||{};
    n.goal=o.goal!=null?o.goal:b.goal; n.kind=o.kind||b.kind;
    n.low=('low' in o)?o.low:(o.kind&&o.kind!==b.kind?undefined:b.low);
    n.max=('max' in o)?o.max:(o.kind&&o.kind!==b.kind?undefined:b.max);
    n.avgMax=o.avgMax;
    return n;
  }
  function syncGoals(){ NUT.forEach(function(n){ fillGoals(n); }); }
  // Mesure k avec ses objectifs À CETTE DATE (17/12 : les paliers changent chaque semaine, un jour passé garde les siens).
  // mean = on juge une moyenne : le maximum de lipides est alors celui de la semaine (avgMax), pas celui d'un jour seul.
  function goalAt(k,d,mean){
    var n={}, s=BY[k]; if(!s) return null; Object.keys(s).forEach(function(x){ n[x]=s[x]; }); fillGoals(n,d);
    if(mean&&n.avgMax!=null) n.max=n.avgMax;
    if(!mean&&d===today()) n.live=1; // journée en cours : jamais « en dessous », elle n'est pas finie
    return n;
  }
  var MACROS=['glu','prot','lip'];
  var cache={days:{},syncAt:0}, _pullAt=0, _status=null, _refreshUntil=0;

  function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function today(){ return ymd(new Date()); }
  function addD(s,n){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return ymd(d); }
  function monOf(s){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()-((d.getDay()+6)%7)); return ymd(d); }
  function monthStart(s,delta){ var d=new Date(s+'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth()+delta); return ymd(d); }
  function monthEnd(s){ return addD(monthStart(s,1),-1); }
  function fmt(n){ return Math.round(n).toLocaleString('fr-FR'); }
  function ago(ts){ var m=Math.round((Date.now()-ts)/60000); return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'; }

  function load(){ try{ var s=localStorage.getItem(LS); if(s){ var c=JSON.parse(s); if(c&&c.days) cache=c; } }catch(e){} }
  function persist(){ try{ localStorage.setItem(LS,JSON.stringify(cache)); }catch(e){ console.warn('[MASSUP] intake cache :',e); } }
  function day(d){ var e=cache.days[d]; return e&&e.kcal>0?e:null; }
  function val(d,k){ var e=day(d); return e&&e[k]>0?e[k]:null; }

  /* ── Saisie à la main (10/12, Adrien : « une journée de petits trucs par-ci par-là que je ne peux pas noter dans Yazio ») ──
     Stockée dans health_days sous nu_m_kcal / nu_m_glu / nu_m_prot / nu_m_lip (RPC health_manual, health.sql) : le raccourci
     Yazio n'envoie jamais ces clés, donc il ne les écrase pas. Un jour qui a nu_m_kcal > 0 = la saisie remplace Yazio pour
     kcal + G · P · L (le reste de l'app ne voit que kcal/glu/prot/lip, comme si Yazio l'avait envoyé). Jour passé saisi
     à la main = complet. « Revenir à Yazio » = les 4 clés remises à 0 (rien n'est supprimé, un 0 est ignoré). */
  var MAN=['kcal','glu','prot','lip'];
  /* 19/12 (Adrien : un restaurant pas noté dans Yazio, « j'espère que ça combine avec ce que j'ajoute sur Yazio ») :
     2e mode « Repas en plus » = clés nu_a_* qui S'AJOUTENT aux totaux Yazio du jour (Yazio continue d'arriver).
     Si un jour a les deux, « Toute la journée » (nu_m_*) gagne. Enregistrer dans un mode remet l'autre à 0. */
  function applyManual(days){
    Object.keys(days).forEach(function(d){
      var e=days[d], y={};
      if(e.m_kcal>0){
        MAN.forEach(function(k){ if(e[k]>0) y[k]=e[k]; if(e['m_'+k]>0) e[k]=e['m_'+k]; else delete e[k]; });
        e._m=1; e._y=y;
      }else if(e.a_kcal>0){
        MAN.forEach(function(k){ if(e[k]>0) y[k]=e[k]; var t=(e[k]>0?e[k]:0)+(e['a_'+k]>0?e['a_'+k]:0); if(t>0) e[k]=Math.round(t*10)/10; else delete e[k]; });
        e._a=1; e._y=y;
      }
    });
    return days;
  }
  function manMode(e){ return e&&e._m?'repl':e&&e._a?'add':null; }
  async function saveManual(d,vals,mode){
    var sb=A&&A.sb&&A.sb(); if(!sb){ A&&A.toast('⚠️ Pas connecté : saisie non enregistrée'); return false; }
    var pre=mode==='add'?'a_':'m_', other=mode==='add'?'m_':'a_';
    var rows=MAN.map(function(k){ return {k:'nu_'+pre+k,v:String(vals&&vals[k]>0?Math.round(vals[k]*10)/10:0)}; })
      .concat(MAN.map(function(k){ return {k:'nu_'+other+k,v:'0'}; }));
    var r=await sb.rpc('health_manual',{p_d:d,p_rows:rows});
    if(r.error){ console.warn('[MASSUP] saisie nutrition :',r.error); A.toast('⚠️ Saisie non enregistrée : '+(r.error.message||'erreur serveur')); return false; }
    // copie locale tout de suite (l'affichage n'attend pas la relecture serveur), puis relecture complète
    var e=cache.days[d]=cache.days[d]||{};
    if(e._m||e._a){ MAN.forEach(function(k){ delete e[k]; if(e._y&&e._y[k]>0) e[k]=e._y[k]; }); delete e._m; delete e._a; delete e._y; }
    MAN.forEach(function(k){ delete e['m_'+k]; delete e['a_'+k]; if(vals&&vals[k]>0) e[pre+k]=Math.round(vals[k]*10)/10; });
    var one={}; one[d]=e; applyManual(one); persist();
    try{ A.onChange(); }catch(err){}
    pull(true); return true;
  }
  var MF=null; // feuille ouverte : {date, mode ('add' | 'repl'), kcal, glu, prot, lip}
  function manFill(d){
    var e=cache.days[d]||{}, m=manMode(e);
    if(m) MF.mode=m;
    MAN.forEach(function(k){ var v=m==='repl'?e[k]:m==='add'?e['a_'+k]:null; MF[k]=v>0?v:null; });
  }
  function manualOpen(d,mode){
    d=d||(mode==='add'?today():addD(today(),-1));
    MF={date:d,mode:mode||'add'}; manFill(d);
    renderManual(true);
  }
  function manualMode(m){ if(!MF||(m!=='add'&&m!=='repl')) return; MF.mode=m; renderManual(false); }
  function manualClose(){ MF=null; if(dac()) return DACD.unsheet('inManual'); var L=$('inManual'); if(L) L.remove(); }
  // Changer la date : si ce jour a déjà une saisie, on la charge ; sinon on garde les chiffres tapés
  function manualDate(v){ if(!MF||!/^\d{4}-\d{2}-\d{2}$/.test(v||'')||v>today()) return; MF.date=v; if(manMode(cache.days[v])) manFill(v); renderManual(false); }
  function manualSet(k,v){ if(!MF||MAN.indexOf(k)<0) return; var x=parseFloat(String(v).replace(',','.')); MF[k]=x>0?x:null; var h=document.querySelector('#inManual .in-man__calc,#inManual .dcd-calc'); if(h) h.innerHTML=calcTxt(); }
  function calcTxt(){
    if(!(MF.glu>0||MF.prot>0||MF.lip>0)) return 'Les calories peuvent dépasser G · P · L (alcool).';
    var c=Math.round((MF.glu||0)*4+(MF.prot||0)*4+(MF.lip||0)*9);
    return 'G · P · L = <b class="bl-num">'+fmt(c)+'</b> kcal'+(MF.kcal>c+50?' · le reste vient de l’alcool':'');
  }
  function modeTxt(){ return MF.mode==='add'?'Un repas pas noté dans Yazio : il s’ajoute à ce que Yazio envoie ce jour-là (continue de noter le reste dans Yazio).':'Pour une journée impossible à noter dans Yazio : elle remplace Yazio pour ce jour-là, partout dans l’app.'; }
  function renderManual(fresh){
    if(dac()) return dcdManual();
    var ov=ensureOv(), L=$('inManual');
    if(!L){ L=document.createElement('div'); L.id='inManual'; L.className='bl-layer'; ov.appendChild(L); }
    var had=!!manMode(cache.days[MF.date]);
    var fld=function(k,lbl,u){ return '<label class="in-man__f"><span>'+lbl+'</span><span class="in-man__in"><input class="bl-input bl-num" type="text" inputmode="decimal" autocomplete="off" value="'+(MF[k]>0?String(MF[k]).replace('.',','):'')+'" placeholder="—" oninput="INTAKE._manSet(\''+k+'\',this.value)"><small>'+u+'</small></span></label>'; };
    L.innerHTML='<div class="bl-scrim'+(fresh?'':' is-still')+'" onclick="INTAKE._manClose()"></div><div class="bl-sheet bl-page-font'+(fresh?'':' is-still')+'" role="dialog" aria-modal="true" aria-label="Saisie à la main">'
      +'<div class="bl-sheet__grab"></div><div class="bl-sheet__h"><h2 class="bl-sheet__t">✏️ Saisie à la main</h2><button type="button" class="bl-ib bl-ib--fill" onclick="INTAKE._manClose()" aria-label="Fermer">✕</button></div>'
      +'<div class="bl-seg bl-seg--sm" role="tablist" style="margin-top:12px">'+[['add','Repas en plus'],['repl','Toute la journée']].map(function(x){ return '<button type="button" role="tab" aria-selected="'+(MF.mode===x[0])+'" onclick="INTAKE._manMode(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('')+'</div>'
      +'<p class="bl-meta in-man__p">'+modeTxt()+'</p>'
      +'<label class="bl-field" style="margin-top:14px"><span class="bl-sr">Date</span><input type="date" class="bl-field__in" value="'+MF.date+'" max="'+today()+'" onchange="INTAKE._manDate(this.value)"><span aria-hidden="true">📅</span></label>'
      +'<div class="in-man__g">'+fld('kcal','Calories','kcal')+fld('glu','Glucides','g')+fld('prot','Protéines','g')+fld('lip','Lipides','g')+'</div>'
      +'<div class="bl-meta in-man__calc" aria-live="polite">'+calcTxt()+'</div>'
      +'<button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:20px;min-height:56px;font-size:16px" onclick="INTAKE._manSave()">Enregistrer ✓</button>'
      +(had?'<button type="button" class="bl-btn bl-btn--ghost bl-btn--block" style="margin-top:10px" onclick="INTAKE._manClear()">Revenir aux données Yazio</button>':'')
      +'</div>';
  }
  async function manualSave(){
    if(!MF) return;
    if(!(MF.kcal>0)){ A.toast('Entre au moins les calories.'); return; }
    if(MF.kcal>10000||['glu','prot','lip'].some(function(k){ return MF[k]>1500; })){ A.toast('Valeur trop grande : vérifie les chiffres.'); return; }
    var d=MF.date, add=MF.mode==='add', ok=await saveManual(d,MF,MF.mode);
    if(!ok) return;
    manualClose(); A.toast(add?'✓ Repas ajouté à Yazio le '+dshort(d):'✓ Journée du '+dshort(d)+' enregistrée'); IN.anchor=d; IN.pickDate=d; IN.selected=null; render();
  }
  async function manualClear(){
    if(!MF) return;
    if(!confirm('Revenir aux données Yazio seules pour le '+dshort(MF.date)+' ? La saisie à la main sera ignorée.')) return;
    var d=MF.date, ok=await saveManual(d,null,'repl');
    if(!ok) return;
    manualClose(); A.toast('✓ Données Yazio rétablies'); render();
  }

  /* ── Synchro : SES lignes nu_* de health_days (RLS) ── */
  async function pull(force){
    if(!A) return;
    var sb=A.sb&&A.sb(); if(!sb){ _status='off'; return; }
    if(!force&&Date.now()-_pullAt<60000) return;
    _pullAt=Date.now();
    var since=addD(today(),-400), offset=0, rows=[];
    try{
      while(true){
        var r=await sb.from('health_days').select('d,k,v,updated_at').gte('d',since).like('k','nu_*').order('d').order('k').range(offset,offset+999);
        if(r.error){ _status='err'; rerender(); return; }
        var page=r.data||[]; rows=rows.concat(page);
        if(page.length<1000) break;
        offset+=1000;
      }
      _status='ok';
      var days={};
      rows.forEach(function(row){ var k=String(row.k).slice(3), v=Number(row.v);
        // 09/11 : heure d'envoi des kcal du jour — un jour envoyé AVANT sa fin (↻ fait dans la journée) est incomplet
        if(k==='kcal'&&row.updated_at){ var u=Date.parse(row.updated_at); if(u>0) (days[row.d]=days[row.d]||{})._u=u; }
        if(!(v>0)) return; (days[row.d]=days[row.d]||{})[k]=Math.round(v*10)/10; });
      applyManual(days);
      var changed=JSON.stringify(days)!==JSON.stringify(cache.days);
      cache={days:days,syncAt:Date.now()}; persist();
      // Pesées Renpho → Santé → bw_kg (04/11) : remises à l'app, qui les ajoute à l'historique sans rien écraser
      try{
        var wr=await sb.from('health_days').select('d,v').eq('k','bw_kg').gte('d',since).order('d');
        if(!wr.error&&A.onWeights){ var wm={}; (wr.data||[]).forEach(function(row){ var v=Number(row.v); if(v>=30&&v<=200) wm[row.d]=Math.round(v*10)/10; }); A.onWeights(wm); }
      }catch(e){ console.warn('[MASSUP] pesées Santé :',e); }
      if(changed||Date.now()<_refreshUntil){ try{ A.onChange(); }catch(e){} if(changed&&Date.now()<_refreshUntil) A.toast('✅ Nutrition Yazio reçue dans MASSUP'); } // après un ↻ : le Bilan se redessine toujours (alerte « bilan prêt », 09/11)
      rerender();
    }catch(e){ _status='err'; rerender(); }
  }
  // Même raccourci que les pas : il envoie tout (pas + nutrition + pesée)
  function refresh(){
    _refreshUntil=Date.now()+60000;
    // 03/11 : heure du dernier ↻ (raccourci Santé) — la note de la semaine ne se grave qu'après un ↻ fait après le dimanche 20 h
    try{ localStorage.setItem('massup_refreshAt',String(Date.now())); }catch(e){}
    if(A&&A.runShortcut) A.runShortcut();
  }
  document.addEventListener('visibilitychange',function(){
    if(document.hidden||!A) return;
    if(Date.now()<_refreshUntil){ pull(true); [1500,4000,9000].forEach(function(t){ setTimeout(function(){ if(!document.hidden&&Date.now()<_refreshUntil) pull(true); },t); }); }
    else pull(false);
  });

  /* ── Calculs ── */
  // Jour COMPLET (09/11, Adrien : « le matin je n'ai pas fait mes calories, la moyenne est faussée ») : ses totaux ont été
  // envoyés APRÈS minuit (un ↻ fait pendant la journée donne un jour à moitié rempli). Aujourd'hui ne l'est jamais.
  function complete(d){ if(d>=today()) return false; var e=cache.days[d]; if(!e||e._m||e._u==null) return true; return e._u>=new Date(addD(d,1)+'T00:00:00').getTime(); }
  // Moyenne d'une mesure sur [start, end] : jours NOTÉS et COMPLETS seulement (n = nb de jours comptés, total = jours écoulés)
  // 27/11 (Adrien : « un jour à 240 g de protéines fausse toute la moyenne, le corps n'en profite pas ») : dans les MOYENNES
  // (jamais dans le chiffre du jour), les protéines sont plafonnées à 2,2 g/kg de poids de corps (≈ 165 g à 75 kg) — le haut
  // de la fourchette au-delà de laquelle la prise de muscle n'augmente plus. Le surplus sert d'énergie : il reste compté dans
  // les calories. Calories, glucides, lipides : pas de plafond (un excès est stocké, il compte pour le poids).
  var PROT_CAP_GKG=2.2;
  function bwAt(d){ var bw=(typeof DB!=='undefined'&&DB.bodyWeight)||[], v=null; for(var i=0;i<bw.length;i++){ if(bw[i]&&bw[i].date<=d&&parseFloat(bw[i].weight_kg)>0) v=parseFloat(bw[i].weight_kg); } return v||75; }
  function capOf(d,k){ return k==='prot'?Math.round(PROT_CAP_GKG*bwAt(d)):null; }
  function capVal(d,k,v){ var c=v==null?null:capOf(d,k); return c!=null&&v>c?c:v; }
  function avg(start,end,k){
    var s=0,n=0,total=0;
    for(var d=start;d<=end&&d<=today();d=addD(d,1)){ total++; var v=capVal(d,k,val(d,k)); if(v!=null&&complete(d)){ s+=v; n++; } }
    return {v:n?s/n:null,n:n,total:total};
  }
  // Les 7 derniers jours COMPLETS (hier et les 6 d'avant) : aujourd'hui, encore en cours, fausserait la moyenne
  function last7(){ var end=addD(today(),-1); return {start:addD(end,-6),end:end}; }
  // 15 derniers jours complets (02/11 soir, Adrien : « pour vraiment me rendre compte »)
  function last15(){ var end=addD(today(),-1); return {start:addD(end,-14),end:end}; }
  function status(n,v){
    if(v==null) return {txt:'non noté',ok:false};
    if(n.kind==='max') return v<=n.goal?{txt:'✓ sous le max',ok:true}:{txt:'au-dessus du max',ok:false};
    if(n.kind==='target'&&n.low!=null&&v<n.low) return {txt:'sous la zone',ok:false};
    if(n.kind==='target') return v<=n.goal?{txt:'✓ dans la cible',ok:true}:v<=n.max?{txt:'✓ sous les '+n.max+' g',ok:true}:{txt:'au-dessus de '+n.max+' g',ok:false};
    return v>=n.goal?{txt:'✓ objectif',ok:true}:{txt:Math.round(v/n.goal*100)+' % de l’objectif',ok:false};
  }

  function avgVals(start,end){ var o={},n=0; NUT.forEach(function(x){ var a=avg(start,end,x.k); o[x.k]=a.v; if(x.k==='kcal'){ n=a.n; o._total=a.total; } }); o._n=n; return o; }

  /* ── Page complète — DA « Graphite Énergie » (02/11/2026, livraison Claude Design : screenNutrition) ──
     Sans cartes : 7 derniers jours (kcal + G · P · L en lignes) · Historique (puces, Semaine | Mois | An,
     détail du jour avec la répartition G · P · L, barres, 4 stats) · Le reste (micros) · lien Recettes.
     La carte du Bilan est rendue par bilan.js (section Nutrition). */
  var NB=' ';
  function nb(n){ return fmt(n).replace(/\s/g,NB); }
  function un(t){ return '<span class="bl-unit">'+t+'</span>'; }
  function cvar(n){ return n.col==='kcal'?'var(--acc2)':'var(--in-'+n.col+')'; }
  function refOf(n){ return n.kind==='target'&&!zoned(n)?n.max:n.goal; }
  // Zone à tenir des deux côtés (kcal en stabilisation, ex. 2 800-3 000) : ni trop, ni trop peu
  function zoned(n){ return n.kind==='target'&&n.low!=null&&n.max!=null; }
  // [texte, classe du texte, classe de la valeur, classe de la jauge]
  // Étiquettes COURTES (02/11 soir, Adrien : « pas de phrases trop longues ») — [texte, classe texte, classe valeur, classe jauge]
  function tagOf(n,v){
    if(n.kind==='max') return v>n.goal?['au-dessus','bl-warn','bl-warn','is-warn']:['\u2713 sous le max','bl-pos','',''];
    if(zoned(n)) return v>n.max?['au-dessus','bl-warn','bl-warn','is-warn']:v<n.low?(n.live?[Math.round(v/n.goal*100)+NB+'%','bl-mut','','']:['en dessous','bl-warn','bl-warn','is-warn']):['\u2713 dans la zone','bl-pos','',''];
    if(n.kind==='target') return v>n.max?['au-dessus','bl-warn','bl-warn','is-warn']:v>n.goal?['\u2713 acceptable','bl-pos','','']:['\u2713 dans la cible','bl-pos','',''];
    return v>=n.goal?['\u2713 objectif','bl-pos','','']:[Math.round(v/n.goal*100)+NB+'%','bl-mut','',''];
  }
  function goalTxt(n){ return '/ '+nb(n.goal)+' '+n.u+(n.kind==='max'?' max':n.kind==='target'?' visés':''); }
  function rowHtml(n,a,big,tap){
    var v=a.v;
    if(v==null) return '<div class="bl-mrow"><div class="bl-mrow__h"><span class="bl-mrow__n">'+(big?'<i class="bl-dot" style="background:'+cvar(n)+'"></i>':'')+n.lbl+'</span><span class="bl-num bl-mrow__v bl-mut"'+(big?'':' style="font-size:20px"')+'>—</span></div><div class="bl-trk'+(big?' bl-trk--lg':'')+'"></div><div class="bl-mrow__t">non renseigné par Yazio</div></div>';
    var t=tagOf(n,v), part=a.n<a.total?' · '+a.n+' j renseignés':'';
    var inner='<div class="bl-mrow__h"><span class="bl-mrow__n">'+(big?'<i class="bl-dot" style="background:'+cvar(n)+'"></i>':'')+n.lbl+'</span><span class="bl-num bl-mrow__v '+t[2]+'"'+(big?'':' style="font-size:20px"')+'>'+nb(v)+un(goalTxt(n))+'</span></div>'
      +'<div class="bl-trk'+(big?' bl-trk--lg':'')+'"><i class="'+t[3]+'" style="width:'+Math.min(100,v/refOf(n)*100).toFixed(0)+'%;'+(t[3]?'':'background:'+cvar(n))+'"></i></div><div class="bl-mrow__t '+t[1]+'">'+t[0]+(big?'':part)+'</div>';
    return tap?'<button type="button" class="bl-mrow bl-mrow--btn" onclick="INTAKE._metric(\''+n.k+'\',true)">'+inner+'</button>':'<div class="bl-mrow">'+inner+'</div>';
  }
  function cardHtml(){ return ''; }
  function renderCard(){ pull(false); }

  var IN={metric:'kcal',mode:'week',anchor:today(),selected:null,touchX:null,touchY:null};
  function ensureOv(){
    var ov=$('inOverlay'); if(ov) return ov;
    ov=document.createElement('div'); ov.className='bl-overlay in-overlay'; ov.id='inOverlay';
    ov.innerHTML='<div class="bl-page" id="inBody"></div>';
    document.body.appendChild(ov); return ov;
  }
  // v2 (02/11 soir, retours d'Adrien) : la page s'ouvre sur l'Historique (mesure choisie dans une petite liste),
  // le chiffre du haut = MOYENNE de la période (jours notés), un jour touché montre ses kcal + G · P · L en jauges ;
  // en dessous, les moyennes des 15 derniers jours. Sans date : la semaine d'hier, aucun jour choisi.
  function open(date){
    IN.mode='week'; IN.anchor=date||last7().end; IN.selected=null; IN.pickDate=date||null;
    try{ if(typeof closeDayModal==='function') closeDayModal(); }catch(e){}
    var ov=ensureOv(), fresh=!ov.classList.contains('open');
    ov.classList.add('open'); document.body.style.overflow='hidden'; if(fresh&&dac()&&$('inBody')) $('inBody').innerHTML=''; render(fresh); if(fresh) ov.scrollTop=0; if(fresh&&dac()) DACD.enter(ov); pull(true);
  }
  function close(){ if(dac()&&$('inManual')){ MF=null; $('inManual').remove(); } var ov=$('inOverlay'); if(ov) ov.classList.remove('open'); document.body.style.overflow=''; try{ A.onChange(); }catch(e){} }
  function isOpen(){ var ov=$('inOverlay'); return !!(ov&&ov.classList.contains('open')); }
  function rerender(){ if(isOpen()) render(); }
  function periodData(){
    var t=today(), n=BY[IN.metric], pts=[], start, end;
    if(IN.mode==='week'||IN.mode==='month'){
      start=IN.mode==='week'?monOf(IN.anchor):monthStart(IN.anchor,0); end=IN.mode==='week'?addD(start,6):monthEnd(start);
      for(var d=start;d<=end;d=addD(d,1)){
        var num=Number(d.slice(8,10));
        pts.push({start:d,end:d,v:val(d,n.k),fut:d>t,l:IN.mode==='week'?'LMMJVSD'.charAt((new Date(d+'T12:00:00').getDay()+6)%7):(num===1||num%7===1&&num<29?String(num):''),detail:new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})});
      }
    } else {
      var y=Number(IN.anchor.slice(0,4)); start=y+'-01-01'; end=y+'-12-31';
      for(var m=0;m<12;m++){
        var ms=y+'-'+String(m+1).padStart(2,'0')+'-01', me=monthEnd(ms), a=avg(ms,me,n.k);
        pts.push({start:ms,end:me,v:a.v,n:a.n,fut:ms>t,l:'JFMAMJJASOND'.charAt(m),detail:new Date(ms+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})});
      }
    }
    if(IN.mode==='year') IN.selected=null; // Semaine et Mois : un jour se touche (02/11 soir)
    else if(IN.pickDate){ pts.forEach(function(p,i){ if(p.start===IN.pickDate) IN.selected=i; }); IN.pickDate=null; }
    return {pts:pts,start:start,end:end};
  }
  // Jour dont on prend les objectifs pour juger une période : son dernier jour, ou aujourd'hui si elle est en cours
  function refDay(end){ var t=today(); return end<t?end:t; }
  // État d'une valeur du jour : ok (objectif tenu) · mid (un peu court) · bad (« pas bien » : sous le seuil low ou au-dessus du max)
  function stateOf(n,v){
    if(v==null) return 'na';
    if(n.kind==='max') return v<=n.goal?'ok':'bad';
    if(zoned(n)) return v>n.max?'bad':v>=n.low?'ok':n.live?'mid':'bad';
    if(n.kind==='target') return v<=n.goal?'ok':v<=n.max?'mid':'bad';
    return v>=n.goal?'ok':(n.low!=null&&v<n.low)?'bad':'mid';
  }
  // Un carré : nom, valeur / objectif, jauge ; « main » = la mesure choisie (dégradé de sa couleur qui brille)
  function sqHtml(n,v,main){
    var st=stateOf(n,v), ref=refOf(n);
    return '<div class="in-sq in-sq--'+st+(main?' is-main':'')+'" style="--c:'+cvar(n)+'"><span class="in-sq__n">'+(n.k==='kcal'?'Calories':n.lbl)+(st==='ok'?' <em class="ok" aria-label="objectif tenu">✓</em>':'')+'</span>'
      +'<b class="bl-num'+(st==='bad'?' bl-warn':'')+'">'+(v==null?'—':nb(v))+un('/'+nb(n.goal)+(n.u==='kcal'?'':' '+n.u))+'</b>'
      +'<i class="in-sq__t"><i style="width:'+(v==null?0:Math.min(100,v/ref*100)).toFixed(0)+'%"></i></i></div>';
  }
  // Le jour touché (v3, 02/11 soir) : en haut la mesure choisie du jour (+ ses kcal à droite), puis 4 carrés —
  // la mesure choisie en premier, mise en avant. « Général » = les kcal en avant + G · P · L, et le reste en une ligne.
  function dayHtml(d){
    var e=day(d), n=goalAt(IN.metric,d), gen=n.k==='kcal';
    var lbl=new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
    var h='<div class="in-day" aria-live="polite"><div class="in-day__h"><div style="min-width:0"><div class="bl-lbl">'+lbl+(gen?'':' · '+n.lbl)+(e&&e._m?' · ✏️ à la main':e&&e._a?' · ✏️ + repas ajouté':'')+'</div>';
    var manBtn='<button type="button" class="bl-btn bl-btn--ghost bl-btn--sm in-day__man" onclick="INTAKE.manual(\''+d+'\')">✏️ '+(manMode(e)?'Modifier la saisie':'Ajouter un repas')+'</button>';
    if(!e) return h+'<div class="in-day__v bl-mut">Rien de noté</div></div><button type="button" class="bl-ib" onclick="INTAKE._select(-1)" aria-label="Fermer le détail du jour">✕</button></div>'+manBtn+'</div>';
    var v=e[n.k]>0?e[n.k]:null;
    h+='<div class="in-day__v bl-num">'+(v==null?'—':nb(v))+un(n.u)+'</div></div>'
      +(gen?'':'<div class="in-day__k"><span>Calories</span><b class="bl-num">'+nb(e.kcal)+un('kcal')+'</b></div>')
      +'<button type="button" class="bl-ib" onclick="INTAKE._select(-1)" aria-label="Fermer le détail du jour">✕</button></div>';
    var order=[n.k].concat(['kcal','glu','prot','lip'].filter(function(k){ return k!==n.k; })).slice(0,4);
    h+='<div class="in-sqs">'+order.map(function(k,i){ return sqHtml(goalAt(k,d),e[k]>0?e[k]:null,i===0); }).join('')+'</div>';
    if(gen){
      var mic=NUT.filter(function(x){ return x.col==='mic'&&e[x.k]>0; }).map(function(x){ var b=stateOf(x,e[x.k])==='bad'; return '<span class="'+(b?'bl-warn':'')+'">'+(x.k==='sat'?'Gr. sat.':x.lbl)+' <b>'+nb(e[x.k])+' '+x.u+'</b>'+'</span>'; }).join('');
      if(mic) h+='<div class="in-day__mic">'+mic+'</div>';
    }
    return h+manBtn+'</div>';
  }
  // Bloc du bas (v3) : les 15 derniers jours en UNE carte compacte — kcal + G · P · L en avant, le reste en petite liste
  function fifteenHtml(){
    var w=last15(), kc=avg(w.start,w.end,'kcal'), n=goalAt('kcal',null,true);
    var cell=function(k){ var x=goalAt(k,null,true), a=avg(w.start,w.end,k), t=a.v!=null?tagOf(x,a.v):null;
      return '<div class="in-f__m"><span><i class="bl-dot" style="background:'+cvar(x)+'"></i>'+x.lbl+'</span><b class="bl-num '+(t?t[2]:'bl-mut')+'">'+(a.v==null?'—':nb(a.v))+un('/'+x.goal+' g')+'</b>'
        +'<i class="in-sq__t"><i class="'+(t?t[3]:'')+'" style="width:'+(a.v==null?0:Math.min(100,a.v/refOf(x)*100)).toFixed(0)+'%;'+(t&&t[3]?'':'background:'+cvar(x))+'"></i></i></div>'; };
    var kt=kc.v!=null?tagOf(n,kc.v):null;
    return '<section class="bl-sec"><div class="in-f"><div class="in-f__h"><h2 class="bl-sec__t bl-sec__t--sm">15 derniers jours</h2><span class="bl-meta">'+kc.n+'/15 notés</span></div>'
      +'<div class="in-f__k"><b class="bl-num">'+(kc.v==null?'—':nb(kc.v))+un('/ '+nb(n.goal)+' kcal')+'</b>'+(kt?'<span class="'+kt[1]+'">'+kt[0]+'</span>':'')+'</div>'
      +'<div class="bl-trk"><i class="is-kcal" style="width:'+(kc.v==null?0:Math.min(100,kc.v/n.goal*100)).toFixed(0)+'%"></i></div>'
      +'<div class="in-f__ms">'+MACROS.map(cell).join('')+'</div>'
      +(NUT.some(function(x){ return x.col==='mic'; })?'<div class="in-f__rest">'+NUT.filter(function(x){ return x.col==='mic'; }).map(function(x){ var a=avg(w.start,w.end,x.k), b=a.v!=null&&stateOf(x,a.v)==='bad';
        return '<button type="button" onclick="INTAKE._metric(\''+x.k+'\',true)"><span>'+x.lbl+'</span><b class="'+(b?'bl-warn':'')+'">'+(a.v==null?'—':nb(a.v))+'<small> / '+nb(x.goal)+' '+x.u+(x.kind==='max'?' max':'')+'</small>'+'</b></button>'; }).join('')+'</div>':'')
      +'</div></section>';
  }
  function historyHtml(){
    if(dac()) return dcdHistory();
    var D=periodData(), n=goalAt(IN.metric,refDay(D.end)), nm=goalAt(IN.metric,refDay(D.end),true), pts=D.pts, wk=IN.mode==='week';
    var title=wk?dshort(D.start)+' → '+dshort(D.end):IN.mode==='month'?new Date(D.start+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}).replace(/^./,function(c){ return c.toUpperCase(); }):D.start.slice(0,4);
    var pick='<label class="bl-pick"><span>'+(n.pick||n.lbl)+'</span><span aria-hidden="true">▾</span>'
      +'<select aria-label="Mesure affichée" onchange="INTAKE._metric(this.value)">'+NUT.map(function(x){ return '<option value="'+x.k+'"'+(x.k===IN.metric?' selected':'')+'>'+(x.pick||x.lbl)+'</option>'; }).join('')+'</select></label>';
    var seg='<div class="bl-seg bl-seg--sm" role="tablist" style="margin-top:12px">'+[['week','Semaine'],['month','Mois'],['year','An']].map(function(x){ return '<button type="button" role="tab" aria-selected="'+(IN.mode===x[0])+'" onclick="INTAKE._mode(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('')+'</div>';
    var nav='<div class="bl-nav"><button type="button" class="bl-ib" onclick="INTAKE._page(-1)" aria-label="Période précédente">‹</button><span>'+title+'</span><button type="button" class="bl-ib" onclick="INTAKE._page(1)" aria-label="Période suivante"'+(D.end>=today()?' disabled':'')+'>›</button></div>';
    // En haut : la MOYENNE de la période (jours notés seulement) ; un jour non noté = un trou dans les barres
    var a=avg(D.start,D.end<today()?D.end:today(),n.k), tg=a.v!=null?tagOf(nm,a.v):null;
    var head='<div class="bl-detail" style="padding-bottom:0"><div class="bl-lbl">Moyenne '+(wk?'de la semaine':IN.mode==='month'?'du mois':'de l’année')+'</div>'
      +'<div class="bl-detail__row"><span class="bl-num bl-detail__v '+(tg?tg[2]:'bl-mut')+'">'+(a.v==null?'—':nb(a.v)+un(goalTxt(n)))+'</span>'+(tg?'<span class="'+tg[1]+'" style="font-size:11px;font-weight:800;white-space:nowrap">'+tg[0]+'</span>':'')+'</div></div>';
    var vals=pts.filter(function(p){ return !p.fut&&p.v!=null; });
    var topv=Math.max(refOf(n)*1.15,Math.max.apply(null,[0].concat(vals.map(function(p){ return p.v; }))));
    var gp=(refOf(n)/topv*100).toFixed(1);
    var bars='<div class="bl-bars"><i class="bl-bars__goal" style="bottom:'+gp+'%"></i><span class="bl-bars__gl" style="bottom:'+gp+'%">'+(n.kind==='min'||zoned(n)?'objectif ':'max ')+nb(refOf(n))+'</span>'
      +pts.map(function(p,i){
        var na=!p.fut&&p.v==null, pn=IN.mode==='year'?n:goalAt(n.k,p.start), over=p.v!=null&&(pn.kind==='max'?p.v>pn.goal:pn.kind==='target'?p.v>pn.max:false);
        var bar='<i style="height:'+(p.fut||p.v==null?0:Math.max(2,p.v/topv*100)).toFixed(1)+'%;background:'+(over?'var(--x-orange)':cvar(n))+'"></i>';
        var cls='bl-bars__b'+(na?' is-gap':'');
        return IN.mode!=='year'?'<button type="button" class="'+cls+'" aria-pressed="'+(i===IN.selected)+'" onclick="INTAKE._select('+i+')" aria-label="'+p.detail+(p.v==null?' · non noté':' · '+fmt(p.v)+' '+n.u)+'"'+(p.fut?' disabled':'')+'>'+bar+'</button>':'<span class="'+cls+'" aria-hidden="true">'+bar+'</span>';
      }).join('')+'</div>'
      +'<div class="bl-bars__x">'+pts.map(function(p,i){ return '<span class="'+(IN.mode!=='year'&&i===IN.selected?'is-on':'')+'">'+(IN.mode==='month'&&i===IN.selected?String(Number(p.start.slice(8,10))):p.l)+'</span>'; }).join('')+'</div>';
    var sel=IN.mode!=='year'&&IN.selected!=null&&pts[IN.selected]?dayHtml(pts[IN.selected].start):'';
    return '<div class="bl-sec__head"><h2 class="bl-sec__t">Historique</h2>'+pick+'</div>'+seg+nav+head+'<div class="in-swipe">'+bars+'</div>'+sel;
  }
  // ── DA « Courant » (16/12/2026) : Historique sur le gabarit des détails du Bilan (v6.html, V.nutri) ──
  // Moyenne de la période en dégradé (orange pour les kcal, couleur de la macro sinon) + barres (objectif en pointillés),
  // le jour touché, 3 stats en verre. Mêmes données et mêmes gestes (mesure, Semaine | Mois | An, ‹ › et balayage, jour).
  function dac(){ return typeof DACD!=='undefined'&&DACD.on(); }
  var DCD_G={kcal:['#FFB86B','#FF7A3D'],glu:['#9CC8FF','#4D9DFF'],prot:['#7EEBB5','#2FB774'],lip:['#FFCB8A','#E08A2E']};
  var DCD_C={kcal:'#FF9F5A',glu:'#6FAEF0',prot:'#4CC88A',lip:'#E89A4A'};
  var DCD_PG={wrap:function(){ return document.querySelector('#inBody .dcd-chart'); },go:function(d){ if(d>0&&periodData().end>=today()) return false; page(d); return true; },peek:dcdPeek};
  function dfr(d,o){ return new Date(d+'T12:00:00').toLocaleDateString('fr-FR',o).replace(/^./,function(c){ return c.toUpperCase(); }); }
  function sgn(n){ return (n>=0?'+':'−')+nb(Math.abs(n)); }
  function dcdChart(){
    var D=DACD, P=periodData(), n=goalAt(IN.metric,refDay(P.end)), pts=P.pts, yr=IN.mode==='year', t=today(), ref=refOf(n), si=!yr&&IN.selected!=null&&pts[IN.selected]?IN.selected:-1;
    var topv=Math.max(ref*1.15,Math.max.apply(null,[0].concat(pts.map(function(p){ return p.fut||p.v==null?0:p.v; }))));
    var B=pts.map(function(p,i){ return {h:p.fut||p.v==null?0:Math.max(3,p.v/topv*100),bad:stateOf(yr?n:goalAt(n.k,p.start),p.v)==='bad',sel:i===si,now:p.start<=t&&p.end>=t,na:!p.fut&&p.v==null,s:p.start,e:p.end,
      on:!yr&&!p.fut?'INTAKE._select('+i+')':null,lbl:p.detail+(p.v==null?' · non noté':' · '+fmt(p.v)+' '+n.u)}; });
    return D.slide(B,pts.map(function(p){ return p.l; }),{goal:ref/topv*100,goalLab:nb(ref),sel:si,selLab:IN.mode==='month'&&si>=0?String(si+1):null});
  }
  function dcdPeek(dir){
    if(dir>0&&periodData().end>=today()) return null;
    var k={a:IN.anchor,s:IN.selected,p:IN.pickDate}, h;
    IN.anchor=IN.mode==='week'?addD(monOf(IN.anchor),dir*7):monthStart(IN.anchor,IN.mode==='month'?dir:dir*12); IN.selected=null; IN.pickDate=null;
    try{ h=dcdChart(); } finally { IN.anchor=k.a; IN.selected=k.s; IN.pickDate=k.p; }
    return h;
  }
  // Panneau commun au jour choisi et aux 15 derniers jours : la mesure en grand, sa jauge, puis les 3 autres
  function dcdPanel(o){
    var n=o.n, v=o.get(n.k), tg=v!=null?tagOf(n,v):null, g=DCD_G[n.k]||DCD_G.kcal;
    var cell=function(k){ var x=goalAt(k,o.at,o.mean), a=o.get(k), pc=a==null?null:Math.round(a/x.goal*100), over=stateOf(x,a)==='bad'&&x.kind!=='min', ok=stateOf(x,a)==='ok';
      return '<div class="dcd-mac" style="--c:'+(over?'#FFA94D':DCD_C[k]||DCD_C.kcal)+'"><span>'+x.lbl+'</span><b>'+DACD.num(a==null?'—':nb(a),a==null?null:Math.round(a),'int',o.key+k)+'<small>/'+nb(x.goal)+(x.u==='kcal'?'':NB+x.u)+'</small></b>'
        +'<div class="dcd-trk"><i style="width:'+(a==null?0:Math.min(100,a/refOf(x)*100)).toFixed(0)+'%"></i></div><em'+(over?' class="over"':'')+'>'+(pc==null?'non noté':pc+NB+'%'+(ok?' ✓':''))+'</em></div>'; };
    return '<div class="dcd-card dcd-nut" data-dcd-b="'+o.key+'" style="--g1:'+g[0]+';--g2:'+g[1]+'"><div class="dcd-ch"><h3 data-dcd-t="'+o.key+'t">'+o.title+'</h3><small>'+o.meta+'</small>'+(o.close?'<button type="button" class="dcd-ib dcd-ib--sm" onclick="INTAKE._select(-1)" aria-label="Revenir à la moyenne">'+DACD.ico('x')+'</button>':'')+'</div>'
      +(n.k==='kcal'?'':'<span class="dcd-lab">'+n.lbl+'</span>')
      +'<div class="dcd-nut__v"><b>'+DACD.num(v==null?'—':nb(v),v==null?null:Math.round(v),'int',o.key+'v')+'<small>/ '+nb(n.goal)+' '+n.u+'</small></b>'+(tg?'<span class="dcd-delta '+(tg[1]==='bl-pos'?'up':tg[1]==='bl-warn'?'dn':'lab')+'">'+tg[0]+'</span>':'')+'</div>'
      +'<div class="dcd-trk dcd-trk--g"><i style="width:'+(v==null?0:Math.min(100,v/refOf(n)*100)).toFixed(0)+'%"></i></div>'
      +'<div class="dcd-macs">'+['kcal','glu','prot','lip'].filter(function(k){ return k!==n.k; }).slice(0,3).map(cell).join('')+'</div></div>';
  }
  // Le jour touché : tout ce qui est sous le graphique parle de CE jour (Adrien, 16/12)
  function dcdDay(d,a,pts){
    var D=DACD, e=day(d), n=goalAt(IN.metric,d), now=d===today(), v=e&&e[n.k]>0?e[n.k]:null;
    var edit=D.list([{lead:'<span class="dcd-chip" style="--c:#A3AAB8">'+D.ico('pencil')+'</span>',n:manMode(e)?'Modifier la saisie':'Ajouter un repas pas noté',sub:e&&e._m?'saisi à la main':e&&e._a?'un repas ajouté à Yazio':'s’ajoute à Yazio · ou toute la journée',on:"INTAKE.manual('"+d+"')",ic:'chev'}],'','man');
    var ttl=dfr(d,{weekday:'long',day:'numeric',month:'long'});
    if(!e) return '<div class="dcd-card dcd-nut" data-dcd-b="day"><div class="dcd-ch"><h3 data-dcd-t="dayt">'+ttl+'</h3><button type="button" class="dcd-ib dcd-ib--sm" onclick="INTAKE._select(-1)" aria-label="Revenir à la moyenne">'+D.ico('x')+'</button></div><p class="dcd-sub">Rien de noté ce jour-là.</p></div>'+edit;
    var dv=v!=null&&a.v!=null?Math.round(v-a.v):null, P=e.prot>0?e.prot/bwAt(d):null, rk=pts.filter(function(p){ return !p.fut&&p.v!=null; }), r=rk.filter(function(p){ return p.v>v; }).length+1;
    return dcdPanel({key:'day',n:n,at:d,title:ttl,meta:now?'en cours':e._m?'à la main':e._a?'+ repas ajouté':'',close:1,get:function(k){ return e[k]>0?e[k]:null; }})
      +D.stats([['Vs moyenne',dv==null?'—':sgn(dv),dv==null||n.u==='kcal'?'':n.u,dv,'sg'],['Protéines',P==null?'—':String(Math.round(P*10)/10).replace('.',','),P==null?'':'g/kg',P==null?null:Math.round(P*10)/10,'d1'],['Rang',v==null?'—':String(r),v==null?'':'/ '+rk.length,v==null?null:r,'int']])+edit;
  }
  function dcdHistory(){
    var D=DACD, P=periodData(), n=goalAt(IN.metric,refDay(P.end)), nm=goalAt(IN.metric,refDay(P.end),true), pts=P.pts, wk=IN.mode==='week', yr=IN.mode==='year', t=today(), g=DCD_G[n.k]||DCD_G.kcal;
    var title=wk?dshort(P.start)+' – '+dshort(P.end):IN.mode==='month'?dfr(P.start,{month:'long',year:'numeric'}):P.start.slice(0,4);
    var pick='<label class="dcd-pick" style="--c:'+(DCD_C[n.k]||DCD_C.kcal)+'"><i aria-hidden="true"></i><span>'+(n.pick||n.lbl)+'</span>'+D.ico('down')
      +'<select aria-label="Mesure affichée" onchange="INTAKE._metric(this.value)">'+NUT.map(function(x){ return '<option value="'+x.k+'"'+(x.k===IN.metric?' selected':'')+'>'+(x.pick||x.lbl)+'</option>'; }).join('')+'</select></label>';
    var ctl='<div class="dcd-ctl">'+pick+D.seg([['week','Semaine',wk,"INTAKE._mode('week')"],['month','Mois',IN.mode==='month',"INTAKE._mode('month')"],['year','An',yr,"INTAKE._mode('year')"]],'sm')+'</div>';
    var a=avg(P.start,P.end<t?P.end:t,n.k), tg=a.v!=null?tagOf(nm,a.v):null, vals=pts.filter(function(p){ return !p.fut&&p.v!=null; });
    var out=ctl+D.hero('<div class="dcd-hero__h"><span class="dcd-lab">Moyenne · '+(wk?'semaine':yr?'année':'mois')+(n.k==='kcal'?'':' · '+n.lbl.toLowerCase())+'</span></div>'
      +'<div class="dcd-hero__v">'+D.big(a.v==null?'—':nb(a.v),a.v==null?null:Math.round(a.v),'int',a.v==null?'':n.u)
      +(tg?'<span class="dcd-delta '+(tg[1]==='bl-pos'?'up':tg[1]==='bl-warn'?'dn':'lab')+'" data-dcd-t="dl">'+tg[0]+' <small>'+(n.kind==='min'?'de ':n.kind==='max'?'max ':'cible ')+nb(n.goal)+'</small></span>':'')+'</div>'
      +D.chart(dcdChart(),'in-swipe')+D.nav(title,'INTAKE._page(-1)','INTAKE._page(1)',P.end<t),'--g1:'+g[0]+';--g2:'+g[1]);
    if(!yr&&IN.selected!=null&&pts[IN.selected]) return out+dcdDay(pts[IN.selected].start,a,pts);
    var past=pts.filter(function(p){ return !p.fut&&p.start<=t; }).length, ok=vals.filter(function(p){ return stateOf(yr?n:goalAt(n.k,p.start),p.v)==='ok'; }).length;
    var hi=vals.length?Math.max.apply(null,vals.map(function(p){ return p.v; })):null, w=last15(), c15=avg(w.start,w.end,'kcal');
    out+=D.stats([[yr?'Mois notés':'Jours notés',String(vals.length),'/ '+past,vals.length,'int'],[n.kind==='min'?'Objectif tenu':n.kind==='max'?'Sous le max':'Dans la cible',String(ok),'/ '+vals.length,ok,'int'],
      [yr?'Meilleur mois':'Plus haut',hi==null?'—':nb(hi),hi==null||n.u==='kcal'?'':n.u,hi==null?null:Math.round(hi),'int']]);
    out+=dcdPanel({key:'d15',n:goalAt('kcal',null,true),mean:true,title:'15 derniers jours',meta:c15.n+'/15 notés',get:function(k){ return avg(w.start,w.end,k).v; }});
    if(_status==='err') out+='<div class="bl-errbar dcd-err" data-dcd-b="err">La synchro Yazio a échoué · réessaie avec ↻ sur le Bilan</div>';
    return out+D.list([{lead:'<span class="dcd-chip" style="--c:#A3AAB8">'+D.ico('pencil')+'</span>',n:'Ajouter un repas pas noté',sub:'s’ajoute à Yazio · ou toute une journée',on:"INTAKE.manual(null,'add')",ic:'chev'},
      {lead:'<span class="dcd-chip" style="--c:#FF9F5A">'+D.ico('pot')+'</span>',n:'Cuisine',sub:'plats de la semaine',on:'INTAKE.close();nutriAOpen()',ic:'chev'}],'','liens');
  }
  // Feuille « Saisie à la main » (mêmes champs, mêmes contrôles que la version actuelle)
  function dcdManual(){
    var D=DACD, t=today(), had=!!manMode(cache.days[MF.date]), d=MF.date;
    var f=function(k,l,u){ return D.field({lbl:l,unit:u,val:MF[k]>0?String(MF[k]).replace('.',','):'',on:"INTAKE._manSet('"+k+"',this.value)",c:DCD_C[k],ph:'0',big:k==='kcal'}); };
    D.sheet(ensureOv(),'inManual',MF.mode==='add'?'Repas en plus':'Saisie à la main',D.seg([['add','Repas en plus',MF.mode==='add',"INTAKE._manMode('add')"],['repl','Toute la journée',MF.mode==='repl',"INTAKE._manMode('repl')"]],'sm')+D.dayNav(d===t?'Aujourd’hui':d===addD(t,-1)?'Hier · '+new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric'}):dfr(d,{weekday:'long',day:'numeric',month:'long'}),"INTAKE._manDate('"+addD(d,-1)+"')",d<t?"INTAKE._manDate('"+addD(d,1)+"')":'',{val:d,max:t,on:'INTAKE._manDate(this.value)'})
      +f('kcal','Calories','kcal')+'<div class="dcd-fields">'+f('glu','Glucides','g')+f('prot','Protéines','g')+f('lip','Lipides','g')+'</div>'
      +'<p class="dcd-sub dcd-sheet__p dcd-calc" aria-live="polite">'+calcTxt()+'</p><p class="dcd-sub dcd-sheet__p">'+modeTxt()+'</p>'
      +'<button type="button" class="dcd-cta" onclick="INTAKE._manSave()">Enregistrer</button>'
      +(had?'<button type="button" class="dcd-cta dcd-cta--gh" onclick="INTAKE._manClear()">Revenir aux données Yazio</button>':''),'INTAKE._manClose()');
  }
  function dshort(s){ return new Date(s+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}); }
  function topBar(){
    if(dac()) return DACD.top('Nutrition',{close:'INTAKE.close()',plus:"INTAKE.manual(null,'add')",plusLbl:'Ajouter un repas pas noté'});
    return '<div class="bl-top"><button type="button" class="bl-ib bl-ib--fill" onclick="INTAKE.close()" aria-label="Fermer">✕</button><div style="min-width:0"><h1 class="bl-top__t">🍽️ Nutrition</h1></div><span></span></div>';
  }
  function render(fresh){
    syncGoals();
    var body=$('inBody'); if(!body) return;
    var h=topBar();
    if(!Object.keys(cache.days).length){
      h+='<section class="bl-sec"><div class="bl-empty"><span class="bl-empty__t">Rien reçu de Yazio</span><span>Touche ↻ en haut du Bilan.</span></div></section>';
    } else {
      if(dac()){ // DA Courant (16/12) : gabarit des détails du Bilan ; page déjà là → on n'anime que la différence
        var hist=body.querySelector('.in-history.dcd-h'); if(hist&&!fresh){ DACD.swap(hist,dcdHistory()); bindSwipe(); return; }
        h+='<section class="in-history dcd-h">'+dcdHistory()+'</section>';
        body.className='bl-page dcd-page'+(fresh?' bl-screen-in':''); body.innerHTML=h; bindSwipe(); return;
      }
      h+='<section class="bl-sec in-history">'+historyHtml()+'</section>'+fifteenHtml();
      if(_status==='err') h+='<div class="bl-sec" style="padding-top:0"><div class="bl-errbar">La synchro Yazio a échoué · réessaie avec ↻ sur le Bilan</div></div>';
      h+='<hr class="bl-hr"><button type="button" class="bl-link" onclick="INTAKE.manual()"><span aria-hidden="true" style="font-size:18px">✏️</span><span>Saisir une journée à la main</span><span class="bl-mut" aria-hidden="true">›</span></button>';
      h+='<hr class="bl-hr"><button type="button" class="bl-link" onclick="INTAKE.close();nutriAOpen()"><span aria-hidden="true" style="font-size:18px">🍳</span><span>Cuisine · plats de la semaine</span><span class="bl-mut" aria-hidden="true">›</span></button>';
    }
    body.className='bl-page'+(fresh?' bl-screen-in':'');
    body.innerHTML=h;
    bindSwipe();
  }
  function updateHistory(){
    var el=document.querySelector('#inBody .in-history'); if(!el) return render();
    if(dac()) DACD.swap(el,dcdHistory()); else el.innerHTML=historyHtml(); bindSwipe();
  }
  function bindSwipe(){
    if(dac()) return DACD.pager(DCD_PG);
    var wrap=document.querySelector('#inBody .in-swipe'); if(!wrap) return;
    wrap.addEventListener('pointerdown',function(e){ IN.touchX=e.clientX; IN.touchY=e.clientY; });
    wrap.addEventListener('pointerup',function(e){
      if(IN.touchX==null) return;
      var dx=e.clientX-IN.touchX, dy=e.clientY-IN.touchY; IN.touchX=null; IN.touchY=null;
      if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.3) page(dx<0?1:-1);
    });
    wrap.addEventListener('pointercancel',function(){ IN.touchX=null; IN.touchY=null; });
  }
  function page(dir){
    if(dir>0&&periodData().end>=today()) return;
    if(IN.mode==='week') IN.anchor=addD(monOf(IN.anchor),dir*7);
    else if(IN.mode==='month') IN.anchor=monthStart(IN.anchor,dir);
    else IN.anchor=monthStart(IN.anchor,dir*12);
    IN.selected=null; updateHistory();
  }
  function setMode(m){
    if(['week','month','year'].indexOf(m)<0) return;
    if(dac()&&IN.selected!=null&&IN.mode!=='year'){ var sp=periodData().pts[IN.selected]; if(sp) IN.anchor=sp.start; } // Courant : la période garde le jour choisi
    IN.mode=m; IN.selected=null; updateHistory();
  }
  function setMetric(k,scroll){
    if(!BY[k]) return;
    IN.metric=k; updateHistory();
    if(scroll){ var el=document.querySelector('#inBody .in-history'); if(el&&el.scrollIntoView) el.scrollIntoView({block:'start',behavior:'smooth'}); }
  }
  // Toucher un jour = son détail ; le retoucher (ou ✕) le referme
  function select(i){
    if(i<0){ IN.selected=null; return updateHistory(); }
    var p=periodData().pts[i]; if(!p||p.fut) return;
    IN.selected=IN.selected===i?null:i; updateHistory();
  }

  /* ── Fiche d'un jour du calendrier (page 3) : la seule carte nutrition (.bl-daycard), même sans séance ──
     03/11 (Adrien : « trop gros, au moins 2× plus compact ») : kcal sur une ligne, G · P · L côte à côte (composant
     bl-macro du Bilan, resserré), carte entière touchable vers la page Nutrition. 04/11 : kcal + 3 macros SEULEMENT
     (Adrien : fibres, sucres… « cool dans la vraie page Nutrition, pas en avant sur le calendrier »). */
  function dayCardHtml(d){
    syncGoals();
    var e=day(d); if(!e) return '';
    var n=goalAt('kcal',d), pct=Math.round(e.kcal/n.goal*100);
    var mac=MACROS.map(function(k){
      var m=goalAt(k,d), v=e[k]>0?e[k]:null;
      if(v==null) return '<div class="bl-macro"><div class="bl-macro__n"><i class="bl-dot" style="background:'+cvar(m)+'"></i>'+m.lbl+'</div><div class="bl-num bl-macro__v bl-mut">—</div><div class="bl-trk"></div></div>';
      var t=tagOf(m,v);
      return '<div class="bl-macro"><div class="bl-macro__n"><i class="bl-dot" style="background:'+cvar(m)+'"></i>'+m.lbl+'</div>'
        +'<div class="bl-num bl-macro__v '+t[2]+'">'+nb(v)+un('/'+nb(m.goal)+NB+m.u)+'</div>'
        +'<div class="bl-trk"><i class="'+t[3]+'" style="width:'+Math.min(100,v/refOf(m)*100).toFixed(0)+'%;'+(t[3]?'':'background:'+cvar(m))+'"></i></div></div>';
    }).join('');
    return '<button type="button" class="bl-daycard bl-daycard--c" onclick="INTAKE.open(\''+d+'\')" aria-label="Voir dans Nutrition">'
      +'<div class="bl-daycard__h"><span class="bl-daycard__t">🍽️ Nutrition</span><span class="bl-num bl-daycard__k">'+nb(e.kcal)+un('/'+nb(n.goal)+' kcal')
      +' <small class="'+(stateOf(n,e.kcal)==='ok'?'bl-pos':'bl-mut')+'">'+pct+NB+'%</small></span><span class="bl-daycard__go" aria-hidden="true">›</span></div>'
      +'<div class="bl-macros">'+mac+'</div>'
      +'</button>';
  }

  function init(adapter){ A=adapter; load(); }
  // ready() : la lecture serveur de CETTE session a réussi (la gravure de la note v5 l'attend — 03/11)
  return {capOf:capOf,capVal:capVal,PROT_CAP_GKG:PROT_CAP_GKG,init:init,ready:function(){ return _status==='ok'; },syncAt:function(){ return cache.syncAt||0; },seenAt:function(d){ return (cache.days[d]||{})._u||0; },complete:complete,renderCard:renderCard,open:open,close:close,refresh:refresh,pull:pull,day:day,val:val,avg:avg,last7:last7,last15:last15,NUT:NUT,goalAt:goalAt,zoned:zoned,syncGoals:syncGoals,
    dayCardHtml:dayCardHtml,days:function(){ return cache.days; },
    manual:manualOpen,saveManual:saveManual,_manSet:manualSet,_manMode:manualMode,_manDate:manualDate,_manSave:manualSave,_manClear:manualClear,_manClose:manualClose,
    _metric:setMetric,_mode:setMode,_select:select,_page:function(d){ if(dac()) DACD.turn(DCD_PG,d); else page(d); }};
})();
