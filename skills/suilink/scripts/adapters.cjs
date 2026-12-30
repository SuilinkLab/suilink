'use strict';
const {createHash,randomBytes}=require('node:crypto');
const client=require('./f265.cjs');
const {routes,spec}=require('./routes.json');
const {suggestFamily}=require('./core.cjs');
const {number,validAP,sampleCounters,readAP}=require('./metrics.cjs');
const profiles=Object.keys(require('./support.cjs'));
const num=(v,max=Number.MAX_SAFE_INTEGER)=>number(v)!=null&&+v<=max?+v:null;
const count=(rx,tx)=>({rx:num(rx),tx:num(tx)});
const carrier=v=>typeof v==='string'&&/^(中国移动|中国电信|中国联通|中国广电|China Mobile|China Telecom|China Unicom)$/i.test(v)?v:null;
const ensure=v=>{if(!v)throw Error('unavailable')};
function xml(body){
  ensure(!/<!DOCTYPE|<!ENTITY|<error\b/i.test(body)&&/<response>/.test(body));
  return k=>body.match(new RegExp('<'+k+'>\\s*(\\d{1,16})\\s*</'+k+'>'))?.[1];
}
async function readProfile(id,request,ask,wantDevices,measure,{samples=1,ap}={}) {
  ensure(profiles.includes(id));
  if(ap!=null)ensure(id==='wrt'&&wantDevices&&validAP(ap));
  const get=async(path,opt={})=>{const r=await request(path,opt);ensure(r.status===200);return r.body};
  const json=async(...args)=>JSON.parse(await get(...args));
  const run=async(state,read)=>{
    if(measure&&read&&state.rx!=null&&state.tx!=null){
      state.rate=await sampleCounters(state,read,samples);
    }
    return state;
  };
  if(id==='f265'){
    ensure(suggestFamily(await get(''))===id);
    const call=async(op,args={})=>{
      const path=op==='challenge'?'login.cgi':op==='login'?'login.cgi?Action=Digest&'+args.query:
        'xml_action.cgi?method=get&module=duster&file=json_'+args.part+Math.floor(Date.now()/1000)*1000;
      const r=await request(path,{auth:args.authorization});
      if(op==='challenge')ensure([200,401].includes(r.status)&&/^Digest /i.test(r.challenge||''));
      return r;
    };
    const first=await call('challenge');
    const a=client((op,args)=>op==='challenge'?first:call(op,args),v=>createHash('md5').update(v).digest('hex'),()=>randomBytes(16).toString('hex'));
    await a.signIn(await ask());
    const h=await a.readPart('homepage_info');
    const d=wantDevices?await a.readPart('device_management_info'):{};
    const s=await a.readPart('status_info');
    const x=a.sanitize(s,h,d);
    ensure(x.signal!=null||x.battery!=null||x.clients!=null);
    const items=x.devices?.map((v,i)=>({slot:i+1,link:/usb/i.test(v.type)?'USB':/wi-?fi|wlan/i.test(v.type)?'Wi-Fi':'unknown',seconds:v.seconds}))??null;
    const names=x.devices?.map(v=>v.name)??[];
    const state={signal:x.signal,bars:x.bars,carrier:carrier(x.carrier),battery:x.battery,charging:x.charging,
      mode:x.mode,uptime:x.uptime,connected:x.connected,clients:x.clients,devices:items,...count(s.rx_byte_all,s.tx_byte_all)};
    Object.defineProperty(state,'names',{value:names});
    return run(state,async()=>{const s=await a.readPart('status_info');return count(s.rx_byte_all,s.tx_byte_all)});
  }
  if(id==='zte'){
    const read=async()=>{
      const o=await json(routes.zte,{ref:'index.html'});
      ensure(o.model_name||o.network_type||num(o.signalbar,5)!=null);
      const db=Number(o.lte_rsrp);
      return {bars:num(o.signalbar,5),signal:db>=-160&&db<0?db:null,battery:num(o.battery_value,100)??num(o.battery_vol_percent,100),
        charging:String(o.battery_charging)==='1',carrier:carrier(o.network_provider),
        mode:typeof o.network_type==='string'&&/^(LTE|[2-5]G|NR|UMTS|WCDMA)$/i.test(o.network_type)?o.network_type:null,...count(o.realtime_rx_bytes,o.realtime_tx_bytes)};
    };
    return run(await read(),read);
  }
  if(id==='tozed'){
    const o=await json(routes.tozed,{ref:'',data:{cmd:80,method:'GET',sessionId:''}});
    ensure(!['NO_AUTH','LOGIN_TIMEOUT'].includes(o.message)&&[o.model,o.modelName,o.device_name,o.devicename,o.product_name,o.board_type].some(v=>typeof v==='string'&&v.length));
    return {recognitionOnly:true};
  }
  if(id==='huawei'){
    const v=xml(await get(routes.huawei));
    const connected=({'901':true,'902':false})[v('ConnectionStatus')];
    const read=async()=>{const f=xml(await get(routes.flow));return count(f('CurrentDownload'),f('CurrentUpload'))};
    const state={connected,clients:num(v('CurrentWifiUser'),1000),bars:num(v('SignalIcon'),5),battery:num(v('BatteryPercent'),100)};
    ensure(Object.values(state).some(v=>v!=null));
    try{Object.assign(state,await read())}catch{}
    return run(state,read);
  }
  if(id==='wrt'){
    let sid='0'.repeat(32);
    async function rpc(k,data={}){
      const args=k==='loginWrt'?['session','login']:spec[k];ensure(args&&routes[k]==='ubus');
      const r=await json('ubus',{tls:true,data:{jsonrpc:'2.0',id:1,method:'call',params:[sid,...args,data]}});
      ensure(r.result?.[0]===0&&!r.error);return r.result[1]||{};
    }
    const info=await ask();
    let row;
    try{row=await rpc('loginWrt',{username:info.username,password:info.password,timeout:180})}
    finally{info.password='';info.username=''}
    ensure(/^[a-f0-9]{32}$/i.test(row.ubus_rpc_session)&&!/^0+$/.test(row.ubus_rpc_session));sid=row.ubus_rpc_session;
    try {
      const w=await rpc('wanWrt');ensure(typeof w.up==='boolean');
      const state={connected:w.up};
      try{state.uptime=num((await rpc('boardWrt')).uptime)}catch{}
      const read=async()=>{
        const name=w.l3_device||w.device;ensure(/^[a-z0-9._-]{1,32}$/i.test(name));
        const o=await rpc('usageWrt',{name});return count(o.statistics?.rx_bytes,o.statistics?.tx_bytes);
      };
      try{Object.assign(state,await read())}catch{}
      await run(state,read);
      if(ap){
        try{Object.assign(state,await readAP(rpc,ap))}
        catch{state.apUnavailable=true}
      }
      return state;
    } finally {await rpc('logoutWrt',{ubus_rpc_session:sid}).catch(()=>{})}
  }
  ensure(suggestFamily(await get(''))===id);
  return {recognitionOnly:true};
}
module.exports={readProfile,profiles};

