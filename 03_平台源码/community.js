const studies=[
 {title:'Glass I · 光的层纹',author:'MIT Media Lab / Neri Oxman 团队',url:'https://www.oxman.com/projects/glass-i',summary:'透明玻璃能把逐层成形的纹路投到桌面上。观察这组玻璃柱时，值得同时看实物轮廓与投影。',process:'玻璃增材制造',lesson:'做透光外壳时，可给同一件作品拍一组侧光与逆光照片，记录表面纹理对光影的影响。',art:0},
 {title:'Choir · 木偶合唱团',author:'teenage engineering',url:'https://teenage.engineering/products/choir',summary:'八个木偶各有声部。轻敲可以让它们开始歌唱，倾斜身体可以调节音量。',process:'木质外壳与交互电子集成',lesson:'把控制动作融入物体形态。做交互原型时，可以先观察第一次接触它的人会自然做出哪些动作。',art:1},
 {title:'Silk Pavilion I · 丝之穹顶',author:'MIT Media Lab / Neri Oxman 团队',url:'https://www.oxman.com/projects/silk-pavilion-i',summary:'机器人铺设的支撑网络与蚕丝共同形成一座穹顶。由远及近看，几何分区和纤维密度呈现出两种尺度。',process:'数字编织与纤维结构',lesson:'展示轻质结构时，可以把整体受光效果和局部纤维连接方式放在一起。',art:2}
]
const posts=()=>[...db.posts,...studies]
function cover(p){
 if(p.url)return '<div class="art art'+p.art+'"></div>'
 if(p.cover)return '<img class="art" src="'+esc(p.cover)+'" alt="作品封面">'
 return '<div class="art placeholder">'+motif(2)+'</div>'
}
function feed(n=Infinity){return '<div class="feed">'+posts().slice(0,n).map((p,i)=>`<button class="card" onclick="story(${i})">${cover(p)}<div><small>${p.url?'外部灵感 · 概念配图':'成员创作'}　/　${esc(p.process)}</small><h3>${esc(p.title)}</h3><div class="bar"><small>${esc(p.author)}</small><span>♡ ${p.likes?.length||0}　◯ ${p.comments?.length||0}</span></div></div></button>`).join('')+'</div>'}
function community(){return section('造物社区','<p class="muted">分享你的作品和过程。外部项目配图为 AI 示意，实物请查看原作。</p>'+feed(),pri('＋ 分享作品','publish()'))}
function story(i){
 const p=posts()[i]
 modal(esc(p.title),cover(p)+'<p>'+esc(p.author)+'　'+(p.url?'<a target="_blank" rel="noopener noreferrer" class="blue" href="'+p.url+'">查看原作 ↗</a> · AI 示意图':'')+'</p><p>'+esc(p.summary)+'</p><b>'+esc(p.process)+'</b><p class="pre">'+esc(p.lesson)+'</p>'+btn((p.likes?.includes(db.user)?'♥ 已赞':'♡ 点赞')+' '+(p.likes?.length||0),'like('+i+')')+'<hr>'+form('comment','<input hidden name="i" value="'+i+'">'+field('讨论','msg','',null,'required maxlength="500"'),'发表评论')+(p.comments||[]).map(m=>'<div class="list">'+esc(m.author)+' · '+esc(m.msg)+'</div>').join(''))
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
function publish(){modal('分享作品',form('publishLocal',field('作品名','title','',null,'required maxlength="50"')+field('你解决了什么问题？','summary','','area','required')+field('材料与工艺','process','',null,'required')+field('制作过程、成果与经验','lesson','','area','required')+'<label>作品图（可选，PNG / JPEG，500 KB 以内）<input id="cover" type="file" accept="image/jpeg,image/png"></label><label><input type="checkbox" required> 我有权分享，内容不含保密资料</label>','发布到本机社区'))}
async function publishLocal(d){
 const f=$('#cover').files[0]
 if(f){
 if(f.size>500000||!['image/png','image/jpeg'].includes(f.type))return toast('请选择 500 KB 内的 PNG 或 JPEG')
 d.cover=await new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(f)})
 }
 db.posts.unshift({...d,author:db.user,likes:[],comments:[]})
 if(JSON.stringify(db).length>1950000){db.posts.shift();return toast('本机空间不足，请减少图片大小')}
 save();render()
}
