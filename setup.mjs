import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const source=path.dirname(fileURLToPath(import.meta.url))
const profile=path.join(os.homedir(),'.dsh','profiles','desktop')
const name='dsh-project-dock'
const pkg=path.join(profile,'package.json'),lock=path.join(profile,'pnpm-lock.yaml')
const target=path.join(profile,'node_modules',name)
const backup=path.join(profile,'.backup-'+name)
const read=p=>fs.readFileSync(p,'utf8')
const write=(p,s)=>{const tmp=p+'.dock-'+process.pid;fs.writeFileSync(tmp,s,{flag:'wx'});fs.renameSync(tmp,p)}
const before=[read(pkg),read(lock)]
const args=process.argv.slice(2)
assert(args.length===1 && ['--check','--install','--remove'].includes(args[0]),'请指定 --check、--install 或 --remove')
if(args[0]==='--remove'){
  assert(fs.lstatSync(target).isSymbolicLink()&&fs.realpathSync(target)===fs.realpathSync(source),'插件链接已变化')
  for(const [i,n] of ['package.json','pnpm-lock.yaml'].entries())assert(before[i]===read(path.join(backup,n+'.after')),'配置已变化，请手动移除插件条目，避免覆盖其他插件')
  write(pkg,read(path.join(backup,'package.json')))
  write(lock,read(path.join(backup,'pnpm-lock.yaml')))
  fs.unlinkSync(target)
  fs.renameSync(backup,backup+'-'+Date.now())
  console.log('已移除项目助手')
}else{
  const config=JSON.parse(before[0])
  assert(Array.isArray(config.dsh?.profile?.bundles)&&config.dependencies,'不支持此版本的配置结构')
  assert(!fs.lstatSync(target,{throwIfNoEntry:false})&&!fs.existsSync(backup)&&!before.some(x=>x.includes(name)),'已有插件或备份，停止安装')
  assert(fs.existsSync(path.join(source,'node_modules/playwright-core/index.mjs')),'请先运行 npm ci')
  const spec='link:'+source.replaceAll('\\','/')
  const marker=/^    dependencies:\r?\n/m
  assert(marker.test(before[1])&&/^  \.:(?:\r?\n)/m.test(before[1]),'不支持此版本的锁文件')
  config.dependencies[name]=spec
  config.dsh.profile.bundles.push(name)
  const entry='      '+name+':\n        specifier: '+JSON.stringify(spec)+'\n        version: '+JSON.stringify(spec)+'\n'
  const updated=[JSON.stringify(config,null,2)+'\n',before[1].replace(marker,m=>m+entry)]
  if(args[0]==='--check')console.log('检查通过，未写入配置')
  else{
    fs.mkdirSync(backup)
    for(const [i,n] of ['package.json','pnpm-lock.yaml'].entries()){
      fs.writeFileSync(path.join(backup,n),before[i])
      fs.writeFileSync(path.join(backup,n+'.after'),updated[i])
    }
    fs.symlinkSync(source,target,'junction')
    try{
      assert(read(lock)===before[1]&&read(pkg)===before[0],'配置发生变化')
      write(lock,updated[1])
      try{write(pkg,updated[0])}catch(e){write(lock,before[1]);throw e}
    }catch(e){fs.unlinkSync(target);throw e}
    console.log('已安装，重新打开 DeepSeek Harness 即可')
  }
}
