(() => {
  const group=5;
  const key='psm-leadership-process-v1:'+group;
  const levels=['公司负责人','部门负责人','装置／车间负责人'];
  const statuses=['待编制','待审批','待签订发布','已签订发布','已保存考核材料'];
  const transitions=[{submit:1},{approve:2,return:0},{publish:3},{supervise:4}];
  const materials=['个人安全行动计划','审批材料','已签订的个人行动计划','个人行动计划考核记录或基层检查记录'];
  const read=()=>JSON.parse(localStorage.getItem(key)||'[]');
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const home=document.createElement('section');
  home.id='personal-action-home';
  home.className='annual-section';
  const flow=document.querySelector('#flows');
  flow.after(home);
  const dialog=document.querySelector('#dialog');
  const detail=document.querySelector('#detail');
  const originalStep=window.step;
  const title=record=>record.name||'个人安全行动计划';
  const style=document.createElement('style');
  style.textContent=`
    #personal-action-home{max-width:1000px;margin:0 auto 24px}
    #personal-action-home[hidden]{display:none}
    #personal-action-home .annual-card{text-align:center;padding:15px}
    #personal-action-home .annual-actions{justify-content:center;margin-top:12px}
    #personal-action-home button{font:inherit;background:white;color:#235792;border:1px solid #b9d1ed;border-radius:5px;padding:7px 11px}
    #personal-action-home button:hover{background:#e9f2fe}
    #detail .personal-original-table{overflow:auto}
    #detail .personal-controls{margin-top:12px}
    #detail .personal-controls input[type=file]{width:100%}
    #detail .personal-monthly .psm-check [role="status"]{display:none}
  `;
  document.head.append(style);

  function render(){
    home.hidden=indicator!==group;
    if(home.hidden)return;
    flow.hidden=true;
    flow.replaceChildren();
    home.innerHTML='<div class="annual-cards">'+levels.map(level=>
      '<article class="annual-card" data-personal-level="'+level+'"><h4>'+level+'</h4><div class="annual-actions">'+
      '<button type="button" data-personal-view="编制">编制</button>'+
      '<button type="button" data-personal-view="考核">考核</button></div></article>').join('')+'</div>';
  }

  const inScope=(record,level,view)=>record.level===level&&
    (view==='编制'||record.step===3||record.step===4);
  const statusOf=record=>record.step===0&&record.saved?.[0]?'已退回':statuses[record.step]||'待核对';
  function list(level,view){
    const all=read(),records=all.filter(r=>inScope(r,level,view));
    const legacy=view==='编制'?all.filter(r=>!levels.includes(r.level)):[];
    const table=(rows,unassigned=false)=>'<div class="meeting-scroll"><table><thead><tr><th>计划</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><td>'+escape(title(r))+'</td><td>'+statusOf(r)+'</td><td><button type="button" '+
        (unassigned?'data-unassigned':'data-plan')+'="'+escape(r.id)+'">打开记录</button></td></tr>').join('')+'</tbody></table></div>';
    show(level+' · '+view,'<section class="meeting-editor personal-controls">'+
      (view==='编制'?'<button type="button" data-new>新建编制</button>':'')+
      (view==='考核'?'<button type="button" data-original-output>查看原输出成果</button>':'')+
      (records.length?table(records):'<p>暂无'+(view==='编制'?'本层级计划':'已签订发布的计划')+'。</p>')+
      (legacy.length?'<details><summary>未归类的历史计划</summary>'+table(legacy,true)+'</details>':'')+'</section>');
    detail.querySelector('[data-new]')?.addEventListener('click',()=>open(null,level,view));
    detail.querySelector('[data-original-output]')?.addEventListener('click',()=>output(0));
    detail.querySelectorAll('[data-plan]').forEach(button=>button.onclick=()=>{
      const record=read().find(r=>r.id===button.dataset.plan);
      if(!record||!inScope(record,level,view)){list(level,view);return;}
      open(record,level,view);
    });
    detail.querySelectorAll('[data-unassigned]').forEach(button=>button.onclick=()=>{
      const record=read().find(r=>r.id===button.dataset.unassigned);
      if(!record||levels.includes(record.level)){list(level,view);return;}
      open(record,level,view,true);
    });
  }

  function open(record,level,view,unassigned=false){
    const originalIndex=view==='考核'?3:Math.min(record?.step??0,2);
    const editing=view==='编制'&&!unassigned&&(!record||record.step===0);
    const operation=editing?0:unassigned?null:view==='考核'&&record.step===3?3:
      view==='编制'&&[1,2].includes(record?.step)?record.step:null;
    window.psmScopedProcess=true;
    try{originalStep(0,originalIndex);}finally{window.psmScopedProcess=false;}
    document.querySelector('#dialogtitle').textContent=(unassigned?'未归类的历史计划':level)+' · '+(record?title(record):'个人行动计划（职务）');
    const original=detail.querySelector('#material-form');
    const tableHost=original.querySelector('.word-stage-content');
    tableHost.classList.add('personal-original-table');
    if(originalIndex!==0)tableHost.innerHTML=WORD_STEPS[group][0][0].map(wordItemHtml).join('');
    const saved=record?.saved?.[0]?.values||{};
    const blanks=[];
    for(const cell of tableHost.querySelectorAll('[data-word-edit]')){
      const id=cell.dataset.wordEdit;
      const blank=cell.matches('td')&&!(cell.dataset.originalText??cell.textContent).trim();
      if(blank){
        blanks.push(cell);
        if(Object.hasOwn(saved,id))cell.textContent=saved[id];
      }
      if(!editing||!blank){
        cell.removeAttribute('contenteditable');cell.removeAttribute('role');cell.removeAttribute('tabindex');
      }
    }
    for(const legacy of detail.querySelectorAll('.leadership-work')){
      const checks=[...legacy.querySelectorAll('.psm-check')];
      const relevant=checks.filter(check=>{
        const heading=check.querySelector('h4')?.textContent||'';
        if(heading.startsWith('1.7.3 '))return true;
        if(level===levels[0]&&heading.startsWith('1.2.1 / 1.2.2 ')){
          const monthly=document.createElement('div');
          monthly.className='personal-monthly';
          check.before(monthly);
          monthly.append(check);
          return true;
        }
        return false;
      }).map(check=>check.parentElement.classList.contains('personal-monthly')?check.parentElement:check);
      if(relevant.length&&view==='考核'){
        const related=document.createElement('details');
        related.className='leadership-work';
        related.innerHTML='<summary>本模块原有核验资料</summary>';
        related.append(...relevant);
        legacy.after(related);
      }
      legacy.hidden=true;
    }
    original.querySelector('.material-section').hidden=view!=='考核'||record.step!==4;
    const controls=document.createElement('form');
    controls.className='meeting-editor personal-controls';
    const knownFiles=Object.entries(record?.saved||{}).flatMap(([step,entry])=>(entry.files||[]).filter(Boolean).map(file=>({step,file})));
    const attachments=knownFiles.length?'<ul>'+knownFiles.map(({step,file},i)=>'<li>'+escape(materials[step]||'原材料')+' <button type="button" data-download="'+i+'">下载 '+escape(file.name)+'</button></li>').join('')+'</ul>':'';
    const upload=operation!==null?'<label '+(operation===3?'data-psm-required':'')+'>'+materials[operation]+'<input type="file" name="evidence"></label>':'';
    const note=unassigned?'<p>这份旧计划未记录负责人层级。请核对原计划，确认后归入对应层级。</p>':'';
    const buttons=operation===0?'<button class="meeting-primary" type="submit" value="submit">提交审批</button>':
      operation===1?'<button class="meeting-primary" type="submit" value="approve">通过审批</button><button type="submit" value="return">退回修改</button>':
      operation===2?'<button class="meeting-primary" type="submit" value="publish">签订发布</button>':
      operation===3?'<button class="meeting-primary" type="submit" value="supervise">保存考核材料</button>':'';
    controls.innerHTML=(record?'<p>当前状态：'+statusOf(record)+'</p>':'')+attachments+note+upload+'<div class="meeting-actions">'+buttons+
      (unassigned?'<button type="button" data-assign>归入'+level+'</button>':'')+
      '<button type="button" data-back>返回列表</button></div><p role="status"></p>';
    original.after(controls);
    controls.querySelector('[data-back]').onclick=()=>list(level,view);
    const status=controls.querySelector('[role=status]');
    controls.querySelector('[data-assign]')?.addEventListener('click',()=>{
      const records=read(),current=records.find(r=>r.id===record.id);
      if(!current||levels.includes(current.level)||current.revision!==record.revision){
        status.textContent='计划已更新，请从列表重新打开。';return;
      }
      const assigned={...current,level,revision:crypto.randomUUID()};
      localStorage.setItem(key,JSON.stringify(records.map(r=>r.id===assigned.id?assigned:r)));
      open(assigned,level,view);
    });
    controls.querySelectorAll('[data-download]').forEach(button=>button.onclick=()=>{
      window.psmRuleForms.download(knownFiles[Number(button.dataset.download)].file).catch(()=>{status.textContent='无法读取该附件。';});
    });
    controls.onsubmit=async event=>{
      event.preventDefault();
      const action=event.submitter?.value;
      if(operation===null||!Object.hasOwn(transitions[operation],action))return;
      const file=new FormData(controls).get('evidence');
      if(action==='supervise'&&!file?.name){status.textContent='请先选择考核记录或基层检查记录。';return;}
      const buttons=[...controls.querySelectorAll('button[type=submit]')];
      buttons.forEach(b=>b.disabled=true);
      try{
        const attachment=file?.name?await window.psmRuleForms.saveFile(crypto.randomUUID(),file):null;
        const records=read(),current=record&&records.find(r=>r.id===record.id);
        if(record&&(!current||!inScope(current,level,view)||current.step!==record.step||current.revision!==record.revision)){
          status.textContent='计划已更新，请从列表重新打开。';return;
        }
        const old=current?.saved?.[operation];
        const values=editing?Object.fromEntries(blanks.map(cell=>[cell.dataset.wordEdit,cell.innerText])):old?.values||{};
        const files=attachment?[attachment]:old?.files||[];
        const nextStep=transitions[operation][action];
        const next={...current,level,id:current?.id||crypto.randomUUID(),name:current?.name||'个人行动计划 '+new Date().toLocaleString('zh-CN'),
          step:nextStep,revision:crypto.randomUUID(),saved:{...current?.saved,[operation]:{...old,values,files,answers:old?.answers||[]}}};
        localStorage.setItem(key,JSON.stringify(records.filter(r=>r.id!==next.id).concat(next)));
        if(dialog.open&&controls.isConnected){
          if(action==='approve')open(next,level,view);else list(level,view);
        }
      }catch{status.textContent='保存失败，请检查浏览器存储后重试。';}
      finally{buttons.forEach(b=>b.disabled=false);}
    };
  }
  home.onclick=event=>{
    const button=event.target.closest('[data-personal-view]');
    if(!button)return;
    const view=button.dataset.personalView,level=button.closest('[data-personal-level]').dataset.personalLevel;
    if(view==='编制'&&!read().some(r=>r.level===level||!levels.includes(r.level)))open(null,level,view);
    else list(level,view);
  };
  const renderPrevious=window.render;
  window.render=(...args)=>{renderPrevious(...args);render();};
  render();
})();
