// Each row describes one operation, a suggested resource and its inspection point.
const families=[
 ['增材制造','ADDITIVE',[
 ['熔融沉积成形','拓竹 H3C','核对打印方向、轮廓及层间完整性'],
 ['光固化成形','DLP 光固化打印机','核对细节与尺寸收缩'],
 ['清洗与二次固化','清洗固化一体机','检查残留与翘曲']]],
 ['减材加工','SUBTRACTIVE',[
 ['坯料粗加工','数控加工中心','核对基准与加工余量'],
 ['轮廓精铣','三轴 CNC','复核关键配合面'],
 ['孔位精加工','数控钻铣机','按图检查孔距与孔径']]],
 ['功能印刷','PRINTING',[
 ['平面图形印刷','丝网印刷机','检查边缘与连续性'],
 ['曲面直写','多轴电子直写平台','检查曲面定位与图形完整性'],
 ['印层固化','控温热台','核对材料规范与附着情况']]],
 ['焊接与装联','JOINING',[
 ['焊膏印刷','锡膏印刷台','核对焊盘覆盖情况'],
 ['元件贴装','贴片机','核对位号、极性与方向'],
 ['回流焊接','回流焊炉','检查焊点、桥连与偏移'],
 ['手工焊接','温控焊台','目检焊点与导通']]],
 ['微组装与封装','PACKAGING',[
 ['固晶定位','显微定位台','核对位置和方向'],
 ['引线键合','S-450W 楔焊键合机','检查互连与线形'],
 ['点胶封装','BY983A 点胶阀','检查胶层覆盖与溢胶'],
 ['封装固化','控温热台','核对胶材固化记录']]],
 ['总装与集成','ASSEMBLY',[
 ['结构试装','装配工装','核对间隙、干涉及装配方向'],
 ['线束连接','压接与导通工装','核对端口与连线'],
 ['整机合装','扭矩工具与装配台','检查紧固与活动范围']]],
 ['激光与裁切','CUTTING',[
 ['轮廓切割','激光切割机','检查切边与外形'],
 ['胶膜半切','定位模切机','核对底纸与开窗'],
 ['激光标记','UV 打标机','复核位置与清晰度']]],
 ['表面与后处理','FINISHING',[
 ['去支撑与修整','精修工具组','去除残留并保护配合面'],
 ['去毛刺','倒角与研磨工具','检查锐边和划伤'],
 ['表面抛光','抛光台','核对光泽与纹理'],
 ['阳极氧化','阳极氧化线','核对色板及膜层要求']]],
 ['复合与贴合','LAMINATION',[
 ['涂布成膜','薄膜涂布机','检查膜厚一致性'],
 ['对位贴合','视觉对位压合机','检查气泡与偏移']]],
 ['织物电子','TEXTILES',[
 ['导电纱刺绣','电子刺绣机','核对走线连续性'],
 ['织物定形','热压机','检查形变与柔性']]],
 ['检验与测量','METROLOGY',[
 ['尺寸复核','卡尺 / 影像测量仪','记录图纸关键尺寸实测值'],
 ['显微检查','光学显微镜','检查外观与连接缺陷'],
 ['电气测试','万用表与测试夹具','核对导通与绝缘要求'],
 ['功能联调','功能测试工装','按确认功能清单逐项验证']]]
]
const names=families.map(x=>x[0])
const ops=families.flatMap(([family,,steps],group)=>steps.map(([name,device,check],idx)=>({group,key:group+'-'+idx,family,name,device,check})))
const caps=families.map(([name,,steps])=>[name,steps[0][1],'待验证',steps.map(x=>x[0]).join(' · ')])
const op=k=>({...ops.find(x=>x.key===k)})
const matchers=[/打印|增材|pla|stl|3mf|petg|树脂/i,/铝|机械|cnc|结构件|铣|减材/i,/印刷|直写/,/焊|装联|贴片|pcb/i,/封装|键合|微组装/,/总装|整机|合装|组装|试装/,/激光|模切|裁切/,/抛光|氧化|去毛刺/,/贴合|涂布/,/刺绣|织物/,/复核|测量|检测/]
function recommend(d){
 const text=[d.title,d.material,d.info].join(' ')
 const groups=new Set(matchers.flatMap((r,i)=>r.test(text)?[i]:[]))
 const primary=names.indexOf(d.kind)
 if(primary>=0)groups.add(primary)
 if(d.preferred)groups.add(op(d.preferred).group)
 const route=[]
 const add=(...ids)=>route.push(...ids)
 if(groups.has(0))add(...(/树脂|光固化|DLP/i.test(text)||/^0-[12]$/.test(d.preferred)?['0-1','0-2']:['0-0']),'7-0')
 if(groups.has(1)){add('1-0','1-1');if(/孔/.test(text))add('1-2');add('7-1')}
 if(groups.has(6))add(/胶膜/.test(text)?'6-1':/标记/.test(text)?'6-2':'6-0')
 if(/抛光/.test(text))add('7-2')
 if(/氧化/.test(text))add('7-3')
 if(groups.has(7)&&!route.some(k=>k.startsWith('7-')))add('7-1')
 if(groups.has(8))add('8-0','8-1')
 if(groups.has(2))add(/曲面/.test(text)?'2-1':'2-0','2-2')
 if(groups.has(9))add('9-0','9-1')
 if(groups.has(3))add(...(/手工/.test(text)?['3-3']:['3-0','3-1','3-2']))
 if(groups.has(4))add('4-0','4-1','4-2','4-3')
 if(groups.has(5)){add('5-0');if(groups.has(3)||/线束/.test(text))add('5-1');add('5-2')}
 if(d.preferred&&!route.includes(d.preferred))add(d.preferred)
 if(groups.has(0)||groups.has(1)||groups.has(6)||groups.has(10))add('10-0')
 if([2,3,4,9].some(i=>groups.has(i)))add('10-1','10-2')
 if(groups.has(5))add('10-3')
 return [...new Set(route)].map(op)
}
function plan(d){return '推荐工艺草案 · '+(recommend(d).map(x=>x.name).join(' → ')||'请先选定工艺方向')}
const logo=`<svg viewBox="0 0 64 64" fill="none"><defs><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#ffeec5"/><stop offset=".52" stop-color="#fbf9ff"/><stop offset="1" stop-color="#9e84ff"/></linearGradient></defs><g stroke="url(#metal)"><ellipse cx="32" cy="32" rx="31" ry="12" transform="rotate(-42 32 32)"/><path fill="url(#metal)" d="M6 9Q20 10 33 27Q45 13 56 9Q36 27 36 33Q46 48 58 55Q42 54 30 37Q17 50 6 55Q24 40 26 31Q17 18 6 9Z"/><path d="M11 8Q26 10 39 30T56 50"/></g><path fill="#f7dcaf" d="M49 1Q49 9 56 10Q49 11 49 19Q48 11 41 10Q48 9 49 1"/></svg>`
function motif(i){
 let lines=''
 for(let j=0;j<13;j++){
 const path=[
 'M0 -26 48 0 0 26 -48 0Z','M-38 21Q-38 -37 6 -28T37 23Q24 42 -38 21Z','M-56 16Q-33 -34 0 0T56 -16','M-44 -14C-12 -50 12 48 44 14C12 50 -12 -48 -44 -14Z'][i%4]
 const transforms=['translate(0 '+(j*3-18)+')','rotate('+j*7+') scale('+(1-j*.046)+')','translate(0 '+(j*3-18)+') rotate(-22)','rotate('+j*5+')']
 lines+='<path d="'+path+'" transform="'+transforms[i%4]+'" opacity="'+(.3+j*.055)+'"/>'
 }
 return '<svg class="motif" viewBox="-65 -55 130 110" fill="none" stroke="currentColor" stroke-width="1.15">'+lines+'</svg>'
}
function cards(n=4){return '<div class="grid">'+families.slice(0,n).map(([name,en,steps],i)=>`<button class="craft" onclick="about(${i})"><span>0${i+1}　/　${en}</span>${motif(i)}<b>${name} ↗</b><small>${steps.slice(0,2).map(x=>x[0]).join(' · ')}</small></button>`).join('').replace('010　','10　').replace('011　','11　')+'</div>'}
function about(i){modal(names[i],'<p class="muted">选择工序，带入制造助手</p>'+ops.filter(x=>x.group===i).map(x=>`<div class="list bar"><div><b>${x.name}</b><br><small>${x.device}</small></div>${btn('选用',"start("+i+",'"+x.key+"')")}</div>`).join('')+'<hr>'+pri('咨询这类工艺','start('+i+')'))}
function start(i,k){const c=newChat(i);c.draft.preferred=k||'';c.draft.title=k?op(k).name:'';c.log.push(caps[i][3]+'。请描述样件和要求。');save();go('chat')}
function home(){files=[];return `<div class="hero"><div class="wrap"><div class="intro"><div class="eyebrow">XIDIAN　 /　 FABRICATION STUDIO</div><h1>让想象<span>，</span>成形。</h1><p>仙电造物　·　从灵感到实物的智能制造工坊</p>${compose()}<div class="row quick">${[0,1,2,5].map(i=>btn(names[i],'start('+i+')')).join('')}</div></div></div></div>`+section('制造能力',cards(),btn('探索全部工艺 '+icon('next'),"go('cap')",'blue'))+section('造物社区',feed(3),btn('进入社区 '+icon('next'),"go('cases')",'blue'))}
function gallery(ex){return ex?community():section('制造能力','<p class="muted">选择工艺，查看细分工序与推荐设备。</p>'+cards(11))}


