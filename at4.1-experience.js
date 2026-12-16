(()=> {
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isHome=/\/(?:index\.html)?$/.test(location.pathname);
  const splash=document.getElementById('lsStartupSplash');
  if(splash){
    let firstOpen=false;
    try{firstOpen=!sessionStorage.getItem('ls-startup-seen');if(firstOpen)sessionStorage.setItem('ls-startup-seen','1')}catch{firstOpen=true}
    if(!firstOpen){splash.remove()}
    else{
      const bar=splash.querySelector('.ls-splash-progress span');
      const started=Date.now();
      const maxWait=30000;
      let loaded=document.readyState==='complete';
      let activeFetches=0;
      let settledAt=0;
      let finished=false;
      let fallbackTimer;
      const originalFetch=window.fetch;
      if(typeof originalFetch==='function'){
        window.fetch=function(...args){
          activeFetches++;
          settledAt=0;
          return originalFetch.apply(this,args).finally(()=>{
            activeFetches=Math.max(0,activeFetches-1);
            if(activeFetches===0)settledAt=Date.now();
          });
        };
      }
      const finish=()=>{
        if(finished)return;
        finished=true;
        clearInterval(progressTimer);
        clearTimeout(fallbackTimer);
        if(bar)bar.style.width='100%';
        const wait=Math.max(0,850-(Date.now()-started));
        setTimeout(()=>{
          if(!splash.isConnected)return;
          splash.classList.add('is-hiding');
          setTimeout(()=>splash.remove(),reduced?0:360);
        },wait);
      };
      const progressTimer=setInterval(()=>{
        const elapsed=Date.now()-started;
        const networkReady=loaded&&activeFetches===0&&settledAt>0&&Date.now()-settledAt>=650;
        const progress=Math.min(92,Math.round((1-Math.exp(-elapsed/10500))*92));
        if(bar)bar.style.width=progress+'%';
        splash.querySelector('.ls-splash-progress')?.setAttribute('aria-valuenow',String(progress));
        if(networkReady)finish();
      },100);
      if(!loaded)window.addEventListener('load',()=>{loaded=true;if(activeFetches===0)settledAt=Date.now()},{once:true});
      else if(activeFetches===0)settledAt=Date.now();
      fallbackTimer=setTimeout(finish,maxWait);
    }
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
  window.addEventListener('pageshow',()=>{leaving=false;document.body.classList.remove('ls-route-leaving')});
  document.addEventListener('click',event=>{
    const control=event.target?.closest?.('button,[role="button"],.profile-action');
    if(!control)return;
    control.classList.remove('ls-tap-pulse');void control.offsetWidth;control.classList.add('ls-tap-pulse');
    setTimeout(()=>control.classList.remove('ls-tap-pulse'),260);
  });
})();