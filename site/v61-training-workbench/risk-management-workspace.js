(() => {
  const information=MATERIAL_PAGE==='安全生产信息与合规审核';
  const key='psm-risk-management-v1:'+MATERIAL_PAGE;
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const flow=document.querySelector('#flows'),board=document.createElement('section');
  const dialog=document.querySelector('#dialog'),detail=document.querySelector('#detail');
  board.id='risk-management-workspace';
  flow.after(board);
  const styles=document.createElement('style');
  styles.textContent='#flows[hidden]{display:none!important}#risk-management-workspace{max-width:1100px;margin:0 auto 24px;padding:16px;border:1px solid #d7e4f3;border-radius:9px;background:white;color:#20384f}#risk-management-workspace article{padding:16px;text-align:center;background:#f7faff;border:1px solid #b8cde6;border-radius:7px}#risk-management-workspace h3{margin:0 0 14px}.risk-work-actions{display:flex;justify-content:center;flex-wrap:wrap;gap:8px}.risk-work-form{margin:12px 0;padding:14px;background:#f7faff;border:1px solid #d5e4f4;border-radius:7px}.risk-work-form .risk-work-actions{justify-content:flex-start;margin:12px 0}.risk-work-form label{display:block;margin:8px 0}.risk-work-form input,.risk-work-form select,.risk-work-form textarea{display:block;max-width:100%;font:inherit;padding:6px;border:1px solid #b8cce4;background:white;border-radius:4px}.risk-work-form textarea{width:min(100%,640px)}.risk-table{overflow:auto}.risk-work-form table{width:100%;border-collapse:collapse}.risk-work-form th,.risk-work-form td{border:1px solid #d5e4f4;padding:6px;text-align:left}.risk-work-form th{background:#edf4fd}.risk-work-form details{margin:8px 0}.risk-inline-field{display:inline-block;min-width:100px;min-height:1em;border-bottom:1px solid #92b0d2;white-space:pre-wrap}.risk-file-list{white-space:pre-wrap;overflow-wrap:anywhere}#risk-management-workspace button,.risk-work-form button{font:inherit;padding:6px 12px;border:1px solid #b8cde6;border-radius:6px;color:#24558a;background:#f5f9ff;cursor:pointer}#risk-management-workspace .primary,.risk-work-form .primary{background:#235fa8;color:white}';
  document.head.append(styles);

  const steps=(g,i)=>GROUPS[g].objects[i].steps;
  const records=(g,i)=>read().filter(r=>r.group===g&&r.object===i);
  const isHazop=(g)=>!information&&g===2;
  const inspection=(g)=>!information&&g===1;
  const inspectionScopes=['公司级','部门级','装置／车间级'];
  const inScope=(g,row,scope)=>!inspection(g)||inspectionScopes.includes(scope)&&row.inspectionScope===scope;
  const raw=(g,i,j)=>WORD_STEPS[g][i][j];
  function ownItems(g,i,j){
    if(information&&[0,1].includes(g)&&j===3)return raw(g,i,0);
    return raw(g,i,j);
  }
  function explanatory(g,i,j){
    if(information&&g===0){
      return ['沿原目录登记已有资料。','只登记原识别材料，矩阵中的判断以已有资料及人工填写为准。',
        '查阅目录中已有的存放地点及附件。','只更正实际发生变化的目录内容，原记录及附件可从下方查看。',
        '查阅同一目录及前序材料。','查阅同一目录及前序材料。'][j];
    }
    if(information&&g===1)return [
      '实施时间和识别日期按原表分别填写。','对照同一条目及对应文本，提交已有评价材料。',
      '查阅已有目录和原文材料。','在同一原表内更新目录和文本。旧文本对应的评价材料继续保留。',
      '查阅更新后的文本和前序评价材料，提交已有审核依据。'][j];
    if(information)return j===3?'仅已审批的对应版本可以登记发布。':j===4?'查阅对应已发布版本及原材料。':'';
    if(g===0)return ['按原清单填写单元及对象信息。','在原清单登记危害因素及后果。','风险等级按已有判断依据填写。','在两张原清单中分别登记对应措施。','按已有评审批准材料登记。','查阅对应清单及原材料。'][j];
    if(g===1)return j===2?'仅登记实际发现的问题及已有闭环依据。提交资料后，系统不自动判为整改完成。':j===3?'查阅原排查及整改资料，当前无独立统计表或计算口径。':'';
    return '提交后保存本份 HAZOP 分析报告及材料，状态仅表示资料已提交。';
  }
  document.body.classList.add('risk-card-page');
  styles.textContent+=`
   .risk-card-page #objects{display:none!important}
   #risk-management-workspace{max-width:1150px}
   #risk-management-workspace .risk-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
   #risk-management-workspace .risk-card-grid.single{grid-template-columns:minmax(0,1fr)}
   #risk-management-workspace article{background:#f7faff;border-color:#d9e5f2}
   #risk-management-workspace button{background:white;color:#235792;border-color:#b9d1ed}
   #risk-management-workspace .inspection-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
   #risk-management-workspace .inspection-grid .risk-work-actions{flex-direction:column;max-width:180px;margin:auto}
   @media(max-width:600px){#risk-management-workspace :is(.risk-card-grid,.inspection-grid){grid-template-columns:1fr}}
  `;
  function render(){
    flow.hidden=true;
    flow.replaceChildren();
    const g=indicator;
    const make=(i,name,indexes)=>'<article><h3>'+esc(name)+'</h3><div class="risk-work-actions">'+indexes.map(j=>
      '<button type="button" data-risk-object="'+i+'" data-risk-stage="'+j+'">'+esc(steps(g,i)[j])+'</button>').join('')+'</div></article>';
    let cards=[];
    if(information&&g===0)cards=GROUPS[g].objects.map((o,i)=>make(i,o.name,[0,1,3,5]));
    if(information&&g===1)cards=[make(0,'法律法规标准',[0,1,3,4])];
    if(information&&g===2)cards=[make(0,'安全生产规章制度',[0,1,2,4])];
    if(!information&&g===0)cards=GROUPS[g].objects.map((o,i)=>make(i,o.name,[0,1,4,5]));
    if(inspection(g)){
      board.innerHTML='<h3>隐患排查</h3><div class="inspection-grid">'+inspectionScopes.map((scope,n)=>
        '<article><h3>'+scope+'</h3><div class="risk-work-actions">'+[0,1,2].map(j=>
          '<button type="button" data-risk-object="0" data-risk-stage="'+j+'" data-inspection-scope="'+n+'">'+esc(steps(g,0)[j])+'</button>'
        ).join('')+'</div></article>').join('')+'</div>';
      return;
    }
    if(isHazop(g))cards=[make(0,'工艺危害分析',[0])];
    board.innerHTML='<div class="risk-card-grid'+(cards.length===1?' single':'')+'">'+cards.join('')+'</div>';
  }
  function entryStages(g,j){
    if(information&&g===0&&[1,3].includes(j)||information&&g===1&&j===1)return [j,j+1];
    if(!information&&g===0&&j===1)return [1,2,3];
    if(information&&g===2&&j===2)return [2,3];
    return [j];
  }
  function knownFindings(g,i,row){
    if(information||g!==1||!row?.stages?.[1]?.submitted)return [];
    const values=row.stages[1].values||{};
    const source=raw(g,i,1).find(item=>item.id==='d2-t17');
    const wrap=document.createElement('div');wrap.innerHTML=source.rendered;
    const table=wrap.querySelector('table');
    const summary=table.rows[table.rows.length-1].cells[0];
    const summaryText=String(values[summary.dataset.wordEdit]||'').replace(/^检查问题汇总[：:]?\s*/,'').trim();
    const findings=bindingRows(g,i,2,wrap,row).filter(result=>{
      const value=String(values[result.key]||'').trim();
      return /^(不符合|不合格|存在隐患|发现隐患|发现问题|存在问题|待整改)(?:[：:，,、。\s]|$)/.test(value);
    });
    if(summaryText&&summary.dataset.wordEdit&&!/^(无|无隐患|无整改事项|未发现隐患|无问题|未发现问题)[。！.]?$/.test(summaryText)){
      findings.push({key:summary.dataset.wordEdit,name:'检查问题汇总 · '+summaryText});
    }
    return findings;
  }
  function showList(g,i,j=0,scope){
    const back=()=>showList(g,i,j,scope);
    const allowed=entryStages(g,j);
    const eligible=r=>Number.isInteger(r.next)&&allowed.includes(r.next);
    const visible=r=>eligible(r)||allowed.some(step=>r.stages?.[step]?.submitted)||
      information&&g===2&&j===1&&r.reviewHistory?.length;
    const all=records(g,i);
    const rows=all.filter(r=>inScope(g,r,scope)&&visible(r));
    const legacy=inspection(g)&&j===0?all.filter(r=>!inspectionScopes.includes(r.inspectionScope)):[];
    const legacyPanel=inspection(g)&&j===0?'<details><summary>历史资料</summary>'+
      '<button type="button" data-legacy-submissions>查阅原有提交</button>'+
      (legacy.length?'<h4>未注明检查组织层级的记录</h4><ul>'+
        legacy.map(r=>'<li>'+esc(r.name)+' <button type="button" data-scope-legacy="'+esc(r.id)+'">核对原记录</button></li>').join('')+
        '</ul>':'')+'</details>':'';
    show(GROUPS[g].objects[i].name+(scope?' · '+scope:'')+' · '+steps(g,i)[j],'<section class="risk-work-form"><div class="risk-work-actions">'+
      (j===0?'<button type="button" class="primary" data-new>新建记录</button>':'')+
      '<button type="button" data-preview>查看原表和材料</button><button type="button" data-output="'+i+'">原有输出成果</button>'+
      (inspection(g)?'':'<button type="button" data-history>查阅历史提交</button>')+'</div>'+
      (rows.length?'<div class="risk-table"><table><thead><tr><th scope="col">记录</th><th scope="col">当前状态</th><th scope="col">操作</th></tr></thead><tbody>'+rows.map(r=>
        '<tr><td>'+esc(r.name)+'</td><td>'+esc(state(g,i,r))+'</td><td><button type="button" data-open="'+esc(r.id)+'">'+
        (eligible(r)?'打开记录':'查阅')+'</button></td></tr>').join('')+'</tbody></table></div>':
        '<div class="risk-table"><table><thead><tr><th scope="col">记录</th><th scope="col">当前状态</th><th scope="col">操作</th></tr></thead><tbody>'+
        window.psmDemoLedgerUnits.map(unit=>'<tr><td>'+esc('演示：'+unit+' · '+(scope?scope+' · ':'')+GROUPS[g].objects[i].name+'记录')+'</td><td>'+
        esc('待'+steps(g,i)[j])+'</td><td><button type="button" data-ledger-example>查看示例</button></td></tr>').join('')+'</tbody></table></div>')+legacyPanel+'</section>');
    detail.querySelector('[data-new]')?.addEventListener('click',()=>open(g,i,0,null,false,back,scope));
    detail.querySelector('[data-preview]').onclick=()=>open(g,i,j,null,true,back,scope);
    detail.querySelector('[data-history]')?.addEventListener('click',()=>history(g,i,null,back));
    detail.querySelector('[data-legacy-submissions]')?.addEventListener('click',()=>history(g,i,null,back));
    detail.querySelectorAll('[data-scope-legacy]').forEach(b=>b.onclick=()=>{
      const row=records(g,i).find(r=>r.id===b.dataset.scopeLegacy&&!inspectionScopes.includes(r.inspectionScope));
      if(row&&inspectionScopes.includes(scope))showRead(g,i,row,'unassigned',back,scope);else back();
    });
    detail.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
      const row=records(g,i).find(r=>r.id===button.dataset.open);
      if(!row||!inScope(g,row,scope)||!visible(row))return back();
      if(eligible(row))return open(g,i,row.next,row,false,back,scope);
      showRead(g,i,row,information&&g===2&&j===1?'review':'all',back,scope);
    });
  }
  function canReviewInspection(g,row){
    return !information&&g===1&&row?.next>=3&&row.stages?.[2]?.submitted===true;
  }
  function showRead(g,i,row,mode,back,scope){
    const isRisk=!information&&g===0;
    const fixed=(array)=>array.filter(index=>row.stages?.[index]);
    const saved=Object.keys(row.stages||{}).map(Number).filter(j=>Number.isInteger(j)&&j>=0&&j<steps(g,i).length);
    const newest=isRisk?[3,2,1,0].find(j=>row.stages?.[j]):undefined;
    const indexes=(mode==='text'?[]:mode==='review'?fixed([0,1]):mode==='closure'?fixed([1,2]):isRisk?
      (newest===undefined?[]:[newest]):saved).filter(j=>!row.stages[j]?.noHazard);
    const files=viewAttachments(row,steps(g,i).length).filter(entry=>
      mode==='text'?[0,3].includes(entry.index):mode==='review'?[0,1].includes(entry.index):mode==='closure'?[1,2].includes(entry.index):true);
    const historyRows=mode==='review'||mode==='all'?row.reviewHistory||[]:[];
    show(esc(GROUPS[g].objects[i].name),' <section class="risk-work-form"><h3>'+esc(row.name)+'</h3><p>'+esc(state(g,i,row))+'</p>'+
      (!information&&g===1&&row.stages?.[2]?.noHazard?'<p>本次已登记无整改事项。</p>':'')+
      indexes.map((index,n)=>{
        const label=isRisk?'可接受与不可接受风险原清单':mode==='review'&&index===0?'制度编制原件':index===1&&mode==='review'?'评审修订原件':steps(g,i)[index]+'资料';
        return '<details data-read-index="'+index+'" '+(n===0?'open':'')+'><summary>'+esc(label)+'</summary>'+tableArea(ownItems(g,i,index),'data-read')+
         (row.stages[index].note?'<p class="risk-file-list">'+esc(row.stages[index].note)+'</p>':'')+'</details>';
      }).join('')+
      historyRows.map((packet,n)=>'<details data-review-packet="'+n+'"><summary>退回前第 '+(n+1)+' 次送审原件</summary>'+
        [0,1].map(index=>tableArea(raw(g,i,index),'data-packet-stage="'+index+'"')).join('')+'</details>').join('')+
      (files.length?'<h4>原有材料</h4><ul>'+files.map(({file,index,historical},k)=>'<li>'+esc((historical?'历史 · ':'')+steps(g,i)[index])+
       ' <button type="button" data-read-file="'+k+'">下载 '+esc(file.name)+'</button>'+ (file.reference?' · '+esc(file.reference):'')+'</li>').join('')+'</ul>':
       mode==='text'?'<p>本记录暂无关联法规文本。</p>':'')+
      (mode==='list'||mode==='all'?'<details><summary>提交已办材料到输出库</summary><div class="risk-work-actions">'+
        saved.filter(j=>row.stages[j].submitted).map(j=>'<button type="button" data-read-cloud="'+j+'">提交'+esc(steps(g,i)[j])+'资料</button>').join('')+'</div></details>':'')+
      '<div class="risk-work-actions">'+(mode==='unassigned'?'<button type="button" data-assign-scope>确认归入'+esc(scope)+'</button>':'')+
      (mode!=='unassigned'&&canReviewInspection(g,row)?'<button type="button" data-inspection-analysis>统计分析</button>':'')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p></section>');
    const status=detail.querySelector('[role=status]');
    detail.querySelectorAll('[data-read-index]').forEach(node=>{
      const j=Number(node.dataset.readIndex);
      setup(node.querySelector('[data-read]'),ownItems(g,i,j),row.stages[j].values||{},false);
    });
    detail.querySelectorAll('[data-review-packet]').forEach(node=>{
      const prior=historyRows[Number(node.dataset.reviewPacket)];
      for(const j of [0,1])setup(node.querySelector('[data-packet-stage="'+j+'"]'),raw(g,i,j),prior[j]?.values||{},false);
    });
    detail.querySelectorAll('[data-read-file]').forEach(b=>b.onclick=async()=>{
      const entry=files[Number(b.dataset.readFile)];
      try{download(await stored(entry.file),entry.file.name);}catch(e){status.textContent=e.message;}
    });
    detail.querySelectorAll('[data-read-cloud]').forEach(b=>b.onclick=()=>sendExisting(g,i,Number(b.dataset.readCloud),row,b,status));
    detail.querySelector('[data-inspection-analysis]')?.addEventListener('click',()=>{
      const latest=records(g,i).find(r=>r.id===row.id);
      if(!latest||!inScope(g,latest,scope)||!canReviewInspection(g,latest))return back();
      open(g,i,3,latest,true,()=>showRead(g,i,latest,mode,back,scope),scope);
    });
    detail.querySelector('[data-assign-scope]')?.addEventListener('click',()=>{
      const all=read(),latest=all.find(r=>r.id===row.id&&r.group===g&&r.object===i);
      if(!latest||latest.revision!==row.revision||inspectionScopes.includes(latest.inspectionScope)||!inspectionScopes.includes(scope)){
        status.textContent='记录已变更，请返回列表重试。';return;
      }
      try{
        localStorage.setItem(key,JSON.stringify(all.map(r=>r===latest?{...latest,inspectionScope:scope,revision:crypto.randomUUID()}:r)));
        back();
      }catch(e){status.textContent=e.message;}
    });
    detail.querySelector('[data-back]').onclick=back;
  }
  function state(g,i,r){
    if(r.returned)return '已退回编制';
    if(r.next>=steps(g,i).length)return !information&&g===1?'排查资料已登记':'已办结';
    if(information&&g===2&&r.next===3)return '已审批，待发布';
    return '待'+steps(g,i)[r.next];
  }
  async function disk(mode,operation){
    const db=await materialDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('submissions',mode),request=operation(tx.objectStore('submissions'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=tx.onerror=()=>reject(tx.error||request.error);
    });
  }
  async function saveFile(file){
    const id='risk-management-file:'+crypto.randomUUID();
    await disk('readwrite',store=>store.put({id,blob:file}));
    return {id,name:file.name};
  }
  async function stored(meta){
    const result=await disk('readonly',store=>store.get(meta.id));
    if(!result?.blob)throw Error('无法读取文件 '+meta.name+'。');
    return result.blob;
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function renderItems(items){return items.map(wordItemHtml).join('');}
  function tableArea(items,attr){return '<div class="word-stage-content risk-table" '+attr+'>'+renderItems(items)+'</div>';}
  function riskAccess(item,column,stage){
    const acceptable=['d2-t13','d2-t15'].includes(item.id);
    const allowed=acceptable?[[0,1],[2,3],[4],[5,6,7,8,9]]:[[0],[1,2],[],[3,4,5,6,7]];
    return allowed[stage]?.includes(column);
  }
  function setup(host,items,values,editable,scope){
    for(const item of items){
      const wrap=host.querySelector('[data-source-item="'+item.id+'"]');
      if(!wrap)continue;
      if(scope?.risk&&item.type==='table'){
        for(const [index,row] of [...wrap.querySelector('table').rows].entries()){
          for(const [position,cell] of [...row.cells].entries()){
            const model=item.rows[index]?.[position];
            if(!model||!riskAccess(item,model.col,scope.stage)){
              cell.removeAttribute('contenteditable');cell.removeAttribute('tabindex');cell.removeAttribute('role');
            }
          }
        }
      }
      if(scope?.risk&&item.type!=='table'&&/^企业名称：|^运行部\/车间：/.test(item.text)){
        const field=document.createElement('span');
        field.dataset.wordEdit=item.id+'-original-position';
        field.className='risk-inline-field';
        field.setAttribute('aria-label',item.text.trim());
        field.setAttribute('contenteditable','plaintext-only');
        field.setAttribute('role','textbox');field.tabIndex=0;
        wrap.append(' ',field);
        if(scope.stage!==0){field.removeAttribute('contenteditable');field.removeAttribute('tabindex');field.removeAttribute('role');}
      }
    }
    const fields=[...host.querySelectorAll('[data-word-edit]')];
    const originals={};
    for(const cell of fields){
      const id=cell.dataset.wordEdit;
      originals[id]=cell.textContent;
      if(Object.hasOwn(values,id))cell.textContent=values[id];
      if(!editable){cell.removeAttribute('contenteditable');cell.removeAttribute('tabindex');cell.removeAttribute('role');}
    }
    return ()=>{
      const result={...values};
      for(const cell of fields){
        if(cell.hasAttribute('contenteditable')&&cell.innerText.trim()!==originals[cell.dataset.wordEdit].trim()){
          result[cell.dataset.wordEdit]=cell.innerText;
        }else if(cell.hasAttribute('contenteditable'))delete result[cell.dataset.wordEdit];
      }
      return result;
    };
  }
  function savedContext(g,i,j,row){
    if(!row)return [];
    if(information&&g<2){
      const indexes=j>=3?[0,3]:[0];
      return indexes.filter(index=>index!==j&&row.stages?.[index]).map(index=>({index,items:raw(g,i,0),values:row.stages[index].values}));
    }
    if(!information&&g===0){
      if(j<4)return [];
      const index=[3,2,1,0].find(index=>row.stages?.[index]);
      return index===undefined?[]:[{index,items:raw(g,i,0),values:row.stages[index].values}];
    }
    return Array.from({length:j},(_,index)=>index).filter(index=>row.stages?.[index]&&!row.stages[index].noHazard&&raw(g,i,index).length)
      .map(index=>({index,items:raw(g,i,index),values:row.stages[index].values}));
  }
  function bindingRows(g,i,j,host,row){
    if(information&&g===1){
      const current=host.querySelector('[data-source-item=d2-t7] table');
      const stored=row?.stages?.[j>=3&&row.stages?.[3]?3:0]?.values||{};
      const source=raw(1,0,0).find(item=>item.id==='d2-t7');
      const view=document.createElement('div');
      view.innerHTML=source.rendered;
      const table=current||view.querySelector('table');
      return source.rows.flatMap((cells,index)=>{
        const position=cells.findIndex(c=>c.col===1);
        if(position<0||index===0)return [];
        const field=table.rows[index].cells[position],id=field.dataset.wordEdit;
        if(!id)return [];
        const name=(current?field.innerText:stored[id]||field.innerText).trim();
        return name?[{key:id,name:'原表第 '+(index+1)+' 行 · '+name}]:[];
      });
    }
    if(!information&&g===1&&j===2&&row?.stages?.[1]){
      const source=raw(1,0,1).find(item=>item.id==='d2-t17'),host=document.createElement('div');
      host.innerHTML=source.rendered;
      return source.rows.flatMap((cells,index)=>{
        const position=cells.findIndex(c=>c.col===3), tr=host.querySelector('table').rows[index];
        if(index<2||position<0)return [];
        const field=tr.cells[position],id=field.dataset.wordEdit;
        const value=row.stages[1].values[id]?.trim();
        return value?[{key:id,name:'检查结论 · '+value}]:[];
      });
    }
    return [];
  }
  function viewAttachments(row,j){
    const results=[];
    for(const saved of row?.reviewHistory||[]){
      for(const index of [0,1])for(const file of saved[index]?.files||[])results.push({index,file,historical:true});
    }
    for(const [index,saved] of Object.entries(row?.stages||{})){
      if(Number(index)>j)continue;
      for(const file of saved.files||[])results.push({index:Number(index),file});
    }
    return results;
  }
  const needsEvidence=(g,j)=>j===0||information&&g===2&&[1,2,3].includes(j)||
    information&&g===1&&[1,4].includes(j)||!information&&g===0&&j===4;
  function submitLabel(g,j){
    if(information&&g===2)return ['提交审核修订','审核修订完成','确认审批通过','发布','提交监督考核材料'][j];
    if(!information&&g===0&&j===4)return '确认评审批准';
    return '提交本环节记录';
  }
  function history(g,i,j,back=()=>dialog.close()){
    show('原有提交记录','<section class="risk-work-form"><div data-legacy>正在查找本机历史资料…</div><button type="button" data-back>返回</button></section>');
    detail.querySelector('[data-back]').onclick=back;
    const host=detail.querySelector('[data-legacy]');
    disk('readonly',store=>store.index('objectKey').getAll(materialObjectKey(g,i))).then(rows=>{
      if(!host.isConnected)return;
      host.replaceChildren();
      const matching=rows.filter(r=>(j===null||r.node===j)&&Number.isInteger(r.node)&&r.node>=0&&r.node<steps(g,i).length&&!r.blankOutputVersion&&(!isHazop(g)||!r.cloudRequest||r.cloudComplete)).sort((a,b)=>b.createdAt-a.createdAt);
      for(const record of matching){
        const stage=record.node;
        const section=document.createElement('section'),title=document.createElement('h4');
        title.textContent=new Date(record.createdAt).toLocaleString('zh-CN')+(record.cloudComplete?' · 已提交公开输出库':' · 本机历史记录');
        section.append(title);
        const note=document.createElement('p');note.textContent=record.note||'';section.append(note);
        const items=ownItems(g,i,stage);
        if(!isHazop(g)&&items.length){
          const old=document.createElement('details');old.innerHTML='<summary>查看保存的原表内容</summary>'+tableArea(items,'data-old');
          setup(old.querySelector('[data-old]'),items,record.values||{},false);
          section.append(old);
        }
        for(const file of record.files||[]){
          const button=document.createElement('button');button.type='button';button.textContent='下载 '+file.name;
          button.onclick=()=>download(file.blob||file,file.name);section.append(button);
        }
        if(record.cloudId){
          const link=document.createElement('a');
          link.href=PSMCloud.base+'/library.html#record='+encodeURIComponent(record.cloudId);
          link.target='_blank';link.rel='noopener';link.textContent='查看输出库记录';section.append(link);
        }
        host.append(section);
      }
      if(!matching.length)host.textContent='本机暂无本环节的历史提交。公开资料仍可从顶部输出库查阅。';
    }).catch(e=>{host.textContent=e.message;});
  }

  function open(g,i,j,row=null,preview=false,back=()=>showList(g,i),scope){
    const scopeAllowed=!inspection(g)||inspectionScopes.includes(scope)&&(!row||inScope(g,row,scope));
    const editable=!preview&&scopeAllowed&&(!row?j===0:row.next===j);
    const closure=!information&&g===1&&j===2;
    const noFindings=closure&&editable&&!knownFindings(g,i,row).length;
    const items=noFindings?[]:ownItems(g,i,j), prior=savedContext(g,i,j,row);
    const tableScope=!information&&g===0?{risk:true,stage:j}:null;
    const inheritedIndex=!information&&g===0&&j<4?j-1:information&&g<2&&j===3?0:null;
    const upstream=row?.stages?.[j]?.values||(inheritedIndex!==null?row?.stages?.[inheritedIndex]?.values:null)||{};
    const attachments=viewAttachments(row,j);
    const referenceFiles=attachments.filter(item=>item.index!==j||item.historical);
    const bind=information&&g===1||!information&&g===1&&j===2;
    const submit=submitLabel(g,j);
    show(GROUPS[g].objects[i].name+(scope?' · '+scope:'')+' · '+steps(g,i)[j],
      '<section class="risk-work-form">'+(row?'<h3>'+esc(row.name)+'</h3>':'')+
      '<p>'+esc(explanatory(g,i,j))+'</p>'+
      (!information&&g===1&&j===3&&row?.stages?.[2]?.noHazard?'<p>本次已登记无整改事项。</p>':'')+
      (editable&&needsEvidence(g,j)?'<p data-psm-required>提交时至少提供一项原表填写内容、对应材料或办理说明。</p>':'')+
      (row?.reviewHistory||[]).map((saved,n)=>'<details data-legacy-review="'+n+'"><summary>退回前第 '+(n+1)+' 次送审原表</summary>'+
        [0,1].map(index=>tableArea(raw(g,i,index),'data-legacy-step="'+index+'"')+
          (saved[index]?.note?'<p class="risk-file-list">'+esc(saved[index].note)+'</p>':'')).join('')+'</details>').join('')+
      prior.map(({index,items:referenceItems})=>'<details data-prior="'+index+'" '+(closure||!items.length||j>=steps(g,i).length-2?'open':'')+'><summary>'+esc(steps(g,i)[index])+'原表</summary>'+
        tableArea(referenceItems,'data-content')+'</details>').join('')+
      tableArea(items,'data-current')+
      (row&&Array.from({length:j},(_,index)=>index).some(index=>row.stages?.[index]?.note)?
        '<details open><summary>前序办理说明</summary>'+Array.from({length:j},(_,index)=>index).map(index=>
          row.stages?.[index]?.note?'<p class="risk-file-list"><strong>'+esc(steps(g,i)[index])+'</strong> '+esc(row.stages[index].note)+'</p>':'').join('')+'</details>':'')+
      (attachments.length?'<h4>本记录已有材料</h4><ul class="risk-file-list">'+attachments.map(({index,file,historical},k)=>
        '<li>'+esc((historical?'历史 · ':'')+steps(g,i)[index])+' <button type="button" data-download="'+k+'">下载 '+esc(file.name)+'</button>'+
        (file.reference?' · '+esc(file.reference):'')+'</li>').join('')+'</ul>':'')+
      '<form id="risk-work-form">'+
      (editable&&!noFindings?'<label>选择文件（可多选）<input type="file" multiple name="files"></label>'+
        (referenceFiles.length?'<label>引用本记录已有材料<select name="reuse"><option value="">请选择</option>'+
          referenceFiles.map(({index,file},k)=>'<option value="'+k+'">'+esc(steps(g,i)[index]+' · '+file.name)+'</option>').join('')+'</select></label>':'')+
        (bind?'<label '+(closure?'data-psm-required':'')+'>'+(closure?'提交整改资料时关联本次实际发现的检查结论':'随附件关联原表条目')+'<select name="binding"><option value="">请选择</option></select></label>':'')+
        '<label>备注<textarea name="note" rows="3">'+esc(row?.stages?.[j]?.note)+'</textarea></label>'+
        (closure?'<p>只有实际发现隐患时才填写整改清单；确认本次无整改事项后可继续查阅。</p>':''):'')+
      (!editable&&row?.stages?.[j]?.note?'<p class="risk-file-list">'+esc(row.stages[j].note)+'</p>':'')+
      '<div class="risk-work-actions">'+(editable?(noFindings?'<button type="submit" value="no-hazard">登记本次无整改事项</button>':
        '<button type="submit" value="save">保存</button><button type="submit" class="primary" value="submit">'+submit+'</button>')+
        (information&&g===2&&j===1?'<button type="submit" value="return">退回修改</button>':''):'')+
      (row?.stages?.[j]?.submitted?'<button type="button" data-cloud>提交到公开输出库</button>':'')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p></form></section>');
    const host=detail.querySelector('[data-current]'),form=detail.querySelector('form'),status=form.querySelector('[role=status]');
    const extract=setup(host,items,upstream,editable,tableScope);
    for(const item of prior)setup(detail.querySelector('[data-prior="'+item.index+'"] [data-content]'),item.items,item.values,false,
      tableScope?{risk:true,stage:item.index}:null);
    detail.querySelectorAll('[data-legacy-review]').forEach(node=>{
      const saved=row.reviewHistory[Number(node.dataset.legacyReview)];
      for(const index of [0,1])setup(node.querySelector('[data-legacy-step="'+index+'"]'),raw(g,i,index),saved[index]?.values||{},false);
    });
    const select=form.elements.binding;
    function refreshRows(){
      if(!select)return;
      const old=select.value,options=closure?knownFindings(g,i,row):bindingRows(g,i,j,host,row);
      select.replaceChildren(new Option('请选择',''),...options.map(option=>new Option(option.name,option.key)));
      select.value=old||row?.stages?.[j]?.binding||'';
    }
    host.addEventListener('input',refreshRows);refreshRows();
    const markBinding=()=>{
      if(select&&!closure)select.closest('label').dataset.psmRequired=String(form.elements.files.files.length>0||!!form.elements.reuse?.value);
    };
    form.elements.files?.addEventListener('change',markBinding);
    form.elements.reuse?.addEventListener('change',markBinding);
    form.querySelector('[data-back]').onclick=back;
    detail.querySelectorAll('[data-download]').forEach(button=>button.onclick=async()=>{
      const {file}=attachments[Number(button.dataset.download)];
      try{download(await stored(file),file.name);}catch(e){status.textContent=e.message;}
    });
    form.querySelector('[data-cloud]')?.addEventListener('click',event=>sendExisting(g,i,j,row,event.currentTarget,status));
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!editable)return;
      const action=event.submitter?.value;
      if(noFindings&&action!=='no-hazard')return;
      if(!['save','submit',...(closure?['no-hazard']:[]),...(information&&g===2&&j===1?['return']:[])].includes(action))return;
      const values=extract(), note=form.elements.note?.value.trim()||'';
      const current=row?.stages?.[j], chosen=Array.from(form.elements.files?.files||[]);
      const reuseIndex=form.elements.reuse?.value, reuse=reuseIndex?referenceFiles[Number(reuseIndex)]?.file:null;
      const binding=select?.value||'', reference=select?.selectedOptions[0]?.textContent||'';
      if(action!=='return'&&(chosen.length||reuse)&&bind&&!binding){status.textContent='请先选择材料对应的原表条目，再保存或提交。';return;}
      if(closure&&action==='no-hazard'&&(knownFindings(g,i,row).length||Object.keys(values).length||chosen.length||reuse||current?.files?.length)){
        status.textContent='本环节已有整改内容或附件，请核对后提交整改资料。';return;
      }
      if(closure&&action==='submit'&&(!knownFindings(g,i,row).some(x=>x.key===binding)||!Object.keys(values).length&&!chosen.length&&!reuse&&!current?.files?.length)){
        status.textContent='请关联本次实际发现的检查结论，并填写原整改清单或提交材料。';return;
      }
      if(action==='submit'&&needsEvidence(g,j)&&!Object.keys(values).length&&!current?.files?.length&&!chosen.length&&!reuse&&!note){
        status.textContent='请填写本环节原表、上传对应材料，或登记本次办理依据。';return;
      }
      const buttons=[...form.querySelectorAll('button[type=submit]')];
      buttons.forEach(b=>b.disabled=true);
      try{
        const files=[...current?.files||[],...await Promise.all(chosen.map(async file=>({...await saveFile(file),binding,reference:binding?reference:''})))];
        if(reuse&&!files.some(file=>file.id===reuse.id&&file.binding===binding))files.push({...reuse,binding,reference:binding?reference:''});
        const rows=read(),latest=row&&rows.find(r=>r.id===row.id&&r.group===g&&r.object===i&&inScope(g,r,scope));
        if(row&&(!latest||latest.revision!==row.revision||latest.next!==j))throw Error('当前记录已变更，请返回列表重新打开。');
        const next=j+(action==='save'?0:1);
        const stages={...latest?.stages,[j]:{values,files,note,binding,submitted:action!=='save'&&action!=='return',noHazard:action==='no-hazard'}};
        const reviewHistory=[...latest?.reviewHistory||[]];
        if(action==='return'){
          stages[j].submitted=false;
          reviewHistory.push({0:stages[0],1:stages[1]});
          delete stages[1];
        }
        const updated={...latest,id:row?.id||crypto.randomUUID(),revision:crypto.randomUUID(),group:g,object:i,
          ...(inspection(g)?{inspectionScope:scope}:{}),name:row?.name||GROUPS[g].objects[i].name+' '+new Date().toLocaleString('zh-CN'),
          stages,reviewHistory,next:action==='return'?0:next,returned:action==='return'?true:action==='save'?latest?.returned:false};
        localStorage.setItem(key,JSON.stringify(latest?rows.map(r=>r.id===updated.id?updated:r):rows.concat(updated)));
        if(dialog.open&&form.isConnected){
          if(action==='save'){open(g,i,j,updated,false,back,scope);detail.querySelector('#risk-work-form [role=status]').textContent='已保存本机记录。';}
          else if(closure&&canReviewInspection(g,updated))showRead(g,i,updated,'all',back,scope);
          else if(action==='submit'&&(
            information&&g===0&&[1,3].includes(j)||information&&g===1&&j===1||information&&g===2&&j===2||
            !information&&g===0&&[1,2].includes(j)
          ))open(g,i,next,updated,false,back,scope);
          else back();
        }
      }catch(e){status.textContent=e.message;}
      finally{buttons.forEach(b=>b.disabled=false);}
    };
  }

  async function archive(g,i,j,id,note,snapshot,values,items,files,progress){
    const entry=(await PSMCloud.catalog()).find(e=>e.materialPage===MATERIAL_PAGE&&e.group===g&&e.objectIndex===i&&e.node===j);
    if(!entry)throw Error('公开输出库未找到原节点的归属。');
    const key='psm-risk-cloud:'+MATERIAL_PAGE+':'+id+':'+j;
    const fingerprint=JSON.stringify([note,snapshot,files.map(f=>[f.name,f.size,f.blob.lastModified])]);
    let draft=JSON.parse(localStorage.getItem(key)||'null');
    if(draft?.fingerprint!==fingerprint){
      draft={fingerprint,createdAt:Date.now(),cloudRequest:{clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()}};
      localStorage.setItem(key,JSON.stringify(draft));
    }
    return PSMCloud.upload({id:draft.cloudRequest.clientKey,objectKey:materialObjectKey(g,i),node:j,createdAt:draft.createdAt,
      cloudRequest:draft.cloudRequest,strictWordVersion:2,sourceItems:items.map(item=>item.id),snapshot,values,note,files},entry,progress);
  }
  function cloudLink(status,id){
    status.textContent='已提交到公开输出库。 ';
    const link=document.createElement('a');
    link.href=PSMCloud.base+'/library.html#record='+encodeURIComponent(id);
    link.target='_blank';link.rel='noopener';link.textContent='查看本次提交';
    status.append(link);
  }
  async function sendExisting(g,i,j,row,button,status){
    button.disabled=true;
    try{
      const fresh=records(g,i).find(r=>r.id===row.id);
      if(fresh?.revision!==row.revision||!fresh.stages[j].submitted)throw Error('本条记录已更新，请重新打开。');
      const data=fresh.stages[j], own=ownItems(g,i,j), context=savedContext(g,i,j,row);
      const snapshot=[];
      for(const packet of [...context,{items:own,values:data.values}]){
        const host=document.createElement('section');host.innerHTML=renderItems(packet.items);
        setup(host,packet.items,packet.values,false,!information&&g===0?{risk:true,stage:j}:null);
        snapshot.push(...PSMCloud.snapshot(host));
      }
      const files=await Promise.all(data.files.map(async meta=>{
        const blob=await stored(meta);
        return {name:meta.name,size:blob.size,type:blob.type,blob};
      }));
      if(data.files.some(file=>file.reference))snapshot.push({kind:'paragraph',text:data.files.filter(file=>file.reference).map(file=>file.name+' 对应 '+file.reference).join('\n')});
      if(data.noHazard)snapshot.push({kind:'paragraph',text:'办理人登记本次无整改事项。'});
      if(!snapshot.length&&!data.note&&!files.length)throw Error('当前没有可提交到输出库的表格或材料。');
      const out=await archive(g,i,j,row.id,data.note,snapshot,data.values,own,files,t=>status.textContent=t);
      cloudLink(status,out);
    }catch(e){status.textContent=e.message;}
    finally{button.disabled=false;}
  }
  function hazop(g,i){
    const items=raw(g,i,0);
    show('工艺危害分析 · 上传','<section class="risk-work-form">'+tableArea(items,'data-hazop')+
      '<p>'+esc(explanatory(g,i,0))+'</p><form><label data-psm-required>HAZOP分析报告<input type="file" name="files" multiple required></label>'+
      '<label>备注<textarea name="note" rows="3"></textarea></label><div class="risk-work-actions"><button class="primary" type="submit">提交到公开输出库</button>'+
      '<button type="button" data-history>查看已提交资料</button><button type="button" data-output="'+i+'">输出结果</button></div><p role="status"></p></form></section>');
    const form=detail.querySelector('form'), button=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');
    const draftId='hazop-'+crypto.randomUUID();
    form.querySelector('[data-history]').onclick=()=>history(g,i,0);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(button.disabled)return;
      const files=Array.from(form.elements.files.files,file=>({name:file.name,size:file.size,type:file.type,blob:file}));
      if(!files.length){status.textContent='请选择 HAZOP 分析报告。';return;}
      button.disabled=true;
      try{
        const id=await archive(g,i,0,draftId,form.elements.note.value.trim(),PSMCloud.snapshot(detail.querySelector('[data-hazop]')),{},items,files,t=>status.textContent=t);
        cloudLink(status,id);
        form.elements.files.value='';
      }catch(e){status.textContent=e.message;}
      finally{button.disabled=false;}
    };
  }
  board.onclick=event=>{
    const button=event.target.closest('[data-risk-stage]');if(!button)return;
    const g=indicator,i=Number(button.dataset.riskObject),j=Number(button.dataset.riskStage);
    const scope=inspection(g)?inspectionScopes[Number(button.dataset.inspectionScope)]:undefined;
    const dispatch=()=>{
      if(indicator!==g||selected!==i)return;
      if(isHazop(g))hazop(g,i);
      else if(j===0&&!records(g,i).length)open(g,i,0,null,false,()=>showList(g,i,0,scope),scope);
      else showList(g,i,j,scope);
    };
    if(selected!==i){
      window.addEventListener('hashchange',dispatch,{once:true});
      location.hash='indicator/'+g+'/object/'+i;
    }else dispatch();
  };
  const prev=window.render;
  window.render=(...args)=>{prev(...args);render();};
  render();
})();

