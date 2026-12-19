# 从源码运行

从源码运行适合插件开发、框架核心调试、参与贡献，以及在无预构建产物环境（如 `arm64` 容器）中自行构建。

::: warning 内测仓库访问
当前主仓库 `ChatLunaLab/v2` 处于内测阶段，克隆前需确保 GitHub 账号已获得访问权限。如需参与内测，请先填写[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)。
:::

## 环境要求

- **Node.js 24** 及以上版本（推荐 **Node.js 26 LTS**）
- **Yarn 4**（仓库已固定 `yarn@4.18.1`，直接运行 `yarn` 即可，请勿启用 Corepack）
- **Git**

## 构建运行

```sh
git clone https://github.com/ChatLunaLab/v2.git chatluna
cd chatluna
yarn install
yarn build
yarn start
```

各命令作用如下：

- `yarn install`：安装工作区依赖；如果仓库根目录尚未存在 `chatluna.yml`，安装脚本会自动从 `chatluna.template.yml` 复制生成一份初始配置。
- `yarn build`：构建全部核心包、内置插件与 WebUI 前端产物，首次启动前必须执行。
- `yarn start`：以生产构建方式启动默认实例，默认监听 `127.0.0.1:5028`。

未设置 `CHATLUNA_TOKEN` 时，首次启动日志会打印一次性随机访问令牌。在浏览器打开 `http://127.0.0.1:5028` 登录即可进入 [初始化向导](../quickstart)。

## 开发模式

```sh
# 服务端与 WebUI 开发模式（启用模块热重载，不开启崩溃恢复）
yarn dev

# 桌面客户端开发模式（连接当前工作区源码，支持热重载）
yarn desktop:dev

# 桌面客户端生产模式启动（需先执行 yarn build）
yarn desktop:start
```

## 检查命令

提交代码或确认改动没有破坏跨包边界前，请在仓库根目录运行完整检查：

```sh
yarn lint && yarn lint:repo && yarn typecheck && yarn test:unit
```

如果修改了跨包导出接口或包依赖，请先重新执行 `yarn build` 再运行测试。仓库代码规范与设计记录见仓库内的 `AGENTS.md` 与 `.agents/notes/`。

## 下一步

- [快速上手](../quickstart)：启动后完成 4 步初始化向导。
- [开发起步：环境搭建](/guide/develop/setup)：了解插件开发、本地链接与单元测试方法。
- [系统架构](/architecture/)：了解 Cordis 服务树、消息链路与扩展点设计。
