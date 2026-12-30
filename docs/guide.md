# 安装与使用

## 1. 安装

适用于使用桌面 profile 和 pnpm 锁文件的 DeepSeek Harness Windows 版本。先安装 Node.js 22 或更高版本、Git、Windows OpenSSH 客户端和 Edge 或 Chrome，并启动过一次 Harness。完全退出 Harness 后，在 PowerShell 运行以下命令。

    git clone https://github.com/pythonwalden/dsh-project-dock.git
    cd dsh-project-dock
    npm.cmd ci --ignore-scripts
    node setup.mjs --check
    node setup.mjs --install

检查失败时请停止安装并核对桌面配置格式。安装程序会备份用户目录下 .dsh/profiles/desktop 中的 package.json 和 pnpm-lock.yaml，注册本地插件并建立目录链接。保留源码目录。重新启动，在会话标题栏点击「项目助手」。

## 2. 先试一个页面

在「切换项目」中打开本地项目目录。在「浏览器」中选择 Edge，输入项目网址并连接。在左侧对话输入「读一下当前页面，列出主要按钮，先不要点击」。本地开发网址需要提前启动项目。现有浏览器须开启仅本机可访问的调试端口，选择标签页后才会连接。完成后点「断开」。

## 3. 连接服务器

在本机 OpenSSH 配置中添加别名，先独立核对主机指纹并完成密钥登录。也可在「其他服务器」填写参数。选择服务器后，在终端点「磁盘空间」或对话中请求「查看当前目录」。浅绿标记本人，蓝色标记 DeepSeek。每次通用命令都从登录目录开始。

按需在用户目录下创建 .dsh/project-dock/projects.json。以下为示例，请按实际情况替换。仅填写已有信息，勿放密钥或口令。

    [
      {
        "dir": "D:/Projects/notes",
        "site": "https://notes.example.com",
        "repo": "example/notes",
        "host": "demo.example.com",
        "user": "demo",
        "port": 22,
        "service": "notes"
      }
    ]

服务快捷操作依赖 systemd。模型的通用命令具有账号权限，可能改变服务器状态。内置「重启服务」需要手动确认，通用命令不受此限制。仅在可信对话中连接，离开前主动断开。

## 4. 上传与发布

GitHub 页会识别 origin 和分支。首次上传需登录 Git Credential Manager 并填写 用户名/仓库名。新项目预览会初始化 Git。

1. 点击「预览上传内容」。插件自动标注新增、修改和删除的文件，跳过 Git 忽略的新文件。未改动的文件不会重复提交。
2. 核对仓库、分支、文件清单和待推送的本地提交，点击「确认上传」。如果预览后文件有变化，请重新预览。

想保留某个新文件在本机，可以先取消预览，将它加入 .gitignore 或 .git/info/exclude，再重新检查。路径和密钥检查不能代替人工审阅。切换标签或取消会撤回预览。

上线页识别 npm run deploy，亦可在高级设置指定脚本。远程模式运行服务器已有的 bash 脚本，文件同步由脚本负责。网址只检查可访问性，不能证明线上版本已更新。点「更新上线」会直接执行，先核对项目与脚本。要允许已绑定服务从对话调用 deploy，可在对应配置中显式添加 "deploy": "deploy"，执行的是本地 npm run deploy。发布超时请先核对实际状态，避免重复执行。

## 5. 卸载

退出 Harness 后在源码目录运行 node setup.mjs --remove。若安装后配置被其他程序修改，卸载程序会停止。此时先备份，仅移除桌面 profile 中 dsh-project-dock 依赖、bundles 条目、锁文件对应条目和 node_modules 下的同名目录链接。不要覆盖其他插件配置。
