'use strict';
const os=require('node:os'),net=require('node:net'),http=require('node:http'),https=require('node:https');
function privateV4(ip) {
  return net.isIPv4(ip)&&/^(10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(ip);
}
function source(ip,via,interfaces=os.networkInterfaces()){
  if(!privateV4(ip))throw Error();
  const i=v=>v.split('.').reduce((a,x)=>(a<<8)+Number(x),0)>>>0;
  if(Object.values(interfaces).some(entries=>entries?.some(a=>a.address===ip)))throw Error();
  const matches=[];
  for(const [name,entries] of Object.entries(interfaces)){
    if(via&&via!==name) continue;
    for(const a of entries||[]){
      if(a.internal||!privateV4(a.address)||!net.isIPv4(a.netmask))continue;
      const mask=i(a.netmask),host=i(ip)&~mask;
      if(mask&&host!==0&&host!==~mask&&(i(a.address)&mask)===(i(ip)&mask))matches.push(a.address);
    }
  }
  if(matches.length!==1)throw Error();
  return matches[0];
}
function transport(ip,via) {
  const bind=source(ip,via),cookies=new Map();
  return (path,opt={})=>new Promise((resolve,reject)=>{
    if(source(ip,via)!==bind||!/^([a-zA-Z0-9._?=/,&%!'()*~-]*)$/.test(path)||path.startsWith('/')||path.includes('..'))throw Error();
    const headers={'Cache-Control':'no-store','Accept-Encoding':'identity'};
    if(opt.auth)headers.Authorization=opt.auth;
    if(opt.ref!==undefined)headers.Referer='http://'+ip+'/'+opt.ref;
    const data=opt.data?JSON.stringify(opt.data):null;
    if(data)headers['Content-Type']='application/json';
    if(cookies.size&&!opt.tls)headers.Cookie=Array.from(cookies,([k,v])=>k+'='+v).join('; ');
    const lib=opt.tls?https:http;
    const req=lib.request({host:ip,localAddress:bind,path:'/'+path,agent:false,headers,method:data?'POST':'GET',rejectUnauthorized:true},res=>{
      if(res.statusCode>=300&&res.statusCode<400){res.destroy();return reject(Error())}
      if(!opt.tls)for(const s of res.headers['set-cookie']||[]){
        const a=s.split(';')[0].match(/^([a-z0-9._-]{1,80})=([!-~]{0,1000})$/i);
        if(a&&cookies.size<20)cookies.set(a[1],a[2]);
      }
      let size=0;const chunks=[];
      res.on('data',chunk=>{size+=chunk.length;if(size>1000000)req.destroy(Error());else chunks.push(chunk)});
      res.on('error',reject);
      res.on('end',()=>resolve({body:Buffer.concat(chunks).toString('utf8'),status:res.statusCode,challenge:res.headers['www-authenticate']}));
    });
    const timer=setTimeout(()=>req.destroy(Error()),7000);
    req.on('close',()=>clearTimeout(timer)).on('error',reject);
    req.end(data);
  });
}
async function promptHidden(label){
  const input=process.stdin;
  if(!input.isTTY||!process.stderr.isTTY||!process.stdout.isTTY)throw Error();
  process.stderr.write(label);
  input.setRawMode(true);input.setEncoding('utf8');input.resume();
  try{
    return await new Promise((resolve,reject)=>{
      let line='';
      function done(ok){input.off('data',on);if(ok&&line.length>0)resolve(line);else reject(Error())}
      function on(data){
        for(const ch of data){
          if(ch==='\r'||ch==='\n')return done(true);
          if(ch==='\b'||ch==='\x7f')line=line.slice(0,-1);
          else if(ch<' '||line.length>220)return done(false);
          else line+=ch;
        }
      }
      input.on('data',on);
    });
  }finally{input.setRawMode(false);input.pause();process.stderr.write('\n')}
}
module.exports={privateV4,source,transport,promptHidden};

