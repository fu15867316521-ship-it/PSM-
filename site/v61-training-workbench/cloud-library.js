(()=>{'use strict';
const CLOUD='https://psm-output-library-fu2026.mighty-rhino-9335.chatgpt.site';
const API=CLOUD+'/api/';const drafts=new WeakMap();let catalogPromise;
const $=s=>document.querySelector(s),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function request(path,options={}){let r;try{r=await fetch(API+path,options)}catch{throw Error('无法连接输出库。填写内容和文件已保留，请检查网络后重试。')}let data;try{data=await r.json()}catch{throw Error('输出库响应异常，请重试。')}if(!r.ok)throw Error(data.error||'云端提交失败，请重试。');return data;}
const catalog=()=>catalogPromise||(catalogPromise=request('catalog').then(r=>r.entries).catch(e=>{catalogPromise=null;throw e}));
async function db(){if(typeof materialDb==='function')return materialDb();return new Promise((resolve,reject)=>{const r=indexedDB.open('PSM-local-materials',1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('submissions',{keyPath:'id'});s.createIndex('objectKey','objectKey')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('无法读取本机历史材料。'))});}
async function put(record){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('submissions','readwrite');t.objectStore('submissions').put(record);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(Error('无法保存本机草稿，请检查浏览器存储空间。'))});}
function snapshot(host){const items=[];for(const item of host.querySelectorAll('[data-source-item]')){if(item.parentElement.closest('[data-source-item]'))continue;const table=item.querySelector('table');if(table){const widths=[...table.querySelectorAll(':scope > colgroup > col')].map(c=>parseFloat(c.style.width));const valid=widths.length&&widths.every(w=>Number.isFinite(w)&&w>0)&&Math.abs(widths.reduce((a,b)=>a+b,0)-100)<.1;items.push({kind:'table',...(valid?{columnWidths:widths}:{}),rows:[...table.rows].map(row=>[...row.cells].map(c=>({text:c.innerText,colspan:c.colSpan,rowspan:c.rowSpan})))});}else items.push({kind:'paragraph',text:item.innerText});}return items;}
function validateFiles(files){if(files.length>10)throw Error('每次最多提交10个附件。');if(files.some(f=>f.size>20*1024*1024))throw Error('单个附件不能超过20 MB。');if(files.reduce((n,f)=>n+f.size,0)>100*1024*1024)throw Error('附件总计不能超过100 MB。');}
async function upload(record,entry,progress){const files=record.files||[];validateFiles(files);if(!record.cloudRequest)record.cloudRequest={clientKey:crypto.randomUUID(),uploadToken:crypto.randomUUID()+crypto.randomUUID()};
 const state=record.cloudRequest;await put(record);
 const payload={clientKey:state.clientKey,uploadToken:state.uploadToken,catalogId:entry.id,snapshot:record.snapshot,note:record.note||'',files:files.map(f=>({name:f.name,size:f.size,type:f.type})),templateVersion:(record.sourceItems||[]).join('|').slice(0,200)||'V53',imported:record.imported===true,originalTime:record.createdAt,importWarning:record.importWarning||''};
 progress('正在建立云端提交记录…');const start=await request('submissions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 if(start.status!=='complete'){
  for(let i=0;i<files.length;i++){const file=files[i],remote=start.files[i];if(!remote)throw Error('云端附件清单异常，请重试。');if(!remote.uploaded){progress(`正在上传附件 ${i+1}/${files.length}：${file.name}`);await request(`submissions/${start.id}/files/${remote.id}`,{method:'PUT',headers:{'Content-Type':'application/octet-stream','X-Upload-Token':state.uploadToken},body:file.blob});}}
  progress('正在确认表单和附件已完整保存…');await request(`submissions/${start.id}/complete`,{method:'POST',headers:{'X-Upload-Token':state.uploadToken}});
 }
 record.cloudId=start.id;record.cloudComplete=true;await put(record);refreshCount();return start.id;
}
async function submit(form){const status=form.querySelector('#material-status'),button=form.querySelector('[type="submit"]');if(button.disabled)return;const inputs=[...form.querySelectorAll('input[type=file]')],files=inputs.flatMap(f=>[...f.files]),note=[form.querySelector('#material-note').value.trim(),...inputs.filter(f=>f.dataset.label&&f.files.length).map(f=>f.dataset.label+'：'+[...f.files].map(v=>v.name).join('、')),form.querySelector('[data-sign]:checked')?'已人工核对主要负责人签字':''].filter(Boolean).join('\n'),values={};let changed=false;for(const cell of form.querySelectorAll('[data-word-edit]')){values[cell.dataset.wordEdit]=cell.innerText;if(cell.innerText.trim()!==(cell.dataset.originalText||'').trim())changed=true;}
 if(!changed&&!files.length&&!note){status.textContent='请填写表格、选择附件或填写备注后再提交。';return;}
 button.disabled=true;button.textContent='提交中…';form.setAttribute('aria-busy','true');try{
  validateFiles(files);const g=+form.dataset.group,i=+form.dataset.object,j=+form.dataset.node;const entries=await catalog(),entry=entries.find(e=>e.materialPage===MATERIAL_PAGE&&e.group===g&&e.objectIndex===i&&e.node===j);if(!entry)throw Error('未找到当前流程，暂不能提交。');
  const snap=snapshot(form.querySelector('.word-stage-content')),fingerprint=JSON.stringify({snap,note,files:files.map(f=>[f.name,f.size,f.lastModified])});
  let draft=drafts.get(form);
  if(!draft||draft.fingerprint!==fingerprint){const record={id:crypto.randomUUID(),objectKey:JSON.stringify([MATERIAL_PAGE,g,i]),node:j,createdAt:Date.now(),note,values,strictWordVersion:2,sourceItems:WORD_STEPS[g][i][j].map(x=>x.id),snapshot:snap,files:files.map(f=>({name:f.name,size:f.size,type:f.type,blob:f}))};draft={fingerprint,record};drafts.set(form,draft);}
  await put(draft.record);const id=await upload(draft.record,entry,t=>status.textContent=t);
  inputs.forEach(el=>el.value='');const checked=form.querySelector('[data-sign]');if(checked)checked.checked=false;drafts.delete(form);status.replaceChildren(document.createTextNode('已提交到服务器输出库。 '));const link=document.createElement('a');link.href=CLOUD+'/library.html#record='+id;link.target='_blank';link.rel='noopener';link.textContent='查看本次提交';status.append(link);
 }catch(e){status.textContent=e.message+' 当前内容未清空，可继续重试。';}finally{button.disabled=false;button.textContent=form.querySelector('[data-label]')?'提交到公开输出库':'保存并提交';form.removeAttribute('aria-busy');}}
if(typeof materialSubmit==='function')materialSubmit=submit;
const style=document.createElement('style');style.textContent='.cloud-library-bar{display:flex;justify-content:flex-end;gap:12px;align-items:center;padding:10px 20px;background:#fff;border-bottom:1px solid #dfe7f0;font:14px "Microsoft YaHei",sans-serif;color:#243c55;flex-wrap:wrap}.cloud-library-bar a,.cloud-library-bar button{min-height:36px;border:1px solid #b8cfec;background:#f4f8ff;border-radius:5px;padding:8px 12px;color:#246bcb;font:inherit;cursor:pointer}.cloud-library-count{padding:1px 7px;background:#dfebfb;border-radius:12px;margin-left:5px}.cloud-import{border:1px solid #d6e1ef;border-radius:10px;padding:24px;max-width:1000px;width:calc(100% - 24px);max-height:85vh;overflow:auto;color:#243c55}.cloud-import::backdrop{background:#243b5377}.cloud-import h2{font-size:22px;margin-top:0}.cloud-import p{line-height:1.8}.cloud-import-row{display:flex;gap:12px;align-items:flex-start;border-bottom:1px solid #dde6f0;padding:14px 0}.cloud-import-row input{width:20px;height:20px;flex-shrink:0}.cloud-import-row small{display:block;color:#526a82;font-size:13px;margin-top:5px}.cloud-import-actions{display:flex;gap:12px;margin-top:20px}.cloud-import button{font:inherit;min-height:44px;padding:10px 16px;border:1px solid #b8cfec;background:#f3f8ff;color:#246bcb;border-radius:5px;cursor:pointer}';document.head.append(style);
const bar=document.createElement('div');bar.className='cloud-library-bar';bar.innerHTML=`<a href="${CLOUD}/library.html" target="_blank" rel="noopener">输出库 <span class="cloud-library-count">…</span></a><button type="button" class="cloud-import-open">导入本机历史材料</button>`;document.body.prepend(bar);
async function refreshCount(){try{const result=await request('submissions');bar.querySelector('.cloud-library-count').textContent=result.total;}catch{bar.querySelector('.cloud-library-count').textContent='暂不可用'}}refreshCount();
const pageCache=new Map();
async function oldSnapshot(record,entry){
 if(Array.isArray(record.snapshot))return record.snapshot;
 try{
  if(!pageCache.has(entry.page))pageCache.set(entry.page,fetch(new URL(entry.page,location.href)).then(r=>{if(!r.ok)throw Error();return r.text()}).then(s=>{const prefix='const WORD_STEPS=',at=s.indexOf(prefix);if(at<0)throw Error();const line=s.slice(at+prefix.length).split(/\r?\n/)[0].trim().replace(/;$/,'');return JSON.parse(line)}));
  const steps=await pageCache.get(entry.page),flat=new Map();for(const g of steps)for(const obj of g)for(const step of obj)for(const item of step)flat.set(item.id,item);
  const host=document.createElement('section');for(const id of record.sourceItems||[]){const item=flat.get(id);if(!item)throw Error();const node=document.createElement(item.type==='table'?'div':'p');node.dataset.sourceItem=id;if(item.type==='table'){node.innerHTML=item.rendered;node.querySelectorAll('th,td,caption').forEach((cell,index)=>{const key=cell.dataset.wordEdit||id+'-all-cell-'+index;if(Object.hasOwn(record.values||{},key))cell.textContent=record.values[key]});}else node.textContent=Object.hasOwn(record.values||{},id)?record.values[id]:item.text;host.append(node);}
  if(!host.childElementCount)throw Error();record.importWarning='历史记录依据可匹配的原字段及模板还原；原记录未保存完整版本快照。';
  // innerText on detached nodes is inconsistent; read textContent while extracting.
  return [...host.children].map(node=>node.querySelector('table')?{kind:'table',rows:[...node.querySelector('table').rows].map(r=>[...r.cells].map(c=>({text:c.textContent,colspan:c.colSpan,rowspan:c.rowSpan})))}:{kind:'paragraph',text:node.textContent});
 }catch{
  record.importWarning='该历史记录无法准确匹配原模板，已保留原字段值、备注和附件，未编造历史表格版式。';return Object.entries(record.values||{}).map(([key,value])=>({kind:'paragraph',text:key+'：\n'+value}));
 }
}
bar.querySelector('.cloud-import-open').onclick=async()=>{
 const dialog=document.createElement('dialog');dialog.className='cloud-import';dialog.innerHTML='<h2>导入本机历史材料</h2><p>选择要公开上传到输出库的历史提交。导入不会删除浏览器中的原记录。</p><div class="cloud-import-list">正在读取本机记录…</div><div class="cloud-import-actions"><button type="button" class="cloud-import-start">导入选中记录</button><button type="button" class="cloud-import-close">关闭</button></div><p class="cloud-import-status" role="status"></p>';document.body.append(dialog);dialog.showModal();const close=dialog.querySelector('.cloud-import-close');close.onclick=()=>{dialog.close();dialog.remove()};const list=dialog.querySelector('.cloud-import-list'),status=dialog.querySelector('.cloud-import-status'),start=dialog.querySelector('.cloud-import-start');
 try{const d=await db(),entries=await catalog();const records=await new Promise((resolve,reject)=>{const r=d.transaction('submissions').objectStore('submissions').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=reject});const candidates=[];let unknown=0;for(const r of records){if(!r.objectKey||!Number.isInteger(r.node)||r.blankOutputVersion||r.cloudComplete)continue;let key;try{key=JSON.parse(r.objectKey)}catch{continue}const entry=entries.find(e=>e.materialPage===key[0]&&e.group===key[1]&&e.objectIndex===key[2]&&e.node===r.node);if(!entry){unknown++;continue}candidates.push({record:r,entry});}candidates.sort((a,b)=>b.record.createdAt-a.record.createdAt);list.replaceChildren();
 for(let i=0;i<candidates.length;i++){const {record:r,entry:e}=candidates[i],label=document.createElement('label');label.className='cloud-import-row';label.innerHTML=`<input type="checkbox" data-index="${i}"><span>${escape(e.element+' / '+e.object+' / '+e.step)}<small>${escape(new Date(r.createdAt).toLocaleString('zh-CN'))}　${(r.files||[]).length} 个附件</small></span>`;list.append(label);}
 if(!candidates.length)list.textContent='当前浏览器没有待导入的历史提交。';if(unknown)status.textContent=`有 ${unknown} 条记录无法匹配流程，未列入导入清单，原记录保留。`;start.disabled=!candidates.length;
 start.onclick=async()=>{const chosen=[...list.querySelectorAll('input:checked')].map(x=>candidates[+x.dataset.index]);if(!chosen.length){status.textContent='请先勾选记录。';return}start.disabled=true;close.disabled=true;for(const input of list.querySelectorAll('input'))input.disabled=true;let success=0;try{for(const {record,entry}of chosen){record.imported=true;record.snapshot=await oldSnapshot(record,entry);await upload(record,entry,t=>status.textContent=`${success+1}/${chosen.length}　${t}`);success++;}status.textContent=`已导入 ${success} 条记录，可在输出库中查看。`;start.textContent='导入完成';}catch(e){status.textContent=`已完成 ${success} 条。${e.message} 可重试剩余记录。`;start.disabled=false;}finally{close.disabled=false;for(const input of list.querySelectorAll('input'))input.disabled=false;}};
 }catch(e){list.textContent=e.message;start.disabled=true;}
};
window.PSMCloud={request,catalog,snapshot,upload,base:CLOUD};
})();

(() => {
  const pages=['设备完整性','操作安全','作业安全','相关方','化学品安全和危险化学品重大危险源','变更管理','应急准备与响应','事故和事件','绩效评估与持续改进'];
  if(typeof MATERIAL_PAGE==='undefined'||!pages.includes(MATERIAL_PAGE))return;
  for(const path of ['priority-workspace.js','preview-navigation.js']){
    const script=document.createElement('script');
    script.src=path;
    script.async=false;
    document.head.append(script);
  }
})();
