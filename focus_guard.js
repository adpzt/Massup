/* focus_guard.js — MASSUP + Melati (29/11)
 * Bug signalé par Adrien : le clavier iOS (avec la barre « mot de passe ») s'ouvre tout seul alors qu'il est
 * sur un écran sans champ. Cause probable : sur iPhone, toucher ailleurs ne retire pas le focus d'un champ ;
 * en revenant dans l'app (ou en changeant d'onglet), iOS ré-ouvre le clavier sur ce champ, parfois caché.
 * La page contient des champs de connexion (cachés) → iOS affiche sa barre de mots de passe.
 * Garde-fou : on retire le focus des champs texte quand l'app passe en arrière-plan ou qu'on change d'onglet,
 * et, au retour, de tout champ resté actif alors qu'il n'est plus visible. */
(function(){
  var TXT=/^(INPUT|TEXTAREA|SELECT)$/;
  function field(){ var a=document.activeElement; return a&&TXT.test(a.tagName)?a:null; }
  function shown(el){
    if(!el.getClientRects().length) return false; // display:none (lui ou un parent)
    if(typeof el.checkVisibility==='function') return el.checkVisibility({visibilityProperty:true});
    return getComputedStyle(el).visibility!=='hidden';
  }
  function drop(){ var a=field(); if(a) try{ a.blur(); }catch(e){} }
  function dropHidden(){ var a=field(); if(a&&!shown(a)) try{ a.blur(); }catch(e){} }
  // 07/12 (Adrien : le clavier « mot de passe » s'ouvre quand il fait une capture d'écran, sur le verdict de la
  // semaine) : la capture iOS ne déclenche pas visibilitychange mais blur/focus de la fenêtre, et iOS redonne alors
  // le focus au dernier champ — souvent un champ de connexion caché. Deux verrous de plus :
  //  1. l'écran de connexion caché n'a plus de champs dans la page (voir syncLogin) ;
  //  2. tout champ caché qui reçoit le focus le perd aussitôt, et blur/focus de la fenêtre retirent le focus.
  // 07/12 (suite, Adrien : « toujours le bug du clavier », clavier e-mail avec @) : désactiver ne suffisait pas →
  // tant que l'écran de connexion est caché, son formulaire est SORTI de la page (remplacé par un repère) ; il est remis
  // à sa place dès que l'écran réapparaît (déconnexion). Les champs ne servent qu'à la connexion (supabase.js, melati.js).
  var lf=null, mark=null;
  function syncLogin(){
    var ls=document.getElementById('login-screen'); if(!ls) return;
    var off=!ls.getClientRects().length;
    if(off&&!mark){
      var f=document.getElementById('login-form'); if(!f||!f.parentNode) return;
      var a=document.activeElement; if(a&&f.contains(a)) try{ a.blur(); }catch(e){}
      mark=document.createComment('login-form'); f.parentNode.replaceChild(mark,f); lf=f;
    } else if(!off&&mark){
      if(mark.parentNode) mark.parentNode.replaceChild(lf,mark); mark=null; lf=null;
    }
  }
  function watchLogin(){
    var ls=document.getElementById('login-screen'); if(!ls) return;
    syncLogin();
    try{ new MutationObserver(syncLogin).observe(ls,{attributes:true,attributeFilter:['style','class','hidden']}); }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',watchLogin); else watchLogin();
  document.addEventListener('focusin',function(e){
    var t=e.target; if(t&&TXT.test(t.tagName)&&!shown(t)) try{ t.blur(); }catch(x){}
  },true);
  window.addEventListener('blur',drop);
  window.addEventListener('focus',function(){ syncLogin(); dropHidden(); });
  document.addEventListener('visibilitychange',function(){ if(document.hidden) drop(); else { syncLogin(); dropHidden(); } });
  window.addEventListener('pagehide',drop);
  window.addEventListener('pageshow',function(){ syncLogin(); dropHidden(); });
  // Barre d'onglets : changer d'écran ferme le clavier (le champ de l'écran quitté devient invisible)
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.bni')){ drop(); setTimeout(dropHidden,0); } },true);
  // 07/12 (3e retour d'Adrien : « le clavier toujours », même sans champ de connexion dans la page) : filet + diagnostic.
  // Clavier détecté (la zone visible rétrécit de > 150 px) alors qu'AUCUN champ visible n'a le focus → on le referme
  // (champ temporaire en lecture seule, focus puis blur : seule façon de fermer un clavier « fantôme » sur iOS) et on note
  // ce qui avait le focus (toast + localStorage « kb_diag ») pour trouver la vraie source.
  var lastFix=0;
  function legit(a){ return a&&(TXT.test(a.tagName)||a.isContentEditable)&&shown(a); }
  function desc(a){ if(!a) return 'rien'; return a.tagName.toLowerCase()+(a.id?'#'+a.id:'')+(a.type?'['+a.type+']':'')+(a.className&&typeof a.className==='string'?'.'+a.className.split(' ')[0]:''); }
  function ghostFix(){
    var vv=window.visualViewport; if(!vv) return;
    if(Math.abs((vv.scale||1)-1)>0.05||window.innerHeight-vv.height<150) return; // zoom au pincement ≠ clavier
    var a=document.activeElement; if(legit(a)) return;
    var now=Date.now(); if(now-lastFix<200) return; lastFix=now;
    var d=desc(a)+' · '+new Date().toLocaleTimeString('fr-FR');
    try{ localStorage.setItem('kb_diag',d); }catch(e){}
    try{ if(a&&a!==document.body&&a.blur) a.blur(); }catch(e){}
    try{
      var t=document.createElement('input'); t.setAttribute('readonly',''); t.setAttribute('aria-hidden','true'); t.tabIndex=-1;
      t.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';
      document.body.appendChild(t); try{ t.focus({preventScroll:true}); }catch(e){ t.focus(); }
      setTimeout(function(){ try{ t.blur(); t.remove(); }catch(e){} },60);
    }catch(e){}
    try{ localStorage.setItem('kb_diag_n',String((parseInt(localStorage.getItem('kb_diag_n')||'0',10)||0)+1)); }catch(e){}
  }
  // 13/12 (Adrien, capture : « focus : body » → AUCUN champ n'avait le focus : c'est un clavier fantôme d'iOS, ouvert
  // par la capture d'écran / le retour dans l'app, pas par la page). Le toast de diagnostic a rempli son rôle → retiré
  // (la trace reste dans localStorage kb_diag / kb_diag_n). Le clavier restait ~3 s : on réagit maintenant tout de suite
  // (resize sans délai + 2e essai) et, au retour dans l'app, on referme d'office un clavier déjà monté.
  if(window.visualViewport) window.visualViewport.addEventListener('resize',function(){ ghostFix(); setTimeout(ghostFix,250); });
  window.addEventListener('focus',function(){ setTimeout(ghostFix,60); setTimeout(ghostFix,400); });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden){ setTimeout(ghostFix,60); setTimeout(ghostFix,400); } });
  window.FOCUS_GUARD={drop:drop,dropHidden:dropHidden,ghostFix:ghostFix};
})();
