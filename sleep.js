"use strict";

var SLEEP=(function(){
  var A=null, selectedDate=null, range=7, endKey=null; // endKey (13/12) : dernière nuit de la fenêtre affichée (null = la nuit dernière)
  var $=function(id){return document.getElementById(id);};
  function pad(n){return String(n).padStart(2,'0');}
  function dateKey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
  function addDays(key,n){var d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return dateKey(d);}
  function today(){return dateKey(new Date());}
  function currentNight(){var d=new Date();d.setDate(d.getDate()-1);return dateKey(d);}
  function days(){var db=A.db();if(!db.sleepLog)db.sleepLog={};return db.sleepLog;}
  function entry(key){return days()[key]||{};}
  function duration(bed,wake){
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(bed||'')||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(wake||''))return null;
    var a=Number(bed.slice(0,2))*60+Number(bed.slice(3)),b=Number(wake.slice(0,2))*60+Number(wake.slice(3));
    if(b===a)return null;
    if(b<a)b+=1440;
    return b-a;
  }
  function validTime(value){return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value||'')?value:'';}
  function fmtDuration(n){return n==null?'—':Math.floor(n/60)+' h'+(n%60?' '+pad(n%60):'');}
  function fmtDate(key,opts){return new Date(key+'T12:00:00').toLocaleDateString('fr-FR',opts||{day:'numeric',month:'short'});}
  function nightLabel(key,opts){
    return 'Nuit du '+fmtDate(key,opts)+' au '+fmtDate(addDays(key,1),opts);
  }
  function record(key){
    return {date:key,data:entry(key),minutes:duration(entry(key).bed,entry(key).wake)};
  }
  function history(count,endAt){
    var end=endAt||currentNight(),out=[];
    for(var i=count-1;i>=0;i--)out.push(record(addDays(end,-i)));
    return out;
  }
  // 17/12 (Adrien : « l'horaire de réveil, tu mets l'horaire actuel moins 15 minutes ») : lever proposé pour la nuit qui vient
  // de finir, si elle n'est pas encore notée, entre 5 h et 14 h (après, l'heure actuelle ne dit plus rien). Arrondi à 5 min.
  function wakeGuess(key){
    var n=new Date(), h=n.getHours();
    if(key!==currentNight()||h<5||h>=14||validTime(entry(key).wake))return '';
    var m=Math.round((h*60+n.getMinutes()-15)/5)*5;
    return pad(Math.floor(m/60))+':'+pad(m%60);
  }
  function saveNight(key,bed,wake){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(key))return false;
    var valid=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if((bed!==''&&!valid.test(bed))||(wake!==''&&!valid.test(wake))){
      if(A&&A.toast)A.toast('Heure invalide');
      return false;
    }
    days()[key]={bed:bed,wake:wake};
    A.save();
    renderCard();
    renderOpen();
    return true;
  }
  function saveHome(){
    var bed=$('slp-bed'),wake=$('slp-wake');
    if(bed&&wake)saveNight(currentNight(),bed.value,wake.value);
  }
  function saveSelected(){
    var bed=$('slp-edit-bed'),wake=$('slp-edit-wake');
    if(bed&&wake)saveNight(selectedDate,bed.value,wake.value);
  }
  function cancelEdit(){renderOpen();}
  function summary(items){
    var valid=items.filter(function(x){return x.minutes!=null;}),total=valid.reduce(function(s,x){return s+x.minutes;},0);
    return {count:valid.length,total:total,avg:valid.length?Math.round(total/valid.length):null,best:valid.length?Math.max.apply(null,valid.map(function(x){return x.minutes;})):null};
  }
  // ── v4 (01/11, refonte UX demandée par Adrien : « des bulles sur des bulles, pas très beau ») ──
  // Même langage que l'écran Pas : carte du Bilan = titre + ⛶, la nuit en gros, la moyenne, 7 mini-barres,
  // saisie repliée si la nuit est déjà notée ; page = en-tête libre, UNE carte (onglets, nuit choisie,
  // moyenne, graphique, 4 stats), « Modifier une nuit » replié en dessous.
  function durCls(m){ return m==null?'':m<360?'short':m<420?'mid':m<=540?'good':'long'; }
  var DUR_LBL={short:'Trop court',mid:'Un peu court',good:'Dans la zone',long:'Long'};
  function fmtShort(m){ return m==null?'':Math.floor(m/60)+'h'+(m%60?pad(m%60):''); }
  function rel(t){ if(!validTime(t))return null; var m=Number(t.slice(0,2))*60+Number(t.slice(3)); return (m-1080+1440)%1440; }
  function hhmm(r){ var m=(Math.round(r)+1080)%1440; return pad(Math.floor(m/60))+':'+pad(m%60); }
  // Barres de durée depuis le bas + zone idéale 7-9 h (grille CSS : Safari iOS n'étire pas les enfants d'un <button> en flex)
  function barsHtml(items,idx,opts){
    opts=opts||{};
    var valid=items.filter(function(x){return x.minutes!=null;});
    var maxH=Math.max(10,Math.ceil(Math.max.apply(null,[0].concat(valid.map(function(x){return x.minutes;})))/60));
    var pct=function(min){ return (min/(maxH*60)*100).toFixed(2); };
    var grid='';
    if(!opts.mini) for(var g=2; g<=maxH; g+=2) grid+='<span class="slp-gl" style="bottom:'+pct(g*60)+'%"><em>'+g+'h</em></span>';
    var cols='repeat('+items.length+',minmax(0,1fr))';
    var bars=items.map(function(x,i){
      var c=durCls(x.minutes), h=x.minutes==null?6:pct(x.minutes);
      var tag=opts.mini?'span':'button';
      return '<'+tag+(opts.mini?'':' type="button" onclick="SLEEP._select(\''+x.date+'\')" aria-pressed="'+(i===idx)+'"')+' class="slp-b'+(i===idx?' sel':'')+(c?' '+c:' none')+'" aria-label="'+nightLabel(x.date,{weekday:'long',day:'numeric',month:'long'})+' : '+(x.minutes==null?'non renseignée':fmtDuration(x.minutes)+', '+DUR_LBL[c])+'">'
        +'<span class="slp-fill" style="height:'+h+'%"></span>'+(opts.values&&x.minutes!=null?'<span class="slp-val" style="bottom:calc('+h+'% + 4px)">'+fmtShort(x.minutes)+'</span>':'')
        +'</'+tag+'>';
    }).join('');
    var labels=items.map(function(x,i){
      var t=opts.mini?fmtDate(x.date,{weekday:'narrow'}):items.length<=7?fmtDate(x.date,{weekday:'short'}).replace('.','')+'<b>'+fmtDate(x.date,{day:'numeric'})+'</b>':((items.length-1-i)%7===0?fmtDate(x.date,{day:'numeric'}):'');
      return '<span class="'+(i===idx?'sel':'')+'">'+t+'</span>';
    }).join('');
    return '<div class="slp-chart3'+(items.length>7?' r30':'')+(opts.mini?' mini':'')+'" role="group" aria-label="Durée de sommeil par nuit">'
      +'<div class="slp-area"><span class="slp-zone" style="bottom:'+pct(420)+'%;height:'+(pct(540)-pct(420)).toFixed(2)+'%"></span>'+grid
      +'<div class="slp-bars" style="grid-template-columns:'+cols+'">'+bars+'</div></div>'
      +'<div class="slp-x" style="grid-template-columns:'+cols+'">'+labels+'</div></div>';
  }
  function cardHtml(){
    var key=currentNight(),e=entry(key),week=history(7),s=summary(week),mins=duration(e.bed,e.wake),c=durCls(mins);
    var inZone=week.filter(function(x){ return durCls(x.minutes)==='good'; }).length;
    var b=rel(e.bed);
    return '<section class="st-card st-card-modern slp-card">'
      +'<div class="st-top"><span class="st-ttl">&#x1F319; Sommeil</span><div class="st-card-actions">'
      +'<button class="st-card-action" type="button" onclick="SLEEP.open()" aria-label="Ouvrir la page Sommeil" title="Ouvrir en grand">&#x26F6;</button></div></div>'
      +'<div class="st-card-selected"><strong class="slp-v '+c+'">'+fmtDuration(mins)+'</strong><span>'+nightLabel(key)+(mins!=null?'':' &#xB7; pas encore not&#xE9;e')+'</span>'+(c?'<em class="slp-badge '+c+'">'+DUR_LBL[c]+'</em>':'')+'</div>'
      +'<div class="st-card-weekline"><span>Moyenne 7 nuits</span><strong class="slp-v '+durCls(s.avg)+'">'+(s.avg==null?'&#x2014;':fmtDuration(s.avg))+'</strong><small>'+inZone+'/7 dans la zone 7-9 h</small></div>'
      +barsHtml(week,6,{mini:true})
      +'<details class="slp-quick"'+(mins==null?' open':'')+'><summary>'+(mins!=null?'Couch&#xE9; '+hhmm(b)+' &#x2192; lev&#xE9; '+hhmm(b+mins)+'<span>Modifier</span>':'Noter ta nuit<span>&#xFF0B;</span>')+'</summary>'
      +'<form class="slp-times" onsubmit="SLEEP._saveHome();return false;">'
      +'<label>Couch&#xE9;<input id="slp-bed" type="time" value="'+validTime(e.bed)+'"></label>'
      +'<label>Lev&#xE9;<input id="slp-wake" type="time" value="'+(validTime(e.wake)||wakeGuess(key))+'"></label>'
      +'<button class="slp-save" type="submit">OK</button></form></details>'
      +'</section>';
  }
  function renderCard(){
    if(!A)return;
    var step=$('stCard'),host=$('bilanWeekNut'),mount=step||host;
    if(!mount||!mount.parentNode)return;
    var el=$('sleepCard');
    if(!el){el=document.createElement('div');el.id='sleepCard';mount.parentNode.insertBefore(el,mount.nextSibling);}
    el.innerHTML=cardHtml();
  }
  function open(){
    range=7;selectedDate=currentNight();endKey=null;picked=false;
    var ov=$('sleepOverlay');
    if(!ov){ov=document.createElement('div');ov.id='sleepOverlay';ov.className='as-overlay st-overlay st-overlay-adrien slp-overlay';ov.innerHTML='<div class="as-frame" aria-hidden="true"></div><div class="as-body" id="sleepBody"></div>';document.body.appendChild(ov);}
    if(dac()&&$('sleepBody')) $('sleepBody').innerHTML='';
    ov.classList.add('open');document.body.style.overflow='hidden';renderOpen();
    if(dac()) DACD.enter(ov); // Courant : barres qui poussent, chiffres qui montent (une fois, à l'ouverture)
  }
  function close(){if($('slpDcdSheet'))$('slpDcdSheet').remove();var ov=$('sleepOverlay');if(ov)ov.classList.remove('open');document.body.style.overflow='';}
  function historyHtml(){
    if(dac()) return dcdHistory();
    var end=endKey||currentNight(), items=history(range,end),s=summary(items),idx=items.findIndex(function(x){return x.date===selectedDate;});
    if(idx<0){idx=items.length-1;selectedDate=items[idx].date;}
    var selected=items[idx], valid=items.filter(function(x){return x.minutes!=null;});
    var beds=valid.map(function(x){return rel(x.data.bed);}).filter(function(v){return v!=null;});
    var bedAvg=beds.length?beds.reduce(function(a,v){return a+v;},0)/beds.length:null;
    var wakeAvg=valid.length?valid.reduce(function(a,x){return a+rel(x.data.bed)+x.minutes;},0)/valid.length:null;
    var spread=beds.length>1?Math.round(Math.sqrt(beds.reduce(function(a,v){return a+(v-bedAvg)*(v-bedAvg);},0)/beds.length)):null;
    var inZone=items.filter(function(x){ return durCls(x.minutes)==='good'; }).length;
    var sb=rel(selected.data.bed), sc=durCls(selected.minutes);
    return '<div class="st-rng slp-rng">'+[[7,'7 nuits'],[30,'30 nuits']].map(function(r){ return '<button type="button" class="'+(range===r[0]?'on':'')+'" onclick="SLEEP._range('+r[0]+')">'+r[1]+'</button>'; }).join('')+'</div>'
      +'<div class="slp-hero"><div class="slp-hero-top"><strong class="slp-v '+sc+'">'+fmtDuration(selected.minutes)+'</strong>'+(sc?'<em class="slp-badge '+sc+'">'+DUR_LBL[sc]+'</em>':'')+'</div>'
      +'<span>'+nightLabel(selected.date,{weekday:'long',day:'numeric',month:'long'})+'</span>'
      +'<small>'+(selected.minutes!=null&&sb!=null?'Couch&#xE9; '+hhmm(sb)+' &#x2192; lev&#xE9; '+hhmm(sb+selected.minutes):'Nuit non renseign&#xE9;e')+'</small></div>'
      +'<div class="st-chart-nav slp-nav"><button type="button" onclick="SLEEP._pageBtn(-1)" aria-label="Nuits pr&#xE9;c&#xE9;dentes">&#x2039;</button><span>'+fmtDate(items[0].date)+' &#x2013; '+fmtDate(addDays(end,1))+'</span><button type="button" onclick="SLEEP._pageBtn(1)" aria-label="Nuits suivantes" '+(end>=currentNight()?'disabled':'')+'>&#x203A;</button></div>'
      +'<div class="st-period-total"><span>Moyenne &#xB7; '+(range===7?'7':'30')+' nuits</span><strong class="slp-v '+durCls(s.avg)+'">'+(s.avg==null?'&#x2014;':fmtDuration(s.avg))+'</strong></div>'
      +barsHtml(items,idx,{values:range===7})
      +'<p class="slp-zone-cap"><i></i>Zone id&#xE9;ale : 7 &#xE0; 9 h</p>'
      +'<div class="st-grid st-period-stats">'
      +'<div><b>'+inZone+' / '+items.length+'</b><small>nuits dans la zone</small></div>'
      +'<div><b>'+(spread==null?'&#x2014;':'&#xB1; '+spread+' min')+'</b><small>r&#xE9;gularit&#xE9; du coucher</small></div>'
      +'<div><b>'+(bedAvg==null?'&#x2014;':hhmm(bedAvg))+'</b><small>coucher moyen</small></div>'
      +'<div><b>'+(wakeAvg==null?'&#x2014;':hhmm(wakeAvg))+'</b><small>r&#xE9;veil moyen</small></div></div>';
  }
  // ── « Ton rythme » v3 (03/11, validé par Adrien) : SA règle « au lit avant minuit » → réveil n'importe quand entre
  // 07:00 et 09:00 (= 7 à 9 h de sommeil, la zone) ; plus de calcul de cycles (impossible à prévoir à la minute).
  // Le seul repère en plus : la régularité du LEVER sur les 7 dernières nuits (± 30 min = régulier).
  function adviceHtml(){
    var items=history(7).filter(function(x){ return x.minutes!=null&&rel(x.data.bed)!=null; });
    var wakes=items.map(function(x){ return rel(x.data.bed)+x.minutes; });
    var wAvg=wakes.length?wakes.reduce(function(a,v){ return a+v; },0)/wakes.length:null;
    var spread=wakes.length>1?Math.round(Math.sqrt(wakes.reduce(function(a,v){ return a+(v-wAvg)*(v-wAvg); },0)/wakes.length)):null;
    var lateBeds=items.filter(function(x){ return rel(x.data.bed)>rel('00:00'); }).length;
    return '<div class="wn-card slp-advice"><div class="wn-title">Ton rythme</div>'
      +'<div class="slp-adv"><div><span>\uD83D\uDECF\uFE0F Au lit avant</span><b>00:00</b></div><div><span>\u2600\uFE0F R\u00e9veil entre</span><b>07:00 <small>\u2192</small> 09:00</b></div></div>'
      +'<p class="slp-adv-sub">'+(spread==null?'Note quelques nuits pour voir ta r\u00e9gularit\u00e9.'
        :(spread<=30?'\u2713 Lever r\u00e9gulier (\u00b1 '+spread+' min)':'Ton lever varie de \u00b1 '+spread+' min \u00b7 vise \u00b1 30 min')+(lateBeds?' \u00b7 '+lateBeds+' coucher'+(lateBeds>1?'s':'')+' apr\u00e8s minuit sur 7':''))+'</p>'
      +'</div>';
  }
  function renderOpen(){
    var ov=$('sleepOverlay'),body=$('sleepBody');if(!ov||!ov.classList.contains('open')||!body)return;
    var sel=record(selectedDate||currentNight());
    if(dac()){ // Courant : page déjà là → on ne remplace que le contenu, en animant la différence
      var hist=body.querySelector('.slp-history.dcd-h'); if(hist) DACD.swap(hist,dcdHistory()); else body.innerHTML=dcdPage();
      bindSwipe(); return;
    }
    body.innerHTML='<div class="as-hdr st-header"><div class="as-hdr-left"><button class="as-exit st-exit" onclick="SLEEP.close()" title="Fermer" aria-label="Fermer">&#x2715;</button></div>'
      +'<div class="as-hdr-mid"><div class="as-hdr-title">&#x1F319; Sommeil</div><div class="as-hdr-sub">objectif : 7 &#xE0; 9 h par nuit</div></div><div class="as-hdr-right"></div></div>'
      +'<div class="as-scroll st-scroll st-scroll-modern"><div class="wn-card st-history slp-history">'+historyHtml()+'</div>'+adviceHtml()
      +'<details class="wn-card st-sec st-manual slp-manual"><summary>Modifier une nuit <small>('+fmtDate(sel.date,{weekday:'short',day:'numeric',month:'short'})+')</small></summary>'
      +'<p class="st-sub">Touche une barre pour choisir la nuit. Heures saisies &#xE0; la main : une estimation, pas une mesure.</p>'
      +'<div class="slp-times"><label>Couch&#xE9;<input id="slp-edit-bed" type="time" value="'+validTime(sel.data.bed)+'"></label>'
      +'<label>Lev&#xE9;<input id="slp-edit-wake" type="time" value="'+(validTime(sel.data.wake)||wakeGuess(sel.date))+'"></label>'
      +'<button type="button" class="slp-save" onclick="SLEEP._saveSelected()">OK</button></div></details>'
      +'</div>';
    bindSwipe();
  }
  // ── DA « Courant » (16/12/2026) : même page sur le gabarit des détails du Bilan (v6.html, V.sommeil) ──
  // Moyenne en dégradé violet + barres (ligne des 7 h en pointillés), 3 stats en verre, horaires des 7 dernières nuits
  // sur 23 h → 11 h, liste des nuits. Mêmes données, mêmes gestes (barre touchée, 7 | 30 nuits, ‹ › et balayage, saisie).
  function dac(){ return typeof DACD!=='undefined'&&DACD.on(); }
  var picked=false; // Courant : une nuit est choisie (sinon tout montre la moyenne de la période)
  var DCD_PG={wrap:function(){ var b=$('sleepBody'); return b&&b.querySelector('.dcd-chart'); },go:page,peek:dcdPeek};
  function dcdChart(end){
    var D=DACD, items=history(range,end), si=picked?items.findIndex(function(x){return x.date===selectedDate;}):-1, cn=currentNight();
    var maxM=Math.max(600,Math.max.apply(null,[0].concat(items.map(function(x){return x.minutes||0;}))));
    var B=items.map(function(x,i){ return {h:x.minutes==null?0:x.minutes/maxM*100,bad:x.minutes!=null&&x.minutes<420,sel:i===si,now:x.date===cn,na:x.minutes==null,s:x.date,e:x.date,
      on:"SLEEP._select('"+x.date+"')",lbl:nightLabel(x.date,{weekday:'long',day:'numeric',month:'long'})+' : '+(x.minutes==null?'non renseignée':fmtDuration(x.minutes))}; });
    var L=items.map(function(x,i){ return items.length<=7?fmtDate(x.date,{weekday:'short'}).replace('.',''):((items.length-1-i)%7===0?fmtDate(x.date,{day:'numeric'}):''); });
    return D.slide(B,L,{goal:420/maxM*100,goalLab:'7 h',sel:si,selLab:range>7&&si>=0?fmtDate(items[si].date,{day:'numeric'}):null});
  }
  function dcdPeek(dir){
    if(!canPage(dir)) return null;
    var nx=addDays(endKey||currentNight(),dir*range), k=picked, h; if(nx>currentNight()) nx=currentNight();
    picked=false; try{ h=dcdChart(nx); } finally { picked=k; }
    return h;
  }
  function dcdHistory(){
    var D=DACD, end=endKey||currentNight(), items=history(range,end), s=summary(items), idx=items.findIndex(function(x){return x.date===selectedDate;});
    if(idx<0){ idx=items.length-1; selectedDate=items[idx].date; picked=false; }
    var sel=picked?items[idx]:null, valid=items.filter(function(x){return x.minutes!=null;});
    var beds=valid.map(function(x){return rel(x.data.bed);}).filter(function(v){return v!=null;});
    var bedAvg=beds.length?beds.reduce(function(a,v){return a+v;},0)/beds.length:null;
    var wakeAvg=valid.length?valid.reduce(function(a,x){return a+rel(x.data.bed)+x.minutes;},0)/valid.length:null;
    var spread=beds.length>1?Math.round(Math.sqrt(beds.reduce(function(a,v){return a+(v-bedAvg)*(v-bedAvg);},0)/beds.length)):null;
    var inZone=items.filter(function(x){ return durCls(x.minutes)==='good'; }).length;
    var prev=summary(history(range,addDays(end,-range))), dl=s.avg!=null&&prev.avg!=null?Math.round(s.avg-prev.avg):null;
    var wd={weekday:'short',day:'numeric'}, row='', st;
    if(sel){ // « Nuit du … au … », ses heures à droite ; les 3 bulles deviennent celles de cette nuit
      var sb=rel(sel.data.bed), sc=durCls(sel.minutes), has=sel.minutes!=null&&sb!=null, dv=has&&s.avg!=null?sel.minutes-s.avg:null;
      row='<div class="dcd-sel" data-dcd-b="sel"><span class="dcd-sel__n"><span data-dcd-t="seln">'+nightLabel(sel.date,wd)+'</span><small class="slp-v '+sc+'">'+(has?DUR_LBL[sc]:'Nuit non renseignée')+'</small></span>'
        +(has?'<b class="dcd-sel__v">'+D.num(D.fmt(sel.minutes,'hm'),sel.minutes,'hm','sel')+'</b>':'<button type="button" class="dcd-pill" onclick="SLEEP._dcdEdit(\''+sel.date+'\')">Noter</button>')+'</div>';
      st=D.stats([['Coucher',has?hhmm(sb):'—','',has?sb:null,'clk'],['Lever',has?hhmm(sb+sel.minutes):'—','',has?sb+sel.minutes:null,'clk'],
        ['Vs moyenne',dv==null?'—':(dv>=0?'+':'−')+Math.abs(dv),dv==null?'':'min',dv,'sg']]);
    } else st=D.stats([['Coucher moyen',bedAvg==null?'—':hhmm(bedAvg),'',bedAvg==null?null:Math.round(bedAvg),'clk'],['Lever moyen',wakeAvg==null?'—':hhmm(wakeAvg),'',wakeAvg==null?null:Math.round(wakeAvg),'clk'],['Zone 7-9 h',String(inZone),'/ '+items.length,inZone,'int']]);
    var hero=D.hero('<div class="dcd-hero__h"><span class="dcd-lab">Moyenne · '+range+' nuits</span>'+D.seg([[7,'7 nuits',range===7,'SLEEP._range(7)'],[30,'30 nuits',range===30,'SLEEP._range(30)']],'sm')+'</div>'
      +'<div class="dcd-hero__v">'+D.big(s.avg==null?'—':D.fmt(s.avg,'hm'),s.avg,'hm')
      +(dl!=null?'<span class="dcd-delta '+(dl>=0?'up':'dn')+'" data-dcd-t="dl">'+(dl>=0?'+':'−')+Math.abs(dl)+' min <small>vs '+(range===7?'sem.':'mois')+' préc.</small></span>':'')+'</div>'
      +D.chart(dcdChart(end))+D.nav(fmtDate(items[0].date)+' – '+fmtDate(addDays(end,1)),'SLEEP._pageBtn(-1)','SLEEP._pageBtn(1)',end<currentNight())+row);
    // Horaires : 7 nuits de la fenêtre (celles autour de la nuit choisie), de 23 h (rel 300) à 11 h (rel 1020).
    // Une ligne touchée = la nuit choisie : sa barre grossit et porte ses heures de coucher et de lever.
    var H0=300, SPAN=720, i0=Math.max(0,Math.min(items.length-7,sel?idx-3:items.length-7)); if(sel&&idx>=items.length-7) i0=items.length-7;
    var hr='<div class="dcd-card dcd-hrs'+(sel?' has-sel':'')+'" data-dcd-b="hrs"><div class="dcd-ch"><span class="dcd-chip">'+D.ico('moon')+'</span><h3>Horaires</h3><small>'+(spread==null?'7 nuits':'coucher ± '+spread+' min')+'</small></div><div class="dcd-hrs__g">'
      +items.slice(i0,i0+7).map(function(x,i){ var b=rel(x.data.bed), bar='', on=sel&&x.date===sel.date;
        if(x.minutes!=null&&b!=null){ var a=Math.max(0,Math.min(1,(b-H0)/SPAN)), z=Math.max(a,Math.min(1,(b+x.minutes-H0)/SPAN)), tx='<em>'+hhmm(b)+'</em><em>'+hhmm(b+x.minutes)+'</em>', thin=z-a<.3;
          bar='<i class="'+(x.minutes<420?'bad':'')+'" style="left:'+(a*100).toFixed(1)+'%;width:'+((z-a)*100).toFixed(1)+'%;--i:'+i+'">'+(on&&!thin?tx:'')+'</i>'
            +(on&&thin?'<span class="dcd-hr__o" style="'+(z<.6?'left:calc('+(z*100).toFixed(1)+'% + 6px)':'right:calc('+((1-a)*100).toFixed(1)+'% + 6px)')+'">'+hhmm(b)+' → '+hhmm(b+x.minutes)+'</span>':''); }
        return '<button type="button" class="dcd-hr'+(on?' sel':'')+'" onclick="SLEEP._select(\''+x.date+'\')" aria-pressed="'+(!!on)+'" aria-label="'+nightLabel(x.date,{weekday:'long',day:'numeric'})+(x.minutes!=null&&b!=null?' : '+hhmm(b)+' à '+hhmm(b+x.minutes):' : non renseignée')+'"><span>'+fmtDate(x.date,{weekday:'short'})+'</span><span class="dcd-hr__t">'+bar+'</span></button>'; }).join('')
      +'</div><div class="dcd-hax" aria-hidden="true"><span>23 h</span><span>1 h</span><span>3 h</span><span>5 h</span><span>7 h</span><span>9 h</span><span>11 h</span></div></div>';
    var rows=items.slice().reverse().map(function(x){ var b=rel(x.data.bed), n=x.date===currentNight()?'Cette nuit':fmtDate(x.date,{weekday:'long',day:'numeric'}).replace(/^./,function(c){ return c.toUpperCase(); });
      return {n:n,sub:x.minutes!=null&&b!=null?hhmm(b)+' → '+hhmm(b+x.minutes):'non renseignée',v:x.minutes==null?'—':D.fmt(x.minutes,'hm'),bad:x.minutes!=null&&x.minutes<420,sel:!!(sel&&x.date===sel.date),
        on:"SLEEP._dcdEdit('"+x.date+"')",ic:'pencil'}; });
    return hero+st+hr+D.list(rows,'','nuits')+adviceHtml();
  }
  function dcdPage(){
    return DACD.top('Sommeil',{close:'SLEEP.close()',sub:'objectif : 7 à 9 h par nuit',plus:'SLEEP._dcdEdit()',plusLbl:'Noter une nuit'})
      +'<div class="as-scroll st-scroll dcd-scroll"><div class="slp-history dcd-h">'+dcdHistory()+'</div></div>';
  }
  // Feuille « Modifier une nuit » : depuis +, une nuit de la liste ou « Noter »
  var EK=null;
  function dcdEdit(key){
    key=key||(picked?selectedDate:currentNight()); if(key>currentNight()) return;
    EK=key; var d=record(key).data;
    DACD.sheet($('sleepOverlay'),'slpDcdSheet',record(key).minutes==null?'Noter une nuit':'Modifier une nuit',
      DACD.dayNav(nightLabel(key,{weekday:'short',day:'numeric'}),"SLEEP._dcdEdit('"+addDays(key,-1)+"')",key<currentNight()?"SLEEP._dcdEdit('"+addDays(key,1)+"')":'')
      +'<div class="dcd-times">'+DACD.time({id:'slp-edit-bed',lbl:'Coucher',val:validTime(d.bed),on:'SLEEP._dcdLive()'})+DACD.time({id:'slp-edit-wake',lbl:'Lever',val:validTime(d.wake)||wakeGuess(key),on:'SLEEP._dcdLive()'})+'</div>'
      +'<div class="dcd-dur" id="slpDcdDur" aria-live="polite"></div>'
      +'<button type="button" class="dcd-cta" onclick="SLEEP._dcdSave()">Enregistrer</button>','SLEEP._dcdClose()');
    dcdLive();
  }
  function dcdLive(){ var b=$('slp-edit-bed'),w=$('slp-edit-wake'),o=$('slpDcdDur'); if(!b||!w||!o) return; var m=duration(b.value,w.value), c=durCls(m);
    o.innerHTML=m==null?'<span>Touche une heure pour la régler</span>':'<b>'+DACD.fmt(m,'hm')+'</b><span class="slp-v '+c+'">'+DUR_LBL[c]+'</span>'; }
  function dcdSave(){ var b=$('slp-edit-bed'),w=$('slp-edit-wake'); if(!b||!w||!EK) return; if(!saveNight(EK,b.value,w.value)) return; dcdClose(); if(A&&A.toast) A.toast('✓ Nuit enregistrée'); }
  function dcdClose(){ EK=null; DACD.unsheet('slpDcdSheet'); }
  function select(key){
    if(dac()){ picked=!(picked&&selectedDate===key); selectedDate=key; renderOpen(); return; } // second appui = retour à la moyenne
    selectedDate=key;renderOpen();
  }
  function setRange(n){if(n!==7&&n!==30)return;range=n;selectedDate=currentNight();endKey=null;picked=false;renderOpen();}
  // ── Remonter dans le temps (13/12, Adrien : « pouvoir aller à gauche comme pour les pas », avec transition) ──
  // Fenêtre glissante de 7 ou 30 nuits ; ‹ › et le balayage reculent/avancent d'une fenêtre entière.
  function canPage(dir){ return !(dir>0&&(endKey||currentNight())>=currentNight()); }
  function page(dir){
    if(!canPage(dir)) return false;
    var cur=endKey||currentNight(), nx=addDays(cur,dir*range);
    if(nx>=currentNight()) nx=currentNight();
    endKey=nx===currentNight()?null:nx; selectedDate=nx; picked=false;
    var b=$('sleepBody'), el=b&&b.querySelector('.slp-history'), sc=b&&b.querySelector('.as-scroll'), top=sc?sc.scrollTop:0;
    if(el&&dac()) renderOpen(); else if(el){ el.innerHTML=historyHtml(); bindSwipe(); } else renderOpen();
    if(sc) sc.scrollTop=top;
    return true;
  }
  function chartEl(){ var b=$('sleepBody'); return b&&b.querySelector('.slp-chart3'); }
  function bindSwipe(){ if(dac()) return DACD.pager(DCD_PG); if(typeof STEPS!=='undefined'&&STEPS.swipe) STEPS.swipe(chartEl(),chartEl,page,canPage); }
  function pageBtn(dir){ if(dac()) return DACD.turn(DCD_PG,dir); if(typeof STEPS!=='undefined'&&STEPS.slideGo) STEPS.slideGo(chartEl,page,dir); else page(dir); }
  return {init:function(adapter){A=adapter;},renderCard:renderCard,open:open,close:close,
    _saveHome:saveHome,_saveSelected:saveSelected,_save:saveNight,_cancelEdit:cancelEdit,_select:select,_range:setRange,_page:page,_pageBtn:pageBtn,_duration:duration,_dcdEdit:dcdEdit,_dcdLive:dcdLive,_dcdSave:dcdSave,_dcdClose:dcdClose,
    _night:currentNight,_wakeGuess:wakeGuess,_summary:summary};
})();
