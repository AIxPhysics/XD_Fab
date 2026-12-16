// Independent prototype data. A signed revision always refers to a frozen list of operations.
let edit=null, inbox=''
const chief='工艺总负责人'
function reviewers(rows){return [...new Set([...rows.map(r=>r.family+'负责人'),chief])]}
function change(t,status,event){
 t.status=status;t.history.unshift(now()+' · '+event)
 notify('XD-'+t.id+' · '+event);render()
}
function submitTask(d){
 if(filing||parsing)return toast('请等待文件处理完成')
 if(sourceFiles.length)return toast('还有待处理的原件，请先发送、仅留档或移除')
 if(!d.title.trim())return toast('请填写名称')
 if(page==='chat')d.preferred=current().draft.preferred
 const suggestion=page==='chat'&&current()?.suggestion
 const same=suggestion&&suggestion.fingerprint===fingerprint(d)
 if(waiting)return toast('请等 AI 返回工艺建议')
 edit={d,rows:same?suggestion.steps.map(op):recommend(d),origin:same?suggestion.model+' 推荐草案':suggestion?'需求单有修改，当前按本地规则重新匹配':'本地规则草案'}
 editor()
}
function editor(){
 modal(edit.t?'修订工艺方案':'确认推荐工艺表',`<p>${esc(edit.d.title)} · ${esc(edit.d.material||'材料待议')} · ${esc(edit.d.qty||'待定')} 件</p>
 <p class="muted">${esc(edit.origin||"人工修订")}。请核对工序顺序、设备和检查要求。设备为候选资源，需由负责人核实。</p>
 ${!edit.t&&page==='chat'?'<p>随工单送审的原件 · '+(current().materials||[]).map(f=>esc(f.name)).join('、')+'</p>':''}<div id="draftRows"></div><div class="row"><select id="choose" style="flex:1">${ops.map(o=>'<option value="'+o.key+'">'+o.family+' / '+o.name+'</option>').join('')}</select>${btn('＋ 加一道',"edit.rows.push(op($('#choose').value));draftRows()")}</div><hr>
 ${edit.t?field('调整说明','reason','','area'):''}<div class="bar"><small id="count"></small>${pri(edit.t?'发回需求方确认':'确认工艺并送审','commitPlan()')}</div>`)
 dlg.classList.add('wide');draftRows();dlg.scrollTop=0
}
function draftRows(){
 $('#draftRows').innerHTML=edit.rows.map((r,i)=>`<div class="list"><div class="bar"><b>${i+1}　${r.name}</b><div>${btn('↑','moveRow('+i+',-1)','')}${btn('↓','moveRow('+i+',1)','')}${btn('移除','edit.rows.splice('+i+',1);draftRows()','')}</div></div><div class="two"><label>推荐设备<input value="${esc(r.device)}" oninput="edit.rows[${i}].device=this.value"></label><label>检查要求<input value="${esc(r.check)}" oninput="edit.rows[${i}].check=this.value"></label></div></div>`).join('')||'<p>暂时无法判断工艺。可手动添加，或返回补充用途和材料。</p>'
 $('#count').textContent=edit.rows.length+' 道工序 · '+reviewers(edit.rows).length+' 位会签人'
}
function moveRow(i,k){let j=i+k,a=edit.rows;if(a[j]){[a[i],a[j]]=[a[j],a[i]];draftRows()}}
function commitPlan(){
 const {d,t,rows}=edit
 if(!rows.length||rows.some(r=>!r.device.trim()||!r.check.trim()))return toast('至少添加一道工序并填写设备和检查要求')
 if(t){
 const reason=$('[name=reason]').value.trim()
 if(!reason)return toast('请说明调整原因')
 t.archive.unshift({v:t.v,rows:t.rows,signs:t.signs,quote:t.quote,reason})
 t.v++;t.rows=rows;t.signs={};t.quote=null;t.eta='';t.cost='';t.route='待评估';t.device='';t.reason=reason
 change(t,'方案复核','工艺修订 V'+t.v+' · '+reason)
 }else{
 const id=Date.now()
 const order={...d,materials:page==='chat'?[...current().materials||[]]:[],id,owner:d.owner||db.user,v:1,history:[],rows,archive:[],signs:{},messages:[],step:0,route:'待评估'}
 db.tasks.unshift(order)
 if(page==='chat'){current().task=id;current().draft=d}
 dispatch(order);go((page==='admin'?'admin/':'task/')+id)
 }
}
function dispatch(t){
 t.signs={}
 change(t,'工艺评估','V'+t.v+' 需求方确认，已分派至 '+reviewers(t.rows).join('、'))
}
function sheet(rows,progress=-1){
 return '<div class="scroll"><table><thead><tr><th>序</th><th>工序</th><th>推荐设备</th><th>检查要求</th></tr></thead><tbody>'+rows.map((r,i)=>`<tr class="${progress===i?'live':''}"><td>${i+1}</td><td>${esc(r.name)}<br>${tag(progress<0?r.family:i<progress?'完成':i===progress?'进行中':'待加工',i<progress?'green':'')}</td><td>${esc(r.device)}</td><td>${esc(r.check)}</td></tr>`).join('')+'</tbody></table></div>'
}
function exportSheet(){
 const rows=[['序号','工序','设备','检查要求'],...task().rows.map((r,i)=>[String(i+1),r.name,r.device,r.check])]
 const csv=rows.map(row=>row.map(v=>'"'+v.replace(/^([=+@\-\s])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='XD-'+task().id+'-V'+task().v+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function sign(i){
 const t=task(),all=reviewers(t.rows),person=all[i]
 if(!person||t.status!=='工艺评估'||t.signs[person])return
 t.signs[person]=now()
 change(t,all.every(p=>t.signs[p])?'待报价':'工艺评估',person+' 通过 V'+t.v)
}
function quote(d){
 const t=task()
 if(t.status!=='待报价'||!reviewers(t.rows).every(p=>t.signs[p]))return
 t.route=d.route;t.device=d.device;t.cost=d.cost;t.eta=d.eta;t.quote=d
 change(t,'订单确认','已发出报价 ¥'+d.cost+' · '+d.eta+' · '+d.changes)
}
function advance(ad){
 const t=task()
 if(!reviewers(t.rows).every(p=>t.signs[p])||!t.quote)return
 if(!ad&&t.owner===db.user&&t.status==='订单确认')return change(t,'待开工','需求方确认 V'+t.v+' 方案、报价与交付日')
 if(!ad)return
 if(t.status==='待开工')change(t,'加工中','开工 · '+t.rows[0].name)
 else if(t.status==='加工中'){
 const prev=t.rows[t.step++].name
 change(t,t.step===t.rows.length?'待交付':'加工中','完成 '+prev+(t.rows[t.step]?'，进入 '+t.rows[t.step].name:'，等待交付'))
 }else if(t.status==='待交付')change(t,'已完成','负责人已交付')
}
function talk({msg}){let t=task();if(!msg.trim())return;t.messages.unshift({who:page==='admin'?'制造团队':db.user,msg,time:now()});notify('项目新消息 · '+t.title);render()}
function actionPanel(t,ad){
 let s=t.status,html='',all=reviewers(t.rows)
 if(s==='方案复核')html=ad?'等待需求方确认新版工艺。':pri('确认新版并重新送审','dispatch(task())')
 if(s==='工艺评估'||s==='待报价'){
 html=(ad?'<small>模拟各角色独立会签，全部通过才可报价。</small>':'')+all.map((p,i)=>'<div class="bar list">'+p+(t.signs[p]?tag('已通过','green'):ad?btn('通过','sign('+i+')'):tag('待签'))+'</div>').join('')
 if(s==='待报价'&&ad)html+='<hr>'+form('quote',field('执行方式','route','',['内部','外协','内外协结合'])+field('执行设备 / 厂商','device',t.rows[0].device,null,'required')+field('对客总报价（元）','cost','',null,'required type="number" min="0" step="0.01"')+field('预计交付日','eta','',null,'required type="date" min="'+new Date(Date.now()+28800000).toISOString().slice(0,10)+'"')+field('调整说明 / 交付条件','changes','无','area','required'),'发送报价与交期')
 }
 if(t.quote)html+='<p>报价　¥ '+esc(t.cost)+'<br>交付　'+esc(t.eta)+'<br>'+esc(t.route)+' · '+esc(t.device)+'<br>调整说明　'+esc(t.quote.changes)+'</p>'
 if(s==='订单确认')html+=ad?'等待需求方确认订单。':pri('确认方案、报价和交期','advance(false)')+btn('请求调整',"change(task(),'待调整','需求方请求调整，请在项目沟通中补充意见')")
 if(s==='待调整')html+='等待负责人修订。'
 if(ad&&['工艺评估','待报价','订单确认','待调整','方案复核'].includes(s))html+='<hr>'+btn('修订工艺并重新确认','edit={d:task(),t:task(),rows:structuredClone(task().rows)};editor()')
 if(ad&&['待开工','加工中','待交付'].includes(s))html+=pri(s==='加工中'?'完成 · '+esc(t.rows[t.step].name):s==='待开工'?'启动加工':'确认交付','advance(true)')
 if(!ad&&s==='已完成')html+=btn('评价服务',"feedback('制造服务')")
 return html
}
function detail(ad=false){
 const t=task()
 if(!t||!ad&&t.owner!==db.user)return tasks()
 if(t.legacy||!t.rows)return section('旧版记录','<div class="panel">'+esc(t.title)+' · '+esc(t.status)+'<p>'+esc(t.info)+'</p>'+btn('复制为新方案','copyLegacy()')+'</div>')
 const progress=['加工中','待交付','已完成'].includes(t.status)
 return section(ad?'工艺与订单':'我的项目',`<div class="split"><div>
 <div class="panel"><div class="bar"><small>XD-${t.id} · ${esc(t.owner)}</small>${tag(t.status)}</div><h2>${esc(t.title)}</h2>
 <p>${esc(t.material||'材料待议')} · ${esc(t.qty||'待定')} 件　期望交付 ${esc(t.due||'待协商')}</p><p class="pre muted">${esc(t.info)}</p>
 ${materialPanel(t)}
 ${t.reason?'<p>本版调整 · '+esc(t.reason)+'</p>':''}
 <div class="bar"><h3>${progress?'加工进度':'工艺确认'} · V${t.v}</h3>${btn('导出 CSV','exportSheet()')}</div>
 ${progress?'<p>已完成 '+t.step+' / '+t.rows.length+' 道工序　'+(t.rows[t.step]?.name||'全部完成')+'</p><div class="meter" style="width:'+100*t.step/t.rows.length+'%"></div>':''}
 ${sheet(t.rows,progress?t.step:-1)}
 ${t.archive.map(a=>'<details><summary>历史 V'+a.v+' · '+Object.keys(a.signs).length+' 人签署</summary>'+sheet(a.rows)+esc(Object.keys(a.signs).join('、'))+'</details>').join('')}</div>
 <div class="panel"><h3>项目记录</h3>${t.history.map(x=>'<div class="list">'+esc(x)+'</div>').join('')}</div></div>
 <div><div class="panel"><h3>${esc(t.status)}</h3>${actionPanel(t,ad)}</div><div class="panel"><h3>项目沟通</h3>${form('talk',field('','msg','','area','required placeholder="补充细节或提出调整…"'),'发送留言')}${t.messages.map(m=>'<div class="list"><small>'+esc(m.who)+' · '+m.time+'</small><br>'+esc(m.msg)+'</div>').join('')}</div></div></div>`,btn(ad?'切换至需求方':'模拟审核',"go('"+(ad?'task':'admin')+"/"+t.id+"')"))
}
function copyLegacy(){
 const {title,qty,material,due,owner,info}=task()
 submitTask({title,qty,material,due,owner,info,kind:'待评估'})
}
function queue(a){
 const pending=a.filter(t=>t.status==='工艺评估')
 const roles=[...new Set(pending.flatMap(t=>reviewers(t.rows)))]
 if(!roles.includes(inbox))inbox=''
 return field('模拟负责人收件箱','role',inbox||'所有待签',['所有待签',...roles],'onchange="inbox=this.value;render()"')+list(pending.filter(t=>!inbox||reviewers(t.rows).includes(inbox)&&!t.signs[inbox]),true)
}
