const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'../03_平台源码')
function read(name,enc='utf8'){return fs.readFileSync(path.join(base,name),enc)}
const review=`<script>
window.reviewMode=true
function exportOpinions(){
 const list=db.feedback.map(f=>[f.time,f.owner||'匿名',f.type,f.rating,f.body].filter(Boolean).join(' · '))
 if(!list.length)return toast('请先提交反馈')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\\ufeff'+list.join('\\r\\n\\r\\n')],{type:'text/plain;charset=utf-8'}))
 a.download='仙电造物-审阅意见.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
</script>`
const worker='const occtBytes="'+read('occt/occt-import-js.wasm','base64')+'";\n'+read('occt/occt-import-js.js')+'\n'
const licenses=['license.occt-import-js.txt','license.occt.txt'].map(f=>read('occt/'+f)).join('\n')
if(process.argv.includes('--pages')){
 const out=path.resolve(base,'../.pages')
 fs.mkdirSync(out,{recursive:true})
 const write=(file,data)=>fs.writeFileSync(path.join(out,file),data)
 const page=read('template.html')
  .replace('<title>','<title>在线演示 · ')
  .replace('<body>',()=>'<body>'+review)
  .replace('<script src="ai.js">','<script src="materials.js"></script><script src="model.js"></script><script src="ai.js">')
  .replace('</body>','<script src="examples.js"></script></body>')
 write('.nojekyll','')
 const images=[]
 for(const name of ['style.css','studio.css','catalog.js','workflow.js','community.js','pdf-bundle.js','attachments.js','materials.js','ai.js','app.js','electronics.png','fabrication.png','magnetism.png','processes.png','stories.png']){
  if(name.endsWith('.png'))images.push(require('sharp')(path.join(base,name)).webp({quality:85}).toFile(path.join(out,name.replace('.png','.webp'))))
  else write(name,read(name).replaceAll('离线审阅','在线模拟').replaceAll('离线预览','本地预览').replaceAll('本地原型 v0.9','在线模拟 v0.9').replace(/url\((hero|grid)\.png\)/g,'none'))
 }
 write('examples.js',fs.readFileSync(path.join(__dirname,'examples.js')))
 const binary=require('node:zlib').gzipSync(worker,{level:9})
 const size=Math.ceil(binary.length/8)
 for(let i=0;i<8;i++)write('step-'+i+'.bin',binary.subarray(i*size,(i+1)*size))
 write('licenses.txt','occt-import-js 0.0.23 https://github.com/kovacsv/occt-import-js\n'+licenses)
 write('model.js','const workerSource='+JSON.stringify(read('model-worker.js'))+';let occtSource;\n'+read('model.js').replace('   url=URL.createObjectURL',`   if(step&&!occtSource){
    let done=0
    const info=document.querySelector('#files')
    const parts=await Promise.all(Array.from({length:8},async(_,i)=>{
     for(let k=0;k<3;k++)try{
      const r=await fetch('step-'+i+'.bin',{signal:AbortSignal.timeout(35000)})
      if(!r.ok)throw Error()
      const data=await r.arrayBuffer()
      done++
      if(info&&parsing)info.textContent='加载三维组件 '+done+' / 8 · 模型在本机解析'
      return data
     }catch{if(k===2)throw Error('三维组件下载中断，请检查网络后重试')}
    }))
    occtSource=await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).text()
   }
   url=URL.createObjectURL`))
 const inline=name=>fs.readFileSync(path.join(out,name),'utf8')
 const html=page.replace(/<link rel="stylesheet" href="(\w+\.css)">/g,(_,name)=>'<style>'+inline(name).replace(/url\((\w+)\.png\)/g,'url($1.webp)')+'</style>')
  .replace('<script src="pdf-bundle.js"></script>','')
  .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,name)=>'<script>'+inline(name).replace('async function pdfText(b){',`async function pdfText(b){
 if(typeof pdfCode==='undefined')await new Promise((ok,fail)=>{
  const script=document.createElement('script')
  script.src='pdf-bundle.js';script.onload=ok;script.onerror=()=>fail(Error('无法加载 PDF 组件'))
  document.head.appendChild(script)
 })
 `).replace(/<\/script/gi,'<\\/script')+'</script>')
 Promise.all(images).then(()=>write('index.html',html)).catch(e=>{console.error(e);process.exitCode=1})
 return
}
const modelScripts=read('materials.js')+'\n'+'const workerSource='+JSON.stringify(read('model-worker.js'))+';const occtSource='+JSON.stringify(worker)+';\n'+read('model.js')+'\n/* occt-import-js 0.0.23 https://github.com/kovacsv/occt-import-js\n'+licenses.replaceAll('*/','* /')+'\n*/'
const source=read('template.html').replace('<script src="ai.js">',()=>'<script>'+modelScripts.replace(/<\/script/gi,'<\\/script')+'</script><script src="ai.js">')
const web=source.replace(/<script src="(pdf-bundle|attachments).js"><\/script>/g,(_,f)=>'<script>'+read(f+'.js')+'</script>')
fs.writeFileSync(path.join(base,'index.html'),web)
const html=source.replace('<title>','<title>离线审阅 · ').replace('<body>', '<body>'+review)
.replace(/<link rel="stylesheet" href="(style|studio).css">/g,(_,id)=>'<style>'+read(id+'.css').replace(/url\(([a-z]+\.png)\)/g,(all,file)=>['hero.png','grid.png'].includes(file)?'none':'url(data:image/png;base64,'+read(file,'base64')+')')+'</style>')
.replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
if(/<script src=|<link rel="stylesheet"|sk-[A-Za-z0-9]{24}/.test(html))throw Error('Review build check failed')
fs.writeFileSync(path.resolve(__dirname,'../仙电造物-离线审阅.html'),html)
