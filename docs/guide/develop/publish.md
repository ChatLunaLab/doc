# 发布插件

配置合规的 `package.json` 元数据，完成构建并将 ChatLuna v2 插件发布到 npm。

## 包目录结构

标准外挂插件包至少包含源码目录、编译输出目录与清单文件：

```text
chatluna-plugin-example/
  package.json
  tsconfig.json
  README.md
  src/
    index.ts
  lib/
```

如果使用了 `--webui` 脚手架选项，还会多出 `client/`、`tsconfig.client.json` 与前端构建产物目录 `dist/`。

## 清单配置

参考 `chatluna new plugin` 生成的 `package.json` 模板，填写正确的导出路径、依赖声明与元数据：

```json
{
  "name": "chatluna-plugin-example",
  "version": "0.1.0",
  "description": "Example plugin for ChatLuna v2",
  "type": "module",
  "license": "AGPL-3.0-only",
  "keywords": ["chatluna-plugin"],
  "main": "lib/index.js",
  "types": "lib/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/index.d.ts",
      "default": "./lib/index.js"
    },
    "./package.json": "./package.json"
  },
  "files": ["lib", "README.md"],
  "peerDependencies": {
    "cordis": "^4.0.0-rc.12",
    "chatluna": "^2.0.0-alpha.0"
  },
  "cordis": {
    "description": {
      "en": "Example plugin for ChatLuna v2",
      "zh": "ChatLuna v2 示例插件"
    }
  },
  "chatluna": {
    "icon": "puzzle"
  }
}
```

| 字段 | 要求 |
| --- | --- |
| `keywords` | 保留 `chatluna-plugin`（扩展包另加 `chatluna-bundle`），便于插件市场检索 |
| `peerDependencies` | 必须将 `cordis`、`chatluna` 及消费的其他 `@chatluna/*` 插件放入 `peerDependencies`，不可打包进 `dependencies` |
| `exports['./package.json']` | 必须显式导出，供运行时读取插件元信息 |
| `cordis.description` | 分别提供中英文简述，用于在插件详情页展示 |

若插件属于只打包配置组合的扩展包（Bundle），可在 `package.json` 中将 `exports['.']` 设为 `null`，并在 `chatluna.bundle` 数组中列出成员包名。

## 构建发布

1. 编译 TypeScript 产物（包含前端界面时同时打包 `dist/`）：

```sh
yarn build
```

2. 若发布了带 WebUI 的双面插件，确保 `files` 字段包含 `"client"` 与 `"dist"`。
3. 执行发布命令：

```sh
npm publish --access public
```

发布后，用户可在控制台「市场」页面搜索安装，或在实例目录执行：

```sh
chatluna add chatluna-plugin-example
```

## 注意事项

- 入口文件 `src/index.ts` 只导出元数据（`name`、`inject`、`Config`、`apply`）和类型定义，不要在模块加载阶段执行副作用。
- 发布前务必先本地执行 `chatluna link` 或集成测试验证产物路径与 `exports` 映射一致，避免仅在 `src/` 下可运行但安装 `lib/` 后找不到模块。

## 下一步

- [生命周期](../plugin/lifecycle)
- [WebUI 扩展](../extend/webui)
- [命令行参考](/api/cli)
