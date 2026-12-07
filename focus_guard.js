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
  //  1. les champs de l'écran de connexion sont DÉSACTIVÉS tant qu'il est caché (un champ désactivé ne peut pas
  //     prendre le focus, et iOS n'y propose plus ses mots de passe) ;
  //  2. tout champ caché qui reçoit le focus le perd aussitôt, et blur/focus de la fenêtre retirent le focus.
  function syncLogin(){
    var ls=document.getElementById('login-screen'); if(!ls) return;
    var off=!ls.getClientRects().length;
    Array.prototype.forEach.call(ls.querySelectorAll('input'),function(i){ if(i.disabled!==off) i.disabled=off; });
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
  window.FOCUS_GUARD={drop:drop,dropHidden:dropHidden};
})();
