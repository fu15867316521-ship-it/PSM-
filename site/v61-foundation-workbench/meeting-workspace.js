(() => {
  const flows=document.querySelector('#flows');
  const board=document.createElement('section');
  board.id='meeting-home';
  flows.after(board);
  const phases=['待召开','待形成纪要','决议跟踪','待归档','已归档'];
  const actions=['登记召开','填写纪要','跟踪决议','归档与共享','查看归档'];
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let year=new Date().getFullYear();
  const key=(i,y=year)=>'psm-leadership-work-v1:'+y+':2:'+i;
  const read=(i,y=year)=>JSON.parse(localStorage.getItem(key(i,y))||'[]');
  const save=(i,rows,y=year)=>localStorage.setItem(key(i,y),JSON.stringify(rows));
  const label=i=>GROUPS[2].objects[i].name;
  const phase=r=>r.meetingPhase??(r.stage>=1?1:0);
  const openStep=window.step;
  const mainDialog=document.querySelector('#dialog');
  const picker=document.createElement('dialog');
  picker.id='meeting-picker';
  document.body.append(picker);
  const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

  function refresh(){
    board.hidden=indicator!==2;
    if(indicator!==2){if(picker.open)picker.close();return;}
    flows.hidden=true;
    let cards;
    try{
      cards=[selected].map(i=>{
        const meetings=read(i).filter(r=>r.track===0);
        const pending=meetings.filter(r=>phase(r)<4).length;
        const tasks=read(i).filter(r=>r.track===2);
        const progress=tasks.length?' · 已办结决议 '+tasks.filter(t=>t.stage===2).length+'/'+tasks.length:'';
        return '<article class="meeting-card"><h3>'+label(i)+'</h3><p>'+meetings.length+' 场会议 · '+pending+' 场待办理'+progress+'</p><div class="meeting-actions"><button type="button" data-prepare="'+i+'">会议准备</button><button type="button" class="meeting-primary" data-list="'+i+'">会议办理</button></div></article>';
      }).join('');
    }catch{board.textContent='当前浏览器中的会议记录无法读取。';return;}
    board.innerHTML='<div class="meeting-toolbar"><label>年度 <input id="meeting-year" type="number" min="2000" max="2100" value="'+year+'"></label></div><div class="meeting-grid">'+cards+'</div>';
    board.querySelector('input').onchange=e=>{if(e.target.value&&e.target.checkValidity()){year=Number(e.target.value);refresh();}};
  }
  function list(i){
    const meetings=read(i).filter(r=>r.track===0);
    picker.innerHTML='<div class="meeting-toolbar"><h3>'+label(i)+' · '+year+' 年会议</h3><button type="button" data-meeting-close>关闭</button></div>'+
      (meetings.length?'<div class="meeting-scroll"><table><thead><tr><th>会议</th><th>计划日期</th><th>当前状态</th><th>操作</th></tr></thead><tbody>'+meetings.map(r=>'<tr><td>'+escape(r.name)+'</td><td>'+escape(r.date||'—')+'</td><td>'+phases[phase(r)]+'</td><td><button type="button" data-record="'+escape(r.id)+'">'+actions[phase(r)]+'</button></td></tr>').join('')+'</tbody></table></div>':'<p>暂无会议。先在「会议准备」登记一场。</p>');
    picker.querySelector('[data-meeting-close]').onclick=()=>picker.close();
    picker.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>{
      const r=read(i).find(x=>x.track===0&&x.id===b.dataset.record);
      if(r){picker.close();edit(i,r);}
    });
    if(!picker.open)picker.showModal();
  }
  const documentTypes=[
    '安全生产管理机构设置和相关岗位任命文件',
    '治安保卫机构设置和专职治安保卫人员配置文件',
    '安全生产管理网络文件',
    '企业专职消防队机构设置、人员招录等文件'
  ];
  const minutesFields=[
    ['number','文号'],['time','会议时间','datetime-local'],['place','会议地点'],
    ['chair','主持人'],['recorder','记录人'],['attendance','出席情况'],
    ['agenda','会议议题','textarea'],['decisions','议定事项','textarea'],
    ['previous','上期决议落实','textarea'],['next','下次会议时间','date'],
    ['reviewer','审核人'],['issuer','签发人'],['issued','日期','date']
  ];
  function minutesTable(i,values={},readOnly=false){
    return '<section class="meeting-minutes"><h4>'+label(i)+'会议纪要</h4><table><tbody>'+minutesFields.map(([id,title,type='text'])=>{
      const value=escape(values[id]);
      const control=readOnly?(value||'—'):type==='textarea'?
        '<textarea name="m-'+id+'" aria-label="'+title+'" rows="2">'+value+'</textarea>':
        '<input name="m-'+id+'" aria-label="'+title+'" type="'+type+'" value="'+value+'">';
      return '<tr><th scope="row">'+title+'</th><td>'+control+'</td></tr>';
    }).join('')+'</tbody></table></section>';
  }
  function references(record,editable){
    return '<section class="meeting-references"><h4>会议准备参考文件</h4>'+documentTypes.map((name,i)=>{
      const saved=record?.prepFiles?.[i];
      return '<div class="meeting-reference"><span>'+name+'</span>'+
        (editable?'<input type="file" aria-label="'+name+'" name="prep-'+i+'">':'')+
        (saved?'<button type="button" data-prep-download="'+i+'">下载 '+escape(saved.name)+'</button>':editable?'':'<small>未提供</small>')+'</div>';
    }).join('')+'</section>';
  }
  function edit(i,record){
    const level=record?phase(record)+1:0, step=Math.min(level,4), selectedYear=year;
    openStep(i,step);
    const root=document.createElement('section');
    root.className='meeting-editor';
    const original=document.querySelector('#detail .leadership-work');
    if(original){
      const forms=Array.from(original.querySelectorAll('.psm-check'));
      if(forms.length){const check=document.createElement('section');check.className='leadership-work';check.append(...forms);original.after(check);}
      original.hidden=true;
    }
    document.querySelector('#detail').prepend(root);
    const rows=read(i,selectedYear);
    const tasks=record?rows.filter(r=>r.track===2&&r.parent===record.id):[];
    const fld=(title,name,value,type='text',required=true)=>'<label>'+title+'<input name="'+name+'" type="'+type+'" value="'+escape(value)+'" '+(required?'required':'')+'></label>';
    const taskRow=t=>'<div class="meeting-task">'+fld('决议事项','taskName',t?.name)+fld('责任人','taskOwner',t?.owner)+fld('完成期限','taskDate',t?.date,'date')+'</div>';
    let body='',submit='';
    if(level===0){
      body=fld('会议名称','name','')+fld('计划召开日期','date','','date')+fld('召集人','owner','')+minutesTable(i)+references(null,true);
      submit='保存会议计划';
    }
    if(level===1){body=fld('实际召开日期','held',today(),'date')+fld('会议主持人','chair',record.minutesDraft?.chair||record.owner);submit='确认已召开';}
    if(level===2){
      body=fld('纪要名称或编号','minutes',record.minutesDraft?.number||'')+fld('纪要应提交日期','due','','date')+fld('纪要实际提交日期','submitted',today(),'date')+
        '<label>纪要要点 <textarea name="summary" rows="3" required>'+escape(record.minutesDraft?.agenda||'')+'</textarea></label><h4>决议事项</h4><div class="meeting-tasks"></div><button type="button" data-add-task>新增决议</button>';
      submit='保存纪要';
    }
    if(level===3){
      body=tasks.length?'<p>已办结 '+tasks.filter(t=>t.stage===2).length+'/'+tasks.length+' 项</p><div class="meeting-scroll"><table><thead><tr><th>办结</th><th>决议事项</th><th>责任人</th><th>完成期限</th><th>落实结果</th></tr></thead><tbody>'+tasks.map(t=>'<tr><td><input type="checkbox" name="closed" value="'+escape(t.id)+'" '+(t.stage===2?'checked':'')+' aria-label="办结 '+escape(t.name)+'"></td><td>'+escape(t.name)+'</td><td>'+escape(t.owner||'—')+'</td><td>'+escape(t.date||'—')+'</td><td><input name="result-'+escape(t.id)+'" value="'+escape(t.remark)+'" aria-label="落实结果"></td></tr>').join('')+'</tbody></table></div>':'<p>本次会议暂无决议事项，可确认跟踪完成。</p>';
      submit='保存跟踪结果';
    }
    if(level===4){body=fld('归档日期','archived',today(),'date')+fld('归档及共享位置','location','');submit='确认归档';}
    if(level===5){body='<dl><dt>会议纪要</dt><dd>'+escape(record.meetingNotes?.minutes||'—')+'</dd><dt>决议办结</dt><dd>'+tasks.filter(t=>t.stage===2).length+'/'+tasks.length+'</dd><dt>归档日期</dt><dd>'+escape(record.archive?.date||'—')+'</dd><dt>归档及共享位置</dt><dd>'+escape(record.archive?.location||'—')+'</dd></dl>';}
    if(level>0){
      const minutes={...record.minutesDraft,...record.minutesFinal};
      if(level===2)body+=minutesTable(i,{...minutes,chair:record.chair||minutes.chair});
      else body+=minutesTable(i,minutes,true);
      body+=references(record,false);
    }
    root.innerHTML='<div class="meeting-toolbar"><h3>'+escape(record?.name||label(i)+' · 会议准备')+'</h3><span>'+ (record?phases[phase(record)]:label(i)) +'</span></div>'+
      (record&&level>1&&level<5?'<p>实际召开 '+escape(record.held||record.date||'未登记')+(record.meetingNotes?' · 纪要 '+escape(record.meetingNotes.minutes)+(record.meetingNotes.submitted>record.meetingNotes.due?'（超期）':''):'')+'</p>':'')+
      '<form>'+body+'<div class="meeting-actions">'+(submit?'<button type="submit" class="meeting-primary">'+submit+'</button>':'')+'<button type="button" data-return>返回会议列表</button></div><p role="status"></p></form>';
    const form=root.querySelector('form'), status=form.querySelector('[role=status]');
    form.querySelector('[data-add-task]')?.addEventListener('click',()=>form.querySelector('.meeting-tasks').insertAdjacentHTML('beforeend',taskRow()));
    form.querySelector('[data-return]').onclick=()=>{mainDialog.close();list(i);};
    form.querySelectorAll('[data-prep-download]').forEach(button=>{
      button.onclick=()=>window.psmRuleForms.download(record.prepFiles[Number(button.dataset.prepDownload)])
        .catch(()=>{status.textContent='无法读取附件。';});
    });
    form.onsubmit=async e=>{
      e.preventDefault();
      if(level===5)return;
      const data=new FormData(form), get=k=>String(data.get(k)||'').trim();
      if([...form.querySelectorAll('[required]')].some(input=>!input.value.trim())){status.textContent='请填完整必填项。';return;}
      const dataRows=read(i,selectedYear);
      const meeting=record?dataRows.find(r=>r.track===0&&r.id===record.id):null;
      if(record&&(!meeting||phase(meeting)!==phase(record))){status.textContent='会议状态已变更，请返回列表重新打开。';return;}
      if(level===0){
        const button=form.querySelector('[type=submit]');
        button.disabled=true;
        try{
          const prepFiles=await Promise.all(documentTypes.map((_,i)=>{
            const file=data.get('prep-'+i);
            return file?.name?window.psmRuleForms.saveFile(crypto.randomUUID(),file):null;
          }));
          const fresh=read(i,selectedYear);
          fresh.push({id:crypto.randomUUID(),track:0,name:get('name'),date:get('date'),owner:get('owner'),stage:0,meetingPhase:0,
            minutesDraft:Object.fromEntries(minutesFields.map(([id])=>[id,get('m-'+id)])),prepFiles});
          save(i,fresh,selectedYear);
          refresh();mainDialog.close();list(i);
        }catch{status.textContent='保存失败，请检查浏览器存储和所选文件。';}
        finally{button.disabled=false;}
        return;
      }
      if(level===1){
        if(get('held')>today()){status.textContent='实际召开日期不能晚于今天。';return;}
        Object.assign(meeting,{held:get('held'),chair:get('chair'),meetingPhase:1,stage:1});
      }
      if(level===2){
        if(get('submitted')>today()||get('submitted')<(meeting.held||'')){status.textContent='纪要提交日期须在实际召开后，且不能晚于今天。';return;}
        const existing=dataRows.find(r=>r.track===1&&r.parent===meeting.id);
        const details={due:get('due'),submitted:get('submitted')};
        const notes={name:get('minutes'),track:1,parent:meeting.id,stage:1,details,remark:get('summary')};
        if(existing)Object.assign(existing,notes);else dataRows.push({...notes,id:crypto.randomUUID()});
        meeting.meetingNotes={minutes:notes.name,...details};
        meeting.minutesFinal=Object.fromEntries(minutesFields.map(([id])=>[id,get('m-'+id)]));
        if(!meeting.minutesFinal.decisions)meeting.minutesFinal.decisions=data.getAll('taskName').join('\n');
        const names=data.getAll('taskName'), owners=data.getAll('taskOwner'), dates=data.getAll('taskDate');
        names.forEach((name,k)=>dataRows.push({id:crypto.randomUUID(),track:2,parent:meeting.id,name:String(name).trim(),owner:String(owners[k]).trim(),date:dates[k],stage:0}));
        meeting.meetingPhase=2;
      }
      if(level===3){
        const completed=new Set(data.getAll('closed'));
        const linked=dataRows.filter(r=>r.track===2&&r.parent===meeting.id);
        if(linked.some(t=>completed.has(t.id)&&!get('result-'+t.id))){status.textContent='勾选办结的事项请填写落实结果。';return;}
        linked.forEach(t=>{t.stage=completed.has(t.id)?2:0;t.remark=get('result-'+t.id);});
        if(linked.every(t=>t.stage===2))meeting.meetingPhase=3;
      }
      if(level===4){
        if(dataRows.some(t=>t.track===2&&t.parent===meeting.id&&t.stage!==2)){status.textContent='还有决议未办结。';return;}
        if(get('archived')>today()||get('archived')<(meeting.meetingNotes?.submitted||meeting.held||'')){status.textContent='归档日期须在纪要提交后，且不能晚于今天。';return;}
        meeting.archive={date:get('archived'),location:get('location')};meeting.meetingPhase=4;
        dataRows.filter(t=>t.track===1&&t.parent===meeting.id).forEach(t=>t.stage=2);
      }
      try{save(i,dataRows,selectedYear);}catch{status.textContent='保存失败，请检查浏览器存储。';return;}
      refresh();mainDialog.close();list(i);
    };
  }
  board.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.prepare!==undefined)edit(Number(b.dataset.prepare));
    if(b.dataset.list!==undefined)list(Number(b.dataset.list));
  };
  const render=window.render;
  window.render=(...args)=>{render(...args);refresh();};
  refresh();
})();
