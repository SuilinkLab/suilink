#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {writeFileSync} from 'node:fs';
import {transport,promptHidden} from './local.cjs';
import {profiles,readProfile} from './adapters.cjs';
import {suggestFamily,explainLink} from './core.cjs';
const commands=['identify','status','devices','latency','speed','diagnose','report','preview'];
const flags={demo:'boolean',gateway:'string',via:'string',profile:'string',authorized:'boolean',names:'boolean',json:'boolean',lang:'string',help:'boolean',version:'boolean'};
const risks={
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
  const {values:v,positionals:p}=parseArgs({allowPositionals:true,options:Object.fromEntries(Object.entries(flags).map(([k,type])=>[k,{type}]))});
  en=v.lang==='en';
  if(v.version)return console.log('Suilink 1.0.0-rc.1');
  if(v.help||!p.length)return console.log('Suilink · '+tr('随联 只读网络助手','Local read-only assistant')+'\n'+
    'node scripts/suilink.mjs <'+commands.join('|')+'>\n  --demo | --authorized --gateway <LAN IPv4> [--via <interface>] [--profile '+profiles.join('|')+']\n  [--lang en|zh] [--json] [--names (devices, TTY)]\n  preview wifi|reboot|switch|block|limit\n'+
    tr('凭据只在本机交互终端输入。测速读取实际流量，不测宽带上限。','Enter credentials only in a local interactive terminal. Speed measures observed traffic, not capacity.'));
  const [cmd,action]=p;
  if(!commands.includes(cmd)||!['en','zh',undefined].includes(v.lang)||p.length!==(cmd==='preview'?2:1))throw Error();
  if(cmd==='preview'){
    if(!Object.hasOwn(risks,action)||v.gateway||v.authorized||v.profile||v.names||v.via)throw Error();
    const risk=risks[action][en?1:0];
    return console.log(v.json?JSON.stringify({action,risk,writeAllowed:false}):risk+'\n'+tr('仅预览。未执行，需在原厂后台核对并确认。','Preview only. Nothing executed. Review and confirm in the vendor console.'));
  }
  const demo=!!v.demo;
  if(v.names&&(cmd!=='devices'||v.json||!process.stdout.isTTY||!process.stdin.isTTY))throw Error();
  if(demo&&(v.gateway||v.via||v.profile||v.authorized))throw Error();
  if(!demo&&(!v.authorized||!v.gateway))fail('请明确授权并指定自有局域网设备，或使用 --demo。','Use --demo or explicitly authorize one owned local gateway.');
  const probe=['identify','latency'].includes(cmd),mode=demo?'f265':v.profile;
  if(!demo&&(probe?v.profile!==undefined:!profiles.includes(mode)))fail('请核对 --profile。识别和延迟命令无需型号。','Check --profile. Omit it for identify and latency.');
  if(!demo&&cmd==='devices'&&mode!=='f265')fail('此适配器未提供设备清单。','No client list for this adapter.');
  if(!demo&&cmd==='speed'&&!['f265','huawei','wrt','zte'].includes(mode))fail('此适配器无流量计数器。','Counters unavailable on this adapter.');
  let call;
  if(!demo)try{call=transport(v.gateway,v.via)}catch{fail('只接受单个同网段私有 IPv4。多网卡时指定 --via。','Use a single directly connected private IPv4. Select --via if ambiguous.')}
  const check=['latency','report','diagnose'].includes(cmd),measure=['speed','diagnose','report'].includes(cmd);
  const wantDevices=cmd==='devices'||cmd==='report';
  const m={source:demo?'demo':'local',command:cmd};
  if(check||cmd==='identify'){
    const times=[];let candidate;
    const n=cmd==='identify'?1:3;
    for(let i=0;i<n;i++){
      if(demo){candidate='f265';times.push([11,14,12][i]);continue}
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
    if(demo)x={bars:1,battery:68,signal:-99,mode:'4G',connected:true,uptime:7200,clients:2,carrier:tr('示例网络','Example Telecom'),devices:[{slot:1,seconds:240},{slot:2,seconds:125}],names:['Demo phone','Demo tablet'],rate:{down:350000,up:30000}};
    else try{x=await readProfile(mode,call,ask,wantDevices,measure)}catch{
      fail('未取得有效读数。请核对型号、管理权限和网络，OpenWrt 还需可信 HTTPS。已停止，无自动重试。','No valid reading. Check model, network, credentials and trusted HTTPS for OpenWrt. Stopped without retry.');
    }
    m.profile=mode;
    for(const k of ['recognitionOnly','mode','carrier','connected','bars','signal','battery','uptime','clients'])if(x[k]!=null)m[k]=x[k];
    if(wantDevices)m.devices=x.devices??null;
    if(v.names&&Array.isArray(m.devices))m.devices.forEach((d,i)=>d.label=(x.names[i]||'').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,40));
    if(measure&&x.rate)Object.assign(m,x.rate);
    if(cmd==='speed'&&!x.rate)fail('计数器不可用或已重置，请稍后再测。','Counters unavailable or reset. Measure again later.');
    if(cmd==='diagnose'||cmd==='report')m.advice=explainLink({...m,charging:x.charging},en);
  }
  if(m.gatewayFailed)m.advice=explainLink(m,en);
  const labels={
    profile:['适配器','Profile'],candidate:['可能的系列，需确认','Suggested family, confirm manually'],recognitionOnly:['只支持识别','Recognition only'],mode:['网络','Network'],carrier:['运营商','Carrier'],connected:['外网在线','WAN up'],bars:['信号格','Signal bars'],signal:['信号 dBm','Signal dBm'],battery:['电量 %','Battery %'],uptime:['运行秒数','Uptime s'],clients:['Wi-Fi 连接数','Wi-Fi clients'],ms:['管理页响应中位数 ms','Median admin response ms'],failed:['失败请求数','Failed requests'],down:['实测下行 B/s','Observed down B/s'],up:['实测上行 B/s','Observed up B/s']
  };
  const lines=[demo?tr('随联 · 离线模拟','Suilink · Offline simulation'):tr('随联 · 本次局域网读取','Suilink · Local reading')];
  for(const [k,t] of Object.entries(labels))if(m[k]!=null)lines.push(tr(...t)+'  '+(typeof m[k]==='boolean'?(m[k]?tr('是','Yes'):tr('否','No')):m[k]));
  if(m.devices===null)lines.push(tr('设备清单不可用','Client list unavailable'));
  for(const d of m.devices||[])lines.push('#'+d.slot+'  '+(d.link||'Wi-Fi')+'  '+(d.label||'')+'  '+(d.seconds==null?'—':d.seconds+' s'));
  if(measure)lines.push(tr('速率来自计数器差值，不代表带宽上限。','Rates are sampled traffic, not peak bandwidth.'));
  if(m.advice)lines.push(...m.advice);
  if(cmd==='report'){
    const dest='suilink-'+(demo?'demo':'local')+'.json';
    try{writeFileSync(dest,JSON.stringify(m,null,2)+'\n',{mode:0o600,flag:'wx'})}catch{fail('无法新建报告。请检查写权限或移走旧文件。','Cannot create report. Check permissions or move the previous file.')}
    lines.push(dest);
  }
  console.log(v.json?JSON.stringify(m):lines.join('\n'));
}
main().catch(e=>{console.error(e.safe||tr('参数或操作被拒绝。使用 --help 查看只读命令。','Request denied. Use --help for read-only commands.'));process.exitCode=1});

