(() => {
  const flows = document.querySelector('#flows');
  const board = document.createElement('section');
  board.id = 'annual-board';
  board.hidden = true;
  flows.after(board);

  const dialog = document.createElement('dialog');
  dialog.id = 'annual-dialog';
  document.body.append(dialog);

  const sections = [
    { title:'安全生产目标', groups:['公司级','部门级','装置级'], actions:[['提报','考核'],['提报','考核'],['提报','考核']] },
    { title:'岗位人员安全生产责任状', groups:['公司领导','专业部门','运行装置'], actions:[['签订','考核'],['签订','考核'],['签订','考核']] },
    { title:'安全生产工作计划', groups:['公司级','部门级','装置级'], actions:[['提报'],['签订'],['签订']] },
    { title:'安全责任状', groups:['公司级','部门级','装置级'], actions:[['签订'],['签订'],['签订']] }
  ];
  const db = new Promise((resolve,reject) => {
    const request = indexedDB.open('PSM年度目标办理',1);
    request.onupgradeneeded = () => request.result.createObjectStore('data');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.catch(() => {});
  async function transact(mode, operation){
    const database = await db;
    return new Promise((resolve,reject) => {
      const transaction = database.transaction('data',mode);
      const request = operation(transaction.objectStore('data'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error || request.error);
    });
  }
  const emptyRoster = [['','',''],['','','']];
  const yearDefault = new Date().getFullYear();
  let year = yearDefault, records = {}, roster = emptyRoster, loadVersion = 0;
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function updateRecords(selectedYear,update){
    const database=await db;
    return new Promise((resolve,reject)=>{
      const transaction=database.transaction('data','readwrite');
      const store=transaction.objectStore('data');
      const id=selectedYear+':records';
      const read=store.get(id);
      read.onsuccess=()=>{
        const current=read.result || {};
        try{update(current);store.put(current,id);}
        catch(error){reject(error);transaction.abort();}
      };
      transaction.oncomplete=resolve;
      transaction.onabort=transaction.onerror=()=>reject(transaction.error || read.error);
    });
  }
  const people = (s,g) => roster[s===1?1:0][g].split('\n').map(n=>n.trim()).filter(Boolean);
  const key = (s,g,unit,review) => JSON.stringify([s,g,unit,review]);
  const saved = (s,g,unit,review=false) => records[key(s,g,unit,review)];
  const done = (s,g,unit) => {
    const entry = saved(s,g,unit);
    return (s===0 ? ['已提报','已审核','已审批','已签订'] : s===2&&g===0 ? ['已提报'] : ['已签订']).includes(entry?.status);
  };
  async function load(){
    const version = ++loadVersion;
    const requested = year;
    const [nextRoster,nextRecords] = await Promise.all([
      transact('readonly',s=>s.get(requested+':roster')),
      transact('readonly',s=>s.get(requested+':records'))
    ]);
    if(version!==loadVersion) return;
    roster = nextRoster || emptyRoster;
    records = nextRecords || {};
    render();
  }
  function show(title, body){
    dialog.innerHTML = '<div class="annual-dialog-head"><h2>'+escape(title)+'</h2><button type="button" data-dismiss aria-label="关闭">×</button></div>'+body;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  const sectionsByFlow = [[0],[3,1],[2]];
  const flowTitles = ['年度目标办理','安全生产责任状办理','年度计划办理'];
  function render(){
    const active = indicator===0 && board.isConnected;
    board.hidden = !active;

    if(!active)return;
    const activeFlow=selected;
    board.innerHTML = '<div class="annual-top"><div><h2>'+flowTitles[activeFlow]+'</h2><p class="annual-muted">进度按实际办理记录统计 · 记录保存在当前浏览器</p></div><div class="annual-tools"><label>年度 <input id="annual-year" type="number" min="2000" max="2100" value="'+year+'"></label><button data-roster>设置名单</button></div></div>'+
      (sectionsByFlow[activeFlow].map(s=>{const section=sections[s];return '<div class="annual-section"><h3>'+year+' 年度'+section.title+'</h3><div class="annual-cards">'+section.groups.map((group,g)=>{
        const units=people(s,g);
        const metric=s===0||s===2&&g===0?'已提报':'已签订';
        return '<article class="annual-card"><h4>'+group+'</h4><button class="annual-score" data-card="'+s+','+g+',明细" aria-label="'+group+'进度明细"><strong>'+(units.length ? units.filter(u=>done(s,g,u)).length+'/'+units.length : '未设置名单')+'</strong><span>'+metric+' / 应办理</span></button><div class="annual-actions">'+section.actions[g].map(action=>'<button data-card="'+s+','+g+','+action+'">'+action+'</button>').join('')+'</div></article>';
      }).join('')+'</div></div>';}).join(''))+
      '<div class="annual-actions annual-resources"><button type="button" data-output="'+activeFlow+'">输出结果</button>'+
      '<details><summary>原步骤材料</summary><div class="annual-actions">'+GROUPS[0].objects[activeFlow].steps.map((label,index)=>
        '<button type="button" data-step="'+activeFlow+','+index+'">'+escape(label)+'</button>').join('')+'</div></details></div>';
  }
  function openList(s,g,action){
    const section=sections[s], units=people(s,g);
    const detail=action==='明细';
    show(section.title+' · '+section.groups[g],'<div class="annual-scroll"><table><thead><tr><th scope="col">单位或人员</th><th scope="col">办理状态</th>'+(section.actions[g].includes('考核')?'<th scope="col">考核状态</th>':'')+'<th scope="col">操作</th></tr></thead><tbody>'+units.map((u,i)=>{
      const actions=detail?section.actions[g]:[action];
      return '<tr><td>'+escape(u)+'</td><td>'+escape(s===0&&saved(s,g,u)?.status==='已签订'?'已审批':saved(s,g,u)?.status || '待办理')+'</td>'+(section.actions[g].includes('考核')?'<td>'+escape(saved(s,g,u,true)?.status || '待考核')+'</td>':'')+'<td><div class="annual-actions">'+actions.map(a=>'<button data-open="'+s+','+g+','+i+','+a+'">'+a+'</button>').join('')+'</div></td></tr>';
    }).join('')+'</tbody></table></div>'+(units.length?'':'<p>请先在看板中设置该组名单。</p>'));
  }
  const assessmentTable="<table class=\"mapped-output-table\"><thead><tr><th scope=\"col\">序号</th><th scope=\"col\">评价标准</th><th scope=\"col\">评价部门</th></tr></thead><tbody><tr><td>1</td><td>装置平稳率100%</td><td>生产管理部</td></tr><tr><td>2</td><td>安全仪表联锁投用率100%</td><td>机电管理部</td></tr><tr><td>3</td><td>特种设备定期检验率100%</td><td>机电管理部</td></tr><tr><td>4</td><td>工艺指标平稳率未95%</td><td>技术管理部</td></tr><tr><td>5</td><td>危害因素监测合格率98%</td><td>安全部</td></tr><tr><td>6</td><td data-word-edit=\"annual-original-assessment-6-1\" contenteditable=\"plaintext-only\" tabindex=\"0\" aria-label=\"填写原表单元格\"></td><td data-word-edit=\"annual-original-assessment-6-2\" contenteditable=\"plaintext-only\" tabindex=\"0\" aria-label=\"填写原表单元格\"></td></tr></tbody></table>";
  const targetApproved = entry => ['已审批','已签订'].includes(entry?.status);
  const planReady = (entry,level) => level===0?['已提报','已签订'].includes(entry?.status):entry?.status==='已签订';
  const mainSignature = '主要负责人签字件';
  const originalItems = {
    target:WORD_STEPS[0][0][0],
    responsibility:WORD_STEPS[0][1][2],
    plan:WORD_STEPS[0][2][0]
  };
  const readonlySteps=['已提报','已审核','已审批','已签订','已考核'];
  const download=file=>{
    const url=URL.createObjectURL(file);
    const anchor=document.createElement('a');anchor.href=url;anchor.download=file.name;anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  function originalHtml(type){
    return type==='assessment'?'<div class="word-stage-table" data-source-item="annual-original-assessment">'+assessmentTable+'</div>':
      originalItems[type].map(wordItemHtml).join('');
  }
  function populate(host,values,editable){
    for(const field of host.querySelectorAll('[data-word-edit]')){
      const id=field.dataset.wordEdit;
      if(Object.hasOwn(values||{},id))field.textContent=values[id];
      if(!editable){
        field.removeAttribute('contenteditable');field.removeAttribute('tabindex');field.removeAttribute('role');
      }
    }
  }
  function targetReady(entry,g){
    return targetApproved(entry)&&(
      g===0||!!entry.parent||entry.targets?.length>0
    );
  }
  function requiredParent(s,g,entry,source){
    const parent=entry?.parent;
    if(g===0)return true;
    if(!parent||!people(s,g-1).includes(parent))return false;
    const upstream=source[key(s,g-1,parent,false)];
    return s===0?targetReady(upstream,g-1):planReady(upstream,g-1);
  }

  function openForm(s,g,u,action){
    if(!u)return;
    const chosenYear=year;
    const review=action==='考核';
    const base=saved(s,g,u);
    const record=saved(s,g,u,review)||{};
    const id=key(s,g,u,review);
    const target=s===0, plan=s===2, responsibility=s===1||s===3;
    const type=review?(target?'assessment':null):target?'target':plan?'plan':'responsibility';
    const status=record.status||'草稿';
    const editable=!readonlySteps.includes(status);
    const targetForUnit=s===3?saved(0,g,u):undefined;
    const confirmsTarget=()=>targetReady(saved(0,g,u),g);
    const canReview=target?confirmsTarget()&&saved(3,g,u)?.status==='已签订':base?.status==='已签订';
    const parentScope=!review&&g>0&&(target||plan);
    const chooseParent=parentScope&&(editable||(!record.parent&&['已提报','已审核'].includes(status)));
    const parentCandidates=parentScope?people(s,g-1).filter(unit=>s===0?targetReady(saved(s,g-1,unit),g-1):planReady(saved(s,g-1,unit),g-1)):[];
    const existingPlan=plan&&g>0&&status==='已提报';
    const ground=review?canReview:responsibility?(s===3?targetReady(targetForUnit,g):false):true;
    const body=type=>type?'<div class="annual-scroll annual-original">'+originalHtml(type)+'</div>':'';
    const files=[];
    const currentFiles=record.materials||{};
    function fileLink(file,label){
      if(!file?.name)return '';
      return '<p>'+escape(label)+' <button type="button" data-file="'+(files.push(file)-1)+'">下载 '+escape(file.name)+'</button></p>';
    }
    function attachments(entry){
      if(!entry)return '';
      return fileLink(entry.proof,'原有附件')+fileLink(entry.plan,'原年度安全生产计划')+
        Object.entries(entry.materials||{}).map(([label,file])=>fileLink(file,label)).join('');
    }
    const labels=review?['考核兑现结果','年度目标考核记录','访谈或答卷记录']:
      target&&g===0?['目标提报相关材料','安全文化手册或年度安全生产工作方案签字件','访谈或答卷记录',mainSignature]:
      target?['目标提报相关材料','目标责任书','访谈或答卷记录']:
      plan?['年度安全生产工作计划']:s===3?['安全责任状签订件']:['岗位人员责任状'];
    const verifyLegacy=target&&g===0&&!review&&!record.signature&&['已提报','已审核'].includes(status);
    const showUploads=editable||existingPlan||verifyLegacy;
    const uploads=showUploads?labels.map((label,i)=>'<label '+(
      label===mainSignature||i===0&&(plan||responsibility&&!review||target&&review)?'data-psm-required':'')+'>'+label+'<input type="file" name="attachment-'+i+'"></label>').join(''):'';
    const signature=target&&g===0&&!review?'<p>'+(editable||verifyLegacy?
      '<label data-psm-required><input name="signature" type="checkbox" '+(record.signature?'checked':'')+'> 已人工核对主要负责人签字</label>':
      '主要负责人签字：'+(record.signature?'已人工核对':'旧记录未保存人工核对结果'))+'</p>':'';
    const legacy=(entry,label)=>{
      if(!entry?.targets?.length&&!entry?.officials?.some(Boolean)&&!entry?.description)return '';
      return '<div><h4>'+label+'</h4>'+
        (entry.targets?.length?'<ul>'+entry.targets.map(r=>'<li>'+r.filter(Boolean).map(escape).join(' ／ ')+'</li>').join('')+'</ul>':'')+
        (entry.officials?.some(Boolean)?'<p>原办理人员 '+entry.officials.filter(Boolean).map(escape).join(' ／ ')+'</p>':'')+
        (entry.description?'<p>'+escape(entry.description)+'</p>':'')+'</div>';
    };
    const previewUnits=[...new Set([...parentCandidates,...(record.parent?[record.parent]:[])])];
    const upstream=parentScope?
      '<section><h3>上一级'+(target?'年度目标':'年度计划')+'</h3>'+
        (chooseParent?'<label data-psm-required>引用已确认的上级记录 <select name="parent"><option value="">请选择</option>'+
          parentCandidates.map(unit=>'<option'+(unit===record.parent?' selected':'')+'>'+escape(unit)+'</option>').join('')+'</select></label>':
          '<p>'+escape(record.parent||'历史记录未标明上级')+'</p>')+
        (!parentCandidates.length&&editable?'<p>当前年度暂无可引用的上一级记录。</p>':'')+
        previewUnits.map((unit,i)=>{
          const entry=saved(s,g-1,unit);
          return '<div data-parent-preview="'+i+'" '+(unit===record.parent?'':'hidden')+'><h4>'+escape(unit)+'</h4>'+body(type)+legacy(entry,'原版登记内容')+attachments(entry)+'</div>';
        }).join('')+'</section>':'';
    let prior='';
    if(review)prior='<section><h3>'+ (target?'已确认的本级年度目标':'已签订的本条责任书')+'</h3>'+body(target?'target':'responsibility')+legacy(base,'原版登记内容')+attachments(base)+'</section>';
    if(targetForUnit)prior='<section><h3>本年度本单位目标</h3>'+body('target')+legacy(targetForUnit,'原版登记内容')+attachments(targetForUnit)+'</section>';
    const warning=review&&!canReview?'<p>请先完成本年度本单位目标确认与签订，或完成本条岗位责任状签订。</p>':
      responsibility&&!ground&&editable?(s===1?'<p>现有名单未记录岗位与目标或责任书的明确关联。可查看原责任书及原材料，签订前置关系待确认。</p>':'<p>请先确认该年度、本单位的年度目标。</p>'):'';
    const actions=review?editable?[['draft','保存'],...(ground?[['assess','提交考核']]:[])]:[]:
      target?(editable?[['draft','保存'],['submit','提报']]:status==='已提报'?[['check','审核通过']]:status==='已审核'?[['confirm','确认审批']]:[]):
      plan?(editable?[['draft','保存'],['submit','提报计划']]:existingPlan?[['sign','确认签订']]:[]):
      editable?[['draft','保存'],...(ground?[['sign','确认签订']]:[])]:[];
    const contentNote=editable&&!review&&(target||plan)?
      '<p data-psm-required>提报时须填写原表或提交相应材料。</p>':'';
    show(u+' · '+action,'<p class="annual-muted">'+chosenYear+' 年度 · '+sections[s].groups[g]+' · '+escape(status)+'</p>'+
      '<form id="annual-form">'+warning+upstream+
      '<div data-prior>'+prior+'</div><section data-own><h3>'+ (review?(target?'原考核、兑现表':'原考核材料'):target?(g===0?'年度目标 · 制定':'年度目标 · 分解'):plan?'原目标分解安排表':'原责任书')+'</h3>'+
      body(type)+legacy(record,'原版登记内容')+'</section>'+
      (target&&g===0&&!review?basicSource(0,0,0):review?basicSource(0,target?0:1,4):'')+signature+
      contentNote+attachments(record)+uploads+
      '<div class="annual-actions">'+actions.map(([value,label])=>'<button type="submit" value="'+value+'">'+label+'</button>').join('')+
      '<button type="button" data-back="'+s+','+g+'">返回名单</button></div><p role="status" id="annual-status"></p></form>');
    const form=dialog.querySelector('form');
    const own=form.querySelector('[data-own]');
    populate(own,record.tableValues,editable);
    populate(form.querySelector('[data-prior]'),(review?base:targetForUnit)?.tableValues,false);
    form.querySelectorAll('[data-parent-preview]').forEach(node=>populate(node,saved(s,g-1,previewUnits[Number(node.dataset.parentPreview)])?.tableValues,false));
    form.elements.parent?.addEventListener('change',()=>{
      const selected=previewUnits.indexOf(form.elements.parent.value);
      form.querySelectorAll('[data-parent-preview]').forEach(node=>node.hidden=Number(node.dataset.parentPreview)!==selected);
    });
    form.querySelectorAll('[data-file]').forEach(button=>button.onclick=()=>download(files[Number(button.dataset.file)]));
    form.onsubmit=async event=>{
      event.preventDefault();
      const action=event.submitter?.value;
      if(!actions.some(([value])=>value===action))return;
      const hint=form.querySelector('#annual-status'), input=new FormData(form);
      const tableValues=Object.fromEntries([...own.querySelectorAll('[data-word-edit]')].map(cell=>[cell.dataset.wordEdit,cell.innerText]));
      const materials={...currentFiles};
      labels.forEach((label,i)=>{const file=input.get('attachment-'+i);if(file?.name)materials[label]=file;});
      const parent=chooseParent?String(input.get('parent')||''):record.parent;
      const signature=target&&g===0&&!review&&(editable||verifyLegacy)?input.has('signature'):record.signature;
      const primary=materials[labels[0]]||record.proof;
      const nextStatus={draft:'草稿',submit:'已提报',check:'已审核',confirm:'已审批',sign:'已签订',assess:'已考核'}[action];
      const next={...record,status:nextStatus,tableValues,materials,parent,signature,proof:primary,revision:crypto.randomUUID()};
      const buttons=[...form.querySelectorAll('[type=submit]')];
      buttons.forEach(button=>button.disabled=true);
      try{
        await updateRecords(chosenYear,current=>{
          const latest=current[id];
          if(latest?.revision!==record.revision||latest?.status!==(record.status||undefined))throw Error('记录已更新，请重新打开。');
          if(action!=='draft'&&parentScope&&!requiredParent(s,g,next,current))throw Error('请先选择符合要求的上一级记录。');
          if(action==='submit'&&!Object.values(tableValues).some(v=>v.trim())&&!record.targets?.length&&!primary)throw Error('请填写原表或提交已有材料。');
          if(['submit','check','confirm'].includes(action)&&target&&g===0&&(!signature||!materials[mainSignature]))throw Error('请提交主要负责人签字件并人工核对签字。');
          if(action==='sign'&&responsibility){
            if(s!==3||!targetReady(current[key(0,g,u,false)],g))throw Error('本条责任状签订前置关系尚未满足。');
            if(!primary)throw Error('请上传已签订的责任状。');
          }
          if(action==='submit'&&plan&&!primary)throw Error('请上传年度安全生产工作计划。');
          if(action==='sign'&&plan&&!primary)throw Error('请沿用或上传该单位的年度安全生产工作计划。');
          if(action==='assess'){
            const signed=current[key(target?3:s,g,u,false)]?.status==='已签订';
            if(!signed||target&&!targetReady(current[key(0,g,u,false)],g))throw Error('本年度、本单位的前置办理尚未完成。');
            if(target&&!primary)throw Error('请上传考核兑现结果。');
          }
          current[id]=next;
        });
        if(year!==chosenYear)return;
        await load();
        if(dialog.open&&form.isConnected)openForm(s,g,u,review?'考核':plan&&g>0||responsibility?'签订':'提报');
      }catch(error){hint.textContent=error.message||'保存失败，请重试。';}
      finally{buttons.forEach(button=>button.disabled=false);}
    };
  }

  board.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.card){const [s,g,action]=button.dataset.card.split(',');openList(+s,+g,action);}
    if(button.hasAttribute('data-roster')){
      show(year+' 年度名单','<p class="annual-muted">每行填写一个单位或人员。组织目标和年度计划共用单位名单。</p><form id="annual-roster"><div class="annual-fields">'+roster.map((group,s)=>group.map((v,g)=>'<label>'+sections[s].groups[g]+'<textarea name="list'+s+g+'">'+escape(v)+'</textarea></label>').join('')).join('')+'</div><button type="submit">保存名单</button><p role="status"></p></form>');
      dialog.querySelector('form').onsubmit=async event=>{
        event.preventDefault();
        const form=event.currentTarget;
        const lists=roster.map((group,s)=>group.map((_,g)=>[...new Set(form.elements['list'+s+g].value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean))].join('\n')));
        try{await transact('readwrite',store=>store.put(lists,year+':roster'));await load();dialog.close();}
        catch{form.querySelector('[role=status]').textContent='保存名单失败，请重试。';}
      };
    }
  });
  board.addEventListener('change',event=>{
    if(event.target.id==='annual-year'&&event.target.checkValidity()&&event.target.value){year=Number(event.target.value);load().catch(report);}
  });
  dialog.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-dismiss'))dialog.close();
    if(button.dataset.back){const [s,g]=button.dataset.back.split(',').map(Number);openList(s,g,'明细');}
    if(button.dataset.openTarget){
      const [,group,index]=button.dataset.openTarget.split(',').map(Number);
      openForm(0,group,people(0,group)[index],'提报');
    }
    if(button.dataset.open){
      const [s,g,i,action]=button.dataset.open.split(',');
      openForm(+s,+g,people(+s,+g)[+i],action);
    }
  });
  function report(){board.insertAdjacentHTML('afterbegin','<p role="alert">无法打开本机存储，当前记录无法读取或保存。</p>');}
  const renderPage=window.render;
  window.render=(...args)=>{renderPage(...args);render();};
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
  window.step=function(i,j){
    if(dialog.open)dialog.close();
    openOriginalStep(i,j);
  };
  render();
  load().catch(report);

})();
