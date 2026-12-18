(()=>{'use strict';
const sb=()=>linkstorySupabase,$=id=>document.getElementById(id);
const state={user:null,profile:null,selectedPhotos:[],selectedPhotoUrls:[],tab:'for-you',offset:0,limit:20,loading:false,more:true,posts:[],queue:[],queueCursor:0,activeCommentPost:null,replyTo:null,comments:[],commentLikes:{},activeActionComment:null,reportsEnabled:false,followedIds:new Set(),editingPost:null,removeEditingMedia:false,activeReportPost:null,editingComment:null};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?'Agora':d.toLocaleString('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})};
let pendingActionResolve=null;
function showActionConfirm(title,description,actionLabel='Confirmar',danger=false){$('actionConfirmTitle').textContent=title;$('actionConfirmDescription').textContent=description;$('actionConfirmOk').textContent=actionLabel;$('actionConfirmOk').classList.toggle('danger',danger);$('actionConfirmDialog').showModal();return new Promise(resolve=>{pendingActionResolve=resolve})}
function finishActionConfirm(value){if(!$('actionConfirmDialog').open)return;$('actionConfirmDialog').close();const resolve=pendingActionResolve;pendingActionResolve=null;if(resolve)resolve(value)}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function avatar(p){return p?.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc((p?.display_name||p?.username||'LS').slice(0,2).toUpperCase())}
async function init(){try{const create=$('openFyComposer');if(create)create.addEventListener('click',()=>{const opener=$('openComposer');if(opener)opener.click()});const{data,error}=await sb().auth.getUser();if(error)throw error;state.user=data.user||null;if(state.user){const p=await sb().from('profiles').select('id,username,display_name,avatar_url,role').eq('id',state.user.id).maybeSingle();if(p.error)throw p.error;state.profile=p.data||null;const network=await sb().from('follows').select('following_id').eq('follower_id',state.user.id);if(network.error)throw network.error;state.followedIds=new Set((network.data||[]).map(x=>x.following_id));const reportProbe=await sb().from('content_reports').select('id',{head:true,count:'exact'});state.reportsEnabled=!reportProbe.error;$('myAvatar').innerHTML=avatar(state.profile)}else{$('myAvatar').textContent='LS';$('openComposer').textContent='Entre para publicar na comunidade';$('composer').querySelectorAll('button').forEach(b=>b.disabled=true)}await loadFeed(true);await resumePendingVideos();const createMode=new URLSearchParams(location.search).get('create');if(createMode==='photo'){$('postMedia').accept='image/*';$('quickPost').click()}else if(createMode==='video'){$('videoMedia').accept='video/*';$('quickVideo').click()}}catch(e){console.error('FY init:',e);$('feedStatus').textContent='Não foi possível conectar à página Pra você. Recarregue a página.'}}
function setTab(tab){state.tab=tab;document.querySelectorAll('[data-feed]').forEach(b=>b.classList.toggle('active',b.dataset.feed===tab));loadFeed(true)}
async function loadFeed(reset=false){
 if(state.loading)return;
 if(reset){state.offset=0;state.queue=[];state.queueCursor=0;state.posts=[];state.more=true;$('feedList').replaceChildren();$('feedStatus').hidden=false;$('feedStatus').className='loading';$('feedStatus').textContent='Preparando recomendações…'}
 if(!reset&&state.tab==='for-you'&&state.queueCursor<state.queue.length){renderQueuePage();return}
 if(!state.more&&!reset)return;
 state.loading=true;$('loadMore').disabled=true;
 try{
  let rows=[],data=[];
  if(state.tab==='for-you'){
   const result=await sb().from('posts').select('id,author_id,body,post_type,idea_title,media_url,media_urls,media_type,thumbnail_url,created_at,archived_at,profiles:author_id(id,username,display_name,avatar_url,verification_type)').neq('post_type','story').is('archived_at',null).order('created_at',{ascending:false}).range(0,199);
   if(result.error)throw result.error;data=result.data||[];rows=data;
  }else{
   let followedIds=[];
   if(state.tab==='following'){
    if(!state.user)followedIds=[];
    else{const f=await sb().from('follows').select('following_id').eq('follower_id',state.user.id);if(f.error)throw f.error;followedIds=(f.data||[]).map(x=>x.following_id)}
   }
   if(state.tab==='following'&&!followedIds.length){rows=[];data=[]}
   else{
    let q=sb().from('posts').select('id,author_id,body,post_type,idea_title,media_url,media_urls,media_type,thumbnail_url,created_at,archived_at,profiles:author_id(id,username,display_name,avatar_url,verification_type)').neq('post_type','story').is('archived_at',null).order('created_at',{ascending:false}).range(state.offset,state.offset+state.limit-1);
    if(state.tab==='ideas')q=q.eq('post_type','idea');
    if(state.tab==='videos')q=q.eq('post_type','video');
    if(state.tab==='following')q=q.in('author_id',followedIds);
    const result=await q;if(result.error)throw result.error;data=result.data||[];rows=data;
   }
  }
  const ids=rows.map(p=>p.id);let likes=[],comments=[],mine=[];
  if(ids.length){
   const [l,c,m]=await Promise.all([
    sb().from('post_likes').select('post_id').in('post_id',ids),
    sb().from('comments').select('post_id').in('post_id',ids),
    state.user?sb().from('post_likes').select('post_id').eq('user_id',state.user.id).in('post_id',ids):Promise.resolve({data:[],error:null})
   ]);
   if(l.error)console.warn("FY likes count unavailable:",l.error);
   if(c.error)console.warn("FY comments count unavailable:",c.error);
   if(m.error)console.warn("FY own likes unavailable:",m.error);
   likes=l.error?[]:(l.data||[]);comments=c.error?[]:(c.data||[]);mine=m.error?[]:(m.data||[]);
  }
  const counts=arr=>arr.reduce((a,x)=>(a[x.post_id]=(a[x.post_id]||0)+1,a),{});
  const lc=counts(likes),cc=counts(comments),liked=new Set(mine.map(x=>x.post_id));
  rows=rows.map(p=>({...p,likes:lc[p.id]||0,comments:cc[p.id]||0,liked:liked.has(p.id)}));
  if(state.tab==='for-you'){
   rows.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
   const ranked=rows;
   state.queue=ranked;state.queueCursor=0;state.more=ranked.length>0;
   $('feedStatus').hidden=true;
   if(!ranked.length){$('feedStatus').hidden=false;$('feedStatus').className='empty';$('feedStatus').innerHTML='<strong>Ainda não há publicações.</strong>Quando a comunidade publicar, elas aparecerão aqui.';$('loadMore').hidden=true}
   else renderQueuePage();
  }else{
   state.posts=state.posts.concat(rows);state.offset+=data.length;state.more=data.length===state.limit;
   $('feedStatus').hidden=true;renderPosts(rows);$('loadMore').hidden=!state.more;
   if(!state.posts.length){$('feedStatus').hidden=false;$('feedStatus').className='empty';$('feedStatus').innerHTML=state.tab==='following'?'<strong>Seu feed está esperando sua rede.</strong>Siga criadores para ver as publicações deles aqui.':'<strong>Ainda não há ideias publicadas.</strong>Quando alguém compartilhar uma ideia, ela aparecerá aqui.'}
  }
 }catch(e){console.error('FY load:',e);$('feedStatus').hidden=false;$('feedStatus').textContent='Erro ao carregar o feed: '+(e.message||'tente novamente');$('loadMore').hidden=true}
 finally{state.loading=false;$('loadMore').disabled=false}
}
async function openSharedPost(postId){
 try{
  const result=await sb().from('posts').select('id,author_id,body,post_type,idea_title,media_url,media_urls,media_type,thumbnail_url,created_at,archived_at,profiles:author_id(id,username,display_name,avatar_url,verification_type)').eq('id',postId).neq('post_type','story').is('archived_at',null).maybeSingle();
  if(result.error)throw result.error;
  if(!result.data){$('feedList').replaceChildren();$('feedStatus').hidden=false;$('feedStatus').className='empty';$('feedStatus').textContent='Esta publicação não está disponível.';$('loadMore').hidden=true;return}
  const p=result.data;
  const [likes,comments,mine]=await Promise.all([
   sb().from('post_likes').select('post_id').eq('post_id',postId),
   sb().from('comments').select('post_id').eq('post_id',postId),
   state.user?sb().from('post_likes').select('post_id').eq('post_id',postId).eq('user_id',state.user.id).maybeSingle():Promise.resolve({data:null,error:null})
  ]);
  if(likes.error)console.warn('Shared post likes count unavailable:',likes.error);
  if(comments.error)console.warn('Shared post comments count unavailable:',comments.error);
  p.likes=likes.error?0:(likes.data||[]).length;p.comments=comments.error?0:(comments.data||[]).length;p.liked=!!mine.data;
  state.posts=[p];$('feedList').replaceChildren();renderPosts([p]);
  $('feedStatus').hidden=true;$('loadMore').hidden=true;
  requestAnimationFrame(()=>{const card=$('feedList').querySelector('.post');if(card){card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('shared-post-focus')}});
 }catch(e){console.error('Shared post load:',e);$('feedList').replaceChildren();$('feedStatus').hidden=false;$('feedStatus').className='empty';$('feedStatus').textContent='Não foi possível abrir esta publicação.';$('loadMore').hidden=true}
}
function renderQueuePage(){
 const page=state.queue.slice(state.queueCursor,state.queueCursor+state.limit);
 state.queueCursor+=page.length;state.posts=state.posts.concat(page);renderPosts(page);
 state.more=state.queueCursor<state.queue.length;$('loadMore').hidden=!state.more;
 if(!state.posts.length){$('feedStatus').hidden=false;$('feedStatus').className='empty';$('feedStatus').innerHTML='<strong>Ainda não há publicações.</strong>Quando a comunidade publicar, elas aparecerão aqui.'}
}
function postBodyMarkup(body){
 const text=String(body||'');
 if(text.length<=280)return '<p class="body">'+esc(text)+'</p>';
 return '<div class="body post-body is-collapsed">'+esc(text)+'</div><button class="read-more" type="button" data-expand-post aria-expanded="false">Ler tudo</button>';
}
function postMediaMarkup(p){
 const urls=Array.isArray(p.media_urls)&&p.media_urls.length?p.media_urls:(p.media_url&&p.media_type!=='video'?[p.media_url]:[]);
 if(p.media_type==='video'&&p.media_url)return '<div class="feed-video-shell"><video class="media feed-video" playsinline muted loop preload="none"'+(p.thumbnail_url?' poster="'+esc(p.thumbnail_url)+'"':'')+' src="'+esc(p.media_url)+'"></video><div class="feed-video-controls" aria-label="Controles do vídeo"><div class="video-control-main"><button type="button" class="video-play-toggle" data-video-action="toggle" aria-label="Pausar vídeo"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button><span class="video-current-time">0:00</span></div><div class="video-control-expanded"><button type="button" class="video-skip" data-video-action="back" aria-label="Voltar 10 segundos"><svg viewBox="0 0 32 32"><path d="M10 8H4V2M4 8a13 13 0 1 1-1 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><text x="16" y="21" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">10</text></svg></button><button type="button" class="video-skip" data-video-action="forward" aria-label="Avançar 10 segundos"><svg viewBox="0 0 32 32"><path d="M22 8h6V2m0 6a13 13 0 1 0 1 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><text x="16" y="21" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">10</text></svg></button></div><button type="button" class="video-mute-toggle" data-video-action="mute" aria-label="Ativar áudio" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4H4Z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><span class="video-sound-hint">Toque para ver os controles</span></div>';
 if(urls.length>1)return '<div class="feed-photo-carousel"><div class="feed-photo-track">'+urls.map(url=>'<img loading="lazy" src="'+esc(url)+'" alt="Foto da publicação">').join('')+'</div><span class="feed-photo-count">1 / '+urls.length+'</span></div>';
 if(urls.length===1)return '<img class="media" loading="lazy" src="'+esc(urls[0])+'" alt="Mídia da publicação">';
 return p.post_type==='video'?'<div class="feed-video-pending"><span class="pending-video-spinner"></span><strong>Seu vídeo está sendo preparado</strong><small>Ele aparecerá aqui assim que o envio terminar. Você pode continuar navegando.</small></div>':'';
}
function renderPosts(posts){const box=$('feedList');posts.forEach(p=>{const own=p.author_id===state.user?.id;const el=document.createElement('article');el.className='post'+(own?' own':'')+(p.post_type==='video'?' video-post':'');el.dataset.id=p.id;const name=p.profiles?.display_name||p.profiles?.username||'Usuário';const handle=p.profiles?.username?'@'+p.profiles.username:'LinkStory';const badge=window.LinkStoryVerification?.html(p.profiles?.verification_type)||'';const profileUrl=p.profiles?.id?'public-profile.html?id='+encodeURIComponent(p.profiles.id):'public-profile.html';const kind=p.post_type==='idea'?'IDEIA PROCURANDO CRIADOR':p.post_type==='video'?'VÍDEO':'PUBLICAÇÃO';const media=postMediaMarkup(p);const menu=own?'<div class="post-menu-wrap"><button class="more" data-action="menu" aria-label="Mais opções" aria-expanded="false">⋯</button><div class="post-menu" hidden><button data-action="edit">Editar</button><button data-action="archive">Arquivar</button><button class="danger" data-action="delete">Excluir</button></div></div>':(state.reportsEnabled?'<button class="more" data-action="report" aria-label="Denunciar publicação">⋯</button>':'');el.innerHTML='<header class="post-head"><a class="profile-avatar-link" href="'+profileUrl+'" aria-label="Abrir perfil de '+esc(name)+'"><div class="avatar">'+avatar(p.profiles)+'</div></a><div class="author"><a class="profile-name-link" href="'+profileUrl+'"><strong>'+esc(name)+badge+'</strong></a><small>'+esc(handle)+' · '+date(p.created_at)+'</small><span class="kind">'+kind+'</span></div>'+menu+'</header>'+(p.idea_title?'<div class="idea-title">'+esc(p.idea_title)+'</div>':'')+(p.body?postBodyMarkup(p.body):'')+media+'<div class="post-stats"><span>'+p.likes+' curtida(s)</span><span>'+p.comments+' comentário(s)</span></div><div class="actions"><button class="action '+(p.liked?'liked':'')+'" data-action="like"><span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11a4.7 4.7 0 0 1 8.8-2.1 4.7 4.7 0 0 1 8.8 2.1Z"/></svg></span><span class="action-label">'+(p.liked?'Curtido':'Curtir')+'</span></button><button class="action" data-action="comment"><span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3A7.5 7.5 0 1 1 20 11.5Z"/></svg></span><span class="action-label">Comentar</span></button><button class="action" data-action="share"><span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></span><span class="action-label">Compartilhar</span></button>'+(own?'':'<button class="action" data-action="follow" data-author-id="'+esc(p.author_id)+'"><span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M19 8v6m-3-3h6"/></svg></span><span class="action-label">'+(state.followedIds.has(p.author_id)?'Seguindo':'Seguir')+'</span></button>')+'</div>';box.appendChild(el);const track=el.querySelector('.feed-photo-track'),counter=el.querySelector('.feed-photo-count');if(track&&counter){track.addEventListener('scroll',()=>{const index=Math.min(track.children.length,Math.max(1,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))+1));counter.textContent=index+' / '+track.children.length},{passive:true})}});observeFeedVideos()}
let feedVideoObserver=null;
function formatVideoTime(seconds){if(!Number.isFinite(seconds))return '0:00';const s=Math.max(0,Math.floor(seconds));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function scheduleFeedVideoControls(video,delay=2600){
 const shell=video.closest('.feed-video-shell');if(!shell)return;
 clearTimeout(shell._controlsTimer);
 shell.classList.add('controls-visible');
 if(video.paused)return;
 shell._controlsTimer=setTimeout(()=>shell.classList.remove('controls-visible'),delay);
}
function showVideoGesture(shell,label){
 let feedback=shell.querySelector('.video-gesture-feedback');
 if(!feedback){feedback=document.createElement('div');feedback.className='video-gesture-feedback';feedback.setAttribute('aria-hidden','true');shell.appendChild(feedback)}
 feedback.textContent=label;feedback.classList.remove('is-visible');void feedback.offsetWidth;feedback.classList.add('is-visible');
 clearTimeout(shell._gestureTimer);shell._gestureTimer=setTimeout(()=>feedback.classList.remove('is-visible'),650);
}
function syncFeedVideoControls(video){
 const shell=video.closest('.feed-video-shell');if(!shell)return;
 const toggle=shell.querySelector('[data-video-action="toggle"]'),mute=shell.querySelector('[data-video-action="mute"]');
 if(toggle){toggle.innerHTML=video.paused?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';toggle.setAttribute('aria-label',video.paused?'Continuar vídeo':'Pausar vídeo')}
 if(mute){mute.innerHTML=video.muted?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z" fill="currentColor"/><path d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';mute.setAttribute('aria-label',video.muted?'Ativar áudio':'Silenciar vídeo');mute.setAttribute('aria-pressed',String(!video.muted))}
}
function observeFeedVideos(){
 document.querySelectorAll('#feedList video.feed-video').forEach(video=>{
  video.muted=true;video.defaultMuted=true;syncFeedVideoControls(video);
  if(video.dataset.autoplayObserved)return;
  video.dataset.autoplayObserved='1';
  if('IntersectionObserver'in window){
   if(!feedVideoObserver)feedVideoObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{const v=entry.target;if(entry.isIntersecting&&entry.intersectionRatio>=.6){if(v.dataset.userPaused!=='true'){v.muted=true;v.play().catch(()=>{})}}else{v.pause();v.muted=true;syncFeedVideoControls(v)}}),{threshold:[0,.25,.6,.85]});
   feedVideoObserver.observe(video);
  }else{video.muted=true;video.play().catch(()=>{})}
  video.addEventListener('pointerup',event=>{
   if(event.pointerType==='mouse'&&event.button!==0)return;
   const shell=video.closest('.feed-video-shell');if(!shell)return;
   const now=Date.now(),rect=video.getBoundingClientRect();
   const x=event.clientX-rect.left,ratio=x/Math.max(1,rect.width);
   const zone=ratio<.34?'left':ratio>.66?'right':'center';
   const last=shell._lastVideoTap;
   if(last&&now-last.time<360&&last.zone===zone){
    clearTimeout(shell._tapTimer);shell._tapTimer=null;shell._lastVideoTap=null;
    const post=shell.closest('.post'),likeButton=post?.querySelector('[data-action="like"]');
    if(likeButton){toggleLike(post.dataset.id,likeButton);showVideoGesture(shell,'♥');}
    return;
   }
   shell._lastVideoTap={time:now,zone};
   clearTimeout(shell._tapTimer);
   shell._tapTimer=setTimeout(()=>{
    shell._tapTimer=null;shell._lastVideoTap=null;
    if(video.paused){video.dataset.userPaused='false';video.play().catch(()=>{});scheduleFeedVideoControls(video)}
    else{video.dataset.userPaused='true';video.pause();shell.classList.add('controls-visible')}
   },360);
  },{passive:true});
  video.addEventListener('timeupdate',()=>{const stamp=video.closest('.feed-video-shell')?.querySelector('.video-current-time');if(stamp)stamp.textContent=formatVideoTime(video.currentTime)});
  video.addEventListener('play',()=>{syncFeedVideoControls(video);scheduleFeedVideoControls(video)});
  video.addEventListener('pause',()=>{clearTimeout(video.closest('.feed-video-shell')?._controlsTimer);const shell=video.closest('.feed-video-shell');if(shell)shell.classList.add('controls-visible');syncFeedVideoControls(video)});
  video.addEventListener('volumechange',()=>syncFeedVideoControls(video));
 });
}
async function videoDuration(file){return new Promise((resolve,reject)=>{const video=document.createElement('video'),url=URL.createObjectURL(file);video.preload='metadata';video.onloadedmetadata=()=>{const duration=video.duration;URL.revokeObjectURL(url);resolve(duration)};video.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível ler a duração deste vídeo.'))};video.src=url})}
function updateVideoUploadProgress(percent,label){
 const wrap=$('videoUploadProgress'),bar=$('videoUploadBar'),value=$('videoUploadPercent'),status=$('videoUploadLabel');
 if(wrap)wrap.hidden=false;if(bar)bar.style.width=Math.max(0,Math.min(100,percent))+'%';if(value)value.textContent=Math.round(percent)+'%';if(status)status.textContent=label||'Enviando vídeo…';
}

const pendingVideoJobs=new Map();let pendingVideoDbPromise=null;
function openPendingVideoDb(){
 if(pendingVideoDbPromise)return pendingVideoDbPromise;
 pendingVideoDbPromise=new Promise((resolve,reject)=>{
  if(!('indexedDB'in window)){reject(new Error('Este navegador não permite guardar o envio para continuar depois.'));return}
  const request=indexedDB.open('linkstory-video-uploads',1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('queue'))db.createObjectStore('queue',{keyPath:'id'})};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('Não foi possível preparar a fila de vídeos.'));
 });
 return pendingVideoDbPromise;
}
async function savePendingVideo(job){const db=await openPendingVideoDb();return new Promise((resolve,reject)=>{const tx=db.transaction('queue','readwrite');tx.objectStore('queue').put(job);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function removePendingVideo(id){const db=await openPendingVideoDb();return new Promise((resolve,reject)=>{const tx=db.transaction('queue','readwrite');tx.objectStore('queue').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function readPendingVideos(){const db=await openPendingVideoDb();return new Promise((resolve,reject)=>{const tx=db.transaction('queue','readonly'),req=tx.objectStore('queue').getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)})}
function renderPendingVideo(job){
 const host=$('pendingVideoQueue');if(!host)return;
 let card=host.querySelector('[data-pending-video="'+job.id+'"]');
 if(!card){card=document.createElement('article');card.className='pending-video-card';card.dataset.pendingVideo=job.id;host.prepend(card)}
 const percent=Math.max(0,Math.min(100,Number(job.progress)||0));
 const status=job.status==='error'?'Envio interrompido':job.status==='saving'?'Finalizando publicação':job.status==='queued'?'Na fila de envio':'Enviando vídeo';
 card.innerHTML='<div class="pending-video-top"><span class="pending-video-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span><div class="pending-video-copy"><strong>Seu vídeo</strong><small>'+status+' · '+(job.file?(job.file.size/1024/1024).toFixed(1)+' MB':'')+'</small></div><span class="pending-video-percent">'+Math.round(percent)+'%</span></div><div class="pending-video-track"><span style="width:'+percent+'%"></span></div><div class="pending-video-bottom"><span>'+esc(job.status==='error'?(job.error||'Verifique sua conexão e tente novamente.'):'Você pode continuar usando o LinkStory.')+'</span>'+(job.status==='error'?'<button type="button" data-pending-retry="'+job.id+'">Tentar novamente</button>':'<span class="pending-video-live"><i></i> Em andamento</span>')+'</div>';
}
function clearPendingVideoCard(id){const card=$('pendingVideoQueue')?.querySelector('[data-pending-video="'+id+'"]');if(card)card.remove()}
async function ensurePendingVideoPost(job){
 if(job.postId)return job.postId;
 const{data,error}=await sb().from('posts').insert({body:job.body,post_type:'video',idea_title:null,media_url:null,media_type:'video',author_id:job.userId}).select('id').single();
 if(error)throw error;job.postId=data.id;await savePendingVideo(job);return job.postId;
}
async function processPendingVideo(job){
 if(pendingVideoJobs.has(job.id))return;
 pendingVideoJobs.set(job.id,true);job.status='uploading';job.error='';await savePendingVideo(job);renderPendingVideo(job);
 let uploaded=null;
 try{
  await ensurePendingVideoPost(job);
  uploaded=await uploadMedia(job.file,percent=>{job.progress=percent;job.status='uploading';renderPendingVideo(job);if(percent-(job._savedProgress||0)>=3){job._savedProgress=percent;savePendingVideo(job).catch(()=>{})}},job);
  job.status='saving';job.progress=100;renderPendingVideo(job);
  const{error}=await sb().from('posts').update({media_url:uploaded.url,media_type:'video'}).eq('id',job.postId).eq('author_id',job.userId);if(error)throw error;
  await removePendingVideo(job.id);clearPendingVideoCard(job.id);
  toast('Vídeo publicado! Ele já está no feed.');
  if(new URLSearchParams(location.search).get('return')==='profile')window.parent.postMessage({type:'linkstory:profile-post-published'},location.origin);
  await loadFeed(true);
 }catch(error){
  if(uploaded?.path)await sb().storage.from('linkstory-media').remove([uploaded.path]).catch(()=>{});
  job.status='error';job.error=error?.message||'Não foi possível enviar o vídeo.';await savePendingVideo(job);renderPendingVideo(job);
  console.error('Pending video upload:',error);toast('A publicação ficou no feed, mas o envio foi interrompido. Você pode tentar novamente.');
 }finally{pendingVideoJobs.delete(job.id)}
}
async function resumePendingVideos(){
 if(!state.user)return;
 try{const jobs=(await readPendingVideos()).filter(job=>job.userId===state.user.id);
  jobs.forEach(job=>{renderPendingVideo(job);if(job.status!=='error')processPendingVideo(job)});
 }catch(error){console.warn('Pending video queue unavailable:',error)}
}
async function queueVideoPublication(file,body){
 const job={id:(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)),userId:state.user.id,file,body,createdAt:Date.now(),status:'queued',progress:0,error:''};
 await savePendingVideo(job);renderPendingVideo(job);
 $('composeDialog').close();$('composeForm').reset();syncComposerType('post');
 ['mediaPreview','ideaMediaPreview','videoMediaPreview','postMentionResults','ideaMentionResults','videoMentionResults'].forEach(id=>$(id)?.replaceChildren());
 ['postMention','ideaMention','videoMention'].forEach(id=>{if($(id))$(id).value=''});
 ['postMentionBox','ideaMentionBox','videoMentionBox'].forEach(id=>{if($(id))$(id).hidden=true});
 $('videoDropArea').hidden=false;if($('videoUploadProgress'))$('videoUploadProgress').hidden=true;
 try{await ensurePendingVideoPost(job);toast('Seu vídeo já foi publicado no feed. O envio continua em segundo plano.');await loadFeed(true);processPendingVideo(job)}
 catch(error){job.status='error';job.error=error?.message||'Não foi possível criar a publicação.';await savePendingVideo(job);renderPendingVideo(job);toast(job.error)}
}

async function uploadMedia(file,onProgress,resumeJob=null){
 if(!state.user)throw new Error('Entre na sua conta para publicar.');
 const ext=(file.name.split('.').pop()||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const video=file.type.startsWith('video/')||['mp4','mov','m4v','webm','3gp','mkv'].includes(ext);
 const image=file.type.startsWith('image/');
 if(!video&&!image)throw new Error('Escolha uma imagem ou vídeo compatível.');
 if(file.size>50*1024*1024)throw new Error('O armazenamento atual aceita arquivos de até 50 MB. O vídeo original não será comprimido.');
 const contentType=file.type||(ext==='mov'?'video/quicktime':ext==='webm'?'video/webm':video?'video/mp4':'application/octet-stream');
 const path='posts/'+state.user.id+'/'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.'+(ext||(video?'mp4':'jpg'));
 const bucket=sb().storage.from('linkstory-media');
 if(video){
  if(!window.tus?.Upload)throw new Error('O sistema de envio retomável não carregou. Atualize a página e tente novamente.');
  const {data:{session},error:sessionError}=await sb().auth.getSession();
  if(sessionError)throw sessionError;if(!session?.access_token)throw new Error('Sua sessão expirou. Entre novamente para publicar.');
  await new Promise((resolve,reject)=>{
   const upload=new window.tus.Upload(file,{
    endpoint:'https://qwhpikyxilzwazeneddw.storage.supabase.co/storage/v1/upload/resumable',
    retryDelays:[0,3000,5000,10000,20000],
    headers:{authorization:'Bearer '+session.access_token},
    uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,
    fingerprint:resumeJob?()=>Promise.resolve('linkstory-video-'+resumeJob.id):undefined,
    chunkSize:6*1024*1024,
    metadata:{bucketName:'linkstory-media',objectName:path,contentType,cacheControl:'3600'},
    onError:error=>reject(error),
    onProgress:(sent,total)=>{const percent=total?sent/total*100:0;updateVideoUploadProgress(percent,'Enviando vídeo original…');if(onProgress)onProgress(percent,'Enviando vídeo original…')},
    onSuccess:()=>{updateVideoUploadProgress(100,'Vídeo enviado. Finalizando publicação…');resolve()}
   });
   upload.findPreviousUploads().then(previous=>{if(previous.length)upload.resumeFromPreviousUpload(previous[0]);upload.start()}).catch(reject);
  });
 }else{
  const {error}=await bucket.upload(path,file,{contentType,upsert:false});
  if(error)throw error;
 }
 return{url:bucket.getPublicUrl(path).data.publicUrl,type:video?'video':'image',path};
}
async function publishPost(e){
 e.preventDefault();if(!state.user)return toast('Entre na sua conta para publicar.');
 const type=$('postType').value,editing=state.editingPost,body=(type==='idea'?$('ideaBody').value:type==='video'?$('videoBody').value:$('postBody').value).trim(),idea=$('ideaTitle').value.trim();
 const input=$(type==='idea'?'ideaMedia':type==='video'?'videoMedia':'postMedia'),files=type==='post'?state.selectedPhotos.slice():(input.files?Array.from(input.files).slice(0,1):[]),file=files[0]||null;
 const oldMediaUrls=editing?(Array.isArray(editing.media_urls)&&editing.media_urls.length?editing.media_urls:(editing.media_url?[editing.media_url]:[])):[];
 const keepOld=!!editing&&oldMediaUrls.length>0&&!state.removeEditingMedia&&!files.length,profilePhotoMode=new URLSearchParams(location.search).get('create')==='photo';
 if(profilePhotoMode&&!files.length&&!keepOld)return toast('Escolha pelo menos uma foto.');
 if(profilePhotoMode&&files.some(f=>!f.type.startsWith('image/')))return toast('Nesse modo, escolha apenas fotos.');
 if(type==='post'&&!body&&!files.length&&!keepOld)return toast('Escreva algo ou escolha uma mídia.');
 if(type==='idea'&&!idea)return toast('Dê um título para sua ideia.');
 if(type==='idea'&&!body&&!file&&!keepOld)return toast('Descreva sua ideia ou adicione uma imagem de referência.');
 if(type==='video'&&!file&&!keepOld)return toast('Selecione o vídeo que deseja publicar.');
 if(type==='video'&&file&&!file.type.startsWith('video/')&&!/\\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(file.name))return toast('Selecione um arquivo de vídeo compatível.');
 if(type==='idea'&&file&&!file.type.startsWith('image/'))return toast('A referência da ideia deve ser uma imagem.');
 if(type==='post'&&files.some(f=>!f.type.startsWith('image/')))return toast('Selecione somente imagens para esta publicação.');
 if(type==='post'&&files.length>10)return toast('Você pode selecionar até 10 fotos por postagem.');
 if(files.some(f=>f.size>50*1024*1024))return toast('Cada foto precisa ter até 50 MB.');
 if(type==='video'&&file){try{const duration=await videoDuration(file);if(!Number.isFinite(duration)||duration>40)return toast('Os vídeos do LinkStory podem ter no máximo 40 segundos.')}catch(error){return toast(error.message)}}
 if(type==='video'&&!editing&&file){try{await queueVideoPublication(file,body)}catch(error){console.error('Queue video:',error);toast(error.message||'Não foi possível preparar o envio.')}return}
 const button=$('publishPost');button.disabled=true;button.textContent=editing?'Salvando…':'Publicando…';const uploaded=[];
 try{
  for(const mediaFile of files)uploaded.push(await uploadMedia(mediaFile));
  const savedUrls=uploaded.length?uploaded.map(item=>item.url):(keepOld?oldMediaUrls:[]);
  const row={body,post_type:type,idea_title:type==='idea'?idea:null,media_url:savedUrls[0]||null,media_urls:savedUrls,media_type:uploaded[0]?.type||(keepOld?editing.media_type:null)};
  let error;if(editing)({error}=await sb().from('posts').update(row).eq('id',editing.id).eq('author_id',state.user.id));else({error}=await sb().from('posts').insert({...row,author_id:state.user.id}));
  if(error)throw error;
  if(editing&&!keepOld&&oldMediaUrls.length){const marker='/storage/v1/object/public/linkstory-media/',paths=oldMediaUrls.map(url=>{const at=url.indexOf(marker);return at>=0?decodeURIComponent(url.slice(at+marker.length)):null}).filter(path=>path&&path.startsWith('posts/'+state.user.id+'/'));if(paths.length){const cleanup=await sb().storage.from('linkstory-media').remove(paths);if(cleanup.error)console.warn('Mídias antigas não removidas do armazenamento:',cleanup.error)}}
  state.editingPost=null;state.removeEditingMedia=false;clearSelectedPhotos();$('composeDialog').close();$('composeForm').reset();syncComposerType('post');
  ['mediaPreview','ideaMediaPreview','videoMediaPreview','postMentionResults','ideaMentionResults'].forEach(id=>$(id).replaceChildren());$('postMention').value='';$('ideaMention').value='';$('postMentionBox').hidden=true;$('ideaMentionBox').hidden=true;$('videoDropArea').hidden=false;
  toast(editing?'Publicação atualizada!':'Publicação enviada!');const returnParams=new URLSearchParams(location.search);if(!editing&&returnParams.get('return')==='profile')window.parent.postMessage({type:'linkstory:profile-post-published'},location.origin);await loadFeed(true);
 }catch(error){console.error('FY publish:',error);const paths=uploaded.map(item=>item.path).filter(Boolean);if(paths.length)await sb().storage.from('linkstory-media').remove(paths).catch(()=>{});toast(error.message||'Não foi possível salvar.')}
 finally{button.disabled=false;button.textContent=state.editingPost?'Salvar alterações':(type==='video'?'Publicar vídeo':type==='idea'?'Publicar ideia':'Publicar');if($('videoUploadProgress'))$('videoUploadProgress').hidden=true}
}
async function toggleLike(postId,button){if(!state.user)return toast('Entre na sua conta para curtir.');const p=state.posts.find(x=>x.id===postId);if(!p)return;button.disabled=true;try{if(p.liked){const{error}=await sb().from('post_likes').delete().eq('post_id',postId).eq('user_id',state.user.id);if(error)throw error;p.liked=false;p.likes=Math.max(0,p.likes-1)}else{const{error}=await sb().from('post_likes').insert({post_id:postId,user_id:state.user.id});if(error)throw error;p.liked=true;p.likes++}const card=button.closest('.post');button.classList.toggle('liked',p.liked);button.setAttribute('aria-pressed',String(p.liked));card.querySelector('.post-stats').innerHTML='<span>'+p.likes+' curtida(s)</span><span>'+p.comments+' comentário(s)</span>'}catch(e){toast(e.message||'Não foi possível curtir.')}finally{button.disabled=false}}
async function lockCommentsBackground(){
 state.commentsScrollY=window.scrollY||window.pageYOffset||0;
 document.body.classList.add('comments-open');
 document.body.style.top='-'+state.commentsScrollY+'px';
}
function unlockCommentsBackground(){
 if(!document.body.classList.contains('comments-open'))return;
 document.body.classList.remove('comments-open');
 document.body.style.top='';
 window.scrollTo(0,state.commentsScrollY||0);
}
async function openComments(postId){
 state.activeCommentPost=postId;
 $('commentComposeAvatar').innerHTML=avatar(state.profile);
 const post=state.posts.find(x=>x.id===postId);
 const context=$('commentPostContext');
 context.replaceChildren();
 state.commentLikes={};state.activeActionComment=null;
 const box=$('commentList');box.textContent='Carregando comentários…';
 $('commentBody').value='';lockCommentsBackground();$('commentsDialog').showModal();
 try{
  const{data,error}=await sb().from('comments').select('id,body,parent_comment_id,author_id,created_at,profiles:author_id(id,display_name,username,avatar_url,verification_type)').eq('post_id',postId).order('created_at',{ascending:true});
  if(error)throw error;state.comments=data||[];
  await loadCommentLikes();renderComments();
 }catch(e){box.textContent='Não foi possível carregar os comentários. '+e.message}
}
function renderComments(){
 const box=$('commentList');box.replaceChildren();
 if(!state.comments.length){box.innerHTML='<div class="comments-empty"><strong>Comece a conversa</strong><span>Seja a primeira pessoa a comentar nesta publicação.</span></div>';return}
 const byParent=new Map();state.comments.forEach(c=>{const key=c.parent_comment_id||'root';if(!byParent.has(key))byParent.set(key,[]);byParent.get(key).push(c)});
 const build=(comment,depth=0)=>{
  const wrap=document.createElement('div');wrap.className='comment-thread'+(depth?' is-reply':'');
  const el=document.createElement('article');el.className='comment';
  const name=comment.profiles?.display_name||comment.profiles?.username||'Usuário';const badge=window.LinkStoryVerification?.html(comment.profiles?.verification_type)||'';
  const likes=state.commentLikes[comment.id]||{count:0,liked:false};
  const own=state.user?.id===comment.author_id;
  const profileUrl=comment.profiles?.id?'public-profile.html?id='+encodeURIComponent(comment.profiles.id):'public-profile.html';el.innerHTML='<a class="comment-profile-avatar" href="'+profileUrl+'" aria-label="Abrir perfil de '+esc(name)+'"><div class="comment-avatar">'+avatar(comment.profiles)+'</div></a><div class="comment-content"><div class="comment-meta"><a class="comment-profile-name" href="'+profileUrl+'"><strong>'+esc(name)+badge+'</strong></a><small>'+date(comment.created_at)+'</small></div><p>'+esc(comment.body)+'</p><div class="comment-actions-row"><button type="button" class="comment-like-button'+(likes.liked?' liked':'')+'" data-comment-like="'+esc(comment.id)+'" aria-pressed="'+String(likes.liked)+'">♥ <span>'+likes.count+'</span> Curtir</button><button type="button" class="comment-reply-button" data-reply-comment="'+esc(comment.id)+'" data-reply-name="'+esc(name)+'">Responder</button>'+(own?'<button type="button" class="comment-edit-button" data-edit-comment="'+esc(comment.id)+'">Editar</button>':'')+'</div></div>';
  wrap.appendChild(el);
  const children=byParent.get(comment.id)||[];
  if(children.length){wrap.classList.add('has-replies');const replies=document.createElement('div');replies.className='comment-replies';children.forEach(child=>replies.appendChild(build(child,depth+1)));wrap.appendChild(replies)}
  return wrap;
 };
 (byParent.get('root')||[]).forEach(c=>box.appendChild(build(c)));
 const visible=new Set();const mark=c=>{visible.add(c.id);(byParent.get(c.id)||[]).forEach(mark)};(byParent.get('root')||[]).forEach(mark);
 state.comments.filter(c=>!visible.has(c.id)).forEach(c=>box.appendChild(build(c)));
}
async function loadCommentLikes(){
 const ids=state.comments.map(c=>c.id);state.commentLikes={};
 if(!ids.length)return;
 const{data,error}=await sb().from('comment_likes').select('comment_id,user_id').in('comment_id',ids);
 if(error)throw error;
 (data||[]).forEach(row=>{const item=state.commentLikes[row.comment_id]||(state.commentLikes[row.comment_id]={count:0,liked:false});item.count++;if(row.user_id===state.user?.id)item.liked=true});
}
async function toggleCommentLike(id,button){
 if(!state.user)return toast('Entre na sua conta para curtir comentários.');
 button.disabled=true;
 try{
  const current=state.commentLikes[id]||{count:0,liked:false};
  if(current.liked){const{error}=await sb().from('comment_likes').delete().eq('comment_id',id).eq('user_id',state.user.id);if(error)throw error;current.count=Math.max(0,current.count-1);current.liked=false}
  else{const{error}=await sb().from('comment_likes').insert({comment_id:id,user_id:state.user.id});if(error&&error.code!=='23505')throw error;if(!error)current.count++;current.liked=true}
  state.commentLikes[id]=current;button.classList.toggle('liked',current.liked);button.setAttribute('aria-pressed',String(current.liked));button.innerHTML='♥ <span>'+current.count+'</span> Curtir';
 }catch(e){toast(e.message||'Não foi possível curtir o comentário.')}
 finally{button.disabled=false}
}
async function editComment(id){const comment=state.comments.find(c=>c.id===id);if(!comment||comment.author_id!==state.user?.id)return;state.editingComment=comment;$('commentEditText').value=comment.body;$('commentEditDialog').showModal();$('commentEditText').focus()}
async function saveEditedComment(e){e.preventDefault();const comment=state.editingComment;if(!comment)return;const body=$('commentEditText').value.trim();if(!body)return toast('O comentário não pode ficar vazio.');if(body===comment.body){$('commentEditDialog').close();return}const button=$('saveCommentEdit');button.disabled=true;try{const{data,error}=await sb().from('comments').update({body}).eq('id',comment.id).eq('author_id',state.user.id).select('id,body').single();if(error)throw error;comment.body=data.body;state.editingComment=null;$('commentEditDialog').close();renderComments();toast('Comentário atualizado.')}catch(error){toast(error.message||'Não foi possível editar o comentário.')}finally{button.disabled=false}}
function setReplyTarget(id,name){
 state.replyTo={id,name};const label=$('commentReplyingTo');
 label.innerHTML='Respondendo a <strong>'+esc(name)+'</strong><button type="button" id="cancelCommentReply" aria-label="Cancelar resposta">×</button>';
 label.hidden=false;$('commentBody').placeholder='Escreva sua resposta…';$('commentBody').focus();
}
function clearReplyTarget(){state.replyTo=null;const label=$('commentReplyingTo');label.hidden=true;label.replaceChildren();$('commentBody').placeholder='Escreva sua resposta…'}
async function sendComment(e){
 e.preventDefault();if(!state.user)return toast('Entre na sua conta para comentar.');
 const body=$('commentBody').value.trim();if(!body)return;
 const b=$('sendComment');b.disabled=true;b.textContent='Enviando…';
 try{
  const row={post_id:state.activeCommentPost,author_id:state.user.id,body,parent_comment_id:state.replyTo?.id||null};
  const{data,error}=await sb().from('comments').insert(row).select('id,body,parent_comment_id,created_at,profiles:author_id(id,display_name,username,avatar_url,verification_type)').single();
  if(error)throw error;
  state.comments.push(data);state.commentLikes[data.id]={count:0,liked:false};renderComments();
  $('commentBody').value='';clearReplyTarget();
  const post=state.posts.find(x=>x.id===state.activeCommentPost);
  if(post){post.comments=(post.comments||0)+1;const card=document.querySelector('.post[data-id="'+state.activeCommentPost+'"]');const stats=card?.querySelector('.post-stats');if(stats)stats.innerHTML='<span>'+post.likes+' curtida(s)</span><span>'+post.comments+' comentário(s)</span>'}
  $('commentList').scrollTop=$('commentList').scrollHeight;
  toast('Comentário publicado.');
 }catch(e){toast(e.message||'Não foi possível comentar.')}
 finally{b.disabled=false;b.textContent='Responder'}
}
async function sharePostWithFriend(postId){
 if(!state.user)return toast('Entre na sua conta para compartilhar.');
 let dialog=document.getElementById('sharePostDialog');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='sharePostDialog';
  dialog.style.cssText='width:min(440px,calc(100% - 24px));max-height:80dvh;border:1px solid #dbe5ef;border-radius:18px;padding:0;background:#fff;color:#17263a;box-shadow:0 24px 80px #10203355';
  dialog.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;padding:16px 18px;border-bottom:1px solid #e2e8f0"><strong>Enviar para um amigo</strong><button type="button" data-share-close style="border:0;background:#f1f5f9;border-radius:50%;width:32px;height:32px;font-size:20px">×</button></div><div id="shareFriendList" style="padding:14px 18px;overflow:auto;max-height:55dvh"><p>Carregando amigos…</p></div><div style="padding:12px 18px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:8px"><button type="button" data-share-close style="padding:10px 14px;border:1px solid #dbe5ef;border-radius:10px;background:#f8fafc">Cancelar</button><button type="button" id="sendSharedPost" disabled style="padding:10px 15px;border:0;border-radius:10px;background:#1769d2;color:white;font-weight:800">Enviar publicação</button></div>';
  document.body.append(dialog);dialog.querySelectorAll('[data-share-close]').forEach(b=>b.onclick=()=>dialog.close());
 }
 const list=dialog.querySelector('#shareFriendList'),send=dialog.querySelector('#sendSharedPost');list.innerHTML='<p>Carregando amigos…</p>';send.disabled=true;send.onclick=null;dialog.showModal();
 try{
  const fr=await sb().from('friendships').select('user_a,user_b').or('user_a.eq.'+state.user.id+',user_b.eq.'+state.user.id);
  if(fr.error)throw fr.error;
  const ids=[...new Set((fr.data||[]).map(x=>x.user_a===state.user.id?x.user_b:x.user_a))];
  if(!ids.length){list.innerHTML='<p style="color:#64748b;text-align:center;padding:18px 4px">Você ainda não tem amigos adicionados. Encontre pessoas na área Amigos.</p>';return}
  const pr=await sb().from('profiles').select('id,username,display_name,avatar_url').in('id',ids).order('display_name');
  if(pr.error)throw pr.error;
  list.replaceChildren();let selected=null;
  pr.data.forEach(p=>{
   const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:11px;padding:10px 4px;border-bottom:1px solid #edf1f5;cursor:pointer';
   const radio=document.createElement('input');radio.type='radio';radio.name='shareFriend';radio.value=p.id;radio.style.accentColor='#1769d2';
   const img=document.createElement('span');img.style.cssText='width:40px;height:40px;flex:none;border-radius:50%;overflow:hidden;background:#eaf3ff;display:grid;place-items:center;color:#1769d2;font-weight:800';
   if(p.avatar_url){const image=document.createElement('img');image.src=p.avatar_url;image.alt='';image.style.cssText='width:100%;height:100%;object-fit:cover';img.append(image)}else img.textContent=(p.display_name||p.username||'L').slice(0,1).toUpperCase();
   const name=document.createElement('span');name.style.cssText='font-weight:750;font-size:14px';name.textContent=p.display_name||p.username||'Pessoa';const handle=document.createElement('small');handle.style.cssText='display:block;color:#718096;font-weight:400;margin-top:3px';handle.textContent='@'+(p.username||'linkstory');name.append(handle);
   radio.onchange=()=>{selected=p.id;send.disabled=false};label.append(radio,img,name);list.append(label);
  });
  send.onclick=async()=>{if(!selected)return;send.disabled=true;send.textContent='Enviando…';try{
   const c=await sb().rpc('create_or_get_direct_conversation',{p_friend_id:selected});if(c.error)throw c.error;
   const link=location.origin+'/fy.html?post='+encodeURIComponent(postId);
   const message='📌 Publicação compartilhada no LinkStory\n'+link;
   const sent=await sb().from('messages').insert({conversation_id:c.data,sender_id:state.user.id,body:message});if(sent.error)throw sent.error;
   dialog.close();toast('Publicação enviada para seu amigo!');
  }catch(e){toast(e.message||'Não foi possível enviar.');send.disabled=false;send.textContent='Enviar publicação'}};
 }catch(e){list.innerHTML='<p style="color:#b42332">Não foi possível carregar seus amigos: '+esc(e.message)+'</p>'}
}
async function followAuthor(postId,button){const p=state.posts.find(x=>x.id===postId);if(!state.user)return location.href='login.html';if(!p||p.author_id===state.user.id)return;button.disabled=true;const following=state.followedIds.has(p.author_id);try{if(following){const{error}=await sb().from('follows').delete().eq('follower_id',state.user.id).eq('following_id',p.author_id);if(error)throw error;state.followedIds.delete(p.author_id);toast('Você deixou de seguir este criador.')}else{const{error}=await sb().from('follows').insert({follower_id:state.user.id,following_id:p.author_id});if(error&&error.code!=='23505')throw error;state.followedIds.add(p.author_id);toast('Agora você segue este criador.')}document.querySelectorAll('[data-action="follow"][data-author-id="'+p.author_id+'"]').forEach(b=>{const label=b.querySelector('.action-label');if(label)label.textContent=state.followedIds.has(p.author_id)?'Seguindo':'Seguir'});}catch(e){toast(e.message||'Não foi possível atualizar o acompanhamento.')}finally{button.disabled=false}}
function editPost(postId,card){
 const post=state.posts.find(x=>x.id===postId);if(!post||post.author_id!==state.user?.id)return toast('Você só pode editar suas próprias publicações.');
 state.editingPost=post;state.removeEditingMedia=false;$('composeForm').reset();syncComposerType(post.post_type||'post');$('composerTitle').textContent='Editar publicação';$('publishPost').textContent='Salvar alterações';
 $('postBody').value=post.post_type==='post'?(post.body||''):'';$('ideaTitle').value=post.idea_title||'';$('ideaBody').value=post.post_type==='idea'?(post.body||''):'';$('videoBody').value=post.post_type==='video'?(post.body||''):'';
 $('postMentionBox').hidden=true;$('ideaMentionBox').hidden=true;
 const preview=$(post.post_type==='idea'?'ideaMediaPreview':post.post_type==='video'?'videoMediaPreview':'mediaPreview');preview.replaceChildren();
 if(post.media_url){const wrap=document.createElement('div');wrap.className='edit-existing-media';const media=post.media_type==='video'?document.createElement('video'):document.createElement('img');media.src=post.media_url;if(media.tagName==='VIDEO'){media.controls=true;media.playsInline=true}media.alt='Mídia atual da publicação';const tools=document.createElement('div');tools.className='edit-media-tools';const label=document.createElement('span');label.textContent='Mídia atual';const remove=document.createElement('button');remove.type='button';remove.className='edit-remove-media';remove.textContent='Remover mídia';remove.addEventListener('click',()=>{state.removeEditingMedia=true;wrap.remove();toast('Mídia marcada para remoção. Salve para confirmar.')});tools.append(label,remove);wrap.append(media,tools);preview.append(wrap)}
 $('composeDialog').showModal();
}
async function archivePost(postId,card){if(!state.user)return toast('Entre na sua conta para arquivar.');if(!await showActionConfirm('Arquivar publicação','Ela sairá do feed, mas você poderá encontrá-la no seu arquivo.','Arquivar'))return;try{const{error}=await sb().from('posts').update({archived_at:new Date().toISOString()}).eq('id',postId).eq('author_id',state.user.id);if(error)throw error;state.posts=state.posts.filter(p=>p.id!==postId);state.queue=state.queue.filter(p=>p.id!==postId);card.remove();toast('Publicação arquivada.');if(!state.posts.length)await loadFeed(true)}catch(error){toast(error.message||'Não foi possível arquivar a publicação.')}}
async function deletePost(postId,card,button){if(!state.user)return toast('Entre na sua conta para excluir.');const post=state.posts.find(x=>x.id===postId);if(!post||post.author_id!==state.user.id)return toast('Você só pode excluir suas próprias publicações.');if(!await showActionConfirm('Excluir publicação','Essa ação é permanente. A publicação e a mídia associada serão removidas.','Excluir',true))return;button.disabled=true;try{const{error}=await sb().from('posts').delete().eq('id',postId).eq('author_id',state.user.id);if(error)throw error;{const marker='/storage/v1/object/public/linkstory-media/',urls=Array.isArray(post.media_urls)&&post.media_urls.length?post.media_urls:(post.media_url?[post.media_url]:[]),paths=urls.map(url=>{const at=url.indexOf(marker);return at>=0?decodeURIComponent(url.slice(at+marker.length)):null}).filter(path=>path&&path.startsWith('posts/'+state.user.id+'/'));if(paths.length){const cleanup=await sb().storage.from('linkstory-media').remove(paths);if(cleanup.error)console.warn('Mídias excluídas do feed, mas não do armazenamento:',cleanup.error)}}state.posts=state.posts.filter(x=>x.id!==postId);card.remove();toast('Publicação excluída.');if(!state.posts.length)await loadFeed(true)}catch(error){button.disabled=false;toast(error.message||'Não foi possível excluir a publicação.')}}
async function reportPost(postId){if(!state.reportsEnabled)return toast('Denúncias serão ativadas junto com a proteção do banco.');if(!state.user)return toast('Entre na sua conta para denunciar.');if(!window.LinkStoryGuard)return toast('Sistema de denúncia indisponível.');state.activeReportPost=postId;$('reportForm').reset();$('reportDialog').showModal()}
async function submitPostReport(e){e.preventDefault();const reason=$('reportForm').querySelector('input[name="reportReason"]:checked')?.value;if(!reason)return toast('Selecione um motivo.');const button=$('sendReport');button.disabled=true;try{await window.LinkStoryGuard.submitReport({target_type:'post',target_id:state.activeReportPost,reason,details:$('reportDetails').value.trim()});$('reportDialog').close();toast('Denúncia enviada para análise.')}catch(error){toast(error.message||'Não foi possível denunciar.')}finally{button.disabled=false}}
document.querySelectorAll('[data-feed]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.feed)));
$('pendingVideoQueue')?.addEventListener('click',async event=>{const button=event.target.closest('[data-pending-retry]');if(!button)return;try{const jobs=await readPendingVideos(),job=jobs.find(item=>item.id===button.dataset.pendingRetry);if(job){job.status='queued';job.progress=0;job.error='';processPendingVideo(job)}}catch(error){toast(error.message||'Não foi possível retomar o envio.')}});
function syncComposerType(type=$('postType').value){$('postType').value=type;document.querySelectorAll('[data-compose-panel]').forEach(panel=>{panel.hidden=panel.dataset.composePanel!==type});const videoInput=$('videoMedia');if(videoInput)videoInput.required=type==='video';$('composerTitle').textContent=type==='idea'?'Nova ideia':type==='video'?'Novo vídeo':'Nova publicação';$('publishPost').textContent=type==='video'?'Publicar vídeo':type==='idea'?'Publicar ideia':'Publicar';$('composerAvatar').textContent=state.profile?.display_name?.slice(0,1)||'LS';$('composerUsername').textContent=state.profile?.display_name||state.user?.email||'Sua publicação';const videoAvatar=$('videoComposerAvatar');if(videoAvatar)videoAvatar.innerHTML=state.profile?avatar(state.profile):'▶';const videoName=$('videoComposerUsername');if(videoName)videoName.textContent=state.profile?.display_name||state.user?.email||'Novo vídeo';$('videoDropArea').hidden=false}
function clearSelectedPhotos(){state.selectedPhotoUrls.forEach(url=>URL.revokeObjectURL(url));state.selectedPhotoUrls=[];state.selectedPhotos=[];const preview=$('mediaPreview');if(preview)preview.replaceChildren();$('photoPicker')?.classList.remove('has-photo');const count=$('gallerySelectionCount');if(count)count.textContent='Escolha até 10 fotos'}
function renderSelectedPhotos(){const box=$('mediaPreview');if(!box)return;state.selectedPhotoUrls.forEach(url=>URL.revokeObjectURL(url));state.selectedPhotoUrls=[];box.replaceChildren();state.selectedPhotos.forEach((file,index)=>{const url=URL.createObjectURL(file);state.selectedPhotoUrls.push(url);const item=document.createElement('div');item.className='gallery-selected-item';const img=document.createElement('img');img.src=url;img.alt='Foto selecionada '+(index+1);const remove=document.createElement('button');remove.type='button';remove.className='gallery-selected-remove';remove.dataset.removePhoto=String(index);remove.setAttribute('aria-label','Remover foto '+(index+1));remove.textContent='×';item.append(img,remove);box.append(item)});if(state.selectedPhotos.length){$('photoPicker')?.classList.add('has-photo');const add=document.createElement('button');add.type='button';add.className='gallery-add-more';add.textContent='＋ Adicionar mais fotos';box.append(add)}else $('photoPicker')?.classList.remove('has-photo');const count=$('gallerySelectionCount');if(count)count.textContent=state.selectedPhotos.length?state.selectedPhotos.length+' de 10 fotos selecionadas':'Escolha até 10 fotos';const dialog=$('composeDialog');if(dialog.dataset.profileFlow==='1'&&dialog.dataset.publishStep==='select')$('publishPost').disabled=state.selectedPhotos.length===0}
function addSelectedPhotos(files){const incoming=Array.from(files||[]);if(!incoming.length)return;const valid=incoming.filter(file=>file.type.startsWith('image/'));if(valid.length!==incoming.length)toast('Escolha somente imagens.');if(valid.some(file=>file.size>50*1024*1024)){toast('Cada foto precisa ter até 50 MB.');return}const merged=[...state.selectedPhotos];valid.forEach(file=>{if(!merged.some(old=>old.name===file.name&&old.size===file.size&&old.lastModified===file.lastModified))merged.push(file)});if(merged.length>10){toast('Você pode selecionar até 10 fotos por postagem.');return}state.selectedPhotos=merged;renderSelectedPhotos()}
function openComposerAs(type){if(!state.user)return location.href='login.html';syncComposerType(type);clearSelectedPhotos();const params=new URLSearchParams(location.search),profileFlow=params.get('return')==='profile'&&['photo','video'].includes(params.get('create'));const dialog=$('composeDialog'),next=$('publishPost');$('postMedia').value='';$('cameraMedia').value='';if(profileFlow){dialog.dataset.profileFlow='1';dialog.dataset.publishStep='select';next.type='button';next.textContent='Avançar';next.disabled=true;if(type==='video')$('videoMedia').accept='video/*';else $('postMedia').accept='image/*';next.onclick=()=>{if(dialog.dataset.publishStep==='select'){if(type==='video'&&!$('videoMedia').files?.[0])return toast('Escolha um vídeo primeiro.');if(type==='post'&&!state.selectedPhotos.length)return toast('Escolha pelo menos uma foto.');dialog.dataset.publishStep='caption';next.textContent='Compartilhar';$(type==='video'?'videoBody':'postBody').focus({preventScroll:true})}else $('composeForm').requestSubmit()};$('composerTitle').textContent=type==='video'?'Novo vídeo':'Novo post'}else{delete dialog.dataset.profileFlow;delete dialog.dataset.publishStep;next.type='submit';next.textContent='Publicar';next.disabled=false;next.onclick=null}dialog.showModal()}
$('openComposer').onclick=()=>openComposerAs('post');
$('quickPost').onclick=()=>openComposerAs('post');
$('quickIdea').onclick=()=>openComposerAs('idea');
$('quickVideo').onclick=()=>openComposerAs('video');
document.querySelectorAll('[data-pick]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.pick).click()));
document.querySelectorAll('[data-mention]').forEach(button=>button.addEventListener('click',()=>{const box=$(button.dataset.mention);box.hidden=!box.hidden;if(!box.hidden)box.querySelector('input').focus()}));
$('postMedia').onchange=()=>{addSelectedPhotos($('postMedia').files);$('postMedia').value=''};$('cameraMedia').onchange=()=>{addSelectedPhotos($('cameraMedia').files);$('cameraMedia').value=''};[['ideaMedia','ideaMediaPreview'],['videoMedia','videoMediaPreview']].forEach(([inputId,previewId])=>{$(inputId).onchange=()=>{const input=$(inputId),file=input.files?.[0],box=$(previewId);if(box.dataset.previewUrl){URL.revokeObjectURL(box.dataset.previewUrl);delete box.dataset.previewUrl}box.replaceChildren();if(!file)return;if(state.editingPost)state.removeEditingMedia=false;const url=URL.createObjectURL(file),media=file.type.startsWith('video/')?document.createElement('video'):document.createElement('img');box.dataset.previewUrl=url;media.src=url;if(media.tagName==='VIDEO'){media.controls=true;media.playsInline=true;media.muted=true;media.preload='metadata'}media.alt='Prévia da mídia selecionada';box.append(media);if(inputId==='videoMedia'){$('videoDropArea').hidden=true;const info=$('videoFileInfo');if(info)info.textContent=file.name+' · '+(file.size/1024/1024).toFixed(1)+' MB';const progress=$('videoUploadProgress');if(progress)progress.hidden=true}}});
$('mediaPreview').addEventListener('click',event=>{const remove=event.target.closest('[data-remove-photo]');if(remove){const index=Number(remove.dataset.removePhoto);if(Number.isInteger(index)){state.selectedPhotos.splice(index,1);renderSelectedPhotos()}return}if(event.target.closest('.gallery-add-more,[data-photo-change]'))$('postMedia').click()});


function attachMentionSearch(inputId,targetId,resultsId){
 const input=$(inputId),target=$(targetId),results=$(resultsId);let seq=0;
 input.addEventListener('input',async()=>{const q=input.value.trim().replace(/^@/,'');results.replaceChildren();if(q.length<2)return;const current=++seq;
  try{const{data,error}=await sb().from('profiles').select('id,username,display_name,avatar_url').ilike('username',q+'%').limit(6);if(error)throw error;if(current!==seq)return;
   (data||[]).forEach(person=>{const button=document.createElement('button');button.type='button';button.className='mention-result';const photo=person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':'<span class="mention-avatar">'+esc((person.display_name||person.username||'LS').slice(0,2).toUpperCase())+'</span>';button.innerHTML=photo+'<span><strong>'+esc(person.display_name||person.username)+'</strong><small>@'+esc(person.username)+'</small></span>';button.addEventListener('click',()=>{target.setRangeText('@'+person.username+' ',target.selectionStart,target.selectionEnd,'end');target.focus();input.value='';results.replaceChildren()});results.append(button)})
  }catch(error){console.warn('Mention search unavailable:',error)}
 });
}
attachMentionSearch('postMention','postBody','postMentionResults');
attachMentionSearch('ideaMention','ideaBody','ideaMentionResults');
attachMentionSearch('videoMention','videoBody','videoMentionResults');
$('composeForm').addEventListener('submit',publishPost);
$('commentEditForm').addEventListener('submit',saveEditedComment);
$('reportForm').addEventListener('submit',submitPostReport);
$('actionConfirmOk').addEventListener('click',()=>finishActionConfirm(true));$('actionConfirmCancel').addEventListener('click',()=>finishActionConfirm(false));$('actionConfirmDialog').addEventListener('cancel',e=>{e.preventDefault();finishActionConfirm(false)});
$('commentForm').addEventListener('submit',sendComment);
$('commentsDialog').addEventListener('close',()=>{clearReplyTarget();unlockCommentsBackground()});
$('commentsDialog').addEventListener('click',e=>{if(e.target===$('commentsDialog'))$('commentsDialog').close()});
if(window.visualViewport){const syncCommentViewport=()=>{const vv=window.visualViewport;document.documentElement.style.setProperty('--ls-visual-height',vv.height+'px');document.documentElement.style.setProperty('--ls-visual-top',vv.offsetTop+'px')};window.visualViewport.addEventListener('resize',syncCommentViewport);window.visualViewport.addEventListener('scroll',syncCommentViewport);syncCommentViewport()}

$('commentList').addEventListener('click',e=>{
 const like=e.target.closest('[data-comment-like]');if(like)return toggleCommentLike(like.dataset.commentLike,like);
 const edit=e.target.closest('[data-edit-comment]');if(edit)return editComment(edit.dataset.editComment);
 const reply=e.target.closest('[data-reply-comment]');if(reply)setReplyTarget(reply.dataset.replyComment,reply.dataset.replyName);
});
$('commentReplyingTo').addEventListener('click',e=>{if(e.target.closest('#cancelCommentReply'))clearReplyTarget()});

document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('loadMore').onclick=()=>loadFeed(false);
$('commentPostContext').addEventListener('click',e=>{
 const expand=e.target.closest('[data-expand-post]');
 if(!expand)return;
 const body=expand.previousElementSibling;
 if(!body?.classList.contains('post-body'))return;
 const expanded=body.classList.toggle('is-expanded');
 body.classList.toggle('is-collapsed',!expanded);
 expand.textContent=expanded?'Mostrar menos':'Ler tudo';
 expand.setAttribute('aria-expanded',String(expanded));
});
$('feedList').addEventListener('click',async e=>{
 if(!e.target.closest('.post-menu-wrap'))document.querySelectorAll('.post-menu').forEach(m=>m.hidden=true);
 const profileLink=e.target.closest('a.profile-avatar-link,a.profile-name-link');if(profileLink){e.preventDefault();window.location.assign(profileLink.href);return}
 const videoButton=e.target.closest('[data-video-action]');if(videoButton){e.preventDefault();e.stopPropagation();const video=videoButton.closest('.feed-video-shell')?.querySelector('video');if(!video)return;video.closest('.feed-video-shell').classList.add('controls-visible');if(videoButton.dataset.videoAction==='toggle'){if(video.paused){video.dataset.userPaused='false';video.play().catch(()=>{});scheduleFeedVideoControls(video)}else{video.dataset.userPaused='true';video.pause()}}else if(videoButton.dataset.videoAction==='back'){video.currentTime=Math.max(0,video.currentTime-10);scheduleFeedVideoControls(video)}else if(videoButton.dataset.videoAction==='forward'){video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10);scheduleFeedVideoControls(video)}else if(videoButton.dataset.videoAction==='mute'){video.muted=!video.muted;syncFeedVideoControls(video);if(!video.paused){const shell=video.closest('.feed-video-shell');clearTimeout(shell?._controlsTimer);if(shell)shell.classList.remove('controls-visible')}}return}
 const expand=e.target.closest('[data-expand-post]');
 if(expand){const card=expand.closest('.post'),body=card?.querySelector('.post-body');if(!body)return;const expanded=body.classList.toggle('is-expanded');body.classList.toggle('is-collapsed',!expanded);expand.textContent=expanded?'Mostrar menos':'Ler tudo';expand.setAttribute('aria-expanded',String(expanded));return}
 const b=e.target.closest('[data-action]');if(!b)return;const card=b.closest('.post'),id=card?.dataset.id;if(!id)return;
 if(b.dataset.action==='menu'){const menu=card.querySelector('.post-menu');const opening=menu.hidden;document.querySelectorAll('.post-menu').forEach(m=>m.hidden=true);menu.hidden=!opening;b.setAttribute('aria-expanded',String(opening));return}
 switch(b.dataset.action){case'like':return toggleLike(id,b);case'comment':return openComments(id);case'share':return sharePostWithFriend(id);case'follow':return followAuthor(id,b);case'edit':card.querySelector('.post-menu').hidden=true;return editPost(id,card);case'archive':card.querySelector('.post-menu').hidden=true;return archivePost(id,card);case'delete':card.querySelector('.post-menu').hidden=true;return deletePost(id,card,b);case'report':return reportPost(id)}
});
init().then(()=>{const params=new URLSearchParams(location.search);const sharedPost=params.get('post');if(sharedPost)openSharedPost(sharedPost)});
})();