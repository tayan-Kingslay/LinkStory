(()=>{'use strict';
if(window.__lsInstagramMediaViewer)return;window.__lsInstagramMediaViewer=true;
const viewer=document.createElement('div');viewer.id='lsInstagramMediaViewer';viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Visualização da publicação');
viewer.innerHTML='<div class="ls-viewer-stage"><button class="ls-viewer-close" type="button" aria-label="Fechar">×</button><div class="ls-viewer-media"></div><div class="ls-viewer-caption"></div></div>';document.body.append(viewer);
const mediaBox=viewer.querySelector('.ls-viewer-media'),caption=viewer.querySelector('.ls-viewer-caption'),close=()=>{const v=viewer.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}viewer.classList.remove('is-open');viewer.setAttribute('aria-hidden','true');mediaBox.replaceChildren();document.body.style.overflow=''};
function open(source,post){mediaBox.replaceChildren();const isVideo=source.tagName==='VIDEO';let node;
if(isVideo){node=document.createElement('video');node.src=source.currentSrc||source.src;node.playsInline=true;node.controls=true;node.autoplay=true;node.loop=true;node.preload='auto';node.muted=source.muted;node.addEventListener('click',e=>e.stopPropagation());}
else{node=document.createElement('img');node.src=source.currentSrc||source.src;node.alt=source.alt||'Foto da publicação';}
mediaBox.append(node);caption.textContent=post?.querySelector('.body,.post-body')?.textContent?.trim()||'';viewer.classList.add('is-open');viewer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
if(isVideo){const p=node.play();if(p?.catch)p.catch(()=>{node.muted=true;node.play().catch(()=>{})})}
}
document.addEventListener('click',e=>{if(viewer.classList.contains('is-open'))return;const img=e.target.closest('#feedList .post img.media');const video=e.target.closest('#feedList .post .feed-video');if(!img&&!video)return;e.preventDefault();e.stopPropagation();open(img||video,(img||video).closest('.post'))},true);
close.addEventListener('click',close);viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.classList.contains('ls-viewer-stage'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&viewer.classList.contains('is-open'))close()});
})();