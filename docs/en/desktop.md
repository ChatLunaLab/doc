# Desktop & Deploy

Choose the deployment mode that fits your environment. All options share the same runtime layout and WebUI console on port `5028`.

::: warning Closed Beta Access
During closed beta, Desktop installers, `ghcr.io/chatlunalab/chatluna` images, and template repositories require beta access. Submit the [Beta Registration Form](https://wj.qq.com/s2/28498345/j60d/) first.
:::

## Desktop Client (Recommended for Personal Computers)

The native Electron Desktop app hosts local instances in the system tray, auto-logs into `/setup` without prompting for an access token, and can also connect to remote ChatLuna servers.

| Edition | Bundled Runtime | Requirements & Behavior | Architectures |
| :--- | :--- | :--- | :--- |
| **Desktop Full** | Node.js 26 LTS (`26.14.0`), Yarn `4.18.1`, full offline template | Zero prerequisites; supports offline first start | macOS (`arm64`), Windows (`x64`), Linux (`x64`) |
| **Desktop Lite** | Lightweight shell only | Uses local Node.js (`>= 24`), auto-downloads portable Node 26 (`npmmirror` with `nodejs.org` fallback + SHA-256 check), or connects to a remote URL | macOS (`arm64` / `x64`), Windows (`x64` / `arm64`), Linux (`x64`) |

### Installation & First-Run Security Prompts

- **macOS (`.dmg` / `.zip`)**: Drag `ChatLuna` into Applications. Because beta builds are unsigned, Gatekeeper may block the first launch: go to **System Settings -> Privacy & Security** and click **Open Anyway**, or run `xattr -cr /Applications/ChatLuna.app`.
- **Windows (`.exe` / `.zip`)**: Run the NSIS installer. If SmartScreen appears, click **More info -> Run anyway**.
- **Linux (`.deb` / `.AppImage`)**: Install with `sudo dpkg -i ChatLuna-*.deb`, or `chmod +x` and run the AppImage (`libfuse2` required on some distros).

### Data Directory

Desktop and CLI share `~/.chatluna/` (Windows: `%USERPROFILE%\.chatluna\`, override with `CHATLUNA_HOME`). The default managed instance lives at `~/.chatluna/instances/default/`. Quit from the tray (`Quit ChatLuna`) before backing up `~/.chatluna/`.

## Docker & CLI Summary

For 24/7 servers or developer setups, use Docker or the `boilerplate` CLI workspace:

- **Docker (`edge` / `edge-lite`)**: Log in to GHCR using a **GitHub Classic PAT** with the `read:packages` scope (Fine-grained PATs are not supported by GHCR):

```sh
docker login ghcr.io -u <your-github-username>
```

  Use `ghcr.io/chatlunalab/chatluna:edge` (Full toolchain: Node 26, Python, Go, Chromium, ffmpeg) or `edge-lite` (Node 26 + Yarn 4 only), persisting `/data` and exposing `127.0.0.1:5028:5028`. See [Docker 部署 (中文)](/manual/starter/docker).

- **CLI (`boilerplate`)**: Requires Node.js `>= 24` (Node 26 LTS recommended) and Git:

```sh
git clone https://github.com/ChatLunaLab/boilerplate.git my-bot
cd my-bot
yarn install
yarn chatluna start --dir .
```

  Open `http://127.0.0.1:5028` and sign in with the one-time access token printed in the startup logs (or set `CHATLUNA_TOKEN`). See [命令行 (中文)](/manual/starter/cli).

## Next Steps

- [Quickstart](./quickstart): Complete the 4-step `/setup` wizard and send your first message.
- [Full Deployment Guide (中文)](/manual/starter/): Detailed comparison and reverse-proxy instructions.
