(() => {
  const style=document.createElement('style');
  style.textContent='.psm-required-star{color:#b51926!important;font-weight:750;margin-right:.35em}.psm-required-content{display:inline}.psm-required-content:has(>.psm-required-star:not([hidden])){color:#b51926}';
  document.head.append(style);
  function mark(host,enabled=true){
    if(!host)return;
    const existing=host.querySelector(':scope > .psm-required-star,:scope > .psm-required-content > .psm-required-star');
    if(existing){existing.hidden=!enabled;return;}
    if(!enabled)return;
    const star=document.createElement('span');
    star.className='psm-required-star';
    star.textContent='*';
    star.setAttribute('role','img');
    star.setAttribute('aria-label','必填');
    const texts=[...host.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE&&node.textContent.trim());
    if(host.matches('label')&&texts.length){
      const content=document.createElement('span');
      content.className='psm-required-content';
      host.insertBefore(content,texts[0]);
      content.append(star,...texts);
    }else host.prepend(star);
  }
  function scan(){
    document.querySelectorAll('[data-psm-required]').forEach(host=>mark(host,host.dataset.psmRequired!=='false'));
    for(const button of document.querySelectorAll('.risk-card-page #detail .risk-work-form button:is([type=submit]:not([value=return]),[data-cloud],[data-read-cloud])')){
      button.classList.add('risk-required-action');
      mark(button);
    }
    for(const field of document.querySelectorAll('input[required],select[required],textarea[required]')){
      if(field.disabled)continue;
      mark(field.labels?.[0]||field.closest('li,td'));
    }
    for(const box of document.querySelectorAll('.meeting-editor input[name=closed]')){
      mark(box.closest('tr')?.querySelector('input[name^=result-]')?.closest('td'),box.checked);
    }
  }
  let scheduled=false;
  const schedule=()=>{
    if(scheduled)return;
    scheduled=true;
    queueMicrotask(()=>{scheduled=false;scan();});
  };
  document.addEventListener('change',schedule);
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-psm-required','required','disabled']});
  scan();
})();

{
  const navigation = document.createElement("script");
  navigation.src = "preview-navigation.js";
  document.head.append(navigation);
}

