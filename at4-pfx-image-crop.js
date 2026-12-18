/* AT4 · PFX Image Crop — crop local, sem enviar antes da confirmação. */
(()=>{'use strict';
const targets=[{id:'editAvatarFile',ratio:1,label:'Foto de perfil',width:1024,height:1024},{id:'cover',ratio:2/3,label:'Capa do mangá',width:1200,height:1800},{id:'profileBannerFile',ratio:5,label:'Banner do perfil',width:2000,height:400}];
const style=document.createElement('style');style.textContent=`
.ls-crop-dialog{width:min(520px,calc(100% - 20px));max-width:520px;border:1px solid #d9e4f1;border-radius:24px;padding:0;background:#f8fbff;color:#17283e;box-shadow:0 28px 90px #081a3038}
.ls-crop-dialog::backdrop{background:rgba(5,13,25,.72);backdrop-filter:blur(9px)}
.ls-crop-shell{padding:18px}.ls-crop-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}
.ls-crop-head h2{font-size:19px;letter-spacing:-.5px;margin:0}.ls-crop-head p{font-size:12px;line-height:1.5;color:#71839a;margin:5px 0 0}
.ls-crop-close{width:40px;height:40px;flex:none;border:1px solid #dce6f2;border-radius:13px;background:#fff;color:#52677f;font-size:23px}
.ls-crop-window{position:relative;width:min(100%,340px);aspect-ratio:var(--crop-ratio);margin:0 auto;overflow:hidden;border-radius:17px;background:#dce6f2;touch-action:none;user-select:none}
.ls-crop-window img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:center;pointer-events:none;will-change:transform}
.ls-crop-window:after{content:"";position:absolute;inset:0;border:1px solid #fff9;border-radius:17px;pointer-events:none;box-shadow:inset 0 0 0 1px #0b27421c}
.ls-crop-help{text-align:center;color:#71839a;font-size:11px;margin:10px 0 16px}
.ls-crop-zoom{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;margin:0 2px 17px;color:#536980;font-size:12px;font-weight:750}
.ls-crop-zoom input{width:100%;accent-color:#176fd2}
.ls-crop-actions{display:grid;grid-template-columns:1fr 1.3fr;gap:9px}
.ls-crop-actions button{min-height:46px;border:1px solid #d9e4f1;border-radius:13px;background:#fff;color:#314a65;font-weight:850}
.ls-crop-actions .apply{background:#176fd2;border-color:#176fd2;color:#fff}
html[data-ls-theme="dark"] .ls-crop-dialog{background:#142236;color:#edf4fc;border-color:#30445c}
html[data-ls-theme="dark"] .ls-crop-head p,html[data-ls-theme="dark"] .ls-crop-help{color:#a9bad0}
html[data-ls-theme="dark"] .ls-crop-close,html[data-ls-theme="dark"] .ls-crop-actions button{background:#20344c;border-color:#3a5069;color:#eaf2fc}
html[data-ls-theme="dark"] .ls-crop-actions .apply{background:#287fe0;border-color:#287fe0;color:#fff}
`;document.head.append(style);
const dialog=document.createElement('dialog');dialog.className='ls-crop-dialog';dialog.innerHTML=`<div class="ls-crop-shell"><div class="ls-crop-head"><div><h2 id="lsCropTitle">Ajustar imagem</h2><p>Arraste para posicionar e use o controle para aproximar.</p></div><button class="ls-crop-close" type="button" aria-label="Fechar">×</button></div><div class="ls-crop-window"><img alt="Prévia do recorte"></div><p class="ls-crop-help">A área exibida será exatamente a imagem salva.</p><label class="ls-crop-zoom"><span>Zoom</span><input type="range" min="1" max="2" step=".01" value="1"><output>1×</output></label><div class="ls-crop-actions"><button type="button" class="cancel">Cancelar</button><button type="button" class="apply">Usar imagem</button></div></div>`;document.body.append(dialog);
const win=dialog.querySelector('.ls-crop-window'),preview=win.querySelector('img'),zoomInput=dialog.querySelector('input[type=range]'),zoomOut=dialog.querySelector('output');
let active=null,objectUrl='',zoom=1,panX=0,panY=0,drag=null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function paint(){const maxX=win.clientWidth*(zoom-1)/2,maxY=win.clientHeight*(zoom-1)/2;panX=clamp(panX,-maxX,maxX);panY=clamp(panY,-maxY,maxY);preview.style.transform=`translate3d(${panX}px,${panY}px,0) scale(${zoom})`;zoomInput.value=String(zoom);zoomOut.value=zoom.toFixed(1)+'×'}
function cleanup(){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl='';active=null;const apply=dialog.querySelector('.apply');apply.disabled=false;apply.textContent='Usar imagem';if(dialog.open)dialog.close()}
function open(input,file,target){active={input,file,target};zoom=1;panX=0;panY=0;win.style.setProperty('--crop-ratio',String(target.ratio));dialog.querySelector('#lsCropTitle').textContent='Ajustar '+target.label;objectUrl=URL.createObjectURL(file);preview.onload=()=>{paint();dialog.showModal()};preview.onerror=()=>{input.value='';cleanup();window.alert('Não foi possível abrir esta imagem. Use JPG, PNG ou WebP.')};preview.src=objectUrl;}
function outputFile(){const {target}=active;const image=preview;const boxW=win.clientWidth,boxH=win.clientHeight;const scale=Math.max(boxW/image.naturalWidth,boxH/image.naturalHeight);const baseW=boxW/scale,baseH=boxH/scale;const cropW=baseW/zoom,cropH=baseH/zoom;const cx=image.naturalWidth/2-panX/(scale*zoom),cy=image.naturalHeight/2-panY/(scale*zoom);const sx=clamp(cx-cropW/2,0,image.naturalWidth-cropW),sy=clamp(cy-cropH/2,0,image.naturalHeight-cropH);const canvas=document.createElement('canvas');canvas.width=target.width;canvas.height=target.height;const ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,sx,sy,cropW,cropH,0,0,canvas.width,canvas.height);return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],(active.file.name||'imagem').replace(/\.[^.]+$/,'')+'-recortada.png',{type:'image/png',lastModified:Date.now()})):reject(new Error('Não foi possível preparar a imagem.')),'image/png'))}
for(const target of targets){const input=document.getElementById(target.id);if(!input)continue;input.addEventListener('change',event=>{if(input.dataset.lsCropReady==='1'){delete input.dataset.lsCropReady;return}const file=input.files?.[0];if(!file)return;if(!file.type.startsWith('image/'))return;event.stopImmediatePropagation();event.preventDefault();open(input,file,target)},true)}
zoomInput.addEventListener('input',()=>{zoom=Number(zoomInput.value)||1;paint()});
win.addEventListener('pointerdown',event=>{drag={x:event.clientX-panX,y:event.clientY-panY};win.setPointerCapture?.(event.pointerId)});
win.addEventListener('pointermove',event=>{if(!drag)return;panX=event.clientX-drag.x;panY=event.clientY-drag.y;paint()});
for(const name of ['pointerup','pointercancel','lostpointercapture'])win.addEventListener(name,()=>{drag=null});
dialog.querySelector('.ls-crop-close').addEventListener('click',()=>{if(active)active.input.value='';cleanup()});
dialog.querySelector('.cancel').addEventListener('click',()=>{if(active)active.input.value='';cleanup()});
dialog.addEventListener('click',event=>{if(event.target===dialog){if(active)active.input.value='';cleanup()}}); 
dialog.addEventListener('cancel',event=>{event.preventDefault();if(active)active.input.value='';cleanup()});
dialog.querySelector('.apply').addEventListener('click',async()=>{const button=dialog.querySelector('.apply');if(!active)return;button.disabled=true;button.textContent='Preparando…';try{const file=await outputFile(),dt=new DataTransfer();dt.items.add(file);active.input.files=dt.files;active.input.dataset.lsCropReady='1';active.input.dispatchEvent(new Event('change',{bubbles:true}));cleanup()}catch(error){button.disabled=false;button.textContent='Usar imagem';window.alert(error.message||'Não foi possível recortar a imagem.')}});
})();