window.__ModuleLoader__.load({id:'dsh-project-dock',factory:require=>{
  const {createElement:h,useState,useEffect,useRef}=require('react')
  const api=new URL('.',document.baseURI).pathname+'dsh-project-dock/api'
  const css='.pjd{height:100%;overflow:auto;box-sizing:border-box;line-height:1.55;font:13px/1.6 system-ui,"Microsoft YaHei";color:inherit;container-type:inline-size}.pjd *{box-sizing:border-box}.pjd main{max-width:660px;margin:auto;padding:18px 15px 50px}.pjd h2,.pjd h3{margin:0;font-weight:640;letter-spacing:.01em;font-size:17px}.pjd h3{font-size:15px}.pjd section,.pjd aside{border-radius:15px;padding:15px;border:1px solid #87959940;background:color-mix(in srgb,currentColor 3%,transparent);margin-top:12px}.pjd p,.pjd small{display:block;font-size:12px;opacity:.74;margin:5px 0 9px;overflow-wrap:anywhere}.pjd button,.pjd input,.pjd select{font:inherit;color:inherit;border:1px solid #88969855;background:#89939d0d;padding:8px 10px;outline-offset:2px;border-radius:9px;max-width:100%}.pjd option{background:Canvas;color:CanvasText}.pjd button{cursor:pointer;font-weight:550;line-height:1.4}.pjd button:hover{background:#799baa25}.pjd button:disabled{opacity:.5;cursor:default}.pjd .main,.pjd nav button[aria-pressed=true]{background:#117364;color:white;border-color:transparent}.pjd .main:hover{background:#095f52}.pjd .main{padding:10px 14px}.pjd nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:16px}.pjd nav button{font-size:12px;padding:9px 0;border-color:transparent}.pjd label{display:block;margin:10px 0;font-size:12px}.pjd input:not([type=checkbox]),.pjd select{font-size:13px;display:block;width:100%;margin-top:4px}.pjd .line{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.pjd .line>*{flex:1}.pjd aside{background:#20a68c13;overflow-wrap:anywhere;white-space:pre-wrap}.pjd aside.bad{background:#df5d3519;border-color:#ef865855}.pjd code{display:block;white-space:pre-wrap;overflow-wrap:anywhere;max-height:165px;overflow:auto;font-size:12px;margin:10px 0}.pjd details{margin:9px 0}.pjd summary{cursor:pointer;font-size:12px}.pjd .path{font-size:12px;opacity:.7;word-break:break-all}.pjd img{width:100%;border-radius:10px;margin-top:12px}.pjd .tag{display:inline-block;font-size:11px;font-weight:600;letter-spacing:.06em;border-radius:6px;padding:2px 7px;background:#19b59520;margin-right:8px}.pjd .top{display:flex;gap:8px;align-items:center;justify-content:space-between}.pjd .top button{font-size:12px;padding:5px 9px}.pjd .line label{min-width:88px}@container(max-width:320px){.pjd main{padding:12px 8px}.pjd section{padding:10px}.pjd nav{grid-template-columns:repeat(2,1fr)}}'
  const read=k=>{try{return JSON.parse(localStorage.getItem('pj1:'+k))}catch{}}
  const save=(k,v)=>{try{localStorage.setItem('pj1:'+k,JSON.stringify(v))}catch{}}
  const label=d=>d?.split(/[\\/]/).pop()||'选择项目'
  function TerminalLog({events=[],waiting='',error='',local=false}){
    const box=useRef(null),follow=useRef(true)
    const last=events.at(-1)?.seq
    useEffect(()=>{
      if(box.current&&follow.current)box.current.scrollTop=box.current.scrollHeight
    },[last,waiting,error])
    const block=(v,i)=>{
      const command=v.kind==='command',ai=v.source==='DeepSeek'
      const color=command?(ai?'#94c7ff':v.source==='用户'?'#77e2c5':'#acc2d6'):v.kind==='error'?'#ffad9a':v.kind==='note'?'#94a8b9':'#d4e2e9'
      const label=command?(ai?'DeepSeek':v.source==='用户'?'你':'系统')+'：':v.kind==='note'?'':v.channel==='本机'?'本机反馈：':'服务器反馈：'
      return h('span',{key:v.seq,'data-kind':v.kind,style:{display:'block',color,marginTop:!i?0:command?15:5}},
        label&&h('span',{style:{display:command?'inline':'block',fontWeight:command?650:400,color:command?color:'#8ca4b6'}},label),
        command&&h('span',{style:{opacity:.85}},v.channel==='本机'?'本机 $ ':'$ '),v.text)
    }
    return h('pre',{ref:box,role:'log','aria-live':'polite',tabIndex:0,onScroll:e=>{
      const x=e.currentTarget;follow.current=x.scrollHeight-x.clientHeight-x.scrollTop<30
    },style:{margin:'12px 0',padding:'13px 14px',borderRadius:10,font:'13px/1.7 Consolas,"Microsoft YaHei",monospace',whiteSpace:'pre-wrap',overflowWrap:'anywhere',height:local?'26vh':'clamp(158px,40vh,500px)',overflow:'auto',background:'#08131d',color:'#bdd1de',border:'1px solid #7896ae26',scrollbarWidth:'thin'}},
      ...events.map(block),waiting&&h('span',{style:{display:'block',marginTop:7,color:'#ffc87d'}},waiting),
      error&&h('span',{style:{display:'block',color:'#ffad9a'}},error))
  }
  function Dock({sid,reveal}){
    const [env,setEnv]=useState({}),[dir,setDir]=useState(''),[info,setInfo]=useState(null),[o,set]=useState({})
    const [draft,setDraft]=useState('')
    const [tab,select]=useState('服务器'),[busy,wait]=useState(''),[msg,tell]=useState(''),[bad,fail]=useState(false)
    const [paused,pause]=useState(false),[isLocal,markLocal]=useState(false)
    const [plan,preview]=useState(null),[tabs,showTabs]=useState([]),[origin,link]=useState(''),[pic,display]=useState(''),[edit,change]=useState(false)
    const post=async (action,data={})=>{
      const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Project-Dock':'1'},body:JSON.stringify({sid,action,dir,options:o,...data})})
      const v=await r.json()
      if(!r.ok)throw Error(v.error||'请求失败')
      return v
    }
    useEffect(()=>{
      if((!origin&&!paused)||busy)return
      let dead=false
      const t=setInterval(async()=>{
        try{
          const current=await post('browserState',{options:{}})
          if(dead)return
          markLocal(current.local)
          pause(current.bound&&!current.origin)
          if(current.origin&&!origin){link(current.origin);tell('页面已恢复连接')}
          if(!current.origin){
            link('');display('')
            if(tab==='浏览器')tell(current.bound?'':'浏览器已关闭，连接已断开。')
          }
        }catch{}
      },1800)
      return ()=>{dead=true;clearInterval(t)}
    },[origin,paused,busy,tab,sid])
    const reset=(keep=false)=>{
      if(plan?.token&&!keep)void post('dismiss',{token:plan.token}).catch(()=>{})
      preview(null);tell('');fail(false)
    }
    const work=async (title,f,confirming=false)=>{
      if(busy)return
      reset(confirming);wait(title)
      try{await f()}catch(e){fail(true);tell(e.message)}finally{wait('')}
    }
    const [session,showSession]=useState(null),[popup,pop]=useState(false),[problem,report]=useState('')
    const [target,choose]=useState(null)
    const [line,writeLine]=useState('')
    const panel=useRef(null),ack=useRef('')
    useEffect(()=>{
      if(!popup||!session?.showSeq)return
      const key=session.id+':'+session.showSeq
      const timer=setInterval(()=>{
        const el=panel.current
        if(!el||document.hidden||ack.current===key||!el.getClientRects().length||!el.querySelector('[role=log] [data-kind=command]'))return
        if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return
        const rect=el.getBoundingClientRect()
        if(rect.left>=innerWidth||rect.right<=0||rect.bottom<=0||rect.top>=innerHeight)return
        const log=el.querySelector('[role=log]')
        log.scrollTop=log.scrollHeight
        log.scrollIntoView({block:'nearest'})
        ack.current=key
        post('sshSeen',{options:{id:session.id,seq:session.showSeq}}).catch(()=>{ack.current=''})
      },100)
      return ()=>clearInterval(timer)
    },[popup,session?.id,session?.showSeq])
    const active=session?.state==='ready'
    const [result,setResult]=useState(null)
    const receipt=result?.dir===dir?result:null
    const feedback=()=>receipt&&!(bad&&msg&&receipt.state!=='error')&&h('aside',{role:'status',className:receipt.state==='error'?'bad':'',
      style:{margin:'10px 0',borderLeft:'4px solid '+({ok:'#20b68f',warn:'#d8a448',error:'#dc6240',busy:'#5599ce'}[receipt.state])}},
      h('strong',null,(receipt.state==='ok'?'✓ ':'')+receipt.text),
      receipt.state!=='busy'&&h('div',{style:{opacity:.78,fontSize:12}},new Date(receipt.time).toLocaleString('zh-CN')+' · 耗时 '+Math.ceil((receipt.time-receipt.start)/1000)+' 秒'))
    const [localEvents,localLog]=useState([])
    const seen=useRef({git:'',ssh:0})
    useEffect(()=>{
      if(!info)return
      let stopped=false,inFlight=false
      async function poll(){
        if(inFlight||document.hidden)return
        inFlight=true
        try{
          const a=await post('activity',{options:{}})
          if(stopped||a.dir!==info.dir)return
          setResult(a.release||null)
          localLog(old=>old.at(-1)?.seq===a.events.at(-1)?.seq?old:a.events)
          if(!busy&&a.request&&seen.current.git!==a.request.token&&!session?.ticket&&!plan){
            seen.current.git=a.request.token
            pop(false);select('GitHub');preview(a.request);tell('');fail(false)
          }
        }catch{}finally{inFlight=false}
      }
      poll()
      const timer=setInterval(poll,busy?950:2300)
      return ()=>{stopped=true;clearInterval(timer)}
    },[info,busy,session?.ticket?.id,plan?.token])
    const sync=async()=>{
      const {session:next}=await post('sshState')
      showSession(next)
      if(next?.ticket){select('服务器');pop(true)}
      return next
    }
    useEffect(()=>{
      if(!session||session.state==='closed')return
      let cancelled=false
      const id=setInterval(async()=>{
        try{
          const {session:n}=await post('sshState')
          if(cancelled)return
          showSession(n)
          const latest=n?.events?.findLast(v=>v.kind==='command'&&v.source==='DeepSeek')?.seq||0
          if(n?.ticket||latest>seen.current.ssh||n?.showSeq){
            if(latest>seen.current.ssh||n?.ticket?.id!==seen.current.ticket)reveal?.()
            pop(true);select('服务器')
          }
          seen.current.ticket=n?.ticket?.id
          seen.current.ssh=latest
        }catch{if(!cancelled)report('无法获取连接状态，请重新连接')}
      },session.busy?550:1100)
      return ()=>{cancelled=true;clearInterval(id)}
    },[session?.id,session?.state,session?.busy])
    const open=server=>work('正在连接服务器',async()=>{
      choose(server);writeLine('');report('');pop(true);showSession(null);seen.current.ssh=0
      try{
        const result=await post('sshOpen',{options:server})
        showSession(result.session)
      }catch(e){report(e.message)}
    })
    const leave=()=>work('正在断开',async()=>{
      await post('sshClose')
      showSession(null);pop(false);report('');choose(null)
    })
    const command=op=>work('执行中',async()=>{
      report('')
      try{
        const {session:n}=await post('sshAction',{options:{op,id:session.id,line:op==='typed'?line:undefined},token:session.ticket?.id})
        showSession(n)
        if(op==='typed')writeLine('')
        if(op==='deploy')setResult((await post('activity')).release)
      }catch(e){report(e.message);await sync()}
    })
    const consoleView=()=>{
      const ticket=session?.ticket
      const host=session?.host||target?.host
      const failed=session?.state==='closed'||(!session&&problem)
      return h('div',{className:'server-window',ref:panel,role:'dialog','aria-label':'服务器终端',style:{position:'absolute',inset:0,zIndex:5,background:'#08111bcf',overflow:'auto',padding:'16px 10px'}},
        h('section',{style:{margin:'0 auto',maxWidth:540,background:'#14212c',color:'#eaf2fb',border:'1px solid #89a9ba40',boxShadow:'0 15px 45px #0003'}},
          h('div',{className:'top'},head('服务器终端'),button('收起',()=>pop(false),false,!!ticket)),
          h('div',{style:{color:failed?'#ffc29d':active?'#64e6c8':'#ffda97',marginTop:8}},failed?'● 未连接':active?'● 已连接 · 命令直接执行':'● 连接中…'),
          hint((session?.project||label(dir))+' · '+host),
          feedback(),
          h(TerminalLog,{events:session?.events,waiting:session?.busy?'执行中 · '+session.busy:!session&&!problem?'正在登录，等待服务器响应…':'',error:problem}),
          active&&ticket?h('aside',{key:ticket.id,ref:el=>{if(el&&el.dataset.shown!=='1'){el.dataset.shown='1';el.scrollIntoView({block:'nearest'})}}},head('请确认操作'),h('p',null,ticket.title),
            row(button('取消',()=>command('cancel')),button('确认执行',()=>command('confirm'),true))):
          active?h('div',null,
            h('form',{style:{display:'flex',gap:7,alignItems:'center',marginBottom:12},onSubmit:e=>{
              e.preventDefault()
              if(e.isTrusted&&line.trim()&&!session.busy&&!busy)command('typed')
            }},
              h('strong',{style:{color:'#77e2c5',whiteSpace:'nowrap'}},'你 $'),
              h('input',{'aria-label':'我的服务器命令',placeholder:'输入命令，回车执行',value:line,disabled:!!busy||!!session.busy,autoComplete:'off',spellCheck:false,
                style:{minWidth:0,margin:0,flex:1,fontFamily:'Consolas,monospace',color:'#77e2c5'},onChange:e=>writeLine(e.target.value)}),
              h('button',{type:'submit',className:'main',style:{flexShrink:0},disabled:!!busy||!!session.busy||!line.trim()},'执行')),

            h('div',{style:{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}},...session.choices.map(([k,v])=>
              h('button',{type:'button',key:k,className:k==='deploy'?'main':'',disabled:!!busy||!!session.busy,onClick:()=>command(k)},v))),
            !session.choices.some(([k])=>k==='deploy')&&hint('其他操作可在左侧对话中提出。')):
          failed&&target&&row(button('重新连接',()=>open(target),true),button('独立终端',()=>work('打开终端',async()=>{const v=await post('terminal',{options:target});report(v.msg)}))),
          !ticket&&h('div',{style:{marginTop:12}},row(button(failed?'返回':'断开连接',leave,false,!!session?.busy)))))
    }

    const load=async d=>{
      const v=await post('inspect',{dir:d.trim()})
      if(info&&info.dir!==v.dir){
        localLog([]);setResult(null);link('');pause(false);display('');markLocal(false)
        pop(false);showSession(null);choose(null);report('');writeLine('')
      }
      showTabs([]);setDraft(v.dir)
      setDir(v.dir);setInfo(v);change(false);save('project:'+sid,v.dir)
      const prefs=read(v.dir)||{}
      const mode=prefs.mode||v.mode||v.names.find(n=>/^(deploy:prod(uction)?|release:prod(uction)?)$/.test(n))||''
      const fallback=v.site||''
      const url=prefs.url||fallback
      set({newName:'',site:v.site,channel:'msedge',port:'9222',...v.ssh,...prefs,mode,url})
    }
    useEffect(()=>{work('正在识别项目',async()=>{
      const init=await post('start')
      setEnv(init);link(init.origin);markLocal(!!init.local);pause(!!init.bound&&!init.origin);display('')
      const current=await sync()
      const d=current?.dir||read('project:'+sid)||init.cwd||init.presets[0]
      change(true);setDraft(d||'');if(d)await load(d)
    })},[sid])
    const update=fields=>{reset();set({...o,...fields,...('port' in fields||'channel' in fields?{tab:''}:{})});if(!('tab' in fields))showTabs([])}
    const remember=()=>{
      const {message,includeNew,tab,...prefs}=o
      for(const key of ['url','site']){
        try{
          const raw=String(prefs[key]||'').trim()
          if(!raw)throw Error()
          const u=new URL(/^https?:\/\//i.test(raw)?raw:(/^(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(raw)?'http://':'https://')+raw)
          if(u.username||u.password)throw Error()
          prefs[key]=u.origin+u.pathname
        }catch{delete prefs[key]}
      }
      save(dir,prefs)
    }
    const act=(action,title)=>work(title,async()=>{
      remember()
      let v
      try{v=await post(action,{token:plan?.token})}
      catch(e){
        if(action==='deploy'){
          const a=await post('activity').catch(()=>null)
          if(a?.release?.state==='error'&&a.release.text.includes(e.message)){setResult(a.release);return}
        }
        throw e
      }
      if(v.token)preview(v)
      if(v.tabs)showTabs(v.tabs)
      if(v.image)display('data:image/jpeg;base64,'+v.image)
      if(v.origin!==undefined){pause(false);markLocal(!!v.local);link(v.origin);showTabs([]);display('');tell(v.origin?'当前会话已连接 '+v.origin:'连接已断开')}
      if(v.release)setResult(v.release)
      if(v.msg)tell(v.msg)
      if(action==='confirm'&&plan?.repo)await load(dir)
    },action==='confirm')
    const button=(title,fn,primary=false,disabled=false)=>h('button',{type:'button',className:primary?'main':'',onClick:fn,disabled:!!busy||disabled},title)
    const input=(title,k,placeholder='')=>h('label',null,title,h('input',{disabled:!!busy,placeholder,value:o[k]??'',autoComplete:'off',onChange:e=>update({[k]:e.target.value,...(k==='host'?{key:'',sshPort:'',user:''}:{})})}))
    const picker=(title,k,list)=>h('label',null,title,h('select',{value:o[k]||'',disabled:!!busy,onChange:e=>update({[k]:e.target.value})},...list.map(([v,l])=>h('option',{key:v,value:v},l))))
    const hint=s=>h('p',null,s)
    const row=(...nodes)=>h('div',{className:'line'},...nodes)
    const head=s=>h('h3',null,s)
    const saveButton=()=>button('保存设置',()=>{remember();fail(false);tell('已保存在本机')})
    const settings=(...children)=>h('details',{style:{margin:'14px 0 0'}},h('summary',null,'高级设置'),...children,saveButton())
    const ssh=()=>{
      const list=[...env.hosts||[]]
      if(o.host&&!list.some(v=>v.host.toLowerCase()===o.host.toLowerCase()&&Number(v.sshPort||22)===Number(o.sshPort||22)&&(!o.user||v.user===o.user)&&(!o.key||v.key===o.key))){
        list.push({title:'本项目已保存',host:o.host,sshPort:o.sshPort,user:o.user,key:o.key})
      }
      if(active)return h('section',null,head('已连接 · '+session.project),hint(session.host),hint('现在可以在左侧直接告诉 DeepSeek 要做什么。'),row(button('打开终端',()=>pop(true),true),button('断开连接',leave,false,!!session.busy)))
      return h('section',{key:'ssh'},head('选择服务器'),
        ...list.map((v,i)=>{
          const title=v.title||v.host
          const address=(v.user?v.user+'@':'')+v.host+(v.sshPort?':'+v.sshPort:'')
          return h('button',{key:i,type:'button',disabled:!!busy,onClick:()=>open(v),'aria-label':'连接 '+title+' '+address,
            style:{display:'flex',alignItems:'center',textAlign:'left',width:'100%',marginTop:10,padding:'12px 10px',gap:8}},
            h('span',{style:{flex:1,minWidth:0,overflowWrap:'anywhere'}},h('strong',null,title),
              h('small',{style:{margin:'4px 0 0',fontWeight:400}},address)),
            h('span',{className:'main',style:{borderRadius:8,padding:'7px 12px',flexShrink:0}},'连接'))
        }),
        h('details',{style:{marginTop:14},key:dir},h('summary',null,'其他服务器'),
          input('服务器地址或别名','host','例如 dev.example.com'),
          row(input('用户名','user','使用 SSH 配置'),input('端口','sshPort','默认 22')),
          input('私钥路径（可选）','key','使用本机默认密钥'),
          row(button('测试连接',()=>act('ssh','正在测试连接'),false,!o.host),
            button('保存并连接',()=>{remember();open(o)},true,!o.host)),
          hint('手动设置用于本项目的 SSH 连接与远程脚本。首次连接请核对主机指纹。')))
    }
    const browser=()=>h('section',null,head('浏览器连接'),hint('只向当前会话开放选定页面的读取、滚动、点击和填写。请勿选择含敏感信息的页面。'),
      picker('连接方式','channel',[['msedge','Edge · 新窗口'],['chrome','Chrome · 新窗口'],['cdp','已有浏览器 · 本机调试端口']]),
      o.channel==='cdp'?input('本机端口','port','9222'):
        h('div',null,
            input('打开网址','url','https://… 或 localhost:端口')),
      tabs.length>0&&picker('选择页面','tab',[['','请选择'],...tabs.map(t=>[t.url,t.title+' · '+t.url])]),
      row(button(o.channel==='cdp'&&!o.tab?'读取标签页':origin?'重新连接':'连接浏览器',()=>act('connect','正在连接浏览器'),true),(origin||paused)&&button('断开',()=>act('disconnect','正在断开'))),
      paused&&hint('已暂停访问其他网站，返回原网站后自动恢复。'),
      origin&&h('div',null,hint((isLocal?'本地预览 · ':'已连接 ')+origin+' · 可在对话中让 DeepSeek 检查页面'),button('查看截图',()=>act('shot','正在截图'))),
      pic&&h('img',{src:pic,alt:'浏览器预览'}))
    const github=()=>h('section',null,head(info.repo||info.expectedRepo||'首次上传 · 私有仓库'),hint(info.issue||('分支 '+(info.branch||'未选择')+' · 不强制覆盖远端')),
      !info.repo&&input('GitHub 用户名 / 仓库名','newName','owner/repository'),
      input('提交说明','message','更新项目'),
      !info.init&&h('label',null,h('input',{type:'checkbox',checked:!!o.includeNew,disabled:!!busy,onChange:e=>update({includeNew:e.target.checked})}),' 包含未跟踪的新文件'),
      hint(info.init?'将初始化 Git，首次提交包含未忽略的文件。':'会提交已跟踪的修改和删除，并推送当前分支的本地提交。'),
      row(button('预览上传内容',()=>act('git','正在核对文件与远端'),true,!!info.issue||!!plan)))
    const deploy=()=>{
      if(active&&session.choices.some(([k])=>k==='deploy'))return h('section',null,head('更新线上项目'),hint(session.project+' · '+session.host+' · 点击后直接发布'),row(button('更新上线',()=>{pop(true);command('deploy')},true)))
      const remote=o.mode==='@ssh'
      const ready=remote?!!(o.host&&o.remoteScript):o.mode==='@edge'?info.edge:info.names.includes(o.mode)
      const target=remote?o.host:o.mode==='@edge'?'EdgeOne':o.mode?'npm run '+o.mode:''
      return h('section',{key:'deploy'},
        head(ready?(remote?target:'更新线上项目'):'尚未配置上线'),
        ready?(hint((!remote&&o.site?o.site:remote?o.remoteScript:'使用项目现有配置')+' · 点击后直接发布')):
          hint(remote?'请设置服务器和部署脚本。':'请在高级设置里指定部署脚本。'),
        row(button('更新上线',()=>act('deploy','部署中，请勿重复操作…'),true,!ready||receipt?.state==='busy')),
        settings(
          h('label',null,h('input',{type:'checkbox',disabled:!!busy,checked:remote,onChange:e=>update({mode:e.target.checked?'@ssh':info.mode})}),' 在服务器上运行脚本'),
          remote?input('服务器部署脚本','remoteScript','/opt/app/deploy.sh'):
            h('div',null,info.edge&&button('使用 EdgeOne',()=>update({mode:'@edge'})),
              o.mode==='@edge'?button('改用 npm 脚本',()=>update({mode:info.names.includes('deploy')?'deploy':''})):input('npm 脚本名','mode','例如 deploy'),
              input('发布后检查网址（可选）','site','https://…')),
          hint(remote?'服务器地址在服务器页设置。':'部署目标由项目脚本决定。')))
    }
    return h('div',{className:'pjd',style:{position:'relative',overflow:popup?'hidden':'auto'}},h('style',null,css),popup&&consoleView(),h('main',{style:popup?{display:'none'}:{}},
      h('div',{className:'top'},h('h2',null,'项目助手'),button(edit?'收起':'切换项目',()=>{setDraft(dir);change(!edit)})),
      info&&h('div',{style:{marginTop:10}},h('span',{className:'tag'},label(info.dir)),h('span',{className:'path'},info.dir)),
      edit&&h('section',null,h('select',{'aria-label':'切换项目',value:'',disabled:!!busy,onChange:e=>{const d=e.target.value;if(d)work('正在识别项目',()=>load(d))}},
        h('option',{value:''},'选择常用项目'),...[...new Set([env.cwd,...env.presets||[]].filter(Boolean))].map(d=>h('option',{key:d,value:d},label(d)))),
        h('label',null,'或输入项目路径',h('input',{disabled:!!busy,value:draft,onChange:e=>setDraft(e.target.value),onKeyDown:e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&draft.trim())work('正在识别项目',()=>load(draft))}})),
        button('打开项目',()=>work('正在识别项目',()=>load(draft)),true,!draft.trim())),
      info&&h('div',null,h('nav',null,...['服务器','浏览器','GitHub','上线'].map(n=>h('button',{type:'button',key:n,'aria-pressed':tab===n,disabled:!!busy,onClick:()=>{reset();select(n)}},n))),
        ({'服务器':ssh,'浏览器':browser,'GitHub':github,'上线':deploy})[tab](),
        !plan&&tab==='浏览器'&&h('div',{style:{marginTop:10}},saveButton())),
      tab==='上线'&&feedback(),
      plan&&h('aside',null,head(plan.source==='DeepSeek'?'DeepSeek 请求上传':'确认上传'),hint(dir),
        plan.repo?h('div',null,h('b',null,(plan.create?'新建私有仓库 ':'')+plan.repo+' / '+plan.branch),
          hint(plan.files.length+' 个改动 · 已有 '+plan.ahead+' 个提交 · 排除 '+plan.blocked+' 个敏感路径 · 未选 '+plan.skipped+' 个新文件'),
          h('code',null,plan.files.join('\n')),hint('请确认提交历史与文件可分享。推送可能触发仓库自动部署。')):h('b',null,plan.title),
        row(button('取消',()=>reset()),button('确认上传',()=>act('confirm','正在上传…'),true))),
      localEvents.length>0&&['上线','GitHub'].includes(tab)&&h(TerminalLog,{events:localEvents,local:true}),
      (busy||msg)&&h('aside',{className:bad?'bad':'',role:'status'},busy||msg)))
  }
  function Icon(){return h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'},h('path',{d:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM3 9h18m-13 6 4-3 4 3m-4-3v5'}))}
  function apply(ctx){
    const id='dsh-project-dock',kind='project-dock'
    ctx.effect(()=>ctx.sidebarRightTabs.register({id,kind,title:()=> '项目助手',keepMounted:true,guide:[{id:'open',order:34,title:()=> '项目助手',description:()=> '连接服务器和浏览器，上传 GitHub 与发布项目',icon:Icon}]}),'project tab')
    const slot=(name,config,component)=>ctx.effect(()=>ctx.slots.inject(name,()=>ctx.slots.register({name,...config},component)),'project slot '+name)
    slot('sidebar.right.pane.tab',{key:id,inject:sid=>({sid})},({sid})=>h(Dock,{key:sid,sid,reveal:()=>{
      try{const active=ctx.sidebarRight.mounted?.getSnapshot?.()
        if(!active||active===sid)ctx.sidebarRight.openTab(kind)
      }catch{}
    }}))
    slot('conversation.session.header.utilities',{id,order:-9,inject:()=>({})},()=>h('button',{type:'button',title:'项目助手','aria-label':'项目助手',style:{background:'transparent',color:'inherit',border:0,cursor:'pointer',padding:'5px',display:'inline-flex'},onClick:()=>ctx.sidebarRight.openTab(kind)},h(Icon)))
  }
  return {apply,inject:['slots','sidebarRight','sidebarRightTabs'],Dock}
}})
