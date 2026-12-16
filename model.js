const workerSource="// Dedicated worker; OCCT source is prepended at build time. Never load a remote resource.\nself.onmessage=async({data:{buffer,step}})=>{\n try{\n  const bytes=new Uint8Array(buffer),limit=900000\n  let xyz,parts=1\n  if(step){\n   const engine=await occtimportjs({wasmBinary:Uint8Array.from(atob(occtBytes),x=>x.charCodeAt(0))})\n   const result=engine.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.0006,angularDeflection:0.4})\n   if(!result.success||!result.meshes.length)throw Error('STEP 未生成曲面，请检查是否为有效实体或曲面文件。')\n   const meshes=result.meshes\n   parts=meshes.length\n   const length=meshes.reduce((n,m)=>n+m.index.array.length*3,0)\n   if(length>limit*9)throw Error('三角面超过 90 万，请先简化模型。')\n   xyz=new Float32Array(length)\n   let k=0\n   for(const m of meshes){\n    const a=m.attributes.position.array\n    for(const i of m.index.array){\n     xyz[k++]=a[i*3];xyz[k++]=a[i*3+1];xyz[k++]=a[i*3+2]\n    }\n   }\n  }else{\n   const dv=new DataView(buffer),n=bytes.length>=84?dv.getUint32(80,true):0\n   if(n&&bytes.length===84+n*50){\n    xyz=new Float32Array(9*n)\n    for(let i=0;i<n;i++)for(let j=0;j<9;j++)xyz[i*9+j]=dv.getFloat32(96+i*50+j*4,true)\n   }else{\n    const a=[]\n    for(const m of new TextDecoder().decode(bytes).matchAll(/\\bvertex\\s+([+.\\deE-]+)\\s+([+.\\deE-]+)\\s+([+.\\deE-]+)/gi)){\n     a.push(+m[1],+m[2],+m[3])\n     if(a.length>limit*9)throw Error('三角面过多')\n    }\n    xyz=new Float32Array(a)\n   }\n  }\n  if(!xyz.length||xyz.length%9)throw Error('模型没有完整三角面')\n  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x)\n  for(let i=0;i<xyz.length;i++){\n   const j=i%3,x=xyz[i]\n   if(!Number.isFinite(x))throw Error('坐标无效')\n   lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)\n  }\n  const dims=hi.map((v,i)=>v-lo[i]),diam=Math.hypot(...dims)\n  if(!diam)throw Error('模型为空')\n  for(let i=0;i<xyz.length;i++)xyz[i]=(xyz[i]-(hi[i%3]+lo[i%3])/2)/diam\n  postMessage({xyz,dims,diam,step,parts},[xyz.buffer])\n }catch(e){postMessage({error:e.message||'无法读取模型'})}\n}\r\n";let occtSource;
// Orthographic projection, per-pixel Z buffer, optional axis section and depth outlines.
const views3D=[['等轴测',45,35.264],['正视',0,0],['右视',90,0],['俯视',0,90],['后视',180,0],['左视',-90,0],['仰视',0,-90]]
let scene=null,viewNote=''
function meshFromFile(file){
 return new Promise(async(resolve,reject)=>{
  let worker,url,timer
  const finish=(mesh,err)=>{
   clearTimeout(timer);worker?.terminate();if(url)URL.revokeObjectURL(url)
   if(err)reject(Error(err));else resolve(mesh)
  }
  try{
   const step=/\.ste?p$/i.test(file.name),buffer=await file.arrayBuffer()
   if(step&&!occtSource){
    const r=await fetch('occt.txt')
    if(!r.ok)throw Error('三维组件加载失败，请刷新重试')
    occtSource=await r.text()
   }
   url=URL.createObjectURL(new Blob([step?occtSource:'',workerSource],{type:'text/javascript'}))
   worker=new Worker(url)
   timer=setTimeout(()=>finish(null,'解析超过 90 秒，请拆分装配体'),90000)
   worker.onerror=()=>finish(null,'解析失败，模型可能过大或浏览器不支持 WebAssembly')
   worker.onmessage=e=>finish(e.data,e.data.error)
   worker.postMessage({buffer,step},[buffer])
  }catch(e){finish(null,e.message)}
 })
}
function renderMesh(mesh,cam,W,H,caption=''){
 const {xyz,dims,diam}=mesh
 const az=cam.a*Math.PI/180,el=cam.e*Math.PI/180
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el)
 const scale=.93*cam.zoom*Math.min(W,H)
 const axis=cam.axis,cut=axis<0?0:(cam.slice/100-.5)*dims[axis]/diam
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(W,H),rgba=pixels.data
 const depth=new Float32Array(W*H).fill(-2),shade=new Uint8Array(W*H)
 const x=[],y=[],z=[],v=[]
 let visible=false
 for(let i=0;i<xyz.length;i+=9){
  for(let j=0;j<3;j++){
   const k=i+j*3,X=xyz[k],Y=xyz[k+1],Z=xyz[k+2],back=sa*X-ca*Y
   x[j]=W*(.5+cam.x)+scale*(ca*X+sa*Y)
   y[j]=H*(.5+cam.y)+scale*(se*back-ce*Z)
   z[j]=ce*back+se*Z
   v[j]=axis<0?0:xyz[k+axis]
  }
  if(v[0]>cut&&v[1]>cut&&v[2]>cut)continue
  const ux=x[1]-x[0],uy=y[1]-y[0],uz=(z[1]-z[0])*scale
  const vx=x[2]-x[0],vy=y[2]-y[0],vz=(z[2]-z[0])*scale
  const det=ux*vy-uy*vx
  if(Math.abs(det)<1e-8)continue
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz
  const light=Math.sign(det)*(.42*nx+.6*ny+.67*det)/Math.hypot(nx,ny,det)
  const lum=Math.min(239,Math.max(65,139+95*light))
  const l=Math.max(0,Math.ceil(Math.min(...x))),r=Math.min(W-1,Math.floor(Math.max(...x)))
  const t=Math.max(0,Math.ceil(Math.min(...y))),b=Math.min(H-1,Math.floor(Math.max(...y)))
  for(let py=t;py<=b;py++)for(let px=l;px<=r;px++){
   const a=((px-x[0])*vy-(py-y[0])*vx)/det
   const h=((py-y[0])*ux-(px-x[0])*uy)/det
   if(a< -1e-7||h< -1e-7||a+h>1.0000001)continue
   if(axis>=0&&v[0]+a*(v[1]-v[0])+h*(v[2]-v[0])>cut)continue
   const D=z[0]+(a*uz+h*vz)/scale,p=py*W+px
   if(D>depth[p]){depth[p]=D;shade[p]=lum;visible=true}
  }
 }
 for(let p=0;p<depth.length;p++){
  const k=p*4,s=shade[p],edge=s&&(Math.abs(depth[p]-depth[p-1])>.012||Math.abs(depth[p]-depth[p-W])>.012||Math.abs(s-shade[p-1])>45||Math.abs(s-shade[p-W])>45)
  rgba[k]=!s?19:edge?54:s*.84;rgba[k+1]=!s?24:edge?73:s*.96;rgba[k+2]=!s?34:edge?91:s*1.08;rgba[k+3]=255
 }
 ctx.putImageData(pixels,0,0)
 if(caption){ctx.fillStyle='#0c1019dc';ctx.fillRect(0,H-40,W,40);ctx.fillStyle='#ffcc94';ctx.font='20px sans-serif';ctx.fillText(caption,18,H-13)}
 return {canvas,visible}
}
const camera3D=i=>({a:views3D[i][1],e:views3D[i][2],x:0,y:0,zoom:1,axis:-1,slice:50})
function capture3D(cam,name){
 const {canvas,visible}=renderMesh(scene.mesh,cam,960,820,name)
 return {name,cam:{...cam},url:canvas.toDataURL('image/png'),visible,checked:visible}
}
function modelPanel(){
 const m=scene,mesh=m.mesh
 const previous=m.shots.map(s=>({...s}))
 let confirmed=false
 modal('三维查看 · '+esc(m.file.name),`<div class="modelbox">
 <div class="bar"><span>${mesh.dims.map(x=>+x.toFixed(3)).join(' × ')} ${mesh.step?'mm':'原始单位（STL 未声明）'}</span><small>XYZ 网格包围盒估算 · ${mesh.parts} 组网格 · ${mesh.xyz.length/9} 面</small></div>
 <div class="modelgrid"><div>
 <canvas id="modelview" width="760" height="610"></canvas>
 <div class="row">${btn('−','zoom3D(.8)')}${btn('＋','zoom3D(1.25)')}${btn('复位','set3D(0)')}${btn('保存当前视角','snapshot3D()','blue')}</div>
 <small>拖动旋转 · 滚轮缩放 · Shift 拖动平移 · 点击右侧小图切换视角</small>
 <div class="row cut"><select id="cutAxis" aria-label="剖切方向" onchange="scene.cam.axis=this.selectedIndex-1;paint3D()"><option>不剖切</option><option>沿 X 剖切</option><option>沿 Y 剖切</option><option>沿 Z 剖切</option></select><input id="cutPos" type="range" min="1" max="99" aria-label="剖切位置" oninput="scene.cam.slice=+this.value;paint3D()"></div>
 <small>剖切隐藏正向一侧，不封口。保存当前视角后才会加入右侧列表。</small></div>
 <div id="shots"></div></div>
 <p class="muted">${m.readonly?'工单原件 · 仅在本机查看':cloud?'仅将勾选的 PNG 视图及同时选择的文档原件加入附件，点击发送后交给 DeepSeek。模型原件及其他未分析文件仅随工单留档。':'本地预览，不会调用 DeepSeek。可下载当前视图，或在联网版先启用 DeepSeek 再选模型。'}</p>
 <div class="bar">${btn('下载当前视图','download3D()')}<span id="count3D"></span>${m.readonly?pri('关闭预览','dlg.close()'):pri(cloud?'加入分析':'完成预览','apply3D()')}</div></div>`)
 dlg.classList.add('viewer')
 dlg.addEventListener('confirmed3d',()=>confirmed=true,{once:true})
 dlg.onclose=()=>{if(!confirmed)m.shots=previous;dlg.classList.remove('viewer');dlg.onclose=null}
 const cvs=$('#modelview')
 let drag=null
 cvs.onpointerdown=e=>{cvs.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 cvs.onpointerup=cvs.onpointercancel=()=>drag=null
 cvs.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1],c=m.cam
  drag=[e.clientX,e.clientY]
  if(e.shiftKey){c.x+=dx/cvs.clientWidth;c.y+=dy/cvs.clientHeight}
  else{c.a+=dx*.55;c.e=Math.max(-90,Math.min(90,c.e+dy*.55))}
  paint3D()
 }
 cvs.onwheel=e=>{e.preventDefault();zoom3D(e.deltaY<0?1.15:1/1.15)}
 shots3D();paint3D();dlg.scrollTop=0
}
function paint3D(){
 const c=scene.cam,cv=$('#modelview')
 $('#cutAxis').selectedIndex=c.axis+1;$('#cutPos').value=c.slice;$('#cutPos').disabled=c.axis<0
 const r=renderMesh(scene.mesh,c,cv.width,cv.height)
 cv.getContext('2d').drawImage(r.canvas,0,0)
}
function zoom3D(f){scene.cam.zoom=Math.max(.3,Math.min(10,scene.cam.zoom*f));paint3D()}
function set3D(i){scene.cam={...scene.shots[i].cam};paint3D()}
function shots3D(){
 $('#shots').innerHTML=scene.shots.map((s,i)=>`<div><img src="${s.url}" alt="${esc(s.name)}" onclick="set3D(${i})"><label><input type="checkbox" ${s.checked?'checked':''} ${s.visible?'':'disabled'} onchange="scene.shots[${i}].checked=this.checked;count3D()"> ${esc(s.name)}${s.visible?'':'（无可见面）'}</label>${i>=7?btn('移除','scene.shots.splice('+i+',1);shots3D()','blue'):''}</div>`).join('')
 count3D()
}
function count3D(){$('#count3D').textContent='已选 '+scene.shots.filter(s=>s.checked).length+' 张 · 附带文档 '+scene.docs.length+' 份'}
function angleLabel(){
 const c=scene.cam
 return '自选 '+Math.round(c.a)+'° / '+Math.round(c.e)+'°'+(c.axis>=0?' · '+'XYZ'[c.axis]+' 剖切 '+c.slice+'%':'')
}
function snapshot3D(){
 if(scene.shots.length>=15)return toast('请先移除部分自选视角')
 const s=capture3D(scene.cam,angleLabel())
 if(!s.visible)return toast('当前无可见面，请调整视角或剖切位置')
 scene.shots.push(s);shots3D();$('#shots').scrollTop=$('#shots').scrollHeight
}
function download3D(){
 const a=document.createElement('a')
 a.href=capture3D(scene.cam,angleLabel()).url;a.download='XD-FAB-view.png';a.click()
}
function apply3D(){
 const shots=scene.shots.filter(s=>s.checked)
 if(!shots.length||shots.length+scene.docs.length>10)return toast('至少选择一张视图，连同文档最多 10 项')
 const images=shots.map((s,i)=>new File([Uint8Array.from(atob(s.url.split(',')[1]),v=>v.charCodeAt(0))],'view-'+(i+1)+'.png',{type:'image/png'}))
 const batch=[...images,...scene.docs]
 if(batch.reduce((a,f)=>a+f.size,0)>24*MB)return toast('合计超过 24 MiB，请减少视图')
 originals=cloud?batch:[];files=[scene.file.name,...scene.docs.map(f=>f.name)]
 viewNote='附件前 '+images.length+' 张为同一模型的本地渲染图，依次为 '+shots.map(s=>s.name).join('、')+'。剖切未封口。请逐图结合可见特征分析形状、制造难点和建议工序，说明无法从图像确定的结构与尺寸。禁止假设已读取 CAD 原件。'
 $('#files').innerHTML=files.map(esc).join(' · ')+btn('查看与调整 '+shots.length+' 张视图','modelPanel()')+btn('移除','clearAttachments()')+'<p>'+(cloud?'发送时提交选中的视图和附带文档，不发送 CAD 源文件。':'仅本地查看')+'</p>'
 showPending()
 dlg.dispatchEvent(new Event('confirmed3d'))
 dlg.close()
}
async function openModel(list,el){
 const models=list.filter(f=>/\.(stl|step|stp)$/i.test(f.name))
 const docs=list.filter(f=>!models.includes(f))
 if(models.length!==1||models[0].size>24*MB||!models[0].size)return modal('三维查看','请一次选择一个不超过 24 MiB 的 STEP、STP 或 STL。')
 if(docs.length>9||docs.some(f=>!f.size)||docs.reduce((sum,f)=>sum+f.size,0)>=24*MB)return modal("附件超限","模型可附带最多 9 份非空文档，视图和文档合计不超过 24 MiB。")
 if(docs.length&&(!cloud||docs.some(f=>!/[.](pdf|docx?|pptx?|jpe?g|png|gif|webp|txt|csv|md|json|xlsx?)$/i.test(f.name))))return modal('三维查看','本地查看请单独选择模型。在线可同时附带支持的文档或图片。')
 parsing=true;$('#files').textContent='正在本机生成模型和视图…'
 try{
  const file=models[0],mesh=await meshFromFile(file)
  if(el!==$('#upload'))return
  scene={file,docs,mesh,cam:camera3D(0),shots:[]}
  scene.shots=views3D.map(([name],i)=>capture3D(camera3D(i),name))
  $('#files').innerHTML=btn('重新打开模型 · 尚未加入','modelPanel()')+btn('移除','clearAttachments()')
  showPending()
  modelPanel()
 }catch(e){if(el===$('#upload')){scene=null;files=sourceFiles.map(f=>f.name);$('#files').innerHTML=btn('移除','clearAttachments()');showPending();modal('模型读取失败',esc(e.message)+' · 仍可留档交给管理员')}}
 finally{parsing=false}
}
