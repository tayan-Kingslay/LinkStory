(function(){
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).catch(function(error){
      console.warn('LinkStory: não foi possível ativar o modo instalável.', error);
    });
  });
})();
