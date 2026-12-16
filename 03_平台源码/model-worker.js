// Dedicated worker; OCCT source is prepended at build time. Never load a remote resource.
self.onmessage=async({data:{buffer,step}})=>{
 try{
  const bytes=new Uint8Array(buffer),limit=900000
  let xyz,parts=1
  if(step){
   const engine=await occtimportjs({wasmBinary:Uint8Array.from(atob(occtBytes),x=>x.charCodeAt(0))})
   const result=engine.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.0006,angularDeflection:0.4})
   if(!result.success||!result.meshes.length)throw Error('STEP 未生成曲面，请检查是否为有效实体或曲面文件。')
   const meshes=result.meshes
   parts=meshes.length
   const length=meshes.reduce((n,m)=>n+m.index.array.length*3,0)
   if(length>limit*9)throw Error('三角面超过 90 万，请先简化模型。')
   xyz=new Float32Array(length)
   let k=0
   for(const m of meshes){
    const a=m.attributes.position.array
    for(const i of m.index.array){
     xyz[k++]=a[i*3];xyz[k++]=a[i*3+1];xyz[k++]=a[i*3+2]
    }
   }
  }else{
   const dv=new DataView(buffer),n=bytes.length>=84?dv.getUint32(80,true):0
   if(n&&bytes.length===84+n*50){
    xyz=new Float32Array(9*n)
    for(let i=0;i<n;i++)for(let j=0;j<9;j++)xyz[i*9+j]=dv.getFloat32(96+i*50+j*4,true)
   }else{
    const a=[]
    for(const m of new TextDecoder().decode(bytes).matchAll(/\bvertex\s+([+.\deE-]+)\s+([+.\deE-]+)\s+([+.\deE-]+)/gi)){
     a.push(+m[1],+m[2],+m[3])
     if(a.length>limit*9)throw Error('三角面过多')
    }
    xyz=new Float32Array(a)
   }
  }
  if(!xyz.length||xyz.length%9)throw Error('模型没有完整三角面')
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x)
  for(let i=0;i<xyz.length;i++){
   const j=i%3,x=xyz[i]
   if(!Number.isFinite(x))throw Error('坐标无效')
   lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)
  }
  const dims=hi.map((v,i)=>v-lo[i]),diam=Math.hypot(...dims)
  if(!diam)throw Error('模型为空')
  for(let i=0;i<xyz.length;i++)xyz[i]=(xyz[i]-(hi[i%3]+lo[i%3])/2)/diam
  postMessage({xyz,dims,diam,step,parts},[xyz.buffer])
 }catch(e){postMessage({error:e.message||'无法读取模型'})}
}
