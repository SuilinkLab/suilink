#!/usr/bin/env node
import {homedir} from 'node:os';
import {join,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,readFileSync,lstatSync,readdirSync,writeFileSync,renameSync,rmSync,mkdtempSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=join(homedir(),'.agents','skills'),dest=join(base,'suilink');
const src=fileURLToPath(new URL('./skills/suilink/',import.meta.url));
// Whole-tree digests of the published rc.1 zip before and after the community update.
const previous=new Set([
  '0cdafcc463e36ba2221e2d266edefa1ab6535db0178cbbdbdf7c0438b8e15856',
  '4620c8fb82bf87a2d0d2a5ad2d11c3c1fb982b7d73de1432ab8810183434c5ad'
]);
function files(root,dir=root,out=[]){
  if(!lstatSync(dir).isDirectory())throw Error();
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
function fingerprint(root){
  const pairs=files(root).map(p=>[p.split('\\').join('/'),digest(join(root,p))]);
  pairs.sort(([a],[b])=>a<b?-1:a>b?1:0);
  return createHash('sha256').update(JSON.stringify(pairs)).digest('hex');
}
try{
  const action=process.argv[2]||'install';
  if(!['install','update','uninstall','check'].includes(action)||process.argv.length>3)throw Error();
  if(Number(process.versions.node.split('.')[0])<20)throw Error();
  const wanted=fingerprint(src);
  if(action==='install'||action==='update'){
    const upgrade=action==='update';
    const before=upgrade?fingerprint(dest):null;
    if(upgrade&&before===wanted){
      console.log('Suilink · already current · 已是当前版本');
      process.exit(0);
    }
    if(upgrade?!previous.has(before):existsSync(dest))throw Error();
    mkdirSync(base,{recursive:true});
    const stage=mkdtempSync(join(base,'.suilink-'));
    let backup;
    try{
      for(const f of files(src)){
        const p=join(stage,f);
        mkdirSync(dirname(p),{recursive:true});
        writeFileSync(p,readFileSync(join(src,f)),{flag:'wx',mode:0o600});
      }
      if(fingerprint(stage)!==wanted)throw Error();
      if(upgrade){
        const parent=join(homedir(),'.agents','suilink-backups');
        mkdirSync(parent,{recursive:true,mode:0o700});
        if(!lstatSync(parent).isDirectory()||fingerprint(dest)!==before)throw Error();
        backup=join(mkdtempSync(join(parent,'rc1-')),'suilink');
        renameSync(dest,backup);
        if(fingerprint(backup)!==before)throw Error();
      }
      if(existsSync(dest))throw Error();
      renameSync(stage,dest);
      if(fingerprint(dest)!==wanted)throw Error();
      if(backup)console.log('Previous copy preserved under ~/.agents/suilink-backups/ · 旧版已备份');
    }catch(error){
      if(backup&&existsSync(backup)&&!existsSync(dest))renameSync(backup,dest);
      throw error;
    }finally{if(existsSync(stage))rmSync(stage,{recursive:true})}
  }
  if(fingerprint(dest)!==wanted)throw Error();
  if(action==='uninstall')rmSync(dest,{recursive:true});
  console.log('Suilink · '+action+' OK');
}catch{console.error('Stopped. Check Node version, permissions or an existing/modified copy. 已停止，请核对版本、权限和现有技能。');process.exitCode=1}

