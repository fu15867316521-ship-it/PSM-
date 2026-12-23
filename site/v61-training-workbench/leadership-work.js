(() => {
  const tracks = {
    1: [
      { name:'风险研判', label:'风险研判记录', states:['待研判','已研判'], complete:1, steps:[0,1,3], date:'研判日期' },
      { name:'安全承诺公示', label:'安全承诺记录', states:['待提交','已提交','已审批','已公示'], complete:3, steps:[0,1,2,3], parent:0, date:'承诺日期' }
    ],
    2: [
      { name:'会议召开', label:'会议名称', states:['已计划','已召开'], complete:1, steps:[0,1,2,4], date:'会议日期' },
      { name:'会议纪要归档', label:'纪要名称', states:['待形成','已形成','已归档'], complete:2, steps:[2,4], parent:0 },
      { name:'决议落实', label:'决议事项', states:['待办理','办理中','已办结'], complete:2, steps:[2,3,4], parent:0, date:'完成期限' }
    ],
    3: [
      { name:'机构设置材料', label:'机构名称', states:['待提交','已提交'], complete:1, steps:[0] },
      { name:'岗位任命材料', label:'岗位名称', states:['待提交','已提交'], complete:1, steps:[0] }
    ],
    4: [
      { name:'年度费用计划', label:'费用项目', states:['草稿','已列入计划'], complete:1, steps:[0,1,2,3,4], money:['计划金额'] },
      { name:'提取与使用', label:'办理事项', states:['待申请','已申请','已审批','已提取','已归档'], complete:3, steps:[1,2,3,4], parent:0, money:['审批金额','提取金额','使用金额'] }
    ],
    5: [
      { name:'个人行动计划', label:'人员姓名', states:['待编制','已编制','已审批','已发布','已考核'], complete:4, steps:[0,1,2,3] }
    ],
    6: [
      { name:'带班排班与执行', label:'班次或岗位', states:['已排班','已提交记录','已核查'], complete:1, steps:[0,1,2,3,4], date:'排班日期' },
      { name:'值班排班与执行', label:'班次或岗位', states:['已排班','已提交记录','已核查'], complete:1, steps:[0,1,2,3,4], date:'排班日期' }
    ],
    7: [
      { name:'安全文化活动', label:'活动名称', states:['已计划','已发布','已完成'], complete:2, steps:[0,1,2,3,4,6], date:'活动日期' },
      { name:'感知度调研', label:'调研人员或岗位', states:['待回收','已回收'], complete:1, steps:[5,6] },
      { name:'年度总结', label:'总结名称', states:['待完成','已完成'], complete:1, steps:[6] }
    ]
  };
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const opener=window.step;
  let year=new Date().getFullYear();
  const id=(g,i)=>'psm-leadership-work-v1:'+year+':'+g+':'+i;
  const read=(g,i)=>JSON.parse(localStorage.getItem(id(g,i))||'[]');
  const money=amount=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(amount)+' 元';
  function mount(g,i,j){
    const host=document.createElement('section');
    host.className='leadership-work';
    document.querySelector('#detail').prepend(host);
    const definitions=tracks[g];
    const allowed=definitions.map((t,n)=>t.steps.includes(j)?n:-1).filter(n=>n>=0);
    let selected=allowed[0],editing=null;
    function render(message=''){
      let records;
      try{records=read(g,i);}catch{host.textContent='无法读取此浏览器中的办理台账。';return;}
      const state=(n,min)=>records.filter(r=>r.track===n&&r.stage>=min).length;
      const progress=(label,num,den)=>'<span>'+label+' <b>'+(den?num+'/'+den:'暂无记录')+'</b></span>';
      const cards=definitions.map((t,n)=>{
        const rows=records.filter(r=>r.track===n),total=rows.length;
        let stats=progress(t.states[t.complete],state(n,t.complete),total);
        if(g===5)stats=[1,3,4].map(k=>progress(t.states[k],state(n,k),total)).join('');
        if(g===6)stats=[1,2].map(k=>progress(t.states[k],state(n,k),total)).join('');
        if(g===4&&total)stats+=t.money.map((label,k)=>'<span>'+label+' <b>'+money(rows.reduce((sum,r)=>sum+(Number(r.amounts?.[k])||0),0))+'</b></span>').join('');
        return '<button type="button" data-work-track="'+n+'" aria-pressed="'+(n===selected)+'"><strong>'+t.name+'</strong>'+stats+'</button>';
      }).join('');
      const t=definitions[selected],canEdit=allowed.includes(selected), visible=records.filter(r=>r.track===selected);
      const draft=visible.find(r=>r.id===editing);
      const minutes=g===2&&selected===1;
      const requires=(stage)=>(g===1&&selected===1&&stage>=1)||(g===2&&selected===1&&stage>=1)||(g===3&&stage>=1)||(g===5&&stage>=1)||(g===6&&stage>=1);
      const today=new Date(),dateToday=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
      const timing=r=>minutes&&r.details?.due&&(r.details.submitted?r.details.submitted>r.details.due:dateToday>r.details.due)?'（纪要超期）':'';

      const parentOptions=records.filter(r=>r.track===t.parent);
      const parentName=r=>records.find(p=>p.id===r.parent)?.name||'';
      const rows=visible.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(parentName(r)||'—')+'</td><td>'+esc(r.owner||'—')+'</td><td>'+esc(r.details?.due||r.date||'—')+'</td><td>'+esc(t.states[r.stage]+timing(r))+'</td><td>'+(canEdit?'<button data-work-edit="'+esc(r.id)+'" type="button">办理</button>':'')+'</td></tr>').join('');
      const label=(name,content)=>'<label>'+name+content+'</label>';
      let form='';
      if(canEdit&&editing!==null){
        form='<form class="leadership-work-form">'+
          label(t.label,'<input name="entryName" required value="'+esc(draft?.name)+'">')+
          (t.parent===undefined?'':label('关联'+definitions[t.parent].name,'<select name="parent" required><option value="">请选择</option>'+parentOptions.map(r=>'<option value="'+esc(r.id)+'" '+(draft?.parent===r.id?'selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select>'))+
          label('责任人或单位','<input name="owner" value="'+esc(draft?.owner)+'">')+
          (t.date?label(t.date,'<input name="recordDate" type="date" value="'+esc(draft?.date)+'">'):'')+
          label('办理状态','<select name="stage">'+t.states.map((status,k)=>'<option value="'+k+'" '+(draft?.stage===k?'selected':'')+'>'+status+'</option>').join('')+'</select>')+
          (t.money||[]).map((v,k)=>label(v+'（元）','<input name="amount'+k+'" type="number" min="0" step="0.01" value="'+esc(draft?.amounts?.[k])+'">')).join('')+
          (minutes?label('纪要应提交日期','<input required type="date" name="due" value="'+esc(draft?.details?.due)+'">')+label('纪要实际提交日期','<input type="date" name="submitted" value="'+esc(draft?.details?.submitted)+'">'):'')+
          label('本条办理材料','<input name="evidence" type="file">')+(draft?.evidence?'<button data-work-download type="button">下载 '+esc(draft.evidence.name)+'</button>':'')+
          label('办理说明','<textarea name="remark" rows="2">'+esc(draft?.remark)+'</textarea>')+
          (t.parent!==undefined&&!parentOptions.length?'<p>请先登记'+definitions[t.parent].name+'，再回来关联。</p>':'')+
          '<div><button type="submit">保存记录</button> <button data-work-cancel type="button">取消</button></div></form>';
      }
      host.innerHTML='<div class="work-head"><div><h3>'+esc(GROUPS[g].objects[i].name)+'办理台账</h3><p>核验记录和本条材料保存在当前浏览器。下方是原有流程的材料提交区。</p></div><label>年度 <input class="work-year" type="number" min="2000" max="2100" value="'+year+'"></label></div><div class="work-cards">'+cards+'</div>'+
        '<div class="work-head"><h4>'+t.name+'</h4>'+(canEdit?'<button type="button" data-work-add>新增记录</button>':'<small>当前步骤可查看。请到「'+t.steps.map(k=>GROUPS[g].objects[i].steps[k]).join('、')+'」办理。</small>')+'</div>'+
        (rows?'<div class="work-scroll"><table><thead><tr><th>事项</th><th>关联记录</th><th>责任人或单位</th><th>'+ (t.date||'日期') +'</th><th>状态</th><th>操作</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>暂无记录</p>')+form+'<p role="status" class="work-status">'+esc(message)+'</p>';
      host.querySelector('.work-year').onchange=e=>{const input=e.target;if(input.value&&input.checkValidity()){year=Number(input.value);editing=null;render();}};
      const editor=host.querySelector('form');
      if(editor){
        const markRequired=()=>{
          const stage=Number(editor.elements.stage.value);
          editor.elements.evidence.closest('label').dataset.psmRequired=String(requires(stage));
          if(minutes)editor.elements.submitted.closest('label').dataset.psmRequired=String(stage>=1);
          if(g===1&&editor.elements.recordDate)editor.elements.recordDate.closest('label').dataset.psmRequired='true';
        };
        editor.elements.stage.addEventListener('change',markRequired);
        markRequired();
      }
      if(editor)editor.onsubmit=async e=>{
        e.preventDefault();
        const fields=new FormData(editor), name=String(fields.get('entryName')).trim();
        if(!name){host.querySelector('.work-status').textContent='请填写事项名称。';return;}
        const stage=Number(fields.get('stage'));
        const record={id:draft?.id||crypto.randomUUID(),track:selected,name,stage,owner:String(fields.get('owner')||'').trim(),parent:fields.get('parent')||null,date:fields.get('recordDate')||'',remark:String(fields.get('remark')||'').trim(),amounts:(t.money||[]).map((_,k)=>fields.get('amount'+k)||'')};
        const attachment=fields.get('evidence');
        record.evidence=draft?.evidence;
        record.details={due:fields.get('due')||'',submitted:fields.get('submitted')||''};
        const status=host.querySelector('.work-status');
        if(g===1&&!record.date){status.textContent='请填写对应日期。';return;}
        if(minutes&&stage>=1&&!record.details.submitted){status.textContent='请登记纪要实际提交日期。';return;}
        if(minutes&&record.details.submitted>dateToday){status.textContent='实际提交日期不能晚于今天。';return;}
        if(requires(stage)&&!attachment?.name&&!record.evidence){status.textContent='请上传本条办理材料后再保存该状态。';return;}
        const submit=editor.querySelector('[type=submit]');
        submit.disabled=true;
        try{
          if(attachment?.name)record.evidence=await window.psmRuleForms.saveFile(crypto.randomUUID(),attachment);
          const current=read(g,i);
          if(record.parent&&!current.some(r=>r.id===record.parent&&r.track===t.parent))throw Error('parent');
          localStorage.setItem(id(g,i),JSON.stringify(current.filter(r=>r.id!==record.id).concat(record)));
          editing=null;render('已保存，进度已更新。');
        }catch{host.querySelector('.work-status').textContent='保存失败，请检查浏览器存储或关联记录。';}finally{submit.disabled=false;}
      };
      window.psmRuleForms?.attach(host,g,i,j,year,records);
    }
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.workTrack!==undefined){selected=Number(b.dataset.workTrack);editing=null;render();}
      if(b.hasAttribute('data-work-download')){
        const record=read(g,i).find(r=>r.id===editing);
        if(record?.evidence)window.psmRuleForms.download(record.evidence).catch(()=>{host.querySelector('.work-status').textContent='无法读取该附件。';});
      }
      if(b.hasAttribute('data-work-add')){editing='new';render();}
      if(b.dataset.workEdit){editing=b.dataset.workEdit;render();}
      if(b.hasAttribute('data-work-cancel')){editing=null;render();}
    };
    render();
  }
  window.step=(i,j)=>{
    opener(i,j);
    if(tracks[indicator])mount(indicator,i,j);
  };
})();
