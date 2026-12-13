(() => {
  'use strict';
  const local = window.psmLeadershipLocal;

  const file = (name, optional = false) => [name, 'file', optional];
  const area = name => [name, 'textarea'];
  const number = name => [name, 'number'];
  const check = name => [name, 'checkbox'];
  const date = name => [name, 'date'];
  const text = name => [name, 'text'];
  const cfg = {
    '1.1.1':['安全生产核心价值观',7,'0,0',[file('安全文化手册或年度安全生产工作方案签字件'),check('已人工核对主要负责人签字'),file('访谈或答卷记录')]],
    '1.1.2':['公司级年度目标',0,'0,0'],
    '1.1.3':['目标责任书与逐项考核',0,'1,2'],
    '1.1.4':['年度计划覆盖',0,'2,0'],
    '1.2.1':['主要负责人履职',1,'0,0',[area('已提交的履职月份和职责（每行 月份|职责序号，例如 1|3）'),file('每月履职记录')]],
    '1.2.2':['标准化建设与资源支持',2,'0,2',[]],
    '1.2.3':['安全承诺公示',1,'0,2',[date('核验开始日期'),date('核验结束日期'),area('已公告日期（每行一个，YYYY-MM-DD）'),file('安全承诺公告及公示凭证')]],
    '1.3.1':['安全管理机构设置',3,'0,0',[file('安全生产管理机构任命文件')]],
    '1.3.2':['专职安全管理人员配备',3,'0,0',[number('企业员工总人数'),area('专职人员名单与资格（每行 人员|资格，按姓名或工号去重）'),file('花名册或任命证明'),check('已人工核对专职人员资格')]],
    '1.3.3':['治安保卫机构及人员',3,'0,0',[['适用情况','select',false,['适用','不适用']],file('治安保卫机构或人员任命文件',true),['适用性或不适用说明','textarea',true]]],
    '1.3.4':['安全生产管理网络',3,'0,0',[file('安全生产管理网络图')]],
    '1.3.5':['专职消防队',3,'0,0',[['适用情况','select',false,['适用','不适用']],file('专职消防队任命文件',true),['适用性或不适用说明','textarea',true]]],
    '1.3.6':['安全生产会议及决议跟踪',2,'0,2',[file('安全生产会议管理制度'),file('会议纪要'),date('会议纪要应提交日期'),date('会议纪要实际提交日期'),number('到期任务数'),number('已落实到期任务数'),number('落实率达标值（%）')]],
    '1.4.1':['安全生产费用提取',4,'0,3',[file('安全生产费用管理制度'),file('安全生产费用台账及提取计划'),number('上年度营业收入（万元）'),number('费用使用金额（万元）'),number('费用结余金额（万元）'),check('已确认采用老师版附图的提取口径')]],
    '1.4.2':['费用用途与负面清单',4,'0,2',[file('安全生产费用使用台账'),area('已核对的费用条目（每行 费用项目|正常 或 费用项目|命中）')]],
    '1.4.3':['安全生产责任保险',4,'0,4',[file('安责险保单')]],
    '1.5.1':['组织实施信息化智能化建设',8,'0,1',[]],
    '1.5.2':['责任部门及岗位职责',8,'0,0',[text('负责部门和岗位'),file('部门岗位安全生产责任制'),check('已确认责任制明确该项职责')]],
    '1.5.3':['年度运行评估和整改',8,'0,1',[area('运行现状'),area('不足与整改闭环'),file('年度运行状况评估报告')]],
    '1.6.1':['安全文化理念认可情况',7,'0,5',[file('访谈或答卷记录')]],
    '1.6.2':['安全文化建设及运行',7,'0,0',[file('安全文化建设计划或方案'),area('B级要素得分（每行 编号|实得分|满分）')]],
    '1.6.3':['安全文化年度效果评价',7,'0,6',[file('安全文化运行效果评价报告')]],
    '1.7.1':['个人安全行动计划覆盖',5,'0,3',[area('应覆盖的人员（每行一个人，按姓名或工号填写）'),area('已提交人员（每行一个人）'),file('个人安全行动计划')]],
    '1.7.2':['领导带班制度及考核',6,'0,4',[file('领导干部带班管理制度'),file('领导干部带班值班记录'),file('领导干部带班值班考核记录')]],
    '1.7.3':['领导干部深入基层检查',6,'0,4',[file('各级负责人深入基层检查记录')]],
  };
  const locations = {
    ...Object.fromEntries(Object.entries(targetMapping).map(([k,v])=>[k,Object.keys(v)])),
    '1:0,0':['1.2.1'], '1:0,2':['1.2.3'],
    '2:0,0':['1.3.6'], '2:1,0':['1.3.6'], '2:0,2':['1.2.2','1.3.6'], '2:1,2':['1.2.2','1.3.6'], '2:0,3':['1.3.6'], '2:1,3':['1.3.6'],
    '3:0,0':['1.3.1','1.3.2','1.3.3','1.3.4','1.3.5'],
    '4:0,0':['1.4.1'], '4:0,2':['1.4.2'], '4:0,3':['1.4.1'], '4:0,4':['1.4.3'],
    '5:0,0':['1.7.1'], '5:0,3':['1.7.1'],
    '6:0,4':['1.7.2','1.7.3'], '7:0,0':['1.1.1','1.6.2'], '7:0,5':['1.6.1'], '7:0,6':['1.6.3'],
    '8:0,0':['1.5.2'], '8:0,1':['1.5.1','1.5.3'], '8:0,2':['1.5.3'],
  };
  const children = (tag, value, parent) => {
    const node = document.createElement(tag);
    node.textContent = value || '';
    parent?.append(node);
    return node;
  };
  const items = s => [...new Set(String(s || '').split('\n').map(x => x.trim()).filter(Boolean))];
  const entries = s => items(s).map(x => x.split('|').map(p => p.trim()));
  const message = (title, detail) => ({title, detail});
  const amount = (v, i) => v[i] === '' || v[i] == null ? NaN : Number(v[i]);
  const percent = v => (v * 100).toLocaleString('zh-CN',{maximumFractionDigits:2}) + '%';
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
  const seq = n => Array.from({length:n},(_,i) => i+1);
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value+'T00:00Z').toISOString().slice(0,10) === value;
  const assessments = {
    '1.2.1':(v,year) => {
      const rows = entries(v[0]);
      const valid = rows.filter(([m,d],i) => rows[i].length === 2 && seq(12).includes(Number(m)) && seq(7).includes(Number(d)));
      if (valid.length !== rows.length) return message('请核对履职记录格式','月份应为 1—12，职责序号应为 1—7。');
      const expected = Number(year) === Number(today.slice(0,4)) ? Number(today.slice(5,7)) : 12;
      const months = seq(expected).filter(m => !valid.some(([x]) => Number(x) === m));
      const duties = seq(7).filter(d => !valid.some(([,x]) => Number(x) === d));
      return months.length || duties.length ? message('履职记录待补齐',
        [months.length && '缺少月份 ' + months.join('、'), duties.length && '尚未覆盖职责 ' + duties.join('、')].filter(Boolean).join('。'))
        : message('履职记录覆盖齐全','所检查的月份及七项职责均有登记。');
    },
    '1.2.3':(v,year) => {
      if (!validDate(v[0]) || !validDate(v[1]) || v[0] > v[1] || v[1] > today || !v[0].startsWith(year+'-') || !v[1].startsWith(year+'-')) return message('请核对日期','选择本核验年度内的有效日期区间，结束日期不能晚于今天。');
      if (items(v[2]).some(x => !validDate(x))) return message('请核对公告日期','每行应为一个有效的 YYYY-MM-DD 日期。');
      const dates = new Set(items(v[2]));
      const missing = [];
      for (let day = Date.parse(v[0]); day <= Date.parse(v[1]); day += 86400000) {
        const key = new Date(day).toISOString().slice(0,10);
        if (!dates.has(key)) missing.push(key);
      }
      return missing.length ? message('缺少 '+missing.length+' 天公告',missing.join('、')) : message('所选期间公告记录齐全','按老师版每日一次的口径核对。');
    },
    '1.3.2':v => {
      const staff = amount(v,0), rows = entries(v[1]);
      if (!Number.isInteger(staff) || staff <= 0 || rows.some(r => r.length !== 2 || !r[0] || !r[1])) return message('请核对花名册数据','总人数应为正整数，名单每行填写人员和资格。');
      const actual = new Set(rows.map(([person])=>person)).size;
      const minimum = Math.max(1,Math.ceil(staff*.02));
      if (actual > staff) return message('专职人员数超过总人数','请核对企业总人数和人员名单。');
      return message(actual < minimum ? '专职人员配备不足' : '配备人数检查通过','已登记 '+actual+' 人，占 '+percent(actual/staff)+'，至少需 '+minimum+' 人。资格按人工核对结果记录。');
    },
    '1.3.6':v => {
      const [total,done,goal] = [4,5,6].map(i=>amount(v,i));
      if (!Number.isInteger(total)||!Number.isInteger(done)||total<0||done<0||done>total||goal<0||goal>100||v[3]>today) return message('请核对会议记录','任务数、提交日期或达标值不符合输入范围。');
      const late = v[3]>v[2];
      const info = late ? '纪要超期提交。' : '纪要按期提交。';
      if (!total) return message(late ? '纪要超期提交' : '暂无到期任务',info+'落实率暂不计算。');
      return message(late || done/total*100<goal ? '会议核验存在待处理项' : '会议核验通过', info+'决议落实率 '+percent(done/total)+'，共 '+done+' / '+total+' 项。');
    },
    '1.4.1':v => {
      const [income,used,balance] = [2,3,4].map(i=>amount(v,i));
      if ([income,used,balance].some(n=>!Number.isFinite(n)||n<0)) return message('请核对金额','收入、使用金额、结余金额应为大于或等于零的数字。');
      const min = Math.min(income,1000)*.045 + Math.max(0,Math.min(income,10000)-1000)*.0225
        + Math.max(0,Math.min(income,100000)-10000)*.0055 + Math.max(0,income-100000)*.002;
      const money = n => n.toLocaleString('zh-CN',{maximumFractionDigits:4})+' 万元';
      return message(used+balance+1e-9<min ? '低于老师版附图限额' : '金额比较通过',
        '按附图分段计算最低限额 '+money(min)+'。使用金额加结余为 '+money(used+balance)+'。');
    },
    '1.4.2':v => {
      const rows=entries(v[1]);
      if (rows.some(r=>r.length!==2 || !r[0] || !['正常','命中'].includes(r[1]))) return message('请核对费用条目格式','逐条标记为“正常”或“命中”。');
      const hits=rows.filter(([,status])=>status==='命中').map(([name])=>name);
      return message(hits.length ? '发现负面清单命中项' : '已录入的条目均标为正常',hits.length ? hits.join('、') : '结果依据人工逐项标记。');
    },
    '1.6.2':v => {
      const codes=['1.2','1.7','2.4','3.3','4.4','5.5','7.6','7.7','12.4','13.6','15.3'];
      const rows=entries(v[1]); const scores=new Map();
      for (const row of rows) {
        const [id,got,max]=row;
        if (row.length!==3||!codes.includes(id)||scores.has(id)||!got||!max||!Number.isFinite(+got)||!Number.isFinite(+max)||+got<0||+max<=0||+got>+max) {
          return message('请核对得分明细','使用 编号|实得分|满分，每个要素只填写一次。');
        }
        scores.set(id,[+got,+max]);
      }
      const missing = codes.filter(id=>!scores.has(id));
      if(missing.length) return message('要素得分待补齐',missing.join('、'));
      const values=[...scores.values()];
      const got=values.reduce((s,[n])=>s+n,0), max=values.reduce((s,[,n])=>s+n,0);
      const info='实得 '+got+' / '+max+' 分，得分比例 '+percent(got/max)+'。';
      return Math.abs(got/max-.8)<1e-10 ? message('刚好 80%，待确认口径',info+'老师版评审标准与 G 列在此边界的表述不同。')
        : message(got/max>.8 ? '达到老师版 G 列比例条件' : '低于老师版 G 列比例条件',info);
    },
    '1.7.1':v => {
      const submitted = new Set(items(v[1])), expected = items(v[0]);
      const missing=expected.filter(x=>!submitted.has(x));
      return message(missing.length ? '个人计划待补齐' : '个人计划覆盖齐全',
        '已覆盖 '+(expected.length-missing.length)+' / '+expected.length+' 人。'+(missing.length ? '缺交 '+missing.join('、') : ''));
    },
  };
  function evaluate(id, state, year) {
    if (id==='1.2.2') return message('沿用履职记录','本表评审标准要求将有关会议纪要纳入 1.2.1 履职记录，F、G、H 未另填。');
    if (id==='1.5.1') return evaluate('1.5.3',state,year);
    if (!cfg[id][3]) return message('填写位置',{'1.1.2':'年度目标 → 制定','1.1.3':'安全生产责任状 → 签约、年度目标 → 考核','1.1.4':'年度计划（方案） → 制定'}[id]);
    const values=state.chapter?.[id] || {};
    const fields=cfg[id][3];
    const missing=fields.filter(([_,type,optional],i)=>!optional && (type==='file' ? !values[i]?.length : values[i] == null || values[i] === '' || values[i] === false)).map(([name])=>name);
    if (id==='1.3.6' && validDate(values[2]) && values[2]<today && (!values[1]?.length || !values[3])) {
      return message('会议纪要已逾期，待补交','应提交日期 '+values[2]+'。待补充 '+missing.join('、')+'。');
    }
    if (missing.length) return message('待补充材料或字段',missing.join('、'));
    if (id==='1.3.3'||id==='1.3.5') {
      if(values[0]==='不适用') return values[2] ? message('已登记为不适用','适用性由人工确认。') : message('待填写不适用说明','请登记判断依据。');
      if(!values[1]?.length) return message('待上传任命文件','该项已标记为适用。');
    }
    return assessments[id]?.(values,year) || message('材料已登记','可打开已保存文件核对内容。');
  }
  function inputFor(parent,[title,type,,options],value) {
    const label=children('label',title,parent);
    const input=children(type==='textarea'||type==='select'?type:'input','',label);
    if(type==='textarea') input.rows=3;
    else if(type==='select'){
      children('option','请选择',input).value='';
      options.forEach(option=>{children('option',option,input).value=option;});
    } else input.type=type;
    if(type==='number'){input.min='0';input.step='any';}
    if(type==='checkbox'){input.checked=!!value;return ()=>input.checked;}
    if(type!=='file'){input.value=value||'';return ()=>input.value.trim();}
    input.multiple=true;
    const old=Array.isArray(value)?value:[];
    const retained=new Set(old);
    old.forEach(blob=>{
      const row=children('div','',parent);
      const link=children('button','下载 · '+blob.name,row);
      link.type='button';
      link.onclick=()=>{
        const a=children('a');
        a.href=URL.createObjectURL(blob);a.download=blob.name;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      };
      const remove=children('button','移出本记录',row);
      remove.type='button';
      remove.onclick=()=>{retained.delete(blob);row.remove();};
    });
    const read=()=>[...retained,...input.files];
    read.commit=()=>{
      for(const blob of input.files)retained.add(blob);
      input.value='';
    };
    return read;
  }
  function go(id) {
    const [,group,key]=cfg[id];
    if(indicator!==group){location.hash='indicator/'+group+'/object/'+key.split(',')[0];
      window.addEventListener('hashchange',()=>open(id,key),{once:true});}
    else open(id,key);
  }
  function open(id,key) {
    const node=document.querySelector(`#flows button[data-step="${key}"]`);
    node?.click();
    document.querySelector(`[data-chapter-clause="${id}"]`)?.scrollIntoView({block:'nearest'});
  }
  async function mount(host, ids, year=local.year()) {
    host.replaceChildren();
    const head=children('h3','安全领导力 · 条款核验',host);
    const label=children('label','核验年度 ',host);
    const input=children('input','',label);input.type='number';input.min='2000';input.max='2100';input.value=year;
    input.onchange=()=>{if(input.value&&input.checkValidity())mount(host,ids,input.value);};
    const body=children('div','',host);
    const initial=children('p','正在读取本机记录…',body);
    let state;
    try{state=await local.read(year);}catch{initial.textContent='无法读取本机记录。';return;}
    if(!head.isConnected)return;
    body.replaceChildren();
    ids.forEach(id=>{
      const section=children('section','',body);section.dataset.chapterClause=id;
      children('h4',id+' · '+cfg[id][0],section);
      const outcome=evaluate(id,state,year);
      const result=children('p',outcome.title+(outcome.detail?'。'+outcome.detail:''),section);
      result.className='chapter-result';

      if(id==='1.2.2'||id==='1.5.1'){
        const linked=id==='1.2.2'?'1.2.1':'1.5.3';
        const button=children('button','打开 '+linked+' 对应记录',section);button.type='button';
        button.onclick=()=>{if(indicator===0&&linked==='1.5.3')open(linked,'2,4');else go(linked);};
      }
      const fields=cfg[id][3];
      if(!fields?.length)return;
      const existing=state.chapter?.[id]||{};
      const collect=fields.map((field,i)=>inputFor(section,field,existing[i]));
      const button=children('button','保存本条核验记录',section);button.type='button';
      const status=children('p','',section);status.setAttribute('role','status');
      button.onclick=async()=>{
        const values=collect.map(read=>read());
        button.disabled=true;status.textContent='正在保存…';
        try{
          await local.save(year, record=>({...record,chapter:{...record.chapter,[id]:values}}));
          collect.forEach(read=>read.commit?.());
          const evaluated=evaluate(id,{chapter:{[id]:values}},year);
          result.textContent=evaluated.title+'。'+evaluated.detail;
          status.textContent='已保存本条核验记录。';
          document.dispatchEvent(new Event('psm-leadership-updated'));
        }catch{status.textContent='保存失败，请检查浏览器存储空间后重试。';}
        finally{button.disabled=false;}
      };
    });
  }
  function markNodes() {
    if(indicator===0)document.querySelectorAll('#flows .cardtitle').forEach((title,i)=>{
      title.querySelector('.object-ids')?.remove();
      const ids=[...new Set(Object.entries(targetMapping).filter(([key])=>key.startsWith('0:'+i+',')).flatMap(([,values])=>Object.keys(values)))];
      children('span',ids.length+' 项  ·  '+ids.join(' / '),title).className='object-ids';
    });
    document.querySelectorAll('#flows button[data-step]').forEach(button=>{
      const ids=locations[indicator+':'+button.dataset.step];
      button.querySelector('small')?.remove();
      if(ids)button.append(children('small',ids.join(' / ')));
    });
    if(indicator===8)document.querySelectorAll('#flows .outconnector,#flows button[data-output]').forEach(el=>{el.hidden=true;el.style.display='none';});
  }
  markNodes();
  window.addEventListener('hashchange',markNodes);
  document.addEventListener('click',ev=>{
    const key=ev.target.closest('#flows button[data-step]')?.dataset.step;
    const ids=locations[indicator+':'+key];
    const form=document.querySelector('#material-form');
    if(!ids||!form)return;
    const host=children('section','',null);host.className='leadership-pilot leadership-chapter';
    form.before(host);
    if(indicator===8)form.hidden=true;
    mount(host,ids);
  });
})();
