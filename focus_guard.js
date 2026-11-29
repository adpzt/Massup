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
  document.addEventListener('visibilitychange',function(){ if(document.hidden) drop(); else dropHidden(); });
  window.addEventListener('pagehide',drop);
  window.addEventListener('pageshow',dropHidden);
  // Barre d'onglets : changer d'écran ferme le clavier (le champ de l'écran quitté devient invisible)
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.bni')){ drop(); setTimeout(dropHidden,0); } },true);
  window.FOCUS_GUARD={drop:drop,dropHidden:dropHidden};
})();
