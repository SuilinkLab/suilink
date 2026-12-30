#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {writeFileSync} from 'node:fs';
import {transport,promptHidden} from './local.cjs';
import {profiles,readProfile} from './adapters.cjs';
import {suggestFamily,explainLink} from './core.cjs';
import {summary,validAP} from './metrics.cjs';
import support from './support.cjs';
const version='1.0.0-rc.2';
const commands=['capabilities','traffic','identify','status','devices','latency','speed','diagnose','report','preview'];
const flags={samples:'string',ap:'string',demo:'boolean',gateway:'string',via:'string',profile:'string',authorized:'boolean',names:'boolean',json:'boolean',lang:'string',help:'boolean',version:'boolean'};
const risks={
  speedtest:['外网测速会消耗流量，并向测速服务暴露公网地址。本命令只说明风险，未启动测速。','An external capacity test consumes data and exposes your public address to the provider. This preview starts no test.'],
  wifi:['更改 Wi-Fi 名称或密码可能断开所有终端。准备好重新连接。','Changing network name or password may disconnect everyone. Prepare to reconnect.'],
  reboot:['重启会中断所有人的连接。请先保存工作。','Restarting disconnects everyone. Save open work first.'],
  switch:['切换网络可能掉线或产生漫游费。先核对套餐和覆盖。','A network switch may disconnect users or incur roaming fees. Check the plan and coverage.'],
  block:['拉黑可能导致无法管理。请先在原厂后台核实设备归属。','Blocking may lock you out. Verify ownership in the vendor console.'],
  limit:['限速会影响其他用户。请核对目标和速率单位。','Rate limits affect others. Verify the target and rate units.']
};
let en=process.argv.includes('en');
const tr=(cn,english)=>en?english:cn;
const fail=(cn,english)=>{throw Object.assign(Error(),{safe:tr(cn,english)})};
async function main(){
  const keys=process.argv.slice(2).filter(x=>x.startsWith('--')).map(x=>x.split('=')[0]);
  if(new Set(keys).size!==keys.length)throw Error();
  const {values:v,positionals:p}=parseArgs({allowPositionals:true,options:Object.fromEntries(Object.entries(flags).map(([k,type])=>[k,{type}]))});
  en=v.lang==='en';
  if(v.version)return console.log('Suilink '+version);
  if(v.help||!p.length)return console.log('Suilink · '+tr('随联 只读网络助手','Local read-only assistant')+'\n'+
    'node scripts/suilink.mjs <'+commands.join('|')+'>\n  --demo | --authorized --gateway <LAN IPv4> [--via <interface>] [--profile '+profiles.join('|')+']\n  [--lang en|zh] [--json] [--names (devices, TTY)]\n  capabilities [--profile ID] | traffic [--samples 1..5] | devices --profile wrt --ap <interface>\n  preview wifi|reboot|switch|block|limit|speedtest\n'+
    tr('凭据只在本机交互终端输入。traffic 和旧命令 speed 只看接口总流量。外网测速仅预览。','Enter credentials only in a local interactive terminal. Traffic and speed read aggregate counters. External tests are preview only.'));
  const [cmd,action]=p;
  if(!commands.includes(cmd)||!['en','zh',undefined].includes(v.lang)||p.length!==(cmd==='preview'?2:1))throw Error();
  const traffic=['speed','traffic'].includes(cmd);
  if(v.samples!==undefined&&(!traffic||!(/^[1-5]$/.test(v.samples))))throw Error();
  const samples=Number(v.samples??1);
  if(v.ap!==undefined&&(v.demo||v.profile!=='wrt'||!['devices','report'].includes(cmd)||!validAP(v.ap)))throw Error();
  if(v.via!==undefined&&!v.via)throw Error();
  if(cmd==='capabilities'){
    if(keys.some(k=>!['--profile','--json','--lang'].includes(k))||(v.profile!==undefined&&!profiles.includes(v.profile)))throw Error();
    const rows=(v.profile?[v.profile]:profiles).map(profile=>{
      const [evidence,family,zh,english]=support[profile];
      return {profile,family,evidence,scope:tr(zh,english)};
    });
    return console.log(v.json?JSON.stringify({source:'offline',version,profiles:rows}):
      rows.map(r=>r.profile+' · '+r.family+'  '+r.scope).join('\n'));
  }
  if(cmd==='preview'){
    if(!Object.hasOwn(risks,action)||keys.some(k=>!['--json','--lang'].includes(k)))throw Error();
    const risk=risks[action][en?1:0];
    return console.log(v.json?JSON.stringify({action,risk,writeAllowed:false}):risk+(action==='speedtest'?'':'\n'+tr('仅预览。未执行，需在原厂后台核对并确认。','Preview only. Nothing executed. Review and confirm in the vendor console.')));
  }
  const demo=!!v.demo;
  if(v.names&&(cmd!=='devices'||v.json||!process.stdout.isTTY||!process.stdin.isTTY))throw Error();
  if(demo&&(v.gateway!==undefined||v.via!==undefined||v.authorized||
    (v.profile!==undefined&&!['f265','wrt'].includes(v.profile))))throw Error();
  if(!demo&&(!v.authorized||!v.gateway))fail('请明确授权并指定自有局域网设备，或使用 --demo。','Use --demo or explicitly authorize one owned local gateway.');
  const probe=['identify','latency'].includes(cmd),mode=demo?(v.profile||'f265'):v.profile;
  if(!demo&&(probe?v.profile!==undefined:!profiles.includes(mode)))fail('请核对 --profile。识别和延迟命令无需型号。','Check --profile. Omit it for identify and latency.');
  if(v.names&&mode!=='f265')throw Error();
  if(!demo&&cmd==='devices'&&mode==='wrt'&&!v.ap)fail('请用 --ap 指定已知的 AP 接口名。','Supply one known AP interface with --ap.');
  if(!demo&&cmd==='devices'&&!['f265','wrt'].includes(mode))fail('此适配器未提供设备清单。','No client list for this adapter.');
  if(!demo&&traffic&&!['f265','huawei','wrt','zte'].includes(mode))fail('此适配器无流量计数器。','Counters unavailable on this adapter.');
  let call;
  if(!demo)try{call=transport(v.gateway,v.via)}catch{fail('只接受单个同网段私有 IPv4。多网卡时指定 --via。','Use a single directly connected private IPv4. Select --via if ambiguous.')}
  const check=['latency','report','diagnose'].includes(cmd),measure=traffic||['diagnose','report'].includes(cmd);
  const wantDevices=cmd==='devices'||cmd==='report';
  const m={source:demo?'demo':'local',command:cmd};
  if(check||cmd==='identify'){
    const times=[];let candidate;
    const n=cmd==='identify'?1:3;
    for(let i=0;i<n;i++){
      if(demo){candidate=mode;times.push([11,14,12][i]);continue}
      const t=performance.now();
      try{
        const r=await call('',{tls:mode==='wrt'});
        if(![200,401,403].includes(r.status))throw Error();
        candidate=suggestFamily(r.body);times.push(Math.round(performance.now()-t));
      }catch{}
    }
    if(cmd==='identify')m.candidate=candidate||'unknown';
    else {m.ms=times.length?times.sort((a,b)=>a-b)[Math.floor(times.length/2)]:null;m.failed=n-times.length}
    if(!times.length&&probe){m.gatewayFailed=true;process.exitCode=2}
  }
  if(!probe){
    const ask=async()=>({username:await promptHidden(tr('管理账号（隐藏） ','Account (hidden) ')),password:await promptHidden(tr('管理密码（隐藏） ','Password (hidden) '))});
    let x;
    if(demo){
      const series=Array.from({length:samples},(_,i)=>({ms:2100,down:350000+10000*i,up:30000+1000*i}));
      const rate={down:350000+5000*(samples-1),up:30000+500*(samples-1),samples:series};
      x=mode==='wrt'?{connected:true,uptime:18000,rate,apScoped:wantDevices,...(wantDevices?{
        clients:2,devices:[{slot:1,link:'Wi-Fi',seconds:60,down:4000,up:800},{slot:2,link:'Wi-Fi',seconds:1}]
      }:{})}:{bars:1,battery:68,signal:-99,mode:'4G',connected:true,uptime:7200,clients:2,carrier:tr('示例网络','Example Telecom'),devices:[{slot:1,link:'Wi-Fi',seconds:240},{slot:2,link:'Wi-Fi',seconds:125}],names:['Demo phone','Demo tablet'],rate};
    }
    else try{x=await readProfile(mode,call,ask,wantDevices,measure,{samples,ap:v.ap})}catch{
      fail('未取得有效读数。请核对型号、管理权限和网络，OpenWrt 还需可信 HTTPS。已停止，无自动重试。','No valid reading. Check model, network, credentials and trusted HTTPS for OpenWrt. Stopped without retry.');
    }
    m.profile=mode;
    for(const k of ['recognitionOnly','mode','carrier','connected','bars','signal','battery','uptime','clients'])if(x[k]!=null)m[k]=x[k];
    if(x.clients!=null)m.clientScope=x.apScoped?'single-ap':'wifi';
    if(wantDevices){
      m.devices=x.devices??null;
      if(x.devices)m.listed=summary(x.devices);
      if(x.apUnavailable){
        m.apUnavailable=true;
        if(cmd==='devices')process.exitCode=2;
      }
      if(x.apScoped)m.stationRateScope='ap-link-bytes-per-second';
    }
    if(v.names&&Array.isArray(m.devices))m.devices.forEach((d,i)=>d.label=(x.names[i]||'').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,40));
    if(measure){
      m.externalSpeedTest=false;
      m.rateScope=x.rate?'aggregate-interface-bytes-per-second':'unavailable';
      if(x.rate)Object.assign(m,x.rate);
    }
    if(traffic&&!x.rate)fail('计数器不可用或已重置，请稍后再测。','Counters unavailable or reset. Measure again later.');
    if(cmd==='diagnose'||cmd==='report')m.advice=explainLink({...m,charging:x.charging},en);
  }
  if(m.gatewayFailed)m.advice=explainLink(m,en);
  const labels={
    profile:['适配器','Profile'],candidate:['可能的系列，需确认','Suggested family, confirm manually'],recognitionOnly:['只支持识别','Recognition only'],mode:['网络','Network'],carrier:['运营商','Carrier'],connected:['外网在线','WAN up'],bars:['信号格','Signal bars'],signal:['信号 dBm','Signal dBm'],battery:['电量 %','Battery %'],uptime:['运行秒数','Uptime s'],clients:m.clientScope==='single-ap'?['此 AP 已授权设备数','Authorized devices on this AP']:['Wi-Fi 设备数','Wi-Fi devices'],ms:['管理页响应中位数 ms','Median admin response ms'],failed:['失败请求数','Failed requests'],down:['平均下行 B/s','Mean down B/s'],up:['平均上行 B/s','Mean up B/s']
  };
  const lines=[demo?tr('随联 · 离线模拟','Suilink · Offline simulation'):tr('随联 · 本次局域网读取','Suilink · Local reading')];
  for(const [k,t] of Object.entries(labels))if(m[k]!=null)lines.push(tr(...t)+'  '+(typeof m[k]==='boolean'?(m[k]?tr('是','Yes'):tr('否','No')):m[k]));
  if(m.clients!=null||m.listed)lines.push(tr('设备数不能推断人数。清单与状态可能在不同时刻读取。','Device counts cannot identify people. The list and status may be sampled at different times.'));
  if(m.listed)lines.push(tr('清单分组','Listed links')+'  Wi-Fi '+m.listed.wifi+' · USB '+m.listed.usb+' · '+tr('未知','Unknown')+' '+m.listed.unknown);
  if(m.devices===null)lines.push(m.apUnavailable?tr('无法核实该 AP 的清单。请核对接口名、Master 模式和 iwinfo 读取权限。','AP list unavailable. Check interface name, Master mode and iwinfo read access.'):tr('设备清单不可用','Client list unavailable'));
  for(const d of m.devices||[])lines.push('#'+d.slot+'  '+(d.link==='unknown'?tr('未知','Unknown'):d.link)+'  '+(d.label?d.label+'  ':'')+(d.seconds==null?'—':d.seconds+' s')+
    (d.down==null?'':'  ↓ '+d.down+' B/s  ↑ '+d.up+' B/s'));
  if(m.stationRateScope)lines.push(tr('仅含指定 AP 的无线流量，可能包含局域网传输。读数不足时省略单台速率。','Only the selected AP. Link rates can include LAN traffic. Missing rates have insufficient evidence.'));
  if(m.profile==='f265'&&wantDevices)lines.push(tr('没有可靠的单设备流量，无法判断哪台设备占用最多。','No reliable per-device counters. Cannot rank usage.'));
  if(m.samples?.length>1)m.samples.forEach((s,i)=>lines.push('  '+(i+1)+' · '+s.ms+' ms  ↓ '+s.down+' B/s  ↑ '+s.up+' B/s'));
  if(measure&&!m.samples)lines.push(tr('本次没有有效流量读数。','No valid traffic sample.'));
  if(measure)lines.push(tr('接口总流量来自计数器差值，未进行外网测速。','Aggregate interface traffic comes from counters. No Internet speed test ran.'));
  if(m.advice)lines.push(...m.advice);
  if(cmd==='report'){
    const dest='suilink-'+(demo?'demo':'local')+'.json';
    try{writeFileSync(dest,JSON.stringify(m,null,2)+'\n',{mode:0o600,flag:'wx'})}catch{fail('无法新建报告。请检查写权限或移走旧文件。','Cannot create report. Check permissions or move the previous file.')}
    lines.push(dest);
  }
  console.log(v.json?JSON.stringify(m):lines.join('\n'));
}
main().catch(e=>{console.error(e.safe||tr('参数或操作被拒绝。使用 --help 查看只读命令。','Request denied. Use --help for read-only commands.'));process.exitCode=1});

