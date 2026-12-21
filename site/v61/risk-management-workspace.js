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
  function render(){
    flow.hidden=true;
    board.innerHTML='<article><h3>'+esc(GROUPS[indicator].objects[selected].name)+'</h3><div class="risk-work-actions">'+steps(indicator,selected).map((label,j)=>
      '<button type="button" data-risk-step="'+j+'" '+(!j?'class="primary"':'')+'>'+esc(label)+'</button>').join('')+'</div></article>';
  }
  function showList(g,i,j){
    const rows=records(g,i).filter(r=>r.next>=j);
    show(GROUPS[g].objects[i].name+' · '+steps(g,i)[j],'<section class="risk-work-form"><div class="risk-work-actions">'+
      (!j?'<button type="button" class="primary" data-new>新建记录</button>':'')+
      '<button type="button" data-preview>查看原表和材料</button><button type="button" data-output="'+i+'">输出结果</button>'+
      '<button type="button" data-history>查看原有提交</button></div>'+
      (rows.length?'<div class="risk-table"><table><thead><tr><th>记录</th><th>办理状态</th><th>操作</th></tr></thead><tbody>'+rows.map(r=>
        '<tr><td>'+esc(r.name)+'</td><td>'+state(g,i,r)+'</td><td><button type="button" data-open="'+esc(r.id)+'">打开记录</button></td></tr>').join('')+'</tbody></table></div>':
        '<p>'+(j?'暂无已办到本环节的记录。':'暂无记录。')+'</p>')+'</section>');
    detail.querySelector('[data-new]')?.addEventListener('click',()=>open(g,i,j));
    detail.querySelector('[data-preview]').onclick=()=>open(g,i,j,null,true);
    detail.querySelector('[data-history]').onclick=()=>history(g,i,j);
    detail.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
      const r=records(g,i).find(row=>row.id===button.dataset.open);
      if(r&&r.next>=j)open(g,i,j,r);else showList(g,i,j);
    });
  }
  function state(g,i,r){
    if(r.returned)return '已退回编制';
    if(r.next>=steps(g,i).length)return '已办结';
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
    return Array.from({length:j},(_,index)=>index).filter(index=>row.stages?.[index]&&raw(g,i,index).length)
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
    if(information&&g===2)return ['提交审核修订','审核修订完成','确认审批通过','登记发布','提交监督考核材料'][j];
    if(!information&&g===0&&j===4)return '确认评审批准';
    return '提交本环节记录';
  }
  function history(g,i,j){
    show('原有提交记录 · '+steps(g,i)[j],'<section class="risk-work-form"><div data-legacy>正在查找本机历史资料…</div><button type="button" data-back>返回</button></section>');
    detail.querySelector('[data-back]').onclick=()=>isHazop(g)?hazop(g,i):showList(g,i,j);
    const host=detail.querySelector('[data-legacy]');
    disk('readonly',store=>store.index('objectKey').getAll(materialObjectKey(g,i))).then(rows=>{
      if(!host.isConnected)return;
      host.replaceChildren();
      const matching=rows.filter(r=>r.node===j&&!r.blankOutputVersion&&(!isHazop(g)||!r.cloudRequest||r.cloudComplete)).sort((a,b)=>b.createdAt-a.createdAt);
      for(const record of matching){
        const section=document.createElement('section'),title=document.createElement('h4');
        title.textContent=new Date(record.createdAt).toLocaleString('zh-CN')+(record.cloudComplete?' · 已提交公开输出库':' · 本机历史记录');
        section.append(title);
        const note=document.createElement('p');note.textContent=record.note||'';section.append(note);
        const old=document.createElement('details');old.innerHTML='<summary>查看保存的原表内容</summary>'+tableArea(raw(g,i,j),'data-old');
        setup(old.querySelector('[data-old]'),raw(g,i,j),record.values||{},false);
        section.append(old);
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

  function open(g,i,j,row=null,preview=false){
    const editable=!preview&&(!row?j===0:row.next===j);
    const items=ownItems(g,i,j), prior=savedContext(g,i,j,row);
    const scope=!information&&g===0?{risk:true,stage:j}:null;
    const inheritedIndex=!information&&g===0&&j<4?j-1:information&&g<2&&j===3?0:null;
    const upstream=row?.stages?.[j]?.values||(inheritedIndex!==null?row?.stages?.[inheritedIndex]?.values:null)||{};
    const attachments=viewAttachments(row,j);
    const referenceFiles=attachments.filter(item=>item.index!==j||item.historical);
    const bind=information&&g===1||!information&&g===1&&j===2;
    const closure=!information&&g===1&&j===2;
    const submit=submitLabel(g,j);
    show(GROUPS[g].objects[i].name+' · '+steps(g,i)[j],
      '<section class="risk-work-form">'+(row?'<h3>'+esc(row.name)+'</h3>':'')+
      '<p>'+esc(explanatory(g,i,j))+'</p>'+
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
      (editable?'<label>选择文件（可多选）<input type="file" multiple name="files"></label>'+
        (referenceFiles.length?'<label>引用本记录已有材料<select name="reuse"><option value="">请选择</option>'+
          referenceFiles.map(({index,file},k)=>'<option value="'+k+'">'+esc(steps(g,i)[index]+' · '+file.name)+'</option>').join('')+'</select></label>':'')+
        (bind?'<label '+(closure?'data-psm-required':'')+'>'+(closure?'提交整改资料时关联本次实际发现的检查结论':'随附件关联原表条目')+'<select name="binding"><option value="">请选择</option></select></label>':'')+
        '<label>备注<textarea name="note" rows="3">'+esc(row?.stages?.[j]?.note)+'</textarea></label>'+
        (closure?'<p>只有实际发现隐患时才填写整改清单；确认本次无整改事项后可继续查阅。</p>':''):'')+
      (!editable&&row?.stages?.[j]?.note?'<p class="risk-file-list">'+esc(row.stages[j].note)+'</p>':'')+
      '<div class="risk-work-actions">'+(editable?'<button type="submit" value="save">保存</button><button type="submit" class="primary" value="submit">'+submit+'</button>'+
        (closure?'<button type="submit" value="no-hazard">登记本次无整改事项</button>':'')+
        (information&&g===2&&j===1?'<button type="submit" value="return">退回修改</button>':''):'')+
      (row?.stages?.[j]?.submitted?'<button type="button" data-cloud>提交到公开输出库</button>':'')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p></form></section>');
    const host=detail.querySelector('[data-current]'),form=detail.querySelector('form'),status=form.querySelector('[role=status]');
    const extract=setup(host,items,upstream,editable,scope);
    for(const item of prior)setup(detail.querySelector('[data-prior="'+item.index+'"] [data-content]'),item.items,item.values,false,
      scope?{risk:true,stage:item.index}:null);
    detail.querySelectorAll('[data-legacy-review]').forEach(node=>{
      const saved=row.reviewHistory[Number(node.dataset.legacyReview)];
      for(const index of [0,1])setup(node.querySelector('[data-legacy-step="'+index+'"]'),raw(g,i,index),saved[index]?.values||{},false);
    });
    const select=form.elements.binding;
    function refreshRows(){
      if(!select)return;
      const old=select.value,options=bindingRows(g,i,j,host,row);
      select.replaceChildren(new Option('请选择',''),...options.map(option=>new Option(option.name,option.key)));
      select.value=old||row?.stages?.[j]?.binding||'';
    }
    host.addEventListener('input',refreshRows);refreshRows();
    const markBinding=()=>{
      if(select&&!closure)select.closest('label').dataset.psmRequired=String(form.elements.files.files.length>0||!!form.elements.reuse?.value);
    };
    form.elements.files?.addEventListener('change',markBinding);
    form.elements.reuse?.addEventListener('change',markBinding);
    form.querySelector('[data-back]').onclick=()=>showList(g,i,j);
    detail.querySelectorAll('[data-download]').forEach(button=>button.onclick=async()=>{
      const {file}=attachments[Number(button.dataset.download)];
      try{download(await stored(file),file.name);}catch(e){status.textContent=e.message;}
    });
    form.querySelector('[data-cloud]')?.addEventListener('click',event=>sendExisting(g,i,j,row,event.currentTarget,status));
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!editable)return;
      const action=event.submitter?.value, values=extract(), note=form.elements.note.value.trim();
      const current=row?.stages?.[j], chosen=Array.from(form.elements.files.files);
      const reuseIndex=form.elements.reuse?.value, reuse=reuseIndex?referenceFiles[Number(reuseIndex)]?.file:null;
      const binding=select?.value||'', reference=select?.selectedOptions[0]?.textContent||'';
      if(action!=='return'&&(chosen.length||reuse)&&bind&&!binding){status.textContent='请先选择材料对应的原表条目，再保存或提交。';return;}
      if(closure&&action==='no-hazard'&&(Object.keys(values).length||chosen.length||reuse||current?.files?.length)){
        status.textContent='本环节已有整改内容或附件，请核对后提交整改资料。';return;
      }
      if(closure&&action==='submit'&&(!binding||!Object.keys(values).length&&!chosen.length&&!reuse&&!current?.files?.length)){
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
        const rows=read(),latest=row&&rows.find(r=>r.id===row.id);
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
          name:row?.name||GROUPS[g].objects[i].name+' '+new Date().toLocaleString('zh-CN'),
          stages,reviewHistory,next:action==='return'?0:next,returned:action==='return'?true:action==='save'?latest?.returned:false};
        localStorage.setItem(key,JSON.stringify(latest?rows.map(r=>r.id===updated.id?updated:r):rows.concat(updated)));
        if(dialog.open&&form.isConnected){
          if(action==='save'){open(g,i,j,updated);detail.querySelector('#risk-work-form [role=status]').textContent='已保存本机记录。';}
          else showList(g,i,j);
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
    const button=event.target.closest('[data-risk-step]');
    if(!button)return;
    if(isHazop(indicator))hazop(indicator,selected);
    else showList(indicator,selected,Number(button.dataset.riskStep));
  };
  const prev=window.render;
  window.render=(...args)=>{prev(...args);render();};
  render();
})();
