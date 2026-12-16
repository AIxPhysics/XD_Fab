// Each row describes one operation, a suggested resource and its inspection point.
const families=[
 ['3D 打印','ADDITIVE',[
 ['熔融沉积成形','拓竹 H3C','核对打印方向、轮廓及层间完整性'],
 ['光固化成形','DLP 光固化打印机','核对细节与尺寸收缩'],
 ['清洗与二次固化','清洗固化一体机','检查残留与翘曲']]],
 ['CNC 机加工','SUBTRACTIVE',[
 ['坯料粗加工','数控加工中心','核对基准与加工余量'],
 ['轮廓精铣','三轴 CNC','复核关键配合面'],
 ['孔位精加工','数控钻铣机','按图检查孔距与孔径']]],
 ['电路与图案印刷','PRINTING',[
 ['平面图形印刷','丝网印刷机','检查边缘与连续性'],
 ['曲面直写','多轴电子直写平台','检查曲面定位与图形完整性'],
 ['印层固化','控温热台','核对材料规范与附着情况']]],
 ['SMT 贴片','JOINING',[
 ['焊膏印刷','锡膏印刷台','核对焊盘覆盖情况'],
 ['元件贴装','贴片机','核对位号、极性与方向'],
 ['回流焊接','回流焊炉','检查焊点、桥连与偏移'],
 ['焊点检查','自动光学检测仪','按装配图核对缺件和焊点外观']]],
 ['芯片封装','PACKAGING',[
 ['固晶定位','显微定位台','核对位置和方向'],
 ['引线键合','S-450W 楔焊键合机','检查互连与线形'],
 ['点胶封装','BY983A 点胶阀','检查胶层覆盖与溢胶'],
 ['封装固化','控温热台','核对胶材固化记录']]],
 ['整机组装','ASSEMBLY',[
 ['结构试装','装配工装','核对间隙、干涉及装配方向'],
 ['线束连接','压接与导通工装','核对端口与连线'],
 ['整机合装','扭矩工具与装配台','检查紧固与活动范围']]],
 ['激光切割与打标','CUTTING',[
 ['轮廓切割','激光切割机','检查切边与外形'],
 ['胶膜半切','定位模切机','核对底纸与开窗'],
 ['激光标记','UV 打标机','复核位置与清晰度']]],
 ['打磨与表面处理','FINISHING',[
 ['去支撑与修整','精修工具组','去除残留并保护配合面'],
 ['去毛刺','倒角与研磨工具','检查锐边和划伤'],
 ['表面抛光','抛光台','核对光泽与纹理'],
 ['阳极氧化','阳极氧化线','核对色板及膜层要求']]],
 ['涂层与贴膜','LAMINATION',[
 ['涂布成膜','薄膜涂布机','检查膜厚一致性'],
 ['对位贴合','视觉对位压合机','检查气泡与偏移']]],
 ['电子刺绣','TEXTILES',[
 ['导电纱刺绣','电子刺绣机','核对走线连续性'],
 ['织物定形','热压机','检查形变与柔性']]],
 ['检测与调试','METROLOGY',[
 ['尺寸复核','卡尺 / 影像测量仪','记录图纸关键尺寸实测值'],
 ['显微检查','光学显微镜','检查外观与连接缺陷'],
 ['电气测试','万用表与测试夹具','核对导通与绝缘要求'],
 ['功能联调','功能测试工装','按确认功能清单逐项验证']]],
 ['PCB 制板','PCB',[
 ['线路成像与蚀刻','板厂成像与蚀刻线','按制板文件核对线路图形'],
 ['多层压合','板厂层压机','确认叠层顺序与厚度'],
 ['钻孔与孔金属化','板厂钻孔与沉铜线','核对孔位及层间连接'],
 ['阻焊与字符印刷','板厂阻焊及字符设备','核对开窗、位号和方向'],
 ['表面处理与成型','板厂表面处理及分板设备','核对焊盘表面及板框尺寸'],
 ['裸板电测','飞针测试机','按网络表检查开短路']]],
 ['芯片制造','WAFER',[
 ['晶圆加工与流片','晶圆代工线（工艺平台待确认）','由合作方核对版图版本、工艺平台与交付批次'],
 ['晶圆电测','探针台与芯片测试系统','按测试清单归档晶圆测试结果'],
 ['晶圆切割','晶圆划片机','确认裸片外形、边缘与编号']]],
 ['手工焊接与返修','SOLDER',[
 ['手工焊接','温控焊台','目检焊点与导通'],
 ['器件拆换','返修工作台','核对替换件和焊盘完整性']]]
]
const names=families.map(x=>x[0])
const ops=families.flatMap(([family,,steps],group)=>steps.map(([name,device,check],idx)=>({group,key:group+'-'+idx,family,name,device,check})))
const caps=families.map(([name,,steps])=>[name,steps[0][1],'待验证',steps.map(x=>x[0]).join(' · ')])
const op=k=>({...ops.find(x=>x.key===k)})
const matchers=[/打印|增材|pla|stl|3mf|petg|树脂/i,/铝合金|机械加工|cnc|结构件|铣|减材|机加工/i,/丝印电路|印刷电子|电路印刷|导电印刷|直写/,/SMT|贴片|回流焊|装联/i,/封装|键合|微组装/,/总装|整机|合装|(?<!微)组装|试装/,/激光|模切|裁切/,/抛光|氧化|去毛刺|打磨/,/贴合|涂布|贴膜/,/刺绣|织物/,/复核|测量|检测/,/pcb|制板|打板|裸板|电路板|gerber/i,/流片|晶圆|芯片制造|制造芯片|芯片加工|芯片打样/,/手焊|手工焊|焊接|返修|拆换/]
function inferGroups(text){
 const groups=new Set(matchers.flatMap((r,i)=>r.test(text)?[i]:[]))
 if(/不用贴片|无需贴片|不贴片|只做裸板/.test(text))groups.delete(3)
 if(/已有.{0,6}(pcb|板)|来板|自备.{0,4}板|不(用|需要)?制板|无需制板|只(做|要)?(贴片|焊接|smt)/i.test(text))groups.delete(11)
 if(groups.has(3)&&!/手焊|手工|返修|拆换/.test(text))groups.delete(13)
 return groups
}
function recommend(d){
 const text=[d.title,d.material,d.info].join(' ')
 const groups=inferGroups(text)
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
 if(groups.has(11)){
 add('11-0')
 if(/多层|四层|六层|八层|[4-9]层/.test(text)||d.preferred==='11-1')add('11-1')
 add('11-2','11-3','11-4','11-5')
 }
 if(groups.has(12))add('12-0','12-1','12-2')
 if(groups.has(4))add('4-0','4-1','4-2','4-3')
 if(groups.has(3))add('3-0','3-1','3-2','3-3')
 if(groups.has(13)){
 if(/返修|拆换/.test(text)||d.preferred==='13-1')add('13-1')
 add('13-0')
 }
 if(groups.has(5)){add('5-0');if(groups.has(3)||/线束/.test(text))add('5-1');add('5-2')}
 if(d.preferred&&!route.includes(d.preferred))add(d.preferred)
 if(groups.has(0)||groups.has(1)||groups.has(6)||groups.has(10))add('10-0')
 if([2,3,4,9,13].some(i=>groups.has(i)))add('10-1','10-2')
 if(groups.has(5))add('10-3')
 return [...new Set(route)].map(op)
}
function plan(d){return '推荐工艺草案 · '+(recommend(d).map(x=>x.name).join(' → ')||'请先选定工艺方向')}
const logo=`<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
 <defs>
  <linearGradient id="plate" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#fff9ee"/><stop offset=".5" stop-color="#ffda96"/><stop offset="1" stop-color="#ff9842"/></linearGradient>
  <linearGradient id="rail"><stop stop-color="#f98943"/><stop offset=".55" stop-color="#ffe4c2"/><stop offset="1" stop-color="#f39b47"/></linearGradient>
 </defs>
 <g stroke="url(#rail)" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M8 40 34 54Q40 57 46 54L72 40"/>
  <path d="M8 52 34 66Q40 69 46 66L58 59"/>
 </g>
 <circle cx="66" cy="55" r="4.3" fill="#ffe5b6"/>
 <path fill="url(#plate)" d="M8 23 33 9Q40 5 47 9L72 23Q80 28 72 33L47 47Q40 51 33 47L8 33Q0 28 8 23Z"/>
 <g stroke="#291d21" stroke-linecap="round" stroke-width="5.5">
  <path d="M24 19C36 19 44 37 56 37M24 37C36 37 44 19 56 19"/>
 </g>
 <g fill="#291d21"><circle cx="24" cy="19" r="4.1"/><circle cx="56" cy="19" r="4.1"/><circle cx="24" cy="37" r="4.1"/><circle cx="56" cy="37" r="4.1"/></g>
 </svg>`
// Presentation order is independent of persisted operation keys.
const tiles=[
 [0,'定制工装、复杂结构、玩具手办'],
 [1,'铝合金支架、精密夹具、散热底座'],
 [11,'天线板、传感器小板、多层控制板'],
 [3,'给电路板贴元件，试装小批量样板'],
 [12,'传感芯片、测试芯片和研究用裸片的流片打样'],
 [13,'焊排针、接线束、换接口，修复样板上的虚焊'],
 [4,'把裸芯片接到基板上，做成可安装的微型模块'],
 [5,'组装桌面机器人、交互装置和带外壳的电子样机'],
 [6,'切亚克力面板、做镂空模型、刻铭牌和编号'],
 [7,'修整打印件、给金属件倒角抛光或做彩色表面'],
 [2,'在薄膜或曲面外壳上印触摸按键、线路和电极'],
 [8,'制作防护贴膜、异形背胶和多层传感贴片'],
 [9,'把导电线绣进手套、布艺开关和发光服饰'],
 [10,'检查零件尺寸、电路通断和整机功能，定位装配问题']
]
function cards(n=4){
 return '<div class="grid">'+tiles.slice(0,n).map(([i,use],j)=>`<button class="craft" onclick="about(${i})"><div class="toolpic t${j}" style="--cx:${j%4};--cy:${Math.floor(j/4)}"></div><div class="toolinfo"><b>${names[i]} ${icon('next')}</b><small>${use}</small></div></button>`).join('')+'</div>'
}
function about(i){
 modal(names[i],'<p>'+tiles.find(t=>t[0]===i)[1]+'</p><p class="muted">'+(i===12?'芯片流片按合作方工艺平台评估。封装、贴片可单独选择。':i===11?'制板交付裸板。需要装元件时，请同时说明 SMT 或手焊需求。':'选择工序，带入制造助手')+'</p>'+ops.filter(x=>x.group===i).map(x=>`<div class="list bar"><div><b>${x.name}</b><br><small>${x.device}</small></div>${btn('选用',"start("+i+",'"+x.key+"')")}</div>`).join('')+'<hr>'+pri('咨询这类工艺','start('+i+')'))
}
function start(i,k){const c=newChat(i);c.draft.preferred=k||'';c.draft.title=k?op(k).name:'';c.log.push(caps[i][3]+'。请描述样件和要求。');save();go('chat')}
function home(){files=[];return `<div class="hero"><div class="wrap"><div class="intro"><div class="eyebrow">XIDIAN　 /　 FABRICATION STUDIO</div><h1>让想象<span>，</span>成形。</h1><p>仙电造物　·　从灵感到实物的智能制造工坊</p>${compose()}<div class="row quick">${[0,11,3,12].map(i=>btn(names[i],'start('+i+')')).join('')}</div></div></div></div>`+section('制造能力',cards(),btn('探索全部工艺 '+icon('next'),"go('cap')",'blue'))+section('造物社区',feed(6),btn('进入社区 '+icon('next'),"go('cases')",'blue'))}
function gallery(ex){return ex?community():section('制造能力','<p class="muted">从想做的东西找到工艺，点开查看工序与设备建议。图片均为示意。</p>'+cards(tiles.length))}


if(typeof module!=='undefined') module.exports={ops,names}
