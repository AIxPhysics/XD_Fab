const {chromium}=require('playwright'),assert=require('node:assert/strict'),{create}=require('../03_平台源码/server.cjs'),{once}=require('node:events')
;(async()=>{
 const files=[],deleted=[]
 let sent
 const srv=create({file:':memory:',env:{DEEPSEEK_API_KEY:'mock'},transport:async(url,req)=>{
  if(req.method==='DELETE'){deleted.push(url);return Response.json({deleted:true})}
  if(url.endsWith('/files')){
   const f=req.body.get('file')
   files.push([f.name,Buffer.from(await f.arrayBuffer()).toString('base64')])
   return Response.json({id:'file-api-test'+files.length})
  }
  sent=JSON.parse(req.body).messages[1].content
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reply:'已读取测试资料',draft:{title:'测试',kind:'3D 打印',qty:'3',due:'',material:'PLA',info:'夹具'},steps:['0-0']})}}],usage:{prompt_tokens:1000,completion_tokens:80}})
 }})
 srv.listen(0,'127.0.0.1');await once(srv,'listening')
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const offline of [true,false]){
 const p=await browser.newPage({viewport:{width:1360,height:960}});p.setDefaultTimeout(7000)
 p.on('pageerror',e=>console.error(e.message.slice(0,100)))
 if(offline)await p.context().setOffline(true)
 await p.goto(offline?require('url').pathToFileURL(require('path').resolve('仙电造物-离线审阅.html')).href:'http://127.0.0.1:'+srv.address().port)
 if(!offline){await p.getByText('本地规则 · 切换 AI').click();await p.getByText('启用 DeepSeek').click()}
 await p.setInputFiles('#upload',__dirname+'/rounded-cube.step')
 await p.waitForSelector('dialog[open]')
 console.log((await p.innerText('dialog')).slice(0,110))
 assert.equal(await p.locator('#shots img').count(),7)
 await p.mouse.move(350,280);await p.mouse.down();await p.mouse.move(395,300);await p.mouse.up()
 await p.selectOption('#cutAxis',{index:1})
 await p.click('text=保存当前视角')
 await p.locator('#shots input').nth(1).uncheck()
 if(offline)await p.screenshot({path:__dirname+'/model.jpg'})
 const expected=await p.evaluate(()=>scene.shots.filter(s=>s.checked).map(s=>s.url.split(',')[1]))
 await p.getByText(offline?'完成预览':'加入分析').click()
 assert.equal(files.length,0)
 if(!offline){
 await p.route('**/api/status',async route=>{
  const response=await route.fetch(),state=await response.json()
  delete state.originals
  await route.fulfill({json:state})
 })
 await p.click('.compose .primary')
 await p.getByText(/已使用 DeepSeek Flash，但本地服务版本过旧/).first().waitFor()
 assert.equal(files.length,0)
 await p.unroute('**/api/status')
 await p.getByText('重新检测',{exact:true}).click()
 await p.waitForSelector('dialog[open]',{state:'hidden'})
 assert.equal(files.length,0)
 assert.equal(await p.evaluate(()=>originals.length),7)
 await p.click('.compose .primary')
 await p.getByText('已读取测试资料').waitFor()
 assert.equal(files.length,7);assert.equal(deleted.length,7)
 assert(files.every(([name,data],i)=>name.endsWith('.png')&&data===expected[i]))
 assert(sent.at(-1).text.includes('剖切'))
 const fs=require('node:fs')
 const test=(v)=>({name:'补充.zip',mimeType:'application/zip',buffer:Buffer.from(v)})
 await p.setInputFiles('#upload',test('one'))
 await p.getByText('仅留档，不发 AI').click()
 await p.getByText('工单资料 · 2 份').waitFor()
 await p.getByText('预览推荐工艺表').click()
 await p.getByText('确认工艺并送审').click()
 await p.waitForURL('**/#task/*')
 await p.setInputFiles('#extraFiles',test('two'))
 await p.getByText('工单资料 · 3 份').waitFor()
 await p.getByText('模拟审核').click()
 await p.waitForURL('**/#admin/*')
 await p.reload()
 await p.getByText('工单资料 · 3 份').waitFor()
 await p.locator('.materials').getByText('预览').click()
 await p.waitForSelector('#modelview')
 await p.getByText('关闭预览').click()
 const [dl]=await Promise.all([p.waitForEvent('download'),p.getByText('打包下载').click()])
 const zip=await require('jszip').loadAsync(fs.readFileSync(await dl.path()),{checkCRC32:true})
 assert.deepEqual(await zip.file('1_rounded-cube.step').async('nodebuffer'),fs.readFileSync(__dirname+'/rounded-cube.step'))
 assert.equal(await zip.file('2_补充.zip').async('string'),'one')
 assert.equal(await zip.file('3_补充.zip').async('string'),'two')
 assert.equal(files.length,7)
 }else{
 await p.locator('#files').getByText('移除').click()
 const bin=Buffer.alloc(134);bin.writeUInt32LE(1,80);bin.writeFloatLE(7,108);bin.writeFloatLE(3,124)
 for(const buffer of [bin,Buffer.from('solid test\nvertex 0 0 0\nvertex 7 0 0\nvertex 0 3 0\nendsolid')]){
 await p.setInputFiles('#upload',{name:'test.stl',mimeType:'model/stl',buffer})
 await p.waitForSelector('#modelview')
 assert.deepEqual(await p.evaluate(()=>scene.mesh.dims),[7,3,0])
 await p.keyboard.press('Escape')
 await p.locator('#files').getByText('移除').click()
 }
 }
 await p.close()
 }
 console.log('PASS')
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
