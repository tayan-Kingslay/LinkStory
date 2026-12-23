(()=> {
  /* Em preview, URLs internas que apontam para o domínio oficial devem continuar no mesmo preview. */
  const LS_PRODUCTION_HOST='linkstorysite.vercel.app';
  const lsIsPreview=location.hostname!==LS_PRODUCTION_HOST && location.hostname.startsWith('linkstorysite-') && location.hostname.endsWith('.vercel.app');
  const lsKeepPreviewOrigin=(root=document)=>{
    if(!lsIsPreview)return;
    root.querySelectorAll?.('a[href],form[action]')?.forEach(el=>{
      const attr=el.tagName==='FORM'?'action':'href';
      const raw=el.getAttribute(attr);
      if(!raw)return;
      try{
        const url=new URL(raw,location.href);
        if(url.hostname===LS_PRODUCTION_HOST){
          url.protocol=location.protocol;
          url.host=location.host;
          el.setAttribute(attr,url.href);
        }
      }catch{}
    });
  };
  lsKeepPreviewOrigin();
  if(lsIsPreview&&document.documentElement){
    new MutationObserver(records=>records.forEach(record=>{
      record.addedNodes.forEach(node=>{
        if(node.nodeType===1){
          if(node.matches?.('a[href],form[action]')){
            const attr=node.tagName==='FORM'?'action':'href';
            try{const url=new URL(node.getAttribute(attr),location.href);if(url.hostname===LS_PRODUCTION_HOST){url.protocol=location.protocol;url.host=location.host;node.setAttribute(attr,url.href)}}catch{}
          }
          lsKeepPreviewOrigin(node);
        }
      });
      if(record.type==='attributes'&&record.target?.matches?.('a[href],form[action]'))lsKeepPreviewOrigin(record.target.parentElement||document);
    })).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href','action']});
  }

  /* Logo sazonal global: Natal de 10/12/2026 a 26/12/2026; logo original a partir de 27/12. */
  const applyLinkStorySeasonalLogo=()=>{
    const now=new Date();
    const christmasStart=new Date(2026,11,10,0,0,0,0);
    const christmasEnd=new Date(2026,11,27,0,0,0,0);
    const isChristmasSeason=now>=christmasStart&&now<christmasEnd;
    const logoPath=isChristmasSeason?'assets/linkstory-home-natal.webp?v=5':'assets/linkstory-logo-default.svg?v=2';
    document.querySelectorAll('img[src*="linkstory-logo"],img[src*="linkstory-home-natal"]').forEach(img=>{
      if(!img.getAttribute('src')?.includes(logoPath))img.setAttribute('src',logoPath);
    });
    document.querySelectorAll('link[rel~="icon"]').forEach(link=>{
      if(!link.getAttribute('href')?.includes('linkstory-logo')&&!link.getAttribute('href')?.includes('linkstory-home-natal'))return;
      if(!link.getAttribute('href')?.includes(logoPath))link.setAttribute('href',logoPath);
    });
  };
  applyLinkStorySeasonalLogo();
  if(!window.__lsSeasonalLogoObserver){
    window.__lsSeasonalLogoObserver=new MutationObserver(()=>applyLinkStorySeasonalLogo());
    window.__lsSeasonalLogoObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']});
  }
  const visualHref='at4-global-visual.css?v=1';
  if(!document.querySelector('link[href^="at4-global-visual.css"]')){
    const visualLink=document.createElement('link');visualLink.rel='stylesheet';visualLink.href=visualHref;document.head.appendChild(visualLink);
  }
  if(!document.querySelector('link[href^="pure-black-overrides.css"]')){
    const themeLink=document.createElement('link');themeLink.rel='stylesheet';themeLink.href='pure-black-overrides.css?v=2';document.head.appendChild(themeLink);
  }
  const cssHref='at4-global-navigation.css?v=2';
  if(!document.querySelector('link[href^="at4-global-navigation.css"]')){
    const link=document.createElement('link');link.rel='stylesheet';link.href=cssHref;document.head.appendChild(link);
  }
  const page=location.pathname.split('/').filter(Boolean).pop()||'index.html';
  const active=page==='fy.html'?'fy':(['messages.html','chat.html'].includes(page)?'messages':page==='library.html'?'library':(['profile.html','public-profile.html'].includes(page)?'profile':'home'));
  if(!document.getElementById('lsBottomNav')){
    const nav=document.createElement('nav');nav.id='lsBottomNav';nav.setAttribute('aria-label','Navegação principal');
    nav.innerHTML=`
      <a href="index.html" class="${active==='home'?'active':''}"><span class="ls-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3.5 10 8.5-7 8.5 7v10.5h-17z"/><path d="M9 20.5v-6h6v6"/></svg></span><span>Início</span></a>
      <a href="fy.html" class="${active==='fy'?'active':''}"><span class="ls-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z"/><path d="m19 16 .9 2.1L22 19l2.1-.9-2.1-.9z"/></svg></span><span>Pra você</span></a>
      <a href="messages.html" class="${active==='messages'?'active':''}"><span class="ls-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-9.5A7.5 7.5 0 0 1 10.5 4H12a8 8 0 0 1 8 7.5Z"/><path d="M8 11h8M8 14.5h5"/></svg></span><span>Mensagens</span></a>
      <a href="library.html" class="${active==='library'?'active':''}"><span class="ls-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z"/><path d="M4 18.5a2 2 0 0 1 2-2h13M8 8h7M8 11.5h7"/></svg></span><span>Biblioteca</span></a>
      <a href="profile.html" class="${active==='profile'?'active':''}"><span class="ls-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg></span><span>Perfil</span></a>`;
    document.body.appendChild(nav);
  }

  /* Desktop: persistent vertical navigation, independent from the mobile dock. */
  if(!document.getElementById('lsDesktopNav')){
    const desktop=document.createElement('nav');
    desktop.id='lsDesktopNav';
    desktop.setAttribute('aria-label','Navegação do LinkStory');
    desktop.innerHTML=`
      <a href="index.html" class="${active==='home'?'active':''}"><span class="lsd-icon">⌂</span><span>Início</span></a>
      <a href="fy.html" class="${active==='fy'?'active':''}"><span class="lsd-icon">✦</span><span>Pra você</span></a>
      <a href="messages.html" class="${active==='messages'?'active':''}"><span class="lsd-icon">▤</span><span>Mensagens</span></a>
      <a href="library.html" class="${active==='library'?'active':''}"><span class="lsd-icon">▣</span><span>Biblioteca</span></a>
      <a href="profile.html" class="${active==='profile'?'active':''}"><span class="lsd-icon">◎</span><span>Perfil</span></a>
      <a href="studio.html"><span class="lsd-icon">✎</span><span>Meu Estúdio</span></a>
    `;
    document.body.appendChild(desktop);
  }

  document.body.classList.add('ls-has-global-dock');
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced&&!document.documentElement.classList.contains('ls-page-transition')){
    document.documentElement.classList.add('ls-motion-ready');
    let leaving=false;
    document.addEventListener('click',event=>{
      if(leaving||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const link=event.target&&event.target.closest?event.target.closest('a[href]'):null;
      if(!link||link.hasAttribute('download')||link.hasAttribute('data-no-transition')||(link.target&&link.target!=='_self'))return;
      const href=(link.getAttribute('href')||'').trim();
      if(!href||href.startsWith('#')||href.startsWith('javascript:')||href.startsWith('mailto:')||href.startsWith('tel:'))return;
      let target;try{target=new URL(link.href,location.href)}catch{return}
      if(target.origin!==location.origin||(target.pathname===location.pathname&&target.search===location.search))return;
      event.preventDefault();leaving=true;document.body.classList.add('ls-universal-leaving');
      window.setTimeout(()=>{location.href=target.href},240);
    },true);
    window.addEventListener('pageshow',()=>{leaving=false;document.body.classList.remove('ls-universal-leaving')});
  }
  if(!document.getElementById('lsUnreadBadgesScript')){const s=document.createElement('script');s.id='lsUnreadBadgesScript';s.src='at4-notification-badges.js?v=1';document.body.appendChild(s)}
})();