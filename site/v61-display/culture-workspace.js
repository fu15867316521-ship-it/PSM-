(() => {
  const group=7, key='psm-leadership-process-v1:7';
  const stages=['草稿','待审核','待审批','待签订发布','已发布','待感知度调研','待总结','已总结'];
  const views=['编制','审核','审批','实施','感知度调研','总结'];
  const sections=WORD_STEPS[group][0][0];
  const surveyItems=WORD_STEPS[group][0][5];
  const labels={signed:'安全文化手册或年度安全生产工作方案签字件',interview:'访谈或答卷记录',
    plan:'安全文化建设计划或方案',survey:'感知度调研记录',report:'安全文化运行效果评价报告'};
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const write=rows=>localStorage.setItem(key,JSON.stringify(rows));
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const detail=document.querySelector('#detail'),dialog=document.querySelector('#dialog');
  const board=document.createElement('section');
  board.id='culture-workspace';
  document.querySelector('#flows').after(board);
  const original=window.step;
  const style=document.createElement('style');
  style.textContent='#culture-workspace{max-width:1080px;margin:0 auto 24px;padding:16px;border:1px solid #d7e4f3;border-radius:9px;background:#fff;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}#culture-workspace[hidden]{display:none}#culture-workspace .commitment-role-actions{flex-wrap:wrap;gap:7px}#culture-workspace button{font:inherit;padding:6px 12px;border:1px solid #b8cde6;border-radius:6px;color:#24558a;background:#f5f9ff;cursor:pointer}#culture-workspace .commitment-primary{background:#235fa8;color:#fff}#detail .culture-form{margin-top:12px}#detail .culture-form textarea{width:100%;box-sizing:border-box}#detail .culture-form .word-stage-table{overflow:auto}#detail .culture-form td label{display:flex;align-items:center;gap:6px;margin:3px 0;white-space:normal}#detail .culture-form td input[type=radio]{width:auto;flex:none}#detail .culture-form input[type=file]{width:100%}#detail .culture-form .psm-score-inputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:7px 12px}@media(max-width:720px){#culture-workspace{grid-template-columns:1fr}}';
  document.head.append(style);

  function render(){
    board.hidden=indicator!==group;
    if(board.hidden)return;
    board.innerHTML=[['安全文化建设方案',views.slice(0,3)],['安全文化建设实施',[views[3]]],['安全文化建设评价',views.slice(4)]]
      .map(([name,actions])=>'<section class="commitment-role-card"><h3>'+name+'</h3><div class="commitment-role-actions">'+actions.map(view=>
        '<button type="button" data-culture-entry="'+view+'" '+(view==='编制'?'class="commitment-primary"':'')+'>'+view+'</button>').join('')+'</div></section>').join('');
  }
  const allowed=(r,view)=>({编制:r.step===0,审核:r.step===1,审批:r.step>=2,实施:r.step===4,感知度调研:r.step===5,总结:r.step>=6})[view];
  const nameOf=r=>r?.name||'年度安全文化建设方案';
  function list(view){
    const rows=read().filter(r=>allowed(r,view));
    show('安全文化管理 · '+view,'<section class="meeting-editor culture-form">'+
      (view==='编制'?'<button type="button" data-create>新建编制</button>':view==='总结'?'<button type="button" data-output-original>输出结果</button>':'')+
      (rows.length?'<div class="meeting-scroll"><table><thead><tr><th>方案</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
        rows.map(r=>'<tr><td>'+esc(nameOf(r))+'</td><td>'+esc(r.step===0&&r.returned?'已退回':stages[r.step])+'</td><td><button type="button" data-plan="'+esc(r.id)+'">'+
          (view==='编制'?'编辑方案':view==='审批'&&r.step===3?'查看详情并签订发布':'查看详情')+'</button></td></tr>').join('')+'</tbody></table></div>':
          '<p>暂无对应记录。</p>')+'</section>');
    detail.querySelector('[data-create]')?.addEventListener('click',()=>open('编制'));
    detail.querySelector('[data-output-original]')?.addEventListener('click',()=>output(0));
    detail.querySelectorAll('[data-plan]').forEach(button=>button.onclick=()=>{
      const row=read().find(r=>r.id===button.dataset.plan);
      if(row&&allowed(row,view))open(view,row);else list(view);
    });
  }

  function knownMaterials(row){
    const saved=row?.saved||{};
    const files=(step,i)=>[saved[step]?.files?.[i]].filter(Boolean);
    return {plan:[...files(0,0),...files(4,0)],survey:files(5,0),report:files(6,0),...row?.materials};
  }
  function attachInputs(fields){
    return fields.map(field=>'<label '+(['signed','plan','report'].includes(field)?'data-psm-required':'')+'>'+labels[field]+'<input type="file" name="'+field+'" multiple></label>').join('');
  }
  function displayMaterials(root,row,status){
    const files=Object.entries(knownMaterials(row)).flatMap(([kind,items])=>items.map(file=>({kind,file})));
    const box=document.createElement('div');
    box.innerHTML=files.length?'<h4>已提交的材料</h4><ul>'+files.map(({kind,file},i)=>'<li>'+esc(labels[kind])+' <button type="button" data-file="'+i+'">下载 '+esc(file.name)+'</button></li>').join('')+'</ul>':'';
    box.querySelectorAll('[data-file]').forEach(button=>button.onclick=()=>{
      window.psmRuleForms.download(files[Number(button.dataset.file)].file).catch(()=>{status.textContent='无法读取该材料。';});
    });
    root.prepend(box);
  }
  function saveLatest(old,change){
    const list=read(),current=old&&list.find(r=>r.id===old.id);
    if(old&&(!current||current.revision!==old.revision||current.step!==old.step))throw Error('记录已更新，请返回列表重新打开。');
    const next={...current,...change,id:current?.id||crypto.randomUUID(),revision:crypto.randomUUID(),
      name:current?.name||'年度安全文化建设方案 '+new Date().toLocaleString('zh-CN')};
    write(current?list.map(r=>r.id===next.id?next:r):list.concat(next));
    return next;
  }

  function questionnaire(row,answer,readonly,back){
    show('安全文化建设评价表','<form class="meeting-editor culture-form">'+surveyItems.map(wordItemHtml).join('')+
      '<p data-question-note></p><div class="meeting-actions">'+(readonly?'':'<button type="submit" value="save">保存</button><button type="submit" value="send" class="meeting-primary">提交答卷</button>')+
      '<button type="button" data-back>返回</button></div><p role="status"></p></form>');
    const form=detail.querySelector('form'),status=form.querySelector('[role=status]');
    form.querySelector('[data-back]').onclick=()=>back(row);
    form.querySelectorAll('[contenteditable]').forEach(cell=>{
      cell.removeAttribute('contenteditable');cell.removeAttribute('role');cell.removeAttribute('tabindex');
    });
    function option(cell,name,text,value,context,replace){
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='radio';input.name=name;input.value=String(value);input.checked=answer?.values?.[name]===input.value;
      input.disabled=readonly;input.setAttribute('aria-label',context+' '+text.trim());
      label.append(input,document.createTextNode(text));
      if(replace)cell.replaceChildren(label);else cell.append(label);
    }
    const profile=form.querySelector('[data-source-item=d1-t13] table');
    [...profile.rows[1].cells].forEach((cell,i)=>{
      const choices=cell.textContent.split('□').map(text=>text.trim()).filter(Boolean);
      cell.replaceChildren();
      choices.forEach((v,j)=>option(cell,'profile-'+i,v,j,profile.rows[0].cells[i].textContent,false));
    });
    const questions=form.querySelector('[data-source-item=d1-t14] table');
    const source=surveyItems.find(item=>item.id==='d1-t14');
    let count=0, question='',value=0;
    for(const [index,tr] of Array.from(questions.tBodies[0].rows).entries()){
      const row=source.rows[index+1];
      const origin=row.find(cell=>cell.col===1&&cell.rowspan>1);
      if(origin){count++;question=origin.text.trim();value=0;}
      const choice=tr.cells[row.findIndex(cell=>cell.col===2)];
      if(choice&&count)option(choice,'question-'+count,choice.textContent,value++,question,true);
    }
    if(count!==59)form.querySelector('[data-question-note]').textContent='现有源表可核对 '+count+' 道原题，原说明写明 59 道。';
    form.onsubmit=event=>{
      event.preventDefault();
      if(readonly||row.step!==5)return;
      try{
        const answers=row.answers||[];
        const updated={id:answer?.id||crypto.randomUUID(),values:Object.fromEntries(new FormData(form)),submitted:event.submitter?.value==='send'};
        const next=saveLatest(row,{answers:answer?answers.map(item=>item.id===updated.id?updated:item):answers.concat(updated)});
        back(next);
      }catch(e){status.textContent=e.message;}
    };
  }
  function scoreFields(row,locked){
    const api=window.psmRuleForms, values=row?.scores||{};
    const entries=api.cultureScores;
    return '<details class="leadership-work" '+(locked?'':'open')+'><summary>原有 B 级要素得分对比</summary>'+
      (!locked?'<p>沿用原系统得分表，答卷选项不换算为得分。</p><div class="psm-score-inputs">'+entries.map(code=>
        ['实得','满分'].map((label,i)=>'<label data-psm-required>'+esc(code+' '+label)+'<input type="number" step="0.01" min="'+(i?'0.01':'0')+'" name="score-'+esc(code)+'-'+i+'" value="'+esc(values[code]?.[i])+'"></label>').join('')
      ).join('')+'</div>':'')+
      (Object.keys(values).length?'<p>'+esc(api.cultureResult(values))+'</p>':'<p>暂无已保存的对比结果。</p>')+'</details>';
  }

  function open(view,row){
    const compile=view==='编制', review=view==='审核', approve=view==='审批'&&row.step===2, publish=view==='审批'&&row.step===3;
    const survey=view==='感知度调研', summary=view==='总结', done=row?.step===7;
    const index=compile?0:review?1:approve?2:view==='审批'?3:view==='实施'?4:survey?5:6;
    window.psmScopedProcess=true;
    try{original(0,index);}finally{window.psmScopedProcess=false;}
    document.querySelector('#dialogtitle').textContent='安全文化管理 · '+(publish?'签订发布':view);
    detail.querySelectorAll('.leadership-work').forEach(node=>node.remove());
    const template=detail.querySelector('#material-form');
    template.querySelector('.word-stage-content').replaceChildren();
    template.querySelector('.material-section').hidden=!summary;
    const form=document.createElement('form');
    form.className='meeting-editor culture-form';
    const fields=compile?['signed','interview','plan']:view==='实施'?['plan']:survey?['interview','survey']:summary&&!done?['report']:[];
    const actions=compile?[['save','保存'],['request','提交审核']]:review?[['review','审核通过'],['return','退回修改']]:
      approve?[['approve','审批通过'],['return','退回修改']]:publish?[['publish','签订发布'],...(!row.signature?[['return','退回修改']]:[])]:view==='实施'?[['implement','提交']]:
      survey?[['saveSurvey','保存'],['finishSurvey','提交调研']]:summary&&!done?[['finish','提交']]:[];
    const paragraphs=sections.map((item,i)=>wordItemHtml(item)+(i<2?'':compile?
      '<textarea name="'+item.id+'" aria-label="'+esc(item.text)+'" rows="2">'+esc(row?.scheme?.[item.id])+'</textarea>':
      '<p class="material-note">'+esc(row?.scheme?.[item.id]||'')+'</p>')).join('');
    const signature=index<=3?'<p>'+(compile?'<label data-psm-required><input type="checkbox" name="signature" '+(row?.signature?'checked':'')+'> 已人工核对主要负责人签字</label>':
      '主要负责人签字核对：'+(row?.signature?'已核对':'原记录暂无核对登记'))+'</p>':'';
    const answers=(row?.answers||[]).filter(answer=>!summary||answer.submitted);
    const answerList=survey||summary?'<section><h4>安全文化建设评价表</h4>'+
      (survey?'<p data-psm-required>提交调研前须先提交已填写的答卷。</p><button type="button" data-new-answer>新建答卷</button>':'')+
      (answers.length?'<ul>'+answers.map((a,i)=>'<li><button type="button" data-answer="'+i+'">答卷 '+(i+1)+' · '+(a.submitted?'已提交':'草稿')+'</button></li>').join('')+'</ul>':'<p>暂无答卷。</p>')+'</section>':'';
    const reviewState=view==='审批'?'<p>审核结果：审核通过</p>':'';
    form.innerHTML=(row?'<h3>'+esc(nameOf(row))+'</h3>':'')+reviewState+
      (compile&&row?.returned?'<p>已由'+esc(row.returned)+'退回，原稿和材料已保留。</p>':'')+
      '<section class="word-stage-content">'+paragraphs+'</section>'+signature+attachInputs(fields)+answerList+
      (survey||summary?scoreFields(row,summary):'')+
      '<div class="meeting-actions">'+actions.map(([value,label])=>'<button type="submit" value="'+value+'">'+label+'</button>').join('')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p>';
    template.before(form);
    const status=form.querySelector('[role=status]'), back=next=>open(view,next);
    displayMaterials(form,row,status);
    form.querySelector('[data-back]').onclick=()=>list(view);
    form.querySelector('[data-new-answer]')?.addEventListener('click',()=>questionnaire(row,null,false,back));
    form.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
      const answer=answers[Number(b.dataset.answer)];
      questionnaire(row,answer,summary||answer.submitted,back);
    });
    form.onsubmit=async event=>{
      event.preventDefault();
      const action=event.submitter?.value;
      if(!actions.some(([value])=>value===action))return;
      const input=new FormData(form);
      const materials=knownMaterials(row);
      const has=(field)=>materials[field]?.length||input.getAll(field).some(file=>file?.name);
      if(action==='request'&&(!input.has('signature')||!has('signed'))){
        status.textContent='提交前请提供原有签字件，并核对主要负责人签字。';return;
      }
      if(action==='publish'&&!row.signature){
        status.textContent='原记录缺少主要负责人签字核对，请退回编制补齐。';return;
      }
      if(action==='implement'&&!has('plan')){status.textContent='请提交安全文化建设计划或方案。';return;}
      if(action==='finishSurvey'&&!row.answers?.some(a=>a.submitted)){
        status.textContent='请先提交已填写的答卷。';return;
      }
      if(action==='finish'&&!has('report')){status.textContent='请上传安全文化运行效果评价报告。';return;}
      const buttons=[...form.querySelectorAll('button[type=submit]')];
      buttons.forEach(b=>b.disabled=true);
      try{
        for(const field of fields){
          const files=input.getAll(field).filter(file=>file.name);
          if(files.length)materials[field]=await Promise.all(files.map(file=>window.psmRuleForms.saveFile(crypto.randomUUID(),file)));
        }
        const scheme=compile?Object.fromEntries(sections.slice(2).map(item=>[item.id,String(input.get(item.id)||'')])):row.scheme;
        const changes={scheme,materials,signature:compile?input.has('signature'):row.signature,
          step:{save:0,request:1,review:2,approve:3,return:0,publish:4,implement:5,saveSurvey:5,finishSurvey:6,finish:7}[action],
          returned:action==='return'?view:action==='save'?row?.returned:undefined};
        if(survey){
          const values=Object.fromEntries(window.psmRuleForms.cultureScores.map(code=>[code,[0,1].map(i=>String(input.get('score-'+code+'-'+i)||''))]));
          changes.scores=Object.values(values).some(v=>v.some(Boolean))?values:{};
        }
        const next=saveLatest(row,changes);
        if(!dialog.open||!form.isConnected)return;
        if(action==='approve')open('审批',next);
        else if(action==='save'||action==='saveSurvey'){open(view,next);detail.querySelector('.culture-form [role=status]').textContent='已保存。';}
        else list(view);
      }catch(e){status.textContent=e.message;}
      finally{buttons.forEach(b=>b.disabled=false);}
    };
  }
  board.onclick=event=>{
    const view=event.target.closest('[data-culture-entry]')?.dataset.cultureEntry;
    if(!view)return;
    if(view==='编制'&&!read().some(row=>row.step===0))open(view);else list(view);
  };
  const previous=window.render;
  window.render=(...args)=>{previous(...args);render();};
  render();
})();
