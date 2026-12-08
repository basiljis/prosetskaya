/** Early page script. Counter stays off until explicit statistics consent; no noscript bypass. */
export const metrikaScript = `
(function(){
  var id=114919408, started=false;
  function allowed(){
    if(navigator.globalPrivacyControl===true)return false;
    try{var s=JSON.parse(localStorage.getItem('cookie_consent_analytics')||'null');return s&&s.choice==='granted'&&Date.now()-s.at<365*86400000;}catch(e){return false;}
  }
  function sync(){
    if(!allowed()){if(started&&window.ym){window.ym(id,'destruct');started=false;}return;}
    if(started)return;
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r)return;}k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.defer=true;k.src=r;a.parentNode.insertBefore(k,a);})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=114919408','ym');
    window.ym(id,'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});started=true;
  }
  sync();window.addEventListener('consent-change',sync);window.addEventListener('storage',sync);
  window.addEventListener('gallery-page-view',function(){if(allowed()&&started&&window.ym)window.ym(id,'hit',location.origin+location.pathname,{referrer:document.referrer});});
})();`;
