// Local preview and order storage are separate.
const MB=1048576, utf=new TextDecoder(),fail=m=>{throw Error(m)}
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
function archive(b,budget){
 const d=view(b),u=i=>d.getUint32(i,true),s=i=>d.getUint16(i,true)
 let end=b.length-22
 while(end>=Math.max(0,b.length-65557)&&u(end)!==0x06054b50)end--
 if(end<0||u(end)!==0x06054b50)fail('ZIP 目录损坏')
 const n=s(end+10)
 if(n>500)fail('压缩包条目过多')
 let i=u(end+16),items=[]
 for(let j=0;j<n;j++){
  if(u(i)!==0x02014b50)fail('不支持的 ZIP 目录')
  const flags=s(i+8),method=s(i+10),size=u(i+24),packed=u(i+20),loc=u(i+42)
  const raw=b.slice(i+46,i+46+s(i+28))
  let name
  try{name=new TextDecoder('utf-8',{fatal:true}).decode(raw)}catch{name=new TextDecoder('gb18030').decode(raw)}
  i+=46+s(i+28)+s(i+30)+s(i+32)
  if(name.endsWith('/')||name.startsWith('__MACOSX/'))continue
  items.push({name,async read(){
   if(flags&1)fail('请先取消加密')
   if(size>24*MB||size>budget.left)fail('超过解压限额')
   if(u(loc)!==0x04034b50)fail('压缩数据损坏')
   const start=loc+30+s(loc+26)+s(loc+28)
   const bytes=b.subarray(start,start+packed)
   if(method===0&&bytes.length===size){budget.left-=size;return bytes}
   if(method!==8)fail('仅支持 ZIP 存储或 Deflate')
   const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   const result=new Uint8Array(size)
   let pos=0
   while(true){
    const {done,value}=await reader.read()
    if(done)break
    if(pos+value.length>size){await reader.cancel();fail('解压大小异常')}
    result.set(value,pos);pos+=value.length;budget.left-=value.length
   }
   if(pos!==size)fail('不完整的压缩数据')
   return result
  }})
 }
 return items
}
async function word(b,budget){
 const parts=archive(b,budget).filter(x=>/^word\/(document|header\d+|footer\d+|footnotes)\.xml$/.test(x.name))
 let result=''
 for(const item of parts){
  const xml=utf.decode(await item.read())
  if(/<!DOCTYPE/i.test(xml)||xml.length>8000000)fail('请拆分或另存 Word')
  const root=new DOMParser().parseFromString(xml,'application/xml')
  for(const p of root.getElementsByTagNameNS('*','p')){
   result+=Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')+'\n'
   if(result.length>25000)break
  }
 }
 return result
}
// Word 97–2003 compound documents, normal FAT and mini FAT, piece table.
function binaryWord(b){
 const d=view(b),u=(i,v=d)=>v.getUint32(i,true),s=(i,v=d)=>v.getUint16(i,true)
 if(u(0)!==0xe011cfd0||![9,12].includes(s(30)))fail('请将此 DOC 另存为 DOCX')
 const size=2**s(30),sector=i=>b.subarray((i+1)*size,(i+2)*size)
 let ids=Array.from({length:109},(_,i)=>u(76+4*i)),idx=u(68)
 for(let j=0;j<Math.min(u(72),16);j++){
  const z=view(sector(idx))
  for(let k=0;k<size-4;k+=4)ids.push(u(k,z))
  idx=u(size-4,z)
 }
 const fat=i=>u(i*4%size,view(sector(ids[Math.floor(i*4/size)])))
 function chain(i,n=MB,mini=false){
  if(n>24*MB)fail('DOC 过大')
  const out=new Uint8Array(n),seen=new Set()
  let at=0
  while(i<0xfffffffa&&at<n&&!seen.has(i)){
   seen.add(i)
   const part=mini?pool.subarray(i*64,i*64+64):sector(i)
   if(!part.length)fail('DOC 链损坏')
   out.set(part.subarray(0,n-at),at);at+=part.length
   i=mini?u(i*4,mfat):fat(i)
  }
  return out.subarray(0,at)
 }
 const dir=chain(u(48)),entries=new Map(),wide=new TextDecoder('utf-16le')
 for(let k=0;k+128<=dir.length;k+=128){
  const z=view(dir.subarray(k,k+128))
  if(s(64,z)>2)entries.set(wide.decode(dir.slice(k,k+s(64,z)-2)),[u(116,z),u(120,z)])
 }
 const pool=chain(...entries.get('Root Entry')),mfat=view(chain(u(60),u(64)*size))
 const get=name=>{const [id,len]=entries.get(name);return chain(id,len,len<4096)}
 const doc=get('WordDocument'),w=view(doc)
 if(s(10,w)&256)fail('请先取消 Word 加密')
 const table=get(s(10,w)&512?'1Table':'0Table'),t=view(table)
 let k=u(418,w)
 while(table[k]===1)k+=3+s(k+1,t)
 if(table[k]!==2)fail('请另存为 DOCX')
 const count=(u(k+1,t)-4)/12
 if(!Number.isInteger(count)||count>50000)fail('DOC 索引异常')
 k+=5
 let result=''
 for(let i=0;i<count&&result.length<25000;i++){
  const len=u(k+4*i+4,t)-u(k+4*i,t),fc=u(k+4*(count+1)+8*i+2,t)
  const compressed=fc&0x40000000,start=(fc&0x3fffffff)/(compressed?2:1)
  if(len<0||start+len*(compressed?1:2)>doc.length)fail('DOC 文本损坏')
  result+=(compressed?new TextDecoder('windows-1252'):wide).decode(doc.subarray(start,start+len*(compressed?1:2)))
 }
 return result.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,' ')
}
let pdfLib
async function pdfText(b){
 if(!pdfLib)pdfLib=(async()=>{
  const url=src=>URL.createObjectURL(new Blob([Uint8Array.from(atob(src),c=>c.charCodeAt(0))],{type:'text/javascript'}))
  const lib=await import(url(pdfCode))
  lib.GlobalWorkerOptions.workerSrc=url(pdfWorker)
  return lib
 })()
 const task=(await pdfLib).getDocument({data:b.slice(),isEvalSupported:false,useWasm:false,disableFontFace:true})
 task.onPassword=()=>task.destroy()
 try{
  const doc=await task.promise
  let result=''
  for(let i=1;i<=Math.min(40,doc.numPages)&&result.length<24000;i++){
   const page=await doc.getPage(i)
   const txt=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim()
   if(txt)result+='第'+i+'页 '+txt+'\n'
   page.cleanup()
  }
  return result
 }finally{await task.destroy()}
}
function geometry(b,isSTL){
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 let count=0,desc=''
 function point(...p){
  for(let j=0;j<3;j++){if(!Number.isFinite(p[j]))fail('坐标无效');min[j]=Math.min(p[j],min[j]);max[j]=Math.max(p[j],max[j])}
  count++
 }
 const d=view(b),n=b.length>=84?d.getUint32(80,true):0
 if(isSTL&&n&&84+50*n===b.length){
  for(let i=96;i<b.length;i+=50)for(let k=i;k<i+36;k+=12)point(...[k,k+4,k+8].map(x=>d.getFloat32(x,true)))
 }else{
  const str=utf.decode(b)
  if(!isSTL){
   if(!/ISO-10303-21/i.test(str))fail('请使用 STEP Part 21 文本格式')
   const products=[...new Set(Array.from(str.matchAll(/=\s*PRODUCT\s*\(\s*'([^']{1,100})'/gi),m=>m[1]))].slice(0,20)
   desc='产品标识 '+products.join('、')+'；单位声明 '+(str.match(/SI_UNIT\s*\([^)]*\.METRE\.\s*\)/i)?.[0]||'待核实')+'；实体 '+(str.match(/\bMANIFOLD_SOLID_BREP\s*\(/gi)||[]).length+'；曲面 ADVANCED_FACE '+(str.match(/ADVANCED_FACE\s*\(/gi)||[]).length+'；圆柱面 '+(str.match(/CYLINDRICAL_SURFACE\s*\(/gi)||[]).length+'。'
  }
  const pattern=isSTL?/vertex\s+([+.\deE-]+)\s+([+.\deE-]+)\s+([+.\deE-]+)/gi:/CARTESIAN_POINT\s*\(\s*'[^']*'\s*,\s*\(\s*([+.\deE-]+)\s*,\s*([+.\deE-]+)\s*,\s*([+.\deE-]+)\s*\)/gi
  for(const m of str.matchAll(pattern))point(+m[1],+m[2],+m[3])
 }
 if(!count||isSTL&&count%3)fail('没有识别到完整三维点数据')
 const dims=max.map((x,i)=>+(x-min[i]).toFixed(5)).join(' × ')
 return isSTL?'STL 三角面 '+count/3+'；XYZ 轴对齐包围盒 '+dims+'（原坐标单位，STL 未指定单位，请确认）。':desc+'三维定义点 '+count+'；定义点跨度 '+dims+'（可能包含参考点、不同坐标系和曲线控制点，不能当作零件尺寸，未解析装配变换或拓扑）。'
}
async function parseFiles(selected){
 const budget={left:48*MB},results=[]
 if(selected.length>10||selected.reduce((n,f)=>n+f.size,0)>24*MB)fail('每批最多 10 个文件，合计不超过 24 MB')
 async function parse(name,read,inside=false){
  const ext=name.split('.').pop().toLowerCase()
  try{
   if(ext==='zip'&&inside)fail('不展开嵌套 ZIP')
   if(!'zip doc docx pdf stp step stl txt csv md'.split(' ').includes(ext))fail('暂不支持此格式')
   const b=await read()
   if(ext==='zip'){
    const items=archive(b,budget)
    if(items.length>20||!items.length)fail('每个 ZIP 需包含 1 至 20 项')
    for(const item of items)await parse(name+'/'+item.name,item.read,true)
    return
   }
   const content=(ext==='docx'?await word(b,budget):ext==='doc'?binaryWord(b):ext==='pdf'?await pdfText(b):['step','stp','stl'].includes(ext)?geometry(b,ext==='stl'):utf.decode(b)).trim()
   if(!content)fail('未读到文字，扫描件请先 OCR')
   results.push({name,content:content.slice(0,24000),cut:content.length>24000})
  }catch(e){results.push({name,error:e.message.slice(0,120)||'解析失败'})}
 }
 for(const f of selected)await parse(f.name,async()=>new Uint8Array(await f.arrayBuffer()))
 return results
}
let originals=[]
let extracts=[],parsing=false
function clearAttachments(){sourceFiles=[];scene=null;viewNote="";originals=[];files=[];extracts=[];if($('#upload'))$('#upload').value='';if($('#files'))$('#files').innerHTML=''}
function previewAttachments(){
 modal('附件内容预览', '<p class="muted">勾选仅影响本地分析，整批原件随工单留档。PDF 最多前 40 页，仅提取文字层。</p>'+extracts.map((item,i)=>'<div class="list">'+(item.error?esc(item.name)+' · '+esc(item.error):'<label><input type="checkbox" '+(item.use?'checked':'')+' onchange="extracts['+i+'].use=this.checked"> '+esc(item.name)+(item.cut?' · 已截取':'')+'</label><textarea oninput="extracts['+i+'].content=this.value">'+esc(item.content)+'</textarea>')+'</div>').join('')+pri('完成预览','syncFiles();dlg.close()'))
 dlg.onclose=()=>{syncFiles();dlg.onclose=null}
}
function syncFiles(){
 files=extracts.filter(x=>x.use&&x.content.trim()).map(x=>x.name)
 if($('#files'))$('#files').innerHTML=extracts.length?btn('附件 '+files.length+' / '+extracts.length+' · 预览','previewAttachments()')+btn('移除','clearAttachments()'):''
 showPending()
}
async function attach(el){
 if(waiting||parsing||filing)return
 let list=Array.from(el.files)
 if(!list.length)return
 if(sourceFiles.length){el.value='';return toast('请先发送、仅留档或移除本批文件，再添加下一批')}
 if(list.reduce((n,f)=>n+f.size,0)>100*MB)return toast('每批最多 100 MiB，请分批添加')
 clearAttachments()
 sourceFiles=list
 const localOnly=msg=>{
  files=sourceFiles.map(x=>x.name)
  $('#files').innerHTML='<p>'+esc(msg)+'</p>'+btn('移除','clearAttachments()')
  showPending()
 }
 const cad=list.filter(isCAD)
 if(cad.length===1&&cad[0].size<=24*MB&&cad[0].size){
  const docs=cloud?list.filter(canReadFile):[]
  if(docs.length<10&&docs.every(f=>f.size)&&docs.reduce((n,f)=>n+f.size,0)<24*MB)return openModel([...cad,...docs],el)
 }
 if(cloud){
  list=list.filter(canReadFile)
  if(!list.length||list.length>10||list.reduce((n,f)=>n+f.size,0)>24*MB||list.some(f=>!f.size)){
   localOnly('本批仅留档，可同时发送文字。AI 每轮可分析一个模型，或最多 10 份合计 24 MiB 的文档和图片。')
   return
  }
  originals=list;files=list.map(x=>x.name)
  $('#files').innerHTML=files.map(esc).join(' · ')+btn('移除','clearAttachments()')+'<p>点击发送只将上方列出的原件上传到 DeepSeek。仅限允许外发的资料，本轮结束后请求删除。文档按每份 1.5 元上限计入本地预算，实际费用见官方账单。</p>'
  showPending()
  if(attachmentIssue())await checkAttachments()
  return
 }
 parsing=true;$('#files').textContent='正在本机解析…'
 try{
  const items=await parseFiles(list)
  if(el!==$('#upload'))return
  let left=24000
  for(const x of items)if(x.content){
   x.use=left>0
   if(x.use&&x.content.length>left){x.cut=true;x.content=x.content.slice(0,left)}
   if(x.use)left-=x.content.length
  }
  extracts=items;syncFiles();previewAttachments()
 }catch(e){localOnly(e.message+" · 可直接留档")}finally{parsing=false}
}
