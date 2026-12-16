(()=> {
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isHome=/\/(?:index\.html)?$/.test(location.pathname);
  const splash=document.getElementById('lsStartupSplash');
  let startupAlreadyShown=false;
  try{
    startupAlreadyShown=sessionStorage.getItem('lsStartupShown')==='1';
    if(!startupAlreadyShown)sessionStorage.setItem('lsStartupShown','1');
  }catch{}
  if(splash&&startupAlreadyShown){
    splash.remove();
    document.documentElement.classList.add('ls-startup-ready');
  }
  if(splash&&!startupAlreadyShown){
    const bar=splash.querySelector('.ls-splash-progress span');
    const progressTrack=splash.querySelector('.ls-splash-progress');
    const started=Date.now();
    const maxWait=30000;
    const minimumVisible=3800;
    let pageLoaded=document.readyState==='complete';
    let activeFetches=0;
    let lastFetchFinished=started;
    let finished=false;
    let fallbackTimer;
    const nativeFetch=window.fetch;
    if(typeof nativeFetch==='function'){
      window.fetch=function(...args){
        activeFetches++;
        return nativeFetch.apply(this,args).finally(()=>{
          activeFetches=Math.max(0,activeFetches-1);
          lastFetchFinished=Date.now();
        });
      };
    }
    const finish=()=>{
      if(finished)return;
      finished=true;
      clearInterval(progressTimer);
      clearTimeout(fallbackTimer);
      if(bar)bar.style.setProperty('width','100%','important');
      progressTrack?.setAttribute('aria-valuenow','100');
      document.documentElement.classList.add('ls-startup-ready');
      setTimeout(()=>{
        if(!splash.isConnected)return;
        splash.classList.add('is-hiding');
        setTimeout(()=>splash.remove(),reduced?0:360);
      },Math.max(0,minimumVisible-(Date.now()-started)));
    };
    const progressTimer=setInterval(()=>{
      const elapsed=Date.now()-started;
      // A barra avança enquanto prepara a tela; 90% fica reservado para a conclusão real.
      const progress=elapsed<1800?Math.round((elapsed/1800)*78):84;
      if(bar)bar.style.setProperty('width',progress+'%','important');
      progressTrack?.setAttribute('aria-valuenow',String(progress));
      const dataReady=pageLoaded&&activeFetches===0&&(Date.now()-lastFetchFinished)>=650;
      if(dataReady&&elapsed>=minimumVisible)finish();
    },60);
    if(!pageLoaded)window.addEventListener('load',()=>{pageLoaded=true;lastFetchFinished=Date.now()},{once:true});
    fallbackTimer=setTimeout(finish,maxWait);
  }
  if(reduced)return;
  document.documentElement.classList.add('ls-motion-ready');
  let leaving=false;
  document.addEventListener('click',event=>{
    if(leaving||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target?.closest?.('a[href]');
    if(!link||link.hasAttribute('download')||link.hasAttribute('data-no-transition')||(link.target&&link.target!=='_self'))return;
    const href=(link.getAttribute('href')||'').trim();
    if(!href||href.startsWith('#')||href.startsWith('javascript:')||href.startsWith('mailto:')||href.startsWith('tel:'))return;
    let target;try{target=new URL(link.href,location.href)}catch{return}
    if(target.origin!==location.origin||(target.pathname===location.pathname&&target.search===location.search))return;
    if(link.hasAttribute('data-no-transition'))return;
    event.preventDefault();leaving=true;document.body.classList.add('ls-route-leaving');
    window.setTimeout(()=>{location.href=target.href},220);
  },true);
  window.addEventListener('pageshow',event=>{
    leaving=false;
    document.body.classList.remove('ls-route-leaving');
    if(event.persisted){
      document.getElementById('lsStartupSplash')?.remove();
      document.documentElement.classList.add('ls-startup-ready');
    }
  });
  document.addEventListener('click',event=>{
    const control=event.target?.closest?.('button,[role="button"],.profile-action');
    if(!control)return;
    control.classList.remove('ls-tap-pulse');void control.offsetWidth;control.classList.add('ls-tap-pulse');
    setTimeout(()=>control.classList.remove('ls-tap-pulse'),260);
  });
})();