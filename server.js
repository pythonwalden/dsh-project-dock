import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {run,check,hash} from './projects.js'
const dir=path.join(os.homedir(),'.ssh')
const ssh=path.join(process.env.SystemRoot||'C:\\Windows','System32','OpenSSH','ssh.exe')
const valid=/^[\w][\w.-]*$/
export function parseServers(text){
  const list=[]
  let block=[]
  for(const line of text.split(/\r?\n/)){
    const m=line.split('#')[0].trim().match(/^(\w+)(?:\s*=\s*|\s+)(.+)$/)
    if(!m)continue
    const key=m[1].toLowerCase(),v=m[2].trim()
    if(key==='host'){
      block=v.split(/\s+/).filter(x=>valid.test(x)).map(host=>({host,user:'',sshPort:'',key:''}))
      list.push(...block)
    }else if(key==='match')block=[]
    else if(key==='port'&&/^\d{1,5}$/.test(v)&&+v>0&&+v<=65535){
      for(const item of block)if(!item.sshPort)item.sshPort=v
    }else if(key==='user'&&valid.test(v)){
      for(const item of block)if(!item.user)item.user=v
    }
  }
  return [...new Map(list.map(item=>[JSON.stringify(item),item])).values()]
}
export function hosts(){
  let list=[]
  try{list=parseServers(fs.readFileSync(path.join(dir,'config'),'utf8'))}catch{}
  return list
}
export function defaults(){return {}}
export function sshArgs({host,user,sshPort:port,key},interactive=false){
  check(valid.test(host||''),'请填写服务器地址或 SSH 别名')
  const args=['-o','ConnectTimeout=10','-o','ForwardAgent=no','-o','ClearAllForwardings=yes']
  if(!interactive)args.push('-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-T')
  if(user){check(valid.test(user),'用户名不正确');args.push('-l',user)}
  if(port){check(/^\d{1,5}$/.test(port)&&+port>0&&+port<=65535,'端口不正确');args.push('-p',String(port))}
  if(key){
    check(path.isAbsolute(key)&&!key.startsWith('\\\\')&&!/[;"\r\n]/.test(key)&&fs.statSync(key).isFile(),'请填写本机密钥文件的完整路径')
    args.push('-i',key,'-o','IdentitiesOnly=yes')
  }
  return [...args,host]
}
export function remotePlan(o){
  check(/^\/[a-zA-Z0-9_./-]+\.sh$/.test(o.remoteScript||'')&&!o.remoteScript.includes('..'),'请填写服务器上已有部署脚本的绝对路径，例如 /opt/app/deploy.sh')
  const args=[...sshArgs(o),'bash '+o.remoteScript]
  return {title:(o.user?o.user+'@':'')+o.host+' · '+o.remoteScript,args,stamp:hash(JSON.stringify(args))}
}
export async function remoteDeploy(d,o,stamp){
  const p=remotePlan(o)
  check(p.stamp===stamp,'配置已更改')
  await run(d,ssh,p.args,{timeout:1200000,silent:true})
  return '服务器部署脚本已成功退出，请核对线上版本'
}
export async function probe(d,o){
  const out=await run(d,ssh,[...sshArgs(o),'hostname && whoami'],{timeout:18000})
  return '连接成功 · '+out.trim().split(/\s+/).slice(-2).join(' / ')
}
export function terminal(o){
  const args=sshArgs(o,true)
  const wt=path.join(os.homedir(),'AppData/Local/Microsoft/WindowsApps/wt.exe')
  const has=fs.existsSync(wt)
  return new Promise((resolve,reject)=>{
    const p=spawn(has?wt:ssh,has?['new-tab',ssh,...args]:args,{detached:true,stdio:'ignore',windowsHide:false})
    p.once('error',()=>reject(Error('无法启动终端，请检查 Windows Terminal 或 OpenSSH')))
    p.once('spawn',()=>{p.unref();resolve('已打开 SSH 终端，请在终端核对主机并完成登录')})
  })
}
