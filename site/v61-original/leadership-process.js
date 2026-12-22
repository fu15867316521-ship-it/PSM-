(() => {
  const fields={
    3:[['机构或岗位名称','文件编号或说明']],
    4:[['费用项目或预算名称','计划年度'],'申请金额和用途','审批金额和意见','实际提取金额和日期','归档位置或编号'],
    5:[['人员姓名','职务或岗位'],'审批意见','签订及发布时间','考核结果和改进事项'],
    6:[['带班或值班班次','计划日期'],'审核意见','审批意见','签订发布日期','当班情况与监督考核结果'],
    7:[['年度建设方案名称','牵头部门'],'审核意见','审批意见','发布范围和日期','实施活动与完成情况','调研时间和回收情况','年度评价与改进措施']
  };
  const files={
    3:[['安全生产管理机构设置和相关岗位任命文件','治安保卫机构设置和专职治安保卫人员配置文件','安全生产管理网络文件','企业专职消防队机构设置、人员招录等文件']],
    4:[['年度费用计划及相关材料'],['费用申请材料'],['费用审批材料'],['安全费用提取和使用登记台账'],['安全生产责任保险单','安全费用使用明细及归档材料']],
    5:[['个人安全行动计划'],['审批材料'],['已签订的个人行动计划'],['个人行动计划考核记录或基层检查记录']],
    6:[['领导干部带班管理制度','排班计划'],['审核材料'],['审批材料'],['已签订的排班计划'],['领导带班值班记录','领导带班值班考核记录','深入基层检查记录']],
    7:[['安全文化建设计划或方案'],['审核材料'],['审批材料'],['发布的方案'],['活动实施材料'],['调查问卷或调研结果'],['安全文化运行效果评价报告']]
  };
  const registry=document.createElement('section');
  registry.id='leadership-process-home';
  document.querySelector('#flows').after(registry);
  const picker=document.createElement('dialog');
  picker.id='leadership-process-picker';
  document.body.append(picker);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id=g=>'psm-leadership-process-v1:'+g;
  const read=g=>JSON.parse(localStorage.getItem(id(g))||'[]');
  const save=(g,data)=>localStorage.setItem(id(g),JSON.stringify(data));
  const isActive=()=>indicator!==5&&indicator!==6&&indicator!==7&&Object.hasOwn(fields,indicator);
  const steps=g=>GROUPS[g].objects[0].steps;
  const originalStep=window.step;

  function home(){
    registry.hidden=!isActive();
    if(!isActive()){if(picker.open)picker.close();return;}
    const g=indicator,rows=read(g),done=rows.filter(r=>r.step>=steps(g).length).length;
    if(g!==3){
      registry.innerHTML='<article class="meeting-card process-stages"><h3>'+esc(GROUPS[g].objects[0].name)+'</h3>'+
        '<div class="process-stage-actions"><button type="button" data-process-new>'+esc(g===4?'申请':steps(g)[0])+'</button>'+
        '<button type="button" data-process-list>'+esc(g===4?'审批':steps(g)[1])+'</button></div></article>';
      return;
    }
    registry.innerHTML='<article class="meeting-card"><h3>'+esc(GROUPS[g].objects[0].name)+'</h3><p>'+rows.length+' 条记录 · '+(rows.length-done)+' 条待办理 · '+done+' 条已完成</p><div class="meeting-actions"><button type="button" data-process-new>新建办理</button><button type="button" class="meeting-primary" data-process-list>办理记录</button></div></article>';
  }
  function expenseList(view){
    const sequence=steps(4),records=read(4);
    const rows=records.filter(r=>view==='申请'?r.step===1:r.step>=2);
    picker.innerHTML='<div class="meeting-toolbar"><h3>安全生产费用管理 · '+view+'</h3><button type="button" data-close>关闭</button></div>'+
      '<div class="process-filters">'+
      (view==='申请'?'<button type="button" data-start>新建申请</button>':
        '<button type="button" data-next>提取</button>')+
      '</div>'+
      (rows.length?'<div class="meeting-scroll"><table><thead><tr><th>费用事项</th><th>当前状态</th><th>操作</th></tr></thead><tbody>'+
        rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.step>=sequence.length?'已完成':r.step>=3?'已审批':sequence[r.step])+'</td><td><button type="button" data-open="'+esc(r.id)+'">'+
          esc(r.step>=sequence.length?'查看记录':r.step>=3?'查看审批':r.step===2?'办理审批':sequence[r.step])+'</button></td></tr>').join('')+'</tbody></table></div>':
        '<p>'+(view==='申请'?'暂无待提交的申请。':'暂无审批事项。')+'</p>');
    picker.querySelector('[data-close]').onclick=()=>picker.close();
    picker.querySelector('[data-start]')?.addEventListener('click',()=>{picker.close();open(4);});
    picker.querySelector('[data-next]')?.addEventListener('click',()=>{
      window.psmExpenseCloud.extraction(picker,rows.filter(r=>r.step<5),id=>read(4).find(r=>r.id===id),(record,reference)=>{
        const refs=record.databaseRefs||[];
        if(refs.some(item=>item.recordId===reference.recordId&&item.fileId===reference.fileId))return;
        save(4,read(4).map(r=>r.id===record.id?{...r,databaseRefs:[...refs,reference]}:r));
      },()=>expenseList('审批'));
    });
    picker.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
      const record=read(4).find(r=>r.id===button.dataset.open);
      if(record){picker.close();open(4,record);}
    });
    if(!picker.open)picker.showModal();
  }
  function expenseApproval(record){
    const finished=record.step>=5;
    window.psmScopedProcess=true;
    try{originalStep(0,4);}finally{window.psmScopedProcess=false;}
    const dialog=document.querySelector('#dialog'),detail=document.querySelector('#detail');
    const title=dialog.querySelector('#dialogtitle');
    if(title)title.textContent='审批详情';
    detail.querySelectorAll('.leadership-work').forEach(section=>section.hidden=true);
    const form=detail.querySelector('#material-form');
    const summary=document.createElement('section');
    summary.className='meeting-editor';
    const refs=record.databaseRefs||[];
    summary.innerHTML='<h3>'+esc(record.name)+'</h3><p>'+esc(record.saved?.[2]?.answers?.join(' · ')||'已审批')+'</p>'+
      (refs.length?'<h4>已引用的数据库资料</h4><ul>'+refs.map(ref=>'<li><a href="'+esc(ref.url)+'" target="_blank" rel="noopener">'+esc(ref.title)+'</a></li>').join('')+'</ul>':'')+
      (record.cloudArchiveId?'<p><a href="'+esc(window.psmExpenseCloud.itemUrl(record.cloudArchiveId))+'" target="_blank" rel="noopener">查看公开数据库归档</a></p>':'')+
      (finished&&!record.cloudArchiveId?'<p>原版办理记录已完成，暂无公开数据库归档编号。</p>':'')+
      '<button type="button" data-back>返回审批</button>';
    detail.prepend(summary);
    summary.querySelector('[data-back]').onclick=()=>{dialog.close();expenseList('审批');};
    const cells=[...form.querySelectorAll('[data-word-edit]')];
    for(const cell of cells){
      const value=record.saved?.[4]?.values?.[cell.dataset.wordEdit];
      if(value!==undefined)cell.textContent=value;
      if(finished)cell.contentEditable='false';
    }
    if(finished){form.querySelector('.material-section').hidden=true;return;}
    const button=form.querySelector('button[type=submit]');
    const status=form.querySelector('#material-status');
    const year=record.saved?.[0]?.answers?.[1];
    const approvalYear=/^(20\d\d|2100)$/.test(year)?year:String(new Date().getFullYear());
    window.psmRuleForms.expensePolicy(approvalYear).then(policy=>{
      if(policy||!summary.isConnected)return;
      const section=document.createElement('div');
      section.className='expense-policy';
      section.innerHTML='<label data-psm-required>安全生产费用管理制度 <input type="file"></label> <button type="button" class="expense-required" data-psm-required>提交安全生产费用管理制度</button><p role="status"></p>';
      summary.append(section);
      const submit=section.querySelector('button'),result=section.querySelector('[role=status]');
      submit.onclick=async()=>{
        const file=section.querySelector('input').files[0];
        if(!file){result.textContent='请先选择制度文件。';return;}
        submit.disabled=true;
        try{
          await window.psmRuleForms.submitExpensePolicy(approvalYear,file);
          result.textContent='制度已提交，可以归档。';
        }catch{result.textContent='制度文件保存失败，请重试。';}
        finally{submit.disabled=false;}
      };
    }).catch(()=>{status.textContent='无法读取制度材料，请重试。';});
    button.textContent='提交到公开数据库';
    form.onsubmit=async event=>{
      event.preventDefault();
      event.stopPropagation();
      if(button.disabled)return;
      button.disabled=true;
      try{
        const current=read(4).find(r=>r.id===record.id);
        if(!current||current.step<3||current.step>=5)throw Error('事项状态已更新，请重新打开。');
        if(!await window.psmRuleForms.expensePolicy(approvalYear)){
          throw Error('请先提交本年度安全生产费用管理制度。');
        }
        const cloudArchiveId=await window.psmExpenseCloud.archive(current,form,text=>status.textContent=text);
        const values=Object.fromEntries(cells.map(c=>[c.dataset.wordEdit,c.innerText]));
        save(4,read(4).map(r=>r.id===record.id?{...r,step:5,cloudArchiveId,saved:{...r.saved,4:{answers:[],files:[],...r.saved?.[4],values}}}:r));
        dialog.close();
        expenseApproval(read(4).find(r=>r.id===record.id));
      }catch(e){status.textContent=e.message;}
      finally{button.disabled=false;}
    };
  }
  function list(g,stage){
    const sequence=steps(g), records=read(g);
    const rows=records.filter(r=>stage===undefined||r.step===stage);
    const title=sequence[stage]||'办理记录';
    const empty=stage!==undefined?'暂无'+sequence[stage]+'待办。完成「'+sequence[stage-1]+'」后，记录会出现在这里。':
      '暂无记录，可以从「'+(g===3?'新建办理':sequence[0])+'」开始。';
    const filters=g===3?'':'<div class="process-filters" role="group" aria-label="按办理环节筛选">'+
      '<button type="button" data-process-filter="" aria-pressed="'+(stage===undefined)+'">办理记录</button>'+
      sequence.slice(1).map((label,i)=>{
        const index=i+1, pending=records.filter(r=>r.step===index).length;
        return '<button type="button" data-process-filter="'+index+'" aria-pressed="'+(stage===index)+'">'+esc(label)+
          (pending?'<span class="process-pending">待办 '+pending+'</span>':'')+'</button>';
      }).join('')+'</div>';
    picker.innerHTML='<div class="meeting-toolbar"><h3>'+esc(GROUPS[g].name)+' · '+esc(title)+'</h3><button type="button" data-close>关闭</button></div>'+
      filters+(rows.length?'<div class="meeting-scroll"><table><thead><tr><th>事项</th><th>当前状态</th><th>操作</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(sequence[r.step]||'已完成')+'</td><td><button type="button" data-open="'+esc(r.id)+'">'+esc(r.step>=sequence.length?'查看记录':sequence[r.step])+'</button></td></tr>').join('')+'</tbody></table></div>':'<p>'+esc(empty)+'</p>');
    picker.querySelector('[data-close]').onclick=()=>picker.close();
    picker.querySelectorAll('[data-process-filter]').forEach(button=>button.onclick=()=>{
      const value=button.dataset.processFilter;
      list(g,value===''?undefined:Number(value));
      picker.querySelector('[data-process-filter="'+value+'"]').focus();
    });
    picker.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
      const record=read(g).find(r=>r.id===button.dataset.open);
      if(record){picker.close();open(g,record);}
    });
    if(!picker.open)picker.showModal();
  }
  function open(g,record){
    if(g===4&&record?.step>=3){expenseApproval(record);return;}
    const sequence=steps(g), finished=record?.step===sequence.length;
    const step=Math.min(record?.step||0,sequence.length-1);
    window.psmScopedProcess=true;
    try{originalStep(0,step);}finally{window.psmScopedProcess=false;}
    const detail=document.querySelector('#detail');
    const track=detail.querySelector('.leadership-work');
    if(track){
      const checks=Array.from(track.querySelectorAll('.psm-check'));
      if(checks.length){const panel=document.createElement('section');panel.className='leadership-work';panel.append(...checks);track.after(panel);}
      track.hidden=true;
    }
    const original=detail.querySelector('#material-form');
    if(g===4)original.querySelector('.material-section').hidden=true;
    const cells=Array.from(original.querySelectorAll('[data-word-edit]'));
    const previous=record?.saved?.[step];
    for(const cell of cells){
      const key=cell.dataset.wordEdit;
      if(previous?.values&&Object.hasOwn(previous.values,key))cell.textContent=previous.values[key];
      if(finished)cell.contentEditable='false';
    }
    const labels=[fields[g][step]].flat();
    const available=files[g][step];
    const form=document.createElement('form');
    form.className='meeting-editor process-editor';
    const fieldHtml=labels.map((label,i)=>'<label>'+esc(label)+'<input name="value-'+i+'" '+
      (g===4&&step===0&&i===1?'type="number" min="2000" max="2100" step="1" ':'')+
      (finished?'disabled':'required')+' value="'+esc(previous?.answers?.[i])+'"></label>').join('');
    const fileHtml=available.map((label,i)=>{
      const meta=previous?.files?.[i];
      return '<label>'+esc(label)+(finished?'':'<input name="file-'+i+'" type="file">')+(meta?'<button type="button" data-current-file="'+i+'">下载 '+esc(meta.name)+'</button>':'')+'</label>';
    }).join('');
    const history=Object.entries(record?.saved||{}).filter(([k])=>Number(k)<step||finished).map(([k,entry])=>{
      const old=Number(k);
      const html=WORD_STEPS[g][0][old].map(wordItemHtml).join('');
      return '<details class="process-history" data-history="'+old+'"><summary>'+esc(sequence[old])+'资料</summary><p>'+entry.answers.map(esc).join(' · ')+'</p>'+
        '<div class="process-previous-tables">'+html+'</div>'+
        entry.files.map((f,n)=>f?'<button type="button" data-history-file="'+old+','+n+'">下载 '+esc(f.name)+'</button>':'').join('')+'</details>';
    }).join('');
    form.innerHTML='<div class="meeting-toolbar"><h3>'+esc(record?.name||GROUPS[g].name)+'</h3><span>'+esc(finished?'已完成':sequence[step])+'</span></div>'+
      (g===3&&!finished?'<p data-psm-required>至少提交一份组织机构相关文件。</p>':'')+
      '<div class="process-fields">'+fieldHtml+fileHtml+'</div>'+
      (g===4&&!finished?'<section class="expense-policy"><label data-psm-required>安全生产费用管理制度<input type="file" name="expense-policy"></label>'+
        '<button type="button" class="expense-required" data-psm-required data-policy-submit>提交安全生产费用管理制度</button> '+
        '<button type="button" data-policy-download hidden>下载已提交制度</button><p data-policy-status role="status"></p></section>':'')+history+
      '<p>保存时会一并记录下方原表格的填写内容。</p><div class="meeting-actions">'+
      (finished?'':'<button type="submit" class="meeting-primary">'+(g===4&&step===2?'确认审批':step===sequence.length-1?'保存并办结':'保存并进入下一步')+'</button>')+
      '<button type="button" data-return>返回办理记录</button></div><p role="status"></p>';
    detail.prepend(form);
    for(const block of form.querySelectorAll('[data-history]')){
      const entry=record.saved[block.dataset.history];
      for(const source of block.querySelectorAll('[data-source-item]')){
        if(source.classList.contains('word-stage-table')){
          source.querySelectorAll('th,td,caption').forEach((cell,i)=>{
            const key=cell.dataset.wordEdit||source.dataset.sourceItem+'-all-cell-'+i;
            if(Object.hasOwn(entry.values,key))cell.textContent=entry.values[key];
          });
        }else if(Object.hasOwn(entry.values,source.dataset.sourceItem))source.textContent=entry.values[source.dataset.sourceItem];
      }
      block.querySelectorAll('[contenteditable]').forEach(el=>el.contentEditable='false');
    }
    const message=form.querySelector('.meeting-actions + [role=status]');
    const download=meta=>window.psmRuleForms.download(meta).catch(()=>{message.textContent='无法读取附件。';});
    const policyButton=form.querySelector('[data-policy-submit]');
    const policyYear=()=>{
      const year=step===0?form.elements.namedItem('value-1').value:record?.saved?.[0]?.answers?.[1];
      return /^(20\d\d|2100)$/.test(year)?year:step===0?'':String(new Date().getFullYear());
    };
    if(policyButton){
      const result=form.querySelector('[data-policy-status]'), link=form.querySelector('[data-policy-download]');
      const refresh=async()=>{
        const year=policyYear();
        const policy=year?await window.psmRuleForms.expensePolicy(year):null;
        if(year!==policyYear())return;
        link.hidden=!policy;
        link.onclick=()=>download(policy);
        result.textContent=policy?'已提交 '+policy.name:year?'请先提交本年度制度。':'请先填写计划年度。';
      };
      const update=()=>refresh().catch(()=>{result.textContent='无法读取已提交的制度。';});
      if(step===0)form.elements.namedItem('value-1').addEventListener('change',update);
      policyButton.onclick=async()=>{
        const year=policyYear(), file=form.elements.namedItem('expense-policy').files[0];
        if(!year||!file){result.textContent=!year?'请先填写有效的计划年度。':'请先选择制度文件。';return;}
        policyButton.disabled=true;
        try{
          await window.psmRuleForms.submitExpensePolicy(year,file);
          form.elements.namedItem('expense-policy').value='';
          await refresh();
        }catch{result.textContent='制度提交失败，请重新选择并提交。';}
        finally{policyButton.disabled=false;}
      };
      update();
    }
    form.querySelectorAll('[data-current-file]').forEach(b=>b.onclick=()=>download(previous.files[Number(b.dataset.currentFile)]));
    form.querySelectorAll('[data-history-file]').forEach(b=>b.onclick=()=>{const [j,n]=b.dataset.historyFile.split(',');download(record.saved[j].files[n]);});
    const expenseView=step<=1?'申请':'审批';
    form.querySelector('[data-return]').onclick=()=>{document.querySelector('#dialog').close();if(g===4)expenseList(expenseView);else list(g);};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(finished)return;
      const input=new FormData(form);
      const answers=labels.map((_,i)=>String(input.get('value-'+i)||'').trim());
      if(answers.some(v=>!v)){message.textContent='请把本步骤的必填内容填完整。';return;}
      if(g===3&&!available.some((_,i)=>input.get('file-'+i)?.name)){message.textContent='请至少选择一份组织机构相关文件。';return;}
      const button=form.querySelector('[type=submit]');button.disabled=true;
      try{
        if(g===4&&!await window.psmRuleForms.expensePolicy(policyYear())){
          message.textContent='请先点击「※ 提交安全生产费用管理制度」，提交成功后才可继续。';
          policyButton.focus();
          return;
        }
        const attachments=await Promise.all(available.map((_,i)=>{
          const file=input.get('file-'+i);
          return file?.name?window.psmRuleForms.saveFile(crypto.randomUUID(),file):previous?.files?.[i]||null;
        }));
        const rows=read(g), current=record?rows.find(r=>r.id===record.id):null;
        if(record&&current?.step!==record.step){message.textContent='该记录已更新，请返回列表后重新打开。';return;}
        const entry={answers,files:attachments,values:Object.fromEntries(cells.map(c=>[c.dataset.wordEdit,c.innerText]))};
        const next={...current,id:record?.id||crypto.randomUUID(),name:record?.name||answers[0],step:step+1,saved:{...current?.saved,[step]:entry}};
        save(g,rows.filter(r=>r.id!==next.id).concat(next));
        home();
        document.querySelector('#dialog').close();
        if(g===4&&step===2)expenseApproval(next);
        else if(g===4&&step===1)expenseList('申请');
        else if(next.step===sequence.length)list(g);
        else open(g,next);
      }catch{message.textContent='保存失败，请检查浏览器存储空间。';}
      finally{button.disabled=false;}
    };
  }
  registry.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(indicator===4){expenseList(button.hasAttribute('data-process-new')?'申请':'审批');return;}
    if(button.hasAttribute('data-process-new'))open(indicator);
    if(button.hasAttribute('data-process-list'))list(indicator,indicator===3?undefined:1);
  };
  const render=window.render;
  window.render=(...args)=>{render(...args);home();};
  home();
})();
