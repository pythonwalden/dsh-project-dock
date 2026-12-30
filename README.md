# 项目助手 · Project Dock

在 DeepSeek Harness 的右侧面板里查看服务器命令，连接一个网页，核对即将推送的文件，或运行项目自己的部署脚本。适用于 Windows 桌面端，社区插件。

[安装和使用教程](docs/guide.md) · [下载源码](https://github.com/pythonwalden/dsh-project-dock/archive/refs/heads/main.zip) · [项目介绍](https://huangzhenyang.cn/#project-dock)

| 服务器终端 | 浏览器连接 |
| --- | --- |
| ![手动命令和 DeepSeek 命令按颜色区分](docs/terminal.png) | ![浏览器目标选择](docs/browser.png) |

截图来自插件界面，主机、路径和命令回显使用演示数据。

## 使用场景

- **服务器**　选择 OpenSSH 别名，输入命令或让 DeepSeek 查询项目占用。终端按时间显示发起人、命令和返回值。每条命令在独立子 Shell 执行。
- **浏览器**　打开 Edge、Chrome 或选定本机调试端口中的标签页。允许读取、滚动、点击与填写普通文本框。跨站跳转暂停访问。
- **GitHub**　点击「预览上传内容」，自动列出新增、修改和删除的文件。核对仓库、分支和已有提交后，点「确认上传」。首次创建仓库默认为私有。
- **上线**　运行已有 npm 脚本或指定的远程脚本，阻止同一项目重复发布。显示完成时间、耗时和可访问性检查结果。

**权限提醒**　连接服务器后，模型的通用命令在面板显示后直接执行，可能改动文件或服务。部署按钮也会立即执行。请使用最小权限账号，避免连接含敏感信息的网页。只对可信项目启用。

## 本地检查

需要 Node.js 22+、Git 和 Edge。运行 npm ci 后执行 npm test。测试使用临时仓库、本机 HTTP 页面和模拟发布脚本，不连接生产服务器。

客户端由 client.js 渲染，index.js 管理会话与工具，session.js 管理 SSH 和执行记录，browser.js 管理浏览器，projects.js 处理 Git 和发布。通用版不附带任何个人项目的服务器、密钥或发布流程。

MIT 许可。与 DeepSeek 官方无隶属关系。
