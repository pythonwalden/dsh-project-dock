import {AsyncLocalStorage} from 'node:async_hooks'
const recorder=new AsyncLocalStorage()
export function traceCommands(emit,fn){return recorder.run(emit,fn)}
export function scrub(s){
  return String(s).replace(/\x1b\[[\d;]*[A-Za-z]/g,'').replace(/https?:\/\/[^/\s]+@/gi,'https://***@')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/gi,'[密钥已隐藏]')
    .split(/\r?\n/).map(l=>/authorization|cookie|password|bearer |secret|api[_-]?key|token\s*[=:]|(?:gh[pousr]_|github_pat_|sk-)[\w-]{10,}|private key|credential|密钥内容/i.test(l)?'[敏感行已隐藏]':l).join('\n').trim()
}
export function shellLine(exe,args){
  return [exe,...args].map((s,i)=>args[i-2]==='-i'?'[密钥路径]':/\s/.test(s)?JSON.stringify(s):s).join(' ')
}
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,realpathSync,statSync,lstatSync} from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'

export function check(ok,msg){if(!ok)throw Error(msg)}
export const hash=s=>createHash('sha256').update(s).digest('hex')
const redact=s=>s.replace(/https?:\/\/[^/\s]+@/gi,'https://***@').replace(/(?:gh[pousr]_|github_pat_)[\w-]+/gi,'***')
export function run(cwd,exe,args,{input='',timeout=90000,ok=[0],silent=false,release=false}={}){
  return new Promise((resolve,reject)=>{
    const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never',NO_COLOR:'1'}
    delete env.ELECTRON_RUN_AS_NODE
    const emit=recorder.getStore()
    const secret=args.includes('credential')
    if(emit&&!secret)emit('command',shellLine(exe,args))
    const p=spawn(exe,args,{cwd,windowsHide:true,shell:false,env,timeout})
    let out='',err='',big=false
    p.stdout.setEncoding('utf8').on('data',s=>{if(out.length<8000000)out+=s;else big=true})
    p.stderr.setEncoding('utf8').on('data',s=>{err=(err+s).slice(-8000)})
    p.stdin.on('error',()=>{});p.stdin.end(input)
    p.once('error',()=>reject(Error('无法启动 '+path.basename(exe))))
    p.once('close',code=>{
      if(emit&&!secret){
        const text=(out+'\n'+(release?err.replace(/^warning: in the working copy .*CRLF.*$/gm,''):err)).replace(/\0/g,'\n').trim()
        emit(code===0?'result':'error',text.length>2400?'[长输出已截取]\n'+text.slice(-2400):text||'退出码 '+code)
      }
      if(release&&!ok.includes(code)){
        const why=(out+'\n'+err).split(/\r?\n/).filter(l=>/回滚|回归失败|公网页仍未引用|部署失败|无法读取新资源|校验失败|健康检查失败|线上 .env 不存在/.test(l)).slice(-3)
        return reject(Error(why.length?scrub(why.join('\n')).slice(-400):'部署流程未完成（'+(code===null?'中断或超时':'退出码 '+code)+'），请检查终端日志'))
      }
      if(big)return reject(Error('输出过多，请改用命令行检查'))
      if(!ok.includes(code))return reject(Error(silent?'操作未完成，请检查登录状态或部署脚本':redact((err||out||'命令未完成，请检查网络和执行状态').slice(-480))))
      resolve(out)
    })
  })
}
const git=(d,...args)=>run(d,'git',['-c','core.quotepath=false',...args])
const optional=async promise=>{try{return (await promise).trim()}catch{return ''}}
const parts=s=>s.split('\0').filter(Boolean)
export function project(dir){
  check(typeof dir==='string'&&path.isAbsolute(dir)&&!dir.startsWith('\\\\')&&existsSync(dir),'请填写本机项目的绝对路径')
  const d=realpathSync(dir)
  check(statSync(d).isDirectory()&&d!==path.parse(d).root,'请选择具体项目文件夹')
  return d
}
export function config(d){
  const file=path.join(d,'package.json')
  const scripts=existsSync(file)?JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')).scripts||{}:{}
  const names=Object.keys(scripts).filter(n=>/^[a-zA-Z0-9][\w:.-]*$/.test(n))
  const edge=existsSync(path.join(d,'.edgeone'))&&existsSync(path.join(d,'scripts/build-dist.mjs'))
  const mode=names.includes('deploy')?'deploy':edge?'@edge':''
  return {mode,names,edge,site:'',scripts}
}
export function slug(remote){
  const m=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+\/[\w.-]+?)(?:\.git)?$/i.exec(remote)
  check(m,'仅支持 GitHub 的标准 HTTPS 或 SSH 地址，不接受嵌入令牌的 URL')
  return m[1]
}
export async function inspect(d){
  const root=await optional(git(d,'rev-parse','--show-toplevel'))
  if(root)check(realpathSync(root).toLowerCase()===d.toLowerCase(),'请选择 Git 根目录 '+root)
  else check(!existsSync(path.join(d,'.git')),'仓库状态异常，请先用 Git 检查')
  const remote=root?await optional(git(d,'remote','get-url','--push','--all','origin')):''
  const branch=root?await optional(git(d,'symbolic-ref','--short','HEAD')):'main'
  const {scripts,...cfg}=config(d)
  let repo='',issue=''
  try{if(remote)repo=slug(remote)}catch(e){issue=e.message}
  return {...cfg,dir:d,repo,branch,issue,init:!root,defaultName:path.basename(d).replace(/[^\w.-]+/g,'-')}
}
export const privatePath=f=>/(^|\/)(\.env($|\.(?!example$|sample$|template$))|\.npmrc$|\.pypirc$|\.ssh\/|\.edgeone\/|\.aws\/|node_modules\/|\.git\/|id_(rsa|ed25519)|credentials?\.|.*\.(?:pem|pfx|key|sqlite3?|db|log|kdbx)$)/i.test(f)
export async function plan(d,newName,includeNew=false){
  const info=await inspect(d)
  check(!info.issue,info.issue)
  check(info.branch,'请先切换到本地分支')
  const create=!info.repo
  check(!create||(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[\w.-]{1,100}$/.test(newName)&&!/^\.{1,2}$/.test(newName.split('/')[1])),'请填写 GitHub 用户名/仓库名')
  if(info.init)await git(d,'init','-b','main')
  const head=await optional(git(d,'rev-parse','--verify','HEAD'))
  const tracked=parts(await git(d,'ls-files','-z','--cached'))
  const fresh=parts(await git(d,'ls-files','-z','--others','--exclude-standard'))
  const changed=parts(await git(d,'diff','--name-only','-z','--no-renames',...(head?['HEAD']:[]),'--'))
  check(!(await git(d,'ls-files','-u')),'存在合并冲突')
  check(!head||!(await git(d,'diff','--cached','--name-only')),'有已暂存的更改，请先提交或取消暂存，以免混入本次上传')
  const blocked=fresh.filter(privatePath)
  const files=[...new Set([...changed,...(!head?tracked:[]),...(includeNew||!head?fresh.filter(f=>!privatePath(f)):[])])].sort()
  const unsafe=files.filter(privatePath)
  check(!unsafe.length,'包含敏感文件，请先处理 '+unsafe.slice(0,3).join('、'))
  const h=createHash('sha256')
  for(const f of files){
    const file=path.join(d,f)
    h.update(f+'\0')
    if(!existsSync(file)){check(!lstatSync(file,{throwIfNoEntry:false}),"请检查失效链接 "+f);h.update("deleted\0");continue}
    h.update("present\0")
    const st=lstatSync(file)
    check(st.isFile() && st.size<100*1024*1024,'请单独检查大文件、链接或子仓库 '+f)
    const data=readFileSync(file)
    check(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[\w-]{30,}|(?:sk-|AKIA)[A-Za-z0-9_-]{24,}/.test(data.toString('latin1')),'疑似密钥，请检查 '+f)
    h.update(hash(data))
  }
  let remoteHead='',ahead=0
  if(!create){
    check(await optional(git(d,'remote','get-url','origin'))===await optional(git(d,'remote','get-url','--push','origin')),'拉取与推送地址不同，请手动检查')
    const ref='refs/heads/'+info.branch
    remoteHead=(await git(d,'ls-remote','--heads','origin',ref)).split(/\s/)[0]
    if(remoteHead){
      await git(d,'fetch','--no-tags','origin',ref)
      check(head&&await optional(git(d,'merge-base',head,remoteHead))===remoteHead,'远端有新提交，请先拉取并合并')
    }
  }
  if(head){
    const range=remoteHead?remoteHead+'..HEAD':'HEAD'
    ahead=Number(await git(d,'rev-list','--count',range))
    if(ahead){
      const paths=parts(await git(d,'log','--format=','--name-only','-z',range)).filter(privatePath)
      check(!paths.length,'待推送历史中包含敏感路径 '+paths.slice(0,2).join('、'))
    }
  }
  if(!files.length&&!ahead&&fresh.length>blocked.length&&!includeNew)throw Error('发现 '+(fresh.length-blocked.length)+' 个新文件，请勾选「包含未跟踪的新文件」后再预览')
  check(files.length||ahead,blocked.length?'仅发现 '+blocked.length+' 个敏感路径，已排除':'已经是最新版本，没有需要上传的改动')
  const repo=info.repo||newName
  return {files,blocked:blocked.length,skipped:includeNew||!head?0:fresh.length-blocked.length,repo,branch:info.branch,create,ahead,
    stamp:hash(JSON.stringify([d,head,remoteHead,repo,info.branch,h.digest('hex')]))}
}
async function createRepo(d,repo){
  const creds=await run(d,'git',['credential','fill'],{input:'protocol=https\nhost=github.com\nusername='+repo.split('/')[0]+'\n\n',silent:true})
  const token=creds.match(/^password=(.+)$/m)?.[1]?.trim()
  check(token,'请先通过 Git Credential Manager 登录 GitHub')
  const api=async (route,body)=>{
    const r=await fetch('https://api.github.com/'+route,{redirect:'error',method:body?'POST':'GET',
      headers:{Authorization:'Bearer '+token,'User-Agent':'DSH-Project-Dock','Content-Type':'application/json'},
      body:body&&JSON.stringify(body),signal:AbortSignal.timeout(20000)})
    check(r.ok,'GitHub 返回 '+r.status+'，请检查登录权限或仓库名是否被占用')
    return r.json()
  }
  check((await api('user')).login.toLowerCase()===repo.split('/')[0].toLowerCase(),'请登录目标 GitHub 账号')
  const result=await api('user/repos',{name:repo.split('/')[1],private:true})
  check(result.private&&result.full_name.toLowerCase()===repo.toLowerCase(),'请到 GitHub 核对仓库')
  await git(d,'remote','add','origin','https://github.com/'+repo+'.git')
}
export async function publish(d,opts,stamp){
  const p=await plan(d,opts.newName,opts.includeNew)
  check(p.stamp===stamp,'文件或远端已变化，请重新预览')
  if(p.create)await createRepo(d,p.repo)
  if(p.files.length){
    await run(d,'git',['--literal-pathspecs','add','-A','--pathspec-from-file=-','--pathspec-file-nul'],{input:p.files.join('\0')+'\0'})
    await git(d,'commit','-m',String(opts.message||'更新项目').slice(0,150))
  }
  await git(d,'push','--set-upstream','origin','HEAD:refs/heads/'+p.branch)
  const commit=(await git(d,'rev-parse','HEAD')).trim()
  return '已推送 '+p.repo+' · '+p.branch+' · '+commit.slice(0,8)
}
export function webURL(value){
  const u=new URL(value)
  check(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password,'仅支持 HTTP 或 HTTPS 页面')
  return u
}
export function deployment(d,mode){
  const {edge,names,scripts}=config(d)
  const node=path.join(process.env.ProgramFiles||'C:/Program Files','nodejs','node.exe')
  const bin=path.join(path.dirname(node),'node_modules/npm/bin')
  const commands=[]
  let title
  if(mode==='@edge'&&edge){
    title='构建 dist → EdgeOne 生产环境'
    commands.push([node,'scripts/build-dist.mjs'],[node,path.join(bin,'npx-cli.js'),'-y','edgeone@1.7.11','makers','deploy','./dist','-e','production','--json'])
  }else{
    check(names.includes(mode),'请先在 package.json 定义部署脚本，或选择现有脚本')
    title='npm run '+mode
    commands.push([node,path.join(bin,'npm-cli.js'),'run',mode])
  }
  const stamp=hash(JSON.stringify([d,commands,scripts,...['scripts/build-dist.mjs','scripts/deploy.mjs','edgeone.json','.edgeone/project.json'].map(f=>existsSync(path.join(d,f))?hash(readFileSync(path.join(d,f))):'')]))
  return {commands,title,stamp}
}
export async function deploy(d,mode,site,stamp){
  const p=deployment(d,mode)
  check(stamp===p.stamp,'部署配置已修改，请重新检查')
  const url=site&&webURL(site)
  let output=''
  for(const [exe,...args] of p.commands)output=await run(d,exe,args,{timeout:1200000,silent:true,release:true})
  if(!url)return '脚本已完成 · 未配置线上网址，未检查版本'
  let reason
  for(let i=0;i<2;i++){
    try{
      const r=await fetch(url,{signal:AbortSignal.timeout(7500),redirect:'manual',cache:'no-store'})
      await r.body?.cancel()
      if(r.ok)return '部署脚本已完成 · '+url.host+' 可访问（HTTP '+r.status+'），未比对版本'
      reason='HTTP '+r.status
    }catch(e){reason=e.cause?.code||e.name}
    if(!i)await new Promise(resolve=>setTimeout(resolve,1000))
  }
  return '待核实 · '+url.host+' 两次访问均未通过（'+reason+'）\n脚本已完成，请检查网站和网络，勿重复发布'
}
