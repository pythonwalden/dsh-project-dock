import test from 'node:test'
import assert from 'node:assert/strict'
import {validate,shellCommand} from './command-policy.js'
import {serverTool} from './session.js'
test('通用命令不按类别拦截，敏感信息和不可显示字符除外',()=>{
 for(const cmd of ['du -sh /srv/notes','printf hi | wc -c','cd /tmp && pwd','ls -lah'])assert.equal(validate(cmd),cmd)
 for(const s of ['', 'a\u202Eb','hello\rtest','TOKEN=hidden cmd','a'.repeat(6001)])assert.throws(()=>validate(s))
 assert.equal(shellCommand("printf 'hi'"),"/bin/sh -c 'printf '\\''hi'\\'''")
})
test('命令可见，模型无法直接确认',async()=>{
 const actions=serverTool.parameters.properties.action.enum
 assert.ok(actions.includes('size')&&actions.includes('command')&&!actions.includes('confirm'))
 await assert.rejects(()=>serverTool.execute({action:'command',command:'pwd'},{agent:{session:{id:'missing'}}}),/未连接/)
})
