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
