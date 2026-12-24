(() => {
  const key='psm-training-workspace-v1';
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const groups=[
    ['需求识别','计划制定','培训实施','效果评价','资料归档'],
    ['上传'],['上传'],['计划发布','实施','监督']
  ];
  const flow=document.querySelector('#flows'), board=document.createElement('section');
  const detail=document.querySelector('#detail'),dialog=document.querySelector('#dialog');
  const objectNav=document.querySelector('#objects');
  let teamSelection='';
  board.id='training-workspace';
  flow.after(board);
  const style=document.createElement('style');
  style.textContent='#flows[hidden]{display:none!important}#training-workspace{max-width:1050px;margin:0 auto 24px;padding:16px;border:1px solid #d7e4f3;border-radius:9px;background:#fff;color:#20384f}#training-workspace article{padding:14px;border:1px solid #b8cde6;border-radius:7px;background:#f7faff;text-align:center}#training-workspace h3{margin:0 0 12px}.training-actions{display:flex;justify-content:center;flex-wrap:wrap;gap:8px}.training-form .training-actions{justify-content:flex-start;margin:12px 0}.training-form{margin:14px 0;padding:14px;border:1px solid #d5e4f4;border-radius:7px;background:#f7faff}.training-table{overflow:auto}.training-form label{display:block;margin:7px 0}.training-form input:not([type=checkbox]),.training-form select,.training-form textarea{display:block;max-width:100%;font:inherit;padding:6px;border:1px solid #b8cce4;background:#fff;border-radius:4px}.training-form input[type=checkbox]{margin-right:4px}.training-form .training-option{display:inline;white-space:normal}.training-form .training-inline-field{min-width:90px;display:inline-block;border-bottom:1px solid #a6bce2;background:#fff}.training-form table{width:100%;border-collapse:collapse}.training-form th,.training-form td{border:1px solid #d5e4f4;padding:6px;text-align:left}.training-form th{background:#edf4fd}#training-workspace button,.training-form button{font:inherit;padding:6px 12px;border:1px solid #b8cde6;border-radius:6px;color:#24558a;background:#f5f9ff;cursor:pointer}#training-workspace .primary,.training-form .primary{background:#235fa8;color:white}';
  style.textContent+='.training-form [hidden]{display:none!important}';
  document.head.append(style);
  style.textContent+='#training-workspace .training-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#training-workspace .training-team-select{display:grid;gap:5px;margin:0 auto 12px;max-width:330px;text-align:left}#training-workspace select{font:inherit;color:inherit;background:#fff;border:1px solid #b8cde6;border-radius:5px;padding:6px;max-width:100%}@media(max-width:640px){#training-workspace .training-card-grid{grid-template-columns:1fr}}';
  style.textContent+='#objects[hidden]{display:none!important}#training-workspace .training-category-grid{grid-template-columns:repeat(3,minmax(0,1fr))}#training-workspace .training-category-grid article{display:flex;flex-direction:column;justify-content:space-between}@media(max-width:1050px){#training-workspace .training-category-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){#training-workspace .training-category-grid{grid-template-columns:1fr}}';
  style.textContent+=`
    #training-workspace button[data-training-action="new"][data-training-upload],
    #detail :is(button[type="submit"],button[data-cloud],button[data-cloud-index],button.output-save-button),
    #detail label[data-psm-required]:not([data-psm-required="false"]) input[type="file"]::file-selector-button {
      color:#a81824;
      background:#fff1f2;
      border:1px solid #d36d76;
    }
    #detail button[type="submit"].primary {background:#ffdee1;font-weight:700}
    #training-workspace button[data-training-upload]:hover,
    #detail :is(button[type="submit"],button[data-cloud],button[data-cloud-index],button.output-save-button):not(:disabled):hover {
      background:#ffcfd4;
      border-color:#a81824;
    }
  `;

  const model={
    '0:0':['培训课件'],
    '0:1':['转岗人员标识','转岗培训记录','课件','签到表','试卷'],
    certificate:['特种作业人员证书','证书时间','到期日期'],
    qualification:['专业','学历或职称','培训记录','考试合格证'],
    daily:['安全教育和培训管理制度','培训课件','培训效果评价','签到表','培训照片','培训考试试卷','成绩'],
    outside:['培训告知课件','外来人员培训签到表'],
    assessment:['培训内容','师资能力','培训方式','评价结果','改进建议'],
    archive:['教育和培训时间','教育和培训内容','参加人员','考核结果'],
    appointment:['专业技能','学历','技术职称','工作经历'],
    roster:['学历','专业','职称']
  };
  const applicableQualification='本记录属于 4.3.1 所列适用人员';
  const actualHours='台账或附件核对的实际培训时长（小时）';
  const archiveFile='安全教育培训档案';
  const firstResult='本次评估原记录结论', retryResult='再培训试卷原记录结论';
  const followupFields=['再培训记录','试卷','转岗记录'];
  const followups=(first,second)=>first==='不合格'?followupFields.slice(0,second==='不合格'?3:2):[];
  const field=(name,type='text',required=false)=>({name,type,required});
  function specs(g,i,j){
    const base=basicEntry(g,i,j)[1];
    let fields=base.map(name=>field(name,'file'));
    const put=(name,type='file',required=false)=>{
      fields=fields.filter(f=>f.name!==name);
      fields.push(field(name,type,required));
    };
    const many=(labels,type='file',required=false)=>labels.forEach(name=>put(name,type,required));
    const certificate=(_required)=>{
      put('特种作业人员证书及台账','file',_required);
      put('证书时间','date',_required);
      put('到期日期','date',_required);
    };
    const qualification=(required)=>{
      many(model.qualification.slice(0,2),'text',required);
      many(model.qualification.slice(2),'file',required);
    };
    if(g===0&&i===0)put(model['0:0'][0],'file',j>=2);
    if(g===0&&i===1){
      put(model['0:1'][0],'text',j>=2);
      many(model['0:1'].slice(1),'file',j>=2);
    }
    if(g===0&&(i===2||i===3&&j>=2))certificate(j===4);
    if(g===0&&[3,4].includes(i)){
      if(i===3)put(applicableQualification,'check');
      qualification(i===4&&j===4);
    }
    if(g===0&&i===5&&j===1){
      put(model.daily[0],'file',true);
      put('已核对计划包含已识别的培训需求','check',true);
    }
    if(g===0&&i===5&&j===2){
      many(model.daily.slice(1,5),'file',true);
      many(model.outside);
    }
    if(g===0&&i===5&&j===3)many(model.assessment,'textarea',true);
    if(g===0&&i===5&&j===4){
      many(model.daily.slice(0,6),'file',true);
      put('成绩','file',true);
      many(model.outside);
    }
    if(g===1&&i===0){
      put('岗位人员能力标准','file',true);
      put('岗位培训计划','file',true);
      many(model.appointment.filter(name=>name==='专业技能'||name==='技术职称'),'text',true);
      many(model.roster.map(label=>'岗位花名册：'+label),'text',true);
      qualification(false);
      put(applicableQualification,'check');
      certificate(false);
    }
    if(g===1&&i===1){
      put(archiveFile,'file');
      many(model.archive,'text',false);
      certificate(false);
    }
    if(g===2){
      put('提升技能活动记录','file',true);
      put(firstResult,'result');
      put(retryResult,'result');
      many(followupFields);
    }
    if(g===3&&j<2){
      put('班组安全活动计划及记录','file',j===0);
      if(j===0)put('已核对附件所列参与人','check',true);
      put(j===0?'附件核对的培训时长（小时）':actualHours,'number',true);
    }
    if(g===3&&j===2)put('班组安全活动检查记录','file',true);
    return fields;
  }

  function render(){
    flow.hidden=true;
    flow.replaceChildren();
    const g=indicator;
    objectNav.hidden=g===0;
    const entries=g===0?[['new','新建记录'],['work','办理'],['view','查阅']]:
      g===3?[['plan','编制计划'],['work','办理'],['view','查看记录']]:[['new','上传'],['view','查看记录']];
    const card=(i,content='')=>'<article><h3>'+esc(GROUPS[g].objects[i].name)+'</h3>'+content+'<div class="training-actions">'+
      entries.map(([action,label],j)=>'<button type="button" data-training-object="'+i+'" data-training-action="'+action+'" '+
        (label==='上传'?'data-training-upload ':'')+(!j?'class="primary"':'')+'>'+label+'</button>').join('')+'</div></article>';
    if(g===0||g===1){
      board.innerHTML='<div class="training-card-grid'+(g===0?' training-category-grid':'')+'">'+GROUPS[g].objects.map((_,i)=>card(i)).join('')+'</div>';
    }else if(g===3){
      const teams=[...new Set(read().filter(r=>r.group===3&&r.object===selected).map(teamOf).filter(Boolean))];
      if(!teams.includes(teamSelection))teamSelection='';
      board.innerHTML=card(selected,'<label class="training-team-select">部门/班组<select data-team-select><option value="">'+
        (teams.length?'查看全部班组记录':'暂无已填写的部门或班组')+'</option>'+
        teams.map(name=>'<option '+(name===teamSelection?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>');
    }else board.innerHTML=card(selected);
  }
  function teamOf(record){
    return String(record.tables?.[0]?.['d1-t50-c0']||'').replace(/^\s*部门\/班组\s*[：:]/,'').trim();
  }
  const subjectKeys=new Map();
  function tableSubjectKeys(g,i,id,rowIndexes,columns){
    if(subjectKeys.has(id))return subjectKeys.get(id);
    const item=WORD_STEPS[g][i][0].find(t=>t.id===id);
    const box=document.createElement('div');
    box.innerHTML=item.rendered;
    const rows=box.querySelector('table').rows;
    const keys=rowIndexes.flatMap(r=>columns.map(c=>{
      const position=item.rows[r]?.findIndex(cell=>cell.col===c);
      return rows[r]?.cells[position]?.dataset.wordEdit;
    })).filter(Boolean);
    subjectKeys.set(id,keys);
    return keys;
  }
  function subjectOf(g,i,record){
    if(g===3)return teamOf(record);
    const values=record.tables?.[0]||{};
    if(g===2)return ['d1-t48-c2','d1-t48-c4'].map(k=>values[k]?.trim()).filter(Boolean).join(' · ');
    if(g===1&&i===0)return values['d1-t40-c8']?.trim()||'';
    if(g!==1)return '';
    const keys=[
      ...tableSubjectKeys(g,i,'d1-t41',[1,2,3],[0,1]),
      ...tableSubjectKeys(g,i,'d1-t42',[1,2,3],[0,4]),
      ...tableSubjectKeys(g,i,'d1-t45',Array.from({length:11},(_,index)=>index+1),[2]),
      ...tableSubjectKeys(g,i,'d1-t47',Array.from({length:15},(_,index)=>index+6),[1,5])
    ];
    return [...new Set(keys.map(k=>values[k]?.trim()).filter(Boolean))].join('、');
  }
  const isSingle=g=>g===1||g===2;
  const workActions=[
    ['完善需求','编制计划','登记培训','填写评价','归档资料'],[],[],
    ['编辑计划','记录活动','提交检查记录']
  ];
  const matches=(r,g,i)=>r.group===g&&r.object===i&&(g!==3||!teamSelection||teamOf(r)===teamSelection);
  const listed=(r,g,i,mode)=>matches(r,g,i)&&
    (mode==='plan'?r.step===0:mode==='work'?r.step<groups[g].length&&(g!==3||r.step>0):true);
  function recordList(g,i,mode){
    const rows=read().filter(r=>listed(r,g,i,mode));
    const label=mode==='plan'?'编制计划':mode==='work'?'办理':'查看记录';
    show(GROUPS[g].objects[i].name+' · '+label,'<section class="training-form"><div class="training-actions">'+
      (mode==='plan'?'<button type="button" data-new class="primary">新建计划</button>':'')+
      (mode==='view'?'<button type="button" data-output="'+i+'">原输出成果</button>'+
      '<button type="button" data-history>查看原有提交记录</button>':'')+'</div>'+
      (g===3&&teamSelection?'<p>当前部门/班组：'+esc(teamSelection)+'</p>':'')+
      (isSingle(g)&&rows.length?'<label>按原表'+(g===1&&i===0?'岗位':'岗位或人员')+'查阅 <input type="search" data-record-filter></label>':'')+
      (rows.length?'<div class="training-table"><table><thead><tr><th>记录</th>'+(g>0?'<th>'+ (g===3?'部门/班组':'原表对象')+'</th>':'')+'<th>状态</th><th>操作</th></tr></thead><tbody>'+
       rows.map(r=>'<tr data-subject="'+esc(subjectOf(g,i,r))+'"><td>'+esc(r.name)+'</td>'+(g>0?'<td>'+esc(subjectOf(g,i,r)||'原表尚未填写')+'</td>':'')+
         '<td>'+esc(isSingle(g)?'已保存':r.step===0?'草稿':r.step>=groups[g].length?'已完成':'待'+workActions[g][r.step])+'</td><td><button type="button" data-record="'+esc(r.id)+'">打开记录</button></td></tr>').join('')+'</tbody></table></div>':
       '<div class="training-table"><table><thead><tr><th>记录</th>'+(g>0?'<th>'+(g===3?'部门/班组':'原表对象')+'</th>':'')+
       '<th>状态</th><th>操作</th></tr></thead><tbody>'+window.psmDemoLedgerUnits.map(unit=>'<tr><td>'+esc('演示：'+unit+' · '+GROUPS[g].objects[i].name+'记录')+'</td>'+
       (g>0?'<td>'+esc(g===3?(teamSelection||unit):GROUPS[g].objects[i].name)+'</td>':'')+
       '<td>'+(mode==='view'?'已归档':mode==='plan'?'待编制':'待办理')+
       '</td><td><button type="button" data-ledger-example>查看示例</button></td></tr>').join('')+'</tbody></table></div>')+'</section>');
    detail.querySelector('[data-new]')?.addEventListener('click',()=>open(g,i,0,null,false,mode));
    detail.querySelector('[data-history]')?.addEventListener('click',()=>history(g,i));
    detail.querySelector('[data-record-filter]')?.addEventListener('input',event=>{
      const query=event.target.value.trim().toLocaleLowerCase();
      detail.querySelectorAll('[data-subject]').forEach(row=>row.hidden=!row.dataset.subject.toLocaleLowerCase().includes(query));
    });
    detail.querySelectorAll('[data-record]').forEach(button=>button.onclick=()=>{
      const record=read().find(r=>r.id===button.dataset.record&&listed(r,g,i,mode));
      if(!record)return recordList(g,i,mode);
      if(mode==='view')viewRecord(g,i,record);
      else open(g,i,record.step,record,false,mode);
    });
  }
  async function disk(mode,operation){
    const db=await materialDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('submissions',mode);
      const request=operation(tx.objectStore('submissions'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=tx.onerror=()=>reject(tx.error||request.error);
    });
  }
  async function saveFile(file){
    const id='psm-training-file:'+crypto.randomUUID();
    await disk('readwrite',store=>store.put({id,blob:file}));
    return {id,name:file.name};
  }
  async function download(meta){
    const stored=await disk('readonly',store=>store.get(meta.id));
    if(!stored?.blob)throw Error('无法读取原附件。');
    const url=URL.createObjectURL(stored.blob),a=document.createElement('a');
    a.href=url;a.download=meta.name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function history(g,i){
    show('原有提交记录 · '+GROUPS[g].objects[i].name,'<section class="training-form"><div data-history-list>正在读取本机历史记录…</div><button type="button" data-back>返回列表</button></section>');
    const host=detail.querySelector('[data-history-list]');
    detail.querySelector('[data-back]').onclick=()=>recordList(g,i,'view');
    try{
      const records=(await disk('readonly',store=>store.index('objectKey').getAll(materialObjectKey(g,i))))
        .filter(r=>WORD_STEPS[g][i][r.node]&&!r.blankOutputVersion&&
          (g!==3||!teamSelection||teamOf({tables:{0:r.values}})===teamSelection)).sort((a,b)=>b.createdAt-a.createdAt);
      if(!host.isConnected)return;
      host.replaceChildren();
      for(const record of records){
        const j=record.node;
        const item=document.createElement('section'),heading=document.createElement('h4');
        heading.textContent=new Date(record.createdAt).toLocaleString('zh-CN');
        item.append(heading);
        if(record.note){
          const text=document.createElement('p');text.textContent=record.note;item.append(text);
        }
        const original=document.createElement('details');
        original.innerHTML='<summary>查看原表填写内容</summary><div class="word-stage-content training-table">'+WORD_STEPS[g][i][j].map(wordItemHtml).join('')+'</div>';
        prepareTables(original,WORD_STEPS[g][i][j],record.values||{},false);
        item.append(original);
        for(const file of record.files||[]){
          const button=document.createElement('button');button.type='button';button.textContent='下载 '+file.name;item.append(button);
          button.onclick=()=>{
            const url=URL.createObjectURL(file.blob||file),anchor=document.createElement('a');
            anchor.href=url;anchor.download=file.name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
          };
        }
        if(record.cloudId){
          const a=document.createElement('a');a.href=PSMCloud.base+'/library.html#record='+encodeURIComponent(record.cloudId);
          a.target='_blank';a.rel='noopener';a.textContent='查看公开输出库记录';item.append(a);
        }
        host.append(item);
      }
      if(!records.length)host.textContent='本机暂无该类别的原有提交记录。公开资料可在输出库查阅。';
    }catch(e){host.textContent=e.message;}
  }
  function cellAt(host,item,r,c){
    const data=item.rows[r];
    const column=data.findIndex(cell=>cell.col===c);
    return host.querySelector('[data-source-item="'+item.id+'"] table')?.rows[r]?.cells[column];
  }
  function inCell(cell,id,label,required=false){
    if(!cell)return;
    const control=document.createElement('span');
    control.className='training-inline-field';
    control.dataset.wordEdit=id;
    control.setAttribute('contenteditable','plaintext-only');
    control.setAttribute('role','textbox');
    control.setAttribute('aria-label',label);
    control.tabIndex=0;
    if(required)cell.dataset.psmRequired='true';
    cell.append(document.createElement('br'),control);
  }
  function choices(host,item,values,editable,options){
    const table=host.querySelector('[data-source-item="'+item.id+'"] table');
    for(const [rowIndex,row] of [...table.rows].entries()){
      for(const [column,cell] of [...row.cells].entries()){
        const raw=cell.textContent;
        if(!raw.includes('□'))continue;
        const key=item.id+'-choices-'+rowIndex+'-'+column;
        const parts=raw.split('□');
        cell.removeAttribute('contenteditable');
        cell.removeAttribute('data-word-edit');
        cell.removeAttribute('role');
        cell.removeAttribute('tabindex');
        cell.replaceChildren(document.createTextNode(parts[0]));
        for(const [index,part] of parts.slice(1).entries()){
          const label=document.createElement('label'),input=document.createElement('input');
          input.type='checkbox';input.disabled=!editable;input.checked=(values[key]||[]).includes(index);
          input.setAttribute('aria-label',part.trim().replace(/[＿_]+/g,''));
          label.className='training-option';
          label.append(input);
          const gap=part.match(/(?:＿|_){2,}/);
          if(gap){
            label.append(document.createTextNode(part.slice(0,gap.index)));
            cell.append(label);
            const other=document.createElement('input');
            other.type='text';other.disabled=!editable;
            other.dataset.optionText=key+'-'+index;
            other.setAttribute('aria-label','其它说明');
            other.value=values[other.dataset.optionText]||'';
            other.style.display='inline-block';
            cell.append(other,document.createTextNode(part.slice(gap.index+gap[0].length)));
          }else{
            label.append(document.createTextNode(part));
            cell.append(label);
          }
          options.push({key,index,input});
        }
      }
    }
  }
  function prepareTables(host,items,values,editable){
    const options=[];
    for(const item of items.filter(item=>item.type==='table')){
      if(['d1-t23','d1-t39'].includes(item.id))choices(host,item,values,editable,options);
      if(item.id==='d1-t39')inCell(cellAt(host,item,0,0),'training-content','培训内容',true);
      if(item.id==='d1-t38'){
        for(const c of [1,2,3])cellAt(host,item,0,c)?.setAttribute('data-psm-required','');
      }
      if(item.id==='d1-t48'){
        for(let r=2;r<item.rows.length;r++){
          for(const [c,label] of [[5,'实际工作结果'],[7,'得分']]){
            const cell=cellAt(host,item,r,c);
            if(cell&&cell.textContent.trim()&&c===5){
              cell.removeAttribute('contenteditable');cell.removeAttribute('data-word-edit');
              cell.removeAttribute('role');cell.removeAttribute('tabindex');
              inCell(cell,item.id+'-actual-'+r,label);
            }
          }
        }
      }
      if(item.id==='d1-t51'){
        for(let r=1;r<item.rows.length;r++){
          const row=cellAt(host,item,r,2)?.parentElement;
          if(row?.querySelector('[data-word-edit]'))for(const c of [2,4])cellAt(host,item,r,c)?.setAttribute('data-psm-required','');
        }
      }
      if(item.id==='d1-t40'){
        for(const r of [6,7])cellAt(host,item,r,2)?.setAttribute('data-psm-required','');
      }
      if(item.id==='d1-t53')for(let r=1;r<item.rows.length;r++){
        for(const c of [0,2,4])cellAt(host,item,r,c)?.setAttribute('data-psm-required','');
      }
    }
    const fields=[...host.querySelectorAll('[data-word-edit]')].filter(node=>node.hasAttribute('contenteditable'));
    for(const cell of fields){
      const id=cell.dataset.wordEdit;
      if(Object.hasOwn(values,id))cell.textContent=values[id];
      if(!editable){cell.removeAttribute('contenteditable');cell.removeAttribute('role');cell.removeAttribute('tabindex');}
    }
    return ()=>{
      const result=Object.fromEntries(fields.map(cell=>[cell.dataset.wordEdit,cell.innerText]));
      for(const option of options){
        result[option.key]??=[];
        if(option.input.checked)result[option.key].push(option.index);
      }
      for(const input of host.querySelectorAll('[data-option-text]'))result[input.dataset.optionText]=input.value;
      return result;
    };
  }
  function encodeFiles(record){
    const files=new Map();
    for(const [label,meta] of Object.entries(record?.files||{}))files.set(meta.id,{label,meta});
    for(const [step,items] of Object.entries(record?.stageFiles||{})){
      for(const item of items){
        if(typeof item==='string'||files.has(item.meta.id))continue;
        files.set(item.meta.id,{label:groups[record.group][step]+'：'+item.label,meta:item.meta});
      }
    }
    return [...files.values()];
  }
  function fallbackName(g,i){
    return GROUPS[g].objects[i].name+' '+new Date().toLocaleString('zh-CN');
  }
  function inputField(f,position,record,editable){
    if(!editable)return '';
    const value=record?.details?.[f.name];
    const id='control-'+position;
    const start='<label '+(f.required?'data-psm-required':'')+'>'+esc(f.name);
    if(f.type==='file')return start+'<input type="file" name="'+id+'"></label>';
    if(f.type==='textarea')return start+'<textarea name="'+id+'" rows="2">'+esc(value)+'</textarea></label>';
    if(f.type==='check')return start+' <input type="checkbox" name="'+id+'" '+(value?'checked':'')+'></label>';
    if(f.type==='result')return start+'<select name="'+id+'"><option value="">原记录未明确</option>'+
      ['合格','不合格'].map(state=>'<option'+(value===state?' selected':'')+'>'+state+'</option>').join('')+'</select></label>';
    return start+'<input name="'+id+'" type="'+f.type+'" '+(f.type==='number'?'min="0" step="any"':'')+' value="'+esc(value)+'"></label>';
  }
  function validate(g,i,j,fields,allFiles,values,table,host){
    const has=name=>!!allFiles[name]||typeof values[name]==='string'&&values[name].trim()||values[name]===true;
    const missing=fields.filter(f=>f.required&&!(g===2&&f.name==='提升技能活动记录')&&!has(f.name)).map(f=>f.name);
    if(g===0&&i===5&&j===2){
      const time=(table['d1-t38-c1']||'').replace(/[培训时间年月日：\s]/g,'');
      const department=(table['d1-t38-c2']||'').replace(/组织部门[:：]?/,'').trim();
      const duration=(table['d1-t38-c3']||'').replace(/培训课时[:：]?/,'').trim();
      if(!time)missing.push('实际培训时间');
      if(!department)missing.push('组织部门');
      if(!duration)missing.push('培训课时');
      if(!table['training-content']?.trim())missing.push('培训内容');
      if(!Object.entries(table).some(([id,v])=>/^d1-t39-c(?:6|8|10|12|14|16|18|20|22|24)$/.test(id)&&v.trim()))missing.push('参加人员');
    }
    if((g===0&&i===3&&j===4||g===1&&i===0)&&values[applicableQualification]){
      missing.push(...['任职资格及培训考核材料',...model.qualification].filter(name=>!has(name)));
    }
    if(g===0&&i===4&&j===4&&!has('任职资格及培训考核材料'))missing.push('任职资格及培训考核材料');
    if(g===0&&i===5&&j>=2&&model.outside.some(has))missing.push(...model.outside.filter(name=>!has(name)));
    if(g===1&&i===1&&has('安全教育培训档案'))missing.push(...model.archive.filter(name=>!has(name)));
    if(g===1&&i===0){
      const item=WORD_STEPS[g][i][j].find(o=>o.id==='d1-t40');
      for(const [row,label] of [[6,'学历'],[7,'工作经历']]){
        const cell=cellAt(host,item,row,2);
        if(!cell||!table[cell.dataset.wordEdit]?.trim())missing.push(label);
      }
    }
    if(g===1&&has('特种作业人员证书及台账')){
      missing.push(...model.certificate.slice(1).filter(name=>!has(name)));
    }
    if(has('证书时间')&&has('到期日期')&&values['到期日期']<values['证书时间'])return '到期日期不能早于证书时间。';
    if(g===3&&j<2){
      const item=WORD_STEPS[g][i][j].find(o=>o.id===(j===0?'d1-t51':'d1-t53'));
      const indexes=j===0?[2,4]:[0,2,4];
      const rows=item.rows.slice(1).map((_,r)=>[...host.querySelector('[data-source-item="'+item.id+'"] table').rows[r+1].cells]);
      const entered=rows.filter(row=>row.some(cell=>cell.dataset.wordEdit&&table[cell.dataset.wordEdit]?.trim()));
      if(j===0&&!(table['d1-t50-c0']||'').replace(/部门\/班组[：:]?/,'').trim())missing.push('部门/班组');
      if(!entered.length||entered.some(row=>indexes.some(c=>!table[row[c]?.dataset.wordEdit]?.trim()))){
        missing.push(j===0?'活动具体内容及要求、完成时间':'活动日期、实际参加人员、活动内容');
      }
    }
    if(missing.length)return '请补齐：'+[...new Set(missing)].join('、')+'。';
    return '';
  }
  function actionHint(g,i,j){
    if(g===0&&[1,2,3,4].includes(i)&&j<2)return '原材料入口继续保留。签到、试卷、证书等在实际形成后补交。';
    if(g===0&&[3,4].includes(i))return '4.3.1 仅按原文所列适用人员办理。资格与考试材料按原记录核对。';
    if(g===0&&i===5&&j===3)return '本节点未挂载独立评价表。按原要求登记评价内容并提交已有评价记录。';
    if(g===1&&i===0)return '原表「资格证书」栏按原样保留。技术职称另按原材料核对。任职资格与证书规则按适用人员核对。';
    if(g===1&&i===1)return '暂无可核实的在册名单和人员匹配口径。按本条记录保存，外来人员材料不作在册员工缺档判断。';
    if(g===2)return '按原记录核对结论。示例工作结果不计为实际结果，得分不用于推断合格。';
    if(g===3&&j<2)return '请人工核对附件中的实际参与人和培训时长。核对时长仅作原规则提醒。';
    if(g===3&&j===2)return '当前记录尚未提交检查材料时，在此提醒；检查频次仍以原要求为准。';
    return '';
  }

  function fileList(attachments){
    return attachments.length?'<h4>本条记录已有材料</h4><ul>'+attachments.map(({label,meta},n)=>
      '<li>'+esc(label)+' <button type="button" data-download="'+n+'">下载 '+esc(meta.name)+'</button></li>').join('')+'</ul>':'';
  }
  function bindDownloads(attachments,status){
    detail.querySelectorAll('[data-download]').forEach(button=>button.onclick=()=>download(attachments[Number(button.dataset.download)].meta).catch(e=>{status.textContent=e.message;}));
  }
  function readonlyForms(g,i,indexes){
    return indexes.map(index=>'<div class="word-stage-content training-table" data-prior="'+index+'">'+
      WORD_STEPS[g][i][index].map(wordItemHtml).join('')+'</div>').join('');
  }
  function fillReadonlyForms(g,i,record){
    detail.querySelectorAll('[data-prior]').forEach(section=>{
      const index=Number(section.dataset.prior);
      prepareTables(section,WORD_STEPS[g][i][index],record.tables?.[index]||{},false);
    });
  }
  function referenceMaterials(g,i,record){
    const pending=WORD_STEPS[g][i].map((_,index)=>index).filter(index=>index>record.step);
    if(!pending.length)return '';
    const items=new Map(pending.flatMap(index=>WORD_STEPS[g][i][index]).map(item=>[item.id,item]));
    const labels=new Set(pending.flatMap(index=>specs(g,i,index).filter(field=>field.type==='file').map(field=>field.name)));
    return '<details><summary>参考表格和材料</summary><div class="training-table" data-reference>'+[...items.values()].map(wordItemHtml).join('')+
      '<ul>'+[...labels].map(label=>'<li>'+esc(label)+'</li>').join('')+'</ul></div></details>';
  }
  function viewRecord(g,i,record){
    const attachments=encodeFiles(record),indexes=Object.keys(record.tables||{}).map(Number).filter(index=>WORD_STEPS[g][i][index]);
    const needed=g===2?followups(record.details?.[firstResult],record.details?.[retryResult]):[];
    const outputRecords=record.publishedSteps?.filter(index=>indexes.includes(index))||[];
    const outputs=outputRecords.length?'<details><summary>提交已办材料到公开输出库</summary><div class="training-actions">'+outputRecords.map(index=>{
      const labels=record.stageFiles?.[index]?.map(slot=>typeof slot==='string'?slot:slot.label)||[];
      const text=labels.join('、')||workActions[g][index]||GROUPS[g].objects[i].name;
      return '<button type="button" data-cloud-index="'+index+'">'+esc(text)+'</button>';
    }).join('')+'</div></details>':'';
    const notes=indexes.flatMap(index=>Object.entries(record.stageDetails?.[index]||{}))
      .filter(([name,value])=>value&&!(g===2&&name===retryResult&&!needed.length));
    const teamNotice=g===3&&record.step>=2&&!record.files?.['班组安全活动检查记录']?
      '<p>提醒：当前实施记录尚未提交班组安全活动检查记录。</p>':'';
    show(record.name,'<section class="training-form">'+teamNotice+readonlyForms(g,i,indexes)+fileList(attachments)+
      (notes.length?'<details><summary>已保存的核对内容</summary>'+notes.map(([name,value])=>'<p>'+esc(name)+'：'+esc(value===true?'已核对':value)+'</p>').join('')+'</details>':'')+
      (needed.length?'<div class="training-actions"><button type="button" data-followup>关联'+needed.join('、')+'</button></div>':'')+
      referenceMaterials(g,i,record)+outputs+'<div class="training-actions"><button type="button" data-back>返回列表</button></div><p data-status role="status"></p></section>');
    const status=detail.querySelector('[data-status]');
    fillReadonlyForms(g,i,record);
    detail.querySelectorAll('[data-reference] [contenteditable]').forEach(control=>{
      control.removeAttribute('contenteditable');control.removeAttribute('tabindex');control.removeAttribute('role');
    });
    bindDownloads(attachments,status);
    detail.querySelector('[data-back]').onclick=()=>recordList(g,i,'view');
    detail.querySelector('[data-followup]')?.addEventListener('click',()=>open(g,i,0,record,false,'view'));
    detail.querySelectorAll('[data-cloud-index]').forEach(button=>{
      const index=Number(button.dataset.cloudIndex);
      bindCloud(button,g,i,index,record,WORD_STEPS[g][i][index],status);
    });
  }
  function open(g,i,j,record=null,preview=false,mode='work'){
    const allow=!preview&&(!record?j===0:isSingle(g)||record.step===j);
    const fields=specs(g,i,j),items=WORD_STEPS[g][i][j];
    const attachments=encodeFiles(record);
    const previous=record&&j>0?Array.from({length:j},(_,index)=>index).filter(index=>WORD_STEPS[g][i][index].length):[];
    const hint=actionHint(g,i,j);
    const canPublish=record?.publishedSteps?.includes(j);
    const action=isSingle(g)?'上传':g===0&&j===0&&!record?'新建记录':workActions[g][j];
    show(GROUPS[g].objects[i].name+' · '+action,'<section class="training-form">'+basicSource(g,i,j)+(hint?'<p>'+esc(hint)+'</p>':'')+
      (previous.length?'<details '+(g===3?'open':'')+'><summary>本记录已有原表</summary>'+readonlyForms(g,i,previous)+'</details>':'')+
      '<div class="word-stage-content training-table" data-current>'+items.map(wordItemHtml).join('')+'</div>'+
      fileList(attachments)+
      '<form id="training-form">'+(allow?fields.map((f,n)=>inputField(f,n,record,true)).join(''):
        '<h4>原材料及核对项</h4><ul>'+fields.map(f=>'<li '+(f.required?'data-psm-required':'')+'>'+esc(f.name)+'</li>').join('')+'</ul>')+
      (record&&!allow&&Object.keys(record.details||{}).length?'<details><summary>已保存的核对内容</summary>'+fields.filter(f=>record.details?.[f.name]).map(f=>'<p>'+esc(f.name)+'：'+esc(record.details[f.name]===true?'已核对':record.details[f.name])+'</p>').join('')+'</details>':'')+
      '<p data-notice role="status"></p><div class="training-actions">'+(allow?'<button type="submit" value="save">保存</button>'+
        '<button type="submit" class="primary" value="submit">'+(isSingle(g)?'上传材料':g===3?['发布','记录活动','提交检查记录'][j]:'提交')+'</button>':'')+
      (canPublish?'<button type="button" data-cloud>提交到公开输出库</button>':'')+
      '<button type="button" data-back>返回列表</button></div><p data-status role="status"></p></form></section>');
    const form=detail.querySelector('form'),status=form.querySelector('[data-status]'), notice=form.querySelector('[data-notice]');
    detail.querySelectorAll('.basic-source p').forEach(p=>{if(/必填|必选|必须|上传即满足/.test(p.textContent))p.dataset.psmRequired='true';});
    const starting=record?.tables?.[j]||
      (g===3&&j===0&&!preview&&teamSelection?{'d1-t50-c0':'部门/班组：'+teamSelection}:{});
    const extract=prepareTables(detail.querySelector('[data-current]'),items,starting,allow);
    if(record)fillReadonlyForms(g,i,record);
    form.querySelector('[data-back]').onclick=()=>recordList(g,i,mode);
    bindDownloads(attachments,status);
    const fieldValue=name=>{
      const index=fields.findIndex(f=>f.name===name);
      return form.elements.namedItem('control-'+index)?.value??record?.details?.[name];
    };
    function notices(){
      if(g===3&&j<2){
        const hours=fieldValue(j===0?'附件核对的培训时长（小时）':actualHours);
        notice.textContent=hours!==''&&hours!=null&&Number(hours)<2?'提醒：培训时长不足 2 小时。':'';
      }
      if(g===3&&j===2&&!record?.files?.['班组安全活动检查记录']){
        notice.textContent='提醒：当前实施记录尚未提交班组安全活动检查记录。';
      }
      if(g===2){
        const first=fieldValue(firstResult),second=fieldValue(retryResult);
        const needed=followups(first,second);
        for(const [index,f] of fields.entries()){
          if(f.name!==retryResult&&!followupFields.includes(f.name))continue;
          const control=form.elements.namedItem('control-'+index);
          if(!control)continue;
          const visible=f.name===retryResult?needed.length>0:needed.includes(f.name);
          control.disabled=!visible;
          control.closest('label').hidden=!visible;
          control.closest('label').dataset.psmRequired=String(visible&&f.name!==retryResult);
        }
        notice.textContent=needed.length?'按本次原记录结论核对：'+needed.join('、')+'。':'';
      }
      if(g===1&&i===1){
        const file=form.elements.namedItem('control-'+fields.findIndex(f=>f.name===archiveFile));
        fields.forEach((field,index)=>{
          if(!model.archive.includes(field.name))return;
          const label=form.elements.namedItem('control-'+index)?.closest('label');
          if(label)label.dataset.psmRequired=String(!!(record?.files?.[archiveFile]||file?.files.length));
        });
      }
      if(g===0&&i===3||g===1&&i===0){
        const required=!!form.elements.namedItem('control-'+fields.findIndex(f=>f.name===applicableQualification))?.checked;
        fields.forEach((field,index)=>{
          if(!['任职资格及培训考核材料',...model.qualification].includes(field.name))return;
          const label=form.elements.namedItem('control-'+index)?.closest('label');
          if(label)label.dataset.psmRequired=String(required);
        });
      }
    }
    form.addEventListener('input',notices);
    form.addEventListener('change',notices);
    notices();
    bindCloud(form.querySelector('[data-cloud]'),g,i,j,record,items,status);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!allow||!['save','submit'].includes(event.submitter?.value))return;
      const current=record&&read().find(r=>r.id===record.id&&matches(r,g,i));
      if(record&&(!current||current.revision!==record.revision||current.step!==j)){
        status.textContent='记录已变更，请返回列表重新打开。';
        return;
      }
      const submit=event.submitter?.value==='submit',input=new FormData(form),table=extract();
      if(g===3&&j===0&&teamSelection&&teamOf({tables:{0:table}})!==teamSelection){
        status.textContent='计划中的部门/班组须与当前选择一致。';
        return;
      }
      const values={...record?.details},files={...record?.files},pending=[];
      fields.forEach((f,i)=>{
        const value=input.get('control-'+i);
        if(f.type==='file'){
          if(value?.name){files[f.name]=value;pending.push([f.name,value]);}
        }else values[f.name]=f.type==='check'?value==='on':String(value||'').trim();
      });
      const error=submit?validate(g,i,j,fields,files,values,table,detail.querySelector('[data-current]')):'';
      if(error){status.textContent=error;return;}
      if(g===2&&values[firstResult]==='不合格'){
        const required=followups(values[firstResult],values[retryResult]);
        const missing=required.filter(name=>!files[name]);
        if(missing.length)notice.textContent='本次原记录待关联：'+missing.join('、')+'。可以先保存。';
      }
      const actions=[...form.querySelectorAll('[type=submit]')];
      actions.forEach(button=>button.disabled=true);
      try{
        for(const [name,file] of pending)files[name]=await saveFile(file);
        const rows=read(),latest=record&&rows.find(r=>r.id===record.id&&r.group===g&&r.object===i);
        if(record&&(!latest||latest.revision!==record.revision||latest.step!==j))throw Error('记录已变更，请返回列表重新打开。');
        const name=record?.name||(g===3&&table['d1-t50-c0']?.replace(/部门\/班组[：:]/,'').trim())||fallbackName(g,i);
        const next={...latest,id:record?.id||crypto.randomUUID(),revision:crypto.randomUUID(),name,group:g,object:i,step:submit&&!isSingle(g)?j+1:j,
          files,details:values,tables:{...latest?.tables,[j]:table},
          publishedSteps:submit?[...new Set([...(latest?.publishedSteps||[]),j])]:
            (latest?.publishedSteps||[]).filter(step=>!isSingle(g)||step!==j),
          stageFiles:{...latest?.stageFiles,[j]:fields.filter(f=>f.type==='file'&&files[f.name]).map(f=>({label:f.name,meta:files[f.name]}))},
          stageDetails:{...latest?.stageDetails,[j]:Object.fromEntries(fields.filter(f=>f.type!=='file').map(f=>[f.name,values[f.name]]))}};
        localStorage.setItem(key,JSON.stringify(latest?rows.map(r=>r.id===next.id?next:r):rows.concat(next)));
        if(g===3)render();
        if(dialog.open&&form.isConnected){
          if(submit&&g===3&&j===0)viewRecord(g,i,next);
          else if(submit)recordList(g,i,mode);
          else{open(g,i,j,next,false,mode);detail.querySelector('[data-status]').textContent='已保存。';}
        }
      }catch(e){status.textContent=e.message;}
      finally{actions.forEach(button=>button.disabled=false);}
    };
  }
  function bindCloud(cloudButton,g,i,j,record,items,status){
    if(!cloudButton)return;
    cloudButton.onclick=async()=>{
      cloudButton.disabled=true;
      try{
        const latest=read().find(r=>r.id===record.id);
        if(latest?.revision!==record.revision||!latest.publishedSteps?.includes(j))throw Error('本条记录已更新，请重新打开后提交。');
        const entry=(await PSMCloud.catalog()).find(item=>item.materialPage===MATERIAL_PAGE&&item.group===g&&item.objectIndex===i&&item.node===j);
        if(!entry)throw Error('输出库没有本对象、本节点的对应入口。');
        const savedLabels=latest.stageFiles?.[j]||[];
        const files=await Promise.all(savedLabels.map(async slot=>{
          const meta=typeof slot==='string'?latest.files[slot]:slot.meta;
          const result=await disk('readonly',store=>store.get(meta.id));
          if(!result?.blob)throw Error('无法读取 '+meta.name+'。');
          return {name:meta.name,size:result.blob.size,type:result.blob.type,blob:result.blob};
        }));
        const host=document.createElement('section'),saved=latest.tables?.[j]||{};
        host.innerHTML=items.map(wordItemHtml).join('');
        prepareTables(host,items,saved,false);
        for(const input of host.querySelectorAll('input')){
          if(input.type==='checkbox')input.replaceWith(document.createTextNode(input.checked?'☑':'□'));
          else input.replaceWith(document.createTextNode(input.value));
        }
        const snapshot=PSMCloud.snapshot(host),details=latest.stageDetails?.[j]||{};
        const fields=Object.entries(details).filter(([,value])=>value!==''&&value!==false);
        if(fields.length)snapshot.push({kind:'paragraph',text:fields.map(([label,value])=>label+'：'+(value===true?'已核对':value)).join('\n')});
        const draftKey='psm-training-cloud:'+latest.id+':'+j, fingerprint=JSON.stringify([snapshot,savedLabels,files.map(f=>[f.name,f.blob.lastModified])]);
        let draft=JSON.parse(localStorage.getItem(draftKey)||'null');
        if(draft?.fingerprint!==fingerprint){
          draft={fingerprint,createdAt:Date.now(),cloudRequest:{clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()}};
          localStorage.setItem(draftKey,JSON.stringify(draft));
        }
        const cloudId=await PSMCloud.upload({id:draft.cloudRequest.clientKey,objectKey:materialObjectKey(g,i),node:j,createdAt:draft.createdAt,
          strictWordVersion:2,values:saved,cloudRequest:draft.cloudRequest,sourceItems:items.map(item=>item.id),snapshot,files,note:latest.name+' · '+groups[g][j]
        },entry,text=>status.textContent=text);
        status.textContent='已提交到公开输出库。 ';
        const link=document.createElement('a');
        link.href=PSMCloud.base+'/library.html#record='+encodeURIComponent(cloudId);link.target='_blank';link.rel='noopener';link.textContent='查看本次提交';status.append(link);
      }catch(e){status.textContent=e.message;}
      finally{cloudButton.disabled=false;}
    };
  }
  board.onclick=event=>{
    const button=event.target.closest('[data-training-action]');
    if(!button)return;
    const g=indicator,i=Number(button.dataset.trainingObject),mode=button.dataset.trainingAction;
    if(mode==='new')open(g,i,0,null,false,'view');
    else if(mode==='plan'&&!read().some(r=>listed(r,g,i,'plan')))open(g,i,0,null,false,mode);
    else recordList(g,i,mode);
  };
  board.addEventListener('change',event=>{if(event.target.matches('[data-team-select]'))teamSelection=event.target.value;});
  const previousRender=window.render;
  window.render=(...args)=>{previousRender(...args);render();};
  render();
})();
