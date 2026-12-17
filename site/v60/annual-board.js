(() => {
  const flows = document.querySelector('#flows');
  const board = document.createElement('section');
  board.id = 'annual-board';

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
        update(current);
        store.put(current,id);
      };
      transaction.oncomplete=resolve;
      transaction.onabort=transaction.onerror=()=>reject(transaction.error || read.error);
    });
  }
  const people = (s,g) => roster[s===1?1:0][g].split('\n').map(n=>n.trim()).filter(Boolean);
  const key = (s,g,unit,review) => JSON.stringify([s,g,unit,review]);
  const saved = (s,g,unit,review=false) => {
    const entry=records[key(s,g,unit,review)];
    if (entry) return entry;
    if (s===3 && !review){
      const old=records[key(0,g,unit,false)];
      if(old?.status==='已签订')return {status:'已签订',proof:old.proof};
    }
  };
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
  let activeFlow = 0;
  function render(){
    const active = indicator===0 && board.isConnected;
    board.hidden = !active;

    if(!active)return;
    board.innerHTML = '<div class="annual-top"><div><h2>'+flowTitles[activeFlow]+'</h2><p class="annual-muted">进度按实际办理记录统计 · 记录保存在当前浏览器</p></div><div class="annual-tools"><label>年度 <input id="annual-year" type="number" min="2000" max="2100" value="'+year+'"></label><button data-roster>设置名单</button></div></div>'+
      (sectionsByFlow[activeFlow].map(s=>{const section=sections[s];return '<div class="annual-section"><h3>'+year+' 年度'+section.title+'</h3><div class="annual-cards">'+section.groups.map((group,g)=>{
        const units=people(s,g);
        const metric=s===0||s===2&&g===0?'已提报':'已签订';
        return '<article class="annual-card"><h4>'+group+'</h4><button class="annual-score" data-card="'+s+','+g+',明细" aria-label="'+group+'进度明细"><strong>'+(units.length ? units.filter(u=>done(s,g,u)).length+'/'+units.length : '未设置名单')+'</strong><span>'+metric+' / 应办理</span></button><div class="annual-actions">'+section.actions[g].map(action=>'<button data-card="'+s+','+g+','+action+'">'+action+'</button>').join('')+'</div></article>';
      }).join('')+'</div></div>';}).join(''));
  }
  function openList(s,g,action){
    const section=sections[s], units=people(s,g);
    const detail=action==='明细';
    show(section.title+' · '+section.groups[g],'<div class="annual-scroll"><table><thead><tr><th scope="col">单位或人员</th><th scope="col">办理状态</th>'+(section.actions[g].includes('考核')?'<th scope="col">考核状态</th>':'')+'<th scope="col">操作</th></tr></thead><tbody>'+units.map((u,i)=>{
      const actions=detail?section.actions[g]:[action];
      return '<tr><td>'+escape(u)+'</td><td>'+escape(s===0&&saved(s,g,u)?.status==='已签订'?'已审批':saved(s,g,u)?.status || '待办理')+'</td>'+(section.actions[g].includes('考核')?'<td>'+escape(saved(s,g,u,true)?.status || '待考核')+'</td>':'')+'<td><div class="annual-actions">'+actions.map(a=>'<button data-open="'+s+','+g+','+i+','+a+'">'+a+'</button>').join('')+'</div></td></tr>';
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
    const target = s===3 ? saved(0,g,u) : undefined;
    if(s===3&&!done(0,g,u)&&!record.proof){
      show(u+' · 签订安全责任状','<p>该单位还没有提报年度安全生产目标。</p><button data-open-target="'+s+','+g+','+people(s,g).indexOf(u)+'">去提报目标</button><button data-back="'+s+','+g+'">返回名单</button>');
      return;
    }
    if(review&&!(org?done(3,g,u):done(s,g,u))){
      show(u+' · 考核','<p>完成'+(org||s===1?'签订':'提报')+'后即可登记考核。</p><button data-back="'+s+','+g+'">返回名单</button>');
      return;
    }
    const stage=review?['草稿','已提报','已审核','已审批']:org?['草稿','已提报','已审核','已审批']:['草稿',action==='签订'?'已签订':'已提报'];
    const officials=org?(sub?['部门／装置提报人','部门／装置审批人','公司级审批人']:review?['提报人','审核人','审批人']:['提报人','审核人','审批人']):s===3?['签订人']:[];
    const fields=org?['目标内容','目标值',...(review?['实际值']:[])]:[];
    if(sub)fields.unshift('上一级目标','上一级目标值');
    const inputRow=(row,i)=>'<tr><td>'+(i+1)+'</td>'+fields.map((label,j)=>'<td><input '+(review&&j<2?'readonly ':'')+'aria-label="'+label+'" value="'+escape(row[j])+'"></td>').join('')+'</tr>';
    show(u+' · '+action,'<p class="annual-muted">'+year+' 年度 · '+sections[s].groups[g]+'</p><form id="annual-form">'+
      (org?'<div class="annual-scroll"><table><thead><tr><th>序号</th>'+fields.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody id="annual-targets">'+(review?initial.map((r,i)=>inputRow([...r.slice(-2),record.targets?.find(old=>old[0]===r.at(-2)&&old[1]===r.at(-1))?.[2]],i)):initial.concat(Array(Math.max(0,5-initial.length)).fill([])).map(inputRow)).join('')+'</tbody></table></div>':'')+
      (org&&!review?'<button type="button" data-add>新增目标</button>':'')+
      '<div class="annual-fields">'+officials.map((label,i)=>'<label>'+label+'<input name="person'+i+'" value="'+escape(record.officials?.[i])+'"></label>').join('')+
      '<label>办理状态<select name="status">'+stage.map(v=>'<option '+(v===(org&&!review&&record.status==='已签订'?'已审批':record.status)?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
      (s===3&&target?.targets?.length?'<p>对应年度安全生产目标</p><ul>'+target.targets.map(r=>'<li>'+escape(r.at(-2))+'（'+escape(r.at(-1))+'）</li>').join('')+'</ul>':'')+
      (!org?'<label>内容说明<textarea name="description">'+escape(record.description)+'</textarea></label>':'')+
      fileField('proof',review?'考核兑现结果':org?'目标提报相关材料':s===3?'安全责任状签订件':s===1?'岗位人员责任状':'年度安全生产工作计划',record.proof)+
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
      if(!review&&status==='已签订'&&!file&&(s===1||s===3)){hint.textContent='请上传已签订的责任状。';return;}
      if(!review&&s===2&&status!=='草稿'&&!file){hint.textContent='请上传年度安全生产工作计划。';return;}
      if(review&&status==='已审批'&&!file&&org){hint.textContent='请上传考核兑现结果。';return;}
      form.querySelector('[type=submit]').disabled=true;
      try{
        await updateRecords(targetYear,current=>{
        if(s===0&&!review){
          const original=current[key(0,g,u,false)];
          const signatureKey=key(3,g,u,false);
          if(original?.status==='已签订'&&!current[signatureKey])current[signatureKey]={status:'已签订',proof:original.proof};
        }
        current[key(s,g,u,review)]={status,targets,officials:officialsValues,proof:file,plan,description:form.elements.description?.value||''};
        if(plan&&org&&g===0&&!review){
          const planKey=key(2,0,u,false);
          current[planKey]={...(current[planKey] || {status:'草稿'}),proof:plan};
        }
        });
        if(year===targetYear){await load();openList(s,g,'明细');}
      }catch(error){hint.textContent='保存失败，请检查浏览器存储空间后重试。';form.querySelector('[type=submit]').disabled=false;}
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
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();render();});
  window.step=function(i,j){
    if(dialog.open)dialog.close();
    openOriginalStep(i,j);
    const slot=document.querySelector('#annual-slot');
    if(slot){activeFlow=i;slot.append(board);render();}
  };
  load().catch(report);

})();
