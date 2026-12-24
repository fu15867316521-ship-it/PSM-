(() => {
  const catalog=window.psmPriorityCatalog, pages=Object.keys(catalog);
  const board=document.querySelector('#board'),mode=document.querySelector('#mode'),title=document.querySelector('#page-title');
  const systemName=document.body.dataset.workbenchTitle||'重点风险管控';
  const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  const link=(url,text)=>'<a href="'+esc(url)+'">'+esc(text)+'</a>';
  const work=(page,unit)=>page+'.html#indicator/'+unit+'/object/0';
  const panel=(name,html)=>'<section class="panel"><h2>'+esc(name)+'</h2>'+html+'</section>';
  const table=(headers,rows)=>'<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.length?rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+headers.length+'">暂无记录</td></tr>')+'</tbody></table></div>';

  function read(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('PSM-local-materials',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('submissions',{keyPath:'id'}).createIndex('objectKey','objectKey');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('submissions');
        const scan=tx.objectStore('submissions').openCursor(), rows=[];
        scan.onsuccess=()=>{
          const cursor=scan.result;
          if(!cursor)return;
          const {priority,objectKey,node,createdAt,note}=cursor.value;
          if(priority?.caseId)rows.push({priority,objectKey,node,createdAt,note});
          cursor.continue();
        };
        tx.oncomplete=()=>{db.close();resolve(rows);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  function summarize(rows){
    const cases=new Map();
    for(const row of rows){
      let key;
      try{key=JSON.parse(row.objectKey);}catch{continue;}
      if(!Array.isArray(key))continue;
      const [page,unit,object]=key, group=catalog[page]?.[unit];
      if(!group?.objects[object])continue;
      const name=row.priority.scope;
      const shared=group.shared?.title===name;
      if(!shared&&!group.cards.some(card=>card.label===name&&card.object===object))continue;
      const start=group.shared&&!shared?group.shared.end:group.name==='应急响应管理'&&row.node>0?1:0;
      const end=shared?group.shared.end:group.name==='应急响应管理'&&row.node===0?1:group.objects[object].length;
      const id=JSON.stringify([key,name,row.priority.caseId,start]);
      if(!cases.has(id))cases.set(id,{page,unit,object,name,start,end,submitted:new Set(),created:0,note:''});
      const record=cases.get(id);
      if(row.priority.submitted)record.submitted.add(row.node);
      if(row.createdAt>=record.created){record.created=row.createdAt;record.note=String(row.note??'').slice(0,80);}
    }
    return [...cases.values()].sort((a,b)=>b.created-a.created).map(row=>{
      let next=row.start;
      while(next<row.end&&row.submitted.has(next))next++;
      return {...row,step:catalog[row.page][row.unit].objects[row.object][next],done:next>=row.end};
    });
  }
  const examples=pages.flatMap((page,index)=>Array.from({length:8},(_,sample)=>{
    const units=catalog[page];
    const unit=units.length>8?Math.floor(sample*units.length/8):sample%units.length;
    const {cards,objects}=units[unit];
    const card=cards[0];
    const done=(index+sample)%5===4;
    const stage=card.stages[(index+sample)%card.stages.length];
    const area=window.psmDemoLedgerUnits[(index+sample)%8];
    return {page,unit,name:card.label,note:'演示：'+area+' · '+card.label,step:objects[card.object][stage],done,example:true};
  }));
  const state=row=>row.done?'已提交全部环节':row.step?'待'+row.step:'待核对';
  const recordTable=rows=>table(['板块','业务','对象','记录摘要','状态','操作'],rows.map(row=>[
    esc(row.page),esc(catalog[row.page][row.unit].name),esc(row.name),esc(row.note||'—'),esc(state(row)),
    row.example?'<button type="button" data-ledger-example>查看示例</button>':link(work(row.page,row.unit),'进入办理')
  ]));
  const needsReview=row=>/审核|审批|批准|验收|评审|闭环验证/.test(row.step??'');
  const followUp=row=>/整改|处置|改进|关闭/.test(row.step??'');
  const isImprovement=systemName==='吸取教训和持续改进';
  const todoGroups=isImprovement?
    [
      ['follow-up','待整改或改进',followUp], ['review','待复评或验证',needsReview],
      ['incidents','待办事故和事件',row=>row.page===pages[0]],
      ['performance','待办绩效考核',row=>row.unit===0], ['self-review','待办自评',()=>true]
    ]:[
      ['review','待审核或验收',needsReview], ['follow-up','待整改或处置',followUp],
      ['planning','待计划或编制',row=>/计划|编制|申请/.test(row.step??'')],
      ['records','待登记或上传',row=>/登记|上传|记录|台账/.test(row.step??'')],
      ['other','其他待办理',()=>true]
    ];
  function todoCounts(pending){
    const counts=todoGroups.map(()=>[]);
    for(const row of pending)counts[todoGroups.findIndex(([, ,match])=>match(row))].push(row);
    return counts;
  }
  function overview(rows,pending,categories){
    const done=rows.length-pending.length;
    const cards=[
      ['业务板块',pages.length,'个','本系统覆盖的板块','blue'],
      ['业务事项',pages.reduce((n,p)=>n+catalog[p].length,0),'项','已纳入管理的事项','orange'],
      ['已汇总记录',rows.length,'条','按业务办理记录汇总','blue'],
      ['待处理',pending.length,'条','尚有环节待提交','orange'],
      ['已办结',done,'条','全部环节已提交','green'],
      ['办结率',rows.length?Math.round(done/rows.length*100):'—',rows.length?'%':'',
        rows.length?done+' / '+rows.length+' 条已办结':'暂无办理记录','green']
    ];
    return '<div class="priority-summary"><section class="priority-kpis" aria-label="看板统计">'+
      cards.map(([label,value,unit,note,tone])=>'<div class="priority-kpi '+tone+'"><span>'+esc(label)+
        '</span><div><strong>'+value+'</strong><small>'+unit+'</small></div><p>'+esc(note)+'</p></div>').join('')+
      '</section>'+panel('待办事项','<div class="priority-todos">'+todoGroups.map(([id,label],i)=>{
        const count=categories[i].length;
        return '<a class="priority-todo'+(count?'':' is-empty')+'" href="#todo/'+id+'"><strong>'+count+
          '</strong><span>'+esc(label)+'</span></a>';
      }).join('')+'</div>')+'</div>';
  }
  function csv(rows,isDemo){
    const cell=v=>{const s=String(v??'');return '"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';};
    const lines=[['数据范围','板块','业务','对象','记录摘要','状态'],...rows.map(row=>[isDemo?'演示':'本机',row.page,catalog[row.page][row.unit].name,row.name,row.note,state(row)])];
    const url=URL.createObjectURL(new Blob(['\uFEFF',lines.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=systemName+'记录清单'+(isDemo?'（演示）':'')+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  let request=0;
  async function render(){
    const sequence=++request;
    const hash=location.hash,isDemo=mode.value==='demo';
    const index=Number(hash.match(/^#tab\/([0-6])$/)?.[1]??-1), page=pages[index];
    const todo=todoGroups.findIndex(([id])=>hash==='#todo/'+id);
    title.textContent=todo>=0?todoGroups[todo][1]:page||({'#queue':'审批待办','#reports':'报表与输出'}[hash]??systemName+'看板');
    document.title=title.textContent+' · '+systemName;
    let rows=examples,warning='';
    if(!isDemo){
      try{rows=summarize(await read());}catch{rows=[];warning='<p class="notice error">无法读取本机记录。</p>';}
    }
    if(sequence!==request)return;
    const notice=warning;
    board.classList.toggle('priority-overview', !hash);
    const pending=rows.filter(row=>!row.done);
    const categories=todoCounts(pending);
    if(todo>=0){
      board.innerHTML=notice+panel(title.textContent,'<div class="button-row"><a class="button secondary" href="'+esc(location.pathname)+'">返回看板</a></div>'+
        recordTable(categories[todo]));
      return;
    }
    if(hash==='#queue'){board.innerHTML=notice+panel('待核对与验收',recordTable(pending.filter(needsReview)));return;}
    if(hash==='#reports'){
      board.innerHTML=notice+panel(systemName+'记录清单','<div class="button-row"><button id="priority-export" type="button" class="button">导出 CSV</button><a class="button secondary" href="https://psm-output-library-fu2026.mighty-rhino-9335.chatgpt.site/library.html" target="_blank" rel="noopener">打开输出库</a></div>');
      board.querySelector('#priority-export').onclick=()=>csv(rows,isDemo);
      return;
    }
    if(page){
      board.innerHTML=notice+panel('业务台账',table(['业务','业务对象','操作'],catalog[page].map((g,i)=>[esc(g.name),esc(g.cards.map(card=>card.label).join('、')),link(work(page,i),'进入办理')])))+
        panel('办理记录',recordTable(rows.filter(row=>row.page===page)));
      return;
    }
    board.innerHTML=notice+overview(rows,pending,categories)+panel('待办清单',recordTable(pending));
  }
  try{if(sessionStorage.getItem('psm-first-preview-mode')==='local')mode.value='local';}catch{}
  mode.addEventListener('change',()=>{try{sessionStorage.setItem('psm-first-preview-mode',mode.value);}catch{}render();});
  for(const event of ['hashchange','pageshow','focus'])window.addEventListener(event,render);
  render();
})();
