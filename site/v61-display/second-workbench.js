(() => {
 const pages=['安全生产信息与合规审核','安全风险管理和双重预防机制建设'];
 const modules=[
  ['安全生产信息管理','化学品、工艺、设备和事故事件信息'],
  ['合规性管理','法规标准目录、评价资料和审核记录'],
  ['安全管理制度管理','制度原文、修订版本、审批和发布'],
  ['安全风险辨识与评价管理','操作风险与设备设施风险的原表和材料'],
  ['安全检查和隐患排查管理','排查计划、排查记录和整改依据'],
  ['工艺危害分析管理','HAZOP 报告和原有提交记录']
 ];
 const demo=[[0,'演示：设备设施资料清单','待更新'],[1,'演示：法规标准目录','待符合性评价'],[2,'演示：管理制度修订稿','已审批，待发布'],[3,'演示：操作风险清单','待评估与分级'],[4,'演示：装置隐患检查记录','待整改与闭环']];
 const board=document.querySelector('#board'),mode=document.querySelector('#mode');
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const url=(n,i=0)=>pages[Math.floor(n/3)]+'.html#indicator/'+(n%3)+'/object/'+i;
 const status=[
  ['收集','识别','储存','更新','应用','监督'],['收集','符合性评价','保管','更新','合规审核'],
  ['编制','审核修订','审批','发布','监督考核'],['单元划分','危害辨识与更新','评估与分级','管控措施制定','评审与批准','培训与告知'],
  ['计划编制','排查实施','整改与闭环','统计分析'],['上传']
 ];
 document.querySelector('#rail').innerHTML='<a href="#" aria-current="page">风险管理工作台</a>'+modules.map(([title],n)=>'<a href="'+url(n)+'">'+title+'</a>').join('')+'<a href="安全管理基础要素.html">第一系统工作台</a>';
 function rows(){
  if(mode.value==='demo')return {data:demo.map(([n,name,state])=>({n,name,state,object:0})),invalid:false};
  let invalid=false;
  const data=pages.flatMap((key,k)=>{
   try{
    const values=JSON.parse(localStorage.getItem('psm-risk-management-v1:'+key)||'[]');
    if(!Array.isArray(values))throw Error();
    return values.flatMap(r=>{
     if(!r||![0,1,2].includes(r.group)||!Number.isInteger(r.object)||r.object<0||r.object>3||!Number.isInteger(r.next)||r.next<0)return [];
     const n=k*3+r.group,done=r.next>=status[n].length;
     return [{n,object:r.object,name:r.name||'未命名记录',state:r.returned?'已退回编制':done?'已办结':n===2&&r.next===3?'已审批，待发布':'待'+status[n][r.next]}];
    });
   }catch{invalid=true;return [];}
  });
  return {data,invalid};
 }
 const table=(headers,body)=>'<div class="scroll"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
 const panel=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
 function render(){
  const {data,invalid}=rows(),isDemo=mode.value==='demo';
  const pending=data.filter(r=>r.state!=='已办结');
  board.innerHTML='<p class="notice">'+(isDemo?'演示数据仅用于查看工作台，原业务页面读取本机记录。':'当前显示本机记录。HAZOP 报告从原业务页查看输出库提交。')+'</p>'+
   (invalid?'<p class="notice error">部分本机记录无法读取，统计可能不完整。</p>':'')+
   '<div class="stats">'+[['业务模块',6],['本次范围记录',data.length],['待处理记录',pending.length],['已办结记录',data.length-pending.length]].map(([label,n])=>'<div class="stat"><span>'+label+'</span><strong>'+n+'</strong></div>').join('')+'</div>'+
   panel('业务入口',table(['模块','内容','操作'],modules.map(([title,desc],n)=>'<tr><td>'+title+'</td><td>'+desc+'</td><td><a href="'+url(n)+'">进入模块</a></td></tr>').join('')))+
   panel('待处理记录',table(['事项','业务模块','状态','操作'],pending.length?pending.map(r=>'<tr><td>'+e(r.name)+'</td><td>'+modules[r.n][0]+'</td><td><span class="badge">'+e(r.state)+'</span></td><td><a href="'+url(r.n,r.object)+'">打开对应业务</a></td></tr>').join(''):'<tr><td class="empty" colspan="4">暂无待处理记录</td></tr>'));
 }
 mode.addEventListener('change',render);
 window.addEventListener('pageshow',render);
 window.addEventListener('storage',render);
 render();
})();

