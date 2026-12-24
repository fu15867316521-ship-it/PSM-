(() => {
  const key='psm-responsibility-workspace-v1';
  const stages=['草稿','待审核修订','待审批','待发布','已发布'];
  const kinds=['部门','基层单位','岗位'];
  const sections=[{id:'organization',label:'部门和基层单位',kinds:kinds.slice(0,2)},{id:'position',label:'岗位',kinds:kinds.slice(2)}];
  const selection={organization:'',position:''};
  let context={section:sections[0],objectId:''};
  const materialNames={
    draft:['部门和基层单位安全生产责任制','岗位安全生产责任制'],
    annual:'年度责任制及修订记录',revised:'新修订的安全生产责任制',signed:'主要负责人签字件',
    interview:'访谈或答卷记录',check:'检查记录',notice:'考核通知书'
  };
  const tables=WORD_STEPS[0][0][4];
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const write=data=>localStorage.setItem(key,JSON.stringify(data));
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const board=document.createElement('section');
  board.id='responsibility-workspace';
  const flow=document.querySelector('#flows');
  flow.after(board);
  const dialog=document.querySelector('#dialog'),detail=document.querySelector('#detail');
  const style=document.createElement('style');
  style.textContent='#responsibility-workspace{max-width:1080px;margin:0 auto 24px;padding:16px;border:1px solid #d7e4f3;border-radius:9px;background:#fff;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}#flows[hidden]{display:none!important}#responsibility-workspace .responsibility-card{background:#f7faff;border:1px solid #b8cde6;border-radius:7px;padding:16px;text-align:center}#responsibility-workspace h3{margin:0 0 12px}.responsibility-controls{margin:12px 0;padding:12px;background:#f7faff;border:1px solid #d7e4f3;border-radius:7px}.responsibility-actions{display:flex;justify-content:center;flex-wrap:wrap;gap:8px}.responsibility-controls .responsibility-actions{justify-content:flex-start;margin:12px 0}.responsibility-controls label{display:grid;gap:4px;margin:9px 0}.responsibility-controls input:not([type=checkbox]),.responsibility-controls select,.responsibility-controls textarea{max-width:100%;font:inherit;color:inherit;border:1px solid #b8cce4;border-radius:4px;padding:6px;background:#fff}.responsibility-controls input[type=checkbox]{justify-self:start}.responsibility-table{overflow:auto}.responsibility-table table{width:100%;border-collapse:collapse}.responsibility-table th,.responsibility-table td{border:1px solid #d5e4f4;padding:7px;text-align:left}.responsibility-table th{background:#edf4fd}.responsibility-controls button,#responsibility-workspace button{font:inherit;padding:6px 12px;border:1px solid #b8cde6;border-radius:6px;color:#24558a;background:#f5f9ff;cursor:pointer}.responsibility-controls .primary,#responsibility-workspace .primary{background:#235fa8;color:white}.responsibility-controls .material-note{white-space:pre-wrap;overflow-wrap:anywhere}@media(max-width:720px){#responsibility-workspace{grid-template-columns:1fr}}';
  document.head.append(style);
  style.textContent+='#responsibility-workspace{grid-template-columns:repeat(2,minmax(0,1fr))}#responsibility-workspace .responsibility-selector{display:grid;gap:5px;margin:0 auto 12px;max-width:290px;text-align:left}#responsibility-workspace select{font:inherit;color:inherit;background:#fff;border:1px solid #b8cde6;border-radius:5px;padding:6px;max-width:100%}@media(max-width:720px){#responsibility-workspace{grid-template-columns:1fr}}';

  function render(){
    flow.hidden=true;
    flow.replaceChildren();
    board.innerHTML=sections.map(section=>{
      const options=objectsFor(section);
      if(!options.some(o=>o.id===selection[section.id]))selection[section.id]='';
      return '<article class="responsibility-card" data-subject-section="'+section.id+'"><h3>'+section.label+'</h3>'+
        '<label class="responsibility-selector">'+(section.id==='position'?'选择岗位':'选择部门或基层单位')+
        '<select data-subject-select><option value="">'+(options.length?'请选择已有对象':'暂无已登记对象')+'</option>'+
        options.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===selection[section.id]?'selected':'')+'>'+esc(optionLabel(o))+'</option>').join('')+
        '</select></label><div class="responsibility-actions">'+['编制','办理','考核'].map((action,i)=>
        '<button type="button" '+(!i?'class="primary" ':'')+'data-view="'+action+'">'+action+'</button>').join('')+'</div></article>';
    }).join('');
  }
  function existingObjects(){
    // The organization module stores named records, without a typed department/position directory.
    const records=JSON.parse(localStorage.getItem('psm-leadership-process-v1:3')||'[]');
    return records.filter(row=>row.id&&row.name&&row.step>=1&&row.saved?.[0]?.files?.some(Boolean))
      .map(row=>({id:row.id,name:row.name,reference:row.saved[0].answers?.[1]}));
  }
  function objectsFor(section){
    const rows=read(),assigned=new Map();
    for(const record of rows){
      if(!assigned.has(record.objectId))assigned.set(record.objectId,new Set());
      assigned.get(record.objectId).add(record.kind);
    }
    const objects=new Map(existingObjects().map(obj=>[obj.id,obj]));
    for(const record of rows)if(!objects.has(record.objectId))objects.set(record.objectId,{id:record.objectId,name:record.object});
    return [...objects.values()].filter(obj=>!assigned.has(obj.id)||section.kinds.some(kind=>assigned.get(obj.id).has(kind)))
      .map(obj=>({...obj,unclassified:!assigned.has(obj.id)}));
  }
  const optionLabel=o=>o.name+(o.reference?'（'+o.reference+'）':'')+(o.unclassified?' · 类别待核对':'');
  const objectKey=r=>JSON.stringify([r.objectId,r.kind,r.year]);
  const recordName=r=>r.object+' · '+r.kind+' · '+r.year+' 年';
  const versionName=r=>'第 '+r.version+' 版';
  const viewNames=['编制','审核修订','审批','发布','监督考核'];
  const viewIndex=view=>viewNames.indexOf(view);
  const find=id=>read().find(r=>r.id===id);
  const newestPublished=(record,rows)=>!rows.some(r=>r.stage===4&&objectKey(r)===objectKey(record)&&r.version>record.version);
  const listFor=view=>view==='编制'?'编制':view==='监督考核'?'考核':'办理';
  const inList=(row,view)=>row.objectId===context.objectId&&context.section.kinds.includes(row.kind)&&
    (view==='编制'?row.stage===0||row.stage===4:view==='考核'?row.stage===4:row.stage>=1&&row.stage<=4);
  function actionList(view){
    const all=read(),rows=all.filter(row=>inList(row,view));
    const assistance={
      编制:'请选择组织机构设置中已登记的对象。没有正式清单时，系统无法核对全员覆盖。',
      办理:'选择一份责任制，打开该记录的详情。',
      考核:'选择对应的已发布版本，查看原考核表及兑现表。'
    };
    const object=objectsFor(context.section).find(o=>o.id===context.objectId);
    show(context.section.label+' · '+view,'<section class="responsibility-controls"><p>'+assistance[view]+'</p>'+
      (object?'<p>当前对象：'+esc(object.name)+'</p>':'<p>请在对应区域选定主体后办理；未选定时仍可查看原表和材料要求。</p>')+
      '<div class="responsibility-actions">'+
      (view==='编制'?(object?'<button type="button" class="primary" data-new>新建编制</button>':'<button type="button" data-new>查看编制原文和材料</button>'):'')+
      (view==='考核'?'<button type="button" data-preview>查看原考核表和兑现表</button>':'')+
      '<button type="button" data-output="0">原输出成果</button></div>'+
      (rows.length?'<div class="responsibility-table"><table><thead><tr><th>办理对象</th><th>版本</th><th>办理状态</th><th>操作</th></tr></thead><tbody>'+
        rows.map(r=>'<tr><td>'+esc(recordName(r))+'</td><td>'+versionName(r)+'</td><td>'+esc(r.stage===0&&r.returned?'已退回':r.stage===4&&!newestPublished(r,all)?'已发布（历史版本）':stages[r.stage])+'</td><td>'+
          '<button type="button" data-record="'+esc(r.id)+'">'+(view==='编制'&&r.stage===4?'查看已发布版本':'打开')+'</button>'+
          (view==='编制'&&r.stage===4&&newestPublished(r,all)?' <button type="button" data-revise="'+esc(r.id)+'">发起修订</button>':'')+
        '</td></tr>').join('')+'</tbody></table></div>':'<div class="responsibility-table"><table><thead><tr><th>办理对象</th><th>版本</th><th>办理状态</th><th>操作</th></tr></thead><tbody>'+
        window.psmDemoLedgerUnits.map((unit,index)=>'<tr><td>'+esc('演示：'+unit+' · '+(object?.name||context.section.label)+'安全生产责任制')+'</td><td>第 '+(1+index%3)+' 版</td><td>'+
        (view==='考核'?'已发布':view==='编制'?'待编制':'待审核修订')+
        '</td><td><button type="button" data-ledger-example>查看示例</button></td></tr>').join('')+'</tbody></table></div>')+'</section>');
    detail.querySelector('[data-new]')?.addEventListener('click',()=>open('编制'));
    detail.querySelector('[data-preview]')?.addEventListener('click',()=>open('监督考核'));
    detail.querySelectorAll('[data-record]').forEach(button=>button.onclick=()=>{
      const record=find(button.dataset.record);
      if(record&&inList(record,view))open(view==='考核'?'监督考核':view==='编制'?'编制':viewNames[Math.min(record.stage,3)],record,null,null,view);
      else actionList(view);
    });
    detail.querySelectorAll('[data-revise]').forEach(button=>button.onclick=()=>{
      const record=find(button.dataset.revise);
      if(record?.stage===4&&record.objectId===context.objectId&&context.section.kinds.includes(record.kind))open('编制',null,record);
    });
  }
  const fileTransaction=async (mode,operation)=>{
    const db=await materialDb();
    return new Promise((resolve,reject)=>{
      const t=db.transaction('submissions',mode),request=operation(t.objectStore('submissions'));
      t.oncomplete=()=>resolve(request.result);
      t.onabort=t.onerror=()=>reject(t.error||request.error);
    });
  };
  async function saveFile(file){
    const id='responsibility-file:'+crypto.randomUUID();
    await fileTransaction('readwrite',store=>store.put({id,blob:file}));
    return {id,name:file.name};
  }
  const getFile=async meta=>(await fileTransaction('readonly',store=>store.get(meta.id)))?.blob;
  const fileControl=(id,label,required=false)=>'<label '+(required?'data-psm-required':'')+'>'+esc(label)+'<input type="file" name="'+id+'"></label>';
  function attachments(record){
    const signed=record?.files||{};
    return Object.entries(signed).filter(([,meta])=>meta).map(([id,meta])=>({id,meta,label:id==='draft'?materialNames.draft[record.kind==='岗位'?1:0]:materialNames[id]}));
  }
  async function bindFiles(root,record,status){
    const files=attachments(record);
    root.querySelectorAll('[data-file]').forEach(b=>b.onclick=async()=>{
      const entry=files[Number(b.dataset.file)];
      try{
        const blob=await getFile(entry.meta);
        if(!blob)throw Error('无法读取该附件。');
        const url=URL.createObjectURL(blob),link=document.createElement('a');
        link.href=url;link.download=entry.meta.name;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }catch(e){status.textContent=e.message;}
    });
  }
  function materialList(record){
    const files=attachments(record);
    return files.length?'<h4>已提交的材料</h4><ul>'+files.map(({label,meta},i)=>
      '<li>'+esc(label)+' <button type="button" data-file="'+i+'">下载 '+esc(meta.name)+'</button></li>').join('')+'</ul>':'';
  }
  const requiredInput=(id,label,value='',required=true)=>'<label data-psm-required="'+required+'">'+label+'<textarea name="'+id+'" rows="3">'+esc(value)+'</textarea></label>';
  const saveRecord=(old,patch)=>{
    const rows=read(),current=old&&rows.find(r=>r.id===old.id);
    if(old&&(!current||old.revision!==current.revision))throw Error('记录已更新，请从列表重新打开。');
    const next={...current,...patch,id:old?.id||crypto.randomUUID(),revision:crypto.randomUUID()};
    if(!old){
      const siblings=rows.filter(r=>r.objectId===next.objectId&&r.year===next.year);
      if(siblings.some(r=>r.kind!==next.kind))throw Error('该对象在本年度已有对应责任制，请沿用原类别。');
      if(siblings.some(r=>r.stage<4))throw Error('该对象在本年度已有办理中的责任制，请继续原记录。');
      next.version=Math.max(0,...siblings.map(r=>r.version))+1;
    }
    write(old?rows.map(r=>r.id===next.id?next:r):rows.concat(next));
    return next;
  };
  function fillTable(host,values,editable){
    const cells=[...host.querySelectorAll('[data-word-edit]')];
    for(const cell of cells){
      if(Object.hasOwn(values||{},cell.dataset.wordEdit))cell.textContent=values[cell.dataset.wordEdit];
      if(!editable){
        cell.removeAttribute('contenteditable');cell.removeAttribute('tabindex');cell.removeAttribute('role');
      }
    }
    return ()=>Object.fromEntries(cells.map(cell=>[cell.dataset.wordEdit,cell.innerText]));
  }

  function open(view,record,source,mode,list=listFor(view)){
    const stage=viewIndex(view),compile=view==='编制'&&(!record||record.stage===0),supervise=view==='监督考核';
    const editable=compile||stage===record?.stage&&stage<4;
    const options=compile&&!record?objectsFor(context.section).filter(obj=>obj.id===context.objectId):[];
    const initial=record||source;
    const known=record?.files||{};
    const kind=record?.kind||source?.kind||context.section.kinds[0];
    const info=initial?'<p>'+esc(recordName(initial))+' · '+versionName(initial)+(source?'（修订草稿沿用来源）':'')+'</p>':'';
    const identity=compile&&!record?'<label data-psm-required>责任制类别<select name="kind">'+context.section.kinds.map(value=>'<option'+(value===kind?' selected':'')+'>'+value+'</option>').join('')+'</select></label>'+
      '<label data-psm-required>组织机构已登记对象<select name="object"><option value="">请选择</option>'+
      options.map(o=>'<option value="'+esc(o.id)+'" selected>'+esc(optionLabel(o))+'</option>').join('')+'</select></label>'+
      '<label data-psm-required>年度<input type="number" name="year" min="2000" max="2100" value="'+(source?.year||new Date().getFullYear())+'"></label>'+
      (!options.length?'<p>当前未选定可引用对象。原表及材料要求仍可查看。</p>':'<p>请按原材料核对对象和类别。</p>'):'';
    const draftFile=compile?fileControl('draft',materialNames.draft[kind==='岗位'?1:0],true):'';
    const annual=stage===1?fileControl('annual',materialNames.annual,true)+requiredInput('annualRevision','修订内容',record?.annualRevision)+
      fileControl('revised',materialNames.revised)+requiredInput('revisionReason','修订原因（上传新修订版时必填）',record?.revisionReason,!!known.revised):'';
    const proof=stage===2&&editable?fileControl('signed',materialNames.signed,true)+
      '<label data-psm-required><input name="signature" type="checkbox" '+(record?.signature?'checked':'')+'>已人工核对主要负责人签字</label>':
      stage===3?'<p data-psm-required>主要负责人签字核对：'+(record?.signature?'已人工核对':'待核对')+'</p>'+
        (editable?fileControl('interview',materialNames.interview):''):'';
    const reviewNotes=stage>=2&&record?'<p class="material-note">修订内容：'+esc(record.annualRevision)+'</p>'+
      (record.files?.revised?'<p class="material-note">修订原因：'+esc(record.revisionReason)+'</p>':''):'';
    const priorSource=source?.files?.draft?{...source,files:{draft:source.files.draft}}:null;
    const displayedRecord=record||priorSource;
    const title=supervise?'安全生产责任制考核奖惩记录':'安全生产责任制';
    const compEdit=supervise&&record&&mode!=='redeem';
    const redeemEdit=supervise&&record&&mode==='redeem'&&record.assessment;
    const supControls=supervise&&record?fileControl('check',materialNames.check,true)+fileControl('notice',materialNames.notice,true):'';
    const originalTables=supervise?'<section class="word-stage-content responsibility-table" data-supervision>'+
      '<div data-assessment>'+tables.slice(0,4).map(wordItemHtml).join('')+'</div>'+
      '<div data-redemption>'+tables.slice(4).map(wordItemHtml).join('')+'</div></section>':
      '<section class="word-stage-content">'+WORD_STEPS[0][0][0].map(wordItemHtml).join('')+'</section>';
    const buttons=compile&&(record||options.length)?[['save','保存'],['send','提交审核修订']]:
      editable&&stage===1?[['saveReview','保存修订材料'],['review','审核通过'],['return','退回修改']]:
      editable&&stage===2?[['approve','审批通过'],['return','退回修改']]:
      editable&&stage===3?[['publish','确认发布']]:
      compEdit?[['saveAssessment','保存考核']]:redeemEdit?[['saveRedemption','保存兑现']]:[];
    const other=supervise&&record?.assessment?'<button type="button" data-switch>'+ (redeemEdit?'返回考核':'登记兑现')+'</button><button type="button" data-cloud>提交到公开输出库</button>':'';
    const references=stage<3&&!(record?.stage===4)?'<details><summary>参考材料</summary><ul>'+
      (stage===0?[materialNames.annual,materialNames.revised]:[]).concat(stage<2?[materialNames.signed]:[],materialNames.interview)
        .map(label=>'<li>'+esc(label)+'</li>').join('')+'</ul></details>':'';
    show(context.section.label+' · '+title,'<section class="responsibility-controls">'+info+
      (record?.returned&&compile?'<p>已由'+esc(record.returned)+'退回，原稿及附件已保留。</p>':'')+
      basicSource(0,0,stage)+materialList(displayedRecord)+reviewNotes+originalTables+references+
      '<form id="responsibility-form">'+identity+draftFile+annual+proof+supControls+
      '<div class="responsibility-actions">'+buttons.map(([value,label],i)=>'<button type="submit" value="'+value+'" '+(!i?'class="primary"':'')+'>'+label+'</button>').join('')+
      other+'<button type="button" data-back>返回列表</button></div><p role="status"></p></form></section>');
    const form=detail.querySelector('form'),status=form.querySelector('[role=status]');
    detail.querySelectorAll('.basic-source p').forEach(p=>{
      if(/必须|必填|签字项|上传即满足/.test(p.textContent))p.dataset.psmRequired='true';
    });
    if(!supervise)detail.querySelectorAll('[data-word-edit]').forEach(cell=>cell.removeAttribute('contenteditable'));
    form.querySelector('[data-back]').onclick=()=>actionList(list);
    form.querySelector('[data-switch]')?.addEventListener('click',()=>open(view,find(record.id),null,redeemEdit?'assessment':'redeem'));
    bindFiles(detail,displayedRecord,status);
    if(form.elements.revised)form.elements.revised.onchange=()=>{
      form.elements.revisionReason.closest('label').dataset.psmRequired=String(!!(known.revised||form.elements.revised.files.length));
    };
    const readAssessment=supervise?fillTable(detail.querySelector('[data-assessment]'),record?.assessment,compEdit):()=>null;
    const readRedemption=supervise?fillTable(detail.querySelector('[data-redemption]'),record?.redemption,redeemEdit):()=>null;
    if(compile&&form.elements.kind){
      form.elements.kind.onchange=()=>{
        const label=form.elements.draft.closest('label');
        const holder=label.querySelector('.psm-required-content');
        if(holder)holder.lastChild.textContent=materialNames.draft[form.elements.kind.value==='岗位'?1:0];
      };
    }
    const saveAttachments=async (input,keys,base)=>{
      const files={...base};
      for(const id of keys){
        const file=input.get(id);
        if(file?.name)files[id]=await saveFile(file);
      }
      return files;
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      const action=event.submitter?.value;
      if(!buttons.some(([value])=>value===action))return;
      const input=new FormData(form),has=id=>!!(input.get(id)?.name||known[id]);
      const submitters=[...form.querySelectorAll('button[type=submit]')];
      submitters.forEach(button=>button.disabled=true);
      try{
        if(record&&find(record.id)?.stage!==record.stage)throw Error('记录状态已更新，请从列表重新打开。');
        let change={};
        if(compile){
          const object=record?{id:record.objectId,name:record.object}:options.find(o=>o.id===input.get('object'));
          const year=record?.year||Number(input.get('year'));
          const chosenKind=record?.kind||input.get('kind');
          if(!object||year<2000||year>2100||!Number.isInteger(year))throw Error('请选择已有对象，并填写有效年度。');
          if(!context.section.kinds.includes(chosenKind))throw Error('责任制类别与当前主体区域不一致。');
          if(action==='send'&&!has('draft')&&!priorSource?.files?.draft)throw Error('请先提交对应类别的安全生产责任制。');
          const files=await saveAttachments(input,['draft'],known.draft?known:priorSource?.files||known);
          change={object:object.name,objectId:object.id,kind:chosenKind,year,files,
            stage:action==='send'?1:0,returned:action==='send'?null:record?.returned,sourceVersion:record?.sourceVersion||source?.id};
        }else if(stage===1){
          const annualRevision=String(input.get('annualRevision')||'').trim(),revisionReason=String(input.get('revisionReason')||'').trim();
          if(action==='review'&&!has('annual'))throw Error('请重新上传本年度责任制及修订记录。');
          if(action!=='return'&&has('annual')&&!annualRevision)throw Error('年度责任制及修订记录已选择，请填写修订内容。');
          if(action!=='return'&&has('revised')&&!revisionReason)throw Error('已选择新修订版，请填写修订原因。');
          change={files:await saveAttachments(input,['annual','revised'],known),annualRevision,revisionReason,
            stage:action==='return'?0:action==='review'?2:1,returned:action==='return'?view:null};
        }else if(stage===2){
          if(action==='approve'&&(!has('signed')||!input.has('signature')))throw Error('请上传主要负责人签字件，并人工核对签字。');
          change=action==='return'?{stage:0,returned:view,signature:false}:{stage:3,signature:true,files:await saveAttachments(input,['signed'],known)};
        }else if(stage===3){
          if(!known.signed||!record.signature)throw Error('请先完成审批和主要负责人签字核对。');
          change={stage:4,files:await saveAttachments(input,['interview'],known)};
        }else if(supervise){
          if(!has('check')||!has('notice'))throw Error('请提供原流程的检查记录和考核通知书。');
          const target=action==='saveAssessment'?readAssessment():readRedemption();
          if(!Object.values(target).some(value=>value.trim()))throw Error('请填写当前原表。');
          change={files:await saveAttachments(input,['check','notice'],known),[action==='saveAssessment'?'assessment':'redemption']:target};
        }
        const next=saveRecord(record,change);
        if(compile)render();
        if(!dialog.open||!form.isConnected)return;
        if(['save','saveReview','saveAssessment','saveRedemption'].includes(action)){
          open(view,next,null,mode,list);
          detail.querySelector('[role=status]').textContent='已保存。';
        }else actionList(list);
      }catch(e){status.textContent=e.message;}
      finally{submitters.forEach(button=>button.disabled=false);}
    };
    const cloudButton=form.querySelector('[data-cloud]');
    if(cloudButton){
      cloudButton.onclick=async()=>{
        cloudButton.disabled=true;
        try{
          const latest=find(record.id);
          if(latest?.revision!==record.revision)throw Error('记录已更新，请重新打开。');
          const files=await Promise.all(['check','notice'].map(async key=>{
            const meta=latest.files[key],blob=await getFile(meta);
            if(!blob)throw Error('无法读取附件 '+meta.name+'。');
            return {name:meta.name,size:blob.size,type:blob.type,blob};
          }));
          const catalog=await PSMCloud.catalog();
          const entry=catalog.find(e=>e.materialPage===MATERIAL_PAGE&&e.group===0&&e.objectIndex===0&&e.node===4);
          if(!entry)throw Error('输出库没有对应的考核奖惩记录入口。');
          const host=document.createElement('section');
          host.innerHTML=tables.map(wordItemHtml).join('');
          fillTable(host,{},false);
          fillTable(host,{...latest.assessment,...latest.redemption},false);
          const snapshot=PSMCloud.snapshot(host);
          const cloudKey='psm-responsibility-cloud:'+latest.id;
          const fingerprint=JSON.stringify([latest.revision]);
          let draft=JSON.parse(localStorage.getItem(cloudKey)||'null');
          if(draft?.fingerprint!==fingerprint){
            draft={fingerprint,createdAt:Date.now(),cloudRequest:{clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()}};
            localStorage.setItem(cloudKey,JSON.stringify(draft));
          }
          const id=await PSMCloud.upload({id:draft.cloudRequest.clientKey,objectKey:materialObjectKey(0,0),node:4,
            createdAt:draft.createdAt,cloudRequest:draft.cloudRequest,snapshot,strictWordVersion:2,sourceItems:tables.map(t=>t.id),
            note:'安全生产责任制考核奖惩记录 '+recordName(latest)+' '+versionName(latest),files},entry,text=>status.textContent=text);
          status.replaceChildren(document.createTextNode('已提交到公开输出库。 '));
          const link=document.createElement('a');
          link.href=PSMCloud.base+'/library.html#record='+encodeURIComponent(id);link.target='_blank';link.rel='noopener';link.textContent='查看本次提交';status.append(link);
        }catch(e){status.textContent=e.message;}
        finally{cloudButton.disabled=false;}
      };
    }
  }
  board.addEventListener('change',event=>{
    if(event.target.matches('[data-subject-select]'))selection[event.target.closest('[data-subject-section]').dataset.subjectSection]=event.target.value;
  });
  board.onclick=event=>{
    const button=event.target.closest('[data-view]');
    if(!button)return;
    const id=button.closest('[data-subject-section]').dataset.subjectSection;
    context={section:sections.find(section=>section.id===id),objectId:selection[id]};
    actionList(button.dataset.view);
  };
  const renderOriginal=window.render;
  window.render=(...args)=>{renderOriginal(...args);render();};
  render();
})();
