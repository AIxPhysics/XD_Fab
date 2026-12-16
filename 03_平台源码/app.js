const $=s=>document.querySelector(s), main=$('main'), dlg=$('dialog')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const paths={up:'M12 20V4M5 11l7-7 7 7',next:'M3 12h18m-7-7 7 7-7 7',work:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',bell:'M3 18h18l-2-4V9a7 7 0 00-14 0v5zM10 21h4',plus:'M12 4v16M4 12h16',chat:'M21 12a9 9 0 11-17 4L3 21l5-1a9 9 0 0013-8M8 11h8M8 14h5',cube:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',star:'M10 3Q10 12 1 12Q10 12 10 21Q10 12 19 12Q10 12 10 3M19 2v6M16 5h6'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
const btn=(s,a,c='outline')=>`<button type="button" class="${c}" onclick="${a}">${s}</button>`, pri=(s,a)=>btn(s,a,'primary')
const tag=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`
const field=(label,key,v='',opts=null,attr='')=>`<label>${label}${Array.isArray(opts)?`<select name="${key}" ${attr}>${opts.map(x=>`<option ${v===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`:opts==='area'?`<textarea name="${key}" ${attr}>${esc(v)}</textarea>`:`<input name="${key}" value="${esc(v)}" ${attr}>`}</label>`
const form=(action,html,title='保存')=>`<form onsubmit="event.preventDefault();${action}(Object.fromEntries(new FormData(this)))">${html}<button class="primary">${title}</button></form>`
function modal(title,html){dlg.classList.remove('wide');dlg.innerHTML=`<div class="bar"><h3 style="margin:0">${title}</h3>${btn('✕','dlg.close()','')}</div>`+html;dlg.showModal()}
let timer
function toast(s){if(dlg.open){let e=dlg.querySelector('.notice')||dlg.appendChild(document.createElement('div'));e.className='notice';e.textContent=s;return}$('#toast').textContent=s;$('#toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('#toast').className='',2500)}
const key=window.reviewMode?'xdfab-review-v06':'xdfab-v0.2',now=()=>new Date().toLocaleString('zh-CN')
function seed(){
 const previous=window.reviewMode?null:JSON.parse(localStorage.getItem('xdfab-v0.1')||'null')
 const user=previous?.user||'陈同学'
 const tasks=['铝合金支架精铣与阳极氧化','3D 打印外壳与 PCB 焊接总装'].map((title,i)=>{
 const rows=recommend({title,kind:names[i?0:1]})
 return {id:301+i,title,kind:names[i?0:1],owner:user,qty:'1',info:'演示项目',material:i?'PLA':'铝合金',v:1,rows,step:i,status:i?'加工中':'工艺评估',history:['示例 · V1 工艺确认'],signs:i?Object.fromEntries(reviewers(rows).map(r=>[r,'示例'])):{},archive:[],messages:[],route:i?'内部':'待评估',quote:i?{changes:'演示订单'}:null,device:'示例设备',eta:'演示交期',cost:i?'120':''}
 })
 for(const t of previous?.tasks||[]){
 if(t.id>103)tasks.push({...t,legacy:true})
 }
 return {user,people:previous?.people||[{name:user,kind:'本课题组',role:'博士'}],invites:previous?.invites||['XDFAB'],status:ops.map(o=>o.key==='0-0'?'可用':'待验证'),notes:['会签与消息为本地模拟，工作台可选择角色。'],unread:true,feedback:previous?.feedback||[],chats:[],tasks,posts:[],reactions:{},stock:previous?.stock||[]}
}
let db=JSON.parse(localStorage.getItem(key)||'null')||seed(),page='',sub='',files=[],cid=0
while(db.status.length<ops.length)db.status.push('待验证')
if(!db.catalog3){
 const oldNames=['增材制造','减材加工','功能印刷','焊接与装联','微组装与封装','总装与集成','激光与裁切','表面与后处理','复合与贴合','织物电子','检验与测量']
 for(const {draft} of db.chats){
  const i=oldNames.indexOf(draft.kind)
  if(i>=0)draft.kind=names[i]
  if(draft.preferred==='3-3'){draft.preferred='13-0';draft.kind=names[13]}
 }
 const hand=ops.findIndex(o=>o.key==='13-0'),inspect=ops.findIndex(o=>o.key==='3-3')
 db.status[hand]=db.status[inspect];db.status[inspect]='待验证'
 db.catalog3=true
}
studies.forEach(p=>Object.assign(p,db.reactions[p.art]||{}))
function save(){localStorage.setItem(key,JSON.stringify(db))}
function notify(s){db.notes.unshift(now()+' · '+s);db.unread=true;save()}
function go(s){dlg.close();if(location.hash==='#'+s)render();else location.hash=s}
function safeHash(){try{return decodeURI(location.hash.slice(1))}catch{return 'home'}}
window.onhashchange=render
const navs={home:'首页',chat:'智能助手',cap:'制造能力',cases:'造物社区',tasks:'我的制造'}
function render(){
 clearAttachments()
 if($('#toast'))document.body.append($('#toast'));dlg.close();[page,sub]=safeHash().split('/');page=page||'home'
 $('header').innerHTML=`<div class="wrap bar"><a class="brand" href="#home">${logo}<div>仙电造物<small>XD FAB</small></div></a><nav>${Object.entries(navs).map(([k,v])=>`<a href="#${k}" class="${k===page?'on':''}">${v}</a>`).join('')}</nav><div class="row tools">${btn(icon('work')+'工作台',"go('admin')",'blue')}${btn(icon('bell')+'<span hidden>消息</span>',"go('notes')",db.unread?'bell':'')}${btn(esc(db.user[0]),'account()','avatar')}</div></div>`
 const view={home,chat,cap:()=>gallery(false),cases:()=>gallery(true),tasks,task:detail,admin,notes,feedback:()=>feedbackList(false)}
 main.innerHTML=(Object.hasOwn(view,page)?view[page]:home)()+`<footer class="wrap bar"><span>仙电造物　/　XD FAB　·　本地原型 v0.9　·　账号与通知均为模拟</span>${btn('我的反馈',"go('feedback')",'blue')}</footer>${btn(icon('chat')+'反馈','feedback()','float')}`
 window.scrollTo(0,0);if($('.log'))$('.log').scrollTop=999999
}
const section=(title,body,act='')=>`<div class="wrap section"><div class="bar"><h2>${title}</h2>${act}</div>${body}</div>`
function compose(){return `<div class="compose"><textarea id="prompt" placeholder="描述制造需求，或添加图纸和文档…" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();send()}"></textarea><div id="files" class="muted"></div><div class="bar"><div class="row"><input hidden multiple type="file" accept="${acceptedFiles()}" id="upload" onchange="attach(this)">${btn(icon('plus')+'文件 / 3D 模型',"$('input#upload').click()",'')}${btn(icon('star')+'<span class="aiLabel">'+aiLabel()+'</span>','aiDetails()','blue')}</div>${pri(icon('up')+'<span hidden>发送</span>','send()')}</div></div>`}
function newChat(i=-1){let c={id:Date.now(),owner:db.user,log:[],draft:{kind:names[i]||'待评估',title:'',qty:'',material:'',info:'',due:''}};db.chats.unshift(c);cid=c.id;return c}
const current=()=>db.chats.find(c=>c.id===cid&&c.owner===db.user)
function demand(d){return field('需求名称','title',d.title,null,'required maxlength="80"')+field('制造方向','kind',d.kind,[...names,'待评估'])+'<div class="two">'+field('数量（件）','qty',d.qty,null,'type="number" min="1" placeholder="待定"')+field('材料 / 颜色','material',d.material)+'</div>'+field('期望交付','due',d.due)+field('描述与文件名','info',d.info,'area')}
function chat(){files=[];let mine=db.chats.filter(c=>c.owner===db.user),c=current()||mine[0]||newChat();cid=c.id
 return section('智能助手',`<div class="split"><div class="panel"><div class="bar">${btn('＋ 新对话','newChat();render()')}<select style="width:52%" onchange="cid=Number(this.value);render()">${db.chats.filter(x=>x.owner===db.user).map(x=>`<option value="${x.id}" ${x===c?'selected':''}>${esc(x.draft.title||'新对话')}</option>`).join('')}</select></div><div class="log"><div class="bubble">可以先聊想法，也可以直接提交明确的任务。<br><small><span id="aiHint">${aiHint()}</span></small></div>${c.log.map((x,i)=>i%2?'<div class="bubble mine">'+esc(x)+'</div>':'<div class="bubble">'+esc(x)+'</div>'+btn('评价回答',"feedback('AI 回答')",'blue')).join('')}</div>${compose()}</div><div class="panel"><h3>制造需求单</h3>${c.task?pri('查看已提交任务',"go('task/"+c.task+"')"):materialPanel(c,true)+form('submitTask',demand(c.draft)+'<small>下一步核对工序与推荐设备，确认后再送审。</small><hr>','预览推荐工艺表')}</div></div>`,tag('仅咨询也可以','green'))}
async function offlineSend(){
 let s=[$('#prompt').value.trim(),...files].filter(Boolean).join(' ');if(!s)return toast('请描述需求或选择文件')
 const batch=sourceFiles
 let records
 filing=true
 try{records=await storeMaterials(batch)}catch(e){return toast(e.message)}finally{filing=false}
 if(batch!==sourceFiles)return
 let c=page==='chat'?current():null;if(!c||c.task)c=newChat()
 c.materials=[...c.materials||[],...records]
 let d=c.draft;if(page==='chat'&&$('main form'))Object.assign(d,Object.fromEntries(new FormData($('main form'))));if(!c.log.length)c.log.push('已收到，以下为初步判断。')
 let i=[...inferGroups(s+' '+extracts.filter(x=>x.use).map(x=>x.content.slice(0,300)).join(' '))][0]??-1;if(i>=0&&d.kind==='待评估')d.kind=names[i];else if(/支架/.test(s)&&d.kind==='待评估')d.kind=names[0]
 d.title=d.title||s.slice(0,32);d.info+=(d.info?'\n':'')+s
 d.qty=s.match(/(\d+)\s*(?:个|件|套|份)/)?.[1]||d.qty
 d.material=s.match(/(?:黑色|白色|蓝色|红色)?\s*(?:PLA|ABS|树脂|PETG|铝合金|不锈钢)/i)?.[0]||d.material
 d.due=s.match(/(?:明天|后天|今天|本周.|\d+月\d+日)(?:下午|上午|晚上)?/)?.[0]||d.due
 i=names.indexOf(d.kind)
 let answer=/压力|抓握/.test(d.info)&&i<0?(/范围|牛顿|N|原理验证/.test(s)?'建议先明确安装空间和验收方法，比较外购传感片与定制试样。':'先区分接触检测与连续测力。目标量程是多少？不确定可以先做原理验证。'):i<0?'先说说它要实现什么功能、装在哪里？暂不确定加工方法也可以直接交给负责人。':plan(d)+(d.qty?' 请预览工艺表。':' 需要几件？未确定可直接提交。')
 if(/抓握|夹持|夹爪/.test(s)&&/力|压/.test(s)&&i<0&&!/牛顿|N|原理验证/.test(s))answer='可以先在夹爪内侧做一个测力样件。你需要读出具体的力值，还是只需比较抓得松紧？夹爪内侧有多大的安装空间？'
 if(/已有|已经有/.test(s)&&/PCB|裸板/i.test(s)&&/贴片|SMT/i.test(s)&&/准备|提供|需要哪些/.test(s))answer='已有裸板可以直接评估 SMT 贴片。请准备元件清单（BOM）、贴片坐标文件和装配图，标清极性与不贴装的位置。再说明板子数量、单面或双面贴装，以及元件由谁提供。只想咨询的话，到这里就可以了。'
 c.log.push(s,answer);save();go('chat')
}
function tasks(){return section('我的制造',list(db.tasks.filter(t=>t.owner===db.user)),pri('＋ 新需求',"go('chat')"))}
function list(arr,admin=false){return '<div class="panel">'+(arr.map(t=>`<div class="list bar"><div><small>XD-${t.id}　${esc(t.owner)}</small><br><b>${esc(t.title)}</b><br><small>${esc(t.kind)} · ${esc(t.qty||'待定')} 件 · 原件 ${t.materials?.length||0} 份 · 期望 ${esc(t.due||'待定')}</small></div><div class="row">${tag(t.status,t.status==='已完成'?'green':'')}${btn(admin?'处理':'详情',"go('"+(admin?'admin':'task')+"/"+t.id+"')")}</div></div>`).join('')||'暂无任务')+'</div>'}
const task=()=>db.tasks.find(t=>t.id===Number(sub))
function feedback(type='使用体验'){modal('意见反馈', (window.reviewMode?'<p>意见只保存在本机，填写后可导出文件自行回传。</p>'+btn('导出已提交意见','exportOpinions()'):'')+form('report',field('反馈类型','type',type,['使用体验','功能建议','AI 回答','制造服务','设备建议','其他'])+field('评价（可选）','rating','',['','非常满意','满意','一般','不满意'])+field('任何感受都可以告诉我们','body','','area','required maxlength="1500"')+'<label><input type="checkbox" name="anon"> 匿名反馈，不记录姓名或任务编号</label><small>演示数据仅保存在本机。匿名反馈可在提交后从管理端查看。</small><hr>','提交反馈'))}
function report(d){if(!d.body.trim())return;db.feedback.unshift({...d,owner:d.anon?null:db.user,time:now()});notify('收到新反馈 · '+d.type);dlg.close();render();toast('已保存。可从反馈入口导出意见')}
function feedbackList(ad){let items=db.feedback.map((f,i)=>!ad&&f.owner!==db.user?'':`<div class="list">${tag(f.type)}　${esc(f.owner||'匿名')} · ${f.time}　${esc(f.rating)}<p>${esc(f.body)}</p>${tag(f.status||'待处理')}　${esc(f.reply)} ${ad?btn('处理','reply('+i+')'):''}</div>`).join('')
 let html='<div class="panel">'+(items||'暂无'+(ad?'':'实名')+'反馈')+'</div>';return ad?html:section('我的实名反馈',html,pri('写反馈','feedback()'))}
function reply(i){let f=db.feedback[i];modal('处理反馈',form('respond','<input hidden name="id" value="'+i+'">'+field('进展','status',f.status,['处理中','已采纳','已解决'])+field(f.owner?'公开回复给提交者':'内部备注','reply',f.reply,'area')))}
function respond({id,...d}){Object.assign(db.feedback[id],d);if(db.feedback[id].owner)notify('反馈处理进度 · '+d.status);save();render()}
function notes(){db.unread=false;save();return section('消息中心','<div class="panel"><small>演示共用收件箱 · 仅站内记录，微信与邮件未接通</small>'+db.notes.map(s=>'<div class="list">'+esc(s)+'</div>').join('')+'</div>')}
function account(){modal('个人中心 · 本机模拟',`<p>当前成员　${esc(db.user)}</p><div class="row">${btn('AI 模式与用量','aiDetails()')}${btn('消息中心',"go('notes')")}${btn('我的反馈',"go('feedback')")}${btn('邀请码注册','register()')}</div><hr>`+form('login',field('模拟登录 · 选择成员','name',db.user,db.people.map(p=>p.name)),'切换成员')+'<hr><small>没有真实身份验证。请勿输入真实联系方式、密码或敏感资料。</small>')}
function login(d){db.user=d.name;cid=0;save();go('home')}
function register(){modal('加入仙电造物',form('join','<p class="muted">演示邀请码 XDFAB · 请填写虚构资料，仅保存昵称与身份。</p>'+field('邀请码','code','',null,'required')+field('姓名','name','',null,'required maxlength="20"')+field('是否属于本课题组？','group','是',['是','否'],'onchange="branch(this.value)"')+'<div id="branch"></div>'+field('手机','phone','',null,'required type="tel"')+field('邮箱','email','',null,'required type="email"')+'<p id="error" class="blue"></p>','注册并体验'));branch('是')}
function branch(v){$('#branch').innerHTML=v==='是'?field('身份','role','',['博士','硕士','本科生','博士后','教师','科研助理','其他'])+field('所属导师（学生填写）','teacher')+field('研究方向（选填）','area'):field('外部身份','role','',['校内其他师生','校外科研人员','企业用户','个人'],'onchange="external(this.value)"')+'<div id="ext"></div>';if(v==='否')external('校内其他师生')}
function external(v){$('#ext').innerHTML=({'校内其他师生':['学院','实验室 / 导师'],'校外科研人员':['学校或研究所','院系 / 职务'],'企业用户':['企业名称','部门 / 职务','所在城市'],'个人':['地区','使用目的']})[v].map((x,i)=>field(x,'info'+i,'',null,'required')).join('')}
function join(d){let name=d.name.trim();if(!db.invites.includes(d.code)||!name||db.people.some(p=>p.name===name))return $('#error').textContent='请检查邀请码，或更换重复昵称。';db.people.push({name,role:d.role,kind:d.group==='是'?'本课题组':'外部'});login({name})}
const panels=['工作概览','工艺会签','制造任务','外协加工','设备管理','反馈中心','用户管理','需求分析','代录需求','材料记录']
function admin(){if(task())return detail(true)
 let idx=panels.indexOf(sub);if(idx<0)idx=0
 let a=db.tasks,pending=a.filter(t=>!t.legacy&&!['已完成','加工中','待交付'].includes(t.status)),out=a.filter(t=>t.route?.includes('外协')),done=a.filter(t=>t.status==='已完成')
 let body=()=>{switch(idx){
 case 0:return '<div class="grid">'+[pending.length,a.length,out.length,done.length].map((x,i)=>'<div class="panel '+(i?'':'dark')+'">'+['待处理','全部任务','外协','已完成'][i]+'<b class="metric">'+x+'</b></div>').join('')+'</div><h3>优先处理</h3>'+list(pending,true)+btn('查看全部任务',"go('admin/制造任务')")
 case 1:return queue(a)
 case 2:return list(a,true)
 case 3:return list(out,true)
 case 4:return '<div class="panel">'+ops.map((c,i)=>'<div class="bar list"><b>'+c.device+'</b><select style="width:130px" onchange="db.status['+i+']=this.value;save();toast(\'已更新能力\')">'+['可用','待验证','规划采购','停机'].map(s=>'<option '+(s===db.status[i]?'selected':'')+'>'+s+'</option>').join('')+'</select></div>').join('')+'</div>'
 case 5:return feedbackList(true)
 case 6:return '<div class="panel">本地演示邀请码　'+db.invites.join('　')+btn('生成邀请码','invite()')+db.people.map(p=>'<div class="list">'+esc(p.name)+'　'+esc(p.kind)+'　'+esc(p.role)+'</div>').join('')+'</div>'
 case 8:return '<div class="panel">'+form('submitTask',field('需求人','owner',db.user,db.people.map(p=>p.name))+demand({}),'预览推荐工艺表')+'</div>'
 case 9:return '<div class="panel">'+form('material',field('材料名称','name','',null,'required')+field('余量 / 存放位置','stock','',null,'required'),'记录库存')+(db.stock||[]).map(x=>'<div class="list">'+esc(x.name)+'　'+esc(x.stock)+'</div>').join('')+'</div>'
 case 7:return '<div class="panel dark"><h3>制造需求分布 · 跨工艺重复计单，含示例任务</h3>'+[...names].map(k=>{let r=a.filter(t=>!t.legacy&&t.rows.some(row=>names[row.group]===k));return k+' · '+r.length+' 单　外协订单报价 ¥'+r.reduce((s,t)=>s+(t.route==='外协'?Number(t.cost||0):0),0).toFixed(2)+'<div class="meter" style="width:'+100*r.length/a.length+'%"></div>'}).join('')+'</div>'
 }}
 return section('管理工作台',`<div class="split desk"><aside>${panels.map((p,i)=>btn(p,"go('admin/"+p+"')",idx===i?'active':'')).join('')}</aside><div><h3>${panels[idx]}</h3>${body()}</div></div>`,btn('返回成员视角',"go('home')"))}
function material(d){db.stock=[d,...(db.stock||[]).filter(x=>x.name!==d.name)];save();render()}
function invite(){db.invites.push('XD'+Date.now().toString(36).slice(-6).toUpperCase());save();render()}
render()



document.addEventListener('input',e=>{
 if(page==='chat'&&e.target.closest('main form')&&current()&&!current().task){
 Object.assign(current().draft,Object.fromEntries(new FormData($('main form'))));save()
 }
})
