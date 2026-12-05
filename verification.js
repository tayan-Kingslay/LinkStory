/* LinkStory · selos de verificação — renderização resiliente e alinhamento consistente. */
(function(){
 'use strict';
 if(window.LinkStoryVerification)return;
 var BADGES={
  influencer:{src:'assets/badges/badge-influencer.webp',label:'Influenciador verificado'},
  kairox:{src:'assets/badges/badge-kairox.webp',label:'Membro oficial Kairox'}
 };
 function valid(type){return typeof type==='string'&&Object.prototype.hasOwnProperty.call(BADGES,type)}
 function label(type){return valid(type)?BADGES[type].label:''}
 var style=document.createElement('style');
 style.textContent='.ls-vbadge{position:relative;isolation:isolate;display:inline-flex!important;align-items:center!important;justify-content:center!important;vertical-align:middle!important;flex:0 0 21px!important;box-sizing:border-box!important;width:21px!important;height:21px!important;min-width:21px!important;min-height:21px!important;max-width:21px!important;max-height:21px!important;margin:0 0 0 5px!important;padding:0!important;overflow:visible!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;line-height:0!important;cursor:help!important;-webkit-tap-highlight-color:transparent!important}.ls-vbadge img{display:block!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;object-position:center!important;border:0!important;border-radius:0!important;background:transparent!important;margin:0!important;padding:0!important;filter:drop-shadow(0 2px 4px rgba(24,50,82,.2))!important}.ls-vbadge--lg{flex-basis:29px!important;width:29px!important;height:29px!important;min-width:29px!important;min-height:29px!important;max-width:29px!important;max-height:29px!important}.ls-vbadge--fallback{border-radius:50%!important;background:linear-gradient(135deg,#1a80ed,#53b6ff)!important;box-shadow:0 3px 9px rgba(24,119,220,.25)!important}.ls-vbadge--fallback:before{content:"✓";display:block;color:#fff;font:900 13px/1 system-ui,sans-serif}.ls-vbadge:after{content:"";position:absolute;z-index:2;inset:-30% -55%;pointer-events:none;background:linear-gradient(110deg,transparent 38%,rgba(255,255,255,0) 43%,rgba(255,255,255,.9) 50%,rgba(255,255,255,0) 57%,transparent 63%);transform:translateX(-115%) rotate(8deg);animation:lsBadgeShine 4.8s ease-in-out infinite;mix-blend-mode:screen}.ls-vbadge--kairox img{filter:saturate(1.7) brightness(1.12) drop-shadow(0 2px 5px rgba(255,180,48,.35))!important}.ls-vbadge--influencer img{filter:saturate(1.55) brightness(1.08) drop-shadow(0 2px 5px rgba(45,145,255,.35))!important}@keyframes lsBadgeShine{0%,68%{transform:translateX(-115%) rotate(8deg);opacity:0}74%{opacity:1}92%,100%{transform:translateX(115%) rotate(8deg);opacity:0}}.ls-vtip{position:fixed;z-index:2147483000;max-width:calc(100vw - 24px);padding:9px 12px;border:1px solid rgba(170,198,232,.35);border-radius:12px;background:linear-gradient(145deg,#183451,#10233a);color:#fff;font:750 12px/1.25 Inter,-apple-system,"Segoe UI",sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.25);pointer-events:none}@media(prefers-reduced-motion:reduce){.ls-vbadge:after{animation:none;display:none}}';
 style.textContent += '.ls-vbadge{display:inline-flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;vertical-align:middle!important;position:relative!important;top:0!important;transform:none!important;flex:0 0 22px!important;width:22px!important;height:22px!important;min-width:22px!important;min-height:22px!important;max-width:22px!important;max-height:22px!important;margin:0 0 0 6px!important;padding:0!important;line-height:0!important;overflow:visible!important}.ls-vbadge img{display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;object-position:center!important}.photo-viewer-identity strong,.ig-post-author strong,.profile-identity h1,.identity h1{min-width:0}.photo-viewer-identity strong .ls-vbadge,.ig-post-author strong .ls-vbadge{vertical-align:middle!important;align-self:center!important;flex-shrink:0!important}@media(max-width:560px){.ls-vbadge{flex-basis:20px!important;width:20px!important;height:20px!important;min-width:20px!important;min-height:20px!important;max-width:20px!important;max-height:20px!important;margin-left:5px!important}}';
style.textContent += '.ls-vbadge{margin-left:3px!important;flex:0 0 20px!important;width:20px!important;height:20px!important;min-width:20px!important;min-height:20px!important;max-width:20px!important;max-height:20px!important;vertical-align:middle!important;align-self:center!important;transform:none!important}.profile h1#name,.identity h1,.photo-viewer-identity strong,.ig-post-author strong{display:inline-flex!important;align-items:center!important;flex-wrap:wrap!important;gap:3px!important;min-width:0!important}.profile h1#name .ls-vbadge,.identity h1 .ls-vbadge,.photo-viewer-identity strong .ls-vbadge,.ig-post-author strong .ls-vbadge{margin:0 0 0 3px!important;position:relative!important;top:0!important;transform:none!important;align-self:center!important;flex:none!important}@media(max-width:560px){.ls-vbadge{margin-left:2px!important;flex-basis:19px!important;width:19px!important;height:19px!important;min-width:19px!important;min-height:19px!important;max-width:19px!important;max-height:19px!important}}';
(document.head||document.documentElement).appendChild(style);
 function element(type,opts){
  if(!valid(type))return null;
  var cfg=BADGES[type],span=document.createElement('span'),img=document.createElement('img');
  span.className='ls-vbadge ls-vbadge--'+type+(opts&&opts.size==='lg'?' ls-vbadge--lg':'');
  span.setAttribute('role','img');span.setAttribute('aria-label',cfg.label);span.title=cfg.label;span.dataset.label=cfg.label;span.dataset.type=type;
  img.src=cfg.src;img.alt='';img.width=20;img.height=20;img.decoding='async';img.loading='eager';
  img.onerror=function(){span.classList.add('ls-vbadge--fallback');img.remove()};
  span.appendChild(img);return span;
 }
 function html(type,opts){
  if(!valid(type))return '';
  var cfg=BADGES[type],size=opts&&opts.size==='lg'?' ls-vbadge--lg':'';
  return '<span class="ls-vbadge ls-vbadge--'+type+size+'" role="img" aria-label="'+cfg.label+'" title="'+cfg.label+'" data-label="'+cfg.label+'" data-type="'+type+'"><img src="'+cfg.src+'" alt="" width="20" height="20" decoding="async"></span>';
 }
 function decorate(node,type){
  if(!node)return node;
  var existing=node.querySelector(':scope > .ls-vbadge');
  if(!valid(type)){if(existing)existing.remove();return node}
  if(existing&&existing.dataset.type===type)return node;
  if(existing)existing.remove();
  var badge=element(type);if(badge)node.appendChild(badge);return node;
 }
 var tip=null,timer=0;
 document.addEventListener('click',function(ev){
  var target=ev.target&&ev.target.closest?ev.target.closest('.ls-vbadge'):null;
  if(tip){tip.remove();tip=null;clearTimeout(timer)}
  if(!target)return;
  ev.preventDefault();ev.stopPropagation();
  tip=document.createElement('div');tip.className='ls-vtip';tip.setAttribute('role','status');tip.textContent=target.dataset.label||target.title||'';
  document.body.appendChild(tip);
  var rect=target.getBoundingClientRect(),left=Math.max(12,Math.min(rect.left+rect.width/2-tip.offsetWidth/2,window.innerWidth-tip.offsetWidth-12));
  var top=rect.top-tip.offsetHeight-9;if(top<8)top=rect.bottom+9;
  tip.style.left=left+'px';tip.style.top=top+'px';
  timer=setTimeout(function(){if(tip){tip.remove();tip=null}},2400);
 },true);
 window.LinkStoryVerification={BADGES:BADGES,isValid:valid,label:label,element:element,html:html,decorate:decorate};
})();