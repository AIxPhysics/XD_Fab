// Cloud calls are opt-in for each page session.
const localServer=location.protocol==='http:'&&location.hostname==='127.0.0.1'
let aiState=null,cloud=false,waiting=false
async function refreshAI(){
 if(!localServer)return
 try{
  const r=await fetch('/api/status',{cache:'no-store'})
  if(!r.ok)throw Error()
  aiState=await r.json()
 }catch{aiState=null}
 updateAI()
}
function aiLabel(){
 if(waiting)return '正在整理工艺…'
 if(cloud)return 'DeepSeek · 在线模式'
 return aiState?.configured?'本地规则 · 切换 AI':localServer?'DeepSeek · 待配置':'本地规则 · 接入 AI'
}
function updateAI(){
 document.querySelectorAll('.aiLabel').forEach(el=>el.textContent=aiLabel())
}
function aiDetails(){
 const a=aiState
 modal('AI 模式与用量',`<p>${localServer?(a?esc(a.model)+'　'+tag(a.configured?'密钥已加载，调用时验证':'未设置密钥'):'无法连接本地服务'):'当前由本地文件打开，只使用本地规则。'}</p>
 ${a?`<div class="panel"><small>${a.period} · 北京时间 · 按高峰价估算</small><h2>¥ ${a.amount.toFixed(4)} / ${a.limit}</h2><div class="meter" style="width:${Math.min(100,100*a.amount/(a.limit||1))}%"></div>${a.calls} 次请求 · ${a.pending} 笔预留<br>输入 ${a.input} / 输出 ${a.output} tokens</div>`:''}
 ${a?.configured?'':'<p>在 DeepSeek 开放平台创建密钥，双击项目根目录的「启动仙电造物.cmd」，按提示粘贴密钥。已启动时先在旧窗口按 Ctrl+C。</p><p><a class="blue" href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener noreferrer">打开官方密钥页面 ↗</a></p>'}
 <p class="muted">在线模式会将本轮文字、最近八条对话、需求单文字（可能含文件名）、工艺目录和设备状态发往 DeepSeek。请仅使用非敏感示例，勿填写密钥或保密资料。不上传文件内容。费用仅统计本机服务，实际以官方账单为准。</p>
 <div class="row">${btn('使用本地规则','toggleAI(false)')}${a?.configured?pri('启用 DeepSeek','toggleAI(true)'):''}</div>`)
}
function toggleAI(enabled){
 if(waiting)return toast('请等当前请求结束')
 cloud=enabled;dlg.close();updateAI()
 const hint=$('#aiHint')
 if(hint)hint.textContent=aiHint()
}
function aiHint(){return cloud?'DeepSeek 在线 · 仅提交非敏感文字，附件不上传。':'本地规则演示，仅识别常见关键词和文件名，不读取文件内容。'}
function fingerprint(d){return JSON.stringify(['kind','title','material','qty','due','info','preferred'].map(k=>d[k]||''))}
async function send(){
 if(waiting)return toast('正在处理上一条消息')
 if(!cloud){
  if(page==='chat'&&current())delete current().suggestion
  return offlineSend()
 }
 const input=$('#prompt'),message=input.value.trim()
 if(!message)return toast('请描述需求，在线模式不读取附件')
 if(files.length)return toast('在线模式暂不支持附件，请移除文件或改用本地规则')
 const onChat=page==='chat',original=onChat?current():null
 const c=original?.task?null:original
 const draft=c?.draft||{}
 const payload={input:message,draft,status:db.status,history:(c?.log||[]).map((text,i)=>({role:i%2?'user':'assistant',text})).slice(-8)}
 const before=fingerprint(draft),owner=db.user,where=page
 waiting=true;updateAI();input.disabled=true
 try{
  const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
  const result=await res.json()
  if(!res.ok)throw new Error(result.error)
  aiState=result.status
  if(owner!==db.user||page!==where||input!==$('#prompt')||before!==fingerprint(draft)){
    return toast('页面或草稿已变更，本次结果未覆盖当前内容')
  }
  const active=c||newChat()
  if(!active.log.length)active.log.push('已收到需求，以下是 DeepSeek 的建议。')
  active.log.push(message,result.reply)
  for(const [k,v] of Object.entries(result.draft))if(v||!active.draft[k])active.draft[k]=v
  active.draft.title=active.draft.title||message.slice(0,40)
  active.suggestion={model:aiState.model,steps:result.steps,fingerprint:fingerprint(active.draft)}
  save();go('chat')
 }catch(e){
  const reason=e instanceof TypeError?'本地 AI 服务连接失败':e.message
  toast(reason+'。输入已保留。')
  await refreshAI()
 }finally{waiting=false;input.disabled=false;updateAI()}
}
refreshAI()

