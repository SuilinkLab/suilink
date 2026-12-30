const el=id=>document.getElementById(id);
const words=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.innerHTML]);
const tabs=[...document.querySelectorAll('[data-view]')];
let en=false,index=0;
try{en=localStorage.getItem('suilink.lang')==='en'}catch{}
const txt=(cn,english)=>en?english:cn;
const list=[
  ['diagnose --demo','管理页 12 ms　 /　 蜂窝信号 1 格','Local 12 ms　 /　 1 signal bar','下行 350 kB/s','350 kB/s down','先试试把随身 Wi-Fi 移到窗边。手机上的 Wi-Fi 满格，也可能是热点收到的蜂窝信号太弱。','Try moving the hotspot near a window. Full Wi-Fi bars on your phone can hide a weak cellular link.'],
  ['devices --demo','模拟清单　 /　 设备数不能推断人数','Fictional list　 /　 Device count only','2 台设备在线','2 devices online','设备 1　 ·　 Wi-Fi　 ·　 4 分钟\n设备 2　 ·　 Wi-Fi　 ·　 2 分 5 秒','Device 1　 ·　 Wi-Fi　 ·　 4 min\nDevice 2　 ·　 Wi-Fi　 ·　 2 min 5 s'],
  ['preview switch','风险预览　 /　 未发送请求','Risk preview　 /　 No requests sent','切换可能导致掉线','A switch can interrupt service','先核对套餐、漫游费用和覆盖情况。若决定继续，请本人在原厂后台核实并确认。','Check coverage, roaming fees and your plan. Confirm any change yourself in the vendor console.'],
  ['traffic --demo --samples 3','模拟流量　 /　 3 段平均','Fictional traffic · 3 intervals','下行 360 kB/s','360 kB/s down','上行 31 kB/s。接口总流量包含其他设备的活动，未发起外网测速。','31 kB/s up. The interface can carry traffic from multiple devices. No external test ran.']
];
function render(){
 document.documentElement.lang=en?'en':'zh-CN';el('lang').textContent=en?'中文':'English';
 words.forEach(([node,zh])=>node.innerHTML=en?node.dataset.en:zh);
 tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(Number(tab.dataset.view)===index)));
 el('guide').href=en?'../README.md':'../README.zh-CN.md';
 const [cmd,a,b,c,d,e,f]=list[index];
 el('command').textContent='node scripts/suilink.mjs '+cmd+(en?' --lang en':'');
 el('result').innerHTML='<small>'+txt(a,b)+'</small><b>'+txt(c,d)+'</b>'+
 (index===0?'<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 50"><path d="M0 39 Q12 38 24 30 T56 36 T97 30 T156 29 T209 22 T241 23 T278 31 T310 12 T348 21 T400 16" fill="none" stroke="#50e5cf" stroke-width="3"/></svg>':'')+
 '<p>'+txt(e,f).replace('\n','<br>')+'</p>';
}
el('lang').onclick=()=>{en=!en;try{localStorage.setItem('suilink.lang',en?'en':'zh')}catch{}render()};
tabs.forEach(t=>t.onclick=()=>{index=Number(t.dataset.view);render()});
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('command').textContent);el('copy').textContent=txt('已复制','Copied')}
 catch{const r=document.createRange();r.selectNodeContents(el('command'));const s=getSelection();s.removeAllRanges();s.addRange(r);el('copy').textContent=txt('已选中','Selected')}
};
render()
