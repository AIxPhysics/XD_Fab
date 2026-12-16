// Originals live in IndexedDB. Only metadata is kept in the order JSON.
let sourceFiles=[],filing=false
const canReadFile=f=>/\.(pdf|docx?|pptx?|jpe?g|png|gif|webp|txt|csv|md|json|xlsx?)$/i.test(f.name)
const isCAD=f=>/\.(step|stp|stl)$/i.test(f.name)
const fileSize=n=>n<1024?n+' B':n<MB?Math.ceil(n/1024)+' KB':(n/MB).toFixed(2)+' MB'
function vault(mode,action){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('xdfab-originals',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const conn=req.result
   try{
    const tx=conn.transaction('files',mode)
    tx.onabort=()=>reject(tx.error)
    const result=action(tx.objectStore('files'))
    tx.oncomplete=()=>resolve(result?.result)
   }catch(e){reject(e)}finally{conn.close()}
  }
 })
}
async function storeMaterials(batch,remote=[],model=null){
 if(!batch.length)return []
 const items=batch.map(f=>({id:crypto.randomUUID(),name:f.name,size:f.size,time:now(),use:remote.includes(f)?'原件已交 AI':model===f&&remote.length?'仅视图交 AI':'仅工单留档'}))
 try{
  const blobs=await Promise.all(batch.map(async f=>new Blob([await f.arrayBuffer()])))
  await vault('readwrite',store=>{items.forEach((x,i)=>store.add(blobs[i],x.id))})
 }catch{throw Error('原件未保存，请检查浏览器存储空间或文件是否可读，然后重试。')}
 return items
}
async function materialBlob(item){
 const b=await vault('readonly',store=>store.get(item.id))
 if(!b||b.size!==item.size)throw Error('本浏览器找不到完整原件，请需求方重新补交。')
 return b
}
function downloadBlob(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function materialPanel(record,draft=false){
 const items=record.materials||[]
 const add=draft||page==='task'&&record.owner===db.user
 return '<div class="materials"><div class="bar"><b>工单资料 · '+items.length+' 份</b><div class="row">'+
 (items.length?btn('打包下载','bundleMaterials()','blue'):'')+
 (add?'<label class="blue" style="cursor:pointer">＋ 补交原件<input hidden multiple type="file" id="extraFiles" onchange="supplement(this)"></label>':'')+
 '</div></div><small>'+(add?'补交文件只供人工审核，不发送给 AI。':'')+'原件保存在当前浏览器，清理站点数据会丢失。跨设备请打包交接。</small>'+
 (items.map((f,i)=>'<div class="list"><strong>'+esc(f.name)+'</strong><br><small>'+fileSize(f.size)+' · '+esc(f.time)+' · '+esc(f.use)+'</small><div class="row">'+
 (/\.(png|gif|jpe?g|webp|pdf|txt|md|csv|json|stp|step|stl)$/i.test(f.name)?btn('预览','readMaterial('+i+',true)','blue'):'')+btn('下载原件','readMaterial('+i+')','blue')+(draft?btn('移除','removeMaterial('+i+')','blue'):'')+'</div></div>').join('')||'<p class="muted">暂无原件。旧记录中的文件名不能还原文件。</p>')+'</div>'
}
const materialRecord=()=>page==='chat'?current():task()
function refreshMaterials(record){
 const area=$('.materials')
 if(area&&record===materialRecord())area.outerHTML=materialPanel(record,page==='chat')
}
async function removeMaterial(i){
 if(waiting||filing)return toast('请等待当前操作完成')
 const c=current()
 if(!c||c.task)return
 const [item]=c.materials.splice(i,1)
 save();refreshMaterials(c)
 await vault('readwrite',s=>{s.delete(item.id)})
}
async function supplement(el){
 const r=materialRecord(),batch=[...el.files]
 el.value=''
 if(!r||!batch.length||waiting||filing)return toast('请在当前操作完成后再添加')
 if(batch.reduce((n,f)=>n+f.size,0)>100*MB)return toast('每次补交最多 100 MiB，请分批添加')
 filing=true
 try{
  const items=await storeMaterials(batch)
  r.materials=[...r.materials||[],...items]
  if(r.rows){
   const msg='需求方补交 '+items.length+' 份原件 · '+items.map(x=>x.name).join('、')
   r.history.unshift(now()+' · '+msg)
   notify('XD-'+r.id+' · '+msg)
  }
  save();refreshMaterials(r);toast('原件已留档，未发送给 AI')
 }catch(e){toast(e.message)}finally{filing=false}
}
async function readMaterial(i,preview=false){
 const f=materialRecord().materials[i]
 try{
  const b=await materialBlob(f)
  if(!preview)return downloadBlob(b,f.name)
  if(isCAD(f)){
   const file=new File([b],f.name),mesh=await meshFromFile(file)
   const saved=scene
   scene={file,mesh,cam:camera3D(0),docs:[],shots:[],readonly:true}
   scene.shots=views3D.map(([name],j)=>capture3D(camera3D(j),name))
   modelPanel()
   dlg.addEventListener('close',()=>{if(scene?.readonly)scene=saved},{once:true})
   return
  }
  if(/\.(txt|md|csv|json)$/i.test(f.name))return modal(esc(f.name),'<pre class="pre">'+esc(await b.slice(0,100000).text())+'</pre>'+(b.size>100000?'仅显示前 100 KB':''))
  const pdf=/\.pdf$/i.test(f.name)
  const url=URL.createObjectURL(b.slice(0,b.size,pdf?'application/pdf':'image/'+f.name.split('.').pop().toLowerCase()))
  modal(esc(f.name),pdf?'<iframe title="PDF" style="width:100%;height:67vh" src="'+url+'"></iframe>':'<img style="max-width:100%;max-height:70vh" src="'+url+'">')
  dlg.classList.add('wide')
  dlg.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
 }catch(e){toast(e.message+' 可尝试下载原件查看。')}
}
function showPending(){
 const el=$('#files')
 if(!el||!sourceFiles.length)return
 const summary=sourceFiles.map(f=>esc(f.name)+'（'+(originals.includes(f)?'原件发 AI':f===scene?.file&&originals.length?'仅视图发 AI':'仅留档')+'）')
 el.insertAdjacentHTML('beforeend','<div class="pending">送审留档 · '+summary.join('、')+'<br><small>全部原件随工单交给管理员，仅限可共享材料。</small> '+btn('仅留档，不发 AI','fileOnly()','blue')+'</div>')
}
async function fileOnly(){
 if(filing||waiting||parsing||!sourceFiles.length)return
 filing=true
 const el=$('#upload'),owner=db.user,batch=sourceFiles
 try{
  const items=await storeMaterials(batch)
  if(owner!==db.user||el!==$('#upload')||batch!==sourceFiles)return
  const c=page==='chat'&&!current()?.task?current():newChat()
  c.materials=[...c.materials||[],...items]
  if(page!=='chat'||!$('.materials')){
   c.draft.info=$('#prompt').value
   c.draft.title=c.draft.info.trim().slice(0,40)||items[0].name.slice(0,40)
   save();go('chat')
  }else{save();clearAttachments();refreshMaterials(c)}
  toast('原件已留档，未发送给 AI')
 }catch(e){toast(e.message)}finally{filing=false}
}
// STORE (uncompressed ZIP). Numbered entries preserve repeated filenames.
async function bundleMaterials(){
 const r=materialRecord(),items=r.materials.slice()
 if(items.length>65000||items.reduce((n,x)=>n+x.size,0)>512*MB)return toast('文件较多，请逐份下载')
 const parts=[],directory=[],enc=new TextEncoder()
 const crcTable=Uint32Array.from({length:256},(_,v)=>{for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0);return v})
 let offset=0,dirSize=0
 try{
  const index=['仙电造物 / '+(r.title||r.draft?.title||'')+' / '+r.id+' / '+r.owner,r.info||r.draft?.info||'']
  for(let i=0;i<=items.length;i++){
   const f=items[i],name=f?(i+1)+'_'+f.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_'):'工单资料清单.txt'
   const blob=f?await materialBlob(f):new Blob(['\ufeff'+index.join('\r\n')])
   if(f)index.push(name+' · '+f.size+' B · '+f.time+' · '+f.use)
   let crc=-1
   for(const v of new Uint8Array(await blob.arrayBuffer()))crc=crcTable[(crc^v)&255]^(crc>>>8)
   const n=enc.encode(name),h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46))
   h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,2048,true);h.setUint16(12,33,true)
   h.setUint32(14,~crc,true);h.setUint32(18,blob.size,true);h.setUint32(22,blob.size,true);h.setUint16(26,n.length,true)
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);new Uint8Array(c.buffer).set(new Uint8Array(h.buffer,4),6);c.setUint32(42,offset,true)
   parts.push(h,n,blob);directory.push(c,n);offset+=30+n.length+blob.size;dirSize+=46+n.length
  }
  const end=new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true);end.setUint16(8,items.length+1,true);end.setUint16(10,items.length+1,true);end.setUint32(12,dirSize,true);end.setUint32(16,offset,true)
  downloadBlob(new Blob([...parts,...directory,end],{type:'application/zip'}),'XD-'+r.id+'.zip')
 }catch(e){toast(e.message)}
}
