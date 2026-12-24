((layouts) => {
  const layout = layouts[MATERIAL_PAGE];
  if (!layout) return;
  const flow = document.querySelector('#flows');
  const detail = document.querySelector('#detail');
  const dialog = document.querySelector('#dialog');
  const style = document.createElement('style');
  style.textContent = '#flows.priority-home{display:block;max-width:1160px;margin:0 auto}.priority-grid{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:14px}.priority-card{background:#f3f8ff;border:1px solid #bcd5f3;border-radius:8px;padding:16px;min-width:0}.priority-card h2,.priority-shared h2{font-size:17px;margin:0 0 12px}.priority-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.priority-actions button,.priority-card button,.priority-shared button{padding:7px 11px;border:1px solid #aac8eb;background:white;color:#23588c;border-radius:5px;overflow-wrap:anywhere;cursor:pointer}.priority-required{color:#a9212f!important;background:#fff5f6!important;font-weight:700}.priority-shared{margin:0 0 16px}.priority-records{display:grid;gap:8px}.priority-records h3{margin:6px 0}.priority-records ul{padding-left:20px}.priority-label{display:block;margin:10px 0}.priority-label textarea{display:block;width:100%;max-width:620px}.priority-stage .word-stage-table{overflow:auto}.priority-stage [contenteditable]{background:#eef6ff;outline-offset:-1px}@media(max-width:800px){.priority-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:540px){.priority-grid{grid-template-columns:1fr}}';
  document.head.append(style);
  const button = (label, action, required = false) => '<button type="button" data-priority="'+action+'"'+(required?' class="priority-required"':'')+'>'+(required?'<span aria-label="必填">* </span>':'')+esc(label)+'</button>';
  const object = (context) => GROUPS[context.group].objects[context.card.object];
  const key = (context) => materialObjectKey(context.group,context.card.object);
  const newId = () => crypto.randomUUID();
  const sameScope = (record, context) => record.priority?.scope === context.card.label;
  function bounds(context) {
    const shared = layout[context.group].shared;
    if (shared) return context.card.shared ? [0,shared.end] : [shared.end,object(context).steps.length];
    if (GROUPS[context.group].name === '应急响应管理') return context.requested===0 ? [0,1] : [1,object(context).steps.length];
    return [0,object(context).steps.length];
  }
  function read(context) {
    return materialDb().then(db => new Promise((resolve,reject) => {
      const req=db.transaction('submissions').objectStore('submissions').index('objectKey').getAll(key(context));
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    }));
  }
  function stages(records, id) { return records.filter(record=>record.priority?.caseId===id).sort((a,b)=>a.node-b.node); }
  function nextStage(records, context) {
    const [start,end]=bounds(context);
    for(let j=start;j<end;j++)if(!records.some(record=>record.node===j&&record.priority?.submitted))return j;
    return end;
  }
  function recordsInScope(records,context){
    const [start,end]=bounds(context);
    return records.filter(record=>sameScope(record,context)&&record.node>=start&&record.node<end);
  }
  function renderHome() {
    const view=layout[indicator];
    const columns=Math.min(view.cards.length,view.cards.length===8||view.cards.length===4?4:3);
    flow.className='priority-home';
    flow.setAttribute('aria-label','业务办理');
    flow.innerHTML=(view.shared?'<div class="priority-shared"><h2>'+esc(view.shared.title)+'</h2>'+button(object({group:indicator,card:view.cards[0]}).steps[0],'shared')+'</div>':'')+
      '<div class="priority-grid" style="--columns:'+columns+'">'+view.cards.map((card,index)=>'<article class="priority-card"><h2>'+esc(card.label)+'</h2><div class="priority-actions">'+card.stages.map(j=>button(GROUPS[indicator].objects[card.object].steps[j],index+':'+j)).join('')+'</div></article>').join('')+'</div>';
  }
  flow.addEventListener('click',event=>{
    const entry=event.target.closest('[data-priority]');if(!entry)return;
    const group=indicator,view=layout[group];
    if(entry.dataset.priority==='shared')return list({group,card:{object:0,label:view.shared.title,shared:true},requested:0});
    const [index,requested]=entry.dataset.priority.split(':').map(Number);
    list({group,card:view.cards[index],requested});
  });
  function when(context, task) {
    const loading=detail.firstElementChild;
    const current=()=>indicator===context.group&&dialog.open&&detail.firstElementChild===loading;
    return read(context).then(rows=>{if(current())task(rows);}).catch(error=>{if(current())detail.textContent=materialError(error);});
  }
  function byAction(action, handler){detail.querySelector('[data-priority="'+action+'"]')?.addEventListener('click',handler);}
  function recordSearch() {
    const field=detail.querySelector('[data-priority-search]');
    field?.addEventListener('input',()=>{
      const query=field.value.trim().toLowerCase();
      for(const item of detail.querySelectorAll('[data-priority-record]'))item.hidden=!item.dataset.priorityRecord.toLowerCase().includes(query);
    });
  }
  function list(context){
    const target=object(context).steps[context.requested];
    const title=context.card.label+' · '+target;
    show(title,'<p>正在读取本机资料…</p>');
    when(context,rows=>{
      const [start,end]=bounds(context);
      const scoped=recordsInScope(rows,context);
      const cases=[...new Set(scoped.map(record=>record.priority.caseId))].map(id=>stages(scoped,id));
      const eligible=cases.filter(chain=>nextStage(chain,context)===context.requested||chain.some(record=>record.node===context.requested));
      const shared=layout[context.group].shared;
      const ready=shared&&!context.card.shared ? [...new Set(rows.filter(record=>record.priority?.scope===shared.title&&record.node===shared.end-1&&record.priority.submitted).map(record=>record.priority.caseId))] : [];
      const legacy=rows.filter(record=>!record.priority&&!record.blankOutputVersion&&record.node>=start&&record.node<end);
      const first=context.requested===start;
      detail.innerHTML='<div class="priority-records"><label>查找记录 <input type="search" data-priority-search placeholder="原表内容、备注或日期"></label>'+
        '<div class="priority-actions">'+(first&&(!shared||context.card.shared)?button('新建记录','new'):'')+
        button('查看原有输出成果','output')+'</div>'+
        (first&&shared&&!context.card.shared?(ready.length?'<label>引用已完成的「'+esc(shared.title)+'」记录 <select data-priority-shared>'+ready.map((id,i)=>'<option value="'+i+'">'+esc(describe(stages(rows,id)[0]))+'</option>').join('')+'</select></label><div class="priority-actions">'+button('新建本栏记录','new')+'</div>':'<p>请先在共用入口完成本次前置资料。</p>'):'')+
        (eligible.length?'<ul>'+eligible.map((chain,i)=>'<li data-priority-record="'+esc(searchText(chain))+'">'+esc(describe(chain[0]))+' '+button('打开记录','case-'+i)+'</li>').join('')+'</ul>':
          '<table><thead><tr><th>办理对象</th><th>记录</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
          window.psmDemoLedgerUnits.map(unit=>'<tr data-priority-record="'+esc(unit+' '+context.card.label+' '+target)+'"><td>'+
          esc(context.card.label)+'</td><td>演示：'+esc(unit+' · '+target)+'记录</td><td>'+esc('待'+target)+
          '</td><td><button type="button" data-ledger-example>查看示例</button></td></tr>').join('')+'</tbody></table>')+
        (legacy.length?'<details><summary>查阅该原对象的历史资料（'+legacy.length+'）</summary><ul>'+legacy.map((record,i)=>'<li data-priority-record="'+esc(searchText([record]))+'">'+esc(object(context).steps[record.node]+' · '+describe(record))+' '+button('查阅','legacy-'+i)+(first&&record.node===start&&(!shared||context.card.shared)?' '+button('引用为新记录','adopt-'+i):'')+'</li>').join('')+'</ul></details>':'')+'</div>';
      recordSearch();
      byAction('output',()=>output(context.card.object));
      byAction('new',()=>open(context,newId(),start,null,ready[Number(detail.querySelector('[data-priority-shared]')?.value)]));
      eligible.forEach((chain,i)=>byAction('case-'+i,()=>overview(context,chain[0].priority.caseId,context.requested)));
      legacy.forEach((record,i)=>{
        byAction('legacy-'+i,()=>readOnly(context,record,()=>list(context)));
        byAction('adopt-'+i,()=>open(context,newId(),start,null,null,record));
      });
    });
  }
  const describe=record=>record?new Date(record.createdAt).toLocaleString('zh-CN')+(record.note?' · '+record.note.trim().slice(0,54):''):'资料记录';
  const searchText=records=>records.map(record=>[describe(record),...Object.values(record.values||{}),...(record.files||[]).map(file=>file.name)].join(' ')).join(' ');
  function overview(context,id,requested){
    show(context.card.label+' · 记录详情','<p>正在读取本机资料…</p>');
    when(context,rows=>{
      const chain=stages(recordsInScope(rows,context),id);
      if(!chain.length)return list(context);
      const next=nextStage(chain,context), [,end]=bounds(context), previous=chain[0].priority.sharedId;
      if(requested===next&&next<end)return open(context,id,next,chain.find(record=>record.node===next),previous);
      detail.innerHTML='<p>'+esc(describe(chain[0]))+'</p>'+(previous?'<details><summary>已引用的共用资料</summary><p>'+esc(describe(stages(rows,previous)[0]))+'</p></details>':'')+
        '<div class="priority-actions">'+(next<end?button(object(context).steps[next],'continue'): '<span>本记录已完成。</span>')+button('返回列表','list')+'</div>'+
        '<details open><summary>本记录已保存资料</summary><ul>'+chain.map((record,i)=>'<li>'+esc(object(context).steps[record.node])+' '+button(record.priority.submitted?'查看已提交资料':'查看草稿','read-'+i)+'</li>').join('')+'</ul></details>';
      byAction('continue',()=>open(context,id,next,chain.find(record=>record.node===next),previous));
      byAction('list',()=>list(context));
      chain.forEach((record,i)=>byAction('read-'+i,()=>readOnly(context,record,()=>overview(context,id,-1))));
    });
  }
  function original(context,j,record,editable){
    const wrapper=document.createElement('section');
    wrapper.className='word-stage-content';
    const items=WORD_STEPS[context.group][context.card.object][j];
    wrapper.innerHTML=items.map(wordItemHtml).join('');
    const referenceItems=layout[context.group].referenceItems||[];
    for(const table of wrapper.querySelectorAll('table')){
      const item=table.closest('[data-source-item]');
      table.querySelectorAll('th,td,caption').forEach((cell,index)=>{
        if(!cell.dataset.wordEdit)cell.dataset.wordEdit=(item?.dataset.sourceItem||'table')+'-all-cell-'+index;
      });
    }
    for(const field of wrapper.querySelectorAll('[data-word-edit]')){
      const id=field.dataset.wordEdit;
      field.dataset.originalText=field.textContent;
      if (Object.hasOwn(record?.values||{},id)) field.textContent=record.values[id];
      const isReference=referenceItems.includes(field.closest('[data-source-item]')?.dataset.sourceItem);
      if (editable&&!isReference&&(field.hasAttribute('contenteditable')||!field.dataset.originalText.trim())){
        field.setAttribute('contenteditable','plaintext-only');field.setAttribute('role','textbox');field.tabIndex=0;
      } else {field.removeAttribute('contenteditable');field.removeAttribute('role');field.removeAttribute('tabindex');}
    }
    return wrapper;
  }
  function filesPanel(files){
    const section=document.createElement('section');
    if (!files.length) return section;
    const list=document.createElement('ul');
    for(const file of files){
      const item=document.createElement('li'), link=document.createElement('button');
      link.type='button';link.textContent='下载 '+file.name;link.disabled=!(file.blob instanceof Blob);
      link.onclick=()=>{const url=URL.createObjectURL(file.blob), anchor=document.createElement('a');anchor.href=url;anchor.download=file.name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
      item.append(link);list.append(item);
    }
    section.append(list);return section;
  }
  function readOnly(context,record,back){
    const j=record.node;
    show(context.card.label+' · '+object(context).steps[j],'<div class="priority-stage"></div><p role="status"></p><div class="priority-actions">'+button('返回','back')+button('查看原有输出成果','output')+(record.priority?.submitted&&window.PSMCloud&&!record.cloudComplete?button('提交到公开输出库','publish',true):'')+'</div>');
    const section=detail.querySelector('.priority-stage');
    section.append(original(context,j,record,false),filesPanel(record.files||[]));
    if(record.note){const p=document.createElement('p');p.textContent=record.note;section.append(p);}
    byAction('back',back);byAction('output',()=>output(context.card.object));
    byAction('publish',async event=>{
      const trigger=event.currentTarget,status=detail.querySelector('[role=status]');trigger.disabled=true;
      try{
        const catalog=await PSMCloud.catalog();
        const entry=catalog.find(item=>item.materialPage===MATERIAL_PAGE&&item.group===context.group&&item.objectIndex===context.card.object&&item.node===j);
        if(!entry)throw Error('原输出库暂无该材料入口。');
        await PSMCloud.upload(record,entry,message=>status.textContent=message);status.textContent='已提交到公开输出库。';
      }catch(error){status.textContent=materialError(error);trigger.disabled=false;}
    });
  }
  function showReferences(form,context,id,j,sharedId){
    if(j===bounds(context)[0]&&!sharedId)return;
    const container=document.createElement('details');
    container.innerHTML='<summary>查阅本记录前序已提交资料</summary>';
    form.prepend(container);
    container.addEventListener('toggle',async()=>{
      if(!container.open||container.childElementCount>1)return;
      const result=document.createElement('div');container.append(result);
      try{
        const rows=await read(context);
        const prior=stages(rows,id).filter(record=>record.node<j&&record.priority.submitted);
        const shared=sharedId?stages(rows,sharedId).filter(record=>record.priority.submitted):[];
        for(const record of [...shared,...prior]){
          const name=document.createElement('h3');name.textContent=object(context).steps[record.node];
          const note=document.createElement('p');note.textContent=record.note||'';
          result.append(name,original(context,record.node,record,false),filesPanel(record.files||[]),note);
        }
        if(!result.childElementCount)result.textContent='暂无本记录的前序资料。';
      }catch(error){result.textContent=materialError(error);}
    });
  }
  function open(context,id,j,record,sharedId,source=record){
    show(context.card.label+' · '+object(context).steps[j],'<form class="priority-stage"><div class="priority-original"></div><label class="priority-label">选择文件（可多选） <input type="file" name="files" multiple></label><label class="priority-label">备注<textarea name="note" rows="3"></textarea></label><p role="status"></p><div class="priority-actions">'+button('保存','save',true)+button('提交本环节记录','submit',true)+button('返回列表','back')+'</div></form>');
    const form=detail.querySelector('form'), status=form.querySelector('[role=status]');
    const content=original(context,j,source,true);
    form.querySelector('.priority-original').append(content,filesPanel(source?.files||[]));
    form.elements.note.value=source?.note||'';
    showReferences(form,context,id,j,sharedId);
    byAction('back',()=>list(context));
    for(const action of ['save','submit'])byAction(action,async()=>{
      const note=form.elements.note.value.trim();
      const files=[...(source?.files||[]),...Array.from(form.elements.files.files).map(file=>({name:file.name,size:file.size,type:file.type,blob:file}))];
      const fields=[...content.querySelectorAll('[data-word-edit]')];
      if(!note&&!files.length&&!fields.some(field=>field.textContent.trim()!==field.dataset.originalText.trim())){status.textContent='请填写本环节原表、选择文件或填写备注。';return;}
      const controls=[...form.querySelectorAll('button')];controls.forEach(control=>control.disabled=true);
      try{
        const update={id:id+':'+j,objectKey:key(context),node:j,createdAt:record?.createdAt||Date.now(),note,files,
          values:Object.fromEntries(fields.map(field=>[field.dataset.wordEdit,field.textContent])),strictWordVersion:2,
          sourceItems:WORD_STEPS[context.group][context.card.object][j].map(item=>item.id),
          snapshot:window.PSMCloud?.snapshot(content),priority:{caseId:id,scope:context.card.label,revision:newId(),submitted:action==='submit',sharedId}};
        await save(context,update,record);
        if(!form.isConnected||!dialog.open)return;
        if(action==='submit')overview(context,id,-1);
        else {open(context,id,j,update,sharedId);detail.querySelector('[role=status]').textContent='已保存本环节草稿。';}
      }catch(error){status.textContent=materialError(error);controls.forEach(control=>control.disabled=false);}
    });
  }
  async function save(context,update,originalRecord){
    const db=await materialDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('submissions','readwrite'), store=tx.objectStore('submissions');
      let message='本机保存失败。';
      const req=store.index('objectKey').getAll(key(context));
      tx.oncomplete=resolve;tx.onabort=()=>reject(Error(message));tx.onerror=()=>reject(Error(message));
      req.onsuccess=()=>{
        const rows=req.result, entries=stages(recordsInScope(rows,context),update.priority.caseId);
        const current=entries.find(record=>record.node===update.node);
        const shared=layout[context.group].shared;
        const sharedReady=!shared||context.card.shared||rows.some(record=>record.priority?.caseId===update.priority.sharedId&&record.priority?.scope===shared.title&&record.node===shared.end-1&&record.priority.submitted);
        if(!sharedReady||nextStage(entries,context)!==update.node||current?.priority.revision!==originalRecord?.priority.revision){
          message='记录已更新或前置资料未完成，请返回列表核对。';tx.abort();return;
        }
        store.put(update);
      };
    });
  }
  window.addEventListener('hashchange',renderHome);
  renderHome();
})({
  "设备完整性": [
    {
      "cards": [
        {
          "label": "基础信息",
          "object": 0,
          "stages": [
            0
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "设备采购",
          "object": 0,
          "stages": [
            0
          ]
        },
        {
          "label": "设备设施入库、验收",
          "object": 1,
          "stages": [
            0
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "设备安装",
          "object": 0,
          "stages": [
            0,
            1
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "设备缺陷",
          "object": 0,
          "stages": [
            0,
            2,
            4,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "检验测试",
          "object": 0,
          "stages": [
            0,
            1
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "维护、保养",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            3
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "检验维修",
          "object": 0,
          "stages": [
            0,
            2,
            3
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "泄漏",
          "object": 0,
          "stages": [
            0
          ]
        },
        {
          "label": "腐蚀监测",
          "object": 1,
          "stages": [
            0,
            1
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "特种设备",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            3
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "小接管",
          "object": 0,
          "stages": [
            0,
            3,
            4
          ]
        },
        {
          "label": "带压堵漏等高风险设备",
          "object": 1,
          "stages": [
            0,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "32类安全设施",
          "object": 0,
          "stages": [
            0,
            2,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "五定三过滤",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "检测仪表",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            4,
            5
          ]
        },
        {
          "label": "逻辑控制器",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            4,
            5
          ]
        },
        {
          "label": "执行元件",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            4,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "气体报警仪",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "设备数据库",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            5
          ]
        }
      ]
    }
  ],
  "操作安全": [
    {
      "cards": [
        {
          "label": "操作规程",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            5
          ]
        },
        {
          "label": "工艺卡片",
          "object": 1,
          "stages": [
            0,
            1,
            2,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "开停车",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            4
          ]
        },
        {
          "label": "界面交接",
          "object": 1,
          "stages": [
            1,
            3
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "生产交接班",
          "object": 0,
          "stages": [
            0,
            1,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "工艺巡检",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "报警",
          "object": 0,
          "stages": [
            0,
            1,
            3
          ]
        },
        {
          "label": "联锁",
          "object": 1,
          "stages": [
            0,
            1,
            2
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "异常工况",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            3
          ]
        }
      ]
    }
  ],
  "作业安全": [
    {
      "cards": [
        {
          "label": "动火作业",
          "object": 0,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "受限空间作业",
          "object": 1,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "盲板抽堵作业",
          "object": 2,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "高处作业",
          "object": 3,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "吊装作业",
          "object": 4,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "临时用电作业",
          "object": 5,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "动土作业",
          "object": 6,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "断路作业",
          "object": 7,
          "stages": [
            0,
            2,
            4,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "管线打开",
          "object": 0,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "带压堵漏",
          "object": 1,
          "stages": [
            0,
            2,
            4,
            5
          ]
        },
        {
          "label": "化学清洗",
          "object": 2,
          "stages": [
            0,
            2,
            4,
            5
          ]
        }
      ]
    }
  ],
  "相关方": [
    {
      "cards": [
        {
          "label": "服务商",
          "object": 0,
          "stages": [
            0,
            3,
            4,
            5
          ]
        },
        {
          "label": "承包商",
          "object": 1,
          "stages": [
            0,
            3,
            4,
            5
          ]
        },
        {
          "label": "供应商",
          "object": 2,
          "stages": [
            0,
            3,
            4,
            5
          ]
        },
        {
          "label": "其他人员",
          "object": 3,
          "stages": [
            0,
            3,
            4,
            5
          ]
        }
      ]
    }
  ],
  "化学品安全和危险化学品重大危险源": [
    {
      "cards": [
        {
          "label": "分析药剂",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            4
          ]
        },
        {
          "label": "分析、化验",
          "object": 1,
          "stages": [
            0,
            1,
            2,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "鉴定和分类",
          "object": 0,
          "stages": [
            0,
            2,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "库房管理",
          "object": 0,
          "stages": [
            0,
            2,
            3,
            4
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "剧毒化学品",
          "object": 0,
          "stages": [
            0,
            2,
            3,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "主要负责人",
          "object": 0,
          "stages": [
            3,
            4
          ]
        },
        {
          "label": "技术负责人",
          "object": 0,
          "stages": [
            3,
            4
          ]
        },
        {
          "label": "操作负责人",
          "object": 0,
          "stages": [
            3,
            4
          ]
        }
      ],
      "shared": {
        "title": "包保责任履职",
        "end": 3
      }
    },
    {
      "cards": [
        {
          "label": "风险分析",
          "object": 0,
          "stages": [
            0,
            2
          ]
        },
        {
          "label": "作业许可",
          "object": 1,
          "stages": [
            0,
            4
          ]
        },
        {
          "label": "巡检",
          "object": 2,
          "stages": [
            0,
            4
          ]
        },
        {
          "label": "应急演练",
          "object": 3,
          "stages": [
            0,
            5
          ]
        },
        {
          "label": "监测预警系统",
          "object": 4,
          "stages": [
            0,
            3
          ]
        }
      ]
    }
  ],
  "变更管理": [
    {
      "cards": [
        {
          "label": "工艺技术变更",
          "object": 0,
          "stages": [
            0,
            2,
            4,
            6
          ]
        },
        {
          "label": "设备设施变更",
          "object": 1,
          "stages": [
            0,
            2,
            4,
            6
          ]
        },
        {
          "label": "管理变更",
          "object": 2,
          "stages": [
            0,
            2,
            4,
            6
          ]
        }
      ]
    }
  ],
  "应急准备与响应": [
    {
      "cards": [
        {
          "label": "综合应急预案",
          "object": 0,
          "stages": [
            1,
            2,
            3
          ]
        },
        {
          "label": "专项应急预案",
          "object": 0,
          "stages": [
            1,
            2,
            3
          ]
        },
        {
          "label": "现场处置方案",
          "object": 0,
          "stages": [
            1,
            2,
            3
          ]
        }
      ],
      "shared": {
        "title": "应急预案",
        "end": 1
      }
    },
    {
      "cards": [
        {
          "label": "应急物资",
          "object": 0,
          "stages": [
            0,
            1,
            4,
            5
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "应急演练",
          "object": 0,
          "stages": [
            0,
            2,
            3
          ]
        }
      ]
    },
    {
      "cards": [
        {
          "label": "应急响应",
          "object": 0,
          "stages": [
            0,
            1,
            2,
            3
          ]
        }
      ]
    }
  ],
  "事故和事件": [
    {
      "cards": [
        {
          "label": "事故",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            6
          ]
        },
        {
          "label": "事件",
          "object": 1,
          "stages": [
            0,
            1,
            3,
            6
          ]
        }
      ],
      "referenceItems": [
        "d5-t1",
        "d5-t2",
        "d5-t3",
        "d5-t4"
      ]
    }
  ],
  "绩效评估与持续改进": [
    {
      "cards": [
        {
          "label": "绩效考核",
          "object": 0,
          "stages": [
            0,
            2,
            3,
            4
          ]
        }
      ],
      "referenceItems": [
        "d5-t5"
      ]
    },
    {
      "cards": [
        {
          "label": "标准化自评",
          "object": 0,
          "stages": [
            0,
            1,
            3,
            5
          ]
        }
      ],
      "referenceItems": []
    }
  ]
});
