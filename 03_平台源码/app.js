const $=s=>document.querySelector(s), main=$('main'), dlg=$('dialog')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const paths={up:'M12 20V4M5 11l7-7 7 7',next:'M3 12h18m-7-7 7 7-7 7',work:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',bell:'M3 18h18l-2-4V9a7 7 0 00-14 0v5zM10 21h4',plus:'M12 4v16M4 12h16',chat:'M21 12a9 9 0 11-17 4L3 21l5-1a9 9 0 0013-8M8 11h8M8 14h5',cube:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',star:'M10 3Q10 12 1 12Q10 12 10 21Q10 12 19 12Q10 12 10 3M19 2v6M16 5h6'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
const logo='<svg viewBox="0 0 48 48"><path fill="#135afb" d="M24 1 46 13 36 19 24 12 12 19 2 13ZM2 17l10 6v8l10 6v11L2 36z"/><path fill="#063aba" d="M46 17 26 29v19l20-12z"/><path fill="#40a2ff" d="M15 21 24 16 33 21 24 26z"/></svg>'
const btn=(s,a,c='outline')=>`<button type="button" class="${c}" onclick="${a}">${s}</button>`, pri=(s,a)=>btn(s,a,'primary')
const tag=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`
const field=(label,key,v='',opts=null,attr='')=>`<label>${label}${Array.isArray(opts)?`<select name="${key}" ${attr}>${opts.map(x=>`<option ${v===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`:opts==='area'?`<textarea name="${key}" ${attr}>${esc(v)}</textarea>`:`<input name="${key}" value="${esc(v)}" ${attr}>`}</label>`
const form=(action,html,title='保存')=>`<form onsubmit="event.preventDefault();${action}(Object.fromEntries(new FormData(this)))">${html}<button class="primary">${title}</button></form>`
function modal(title,html){dlg.innerHTML=`<div class="bar"><h3 style="margin:0">${title}</h3>${btn('✕','dlg.close()','')}</div>`+html;dlg.showModal()}
let timer
function toast(s){if(dlg.open){let e=dlg.querySelector('.notice')||dlg.appendChild(document.createElement('div'));e.className='notice';e.textContent=s;return}$('#toast').textContent=s;$('#toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('#toast').className='',2500)}
const caps=[
['3D 打印','拓竹 H3C','可用','支架、夹具和结构原型。可提交 STL、3MF，注明材料、颜色和数量。'],
['精密机械加工','三轴 CNC','规划采购','铝合金支架、壳体及大尺寸结构件。请提供图纸版本、关键尺寸和装配要求。'],
['微组装与封装','S-450W 楔焊键合机','待验证','微器件互连与封装试验。需核对样件、载板和实机验证记录。'],
['柔性与印刷电子','五轴电子直写平台','规划采购','柔性线路与曲面功能图形。请说明基材、形状及使用环境。'],
['激光加工','UV 激光设备','规划采购','薄片与胶膜裁切。需提供轮廓、材质及厚度。'],
['电子装联','板级装联设备','规划采购','样板装配与返修。请提供 BOM 与装配图，裸板由板厂提供。'],
['功能材料','材料制备设备','规划采购','材料小样与功能膜。请描述目标性能和验证方式。'],
['电子织物','电子刺绣机','规划采购','织物传感样件。请描述形状、柔性和耐用性要求。'],
['测量与初检','矢量网络分析仪','待验证','器件初步测量。需核实型号、频段和校准条件。']]
const names=caps.map(c=>c[0]),cases=['轻量化晶格样块','铝合金定位座','芯片互连试样','柔性连接带'], stages=['待审核','待安排','加工中','待验收','待交付','已完成']
const key='xdfab-v0.1',now=()=>new Date().toLocaleString('zh-CN')
function seed(){return {user:'陈同学',people:[{name:'陈同学',kind:'本课题组',role:'博士'}],invites:['XDFAB'],status:caps.map(c=>c[2]),notes:['欢迎体验仙电造物。这里的任务和案例为演示数据。'],unread:true,feedback:[],chats:[],tasks:[0,1,2].map((id)=>({id:101+id,title:['测试支架打印','大尺寸结构件样机','装配定位夹具'][id],kind:names[id%2],owner:'陈同学',qty:['3','1','2'][id],material:id===1?'铝合金':'PLA',due:'待协调',info:'演示任务 · 按确认图纸交付',status:['加工中','待审核','已完成'][id],route:id===1?'外协':'内部',device:id===1?'外部加工厂待定':caps[0][1],history:['演示任务已建立']}))}}
let db=JSON.parse(localStorage.getItem(key)||'null')||seed(),page='',sub='',files=[],filter='',cid=0
function save(){localStorage.setItem(key,JSON.stringify(db))}
function notify(s){db.notes.unshift(now()+' · '+s);db.unread=true;save()}
function go(s){dlg.close();if(location.hash==='#'+s)render();else location.hash=s}
function safeHash(){try{return decodeURI(location.hash.slice(1))}catch{return 'home'}}
window.onhashchange=render
const navs={home:'首页',chat:'智能助手',cap:'制造能力',cases:'造物案例',tasks:'我的制造'}
function render(){
 if($('#toast'))document.body.append($('#toast'));dlg.close();[page,sub]=safeHash().split('/');page=page||'home'
 $('header').innerHTML=`<div class="wrap bar"><a class="brand" href="#home">${logo}<div>仙电造物<small>XD FAB</small></div></a><nav>${Object.entries(navs).map(([k,v])=>`<a href="#${k}" class="${k===page?'on':''}">${v}</a>`).join('')}</nav><div class="row tools">${btn(icon('work')+'工作台',"go('admin')",'blue')}${btn(icon('bell')+'<span hidden>消息</span>',"go('notes')",db.unread?'bell':'')}${btn(esc(db.user[0]),'account()','avatar')}</div></div>`
 const view={home,chat,cap:()=>gallery(false),cases:()=>gallery(true),tasks,task:detail,admin,notes,feedback:()=>feedbackList(false)}
 main.innerHTML=(Object.hasOwn(view,page)?view[page]:home)()+`<footer class="wrap bar"><span>仙电造物　/　XD FAB　·　本地原型 v0.1　·　AI、账号与通知均为模拟</span>${btn('我的反馈',"go('feedback')",'blue')}</footer>${btn(icon('chat')+'反馈','feedback()','float')}`
 window.scrollTo(0,0);if($('.log'))$('.log').scrollTop=999999
}
const section=(title,body,act='')=>`<div class="wrap section"><div class="bar"><h2>${title}</h2>${act}</div>${body}</div>`
function compose(){return `<div class="compose"><textarea id="prompt" placeholder="描述你的制造需求，或上传图纸、模型…" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();send()}"></textarea><div id="files" class="muted"></div><div class="bar"><div class="row"><input hidden multiple type="file" id="upload" onchange="attach(this)">${btn(icon('plus')+'添加文件',"$('input#upload').click()",'')}<small class="blue">${icon('star')} 智能助手 · 模拟</small></div>${pri(icon('up')+'<span hidden>发送</span>','send()')}</div></div>`}
function attach(el){files=Array.from(el.files,x=>x.name);$('#files').textContent=files.join(' / ')+'（演示仅记录文件名）'}
const photo=i=>`<div class="photo" style="--x:${i%2*100}%;--y:${i>1?100:0}%"></div>`
function cards(ex=false,n=4){return '<div class="grid">'+(ex?cases:names).slice(0,n).map((x,i)=>`<button class="card" onclick="about(${i},${ex})">${i<4?photo(i):''}<div><div class="bar"><b>${x}</b>${ex?icon('next'):badge(i)}</div><small>${ex?'示例 · '+names[i]:caps[i][1]}</small></div></button>`).join('')+'</div>'}
function badge(i){let s=db.status[i];return tag(s==='规划采购'?'可询外协':s,s==='可用'?'green':s==='待验证'?'gray':'')}
function home(){files=[];return `<div class="hero"><div class="wrap"><div class="intro"><div class="eyebrow">XD FAB　/　AI MANUFACTURING</div><h1>今天，你想<span class="blue">制造什么？</span></h1><p>从一个想法、一张草图，到一件真实的作品。</p>${compose()}<div class="row quick">${['3D 打印','机械加工','电子装联','材料加工'].map((x,i)=>btn(x,'start('+[0,1,5,6][i]+')')).join('')}</div></div></div></div>`+section('制造能力',cards(),btn('全部能力 '+icon('next'),"go('cap')",'blue'))+section('造物案例',cards(true),btn('查看示例 '+icon('next'),"go('cases')",'blue'))}
function gallery(ex){return section(ex?'造物案例':'制造能力',`<p class="muted">${ex?'以下为虚构样件与工业示意图，未使用成员的私人任务。':'图片为示意。点击查看设备实际状态，外协能力需询价确认。'}</p>`+cards(ex,20))}
function about(i,ex){modal(ex?cases[i]:names[i],(i<4?photo(i):'')+`<p>${caps[i][3]}</p><p>${caps[i][1]}　${tag(db.status[i])}</p>`+pri(ex?'基于案例发起需求':'咨询这项能力',ex?'start('+i+',true)':'start('+i+')'))}
function newChat(i=-1){let c={id:Date.now(),owner:db.user,log:[],draft:{kind:names[i]||'待评估',title:'',qty:'',material:'',info:'',due:''}};db.chats.unshift(c);cid=c.id;return c}
const current=()=>db.chats.find(c=>c.id===cid&&c.owner===db.user)
function start(i,ex=false){let c=newChat(i);c.draft.title=ex?cases[i]:'';c.log.push(caps[i][3]+' 可以先咨询，也可以直接填写需求。');save();go('chat')}
function demand(d){return field('需求名称','title',d.title,null,'required maxlength="80"')+field('制造方向','kind',d.kind,[...names,'待评估'])+'<div class="two">'+field('数量（件）','qty',d.qty,null,'type="number" min="1" placeholder="待定"')+field('材料 / 颜色','material',d.material)+'</div>'+field('期望交付','due',d.due)+field('描述与文件名','info',d.info,'area')}
function chat(){files=[];let mine=db.chats.filter(c=>c.owner===db.user),c=current()||mine[0]||newChat();cid=c.id
 return section('智能助手',`<div class="split"><div class="panel"><div class="bar">${btn('＋ 新对话','newChat();render()')}<select style="width:52%" onchange="cid=Number(this.value);render()">${db.chats.filter(x=>x.owner===db.user).map(x=>`<option value="${x.id}" ${x===c?'selected':''}>${esc(x.draft.title||'新对话')}</option>`).join('')}</select></div><div class="log"><div class="bubble">可以先聊想法，也可以直接提交明确的任务。<br><small>本地规则演示，仅识别常见关键词和文件名，不读取文件内容。</small></div>${c.log.map((x,i)=>i%2?'<div class="bubble mine">'+esc(x)+'</div>':'<div class="bubble">'+esc(x)+'</div>'+btn('评价回答',"feedback('AI 回答')",'blue')).join('')}</div>${compose()}</div><div class="panel"><h3>制造需求单</h3>${c.task?pri('查看已提交任务',"go('task/"+c.task+"')"):form('submitTask',demand(c.draft)+'<small>未确定的参数可留空，由负责人评估。</small><hr>','确认并提交')}</div></div>`,tag('仅咨询也可以','green'))}
function send(){
 let s=[$('#prompt').value.trim(),...files].filter(Boolean).join(' ');if(!s)return toast('请描述需求或选择文件')
 let c=page==='chat'?current():null;if(!c||c.task)c=newChat()
 let d=c.draft;if(page==='chat'&&$('main form'))Object.assign(d,Object.fromEntries(new FormData($('main form'))));if(!c.log.length)c.log.push('已收到，以下为初步判断。')
 let i=[/打印|pla|stl|3mf|petg/i,/铝|机械|cnc|外壳|结构件/i,/键合|封装/,/柔性|曲面/,/激光/,/装联|pcb/i,/材料制备/,/刺绣/,/测量/].findIndex(r=>r.test(s));if(i>=0)d.kind=names[i];else if(/支架/.test(s)&&d.kind==='待评估')d.kind=names[0]
 d.title=d.title||s.slice(0,32);d.info+=(d.info?'\n':'')+s
 d.qty=s.match(/(\d+)\s*(?:个|件|套|份)/)?.[1]||d.qty
 d.material=s.match(/(?:黑色|白色|蓝色|红色)?\s*(?:PLA|ABS|树脂|PETG|铝合金|不锈钢)/i)?.[0]||d.material
 d.due=s.match(/(?:明天|后天|今天|本周.|\d+月\d+日)(?:下午|上午|晚上)?/)?.[0]||d.due
 i=names.indexOf(d.kind)
 let answer=/压力|抓握/.test(d.info)&&i<0?(/范围|牛顿|N|原理验证/.test(s)?'建议先明确安装空间和验收方法，比较外购传感片与定制试样。':'先区分接触检测与连续测力。目标量程是多少？不确定可以先做原理验证。'):i<0?'先说说它要实现什么功能、装在哪里？暂不确定加工方法也可以直接交给负责人。':plan(d)+(d.qty?' 核对需求单后即可提交。':' 需要几件？未确定可直接提交。')
 c.log.push(s,answer);save();go('chat')
}
function plan(d){let i=names.indexOf(d.kind);return i<0?'建议负责人先确认目标、尺寸和验收方式。':db.status[i]==='可用'?'建议用 '+caps[i][1]+' 内部试制，先核实文件、材料及排期。':caps[i][1]+' 当前为“'+db.status[i]+'”，建议先评估外协，交期需确认。'}
function submitTask(d){if(!d.title.trim())return toast('请填写名称');let id=Date.now(),i=names.indexOf(d.kind),inside=db.status[i]==='可用'
 db.tasks.unshift({...d,id,owner:d.owner||db.user,status:'待审核',route:inside?'内部':'外协',device:inside?caps[i][1]:'待评估',history:[now()+' 提交需求']})
 if(page==='chat'){let c=current();c.task=id;c.draft=d}
 notify('新需求 · '+d.title);go((page==='admin'?'admin/':'task/')+id)}
function tasks(){return section('我的制造',list(db.tasks.filter(t=>t.owner===db.user)),pri('＋ 新需求',"go('chat')"))}
function list(arr,admin=false){return '<div class="panel">'+(arr.map(t=>`<div class="list bar"><div><small>XD-${t.id}　${esc(t.owner)}</small><br><b>${esc(t.title)}</b><br><small>${esc(t.kind)} · ${esc(t.qty||'待定')} 件 · 期望 ${esc(t.due||'待定')}</small></div><div class="row">${tag(t.status,t.status==='已完成'?'green':'')}${btn(admin?'处理':'详情',"go('"+(admin?'admin':'task')+"/"+t.id+"')")}</div></div>`).join('')||'暂无任务')+'</div>'}
const task=()=>db.tasks.find(t=>t.id===Number(sub))
function sheetRows(t){
 if(t.rows)return t.rows
 const printing=t.kind===names[0],outside=t.route==='外协'
 return [
 ['资料审查','核对版本、数量及用途','需求方确认'],
 [outside?'询价':'排期',outside?'核对厂商交期与材料证明':'核实材料库存与设备状态','负责人确认'],
 [printing?'试打准备':'首件评估',printing?'切片预览与尺寸复核':'核实图纸及关键配合','首件检查记录'],
 [t.kind, t.device||'执行资源待定','记录件数与偏差'],
 ['验收交付','外观、尺寸及试装','归档并通知领取']]
}
function sheet(t){return '<div class="panel"><div class="bar"><h3>内部工艺表 · 模板草案</h3>'+btn('导出 CSV','exportSheet()')+'</div><p class="muted">随任务首次生成，修改设备或内外协方式时请同步复核各行。导出包含未保存的编辑。</p><div class="scroll"><table><thead><tr><th>序号</th><th>工序</th><th>内容 / 资源</th><th>验收依据</th></tr></thead><tbody>'+sheetRows(t).map((row,i)=>'<tr><td>0'+(i+1)+'</td>'+row.map(x=>'<td><input aria-label="工序内容" value="'+esc(x)+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>'+pri('保存工艺表','saveSheet()')+'</div>'}
function readRows(){return Array.from(document.querySelectorAll('tbody tr'),r=>Array.from(r.querySelectorAll('input'),n=>n.value))}
function saveSheet(){task().rows=readRows();save();toast('已保存工艺表')}
function exportSheet(){
 const rows=[['工序','内容 / 资源','验收依据'],...readRows()]
 const csv=rows.map(row=>row.map(v=>'"'+v.replace(/^([=+@\-\s])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='XD-'+task().id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function detail(admin=false){let t=task();if(!t||!admin&&t.owner!==db.user)return tasks()
 let info=`<div class="panel"><div class="bar"><b>XD-${t.id}　${esc(t.owner)}</b>${tag(t.status)}</div><h2>${esc(t.title)}</h2><div class="row">${stages.map((s,i)=>tag(s,i<=stages.indexOf(t.status)?'green':'gray')).join('')}</div><hr><p>${esc(t.kind)}　·　${esc(t.qty||'待定')} 件　·　${esc(t.material||'材料待定')}</p><p class="pre">${esc(t.info)}</p>期望交付　${esc(t.due||'待定')}<br>预计交付　${esc(t.eta||'待确认')}<br>${t.route} · 设备 / 厂商　${esc(t.device)}<hr><h3>建议方案</h3>${esc(plan(t))}<hr><h3>进度记录</h3>${t.history.map(x=>'<div class="list">'+esc(x)+'</div>').join('')}</div>`
 if(!admin)return section('任务详情',info+(t.status==='已完成'?pri('评价服务',"feedback('制造服务')"):form('supplement',field('补充说明','msg','',null,'required'),'补充资料')),btn('返回列表',"go('tasks')"))
 let idx=stages.indexOf(t.status),next=stages[idx+1]
 return section('审核与制造',`<div class="split"><div>${info}${sheet(t)}</div><div class="panel"><h3>负责人处理</h3>${form('review',field('执行方式','route',t.route,['内部','外协'])+field('设备 / 外协厂商','device',t.device)+field('预计交付','eta',t.eta)+field('内部成本 / 报价（元）','cost',t.cost,null,'type="number" min="0" step="0.01"')+field('给需求方的留言','msg')+field('本次操作','act','',['保存记录',...(idx>=0&&next?['推进至'+next,'要求补充']:[])]),'确认处理')}</div></div>`,btn('返回工作台',"go('admin')"))}
function supplement(d){let t=task();t.history.unshift(now()+' 补充 · '+d.msg);if(t.status==='待补充')t.status='待审核';notify('收到补充 · '+t.title);render()}
function review({act,msg,...d}){let t=task();if(act==='要求补充'&&!msg.trim())return toast('请填写需要补充的内容')
 if(act==='要求补充')t.status='待补充';if(act.startsWith('推进至'))t.status=act.slice(3)
 t.rows=readRows();Object.assign(t,d);t.history.unshift(now()+' '+t.status+' '+msg);notify(t.title+' · '+t.status);render();toast('已保存')}
function feedback(type='使用体验'){modal('意见反馈',form('report',field('反馈类型','type',type,['使用体验','功能建议','AI 回答','制造服务','设备建议','其他'])+field('评价（可选）','rating','',['','非常满意','满意','一般','不满意'])+field('任何感受都可以告诉我们','body','','area','required maxlength="1500"')+'<label><input type="checkbox" name="anon"> 匿名反馈，不记录姓名或任务编号</label><small>演示数据仅保存在本机。匿名反馈可在提交后从管理端查看。</small><hr>','提交反馈'))}
function report(d){if(!d.body.trim())return;db.feedback.unshift({...d,owner:d.anon?null:db.user,time:now()});notify('收到新反馈 · '+d.type);dlg.close();render();toast('感谢反馈，已保存到本机')}
function feedbackList(ad){let items=db.feedback.map((f,i)=>!ad&&f.owner!==db.user?'':`<div class="list">${tag(f.type)}　${esc(f.owner||'匿名')} · ${f.time}　${esc(f.rating)}<p>${esc(f.body)}</p>${tag(f.status||'待处理')}　${esc(f.reply)} ${ad?btn('处理','reply('+i+')'):''}</div>`).join('')
 let html='<div class="panel">'+(items||'暂无'+(ad?'':'实名')+'反馈')+'</div>';return ad?html:section('我的实名反馈',html,pri('写反馈','feedback()'))}
function reply(i){let f=db.feedback[i];modal('处理反馈',form('respond','<input hidden name="id" value="'+i+'">'+field('进展','status',f.status,['处理中','已采纳','已解决'])+field(f.owner?'公开回复给提交者':'内部备注','reply',f.reply,'area')))}
function respond({id,...d}){Object.assign(db.feedback[id],d);if(db.feedback[id].owner)notify('反馈处理进度 · '+d.status);save();render()}
function notes(){db.unread=false;save();return section('消息中心','<div class="panel"><small>演示共用收件箱 · 仅站内记录，微信与邮件未接通</small>'+db.notes.map(s=>'<div class="list">'+esc(s)+'</div>').join('')+'</div>')}
function account(){modal('个人中心 · 本机模拟',`<p>当前成员　${esc(db.user)}</p><div class="row">${btn('消息中心',"go('notes')")}${btn('我的反馈',"go('feedback')")}${btn('邀请码注册','register()')}</div><hr>`+form('login',field('模拟登录 · 选择成员','name',db.user,db.people.map(p=>p.name)),'切换成员')+'<hr><small>没有真实身份验证。请勿输入真实联系方式、密码或敏感资料。</small>')}
function login(d){db.user=d.name;cid=0;save();go('home')}
function register(){modal('加入仙电造物',form('join','<p class="muted">演示邀请码 XDFAB · 请填写虚构资料，仅保存昵称与身份。</p>'+field('邀请码','code','',null,'required')+field('姓名','name','',null,'required maxlength="20"')+field('是否属于本课题组？','group','是',['是','否'],'onchange="branch(this.value)"')+'<div id="branch"></div>'+field('手机','phone','',null,'required type="tel"')+field('邮箱','email','',null,'required type="email"')+'<p id="error" class="blue"></p>','注册并体验'));branch('是')}
function branch(v){$('#branch').innerHTML=v==='是'?field('身份','role','',['博士','硕士','本科生','博士后','教师','科研助理','其他'])+field('所属导师（学生填写）','teacher')+field('研究方向（选填）','area'):field('外部身份','role','',['校内其他师生','校外科研人员','企业用户','个人'],'onchange="external(this.value)"')+'<div id="ext"></div>';if(v==='否')external('校内其他师生')}
function external(v){$('#ext').innerHTML=({'校内其他师生':['学院','实验室 / 导师'],'校外科研人员':['学校或研究所','院系 / 职务'],'企业用户':['企业名称','部门 / 职务','所在城市'],'个人':['地区','使用目的']})[v].map((x,i)=>field(x,'info'+i,'',null,'required')).join('')}
function join(d){let name=d.name.trim();if(!db.invites.includes(d.code)||!name||db.people.some(p=>p.name===name))return $('#error').textContent='请检查邀请码，或更换重复昵称。';db.people.push({name,role:d.role,kind:d.group==='是'?'本课题组':'外部'});login({name})}
const panels=['工作概览','需求审核','制造任务','外协加工','设备管理','反馈中心','用户管理','需求分析','代录需求','材料记录']
function admin(){if(task())return detail(true)
 let idx=panels.indexOf(sub);if(idx<0)idx=0
 let a=db.tasks,pending=a.filter(t=>t.status==='待审核'),out=a.filter(t=>t.route==='外协'),done=a.filter(t=>t.status==='已完成')
 let body=()=>{switch(idx){
 case 0:return '<div class="grid">'+[pending.length,a.length,out.length,done.length].map((x,i)=>'<div class="panel '+(i?'':'dark')+'">'+['待审核','全部任务','外协','已完成'][i]+'<b class="metric">'+x+'</b></div>').join('')+'</div><h3>优先处理</h3>'+list(pending,true)+btn('查看全部任务',"go('admin/制造任务')")
 case 1:return list(pending,true)
 case 2:return list(a,true)
 case 3:return list(out,true)
 case 4:return '<div class="panel">'+caps.map((c,i)=>'<div class="bar list"><b>'+c[1]+'</b><select style="width:130px" onchange="db.status['+i+']=this.value;save();toast(\'已更新能力\')">'+['可用','待验证','规划采购','停机'].map(s=>'<option '+(s===db.status[i]?'selected':'')+'>'+s+'</option>').join('')+'</select></div>').join('')+'</div>'
 case 5:return feedbackList(true)
 case 6:return '<div class="panel">本地演示邀请码　'+db.invites.join('　')+btn('生成邀请码','invite()')+db.people.map(p=>'<div class="list">'+esc(p.name)+'　'+esc(p.kind)+'　'+esc(p.role)+'</div>').join('')+'</div>'
 case 8:return '<div class="panel">'+form('submitTask',field('需求人','owner',db.user,db.people.map(p=>p.name))+demand({}),'代录并提交')+'</div>'
 case 9:return '<div class="panel">'+form('material',field('材料名称','name','',null,'required')+field('余量 / 存放位置','stock','',null,'required'),'记录库存')+(db.stock||[]).map(x=>'<div class="list">'+esc(x.name)+'　'+esc(x.stock)+'</div>').join('')+'</div>'
 case 7:return '<div class="panel dark"><h3>制造需求分布 · 含示例任务</h3>'+[...names,'待评估'].map(k=>{let r=a.filter(t=>t.kind===k);return k+' · '+r.length+' 单　外协记录金额 ¥'+r.reduce((s,t)=>s+(t.route==='外协'?Number(t.cost||0):0),0).toFixed(2)+'<div class="meter" style="width:'+100*r.length/a.length+'%"></div>'}).join('')+'</div>'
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

