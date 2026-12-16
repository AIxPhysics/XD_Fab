const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base='https://aixphysics.github.io/XD_Fab/'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',...(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})})
 try{
 const p=await browser.newPage()
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>console.error(e.message.slice(0,150)))
 p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url().slice(0,95))})
 for(const [key,expected] of [['clear','推荐工艺草案'],['vague','安装空间'],['consult','BOM']]){
 const res=await p.goto(base+'?example='+key,{waitUntil:'domcontentloaded',timeout:50000})
 assert.equal(res.status(),200)
 const question=await p.inputValue('#prompt')
 assert(question.length>12)
 console.log(question)
 await p.click('.compose .primary')
 await p.locator('.log').getByText(expected,{exact:false}).first().waitFor()
 if(key==='clear'){
 await p.getByText('预览推荐工艺表').click()
 await p.getByText('确认工艺并送审').click()
 await p.waitForFunction(()=>location.hash.startsWith('#task/')).catch(async e=>{console.error(p.url(),(await p.innerText('body')).slice(-400));throw e})
 }
 }
 await p.goto(base,{waitUntil:"domcontentloaded",timeout:50000})
 await p.waitForSelector('#prompt')
 assert(await p.evaluate(()=>window.reviewMode&&!localServer))
 await p.setInputFiles('#upload',__dirname+'/rounded-cube.step')
 await p.waitForSelector('dialog[open]',{timeout:150000})
 if(!await p.locator('#modelview').count())throw Error(await p.innerText('dialog'))
 console.log('Pages PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
