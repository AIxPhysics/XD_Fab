const {chromium}=require('playwright'),assert=require('node:assert/strict'),zip=require('jszip'),{PDFDocument}=require('pdf-lib'),{create}=require('../03_平台源码/server.cjs'),{once}=require('node:events')
;(async()=>{
 const pdf=await PDFDocument.create()
 pdf.addPage().drawText('TEST-PDF-120')
 const z=new zip(),doc=new zip()
 doc.file('word/document.xml','<w:document xmlns:w="test"><w:p><w:r><w:t>黑色PLA夹具三件</w:t></w:r></w:p></w:document>')
 z.file('brief.docx',await doc.generateAsync({type:'nodebuffer',compression:'DEFLATE'}))
 z.file('a.pdf',await pdf.save())
 z.file('model.step',"ISO-10303-21;#1=CARTESIAN_POINT('',(1.,2.,3.));#2=CYLINDRICAL_SURFACE();")
 z.file('mesh.stl','solid test\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 2 0 0\nvertex 0 4 0\nendloop\nendfacet\nendsolid')
 const bin=Buffer.alloc(134);bin.writeUInt32LE(1,80);bin.writeFloatLE(7,108);bin.writeFloatLE(3,124);z.file('bin.stl',bin)
 const buffer=await z.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
 let sent,deleted=false,original=await z.file("a.pdf").async("nodebuffer")
 const srv=create({file:':memory:',env:{DEEPSEEK_API_KEY:'mock'},transport:async(url,req)=>{
  if(req.method==='DELETE'){deleted=true;return Response.json({deleted:true})}
  if(url.endsWith('/files')){
   assert.deepEqual([...req.body.keys()],['purpose','file'])
   assert.equal(req.body.get('purpose'),'rich_layout_recognition')
   assert.deepEqual(Buffer.from(await req.body.get('file').arrayBuffer()),original)
   return Response.json({id:'file-api-test'})
  }
  sent=JSON.parse(req.body).messages[1].content
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reply:'已读取测试资料',draft:{title:'测试',kind:'3D 打印',qty:'3',due:'',material:'PLA',info:'夹具'},steps:['0-0']})}}],usage:{prompt_tokens:1000,completion_tokens:80}})
 }})
 srv.listen(0,'127.0.0.1');await once(srv,'listening')
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const offline of [true,false]){
 const p=await browser.newPage();p.setDefaultTimeout(8000)
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 if(offline)await p.context().setOffline(true)
 await p.goto(offline?require('url').pathToFileURL(require('path').resolve('仙电造物-离线审阅.html')).href:'http://127.0.0.1:'+srv.address().port)
 if(!offline){await p.getByText('本地规则 · 切换 AI').click();await p.getByText('启用 DeepSeek').click()}
 await p.setInputFiles('#upload',{name:'test.zip',mimeType:'application/zip',buffer})
 if(offline)await p.waitForSelector('dialog[open]')
 if(offline){
 const items=await p.evaluate(()=>extracts);console.log(items)
 assert(items.every(x=>x.use));assert(items[1].content.includes('TEST-PDF-120'));assert(items[0].content.includes('夹具'))
 await p.locator('dialog input').last().uncheck()
 await p.getByText('完成预览').click()
 }else{
 await p.getByText('仅留档，不发 AI').waitFor()
 assert.equal(sent,undefined)
 await p.locator('#files').getByText('移除').click()
 await p.setInputFiles('#upload',[{name:'原件.pdf',mimeType:'application/pdf',buffer:original},{name:'工程.zip',mimeType:'application/zip',buffer}])
 await p.click('.compose .primary')
 await p.getByText('已读取测试资料').waitFor()
 assert.deepEqual(sent[0],{type:'file',file_id:'file-api-test'})
 assert(!sent[1].text.includes('TEST-PDF-120'))
 assert(deleted)
 assert.deepEqual(await p.evaluate(()=>current().materials.map(f=>[f.name,f.use])),[['原件.pdf','原件已交 AI'],['工程.zip','仅工单留档']])
 }
 if(offline){
 await p.click('.float');await p.fill('[name=body]','测试意见')
 await p.getByText('提交反馈').click();await p.click('.float')
 await Promise.all([p.waitForEvent('download'),p.getByText('导出已提交意见').click()])
 }
 await p.close()
 }
 console.log('PASS')
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
