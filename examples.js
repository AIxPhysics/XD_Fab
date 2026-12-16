// Only known examples are inserted. Sending always requires a user action.
const demoExamples={
 clear:'请用黑色 PLA 3D 打印 3 个桌面天线支架，底座 80 × 50 mm，明天下午交付。请给出工序和推荐设备。',
 vague:'我想知道机器人的夹爪抓东西时用了多大的力，但还没想好怎么做。',
 consult:'我已经有 PCB 裸板了，只做 SMT 贴片，需要准备哪些文件？'
}
const example=new URLSearchParams(location.search).get('example')
if(page==='home'&&Object.hasOwn(demoExamples,example)){
 const input=document.querySelector('#prompt')
 input.value=demoExamples[example]
 input.focus({preventScroll:true})
 history.replaceState(null,'',location.pathname+'#home')
}
