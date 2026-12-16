const studies=[
 {art:3,title:'会流动的数字，磁流体时钟',author:'Zelf Koelman · Ferrolic',process:'磁场与显示',url:'https://www.designindaba.com/articles/creative-work/eccentric-ways-modern-designers-are-telling-time',summary:'如果时钟里的墨水能自己游动，一分钟会怎么翻过去？',principle:'Ferrolic 用电磁铁控制黑色磁流体，让液滴在透明窗口中聚散成报时数字。数字变化时，流体的运动也成了钟面的一部分。',lesson:'把翻页的瞬间拍成慢动作。找出液滴什么时候像笔画、什么时候像墨迹，再设计一套留白更宽的数字字形。',question:'如果只保留一个发光的刻度，你会怎样让液滴表示分钟？'},
 {art:4,title:'不接电线，点亮一座口袋小镇',author:'Adafruit · Wireless LED Kit',process:'无线供电',url:'https://www.adafruit.com/product/5140',summary:'房子从模型底座上拿起来就熄灯，放回去又亮了。',principle:'原作套件用感应耦合传递能量。每颗小灯都连着自己的接收线圈，不需要从底座引出独立电线。',lesson:'小镇是基于套件的创作设想。把灯分别放进车站、路灯和纸屋，在同一底座上交换位置。用相同曝光记录亮度，给模型画一张发光地图。',question:'旋转屋子、抬高地基或换个位置，哪种变化最明显？'},
 {art:5,title:'隔空弹琴，手指就是旋钮',author:'Moog · Theremini',process:'电场与声音',url:'https://api.moogmusic.com/sites/default/files/2023-05/Theremini_Manual_1.1.X_D_Web_050423.pdf',summary:'两只手不碰琴，分别控制音高和音量。',principle:'特雷门琴利用手与天线之间的电容变化感知动作。Theremini 的两支天线各管一个维度，一只手可以维持音高，另一只手改变音量。',lesson:'在桌面旁布置一列可移动的音阶标记。先听，再看手停在哪里，比较不同演奏者是否需要重新标定。',question:'如何让第一次接触它的人在一分钟内奏出三个音？'},
 {art:6,title:'让小球悬在空中当鼠标',author:'MIT Media Lab · ZeroN',process:'磁悬浮交互',url:'https://www.media.mit.edu/publications/zeron-mid-air-tangible-interaction-enabled-by-computer-controlled-magnetic-levitation/',summary:'把屏幕里的三维坐标变成一颗能在空中移动的球。',principle:'ZeroN 通过计算机控制的磁悬浮装置改变永磁体的空间位置，让看不见的计算结果有了实体。',lesson:'给悬浮球配一块显示轨迹的桌面，分别用俯视和侧视拍摄一段运动，让观众比较平面投影与真实高度。',question:'你想用它演示行星轨道、空间曲线，还是一段舞蹈？'},
 {art:7,title:'指尖上的 NFC 小灯',author:'Adafruit · NFC Nail Stickers',process:'近场感应',url:'https://www.adafruit.com/product/3781',summary:'一枚小到能贴在指甲上的线圈，让看不见的场变成闪光。',principle:'贴片靠附近读写器的射频场点亮 LED。它只显示有能量耦合过来，不传回身份数据，也不能代替标签或场强计。',lesson:'把贴片夹在透明书签里，做一张可转动的观察卡。固定读写器，比较不同角度下的亮灭范围。',question:'把线圈图案做成萤火虫的翅膀，会是什么效果？'},
 {art:8,title:'会自己折起来的软材料',author:'MIT · Programmable Soft Materials',process:'磁响应材料',url:'https://tlo.mit.edu/industry-entrepreneurs/available-technologies/printing-ferromagnetic-domains-programmable-soft',summary:'同一张柔软的薄片，可以在磁场里变出完全不同的轮廓。',principle:'研究团队在弹性材料中引入铁磁颗粒，再通过打印安排磁响应区域，让外部磁场触发预先设计的变形。',lesson:'做一套展示卡，把初始平面图、目标形状和实际侧影并列。用同一比例的方格纸比较变形幅度和回弹情况。',question:'一盏会开合的灯罩，能否用一整张材料实现？'},
 {title:'Glass I · 光的层纹',author:'MIT Media Lab / Neri Oxman 团队',url:'https://www.oxman.com/projects/glass-i',summary:'透明玻璃能把逐层成形的纹路投到桌面上。观察这组玻璃柱时，值得同时看实物轮廓与投影。',process:'玻璃增材制造',lesson:'做透光外壳时，可给同一件作品拍一组侧光与逆光照片，记录表面纹理对光影的影响。',art:0},
 {title:'Choir · 木偶合唱团',author:'teenage engineering',url:'https://teenage.engineering/products/choir',summary:'八个木偶各有声部。轻敲可以让它们开始歌唱，倾斜身体可以调节音量。',process:'木质外壳与交互电子集成',lesson:'把控制动作融入物体形态。做交互原型时，可以先观察第一次接触它的人会自然做出哪些动作。',art:1},
 {title:'Silk Pavilion I · 丝之穹顶',author:'MIT Media Lab / Neri Oxman 团队',url:'https://www.oxman.com/projects/silk-pavilion-i',summary:'机器人铺设的支撑网络与蚕丝共同形成一座穹顶。由远及近看，几何分区和纤维密度呈现出两种尺度。',process:'数字编织与纤维结构',lesson:'展示轻质结构时，可以把整体受光效果和局部纤维连接方式放在一起。',art:2}
]
const posts=()=>[...db.posts,...studies]
function cover(p){
 if(p.url&&p.art>=3)return '<div class="art em em'+p.art+'" style="--cx:'+((p.art-3)%2)+';--cy:'+Math.floor((p.art-3)/2)+'"></div>'
 if(p.url)return '<div class="art art'+p.art+'"></div>'
 if(p.cover)return '<img class="art" src="'+esc(p.cover)+'" alt="作品封面">'
 return '<div class="art placeholder">XD FAB　 /　 制作笔记</div>'
}
let tab='电磁灵感'
function feed(n=Infinity){
 const full=n===Infinity
 const entries=posts().map((p,i)=>({p,i})).filter(({p})=>!full||tab==='全部'||(tab==='电磁灵感'&&p.art>=3)||(tab==='成员作品'&&!p.url)||(tab==='跨界设计'&&p.art<3))
 return '<div class="feed">'+(entries.slice(0,n).map(({p,i})=>`<button class="card" onclick="story(${i})">${cover(p)}<div><small>${p.url?'外部灵感':'成员创作'}　/　${esc(p.process)}</small><h3>${esc(p.title)}</h3><p class="teaser">${esc(p.summary)}</p><div class="bar"><small>${esc(p.author)}</small><span>♡ ${p.likes?.length||0}　◯ ${p.comments?.length||0}</span></div></div></button>`).join('')||'<p>还没有成员作品，欢迎分享第一篇制作笔记。</p>')+'</div>'
}
function community(){
 return section('造物社区','<p class="muted">让电磁现象看得见、听得到、摸得着。外部作品配图为 AI 示意，实物请查看原作。</p><div class="row tabs">'+['电磁灵感','成员作品','跨界设计','全部'].map(t=>btn(t,"tab='"+t+"';render()",tab===t?'active':'')).join('')+'</div>'+feed(),pri('＋ 分享作品','publish()'))
}
function story(i){
 const p=posts()[i]
 const block=(name,value)=>value?'<h3>'+name+'</h3><p class="pre">'+esc(value)+'</p>':''
 modal(esc(p.title),cover(p)+'<p>'+esc(p.author)+'　'+(p.url?'<a target="_blank" rel="noopener noreferrer" class="blue" href="'+p.url+'">查看原作 ↗</a> · AI 示意图':'')+'</p><p>'+esc(p.summary)+'</p>'+tag(p.process)+' '+tag(p.level||'')+' '+tag(p.duration||'')+' '+tag(p.budget||'')+'<hr>'+
 block('工作原理',p.principle)+block('材料与工具',p.parts)+block('制作过程',p.steps)+block('实测结果',p.result)+block(p.url?'可以试试的改造':'制作经验与踩坑',p.lesson)+block('留给大家的问题',p.question)+
 (p.link?'<a class="blue" rel="noopener noreferrer" target="_blank" href="'+esc(p.link)+'">资料与设计文件 ↗</a><hr>':'')+
 btn((p.likes?.includes(db.user)?'♥ 已赞':'♡ 点赞')+' '+(p.likes?.length||0),'like('+i+')')+'<hr>'+form('comment','<input hidden name="i" value="'+i+'">'+field('讨论','msg','',null,'required maxlength="500"'),'发表评论')+(p.comments||[]).map(m=>'<div class="list">'+esc(m.author)+' · '+esc(m.msg)+'</div>').join(''))
 dlg.scrollTop=0
}
function interact(i,fn){
 const p=posts()[i]
 if(p.url){p.likes??=[];p.comments??=[]}
 fn(p)
 if(p.url)db.reactions[p.art]={likes:p.likes,comments:p.comments}
 save();render();story(i)
}
function like(i){interact(i,p=>{p.likes=p.likes.includes(db.user)?p.likes.filter(v=>v!==db.user):[...p.likes,db.user]})}
function comment({i,msg}){if(msg.trim())interact(+i,p=>p.comments.unshift({author:db.user,msg}))}
function publish(){
 const input=(name,key,hint,kind=null,required='')=>field(name,key,'',kind,required+' placeholder="'+hint+'"')
 modal('分享作品',form('publishLocal',
 '<p class="muted">先填三项基本信息就能发布。展开制作笔记可以补充实验细节。</p>'+
 input('作品名 *','title','例如，无线发光的小火车',null,'required maxlength="50"')+
 input('一句话介绍 *','summary','它能做什么？最有意思的瞬间是什么？','area','required maxlength="250"')+
 input('主要工艺 *','process','如 PCB 制板、3D 打印、手工焊接',null,'required maxlength="80"')+
 '<label>作品封面（PNG / JPEG，500 KB 以内）<input id="cover" type="file" accept="image/jpeg,image/png"></label>'+
 '<details class="notebook"><summary>＋ 制作笔记 · 原理、用料、步骤和测试</summary>'+
 field('难度','level','',['','入门','进阶','有挑战'])+
 '<div class="two">'+input('制作时间','duration','如 2 个周末')+input('花费','budget','如 约 100 元')+'</div>'+
 input('工作原理','principle','什么现象让它动起来、亮起来或发出声音？','area')+
 input('材料与工具','parts','可逐行写元件型号、数量、工具与替代品','area')+
 input('制作步骤','steps','按实际顺序记录，如画板、打样、焊接、装壳','area')+
 input('测试结果','result','测量条件、数据、与预期的差别','area')+
 input('踩坑和改进','lesson','哪里返工了？下次准备怎么改？','area')+
 input('想请教大家的问题','question','比如，怎样让灯在转弯时也能保持亮度？')+
 input('公开资料链接','link','https://…',null,'type="url" pattern="https://.+"')+'</details>'+
 '<label><input type="checkbox" required> 我有权分享，内容不含保密资料</label>','发布到本机社区'))
 dlg.classList.add('wide');dlg.scrollTop=0
}
async function publishLocal(d){
 const f=$('#cover').files[0]
 if(f){
 if(f.size>500000||!['image/png','image/jpeg'].includes(f.type))return toast('请选择 500 KB 内的 PNG 或 JPEG')
 d.cover=await new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(f)})
 }
 db.posts.unshift({...d,author:db.user,likes:[],comments:[]})
 if(JSON.stringify(db).length>1950000){db.posts.shift();return toast('本机空间不足，请减少图片大小')}
 tab='成员作品';save();render()
}
