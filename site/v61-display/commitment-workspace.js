(() => {
  const key='psm-risk-commitments-v1', flows=document.querySelector('#flows');
  const view=document.createElement('section');
  view.id='commitment-workspace';
  flows.after(view);
  const template=[
    '坚持安全第一、预防为主、综合治理的方针；',
    '遵守安全生产法律法规；',
    '管控风险和排查治理隐患；',
    '确保安全生产所必需的投入；',
    '确保安全生产标准化所需的资金、人员、时间、设备设施等资源；',
    '保障从业人员及相关方安全；',
    '持续改进。'
  ];
  const evidence=['参与合规性审核记录','参与风险辨识的记录','参与隐患排查记录','安全生产费用审批记录','标准化建设参与记录'];
  const states={pending:'待审批',approved:'待公示',published:'已公示',returned:'退回修改'};
  const levels=['公司负责人','部门负责人','装置／车间负责人'];
  const levelOf=v=>!v.level||v.level==='主要负责人' ? levels[0] : v.level;
  let levelFilter='';
  let filter='all', selection=null, mode='list', versionToRead=null;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(){return JSON.parse(localStorage.getItem(key)||'[]');}
  function write(rows){localStorage.setItem(key,JSON.stringify(rows));}
  function current(record){return record.versions.at(-1);}
  function visiblePublication(record){return record.versions.findLast(v=>v.status==='published');}
  function today(){const now=new Date();return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);}
  function formField(label,name,value,type='text',required=true){
    return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required':'')+'></label>';
  }
  function levelOptions(selected){
    return levels.map(level=>'<option '+(level===selected?'selected':'')+'>'+level+'</option>').join('');
  }
  function documentBody(v){
    return '<article class="commitment-paper"><h3>'+esc(v.company)+'安全风险承诺书</h3><p>'+esc(levelOf(v))+'　'+esc(v.unit||v.company)+'　'+esc(v.role)+'　'+esc(v.person)+'</p><p>为防止和减少生产安全事故发生，保障员工生命和财产安全，本人结合岗位职责，郑重作出如下安全承诺。</p><ol>'+v.items.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ol><h4>践行承诺支撑材料</h4><table><thead><tr><th>材料类别</th><th>记录编号或存放位置</th></tr></thead><tbody>'+evidence.map((title,i)=>'<tr><td>'+title+'</td><td>'+esc(v.refs[i]||'未填写')+'</td></tr>').join('')+'</tbody></table></article>';
  }
  function render(message=''){
    const active=indicator===1;
    view.hidden=!active;
    flows.hidden=active;
    if(!active){view.querySelector('dialog[open]')?.close();return;}
    let rows;
    try{rows=read();}catch{view.textContent='无法读取当前浏览器中的承诺书台账。';return;}
    const forFilter=(r,kind)=>kind==='all'||kind==='applied'||current(r).status===kind;
    const scoped=rows.filter(r=>!levelFilter||levelOf(current(r))===levelFilter);
    const overview=levels.map((level,index)=>
      '<section class="commitment-role-card" data-level-index="'+index+'"><h3>'+esc(level)+'</h3><div class="commitment-role-actions"><button type="button" data-new>申请</button><button type="button" class="commitment-primary" data-filter="pending">审批</button></div></section>'
    ).join('');
    const filtered=scoped.filter(r=>forFilter(r,filter));
    const record=rows.find(r=>r.id===selection), item=record&&current(record);
    const actions={pending:'审批',approved:'登记公示',published:'发起修订',returned:'修改并重新提交'};
    let working='';
    if(mode==='create'||mode==='revise'){
      const old=item||{items:template,refs:[]};
      working='<h3>'+(mode==='create'?'新建承诺申请':item.status==='returned'?'修改并重新提交':'修订承诺书')+'</h3><form id="commitment-edit"><div class="commitment-fields">'+formField('企业名称','company',old.company)+'<label>承诺人层级 <select name="level" required>'+levelOptions(item?levelOf(old):levelFilter||levels[0])+'</select></label>'+formField('所属单位（公司、部门、装置、车间或班组）','unit',old.unit||old.company)+formField('承诺人','person',old.person)+formField('职务或岗位','role',old.role)+formField('申请日期','date',today(),'date')+'</div><h4>承诺内容</h4><ol class="commitment-items">'+old.items.map((v,i)=>'<li><textarea rows="2" name="item'+i+'" aria-label="承诺第'+(i+1)+'项" required>'+esc(v)+'</textarea></li>').join('')+'</ol><h4>践行承诺支撑材料</h4><div class="commitment-fields">'+evidence.map((v,i)=>formField(v+'（编号或存放位置）','ref'+i,old.refs[i],'text',false)).join('')+'</div>'+(mode==='revise'?formField('修改原因','reason',''):'')+'<button class="commitment-primary" type="submit">提交审批</button></form>';
    }else if(record&&(mode==='detail'||mode==='operate')){
      const display=record.versions.find(v=>v.number===versionToRead)||item;
      const publication=visiblePublication(record);
      const previous=record.versions.map(v=>'<button type="button" data-version="'+v.number+'">第 '+v.number+' 版 · '+states[v.status]+'</button>').join('');
      working='<div class="commitment-heading"><h3>承诺书详情</h3><span class="commitment-badge">'+states[display.status]+' · 第 '+display.number+' 版</span></div>'+
        '<div class="commitment-actions">'+previous+'</div>'+documentBody(display)+
        (display.review?'<p>审批人 '+esc(display.review.person)+'　'+esc(display.review.date)+'　'+esc(display.review.comment)+'</p>':'')+
        (display.publication?'<p>公示日期 '+esc(display.publication.date)+'　公示位置 '+esc(display.publication.place)+'</p>':'')+
        (publication&&item!==publication?'<p>当前公示的是第 '+publication.number+' 版。新版通过审批并登记公示后才替换。</p>':'');
      if(mode==='operate'&&item.status==='pending'){
        working+='<form id="commitment-review"><h4>审批</h4>'+formField('审批人','reviewer','')+formField('审批意见（退回时必填）','comment','','text',false).replace('<label>','<label data-psm-required>')+'<div class="commitment-actions"><button name="decision" value="approve" class="commitment-primary">通过审批</button><button name="decision" value="return">退回修改</button></div></form>';
      }
      if(mode==='operate'&&item.status==='approved')working+='<form id="commitment-publish"><h4>登记公示</h4>'+formField('公示日期','date',today(),'date')+formField('公示位置或记录编号','place','')+'<button class="commitment-primary">保存公示记录</button></form>';
    }
    const table='<div class="commitment-scroll"><table><thead><tr><th>承诺人与层级</th><th>所属单位</th><th>申请日期</th><th>当前状态</th><th>已公示版本</th><th>操作</th></tr></thead><tbody>'+filtered.map(r=>{
      const v=current(r), published=visiblePublication(r);
      return '<tr><td><strong>'+esc(v.person)+'</strong><br>'+esc(levelOf(v))+'</td><td>'+esc(v.unit||v.company)+'</td><td>'+esc(v.date)+'</td><td><span class="commitment-badge">'+states[v.status]+'</span></td><td>'+(published?'第 '+published.number+' 版':'—')+'</td><td><div class="commitment-actions"><button type="button" data-item="'+r.id+'" data-mode="detail">查看</button><button type="button" class="commitment-primary" data-item="'+r.id+'" data-mode="operate">'+actions[v.status]+'</button></div></td></tr>';
    }).join('')+'</tbody></table></div>';
    const showRecords=mode==='records';
    const panelContent=working || (showRecords?'<div class="commitment-heading"><h3>'+esc(levelFilter)+' · '+(filter==='pending'?'待审批':'承诺书记录')+'</h3><div class="commitment-actions"><button type="button" data-record-filter="pending" aria-pressed="'+(filter==='pending')+'">待审批</button><button type="button" data-record-filter="all" aria-pressed="'+(filter==='all')+'">全部记录</button></div></div>'+
      (filtered.length?table:'<p class="commitment-empty">暂无对应记录。</p>'):'');
    view.innerHTML='<div class="commitment-role-grid">'+overview+'</div>'+
      (panelContent?'<dialog class="commitment-popover"><div class="commitment-heading"><button type="button" data-back>关闭</button></div>'+panelContent+'<p role="status" id="commitment-message">'+esc(message)+'</p></dialog>':
      '<p role="status" id="commitment-message">'+esc(message)+'</p>');
    const dialog=view.querySelector('.commitment-popover');
    if(dialog){
      dialog.addEventListener('cancel',event=>{event.preventDefault();mode='list';render();});
      dialog.showModal();
    }
    const status=msg=>{document.querySelector('#commitment-message').textContent=msg;};
    const panel=view.querySelector('.commitment-popover');
    if(panel){
      function sync(mutate,success){
        try{
          const fresh=read(), original=fresh.find(r=>r.id===selection);
          if(record&&(!original||JSON.stringify(current(original))!==JSON.stringify(item))){render('记录已变更，请重新打开后办理。');return;}
          mutate(fresh,original);
          write(fresh);
          mode='records';filter='all';if(original&&levelFilter&&levelOf(current(original))!==levelFilter)levelFilter=levelOf(current(original));versionToRead=null;render(success);
        }catch{status('保存失败，请检查浏览器存储后重试。');}
      }
      const editor=view.querySelector('#commitment-edit');
      if(editor)editor.onsubmit=e=>{
        e.preventDefault();
        const data=new FormData(editor), field=n=>String(data.get(n)||'').trim();
        const next={company:field('company'),level:field('level'),unit:field('unit'),person:field('person'),role:field('role'),date:field('date'),items:template.map((_,i)=>field('item'+i)),refs:evidence.map((_,i)=>field('ref'+i)),reason:field('reason'),status:'pending'};
        if(!next.company||!levels.includes(next.level)||!next.unit||!next.person||!next.role||!next.date||next.items.some(v=>!v)||(mode==='revise'&&!next.reason)){status('请填写申请信息、七项承诺及所需修改说明。');return;}
        sync((list,currentRecord)=>{
          if(!currentRecord)list.unshift({id:crypto.randomUUID(),versions:[{...next,number:1}]});
          else currentRecord.versions.push({...next,number:current(currentRecord).number+1});
        },'已提交，等待审批。');
      };
      const review=view.querySelector('#commitment-review');
      if(review)review.onsubmit=e=>{
        e.preventDefault();
        if(item.status!=='pending')return;
        const d=new FormData(review),person=String(d.get('reviewer')).trim(),comment=String(d.get('comment')).trim();
        const returned=e.submitter?.value==='return';
        if(!person||(returned&&!comment)){status('请填写审批人，退回时请写明原因。');return;}
        sync((_,r)=>Object.assign(current(r),{status:returned?'returned':'approved',review:{person,comment,date:today()}}),returned?'已退回修改。':'审批通过，可以登记公示。');
      };
      const pub=view.querySelector('#commitment-publish');
      if(pub)pub.onsubmit=e=>{
        e.preventDefault();
        if(item.status!=='approved')return;
        const d=new FormData(pub), date=String(d.get('date')),place=String(d.get('place')).trim();
        if(!place||date<item.review.date||date>today()){status('请填写公示位置，日期须在审批通过当天至今天之间。');return;}
        sync((_,r)=>Object.assign(current(r),{status:'published',publication:{date,place}}),'已登记公示，之后可按需修订。');
      };
    }
  }
  view.onclick=e=>{
    const b=e.target.closest('button');if(!b||b.type==='submit')return;
    const levelRow=b.closest('[data-level-index]');
    const rowLevel=levelRow?levels[Number(levelRow.dataset.levelIndex)]:'';
    if(b.dataset.filter){levelFilter=rowLevel;filter=b.dataset.filter;mode='records';}
    if(b.hasAttribute('data-new')){levelFilter=rowLevel;filter='all';selection=null;mode='create';}
    if(b.dataset.recordFilter){filter=b.dataset.recordFilter;mode='records';}
    if(b.hasAttribute('data-back'))mode='list';
    if(b.dataset.item){
      selection=b.dataset.item;versionToRead=null;mode=b.dataset.mode;
      const item=read().find(r=>r.id===selection);
      if(mode==='operate'&&['published','returned'].includes(current(item).status))mode='revise';
    }
    if(b.dataset.version){versionToRead=Number(b.dataset.version);mode='detail';}
    render();

  };
  const originalRender=window.render;
  window.render=(...args)=>{originalRender(...args);render();};
  window.addEventListener('hashchange',()=>{mode='list';filter='all';render();});
  render();
})();
