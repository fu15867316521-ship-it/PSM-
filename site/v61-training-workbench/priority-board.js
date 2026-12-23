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
  const examples=pages.flatMap(page=>catalog[page].slice(0,systemName==='重点风险管控'?1:undefined).map(({cards,objects},unit)=>{
    const card=cards[0];
    return {page,unit,name:card.label,note:'演示记录',step:objects[card.object][card.stages[0]],done:false};
  }));
  const state=row=>row.done?'已提交全部环节':row.step?'待'+row.step:'待核对';
  const recordTable=rows=>table(['板块','业务','对象','记录摘要','状态','操作'],rows.map(row=>[
    esc(row.page),esc(catalog[row.page][row.unit].name),esc(row.name),esc(row.note||'—'),esc(state(row)),link(work(row.page,row.unit),'进入办理')
  ]));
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
    title.textContent=page||({'#queue':'审批待办','#reports':'报表与输出'}[hash]??systemName+'看板');
    document.title=title.textContent+' · '+systemName;
    let rows=examples,warning='';
    if(!isDemo){
      try{rows=summarize(await read());}catch{rows=[];warning='<p class="notice error">无法读取本机记录。</p>';}
    }
    if(sequence!==request)return;
    const notice='<p class="notice">'+(isDemo?'当前显示演示数据，进入办理后使用原业务记录。':'当前汇总此浏览器中的业务记录，原有历史资料可在各办理页查阅。')+'</p>'+warning;
    if(hash==='#queue'){board.innerHTML=notice+panel('待核对与验收',recordTable(rows.filter(row=>!row.done&&/审核|审批|批准|验收|评审|闭环验证/.test(row.step??''))));return;}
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
    const stats=[['业务板块',pages.length],['业务事项',pages.reduce((n,p)=>n+catalog[p].length,0)],['已汇总记录',rows.length],['待处理',rows.filter(row=>!row.done).length]];
    board.innerHTML=notice+'<div class="stats">'+stats.map(([label,count])=>'<div class="stat"><span>'+label+'</span><strong>'+count+'</strong></div>').join('')+'</div>'+
      panel('待办清单',recordTable(rows.filter(row=>!row.done)));
  }
  try{if(sessionStorage.getItem('psm-first-preview-mode')==='local')mode.value='local';}catch{}
  mode.addEventListener('change',()=>{try{sessionStorage.setItem('psm-first-preview-mode',mode.value);}catch{}render();});
  for(const event of ['hashchange','pageshow','focus'])window.addEventListener(event,render);
  render();
})();
