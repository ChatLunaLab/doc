# AI 部署 {#ai-deploy}

如果你在用 Codex、Claude Code 等能在终端里执行命令的 AI 助手，可以让它帮你安装 ChatLuna。比如，你平时用 `ssh my-server` 登录服务器，就可以让助手通过同一个 SSH 连接，在服务器上启动 ChatLuna。

:::tip 前提条件
ChatLuna v2 目前处于[封闭内测](https://wj.qq.com/s2/28498345/j60d/)阶段。请根据安装方式申请相应的访问权限。

- **服务器**：你可以通过 SSH 登录一台 Linux 服务器，并有权[拉取官方镜像](./docker#registry)。目前镜像适用于 `linux/amd64`。ARM64 设备可以[从源码构建镜像](./docker#build-from-source)。
- **本机**：你可以通过 Git 访问 [ChatLunaLab/boilerplate](https://github.com/ChatLunaLab/boilerplate) 模板仓库。在想要存放项目的目录里打开 AI 助手即可。
:::

## 复制部署提示词 {#deployment-prompt}

选择「服务器」或「本机」，点击右上角的复制按钮，把整段提示词发给助手。如果要部署到服务器，也可以在末尾附上你平时使用的 SSH 命令。

::: code-group

```text [服务器]
Deploy ChatLuna v2 on my Linux server over SSH. Reply in Simplified Chinese.
Read https://chatluna.chat/manual/starter/docker.html first.

1. Ask for my SSH destination if I haven't provided it. Connect and check the CPU architecture, Docker, Compose v2 and port 5028. Install missing dependencies for this Linux distribution. If you need me to sign in or grant access, tell me where and wait for me to finish.
2. If you find an existing ChatLuna instance, ~/chatluna directory or matching Docker volume, describe what you found and ask how to proceed. Preserve existing settings and data.
3. On linux/amd64, create ~/chatluna/compose.yml using the official example. Use ghcr.io/chatlunalab/chatluna:edge and mount a named volume at /data. Publish container port 5028 only on 127.0.0.1. Use a free host port if 5028 is taken. On other architectures, confirm the build method with me first.
4. Run docker compose up -d in ~/chatluna. If the image pull requires authentication, have me sign in to ghcr.io on the server as the same OS user, then retry.
5. Wait for startup, check the container status and request /api/health on the server using the actual host port. Verify that ok is true and name is "chatluna". Fix any errors and check again.
6. Report the deployment directory and health check results. Give me the SSH tunnel command to run on my computer, the local URL to open and the command to view the initial password on the server. Use the actual ports. Keep passwords, tokens and URLs containing tokens out of the chat.

7. Ask if I want help setting up a model now. Offer to reuse my current provider, API endpoint, model ID and API key. Only use a key I explicitly approve for this server. If needed, let me enter it in the console. If I opt in, configure and test the default model.
8. Ask what I want to set up next (regular chat, a group chat character or coding) and where (web or a messaging platform). Follow https://chatluna.chat/manual/quickstart.html and the linked guides to configure my choices. Let me handle QR codes and sign-ins.
9. For a group chat character, ask about the group, name, personality and when to reply. Create or reuse a preset, then select the character engine and preset for that group only. For coding, enable @chatluna/bundle-coding and use the workspace I specify. Help me test the setup with a first message.
```

```text [本机]
Install and start ChatLuna v2 on this computer. Reply in Simplified Chinese.
Read https://chatluna.chat/manual/starter/cli.html first.

1. Check for Git, Node.js 24 or later and Yarn. Check whether port 5028 is free. Install missing dependencies. If I need to sign in to GitHub or grant access, tell me where and wait for me to finish.
2. If you find an existing ChatLuna instance or a my-bot directory here, describe what you found and ask how to proceed. Preserve existing settings and data.
3. Clone https://github.com/ChatLunaLab/boilerplate.git into ./my-bot. Enter that directory and run yarn install.
4. Run yarn chatluna start --dir . -d to start the instance in the background. Bind only to 127.0.0.1. If port 5028 is taken, set CHATLUNA_PORT to a free port before starting. Note the log file path printed by the launcher.
5. Wait for startup and request /api/health on the actual port. Verify that ok is true and name is "chatluna". Fix any errors and check again.
6. Open the console in my browser. Give me the URL, health check results, instance directory, log file path and commands to start and stop the instance. Keep passwords, tokens and URLs containing tokens out of the chat.

7. Ask if I want help setting up a model now. Offer to reuse my current provider, API endpoint, model ID and API key. Only use a key I explicitly approve for this local instance. If needed, let me enter it in the console. If I opt in, configure and test the default model.
8. Ask what I want to set up next (regular chat, a group chat character or coding) and where (web or a messaging platform). Follow https://chatluna.chat/manual/quickstart.html and the linked guides to configure my choices. Let me handle QR codes and sign-ins.
9. For a group chat character, ask about the group, name, personality and when to reply. Create or reuse a preset, then select the character engine and preset for that group only. For coding, enable @chatluna/bundle-coding and use the workspace I specify. Help me test the setup with a first message.
```

:::

如果助手提示拉取镜像时遇到了 `unauthorized`，请在**服务器**上[登录镜像仓库](./docker#registry)。在终端的 `Password:` 提示后输入 GitHub 个人访问令牌。看到 `Login Succeeded` 后，告诉助手「已登录，请继续部署」即可。

## 打开控制台 {#open-the-console}

如果安装在本机，直接打开助手给出的地址。首次启动生成的口令在启动日志的 `Access token:` 这一行。你可以按助手给出的路径打开日志文件。

如果安装在服务器上，假设你用 `ssh my-server` 登录，且两端的端口都是 `5028`，助手给出的转发命令会是这样：

```sh
ssh -N -L 5028:127.0.0.1:5028 my-server
```

在**自己的电脑**上运行这条命令，保持终端打开。现在访问 [http://127.0.0.1:5028](http://127.0.0.1:5028)，就能看到服务器上的登录页了。如果助手选用了其他端口，请使用它给出的命令和地址。

在**服务器**的部署目录里运行 `docker compose logs chatluna`，找到 `Access token:` 后面的口令。把它填到登录页的「口令」中，点击「登录」。

接下来，跟着[快速上手](../quickstart#configure-a-model)在初始化向导中填入模型的 API Key，选好默认模型，试着发出第一条消息。

<style scoped>
.vp-code-group pre code {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
