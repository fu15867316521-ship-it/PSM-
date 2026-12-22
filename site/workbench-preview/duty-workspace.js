(() => {
  const group=6;
  const key='psm-leadership-process-v1:'+group;
  const kinds=['领导带班','领导值班'];
  const stages=['草稿','待审核','待审批','待签订发布','已签订发布','已提交考核'];
  const fileLabels={policy:'领导干部带班管理制度',signed:'领导带班值班记录',assessment:'领导带班值班考核记录',inspection:'深入基层检查记录'};
  const [logTable,assessmentTable]=WORD_STEPS[group][0][4];
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const write=rows=>localStorage.setItem(key,JSON.stringify(rows));
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const home=document.createElement('section');
  home.id='duty-workspace';
  document.querySelector('#flows').after(home);
  const detail=document.querySelector('#detail'),dialog=document.querySelector('#dialog');
  const originalStep=window.step;
  const style=document.createElement('style');
  style.textContent='#duty-workspace{max-width:900px;margin:0 auto 24px;padding:16px;border:1px solid #d7e4f3;border-radius:9px;background:#fff;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#duty-workspace[hidden]{display:none}#duty-workspace .commitment-role-actions{flex-wrap:wrap;gap:7px}#duty-workspace button{font:inherit;padding:6px 12px;border:1px solid #b8cde6;border-radius:6px;color:#24558a;background:#f5f9ff;cursor:pointer}#duty-workspace .commitment-primary{background:#235fa8;color:#fff}#detail .duty-tables{overflow:auto}#detail .duty-controls{margin-top:12px}#detail .duty-controls input[type=file]{width:100%}@media(max-width:560px){#duty-workspace{grid-template-columns:1fr}}';
  document.head.append(style);

  function render(){
    home.hidden=indicator!==group;
    if(home.hidden)return;
    home.innerHTML=kinds.map((kind,i)=>'<section class="commitment-role-card"><h3>'+kind+'</h3><div class="commitment-role-actions">'+
      ['编制','审核','审批','监督管理'].map((view,j)=>'<button type="button" '+(j===0?'class="commitment-primary" ':'')+'data-duty-kind="'+i+'" data-duty-view="'+view+'">'+view+'</button>').join('')+'</div></section>').join('');
  }
  const allowed=(record,view)=>({编制:record.step===0,审核:record.step===1,审批:record.step>=2,监督管理:record.step>=4})[view];
  function list(kind,view){
    const records=read().filter(record=>record.kind===kind&&allowed(record,view));
    show(kind+' · '+view,'<section class="meeting-editor duty-controls"><div class="meeting-actions">'+
      (view==='编制'?'<button type="button" data-draft>新建编制</button>':'')+
      (view==='监督管理'?'<button type="button" data-output-original>输出结果</button>':'')+
      '</div>'+(records.length?'<div class="meeting-scroll"><table><thead><tr><th>记录</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
      records.map(record=>'<tr><td>'+esc(record.name)+'</td><td>'+esc(record.step===0&&record.returned?'已退回':stages[record.step])+'</td><td><button type="button" data-duty-open="'+esc(record.id)+'">'+
        ({编制:'编辑记录',审核:'办理审核',审批:record.step===2?'办理审批':'查看审批详情',监督管理:'查看监督管理'}[view])+'</button></td></tr>').join('')+'</tbody></table></div>':'<p>暂无对应记录。</p>')+'</section>');
    detail.querySelector('[data-draft]')?.addEventListener('click',()=>open(kind,'编制'));
    detail.querySelector('[data-output-original]')?.addEventListener('click',()=>output(0));
    detail.querySelectorAll('[data-duty-open]').forEach(button=>button.onclick=()=>{
      const record=read().find(row=>row.id===button.dataset.dutyOpen&&row.kind===kind);
      if(record&&allowed(record,view))open(kind,view,record);else list(kind,view);
    });
  }

  function populate(table,values,editable){
    const fields=[];
    for(const cell of table.querySelectorAll('[data-word-edit]')){
      const key=cell.dataset.wordEdit;
      const blank=cell.matches('td')&&!(cell.dataset.originalText??cell.textContent).trim();
      if(blank){
        fields.push(cell);
        if(Object.hasOwn(values||{},key))cell.textContent=values[key];
      }
      if(!blank||!editable){
        cell.removeAttribute('contenteditable');
        cell.removeAttribute('tabindex');
        cell.removeAttribute('role');
      }
    }
    return ()=>Object.fromEntries(fields.map(cell=>[cell.dataset.wordEdit,cell.innerText]));
  }

  async function submitOutput(record,host,progress){
    const cloud=window.PSMCloud;
    const entries=await cloud.catalog();
    const entry=entries.find(row=>row.materialPage===MATERIAL_PAGE&&row.group===group&&row.objectIndex===0&&row.node===4);
    if(!entry)throw Error('输出库里找不到原有监督管理的提交入口。');
    const files=await Promise.all(['assessment','inspection'].flatMap(key=>(record.materials?.[key]||[]).map(async meta=>{
      const blob=await window.psmRuleForms.readFile(meta);
      if(!blob)throw Error('无法读取已保存的附件 '+meta.name+'。');
      return {name:meta.name,size:blob.size,type:blob.type,blob};
    })));
    const snapshot=cloud.snapshot(host);
    const draftKey='psm-duty-output:'+record.id;
    const fingerprint=JSON.stringify([snapshot,files.map(file=>[file.name,file.blob.lastModified,file.size])]);
    let draft=JSON.parse(localStorage.getItem(draftKey)||'null');
    if(draft?.fingerprint!==fingerprint){
      draft={fingerprint,createdAt:Date.now(),cloudRequest:{clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()}};
      localStorage.setItem(draftKey,JSON.stringify(draft));
    }
    return cloud.upload({
      id:draft.cloudRequest.clientKey,objectKey:JSON.stringify([MATERIAL_PAGE,group,0]),node:4,
      createdAt:draft.createdAt,cloudRequest:draft.cloudRequest,snapshot,strictWordVersion:2,
      sourceItems:[logTable.id,assessmentTable.id], note:record.name,files
    },entry,progress);
  }

  function open(kind,view,record){
    const stage=record?.step??0, compile=view==='编制', supervise=view==='监督管理';
    const approval=view==='审批'&&stage===2, publish=view==='审批'&&stage===3;
    const originalIndex=compile?0:view==='审核'?1:approval?2:supervise?4:3;
    const writable=supervise&&stage===4;
    window.psmScopedProcess=true;
    try{originalStep(0,originalIndex);}finally{window.psmScopedProcess=false;}
    document.querySelector('#dialogtitle').textContent=kind+' · '+(publish?'签订发布':view);
    detail.querySelectorAll('.leadership-work').forEach(node=>node.remove());
    const original=detail.querySelector('#material-form');
    original.querySelector('.material-section').hidden=true;
    const tables=original.querySelector('.word-stage-content');
    tables.classList.add('duty-tables');
    tables.innerHTML=(compile?WORD_STEPS[group][0][0].map(wordItemHtml).join(''):'')+
      wordItemHtml(logTable)+(supervise?wordItemHtml(assessmentTable):'');
    const readLog=populate(tables.querySelector('[data-source-item="'+logTable.id+'"]'),record?.log,compile);
    const readAssessment=supervise?populate(tables.querySelector('[data-source-item="'+assessmentTable.id+'"]'),record?.assessment,writable):()=>record?.assessment;
    const controls=document.createElement('form');
    controls.className='meeting-editor duty-controls';
    const fileFields=compile?['policy']:publish?['signed']:writable?['assessment','inspection']:[];
    const documents=Object.entries(record?.materials||{}).flatMap(([type,files])=>files.map(file=>({type,file})));
    const gallery=documents.length?'<ul>'+documents.map(({type,file},i)=>'<li>'+esc(fileLabels[type])+' <button type="button" data-duty-download="'+i+'">下载 '+esc(file.name)+'</button></li>').join('')+'</ul>':'';
    const actions=compile?[['save','保存'],['review','提交审核']]:view==='审核'?[['reviewed','审核通过'],['return','退回修改']]:
      approval?[['approved','审批通过'],['return','退回修改']]:publish?[['publish','签订发布']]:writable?[['saveAssessment','保存'],['submit','提交']]:[];
    const summary=document.createElement('section');
    summary.className='meeting-editor duty-controls';
    summary.innerHTML=(record?'<h3>'+esc(record.name)+'</h3>':'')+
      (view==='审批'||supervise?'<p>审核结果：审核通过</p>':'')+
      (compile&&record?.returned?'<p>已由'+esc(record.returned)+'退回，原表内容和材料已保留。</p>':'')+
      (publish?'<p>按照已有材料完成签订后，在此登记发布。</p>':'')+gallery+
      (record?.cloudId?'<p><a href="'+esc(PSMCloud.base+'/library.html#record='+encodeURIComponent(record.cloudId))+'" target="_blank" rel="noopener">查看输出库提交</a></p>':'');
    detail.prepend(summary);
    controls.innerHTML=fileFields.map(type=>'<label '+(type==='inspection'?'':'data-psm-required')+'>'+fileLabels[type]+'<input type="file" name="'+type+'" multiple></label>').join('')+
      '<div class="meeting-actions">'+actions.map(([value,label],i)=>'<button type="submit" value="'+value+'" '+(i===0?'class="meeting-primary"':'')+'>'+label+'</button>').join('')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p>';
    original.after(controls);
    controls.querySelector('[data-back]').onclick=()=>list(kind,view);
    const status=controls.querySelector('[role=status]');
    summary.querySelectorAll('[data-duty-download]').forEach(button=>button.onclick=()=>{
      window.psmRuleForms.download(documents[Number(button.dataset.dutyDownload)].file).catch(()=>{status.textContent='无法读取附件。';});
    });

    controls.onsubmit=async event=>{
      event.preventDefault();
      const action=event.submitter?.value;
      if(!actions.some(([value])=>value===action))return;
      const submitters=[...controls.querySelectorAll('button[type=submit]')];
      submitters.forEach(button=>button.disabled=true);
      try{
        const input=new FormData(controls);
        const newMaterials=await Promise.all(fileFields.map(async type=>[type,await Promise.all(
          input.getAll(type).filter(file=>file.name).map(file=>window.psmRuleForms.saveFile(crypto.randomUUID(),file))
        )]));
        const records=read(), current=record&&records.find(row=>row.id===record.id&&row.kind===kind);
        if(record&&(!current||current.step!==stage||current.revision!==record.revision))throw Error('记录已更新，请返回列表重新打开。');
        const step={save:0,review:1,reviewed:2,approved:3,return:0,publish:4,saveAssessment:4,submit:4}[action];
        const materials={...current?.materials};
        for(const [type,files] of newMaterials)if(files.length)materials[type]=files;
        const next={...current,id:current?.id||crypto.randomUUID(),kind,name:current?.name||kind+' '+new Date().toLocaleString('zh-CN'),
          step,revision:crypto.randomUUID(),log:readLog(),assessment:readAssessment(),materials,
          returned:action==='return'?view:action==='save'?current?.returned:undefined};
        const replace=(rows,value)=>rows.some(row=>row.id===value.id)?rows.map(row=>row.id===value.id?value:row):rows.concat(value);
        write(replace(records,next));
        if(action==='submit'){
          try{
            next.cloudId=await submitOutput(next,tables,text=>status.textContent=text);
            next.step=5;
            const latest=read();
            if(latest.find(row=>row.id===next.id)?.revision!==next.revision)throw Error('输出库已收到本次提交，但本机记录已变更。');
            write(replace(latest,next));
          }catch(e){
            record=next;
            status.textContent='本机内容已保存。'+e.message;
            return;
          }
        }
        if(!dialog.open||!controls.isConnected)return;
        if(action==='approved')open(kind,'审批',next);
        else if(['save','saveAssessment','submit'].includes(action)){
          open(kind,view,next);
          detail.querySelector('.duty-controls [role=status]').textContent=action==='submit'?'已提交到输出库。':'已保存。';
        }else list(kind,view);
      }catch(e){status.textContent=e.message||'保存失败，请重试。';}
      finally{submitters.forEach(button=>button.disabled=false);}
    };
  }
  home.onclick=event=>{
    const button=event.target.closest('[data-duty-view]');
    if(!button)return;
    const kind=Number(button.dataset.dutyKind),view=button.dataset.dutyView;
    if(view==='编制'&&!read().some(r=>r.kind===kind&&r.step===0))open(kind,view);else list(kind,view);
  };
  const previous=window.render;
  window.render=(...args)=>{previous(...args);render();};
  render();
})();
