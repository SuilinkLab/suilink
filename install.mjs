#!/usr/bin/env node
import {homedir} from 'node:os';
import {join,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,readFileSync,lstatSync,readdirSync,writeFileSync,renameSync,rmSync,mkdtempSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=join(homedir(),'.agents','skills'),dest=join(base,'suilink');
const src=fileURLToPath(new URL('./skills/suilink/',import.meta.url));
function files(root,dir=root,out=[]){
  for(const n of readdirSync(dir).sort()){
    if(n==='.DS_Store')continue;
    const p=join(dir,n),st=lstatSync(p);
    if(st.isDirectory())files(root,p,out);
    else if(st.isFile())out.push(relative(root,p));
    else throw Error();
  }
  return out;
}
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
try{
  const action=process.argv[2]||'install';
  if(!['install','uninstall','check'].includes(action)||process.argv.length>3)throw Error();
  if(Number(process.versions.node.split('.')[0])<20)throw Error();
  if(action==='install'){
    if(existsSync(dest))throw Error();
    mkdirSync(base,{recursive:true});
    const stage=mkdtempSync(join(base,'.suilink-'));
    try{
      for(const f of files(src)){
        const p=join(stage,f);
        mkdirSync(dirname(p),{recursive:true});
        writeFileSync(p,readFileSync(join(src,f)),{flag:'wx',mode:0o600});
      }
      if(existsSync(dest))throw Error();
      renameSync(stage,dest);
    }finally{if(existsSync(stage))rmSync(stage,{recursive:true})}
  }
  if(!lstatSync(dest).isDirectory()||JSON.stringify(files(src))!==JSON.stringify(files(dest))||
    !files(src).every(f=>digest(join(src,f))===digest(join(dest,f))))throw Error();
  if(action==='uninstall')rmSync(dest,{recursive:true});
  console.log('Suilink · '+action+' OK');
}catch{console.error('Stopped. Check Node version, permissions or an existing/modified copy. 已停止，请核对版本、权限和现有技能。');process.exitCode=1}

