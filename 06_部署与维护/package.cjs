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
const source=read('template.html')
const web=source.replace(/<script src="(pdf-bundle|attachments).js"><\/script>/g,(_,f)=>'<script>'+read(f+'.js')+'</script>')
fs.writeFileSync(path.join(base,'index.html'),web)
const html=source.replace('<title>','<title>离线审阅 · ').replace('<body>', '<body>'+review)
.replace(/<link rel="stylesheet" href="(style|studio).css">/g,(_,id)=>'<style>'+read(id+'.css').replace(/url\(([a-z]+\.png)\)/g,(all,file)=>['hero.png','grid.png'].includes(file)?'none':'url(data:image/png;base64,'+read(file,'base64')+')')+'</style>')
.replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
if(/<script src=|<link rel="stylesheet"|sk-[A-Za-z0-9]{24}/.test(html))throw Error('Review build check failed')
fs.writeFileSync(path.resolve(__dirname,'../仙电造物-离线审阅.html'),html)


