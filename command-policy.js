import {check,scrub} from './projects.js'

export function validate(command){
  check(typeof command==='string'&&command.trim()&&command.length<=6000,'请提交一条不超过 6000 字符的非交互命令，不要自行改插件')
  check(!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(command.replace(/\n/g,'')),'命令包含控制字符，请移除后重新申请')
  check(scrub(command)===command.trim()&&!/(?:^|\s)(?:-p|--password|--token|--api-key)\s*=\S|-----BEGIN|(?:^|\s)[\w]*(?:PASSWD|PASSWORD|TOKEN|SECRET|API_KEY)=/i.test(command),'请勿在命令中传入凭据，请使用服务器已有的安全配置')
  return command.trim()
}
export const shellCommand=command=>"/bin/sh -c '"+command.replaceAll("'","'\\''")+"'"
