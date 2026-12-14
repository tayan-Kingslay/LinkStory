/* LinkStory · painel administrativo dos selos de verificação.
   A interface só aparece quando o RPC protegido confirma privilégio de administrador. */
(()=>{'use strict';
 const db=window.linkstorySupabase;
 const security=document.getElementById('seguranca');
 if(!db||!security)return;
 const card=document.createElement('article');
 card.className='card ls-verification-admin';
 card.hidden=true;
 card.innerHTML='<div class="card-head"><h2>Controle de verificação</h2><p>Gerencie os selos de qualquer perfil. Toda alteração é validada no servidor e registrada no histórico.</p></div><section class="ls-va-section"><h3>Solicitações pendentes</h3><div class="ls-va-queue" aria-live="polite">Carregando solicitações…</div></section><section class="ls-va-section"><h3>Gerenciar um perfil</h3><label class="ls-va-label" for="lsVaSearch">Nome, @usuário ou K-Code</label><div class="ls-va-search"><input id="lsVaSearch" type="search" maxlength="100" placeholder="nome, @usuario ou K-Code"><button type="button" id="lsVaFind">Buscar</button></div><div class="ls-va-results" aria-live="polite"></div><p class="ls-va-status" role="status" aria-live="polite"></p></section>';
 const style=document.createElement('style');
 style.textContent='.ls-verification-admin{margin-top:18px!important}.ls-va-section{padding-top:16px;margin-top:16px;border-top:1px solid var(--line,#e4eaf2)}.ls-va-section h3{margin:0 0 12px;font-size:14px}.ls-va-label{display:block;margin:8px 0 6px;font-size:12px;font-weight:800}.ls-va-search{display:flex;gap:8px}.ls-va-search input{min-width:0;flex:1;border:1px solid var(--line,#dce5ef);border-radius:11px;padding:11px;font:inherit}.ls-va-search button,.ls-va-action{min-height:42px;border:0;border-radius:11px;padding:0 13px;background:#176bd8;color:#fff;font-weight:800}.ls-va-queue,.ls-va-results{display:grid;gap:9px}.ls-va-item{padding:12px;border:1px solid var(--line,#e4eaf2);border-radius:13px;background:var(--panel,#fff)}.ls-va-item strong,.ls-va-item small{display:block;overflow-wrap:anywhere}.ls-va-item small{margin-top:4px;color:var(--muted,#788ba4);font-size:11px;line-height:1.45}.ls-va-item p{margin:8px 0;font-size:12px;line-height:1.5}.ls-va-item select,.ls-va-item textarea{width:100%;margin-top:8px;border:1px solid var(--line,#dce5ef);border-radius:9px;padding:9px;background:var(--panel,#fff);color:inherit;font:inherit}.ls-va-item textarea{min-height:58px;resize:vertical}.ls-va-buttons{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.ls-va-action.secondary{background:transparent;color:var(--text,#26384d);border:1px solid var(--line,#dce5ef)}.ls-va-action.danger{background:#b93449}.ls-va-status{min-height:18px;margin:8px 0 0;color:var(--muted,#788ba4);font-size:12px}html[data-ls-theme="dark"] .ls-va-item{background:#17283c;border-color:#354b64}html[data-ls-theme="dark"] .ls-va-search input,html[data-ls-theme="dark"] .ls-va-item select,html[data-ls-theme="dark"] .ls-va-item textarea{background:#142236;border-color:#3a5069;color:#edf4fc}';
 document.head.append(style);security.append(card);
 const queue=card.querySelector('.ls-va-queue'),results=card.querySelector('.ls-va-results'),status=card.querySelector('.ls-va-status');
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 function action(label,fn,kind=''){const b=el('button','ls-va-action '+kind,label);b.type='button';b.addEventListener('click',fn);return b}
 async function refreshQueue(){
  queue.replaceChildren(el('small','', 'Atualizando…'));
  const {data,error}=await db.rpc('linkstory_verification_queue',{p_status:'pending'});
  if(error){queue.textContent='Não foi possível consultar a fila.';return}
  queue.replaceChildren();
  if(!data?.length){queue.append(el('div','ls-va-item','Nenhuma solicitação pendente.'));return}
  data.forEach(req=>{
   const item=el('article','ls-va-item');
   item.append(el('strong','',(req.display_name||req.username||'Usuário')+' · @'+(req.username||'sem usuário')));
   item.append(el('small','', 'Seguidores na solicitação: '+req.follower_count+' · Agora: '+req.current_followers+' · '+new Date(req.created_at).toLocaleString('pt-BR')));
   if(req.note)item.append(el('p','',req.note));
   const note=el('textarea');note.maxLength=1000;note.placeholder='Observação administrativa (opcional)';
   const buttons=el('div','ls-va-buttons');
   buttons.append(action('Aprovar',async()=>review(req.id,true,note.value)));
   buttons.append(action('Rejeitar',async()=>review(req.id,false,note.value),'secondary'));
   item.append(note,buttons);queue.append(item);
  });
 }
 async function review(id,approve,note){
  status.textContent=approve?'Aprovando…':'Rejeitando…';
  const {error}=await db.rpc('linkstory_review_verification',{p_request_id:id,p_approve:approve,p_admin_note:note||null});
  if(error){status.textContent=error.message||'Não foi possível concluir.';return}
  status.textContent=approve?'Selo de influenciador concedido.':'Solicitação rejeitada.';
  await refreshQueue();
 }
 async function findProfiles(){
  const q=card.querySelector('#lsVaSearch').value.trim();
  if(q.length<2){status.textContent='Digite pelo menos 2 caracteres.';return}
  results.replaceChildren(el('small','','Buscando perfil…'));status.textContent='';
  const {data,error}=await db.rpc('linkstory_admin_lookup_profile',{p_query:q});
  if(error){results.replaceChildren();status.textContent=error.message||'Busca indisponível.';return}
  results.replaceChildren();
  if(!data?.length){results.append(el('div','ls-va-item','Nenhum perfil encontrado.'));return}
  data.forEach(profile=>{
   const item=el('article','ls-va-item');
   item.append(el('strong','',(profile.display_name||profile.username||'Usuário')+' · @'+(profile.username||'sem usuário')));
   item.append(el('small','',(profile.k_code||'Sem K-Code')+' · '+profile.followers+' seguidores · Selo atual: '+(profile.verification_type||'nenhum')));
   const select=el('select');select.setAttribute('aria-label','Selo para '+(profile.username||'perfil'));
   [['','Sem selo'],['influencer','Influenciador verificado'],['kairox','Membro oficial Kairox']].forEach(([value,label])=>{const option=el('option','',label);option.value=value;select.append(option)});
   select.value=profile.verification_type||'';
   const note=el('textarea');note.maxLength=1000;note.placeholder='Motivo da alteração (opcional)';
   const buttons=el('div','ls-va-buttons');
   buttons.append(action('Salvar selo',async()=>{
    status.textContent='Salvando…';
    const {error}=await db.rpc('linkstory_set_verification',{p_user_id:profile.id,p_type:select.value||null,p_note:note.value||null});
    if(error){status.textContent=error.message||'Não foi possível alterar o selo.';return}
    status.textContent=select.value?'Selo atualizado com sucesso.':'Selo removido com sucesso.';
    await findProfiles();
   }));
   buttons.append(action('Remover selo',async()=>{
    select.value='';status.textContent='Removendo…';
    const {error}=await db.rpc('linkstory_set_verification',{p_user_id:profile.id,p_type:null,p_note:note.value||'Remoção administrativa'});
    if(error){status.textContent=error.message||'Não foi possível remover.';return}
    status.textContent='Selo removido com sucesso.';await findProfiles();
   },'danger'));
   item.append(select,note,buttons);results.append(item);
  });
 }
 card.querySelector('#lsVaFind').addEventListener('click',findProfiles);
 card.querySelector('#lsVaSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();findProfiles()}});
 (async()=>{
  const {error}=await db.rpc('linkstory_verification_queue',{p_status:'pending'});
  if(error){card.remove();style.remove();return}
  card.hidden=false;await refreshQueue();
 })();
})();