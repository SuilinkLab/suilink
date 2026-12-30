'use strict';
const {sampleDelta}=require('./core.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const validAP=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,15}$/.test(s);
function number(x){
  return ['number','string'].includes(typeof x)&&/^\d+$/.test(x)&&Number.isSafeInteger(+x)?+x:null;
}
function summary(devices){
  const totals={wifi:0,usb:0,unknown:0};
  for(const d of devices)totals[d.link==='Wi-Fi'?'wifi':d.link==='USB'?'usb':'unknown']++;
  return totals;
}
// One observation window, no synthetic traffic. Drop the series on rollback or a long pause.
async function sampleCounters(first,read,n=1,sleep=wait,clock=()=>performance.now()){
  if(!Number.isInteger(n)||n<1||n>5)throw Error();
  const start=clock();
  let previous=first,at=start;
  const samples=[];
  for(let i=0;i<n;i++){
    await sleep(2100);
    const current=await read(),now=clock(),ms=now-at;
    const delta=sampleDelta(previous,current,ms);
    if(!delta)return null;
    samples.push({ms:Math.round(ms),...delta});
    previous=current;at=now;
  }
  const average=sampleDelta(first,previous,at-start);
  return average?{...average,samples}:null;
}
// rpcd iwinfo retains identifiers only long enough to match two reads of one named AP.
function indexStations(rows){
  if(!Array.isArray(rows)||rows.length>1024)throw Error();
  const seen=new Set(),result=new Map();
  for(const r of rows){
    if(typeof r?.mac!=='string'||!/^([a-f0-9]{2}:){5}[a-f0-9]{2}$/i.test(r.mac))throw Error();
    const key=r.mac.toLowerCase();
    if(seen.has(key))throw Error();
    seen.add(key);
    if([false,0,'0'].includes(r.authorized))continue;
    if(![true,1,'1'].includes(r.authorized))throw Error();
    // AP transmit is terminal download. Never divide WAN traffic between stations.
    result.set(key,{rx:number(r.tx?.bytes),tx:number(r.rx?.bytes),seconds:number(r.connected_time)});
  }
  return result;
}
function stationList(before,after,ms){
  const devices=[];
  for(const [key,r] of after){
    const a=before.get(key),d={slot:devices.length+1,link:'Wi-Fi',seconds:r.seconds};
    if(a&&a.seconds!=null&&r.seconds!=null&&r.seconds>=a.seconds&&
       Math.abs(r.seconds-a.seconds-ms/1000)<1.5&&[a.rx,a.tx,r.rx,r.tx].every(x=>x>0)){
      const delta=sampleDelta(a,r,ms);
      if(delta)Object.assign(d,delta);
    }
    devices.push(d);
  }
  return {devices,clients:devices.length,apScoped:true};
}
async function readAP(rpc,device,sleep=wait,clock=()=>performance.now()){
  if(!validAP(device))throw Error();
  async function snapshot(){
    const info=await rpc('infoWrt',{device});
    if(!/^master$/i.test(info.mode))throw Error();
    return indexStations((await rpc('stationsWrt',{device})).results);
  }
  const a=await snapshot(),at=clock();
  await sleep(2100);
  const b=await snapshot();
  return stationList(a,b,clock()-at);
}
module.exports={summary,number,validAP,sampleCounters,indexStations,stationList,readAP};
