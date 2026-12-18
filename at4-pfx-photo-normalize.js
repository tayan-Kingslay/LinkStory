/* AT4 PFX · publicação de fotos: padronização automática 4:5. */
(()=>{'use strict';
 const input=document.getElementById('postMedia');
 if(!input)return;
 const W=1080,H=1350;
 function loadImage(file){
  return new Promise((resolve,reject)=>{
   const url=URL.createObjectURL(file),img=new Image();
   img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};
   img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir esta imagem.'))};
   img.src=url;
  });
 }
 async function normalize(file){
  const img=await loadImage(file);
  const sourceRatio=img.naturalWidth/img.naturalHeight,targetRatio=W/H;
  let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight;
  if(sourceRatio>targetRatio){sw=img.naturalHeight*targetRatio;sx=(img.naturalWidth-sw)/2}
  else{sh=img.naturalWidth/targetRatio;sy=(img.naturalHeight-sh)/2}
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)throw new Error('Seu navegador não conseguiu preparar a imagem.');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,sx,sy,sw,sh,0,0,W,H);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(new Error('Falha ao ajustar a imagem.')),'image/webp',.9));
  const base=(file.name||'foto').replace(/\.[^.]+$/,'');
  return new File([blob],base+'-linkstory.webp',{type:'image/webp',lastModified:Date.now()});
 }
 input.addEventListener('change',async event=>{
  if(input.dataset.lsAutoCropReady==='1'){delete input.dataset.lsAutoCropReady;return}
  const file=input.files&&input.files[0];
  if(!file||!file.type.startsWith('image/'))return;
  event.preventDefault();event.stopImmediatePropagation();
  const originalLabel=input.closest('label')?.querySelector('[data-photo-crop-status]');
  if(originalLabel)originalLabel.textContent='Ajustando foto automaticamente…';
  input.disabled=true;
  try{
   const normalized=await normalize(file),transfer=new DataTransfer();
   transfer.items.add(normalized);input.files=transfer.files;
   input.dataset.lsAutoCropReady='1';
   input.dispatchEvent(new Event('change',{bubbles:true}));
   if(originalLabel)originalLabel.textContent='Foto ajustada para o LinkStory.';
  }catch(error){
   input.value='';
   if(originalLabel)originalLabel.textContent='';
   window.alert(error.message||'Não foi possível ajustar a foto.');
  }finally{input.disabled=false}
 },true);
})();