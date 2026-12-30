import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
const norm=d=>path.resolve(d).toLowerCase()
export function catalog(){
  const f=path.join(os.homedir(),'.dsh/project-dock/projects.json')
  if(!fs.existsSync(f))return []
  const rows=JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
  if(!Array.isArray(rows))throw Error('项目清单应为数组')
  return rows.filter(x=>typeof x?.dir==='string'&&/^[a-z]:[\\/]/i.test(x.dir))
}
export function mapping(d){return catalog().find(x=>norm(x.dir)===norm(d))||{}}
export function serviceOf(d,o){
  const m=mapping(d)
  if(!m.host||m.host!==o.host||m.user!==o.user||Number(m.port||22)!==Number(o.sshPort||22))return ''
  return /^[a-zA-Z0-9][\w@.-]{0,99}$/.test(m.service||'')?m.service:''
}
export function targets(list){
  for(const m of catalog()){
    if(!m.host||!m.user||!serviceOf(m.dir,{host:m.host,user:m.user,sshPort:m.port}))continue
    if(!list.some(v=>v.host===m.host&&v.user===m.user&&Number(v.sshPort||22)===Number(m.port||22)))
      list.push({host:m.host,user:m.user,sshPort:String(m.port||22),title:path.basename(m.dir)})
  }
  return list
}
