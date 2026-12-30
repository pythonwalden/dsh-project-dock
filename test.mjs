import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'
import http from 'node:http'
import {project,inspect,run,plan,slug,privatePath} from './projects.js'
import {sshArgs,remotePlan} from './server.js'
import {connect,disconnect,connected,pageAction,portOf} from './browser.js'
import {handle} from './index.js'
const fixture=t=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'dock-test-'))
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}))
 return d
}
test('拒绝非 GitHub、敏感路径与危险参数',()=>{
 assert.equal(slug('git@github.com:abc/xyz.git'),'abc/xyz')
 assert.throws(()=>slug('https://a@github.com/abc/x'))
 assert.throws(()=>portOf('9000/path'))
 assert.throws(()=>sshArgs({host:'-oProxyCommand'}))
 assert.throws(()=>remotePlan({host:'x',remoteScript:'/tmp/test;echo x.sh'}))
 assert.ok(sshArgs({host:'dev',sshPort:'2345'}).includes('2345'))
 for(const f of ['.env','.env.local','src/a.pem','node_modules/pkg','dir/id_rsa','.edgeone/project.json'])assert.ok(privatePath(f),f)
})
test('一键发布、阻止重复部署、保留结果',async t=>{
 const dir=fixture(t),sid='localtest'
 const file=path.join(dir,'package.json')
 fs.writeFileSync(file,JSON.stringify({scripts:{deploy:'node run.cjs'}}))
 fs.writeFileSync(path.join(dir,'run.cjs'),"require('fs').writeFileSync('done','test')")
 const call=(action,token)=>handle({},{sid,action,dir,token,options:{mode:'deploy'}})
 assert.equal((await inspect(project(dir))).mode,'deploy')
 await call('inspect')
 const task=call('deploy')
 await assert.rejects(()=>call('deploy'),/执行/)
 assert.equal((await task).release.state,'warn')
 assert.match((await call('activity')).release.text,/未配置/)
 await assert.rejects(()=>call('confirm','bad'))
 assert.equal(fs.readFileSync(path.join(dir,'done'),'utf8'),'test')
})
test('Git 首次上传与本地模拟远端更新',async t=>{
 const d=fixture(t),remote=fixture(t)
 const git=(...args)=>run(d,'git',args)
 await run(remote,'git',['init','--bare','-b','main'])
 fs.writeFileSync(path.join(d,'.env'),'SECRET')
 fs.writeFileSync(path.join(d,'hello.txt'),'v1')
 const initial=await plan(d,'test/local-preview',true)
 assert.deepEqual(initial.files,['hello.txt'])
 assert.equal(initial.blocked,1)
 await git('config','user.name','test');await git('config','user.email','test@example.org')
 await git('remote','add','origin',remote)
 const mod=fs.readFileSync('projects.js','utf8').replace('repo=slug(remote)',"repo='test/local'")
 const local=await import('data:text/javascript;base64,'+Buffer.from(mod).toString('base64'))
 const a=await local.plan(d,'test')
 await local.publish(d,{},a.stamp)
 assert.equal(await run(remote,'git',['show','main:hello.txt']),'v1')
 fs.writeFileSync(path.join(d,'new.txt'),'new')
 const onlyNew=await local.plan(d,'test')
 assert.deepEqual(onlyNew.changes,['新增  new.txt'])
 assert.equal(onlyNew.blocked,1)
 fs.appendFileSync(path.join(d,'.git/info/exclude'),'\nignored.txt\n')
 fs.writeFileSync(path.join(d,'ignored.txt'),'ignored')
 fs.unlinkSync(path.join(d,'hello.txt'))
 assert.deepEqual((await local.plan(d,'test')).changes,['删除  hello.txt','新增  new.txt'])
 fs.writeFileSync(path.join(d,'hello.txt'),'v2')
 const b=await local.plan(d,'test')
 fs.writeFileSync(path.join(d,'hello.txt'),'v3')
 await assert.rejects(()=>local.publish(d,{},b.stamp),/变化/)
 const c=await local.plan(d,'test')
 assert.deepEqual(c.changes,['修改  hello.txt','新增  new.txt'])
 await local.publish(d,{},c.stamp)
 assert.equal(await run(remote,'git',['show','main:new.txt']),'new')
 assert.equal((await run(remote,'git',['ls-tree','--name-only','main'])).trim(),'hello.txt\nnew.txt')
 assert.equal(await run(remote,'git',['show','main:hello.txt']),'v3')
})
test('仅操作选定的页面，断开后不能读取',async t=>{
 const srv=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<title>test</title><label>name<input></label><button onclick="this.textContent=1">confirm</button>')})
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 t.after(()=>srv.close())
 const sid='t'
 await connect(sid,{channel:'msedge',url:'http://127.0.0.1:'+srv.address().port},true)
 t.after(()=>disconnect(sid))
 assert.ok(connected(sid))
 await assert.rejects(()=>pageAction('another',{action:'read'}))
 await pageAction(sid,{action:'fill',target:'name',value:'ok'})
 assert.match((await pageAction(sid,{action:'click',target:'confirm'})).text,/1/)
 assert.ok((await pageAction(sid,{action:'screenshot'})).image.length>100)
 await disconnect(sid)
 await assert.rejects(()=>pageAction(sid,{action:'read'}))
})

test('切换项目时拒绝旧标签发来的上线请求',async t=>{
 const a=fixture(t),b=fixture(t),sid='switch-test'
 fs.writeFileSync(path.join(a,'package.json'),JSON.stringify({scripts:{deploy:'node -v'}}))
 const call=(dir,action)=>handle({},{sid,dir,action,options:{mode:'deploy'}})
 await call(a,'inspect');await call(b,'inspect')
 await assert.rejects(()=>call(a,'deploy'),/选择当前项目|切换/)
})
test('浏览器不能把 404 当成连接成功',async t=>{
 const srv=http.createServer((req,res)=>{res.writeHead(404);res.end('Not found')})
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 t.after(async()=>{await disconnect('bad-http');srv.close()})
 await assert.rejects(()=>connect('bad-http',{channel:'msedge',url:'http://127.0.0.1:'+srv.address().port},true),/404/)
})
