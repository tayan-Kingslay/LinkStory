(()=> {
  const style=document.createElement('style');
  style.id='ls-unread-badges-style';
  style.textContent=`
    .ls-unread-badge{position:absolute!important;z-index:8;top:1px;right:1px;min-width:17px;height:17px;padding:0 4px;border:2px solid #fff;border-radius:999px;background:#ed3038;color:#fff!important;display:inline-flex;align-items:center;justify-content:center;font:800 9px/1 Arial,sans-serif;box-shadow:0 2px 6px rgba(140,20,30,.25);pointer-events:none}
    #lsBottomNav .ls-unread-badge{top:3px;right:calc(50% - 21px);min-width:16px;height:16px;font-size:9px}
    .ls-menu-links a .ls-unread-badge{position:static!important;margin-left:auto;flex:0 0 auto}
    html[data-ls-theme="dark"] .ls-unread-badge{border-color:#18202b}
  `;
  if(!document.getElementById(style.id))document.head.appendChild(style);
  const badge=(anchor,key,count)=>{
    if(!anchor)return;
    if(!anchor.classList.contains('ls-menu-links'))anchor.style.position='relative';
    let el=anchor.querySelector(':scope > .ls-unread-badge');
    if(!count){el?.remove();return}
    if(!el){el=document.createElement('span');el.className='ls-unread-badge';el.setAttribute('aria-hidden','true');anchor.appendChild(el)}
    el.textContent=count>99?'99+':String(count);
    anchor.setAttribute('aria-label',(key==='messages'?'Mensagens':'Notificações')+': '+count+' não lida(s)');
  };
  const update=async()=>{
    const db=window.linkstorySupabase;
    if(!db)return;
    const session=await db.auth.getSession();
    const user=session.data?.session?.user;
    if(!user)return;
    const [notices,members]=await Promise.all([
      db.from('notifications').select('id,read_at').is('read_at',null).limit(100),
      db.from('conversation_members').select('conversation_id').eq('user_id',user.id)
    ]);
    const notificationCount=notices.error?0:(notices.data||[]).length;
    const ids=[...new Set((members.data||[]).map(x=>x.conversation_id))];
    let messageCount=0;
    if(ids.length){
      const result=await db.from('messages').select('conversation_id,sender_id,created_at').in('conversation_id',ids).neq('sender_id',user.id).order('created_at',{ascending:false}).limit(500);
      if(!result.error){
        const latest={};
        for(const m of result.data||[])if(!latest[m.conversation_id])latest[m.conversation_id]=m;
        for(const [id,m] of Object.entries(latest)){
          const seen=localStorage.getItem('ls-chat-seen:'+user.id+':'+id);
          if(!seen||new Date(m.created_at).getTime()>new Date(seen).getTime())messageCount++;
        }
      }
    }
    const notificationTargets=[
      document.getElementById('lsNotificationShortcut'),
      ...document.querySelectorAll('a[href="notifications.html"],a[href$="/notifications.html"]')
    ];
    [...new Set(notificationTargets)].forEach(a=>badge(a,'notifications',notificationCount));
    const messageTargets=[
      ...document.querySelectorAll('#lsBottomNav a[href="messages.html"],a[href="messages.html"]')
    ];
    [...new Set(messageTargets)].forEach(a=>badge(a,'messages',messageCount));
  };
  let busy=false;
  const run=async()=>{if(busy||document.visibilityState==='hidden')return;busy=true;try{await update()}catch(e){/* indicadores não devem interromper a navegação */}finally{busy=false}};
  run();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')run()});
  window.addEventListener('focus',run);
  window.setInterval(run,30000);
})();