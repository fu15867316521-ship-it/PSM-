(() => {
  const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const itemUrl = id => PSMCloud.base+'/library.html#record='+encodeURIComponent(id);
  function extraction(picker, records, getRecord, attach, back){
    picker.innerHTML='<div class="meeting-toolbar"><h3>从公开数据库提取资料</h3><button type="button" data-back>返回审批</button></div>'+
      '<form><label>搜索资料 <input name="q" type="search" placeholder="输入关键词"></label> <button type="submit">查询</button></form>'+
      (records.length?'<p><label>关联到费用事项 <select data-expense-target>'+records.map(r=>'<option value="'+escape(r.id)+'">'+escape(r.name)+'</option>').join('')+'</select></label></p>':'')+
      '<p role="status"></p><div data-results></div><div data-pagination></div>';
    const query=picker.querySelector('form'),status=picker.querySelector('[role=status]'),results=picker.querySelector('[data-results]'),pagination=picker.querySelector('[data-pagination]');
    picker.querySelector('[data-back]').onclick=back;
    let page=1, request=0;
    async function load(){
      const token=++request;
      results.replaceChildren();
      pagination.replaceChildren();
      status.textContent='正在查询公开数据库…';
      try{
        const params=new URLSearchParams({q:String(new FormData(query).get('q')).trim(),page});
        const response=await PSMCloud.request('submissions?'+params);
        if(token!==request)return;
        status.textContent=response.records.length?'共 '+response.total+' 条资料。':'未找到匹配的资料。';
        results.innerHTML=response.records.map((r,i)=>'<div class="expense-library-row"><strong>'+escape(r.note||r.object||'资料')+'</strong> <span>'+escape([r.module,r.step].filter(Boolean).join(' / '))+'</span> <button type="button" data-result="'+i+'">查看资料</button><div></div></div>').join('');
        results.querySelectorAll('[data-result]').forEach(button=>button.onclick=async()=>{
          const summary=response.records[Number(button.dataset.result)], details=button.nextElementSibling;
          button.disabled=true;
          try{
            const record=await PSMCloud.request('submissions/'+encodeURIComponent(summary.id));
            const title=summary.note||record.object||'数据库资料';
            const items=[{recordId:record.id,title,url:itemUrl(record.id)},...record.files.map(file=>({
              recordId:record.id,fileId:file.id,title:file.name,url:PSMCloud.base+'/api/submissions/'+encodeURIComponent(record.id)+'/files/'+encodeURIComponent(file.id)
            }))];
            details.innerHTML=items.map((item,i)=>'<p><a href="'+escape(item.url)+'" target="_blank" rel="noopener">'+escape(i?item.title:'打开数据库原表及资料')+'</a>'+
              (records.length?' <button type="button" data-attach="'+i+'">引用到费用事项</button>':'')+'</p>').join('');
            details.querySelectorAll('[data-attach]').forEach(b=>b.onclick=()=>{
              try{
                const target=getRecord(picker.querySelector('[data-expense-target]').value);
                if(!target||target.step>=5)throw Error('该事项已归档或不存在。');
                attach(target,items[Number(b.dataset.attach)]);
                status.textContent='已引用到「'+target.name+'」。';
              }catch(e){status.textContent=e.message;}
            });
          }catch(e){status.textContent=e.message;}
          finally{button.disabled=false;}
        });
        for(const [label,target,enabled] of [['上一页',page-1,page>1],['下一页',page+1,page*25<response.total]]){
          if(!enabled)continue;
          const b=document.createElement('button');b.type='button';b.textContent=label;
          b.onclick=()=>{page=target;load();};pagination.append(b);
        }
      }catch(e){if(token===request)status.textContent=e.message;}
    }
    query.onsubmit=event=>{event.preventDefault();page=1;load();};
    load();
  }

  async function archive(record,form,progress){
    const entries=await PSMCloud.catalog();
    const entry=entries.find(e=>e.materialPage===MATERIAL_PAGE&&e.group===4&&e.objectIndex===0&&e.node===4);
    if(!entry)throw Error('在公开数据库里找不到费用归档位置。');
    const notes=['费用事项：'+record.name];
    const stages=['费用计划','申请','审批','历史提取'];
    stages.forEach((name,i)=>{
      const answers=record.saved?.[i]?.answers?.filter(Boolean);
      if(answers?.length)notes.push(name+'：'+answers.join(' / '));
    });
    for(const ref of record.databaseRefs||[])notes.push('引用资料：'+ref.title+'\n'+ref.url);
    const files=[...form.querySelectorAll('input[type=file]')].flatMap(input=>[...input.files]);
    const snapshot=[{kind:'paragraph',text:notes.join('\n')},...PSMCloud.snapshot(form.querySelector('.word-stage-content'))];
    const fingerprint=JSON.stringify([snapshot, files.map(f=>[f.name,f.size,f.lastModified])]);
    const key='psm-expense-cloud-draft:'+record.id;
    let draft=JSON.parse(localStorage.getItem(key)||'null');
    if(draft?.fingerprint!==fingerprint){
      draft={fingerprint,createdAt:Date.now(),cloudRequest:{clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()}};
      localStorage.setItem(key,JSON.stringify(draft));
    }
    const cloudId=await PSMCloud.upload({
      id:draft.cloudRequest.clientKey,objectKey:JSON.stringify([MATERIAL_PAGE,4,0]),node:4,createdAt:draft.createdAt,
      note:('费用归档：'+record.name).slice(0,500),snapshot,cloudRequest:draft.cloudRequest,
      strictWordVersion:2,sourceItems:WORD_STEPS[4][0][4].map(x=>x.id),
      files:files.map(file=>({name:file.name,size:file.size,type:file.type,blob:file}))
    },entry,progress);
    return cloudId;
  }

  window.psmExpenseCloud={extraction,archive,itemUrl};
})();
