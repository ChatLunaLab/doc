# 公网部署 {#public-deployment}

如果只有你自己需要偶尔打开服务器上的控制台，可以直接使用 [SSH 端口转发](./scenarios#remote-access)。如果想在手机和电脑上都通过 `https://chatluna.example.com` 访问同一个实例，可以给 ChatLuna 配置一个反向代理。

下面假设代理和 ChatLuna 运行在同一台服务器上。浏览器通过 HTTPS 连接代理，代理再把请求转发给本机的 ChatLuna。这样，只需让代理对外提供服务，ChatLuna 可以继续监听 `127.0.0.1:5028`。

## 检查本机连接 {#local-connection}

先在服务器上运行这个命令。

```sh
curl --fail http://127.0.0.1:5028/api/health
```

看到 `"ok":true` 就说明 HTTP 服务已经启动。如果你修改过端口，记得把下面示例中的 `5028` 一起换掉。接下来，请先[更换控制台的登录口令](../usage/webui#access-token)，再开放外部访问。

:::tip 使用 Docker 时，哪个地址指向 ChatLuna？
[安装指南](../starter/docker#docker-compose)中的 `127.0.0.1:5028:5028` 把容器的端口发布到了宿主机上。直接运行在宿主机上的代理可以使用上面的地址。

如果代理也运行在容器里，`127.0.0.1` 就指向代理容器自己了。将两个服务加入同一个 Docker 网络后，可以用服务名访问 ChatLuna，例如 `http://chatluna:5028`。
:::

## 配置反向代理 {#reverse-proxy}

以下三种方式任选一种即可。示例都使用独立的子域名。请把 `chatluna.example.com` 换成你的域名，并将整个站点转发给 ChatLuna，这样页面、接口和实时连接就能使用同一个地址。

### Caddy {#caddy}

将域名解析到这台服务器，确保 Caddy 可以使用 `80` 和 `443` 端口。在 `Caddyfile` 中添加以下内容。

```text [Caddyfile]
chatluna.example.com {
    reverse_proxy 127.0.0.1:5028 {
        flush_interval -1
    }
}
```

重新加载配置后，Caddy 会自动申请并续期 HTTPS 证书。它默认支持 WebSocket。这里的 `flush_interval -1` 让代理在收到一部分回复时就立即发给浏览器。

### Nginx {#nginx}

如果你已经在用 Nginx，请先将域名解析到服务器并准备好证书。将下面的配置放在 `http` 块内，替换证书和私钥的路径。`map` 和 `server` 处于同一层级。

```nginx [chatluna.conf]
map $http_upgrade $chatluna_connection {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name chatluna.example.com;

    ssl_certificate     /etc/letsencrypt/live/chatluna.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/chatluna.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:5028;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $chatluna_connection;
        proxy_buffering off;
        proxy_read_timeout 3600s;
    }
}
```

运行 `sudo nginx -t` 检查配置。检查通过后，执行 `sudo nginx -s reload`。

这里有两项设置很容易遗漏。控制台通过 WebSocket 接收实时更新，因此需要转发 `Upgrade` 和 `Connection` 请求头。聊天窗口则会通过服务器发送事件 (SSE) 逐步显示回答，`proxy_buffering off` 可以避免 Nginx 攒下一整段再发送。

### Cloudflare Tunnel {#cloudflare-tunnel}

如果 ChatLuna 运行在家里的 NAS 上，没有公网 IP，可以让 `cloudflared` 主动连接 Cloudflare。使用本地管理的隧道时，在[创建隧道](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/local-management/create-local-tunnel/)后，将下面的 ID 和凭据路径换成自己的。

```yaml [config.yml]
tunnel: 00000000-0000-0000-0000-000000000000
credentials-file: /etc/cloudflared/00000000-0000-0000-0000-000000000000.json

ingress:
  - hostname: chatluna.example.com
    service: http://127.0.0.1:5028
  - service: http_status:404
```

假设隧道名为 `chatluna`，配置文件保存在 `~/.cloudflared/config.yml`。检查转发规则，为域名添加 DNS 记录，然后启动隧道。

```sh
cloudflared tunnel ingress validate
cloudflared tunnel route dns chatluna chatluna.example.com
cloudflared tunnel run chatluna
```

## 检查公网连接 {#checking-the-connection}

用手机切换到蜂窝网络，访问 `https://chatluna.example.com`。登录后，打开「观测 → 日志」，再到聊天窗口发一条消息。

如果能打开页面，但控制台一直显示离线，请在浏览器开发者工具的「网络」中找到 `/api/webui/socket`。使用 HTTP/1.1 时，成功升级到 WebSocket 的请求会返回 `101 Switching Protocols`。

如果本机能逐字看到回复，使用域名时却要等到最后才显示整段文字，请检查从浏览器到 ChatLuna 之间的每一层代理有没有开启响应缓冲。
