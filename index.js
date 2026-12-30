import {catalog,mapping,targets} from './catalog.js'
import {shown,typedCommand,openSession,closeSession,disposeServers,serverTool,operation,view,running,publishNow,lastRelease} from './session.js'
import {project,inspect,check,plan,publish,deployment,deploy,scrub,traceCommands} from './projects.js'
import {hosts,defaults,probe,terminal,remotePlan,remoteDeploy} from './server.js'
import {browserState,connected,connect,disconnect,pageAction,dispose,browserTool} from './browser.js'
import {randomUUID} from 'node:crypto'
import {existsSync} from 'node:fs'
export const name='dsh-project-dock'
export const inject=['webServer']
const pending=new Map()
const contexts=new Map()
const presets=()=>catalog().map(m=>m.dir).filter(d=>existsSync(d))
function record(c,source,fn){
  return traceCommands((kind,text)=>{
    c.events.push({kind,source,channel:'本机',text:scrub(text),seq:++c.seq})
    if(c.events.length>120)c.events.shift()
  },fn)
}
function activity(sid){
  const c=contexts.get(sid),t=pending.get(sid)
  if(t&&t.until<Date.now())pending.delete(sid)
  return {release:lastRelease(c?.dir),dir:c?.dir,events:c?.events||[],request:pending.get(sid)?.summary}
}
async function previewGit(sid,o,source){
  const c=contexts.get(sid)
  check(c&&!c.planning&&!running.has(c.dir),'请先在项目助手打开项目并等待当前操作完成')
  c.planning=true
  try{
    const info=await inspect(c.dir)
    if(source==='DeepSeek'){
      check(!pending.get(sid)||pending.get(sid).until<Date.now(),'已有请求等待确认，请先处理或取消')
      check(info.repo&&!info.issue,'首次上传请在 GitHub 页核对仓库后操作')
      check(o.repo===info.repo&&o.branch===info.branch,'目标发生变化，请重新核对仓库和分支')
    }
    const m=mapping(c.dir)
    check(!m.repo||m.repo.toLowerCase()===info.repo.toLowerCase(),'项目清单与 origin 不一致，请先核对仓库')
    const p=await record(c,source,()=>plan(c.dir,o.newName,!!o.includeNew))
    check(contexts.get(sid)===c&&(!info.repo||p.repo===info.repo&&p.branch===info.branch),'项目已切换，请重新检查')
    const summary=ticket(sid,c.dir,{...p,source},()=>record(c,source,()=>publish(c.dir,o,p.stamp)))
    if(source==='DeepSeek')pending.get(sid).summary=summary
    return summary
  }finally{c.planning=false}
}
export const githubTool={
  name:'project_github',description:'使用项目助手核对当前项目和 GitHub 目标。info 查看目录、仓库、网址和最近结果。用户明确要求上传时先 info，再用 preview 传入核对后的 repo（owner/name）、branch、message。只预览已跟踪的改动及本地提交，必须由用户在插件确认推送，不可自行确认。',
  parameters:{type:'object',properties:{action:{type:'string',enum:['info','preview']},repo:{type:'string'},branch:{type:'string'},message:{type:'string'}},required:['action'],additionalProperties:false},
  output:{schema:{type:'object',properties:{text:{type:'string'}},required:['text']},render:(_,v)=>[{type:'text',text:v.text}]},
  async execute(a,exec){
    const sid=exec?.agent?.session?.id,c=contexts.get(sid)
    check(c,'请先打开项目助手')
    if(a.action==='info'){
      const i=await inspect(c.dir)
      return {text:JSON.stringify({dir:c.dir,repo:i.repo,branch:i.branch,site:mapping(c.dir).site||i.site,waiting:!!activity(sid).request,last:c.events.slice(-2)})}
    }
    check(a.action==='preview','只允许预览')
    const p=await previewGit(sid,{repo:a.repo,branch:a.branch,message:a.message},'DeepSeek')
    return {text:'已请求预览 '+p.repo+' / '+p.branch+'，'+p.files.length+' 个改动。请用户在项目助手 GitHub 页核对并确认，尚未推送。'}
  }
}
async function cwd(ctx,sid){
  try{const live=[...ctx.get('sessions').list()].find(s=>s.id===sid)
    if(live?.header?.cwd)return live.header.cwd}catch{}
  try{return (await ctx.get('sessionQuery').listSessions()).find(x=>x.header?.id===sid)?.header?.cwd||''}catch{return ''}
}
function ticket(sid,d,summary,execute){
  const token=randomUUID()
  pending.set(sid,{d,token,execute,until:Date.now()+300000})
  return {...summary,token}
}
export async function handle(ctx,{sid,action,dir,options:o={},token}){
  check(typeof sid==='string'&&sid.length>0,'请先打开一个会话')
  if(action==='activity')return activity(sid)
  if(action==='dismiss'){if(pending.get(sid)?.token===token)pending.delete(sid);return {}}
  if(action==='sshSeen'){shown(sid,o.id,o.seq);return {}}
  if(action==='sshState')return {session:view(sid)}
  if(action==='sshClose'){closeSession(sid);return {session:null}}
  if(action==='start')return {cwd:await cwd(ctx,sid),presets:presets(),hosts:targets(hosts()),...browserState(sid)}
  if(action==='browserState')return browserState(sid)
  if(action==='connect'){
    check(contexts.get(sid)?.dir===project(dir),'项目已切换，请重新打开')
    return connect(sid,o)
  }
  if(action==='disconnect'){await disconnect(sid);return {origin:''}}
  if(action==='shot')return pageAction(sid,{action:'screenshot'})
  const d=project(dir)
  if(action==='sshOpen'||action==='sshAction')check(contexts.get(sid)?.dir===d,'项目已切换，请重新打开')
  if(action==='sshOpen')return {session:await openSession(sid,d,o)}
  if(action==='sshAction'){
    const state=view(sid)
    check(state&&state.dir===d&&state.id===o.id,'请重新连接当前项目')
    if(o.op==='typed')await typedCommand(sid,o.id,o.line)
    else await operation(sid,o.op,token)
    return {session:view(sid)}
  }
  if(action==='inspect'){
    const info=await inspect(d),m=mapping(d)
    const prior=contexts.get(sid)
    if(prior?.dir!==d){
      check(!prior||!running.has(prior.dir),'当前项目正在执行任务，请稍后切换')
      if(view(sid)&&view(sid).dir!==d)closeSession(sid)
      if(prior)await disconnect(sid)
      pending.delete(sid);contexts.set(sid,{dir:d,events:[],seq:0})
    }
    return {...info,site:m.site||info.site,expectedRepo:m.repo,ssh:defaults(d)}
  }
  if(action==='ssh')return {msg:await probe(d,o)}
  if(action==='terminal')return {msg:await terminal(o)}
  check(!running.has(d),'该项目有任务正在执行，请稍后重试')
  if(action==='git'){
    check(contexts.get(sid)?.dir===d,'请重新打开项目')
    return previewGit(sid,o,'用户')
  }
  if(action==='deploy'){
    check(contexts.get(sid)?.dir===d,'请先选择当前项目')
    const remote=o.mode==='@ssh'
    const p=remote?remotePlan(o):deployment(d,o.mode)
    const perform=()=>remote?remoteDeploy(d,o,p.stamp):deploy(d,o.mode,o.site,p.stamp)
    const c=contexts.get(sid)
    const msg=await publishNow(d,()=>record(c,'用户',perform))
    c.events.push({kind:'note',seq:++c.seq,text:scrub(msg)})
    return {release:lastRelease(d)}
  }
  check(action==='confirm','未知操作')
  const t=pending.get(sid)
  check(t&&t.token===token&&t.d===d&&t.until>Date.now(),'预览已失效，请重新检查')
  pending.delete(sid)
  running.set(d,true)
  try{
    const msg=await t.execute()
    const c=contexts.get(sid)
    if(c&&c.dir===d)c.events.push({kind:'note',seq:++c.seq,text:scrub(msg)})
    return {msg}
  }finally{running.delete(d)}
}
export function apply(ctx){
  ctx.effect(()=>ctx.webServer.register({kind:'exact',path:'/dsh-project-dock/api',handler:async(req,res,peer)=>{
    const reply=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
    try{
      const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      const admit=peer?peer.principal?.kind==='owner':ctx.get('connection')?.requestRejection?.(req)===null
      if(!local||!admit||req.method!=='POST'||req.headers['x-project-dock']!=='1'||req.headers['sec-fetch-site']==='cross-site')return reply(403,{error:'仅限本机登录用户'})
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;check(raw.length<32000,'请求过长')}
      reply(200,await handle(ctx,JSON.parse(raw)))
    }catch(e){reply(400,{error:String(e.message||e).slice(0,650)})}
  }}),'project dock API')
  ctx.on('session/disposed',s=>{contexts.delete(s.id);pending.delete(s.id);closeSession(s.id,true);void disconnect(s.id)})
  ctx.effect(()=>()=>{dispose();disposeServers();contexts.clear();pending.clear()},'project dock cleanup')
  ctx.inject(['tools'],scope=>{
    const visible=agent=>{
      const sid=agent?.session?.id
      return [...(contexts.has(sid)?[githubTool]:[]),...(connected(sid)?[browserTool]:[]),...(sid?[serverTool]:[])]
    }
    if(scope.tools.include)scope.tools.include({get:(k,a)=>visible(a).find(t=>t.name===k),getAll:visible})
    else for(const tool of [browserTool,serverTool,githubTool])scope.tools.register(tool,{when:c=>visible(c?.agent).includes(tool)})
  })
}
