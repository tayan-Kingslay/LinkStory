(()=>{'use strict';
if(window.__lsTikTokViewer)return;window.__lsTikTokViewer=true;
const root=document.createElement('div');root.id='lsTikTokViewer';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Vídeos do LinkStory');
root.innerHTML='<div class="tk-stage"><div class="tk-media"></div><div class="tk-top"><span class="tk-brand">LinkStory · Vídeos</span><button class="tk-close" type="button" aria-label="Fechar">×</button></div><div class="tk-progress"><span></span></div><div class="tk-hint">Ⅱ</div><div class="tk-nav"><button type="button" data-step="-1" aria-label="Vídeo anterior">⌃</button><button type="button" data-step="1" aria-label="Próximo vídeo">⌄</button></div><div class="tk-bottom"><div class="tk-copy"><strong class="tk-author">LinkStory</strong><div class="tk-caption"></div></div><div class="tk-actions"><button class="tk-mute" type="button" aria-label="Ativar som">♪</button><small class="tk-counter"></small></div></div></div>';
document.body.append(root);
const $=s=>root.querySelector(s),media=$('.tk-media'),progress=$('.tk-progress span'),hint=$('.tk-hint');let items=[],index=0,active=null,raf=0,touchY=0;
const sourceOf=v=>v.currentSrc||v.src||v.querySelector('source')?.src||'';
const captionOf=p=>p?.querySelector('.body,.post-body,.post-caption')?.textContent?.trim()||'';
const authorOf=p=>p?.querySelector('.author strong,.author .profile-name-link,.post-author')?.textContent?.trim()||'LinkStory';
function close(){cancelAnimationFrame(raf);if(active){active.pause();active.removeAttribute('src');active.load()}active=null;media.replaceChildren();root.classList.remove('is-open');document.body.style.overflow=''}
function showHint(text){hint.textContent=text;hint.classList.add('show');clearTimeout(showHint.timer);showHint.timer=setTimeout(()=>hint.classList.remove('show'),420)}
function tick(){if(!active)return;const d=active.duration||0;progress.style.width=(d?Math.min(100,active.currentTime/d*100):0)+'%';raf=requestAnimationFrame(tick)}
function render(){cancelAnimationFrame(raf);if(active){active.pause();active.removeAttribute('src');active.load()}const item=items[index];if(!item)return close();const url=sourceOf(item.video);if(!url){step(1);return}
active=document.createElement('video');active.src=url;active.playsInline=true;active.autoplay=true;active.loop=false;active.muted=true;active.preload='auto';active.setAttribute('aria-label','Vídeo de '+authorOf(item.post));active.addEventListener('click',togglePlay);active.addEventListener('ended',()=>step(1));media.replaceChildren(active);
$('.tk-author').textContent=authorOf(item.post);$('.tk-caption').textContent=captionOf(item.post);$('.tk-counter').textContent=(index+1)+' / '+items.length;$('.tk-mute').textContent='♪';$('.tk-mute').setAttribute('aria-label','Ativar som');progress.style.width='0%';
const play=active.play();if(play?.catch)play.catch(()=>showHint('▶'));raf=requestAnimationFrame(tick)
}
function step(delta){const next=index+delta;if(next<0||next>=items.length)return;index=next;render()}
function togglePlay(){if(!active)return;if(active.paused){active.play().catch(()=>{});showHint('▶')}else{active.pause();showHint('Ⅱ')}}
function open(video){const all=[...document.querySelectorAll('#feedList .post .feed-video')].filter(v=>sourceOf(v));items=all.map(v=>({video:v,post:v.closest('.post')}));index=Math.max(0,items.findIndex(x=>x.video===video));root.classList.add('is-open');document.body.style.overflow='hidden';render()}
document.addEventListener('click',e=>{if(root.classList.contains('is-open'))return;const v=e.target.closest('#feedList .post .feed-video');if(!v)return;e.preventDefault();e.stopImmediatePropagation();open(v)},true);
$('.tk-close').addEventListener('click',close);$('.tk-mute').addEventListener('click',()=>{if(!active)return;active.muted=!active.muted;$('.tk-mute').textContent=active.muted?'♪':'♫';$('.tk-mute').setAttribute('aria-label',active.muted?'Ativar som':'Silenciar vídeo');if(!active.muted)active.play().catch(()=>{})});
root.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>step(Number(b.dataset.step))));
root.addEventListener('wheel',e=>{if(!root.classList.contains('is-open'))return;e.preventDefault();if(Math.abs(e.deltaY)>24)step(e.deltaY>0?1:-1)},{passive:false});
root.addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY||0},{passive:true});root.addEventListener('touchend',e=>{const dy=touchY-(e.changedTouches[0]?.clientY||touchY);if(Math.abs(dy)>48)step(dy>0?1:-1)},{passive:true});
document.addEventListener('keydown',e=>{if(!root.classList.contains('is-open'))return;if(e.key==='Escape')close();if(e.key==='ArrowDown')step(1);if(e.key==='ArrowUp')step(-1);if(e.key===' '){e.preventDefault();togglePlay()}});
})();