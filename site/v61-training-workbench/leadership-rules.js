(() => {
  const field=(id,label,type='text')=>({id,label,type});
  const file=(id,label)=>field(id,label,'file');
  const date=(id,label)=>field(id,label,'date');
  const num=(id,label)=>field(id,label,'number');
  const scores=['1.2','1.7','2.4','3.3','4.4','5.5','7.6','7.7','12.4','13.6','15.3'];
  const percent=(n,d)=>(100*n/d).toFixed(1)+'%';
  const lines=value=>[...new Set((value||'').split(/[\r\n]+/).map(x=>x.trim()).filter(Boolean))];
  const rules={
    1:[
      {code:'1.2.3',title:'每日承诺提交核对',steps:[0,1,2,3],fields:[date('start','检查开始日期'),date('end','检查结束日期')],check(v,r){
        if(v.start>v.end)return '结束日期要晚于或等于开始日期。';
        const today=new Date(),local=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
        const end=v.end<local?v.end:local;
        const days=new Set(r.filter(x=>x.track===1&&x.stage>=1&&x.date).map(x=>x.date));
        const missing=[];
        for(let day=Date.parse(v.start);day<=Date.parse(end);day+=86400000){
          const key=new Date(day).toISOString().slice(0,10);if(!days.has(key))missing.push(key);
        }
        return v.start>end?'检查日期尚未到。':missing.length?'以下日期还未提交承诺：'+missing.join('、'):'所查日期均有提交记录。';
      }}
    ],
    2:[
      {code:'1.3.6',title:'会议管理制度与决议落实率',steps:[0,1,2,3,4],fields:[file('policy','安全生产会议管理制度')],check(v,r){
        const tasks=r.filter(x=>x.track===2),done=tasks.filter(x=>x.stage===2).length;
        const today=new Date(), d=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
        const minutes=r.filter(x=>x.track===1&&x.details?.due&&(x.details.submitted?x.details.submitted>x.details.due:d>x.details.due));
        return (tasks.length?'决议落实率 '+percent(done,tasks.length)+'（'+done+'/'+tasks.length+'）。':'暂无决议，待登记。')+(minutes.length?' 纪要超期：'+minutes.map(m=>m.name).join('、')+'。':'');
      }}
    ],
    3:[
      {code:'1.3.1 / 1.3.4',title:'管理机构与管理网络材料',steps:[0],fields:[file('appointment','安全生产管理机构任命文件'),file('network','安全生产管理网络图')]},
      {code:'1.3.2',title:'专职安全管理人员比例',steps:[0],fields:[num('total','企业员工总人数'),field('staff','带专职安全管理人员标签的工号，每行一个','textarea'),file('roster','安全管理人员花名册')],check(v){
        const total=Number(v.total),people=lines(v.staff).length;
        if(!Number.isInteger(total)||total<=0||people>total)return '请核对员工总人数和专职人员工号。';
        const min=Math.max(1,Math.ceil(total*.02));
        return '专职人员 '+people+'/'+total+'，占 '+percent(people,total)+'。'+(people<min?'人数待补足，按表内口径至少 '+min+' 人。':'人数达到表内核对条件，人员资格另行核实。');
      }},
      {code:'1.3.3 / 1.3.5',title:'治安保卫及消防队材料',steps:[0],fields:[file('security','治安保卫机构或专职人员任命文件'),file('fire','专职消防队任命文件')],separate:true},
      {code:'1.5.2',title:'信息化建设责任部门',steps:[0],fields:[field('department','负责部门及岗位'),field('ref','责任制记录编号或文件位置'),file('role','部门岗位安全生产责任制')]}
    ],
    4:[
      {code:'1.4.1',title:'费用管理制度与提取限额',steps:[0,3],fields:[file('policy','安全生产费用管理制度'),num('limit','按附图核定的最低限额（万元）'),num('used','费用使用金额（万元）'),num('balance','费用结余金额（万元）')],check(v){
        const sum=Number(v.used)+Number(v.balance),limit=Number(v.limit);
        return '使用金额加结余 '+sum.toLocaleString('zh-CN')+' 万元。'+(sum<limit?'低于录入的提取最低限额。':'达到录入的提取最低限额。');
      }},
      {code:'1.4.2',title:'费用条目与负面清单比对',steps:[1,2,3],fields:[field('negative','经核定的负面清单条目或关键词，每行一项','textarea')],check(v,r){
        const list=lines(v.negative), items=r.filter(x=>x.track===1), hits=items.filter(x=>list.some(k=>x.name.includes(k)));
        return !items.length?'暂无费用条目。':hits.length?'命中待复核：'+hits.map(x=>x.name).join('、'):'已登记费用条目未命中当前关键词，实际用途仍需核对。';
      }},
      {code:'1.4.3',title:'安责险保单',steps:[4],fields:[file('policy','安责险保单')]}
    ],
    5:[
      {code:'1.2.1 / 1.2.2',title:'每月主要负责人履职记录',steps:[0,3],fields:[field('month','履职月份','month'),field('duties','当月覆盖的职责序号','duties'),file('log','履职记录及相关会议材料')],monthly:true},
      {code:'1.7.1',title:'个人行动计划缺交名单',steps:[0,1,2,3],fields:[field('roster','应提交的中层及以上人员，每行一人','textarea')],check(v,r){
        const roster=lines(v.roster), done=new Set(r.filter(x=>x.track===0&&x.stage>=1&&x.evidence).map(x=>x.name)), missing=roster.filter(x=>!done.has(x));
        return '已提交 '+(roster.length-missing.length)+'/'+roster.length+' 人。'+(missing.length?'缺交：'+missing.join('、'):'');
      }},
      {code:'1.7.3',title:'深入基层检查记录',steps:[3],fields:[file('check','各级负责人深入基层检查记录')]}
    ],
    6:[
      {code:'1.7.2',title:'带班和值班材料核对',steps:[0,4],fields:[file('policy','领导干部带班管理制度'),file('log','领导干部带班和值班记录'),file('review','带班和值班考核记录')],separate:true}
    ],
    7:[
      {code:'1.1.1 / 1.6.1',title:'安全文化理念材料',steps:[0,5],fields:[file('signed','主要负责人签字件'),file('interview','访谈或答卷记录')],separate:true},
      {code:'1.6.2',title:'文化建设方案和得分对比',steps:[0,4,5,6],fields:[file('plan','安全文化建设计划或方案'),field('scores','11 个 B 级要素的实得分和满分','scores')],check(v){
        let got=0,max=0;
        for(const code of scores){
          const [a,b]=v.scores[code]||[];
          if(a===''||b===''||a==null||b==null||+a<0||+b<=0||+a>+b)return '请补齐各要素得分，实得分不得超过满分。';
          got+=+a;max+=+b;
        }
        const ratio=got/max;
        return '实得 '+got+'/'+max+' 分（'+percent(got,max)+'）。'+(Math.abs(ratio-.8)<1e-10?'正好 80%，评审标准与 G 列边界口径待确认。':ratio>.8?'高于 G 列 80% 的比例条件。':'低于 G 列比例条件。');
      }},
      {code:'1.6.3',title:'安全文化运行效果评价',steps:[6],fields:[file('report','安全文化运行效果评价报告')]}
    ],
    plan:[
      {code:'1.5.1 / 1.5.3',title:'年度信息化智能化运行评估',steps:[0,4,5],fields:[field('current','运行现状','textarea'),field('closure','不足与整改闭环','textarea'),file('report','年度运行评估报告')]}
    ]
  };
  const db=new Promise((ok,fail)=>{
    const q=indexedDB.open('PSM安全领导力核验材料',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('files');
    q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error);
  });
  db.catch(()=>{});
  async function fileOp(mode, operation){
    const connection=await db;
    return new Promise((ok,fail)=>{
      const transaction=connection.transaction('files',mode);
      const request=operation(transaction.objectStore('files'));
      transaction.oncomplete=()=>ok(request.result);
      transaction.onabort=transaction.onerror=()=>fail(transaction.error||request.error);
    });
  }
  async function saveFile(key,file){
    await fileOp('readwrite',store=>store.put(file,key));
    return {key,name:file.name};
  }
  async function download(meta){
    const file=await fileOp('readonly',store=>store.get(meta.key));
    if(!file)throw Error('missing attachment');
    const url=URL.createObjectURL(file),a=document.createElement('a');
    a.href=url;a.download=meta.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const missing=(fields,values)=>fields.filter(f=>f.type==='duties'?!values[f.id]?.length:f.type==='scores'?!values[f.id]:(String(values[f.id]??'').trim()==='')).map(f=>f.label);
  function recordKey(g,i,year,code){return 'psm-rule-v1:'+g+':'+i+':'+year+':'+code;}
  function fetch(key){try{return JSON.parse(localStorage.getItem(key)||'{}');}catch{return {};}}
  let planYear=new Date().getFullYear();
  const api={
    saveFile,download,
    cultureScores:scores.slice(),
    cultureResult:values=>rules[7].find(rule=>rule.code==='1.6.2').check({scores:values}),

    readFile:meta=>fileOp('readonly',store=>store.get(meta.key)),
    async expensePolicy(year){
      const policy=fetch(recordKey(4,0,year,'1.4.1')).policy;
      return policy?.key&&await fileOp('readonly',store=>store.get(policy.key))?policy:null;
    },
    async submitExpensePolicy(year,file){
      const key=recordKey(4,0,year,'1.4.1');
      const policy=await saveFile(crypto.randomUUID(),file);
      localStorage.setItem(key,JSON.stringify({...fetch(key),policy}));
      return policy;
    },
    attach(host,g,i,j,year,records){
      const defs=rules[g]||[];
      for(const rule of defs.filter(r=>r.steps.includes(j)))append(host,g,i,year,records,rule);
    }
  };
  function append(host,g,i,year,records,rule){
    const key=recordKey(g,i,year,rule.code);
    const saved=fetch(key);
    const form=document.createElement('form');
    form.className='psm-check';
    const label=(f)=>'<label data-psm-required>'+esc(f.label);
    const fileLinks=[];
    function control(f){
      const v=saved[f.id];
      if(f.type==='file'){
        const index=v?.key ? fileLinks.push(v)-1 : -1;
        if(g===4&&rule.code==='1.4.1'&&f.id==='policy'){
          return '<p>安全生产费用管理制度请通过本事项上方的提交按钮办理。</p>';
        }
        return label(f)+'<input name="'+f.id+'" type="file"></label>'+(index<0?'':'<button type="button" data-get="'+index+'">下载 '+esc(v.name)+'</button>');
      }
      if(f.type==='scores')return  '<fieldset><legend data-psm-required>'+esc(f.label)+'</legend><div class="psm-score-inputs">'+scores.map(code=>'<label data-psm-required>'+code+' 实得<input type="number" min="0" step="0.01" name="got'+code+'" value="'+esc(v?.[code]?.[0])+'"></label><label data-psm-required>'+code+' 满分<input type="number" min="0.01" step="0.01" name="max'+code+'" value="'+esc(v?.[code]?.[1])+'"></label>').join('')+'</div></fieldset>';
      if(f.type==='duties')return '<fieldset><legend data-psm-required>'+esc(f.label)+'</legend>'+Array.from({length:7},(_,i)=>'<label><input type="checkbox" name="duty" value="'+(i+1)+'" '+(v?.includes(String(i+1))?'checked':'')+'> 第 '+(i+1)+' 项</label>').join('')+'</fieldset>';
      if(f.type==='textarea')return label(f)+'<textarea name="'+f.id+'" rows="3">'+esc(v)+'</textarea></label>';
      return label(f)+'<input name="'+f.id+'" type="'+f.type+'" '+(f.type==='number'?'min="0" step="0.01"':'')+' value="'+esc(v)+'"></label>';
    }
    function outcome(v){
      if(rule.monthly){
        const months=Object.values(v.months||{}), coverage=new Set(months.flatMap(m=>m.duties));
        const now=new Date(),limit=year<now.getFullYear()?12:year===now.getFullYear()?now.getMonth()+1:0;
        const absent=Array.from({length:limit},(_,i)=>year+'-'+String(i+1).padStart(2,'0')).filter(m=>!v.months?.[m]);
        return '已覆盖 '+coverage.size+'/7 项职责。'+(absent.length?'缺少月度材料：'+absent.join('、')+'。':'')+(months.length?' 已存月份：'+Object.keys(v.months).sort().join('、')+'。':'');
      }
      if(rule.separate)return rule.fields.map(f=>f.label+'：'+(v[f.id]?'已存材料':'待上传')).join('。')+'。';
      const need=missing(rule.fields,v);
      return need.length?'待补：'+need.join('、')+'。':rule.check?.(v,records)||'所需字段和材料已登记。';
    }
    form.innerHTML='<h4>'+esc(rule.code)+' '+esc(rule.title)+'</h4><div class="psm-check-fields">'+rule.fields.map(control).join('')+'</div><button type="submit">保存核验资料</button><p role="status">'+esc(outcome(saved))+'</p>';
    form.querySelectorAll('[data-get]').forEach(b=>b.onclick=()=>download(fileLinks[Number(b.dataset.get)]).catch(()=>form.querySelector('[role=status]').textContent='无法读取该附件。'));
    form.onsubmit=async event=>{
      event.preventDefault();
      const fd=new FormData(form),status=form.querySelector('[role=status]'),button=form.querySelector('[type=submit]');
      button.disabled=true;
      try{
        const values={...fetch(key)};
        const newFiles=[];
        for(const f of rule.fields){
          if(f.type==='scores'){values[f.id]=Object.fromEntries(scores.map(c=>[c,[fd.get('got'+c),fd.get('max'+c)]]));continue;}
          if(f.type==='duties'){values[f.id]=fd.getAll('duty');continue;}
          if(f.type==='file'){
            const attachment=fd.get(f.id);
            if(attachment?.name)newFiles.push([f.id,attachment]);
            continue;
          }
          values[f.id]=String(fd.get(f.id)||'').trim();
        }
        const yearMatch=values.month?.slice(0,4)===String(year);
        if(rule.monthly&&(!yearMatch||!values.duties.length||!newFiles.length)){status.textContent='请选择本年度月份，勾选覆盖的职责并选择该月的履职材料。';return;}
        if(values.start&&values.end&&(values.start.slice(0,4)!==String(year)||values.end.slice(0,4)!==String(year)||values.start>values.end)){status.textContent='请输入本年度有效的检查起止日期。';return;}
        for(const [id,attachment] of newFiles)values[id]=await saveFile(crypto.randomUUID(),attachment);
        if(rule.monthly)values.months={...values.months,[values.month]:{duties:values.duties,log:values.log}};
        localStorage.setItem(key,JSON.stringify(values));
        const replacement=document.createElement('div');
        form.replaceWith(replacement);
        append(replacement,g,i,year,records,rule);
        replacement.querySelector('[role=status]').textContent='已保存。'+outcome(values);
      }catch{status.textContent='保存失败，请检查浏览器存储空间。';}
      finally{button.disabled=false;}
    };
    host.append(form);
  }
  window.psmRuleForms=api;
  const open=window.step;
  window.step=(i,j)=>{
    open(i,j);
    if(indicator!==0||i!==2)return;
    const panel=document.createElement('section');
    panel.className='leadership-work';
    const render=()=>{
      panel.innerHTML='<label>核验年度 <input type="number" min="2000" max="2100" value="'+planYear+'"></label>';
      panel.querySelector('input').onchange=e=>{if(e.target.value&&e.target.checkValidity()){planYear=Number(e.target.value);render();}};
      rules.plan.filter(rule=>rule.steps.includes(j)).forEach(rule=>append(panel,0,2,planYear,[],rule));
    };
    if(rules.plan.some(rule=>rule.steps.includes(j))){document.querySelector('#material-form').before(panel);render();}
  };
})();
