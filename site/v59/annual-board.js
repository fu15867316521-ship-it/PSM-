(() => {
  const flows = document.querySelector('#flows');
  const board = document.createElement('section');
  board.id = 'annual-board';
  flows.before(board);
  const dialog = document.createElement('dialog');
  dialog.id = 'annual-dialog';
  document.body.append(dialog);

  const sections = [
    { title:'组织安全生产目标及责任状', groups:['公司级','部门级','装置级'], actions:[['提报','考核'],['提报','考核'],['提报','考核']] },
    { title:'岗位人员安全生产责任状', groups:['公司领导','专业部门','运行装置'], actions:[['签订','考核'],['签订','考核'],['签订','考核']] },
    { title:'安全生产工作计划', groups:['公司级','部门级','装置级'], actions:[['提报'],['签订'],['签订']] }
  ];
  const db = new Promise((resolve,reject) => {
    const request = indexedDB.open('PSM年度目标演示',1);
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
  const example = [['公司','生产部\n设备部\n安全部','一号装置\n二号装置'],['公司领导甲','部门岗位甲\n部门岗位乙','装置岗位甲\n装置岗位乙']];
  const yearDefault = new Date().getFullYear();
  let year = yearDefault, boardOpen = false, records = {}, roster = example, loadVersion = 0;
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const people = (s,g) => roster[s===1?1:0][g].split('\n').map(n=>n.trim()).filter(Boolean);
  const key = (s,g,unit,review) => JSON.stringify([s,g,unit,review]);
  const saved = (s,g,unit,review=false) => records[key(s,g,unit,review)];
  const done = (s,g,unit) => {
    const entry = saved(s,g,unit);
    return s===0 ? entry?.status==='已签订' : ['已提报','已签订'].includes(entry?.status);
  };
  async function load(){
    const version = ++loadVersion;
    const requested = year;
    const [nextRoster,nextRecords] = await Promise.all([
      transact('readonly',s=>s.get(requested+':roster')),
      transact('readonly',s=>s.get(requested+':records'))
    ]);
    if(version!==loadVersion) return;
    roster = nextRoster || example;
    records = nextRecords || {};
    render();
  }
  function show(title, body){
    dialog.innerHTML = '<div class="annual-dialog-head"><h2>'+escape(title)+'</h2><button type="button" data-dismiss aria-label="关闭">×</button></div>'+body;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function render(){
    const active = indicator===0 && boardOpen;
    board.hidden = !active;
    flows.hidden = active;
    if(!active)return;
    board.innerHTML = '<div class="annual-top"><div><h2>年度目标执行看板</h2><p class="annual-muted">本机演示 · 名单可调整，数据保存在当前浏览器</p></div><div class="annual-tools"><label>年度 <input id="annual-year" type="number" min="2000" max="2100" value="'+year+'"></label><button data-roster>设置名单</button><button data-flow>'+ '返回制定步骤'+'</button></div></div>'+
      (sections.map((section,s)=>'<div class="annual-section"><h3>'+year+' 年度'+section.title+'</h3><div class="annual-cards">'+section.groups.map((group,g)=>{
        const units=people(s,g);
        const metric=s===0||s===1||g!==0?'已签订':'已提报';
        return '<article class="annual-card"><h4>'+group+'</h4><button class="annual-score" data-card="'+s+','+g+',明细" aria-label="'+group+'进度明细"><strong>'+units.filter(u=>done(s,g,u)).length+'/'+units.length+'</strong><span>'+metric+' / 应办理</span></button><div class="annual-actions">'+section.actions[g].map(action=>'<button data-card="'+s+','+g+','+action+'">'+action+'</button>').join('')+'</div></article>';
      }).join('')+'</div></div>').join(''));
  }
  function openList(s,g,action){
    const section=sections[s], units=people(s,g);
    const detail=action==='明细';
    show(section.title+' · '+section.groups[g],'<div class="annual-scroll"><table><thead><tr><th scope="col">单位或人员</th><th scope="col">办理状态</th>'+(section.actions[g].includes('考核')?'<th scope="col">考核状态</th>':'')+'<th scope="col">操作</th></tr></thead><tbody>'+units.map((u,i)=>{
      const actions=detail?section.actions[g]:[action];
      return '<tr><td>'+escape(u)+'</td><td>'+escape(saved(s,g,u)?.status || '待办理')+'</td>'+(section.actions[g].includes('考核')?'<td>'+escape(saved(s,g,u,true)?.status || '待考核')+'</td>':'')+'<td><div class="annual-actions">'+actions.map(a=>'<button data-open="'+s+','+g+','+i+','+a+'">'+a+'</button>').join('')+'</div></td></tr>';
    }).join('')+'</tbody></table></div>'+(units.length?'':'<p>请先在看板中设置该组名单。</p>'));
  }
  function fileField(name,label,file){
    return '<label>'+label+'<input type="file" name="'+name+'"></label>'+(file?'<button type="button" data-download="'+name+'">下载 '+escape(file.name)+'</button>':'');
  }
  function openForm(s,g,u,action){
    const review=action==='考核';
    const base=saved(s,g,u);
    const record=saved(s,g,u,review) || {};
    const initial=review&&s===0 ? base?.targets || [] : record.targets || [];
    const org=s===0;
    const sub=org&&g!==0&&!review;
    if(review&&!done(s,g,u)){
      show(u+' · 考核','<p>完成'+(org||s===1?'签订':'提报')+'后即可登记考核。</p><button data-back="'+s+','+g+'">返回名单</button>');
      return;
    }
    const stage=review?['草稿','已提报','已审核','已审批']:org?['草稿','已提报','已审核','已审批','已签订']:['草稿',action==='签订'?'已签订':'已提报'];
    const officials=org?(sub?['部门／装置提报人','部门／装置审批人','公司级审批人','公司级签订人']:review?['提报人','审核人','审批人']:['提报人','审核人','审批／签订人']):[];
    const fields=org?['目标内容','目标值',...(review?['实际值']:[])]:[];
    if(sub)fields.unshift('上一级目标','上一级目标值');
    const inputRow=(row,i)=>'<tr><td>'+(i+1)+'</td>'+fields.map((label,j)=>'<td><input '+(review&&j<2?'readonly ':'')+'aria-label="'+label+'" value="'+escape(row[j])+'"></td>').join('')+'</tr>';
    show(u+' · '+action,'<p class="annual-muted">'+year+' 年度 · '+sections[s].groups[g]+'</p><form id="annual-form">'+
      (org?'<div class="annual-scroll"><table><thead><tr><th>序号</th>'+fields.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody id="annual-targets">'+(review?initial.map((r,i)=>inputRow([...r.slice(-2),record.targets?.[i]?.[2]],i)):initial.concat(Array(Math.max(0,5-initial.length)).fill([])).map(inputRow)).join('')+'</tbody></table></div>':'')+
      (org&&!review?'<button type="button" data-add>新增目标</button>':'')+
      '<div class="annual-fields">'+officials.map((label,i)=>'<label>'+label+'<input name="person'+i+'" value="'+escape(record.officials?.[i])+'"></label>').join('')+
      '<label>办理状态<select name="status">'+stage.map(v=>'<option '+(v===record.status?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
      (!org?'<label>内容说明<textarea name="description">'+escape(record.description)+'</textarea></label>':'')+
      fileField('proof',review?'考核兑现结果':org?'责任状及相关材料':s===1?'岗位人员责任状':'年度安全生产工作计划',record.proof)+
      (org&&g===0&&!review?fileField('plan','年度安全生产计划上传',record.plan||saved(2,0,u)?.proof):'')+
      '<div class="annual-actions"><button type="submit">保存记录</button><button type="button" data-back="'+s+','+g+'">返回名单</button></div><p role="status" id="annual-status"></p></form>');
    const form=dialog.querySelector('form');
    const tbody=form.querySelector('tbody');
    form.querySelector('[data-add]')?.addEventListener('click',()=>tbody.insertAdjacentHTML('beforeend',inputRow([],tbody.rows.length)));
    form.querySelectorAll('[data-download]').forEach(button=>button.onclick=()=>{
      const data=record[button.dataset.download] || saved(2,0,u)?.proof;
      if(!data)return;
      const url=URL.createObjectURL(data);
      const anchor=document.createElement('a');anchor.href=url;anchor.download=data.name;anchor.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    form.onsubmit=async event=>{
      event.preventDefault();
      const targetYear=year;
      const status=form.elements.status.value;
      const targets=org?[...tbody.rows].map(row=>[...row.querySelectorAll('input')].map(input=>input.value.trim())).filter(r=>r.some(Boolean)):[];
      const officialsValues=officials.map((_,i)=>form.elements['person'+i].value.trim());
      const hint=form.querySelector('#annual-status');
      const file=form.elements.proof.files[0] || record.proof;
      const plan=form.elements.plan?.files[0] || record.plan;
      if(org&&status!=='草稿'&&(!targets.length||targets.some(row=>row.some(v=>!v)))){hint.textContent='请填写已登记目标的全部字段。';return;}
      if(!org&&status!=='草稿'&&!file&&!form.elements.description.value.trim()){hint.textContent='请填写内容说明或上传材料。';return;}
      if(review&&status==='已审批'&&!file&&org){hint.textContent='请上传考核兑现结果。';return;}
      form.querySelector('[type=submit]').disabled=true;
      try{
        const current=await transact('readonly',store=>store.get(targetYear+':records'))||{};
        current[key(s,g,u,review)]={status,targets,officials:officialsValues,proof:file,plan,description:form.elements.description?.value||''};
        if(plan&&org&&g===0&&!review&&!current[key(2,0,u,false)]){
          current[key(2,0,u,false)]={status:'草稿',proof:plan};
        }
        await transact('readwrite',store=>store.put(current,targetYear+':records'));
        if(year===targetYear){await load();openList(s,g,'明细');}
      }catch(error){hint.textContent='保存失败，请检查浏览器存储空间后重试。';form.querySelector('[type=submit]').disabled=false;}
    };
  }
  board.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-flow')){boardOpen=false;render();flows.querySelector('[data-step="0,0"]')?.click();}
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
    if(button.dataset.open){
      const [s,g,i,action]=button.dataset.open.split(',');
      openForm(+s,+g,people(+s,+g)[+i],action);
    }
  });
  function report(){board.insertAdjacentHTML('afterbegin','<p role="alert">无法打开本机存储，当前记录无法读取或保存。</p>');}
  document.addEventListener('click',event=>{
    if(!event.target.closest('#open-annual-board'))return;
    document.querySelector('#dialog').close();
    boardOpen=true;
    render();
    board.scrollIntoView({block:'start'});
  });
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();boardOpen=false;render();});
  render();
  load().catch(report);
})();
