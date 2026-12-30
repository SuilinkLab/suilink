// Shared with Suilink mobile. No I/O, HTML execution or network access.
function suggestFamily(page) {
  const h=String(page).slice(0,120000);
  const t=(h.match(/<title\b[^>]*>([^<]{1,140})<\/title>/i)||[])[1]||'';
  const hits=[
    ['f265',/MiFi[- ]?F265/i.test(t)||(/LTE Wireless Router/i.test(t)&&/jquery-notion\.js/i.test(h)&&/js\/base\.js/i.test(h))],
    ['zte',/\bZTE\b|中兴/i.test(t)||/goform\/goform_get_cmd_process/i.test(h)],
    ['tozed',/Tozed|\bZLT\b/i.test(t)],
    ['huawei',/HiLink|HUAWEI|华为/i.test(t)],
    ['wrt',/OpenWrt|LuCI/i.test(t)||/cgi-bin\/luci\b/i.test(h)],
    ['mi',/小米路由|MiWiFi|Xiaomi/i.test(t)],
    ['asus',/ASUS(?:WRT| Router| Wireless Router)|华硕路由/i.test(t)],
    ['fritz',/FRITZ!Box/i.test(t)],
    ['tplink',/TP[- ]?LINK|普联/i.test(t)]
  ].filter(p=>p[1]);
  return hits.length===1?hits[0][0]:null;
}
function sampleDelta(a,b,ms){
  if(!a||!b||!Number.isFinite(ms)||ms<500||ms>60000)return null;
  const nums=[a.rx,a.tx,b.rx,b.tx];
  if(!nums.every(x=>Number.isSafeInteger(x)&&x>=0)||b.rx<a.rx||b.tx<a.tx)return null;
  return {down:Math.round((b.rx-a.rx)*1000/ms),up:Math.round((b.tx-a.tx)*1000/ms)};
}
function explainLink(x={},en=false){
  const why=[];
  const add=(cn,english)=>why.push(en?english:cn);
  if(x.stale||x.gatewayFailed){
    add('没有新读数。请先确认已连到自己的 Wi‑Fi，检查管理地址和本地网络权限，再重试。','No fresh sample. Check the selected Wi-Fi, gateway and local network permission. Retry.');
    return why;
  }
  if(x.recognitionOnly){
    add('仅能判断设备系列。请在原厂后台核对状态，无法据此判断掉线原因。','Family hint only. Check status in the vendor console before diagnosing a dropout.');
    return why;
  }
  if(x.clients!=null&&x.listed?.wifi!=null&&x.clients!==x.listed.wifi)
    add('Wi-Fi 计数和清单来自不同读数。请刷新核对，不要相加。','The Wi-Fi count and list differ. Refresh and compare them separately.');
  if(x.connected===false)add('路由器报告外网断开。先检查 WAN 线缆或 SIM 服务状态，再核对原厂后台。','Router reports WAN down. Check the WAN cable or SIM service, then the vendor page.');
  if(x.bars!=null&&x.bars<=1)add('蜂窝信号只有 '+x.bars+' 格。把设备移到窗边再比较，手机上的 Wi‑Fi 格数反映的是另一段连接。','Cell signal is at '+x.bars+(x.bars===1?' bar':' bars')+'. Move the hotspot near a window and compare. Phone Wi-Fi bars measure a different link.');
  if(x.failed===3)add('三次管理页请求均未取得有效响应。路由器接口仍可能可用，请核对管理页协议。','All three management page checks failed. The router API may still work. Check the management protocol.');
  else if(x.failed>0)add('部分网关请求没有成功。靠近路由器重试，管理页响应慢也可能影响读数。','Some gateway requests failed. Move closer and retry. A busy management page can affect the reading.');
  if(x.ms>=250)add('本地管理页响应偏慢。靠近路由器复测，同时暂停大流量任务作比较。','Local management response is slow. Move closer and compare with large transfers paused.');
  if(x.clients>=5)add('有 '+x.clients+' 台设备共享网络。查看连接清单，暂停大下载再比较，数量本身不能证明拥堵。',x.clients+' devices share this connection. Pause large downloads and compare. Count alone does not prove congestion.');
  if(x.battery!=null&&x.battery<=15&&!x.charging)add('电量仅剩 '+x.battery+'%，建议接电，避免低电量关机。','Battery is at '+x.battery+'%. Connect power to avoid a shutdown.');
  if(x.down===0&&x.up===0)add('采样期间没有流量。播放视频或进行正常下载时再测一次，空闲不能证明掉线。','No traffic during this sample. Repeat during normal use. Idle counters alone cannot prove an outage.');
  if(!why.length)add('现有读数无法定位瓶颈。对比另一台设备和另一个应用，区分单机问题与共同断网。','No clear cause in these samples. Compare a second device and another app to isolate the problem.');
  return why;
}
if(typeof module!=='undefined'&&module.exports)module.exports={suggestFamily,sampleDelta,explainLink};

