import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {suggestFamily,sampleDelta,explainLink} from '../skills/suilink/scripts/core.cjs';
import {privateV4,source} from '../skills/suilink/scripts/local.cjs';
import {readProfile} from '../skills/suilink/scripts/adapters.cjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const cli=join(root,'skills/suilink/scripts/suilink.mjs');
const run=(args,cwd=root,file=cli)=>spawnSync(process.execPath,[file,...args.split(' ')],{cwd,encoding:'utf8',env:{...process.env,HOME:cwd,USERPROFILE:cwd}});
function temp(fn){const dir=mkdtempSync(join(tmpdir(),'suilink-test-'));try{fn(dir)}finally{rmSync(dir,{recursive:true})}}
const response=o=>({status:200,body:typeof o==='string'?o:JSON.stringify(o)});
const html=t=>'<title>'+t+'</title>';
test('unambiguous suggestion only',()=>{
 for(const [t,p] of [['ZTE','zte'],['ZLT','tozed'],['Huawei','huawei'],['OpenWrt','wrt'],['MiWiFi','mi'],['TP-Link','tplink'],['LTE Wireless Router',null],['ZTE TP-Link',null]])assert.equal(suggestFamily(html(t)),p);
 assert.equal(suggestFamily(html('LTE Wireless Router')+'jquery-notion.js js/base.js'),'f265');
});
test('counter rollback, stale link and idle traffic',()=>{
 const a={rx:50,tx:20},b={rx:100,tx:40};
 assert.deepEqual(sampleDelta(a,b,2000),{down:25,up:10});
 assert.equal(sampleDelta(b,a,1000),null);assert.equal(sampleDelta(a,b,90000),null);
 assert.match(explainLink({down:0,up:0},true)[0],/Idle/);
 assert.match(explainLink({stale:true})[0],/新读数/);
 assert.match(explainLink({connected:false},true)[0],/WAN/);
});
test('no scan, unrelated subnet, redirect target or public address',()=>{
 for(const ip of ['192.0.2.1','example.invalid','::1','0','https://example.invalid/','198.51.100.3:80'])assert.equal(privateV4(ip),false);
 const addr=n=>[10,21,42,n].join('.');
 const link={address:addr(3),netmask:[255,255,255,0].join('.')};
 assert.equal(source(addr(1),'w',{w:[link]}),link.address);
 for(const n of [0,3,255])assert.throws(()=>source(addr(n),'w',{w:[link]}));
 assert.throws(()=>source(addr(1),null,{a:[link],b:[link]}));
 assert.throws(()=>source(addr(1),'x',{w:[link]}));
});
test('authorization, options, writes and credential argument refused',()=>{
 for(const args of ['devices','status --authorized','diagnose --gateway 192.0.2.1 --authorized --profile zte','diagnose --demo --authorized','devices --names --json --demo','preview switch --apply','reboot --yes','status --password example','preview wifi --gateway 192.0.2.1','preview constructor']){
  const r=run(args);assert.equal(r.status,1);assert.equal(r.stdout,'');assert(!r.stderr.includes('example'));
 }
 for(const a of ['wifi','reboot','switch','limit','block'])assert.equal(JSON.parse(run('preview '+a+' --json').stdout).writeAllowed,false);
});
test('all demo commands, local report with no identifiers and no overwrite',()=>temp(d=>{
 for(const c of ['identify','latency','devices','speed','status','diagnose','report']){
   const r=run(c+' --demo --json',d);assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).source,'demo');
 }
 const p=join(d,'suilink-demo.json');
 assert(!/phone|tablet|ssid|address|password/i.test(readFileSync(p,'utf8')));
 if(process.platform!=='win32')assert.equal(statSync(p).mode&0o777,0o600);
 assert.equal(run('report --demo',d).status,1);
}));
test('isolated install, execution, modification guard and removal',()=>temp(d=>{
 const inst=a=>run(a,d,join(root,'install.mjs')).status;
 assert.equal(inst('install'),0);assert.equal(inst('check'),0);assert.equal(inst('install'),1);
 const p=join(d,'.agents','skills','suilink');
 assert.equal(run('diagnose --demo',d,join(p,'scripts','suilink.mjs')).status,0);
 writeFileSync(join(p,'note'),'keep');assert.equal(inst('uninstall'),1);rmSync(join(p,'note'));
 assert.equal(inst('uninstall'),0);assert.equal(inst('check'),1);
}));
test('public adapters use fixed reads',async()=>{
 const z=await readProfile('zte',async path=>{assert(path.startsWith('goform/'));return response({network_type:'LTE',signalbar:4,battery_value:123})});
 assert.equal(z.bars,4);assert.equal(z.battery,null);
 const h=await readProfile('huawei',async p=>response(p.endsWith('status')?'<response><SignalIcon>2</SignalIcon><ConnectionStatus>902</ConnectionStatus></response>':'<response><CurrentDownload>500</CurrentDownload><CurrentUpload>50</CurrentUpload></response>'));
 assert.equal(h.connected,false);assert.equal(h.rx,500);
 assert((await readProfile('tozed',async(p,o)=>{assert.equal(o.data.cmd,80);return response({model:'ZLT'})})).recognitionOnly);
 for(const [id,title] of [['tplink','TP-Link'],['mi','Xiaomi']])assert((await readProfile(id,async()=>response(html(title)))).recognitionOnly);
 await assert.rejects(readProfile('huawei',async()=>response('<!ENTITY><response/>')));
 await assert.rejects(readProfile('zte',async()=>response({})));
});
test('OpenWrt login, fixed reads and session release over HTTPS only',async()=>{
 const calls=[];
 const state=await readProfile('wrt',async(path,opt)=>{
   assert.equal(path,'ubus');assert(opt.tls);
   const method=opt.data.params[2];calls.push(method);
   return response({result:[0,method==='login'?{ubus_rpc_session:'b'.repeat(32)}:method==='info'?{uptime:4500}:{up:true,l3_device:'wan'}]});
 },async()=>({}));
 assert(state.connected);assert.equal(state.uptime,4500);assert(!('battery'in state));
 assert.deepEqual(calls,['login','status','info','status','destroy']);
});
test('F265 filters inactive clients and omits private labels',async()=>{
 const calls=[];
 const x=await readProfile('f265',async(p,o)=>{
  if(!p)return response(html('MiFi-F265'));
  if(p==='login.cgi')return {status:401,challenge:'Digest realm="mock", nonce="sample", qop="auth"'};
  assert(o.auth.startsWith('Digest '));if(p.startsWith('login.cgi?'))return response('200 OK');
  assert(p.startsWith('xml_action.cgi?method=get&'));calls.push(p);
  if(p.includes('device_management_info'))return response({client_list:[{s:1,n:'private label',ct:'USB'},{s:0},{s:2}]});
  return response({battery_percent:64,wifi_clients_num:0});
 },async()=>({username:'fixture',password:'fixture'}),true,false);
 assert.equal(calls.length,3);assert.equal(x.devices.length,1);assert.equal(x.devices[0].link,'USB');
 assert(!JSON.stringify(x).includes('private label'));
 let prompts=0;
 await assert.rejects(readProfile('f265',async()=>response(html('unknown')),()=>prompts++));assert.equal(prompts,0);
});

test('a single rejected login never reaches data reads',async()=>{
  let prompts=0,attempts=0;
  await assert.rejects(readProfile('f265',async p=>{
    if(!p)return response(html('MiFi-F265'));
    if(p==='login.cgi')return {status:401,challenge:'Digest realm="demo", nonce="mock", qop="auth"'};
    attempts++;
    assert(p.startsWith('login.cgi?Action=Digest'));
    return {status:401,body:'denied'};
  },async()=>{prompts++;return {username:'demo',password:'fictional'}}));
  assert.deepEqual([prompts,attempts],[1,1]);
});
test('redirect refusal, no unsolicited portal login',async()=>{
  let n=0;
  await assert.rejects(readProfile('f265',async()=>{n++;return {status:302,body:html('MiFi-F265')}},async()=>{throw Error()}));
  assert.equal(n,1);
  await assert.rejects(readProfile('tozed',async()=>response({message:'NO_AUTH',model:'ZLT'})));
  await assert.rejects(readProfile('wrt',async(p,o)=>{
    assert(o.tls);return response({result:[6]});
  },async()=>({})));
});

import {readAP,indexStations,stationList,sampleCounters,summary} from '../skills/suilink/scripts/metrics.cjs';
import {existsSync,symlinkSync} from 'node:fs';
const fixture=(n,seconds,rx,tx,authorized=true)=>({
  mac:[2,0,0,0,0,n].map(x=>x.toString(16).padStart(2,'0')).join(':'),
  authorized,connected_time:seconds,rx:{bytes:rx},tx:{bytes:tx}
});
test('offline capabilities and new hints are scoped to evidence',async()=>{
 const rows=JSON.parse(run('capabilities --lang en --json').stdout);
 assert.equal(rows.profiles.length,9);
 assert.deepEqual(rows.profiles.filter(x=>x.evidence==='one-unit').map(x=>x.profile),['f265']);
 for(const [title,id] of [['ASUS Wireless Router','asus'],['FRITZ!Box','fritz']]){
   assert.equal(suggestFamily(html(title)),id);
   assert.equal(suggestFamily(html(title+' MiWiFi')),null);
   const x=await readProfile(id,async path=>{assert.equal(path,'');return response(html(title))});
   assert.deepEqual(x,{recognitionOnly:true});
 }
 assert.match(explainLink({recognitionOnly:true},true)[0],/Family/);
});
test('traffic interval average, active traffic, aliases and dry preview',()=>{
 const get=cmd=>JSON.parse(run(cmd+' --json').stdout);
 const m=get('traffic --demo --samples 3');
 assert.equal(m.down,360000);assert.equal(m.samples.length,3);
 assert.equal(m.externalSpeedTest,false);
 assert.equal(m.rateScope,'aggregate-interface-bytes-per-second');
 assert.equal(get('speed --demo').down,get('traffic --demo').down);
 assert.equal(get('preview speedtest').writeAllowed,false);
 assert.match(run('traffic --demo').stdout,/未进行外网测速/);
 const x=get('devices --demo --profile wrt');
 assert.equal(x.clientScope,'single-ap');assert(!('battery' in x));
 assert.equal(x.devices[0].down,4000);assert(!('down' in x.devices[1]));
 assert.match(run('devices --demo --lang en').stdout,/people/);
 assert.equal(get('identify --demo --profile wrt').candidate,'wrt');
});
test('reject conflicting requests, repeated gateway, unknown AP and external tests',()=>{
 for(const s of ['--samples 0','--samples 6','--samples 01','--samples 1 --samples 2','--ap ap0','--profile zte']){
   assert.equal(run('traffic --demo '+s).status,1);
 }
 for(const cmd of ['status --demo --samples 2','speedtest --demo','preview speedtest --authorized',
   'capabilities --gateway 192.0.2.1','identify --authorized --gateway 192.0.2.1 --gateway 192.0.2.2',
   'devices --profile wrt --authorized --gateway 192.0.2.1',
   'devices --demo --profile wrt --ap ap0','devices --demo --profile f265 --ap ap0',
   'devices --profile wrt --ap ../bad --authorized --gateway 192.0.2.1']){
   assert.equal(run(cmd).status,1);
 }
});
test('weighted mean of consecutive deltas, no stale or reset counters',async()=>{
 const count=(rx,tx)=>({rx,tx});
 const values=[count(100,30),count(900,60)],times=[0,1000,5000];
 const result=await sampleCounters(count(0,0),async()=>values.shift(),2,async()=>{},()=>times.shift());
 assert.equal(result.down,180);assert.equal(result.up,12);
 assert.deepEqual(result.samples.map(s=>s.down),[100,200]);
 for(const [delay,next] of [[70000,count(50,50)],[2100,count(9,9)],[2100,count(25,null)],[2100,count(0,10)]]){
   const t=[0,delay];
   assert.equal(await sampleCounters(count(10,10),async()=>next,1,async()=>{},()=>t.shift()),null);
 }
 await assert.rejects(sampleCounters({},null,10));
});
test('one AP only, direction, authorization, reorder, no client key in result',async()=>{
 const a=fixture(1,20,100,300),b=fixture(2,6,20,10),c=fixture(3,1,3,1,false);
 const rows=[[a,b,c],[b,fixture(1,22,120,500),c]],calls=[],t=[0,2000];
 const state=await readAP(async(k,data)=>{
  calls.push(k);assert.deepEqual(data,{device:'ap0'});
  return k==='infoWrt'?{mode:'Master'}:{results:rows.shift()};
 },'ap0',async()=>{},()=>t.shift());
 assert.deepEqual(calls,['infoWrt','stationsWrt','infoWrt','stationsWrt']);
 assert.equal(state.clients,2);assert.equal(state.devices[1].down,100);assert.equal(state.devices[1].up,10);
 assert(!JSON.stringify(state).includes(a.mac));
 assert(!('down' in state.devices[0]));
 await assert.rejects(readAP(async()=>({mode:'Client'}),'ap0'));
 assert.throws(()=>indexStations([a,a]));
 assert.throws(()=>indexStations([{}]));
 assert.throws(()=>indexStations([{...a,authorized:undefined}]));
});
test('invalid station samples never receive shares of aggregate traffic',()=>{
 const first=indexStations([fixture(1,17,100,150)]);
 for(const row of [fixture(1,1,180,170),fixture(1,19,80,200),fixture(1,19,null,400),fixture(1,19,0,0),fixture(2,19,110,180)]){
   const d=stationList(first,indexStations([row]),2000).devices[0];
   assert(!('down' in d));assert(!('up' in d));
 }
 assert.deepEqual(summary([{link:'Wi-Fi'},{link:'USB'},{link:'unknown'}]),{wifi:1,usb:1,unknown:1});
 assert.match(explainLink({clients:2,listed:{wifi:1}})[0],/不要相加/);
});
test('OpenWrt AP read through actual adapter and cleanup on missing permission',async()=>{
 for(const denied of [true,false]){
  const calls=[];let sample=0;
  const out=await readProfile('wrt',async(path,opt)=>{
    assert.equal(path,'ubus');assert(opt.tls);
    const [,service,method,arg]=opt.data.params;
    calls.push(service+'.'+method);
    if(service==='iwinfo'){
      assert.equal(arg.device,'ap0');
      if(denied)return response({result:[6]});
      if(method==='info')return response({result:[0,{mode:'Master'}]});
      sample+=2;
      return response({result:[0,{results:[fixture(1,sample,sample*40,sample*120)]}]});
    }
    return response({result:[0,method==='login'?{ubus_rpc_session:'e'.repeat(32)}:{up:true,l3_device:'wan'}]});
  },async()=>({}),true,false,{ap:'ap0'});
  assert.equal(calls.at(-1),'session.destroy');
  if(denied){assert(out.apUnavailable);assert(!('clients' in out))}
  else{assert.equal(out.clients,1);assert(out.devices[0].down>out.devices[0].up)}
 }
});
test('update refuses custom files and symlink targets, repeated update is safe',()=>temp(d=>{
 const inst=a=>run(a,d,join(root,'install.mjs')).status;
 assert.equal(inst('update'),1);assert.equal(inst('install'),0);assert.equal(inst('update'),0);
 const p=join(d,'.agents','skills','suilink');
 const custom=join(p,'custom');writeFileSync(custom,'retain');
 assert.equal(inst('update'),1);assert.equal(readFileSync(custom,'utf8'),'retain');
 if(process.platform!=='win32'){
   symlinkSync(custom,join(p,'link'));assert.equal(inst('update'),1);
 }
 assert(!existsSync(join(d,'.agents','suilink-backups')));
}));
test('self address on any interface is refused even with explicit source',()=>{
 const ip=n=>[10,40,80,n].join('.'),nic=n=>({address:ip(n),netmask:[255,255,255,0].join('.')});
 assert.throws(()=>source(ip(1),'left',{left:[nic(2)],right:[nic(1)]}));
});

test('legacy public reads cannot leak unsupported or ambiguous fields',async()=>{
 const x=await readProfile('zte',async()=>response({model_name:'sample',battery_value:[5],signalbar:[3],network_type:['LTE'],network_provider:['China Mobile']}));
 for(const k of ['battery','bars','mode','carrier'])assert.equal(x[k],null);
});
test('demo reports omit station keys, names, location and authentication',()=>temp(d=>{
 const r=run('report --demo --profile wrt --json',d);
 const file=readFileSync(join(d,'suilink-demo.json'),'utf8');
 const x=JSON.parse(file);assert.deepEqual(x,JSON.parse(r.stdout));
 assert(!/mac|ssid|label|imei|username|session|password|gateway|address/i.test(file));
 assert(x.stationRateScope);assert.equal(x.externalSpeedTest,false);
}));
