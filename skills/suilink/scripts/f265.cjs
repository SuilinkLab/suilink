// Adapted from the Suilink phone client. Only fixed read operations.
module.exports=function createClient(nativeCall,digest,nonce){
let session=null;
const allowed=new Set(['status_info','homepage_info','device_management_info']);
async function signedHeader() {
  const a=session;
  if(!a)throw new Error('请重新登录。');
  const nc=(a.count++).toString(16).padStart(8,'0'),cn=nonce(),uri='/cgi/xml_action.cgi';
  const response=await digest([a.ha1,a.nonce,nc,cn,'auth',await digest('GET:'+uri)].join(':'));
  return 'Digest username="'+a.user+'", realm="'+a.realm+'", nonce="'+a.nonce+'", uri="'+uri+'", response="'+response+'", qop=auth, nc='+nc+', cnonce="'+cn+'"';
}
async function readPart(part) {
  if(!allowed.has(part))throw new Error('仅支持读取设备状态。');
  const result=await nativeCall('read',{part,authorization:await signedHeader()});
  if(result.status!==200||/UNAUTHORIZED|KICKOFF/.test(result.body))throw new Error('连接已失效，请重新登录。');
  const start=result.body.indexOf('{'),end=result.body.lastIndexOf('}');
  if(start<0||end<start)throw new Error('设备没有返回有效状态。');
  try{return JSON.parse(result.body.slice(start,end+1))}
  catch{throw new Error('设备返回了无法识别的数据。')}
}
async function signIn(info) {
  const r=await nativeCall('challenge');
  const challenge=r.challenge||'';
  const realm=challenge.match(/realm="([^"]+)"/i)?.[1],n=challenge.match(/nonce="([^"]+)"/i)?.[1];
  if(!/^Digest\b/i.test(challenge)||!realm||!n||! /qop="auth"/i.test(challenge)||/[\r\n]/.test(realm+n))
    throw new Error('当前网关与 MiFi-F265 的登录方式不匹配。');
  const user=encodeURIComponent(info.username);
  const ha1=await digest(user+':'+realm+':'+encodeURIComponent(info.password));
  info.password='';
  const cnonce=nonce(),response=await digest([ha1,n,'00000001',cnonce,'auth',await digest('GET:/cgi/protected.cgi')].join(':'));
  session={user,ha1,realm,nonce:n,count:1};
  const query='username='+user+'&realm='+encodeURIComponent(realm)+'&nonce='+encodeURIComponent(n)+'&response='+response+'&qop=auth&cnonce='+cnonce+'&temp=marvell';
  const result=await nativeCall('login',{query,authorization:await signedHeader()});
  if(result.status!==200||!result.body.includes('200 OK'))throw new Error('登录失败，请核对管理账号和密码。');
}
const validNumber=(v,min=-Infinity,max=Infinity)=>{if(v===undefined||v===null||v==='')return null;const n=Number(v);return Number.isFinite(n)&&n>=min&&n<=max?n:null};
function decode(v){if(typeof v!=='string'||v.length>512)return '';if(v.length&&v.length%4===0&&/^[0-9a-f]+$/i.test(v))return String.fromCharCode(...v.match(/.{4}/g).map(x=>parseInt(x,16)));return v}
function carrier(h){let n=String(h.iccid??'').slice(0,6);if(['898600','898602','898604','898607'].includes(n))return '中国移动';if(['898601','898606','898609','898688'].includes(n))return '中国联通';if(['898603','898611'].includes(n))return '中国电信';if(n==='898615')return '中国广电';return String(h.network_name||'').slice(0,48)||null}
function sanitize(s,h={},d={}) {
 const battery=validNumber(s.battery_percent,0,100), charge=String(s.battery_charge??'');
 const modes={'3':'2G','5':'3G','15':'3G','17':'4G'};
 const mode=Object.hasOwn(modes,String(s.sys_mode))?modes[String(s.sys_mode)]:null;
 return {battery:['2','3'].includes(charge)?100:battery,charging:charge==='1'||String(s.battery_charging)==='1',signal:validNumber(s.rssi,-160,-1),bars:validNumber(s.signal_quality,0,5),clients:/^\d{1,4}$/.test(String(s.wifi_clients_num))?validNumber(s.wifi_clients_num,0,1000):null,uptime:validNumber(s.run_seconds,0),mode,carrier:carrier(h),connected:h.connect_disconnect==null?null:h.connect_disconnect==='cellular',devices:Array.isArray(d.client_list)?d.client_list.filter(v=>v&&typeof v==='object'&&(String(v.s)==='1')&&v.ip!=='NA'&&v.ip!=='').slice(0,100).map((v,i)=>({name:decode(v.n).slice(0,60)||'设备 '+(i+1),type:String(v.ct??'').slice(0,20),seconds:validNumber(v.tf,0)})):null};
}

return {signIn,readPart,sanitize};
};
