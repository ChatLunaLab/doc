# 环境搭建

准备本地开发环境，在代码改动保存后通过热重载即时验证插件行为。

## 开发方式

根据开发目标选择对应工作区：

| 目标 | 方式 | 环境要求 |
| --- | --- | --- |
| 修改核心包或官方插件 | 克隆 ChatLuna v2 源码仓库 | Node.js 24+、Yarn 4 |
| 编写独立外挂插件 | 在已有 ChatLuna 实例中脚手架生成 | 已安装 `chatluna` CLI |

## 源码工作区

需要调试框架内部包或向主仓库提交 PR 时，先拉取源码并构建产物：

```sh
git clone https://github.com/ChatLunaLab/v2.git
cd v2
yarn install
yarn build
yarn dev
```

`yarn dev` 会启动开发监督器，基于 `@oxc-node/core` 即时转译 `packages/`、`plugins/` 与 `external/` 下的 TypeScript 源码并在保存后自动热重载。

## 实例外挂插件

只开发业务插件时，不需要克隆完整仓库。在实例根目录运行脚手架命令：

```sh
chatluna new plugin my-plugin
```

脚手架会在 `external/my-plugin/` 下生成 `package.json`、`tsconfig.json` 与 `src/index.ts`，并自动把插件条目写入 `chatluna.yml`。常用参数如下：

| 参数 | 说明 |
| --- | --- |
| `--webui` | 同时生成 `client/` 浏览器端代码、`locales/` 与 `tsconfig.client.json` |
| `--service` | 生成 `src/service.ts` 服务骨架 |
| `--scope <scope>` | 使用 `@<scope>/chatluna-plugin-<name>` 作为包名 |
| `--group <group>` | 指定加入 `chatluna.yml` 中的目标分组 |

如果插件源码位于实例目录之外，使用软链接挂载到实例：

```sh
chatluna link /path/to/my-plugin
```

随后在实例目录启动开发模式：

```sh
chatluna dev
```

## 注意事项

- 框架核心统一使用 Yarn 4 与 `oxlint` / `oxfmt`，不要混用 `corepack` 或其他包管理器修改工作区锁文件。
- 新建包或调整 `package.json` 导出字段后，需先执行一次 `yarn build` 生成 `lib/` 声明与产物，再运行测试。
- 源码开发模式下由监督器托管进程，不要在测试或启动脚本中手动并发拉起多个实例。

## 下一步

- [配置文件](./config)
- [第一个插件](./first-plugin)
- [源码构建](/manual/starter/source)
