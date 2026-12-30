const lang=document.getElementById('lang');
const translations=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.textContent]);
let en=false;
try {en=localStorage.getItem('suilink.lang')==='en'} catch {}
const expiry=Date.parse('2027-01-06T00:00:00+08:00');
const expired=Date.now()>=expiry;
function render(){
 document.documentElement.lang=en?'en':'zh-CN'; lang.textContent=en?'中文':'English';
 for(const [node,cn] of translations) node.textContent=en?node.dataset.en:cn;
 if(expired){document.getElementById('group-qr').hidden=true;document.getElementById('expired').hidden=false;}
}
lang.onclick=()=>{en=!en;try{localStorage.setItem('suilink.lang',en?'en':'zh')}catch{}render()};
render();
