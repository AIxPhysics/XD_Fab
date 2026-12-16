const {create}=require('../03_平台源码/server.cjs')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const sample={reply:'先做轮廓精铣，随后检查孔位。',draft:{kind:'CNC 机加工',title:'测试夹具',qty:'2',due:'下周',material:'铝合金',info:'夹具样件'},steps:['1-1','1-2']}
async function run(env,fn){
 const requests=[]
 const server=create({file:':memory:',env,transport:async(url,init)=>{
  const payload=JSON.parse(init.body)
  requests.push(payload)
  const {input}=JSON.parse(payload.messages[1].content)
  if(input==='timeout')throw Error('private string')
  if(input==='empty')return new Response('',{status:402})
  if(input==='badkey')return new Response('',{status:401})
  const data=input==='invalid'?{...sample,steps:['999']}:sample
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(data)}}],usage:{prompt_tokens:1200,completion_tokens:100}})
 }})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const host='http://127.0.0.1:'+server.address().port
 const post=(input,origin=host)=>fetch(host+'/api/chat',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({input})})
 const status=()=>fetch(host+'/api/status').then(r=>r.json())
 try{await fn({post,status,host,requests})}finally{server.close()}
}
async function tests(){
 const env={DEEPSEEK_API_KEY:'fake-test-only'}
 await run({},async({post,status})=>{assert.equal((await status()).configured,false);assert.equal((await post('abc')).status,503)})
 await run({...env,XD_BUDGET:'0.001'},async({post,requests})=>{assert.equal((await post('abc')).status,429);assert.equal(requests.length,0)})
 await run(env,async({post,status,host,requests})=>{
  assert.equal((await fetch(host+'/server.cjs')).status,404)
  assert.equal((await post('abc','https://example.com')).status,403)
  assert.equal((await post('badkey')).status,502)
  const data=await (await post('hello')).json()
  assert.deepEqual(data.steps,sample.steps)
  assert.equal(data.status.amount,0.0032)
  assert.equal(requests[1].model,'deepseek-flash')
  assert(!JSON.stringify(data).includes(env.DEEPSEEK_API_KEY))
  assert.match((await (await post('empty')).json()).error,/余额不足/)
  assert.equal((await post('invalid')).status,502)
  assert.equal((await post('timeout')).status,502)
  assert.equal((await status()).pending,1)
 })
 await run({...env,XD_MODEL:'deepseek-v4-pro'},async({post})=>assert.equal((await (await post('hi')).json()).status.amount,0.0135))
 if(process.argv.includes('--browser'))await run(env,async({host,requests})=>{
  const b=await require('playwright').chromium.launch({channel:'msedge'})
  try{
   const p=await b.newPage()
   p.setDefaultTimeout(4000)
   p.on('pageerror',e=>console.error(e.message))
   await p.goto(host)
   await p.getByText('本地规则 · 切换 AI').click()
   await p.getByText('启用 DeepSeek').click()
   await p.fill('#prompt','帮我做两个夹具')
   await p.press('#prompt','Enter')
   await p.getByText(sample.reply).waitFor()
   await p.fill('#prompt','确认采用铝合金')
   await p.press('#prompt','Enter')
   await p.waitForFunction(()=>document.querySelectorAll('.mine').length===2)
   assert(JSON.parse(requests[1].messages[1].content).history.some(m=>m[1]==='帮我做两个夹具'))
   await p.getByText('预览推荐工艺表').click()
   await p.getByText('deepseek-flash 推荐草案',{exact:false}).waitFor()
   assert.deepEqual(await p.evaluate(()=>edit.rows.map(r=>r.key)),sample.steps)
   await p.keyboard.press('Escape')
   await p.fill('#prompt','badkey')
   await p.press('#prompt','Enter')
   await p.getByText(/API Key 无效/).waitFor()
   assert.equal(await p.inputValue('#prompt'),'badkey')
  }finally{await b.close()}
 })
 console.log('PASS - AI gateway'+(process.argv.includes('--browser')?' and browser':'')) 
}
tests().catch(e=>{console.error(e);process.exitCode=1})
