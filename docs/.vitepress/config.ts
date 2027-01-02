import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig, type DefaultTheme } from "vitepress";
import timelinePlugin from "vitepress-markdown-timeline";
import { tabsMarkdownPlugin } from "vitepress-plugin-tabs";
import math from "markdown-it-mathjax3";
import { BiDirectionalLinks } from "@nolebase/markdown-it-bi-directional-links";
import UnoCSS from "unocss/vite";
import { InlineLinkPreviewElementTransform } from "@nolebase/vitepress-plugin-inline-link-preview/markdown-it";
import {
  GitChangelog,
  GitChangelogMarkdownSection,
} from "@nolebase/vitepress-plugin-git-changelog/vite";
import {
  PageProperties,
  PagePropertiesMarkdownSection,
} from "@nolebase/vitepress-plugin-page-properties/vite";
import { ThumbnailHashImages } from "@nolebase/vitepress-plugin-thumbnail-hash/vite";
import {
  defaultHoverInfoProcessor,
  rendererFloatingVue,
  transformerTwoslash,
} from "@shikijs/vitepress-twoslash";
import { transformHeadMeta } from "@nolebase/vitepress-plugin-meta/vitepress";
import { withMermaid } from "vitepress-plugin-mermaid";
import { exampleOptions } from "../../examples/twoslash";
import { serveMarkdown, writeMarkdown } from "./markdown";
import unoConfig from "./uno.config";

const legacy = process.env.CHATLUNA_DOCS_VERSION === "v1";
const hostname = legacy ? "https://v1.chatluna.chat" : "https://chatluna.chat";

function codeExamples() {
  if (legacy) return transformerTwoslash();

  const renderer = rendererFloatingVue({
    queryRendering: "line",
    processHoverInfo(info) {
      // Shiki drops standalone interface names, including imported API types.
      return defaultHoverInfoProcessor(info) || info.replace(/^\(alias\) /, "").split("\n")[0];
    },
  });

  return transformerTwoslash({
    twoslashOptions: exampleOptions(),
    renderer: {
      ...renderer,
      // The query already shows the type below the token. Skip its second popup.
      nodeQuery: () => ({}),
      lineQuery(query, token) {
        // Shiki replaces the line break with the query. Keep it when VitePress
        // removes the annotation from the copied code.
        const hint = renderer.lineQuery?.call(this, query, token) ?? [];
        return [{ type: "text", value: "\n" }, ...hint];
      },
    },
  });
}

// Desktop beta download / registration URL (keep in sync across docs):
// https://wj.qq.com/s2/28498345/j60d/

export default withMermaid(defineConfig({
  lang: "zh-CN",
  title: legacy ? "ChatLuna v1" : "ChatLuna v2",
  srcExclude: legacy
    ? ["index.md", "manual/**", "guide/**", "architecture/**", "api/**", "releases/**", "cookbook/**", "about/**", "development/**", "reference/**", "en/**"]
    : ["v1/**"],
  rewrites: legacy ? { "v1/:path*": ":path*" } : {},
  outDir: legacy ? ".vitepress/dist-v1" : ".vitepress/dist",
  cacheDir: legacy ? ".vitepress/cache-v1" : ".vitepress/cache",
  base: "/",
  description: legacy ? "ChatLuna v1 使用与开发文档" : "ChatLuna v2：为 IM 平台深度设计的 Agent Harness",
  ignoreDeadLinks: false,
  lastUpdated: true,
  cleanUrls: false,
  // v1 keeps its original purple palette, scoped by the html.v1 class in vars.css
  head: legacy
    ? [["link", { rel: "icon", href: "/logo.png" }], ["script", {}, "document.documentElement.classList.add('v1')"]]
    : [["link", { rel: "icon", href: "/logo.png" }]],
  transformPageData(page) {
    page.frontmatter.head ??= [];
    const head = page.frontmatter.head;
    head.push(["link", { rel: "alternate", type: "text/markdown", href: "/" + page.relativePath }]);
    head.push(["link", { rel: "describedby", href: "/llms.txt" }]);
  },

  locales: legacy ? undefined : {
    root: {
      label: "简体中文",
      lang: "zh-CN",
    },
    en: {
      label: "English",
      lang: "en-US",
      link: "/en/",
      description: "ChatLuna v2: An Agent Harness deeply designed for IM platforms",
      themeConfig: {
        outline: {
          label: "On this page",
          level: "deep",
        },
        nav: [
          { text: "Overview", link: "/en/", activeMatch: "^/en/$" },
          { text: "Quickstart", link: "/en/quickstart", activeMatch: "^/en/quickstart" },
          { text: "Desktop & Deploy", link: "/en/desktop", activeMatch: "^/en/desktop" },
          { text: "Full Docs (中文)", link: "/manual/introduction" },
          { text: "ChatLuna v1", link: "https://v1.chatluna.chat" },
        ],
        sidebar: {
          "/en/": [
            {
              text: "Getting Started",
              items: [
                { text: "Overview", link: "/en/" },
                { text: "Quickstart", link: "/en/quickstart" },
                { text: "Desktop & Deploy", link: "/en/desktop" },
              ],
            },
            {
              text: "Chinese Docs",
              items: [
                { text: "User Manual", link: "/manual/introduction" },
                { text: "Common Scenarios", link: "/manual/ops/scenarios" },
                { text: "Developer Guide", link: "/guide/" },
                { text: "Architecture", link: "/architecture/" },
                { text: "API Reference", link: "/api/" },
              ],
            },
          ],
        },
        editLink: {
          pattern: "https://github.com/ChatLunaLab/doc/edit/main/docs/:path",
          text: "Edit this page on GitHub",
        },
        footer: {
          message: "Released under the CC-BY-SA-4.0 License",
          copyright: `Copyright © 2023-${new Date().getFullYear()} dingyi`,
        },
        lastUpdated: { text: "Last updated" },
        returnToTopLabel: "Return to top",
        sidebarMenuLabel: "Menu",
        docFooter: { prev: "Previous", next: "Next" },
      },
    },
  },

  themeConfig: {
    i18nRouting: false,
    outline: {
      label: "本页目录",
      level: "deep",
    },

    nav: nav(),
    sidebar: legacy ? {
      "/guide/": sidebarGuide(),
      "/development/": sidebarDevelopment(),
      "/ecosystem/": sidebarEcosystem(),
      "/about/": about(),
    } : {
      "/manual/": sidebarManual(),
      "/guide/": sidebarDevGuide(),
      "/architecture/": sidebarArchitecture(),
      "/api/": sidebarApi(),
      "/releases/": sidebarReleases(),
      "/about/": sidebarV2About(),
    },
    editLink: {
      pattern: legacy
        ? ({ relativePath }) => `https://github.com/ChatLunaLab/doc/edit/main/docs/${relativePath.startsWith("v1/") ? "" : "v1/"}${relativePath}`
        : "https://github.com/ChatLunaLab/doc/edit/main/docs/:path",
      text: "在 GitHub 上编辑此页",
    },

    socialLinks: [
      {
        icon: "github",
        link: legacy ? "https://github.com/ChatLunaLab/chatluna" : "https://github.com/ChatLunaLab/v2",
      },
    ],
    footer: {
      message: "在 CC-BY-SA-4.0 许可下发布",
      copyright: `Copyright © 2023-${new Date().getFullYear()} dingyi`,
    },
    lastUpdated: { text: "上次更新时间" },
    returnToTopLabel: "返回顶部",
    sidebarMenuLabel: "目录",
    docFooter: { prev: "上一篇", next: "下一篇" },
    search: {
      provider: "local",
      options: {
        locales: {
          root: {
            translations: {
              button: {
                buttonText: "搜索文档",
                buttonAriaLabel: "搜索文档",
              },
              modal: {
                noResultsText: "无法找到相关结果",
                resetButtonTitle: "清除查询条件",
                footer: {
                  selectText: "选择",
                  navigateText: "切换",
                  closeText: "关闭",
                },
              },
            },
          },
          en: {
            translations: {
              button: {
                buttonText: "Search docs",
                buttonAriaLabel: "Search docs",
              },
              modal: {
                noResultsText: "No results found",
                resetButtonTitle: "Clear query",
                footer: {
                  selectText: "to select",
                  navigateText: "to navigate",
                  closeText: "to close",
                },
              },
            },
          },
        },
      },
    },
  },
  sitemap: { hostname },
  async buildEnd(site) {
    await writeMarkdown(site, hostname);
    await writeFile(join(site.outDir, "CNAME"), new URL(hostname).hostname + "\n");
    // Strip cross-version static assets so v2 does not ship v1's 21 MB screenshots and vice versa.
    const unused = legacy ? ["webui", "home"] : ["images", "resources"];
    await Promise.all(unused.map((dir) => rm(join(site.outDir, dir), { recursive: true, force: true })));
  },
  markdown: {
    theme: {
      light: "github-light",
      dark: "one-dark-pro",
    },
    math: true,
    config(md) {
      md.use(tabsMarkdownPlugin);

      md.use(timelinePlugin as any);

      md.use(math);
      md.use(BiDirectionalLinks());

      md.use(InlineLinkPreviewElementTransform);
    },
    image: {
      lazyLoad: true,
    },
    codeTransformers: [codeExamples()],
    // Explicitly load these languages for types hightlighting
    languages: ["js", "jsx", "ts", "tsx", "bash", "shell", "lua"],
  },
  vite: {
    ssr: {
      noExternal: ["@nolebase/*", "vue-demi", "@unlazy/*"],
    },
    optimizeDeps: {
      // mermaid's elk chunk imports this CJS bundle via subpath; pre-bundle it
      include: ["elkjs/lib/elk.bundled.js"],
    },
    plugins: [
      serveMarkdown(hostname),
      UnoCSS(unoConfig),
      ThumbnailHashImages(),
      GitChangelog({
        maxGitLogCount: 2000,
        repoURL: () => "https://github.com/ChatLunaLab/doc",
      }),
      GitChangelogMarkdownSection({
        exclude: (id) => id.endsWith("index.md"),
        sections: {
          disableChangelog: false,
          disableContributors: true,
        },
      }),
      PageProperties(),
      PagePropertiesMarkdownSection({
        excludes: ["index.md", "v1/index.md", "en/index.md"],
      }),
    ],
  },
  transformHead(context) {
    // VitePress appends returned tags to the page head, including every link.
    const meta = context.head.filter(([tag]) => tag === "meta");
    return transformHeadMeta()(meta, context);
  },
}));

function sidebarGuide(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: "指南",
      items: [
        { text: "插件介绍", link: "/guide/introduction" },
        {
          text: "快速上手",
          link: "/guide/getting-started",
          collapsed: true,
        },
      ],
    },
    {
      text: "配置",
      items: [
        {
          text: "常用指令与配置项",
          collapsed: true,
          items: [
            { text: "对话", link: "/guide/useful-commands/chat" },
            { text: "会话", link: "/guide/useful-commands/conversation" },
            { text: "预设", link: "/guide/useful-commands/preset" },
            { text: "模型", link: "/guide/useful-commands/model" },
            {
              text: "长期记忆",
              link: "/guide/useful-commands/memory",
            },
            { text: "系统", link: "/guide/useful-commands/system" },
            {
              text: "配置项",
              link: "/guide/useful-configurations",
            },
          ],
        },
        {
          text: "模型平台",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/configure-model-platform/introduction",
            },
            {
              text: "OpenAI",
              link: "/guide/configure-model-platform/openai",
            },
            {
              text: "DeepSeek",
              link: "/guide/configure-model-platform/deepseek",
            },
            {
              text: "Google Gemini",
              link: "/guide/configure-model-platform/google-gemini",
            },
            {
              text: "Claude",
              link: "/guide/configure-model-platform/claude",
            },
            {
              text: "通义千问",
              link: "/guide/configure-model-platform/qwen",
            },
            {
              text: "Dify",
              link: "/guide/configure-model-platform/dify",
            },
            {
              text: "智谱（ChatGLM）",
              link: "/guide/configure-model-platform/zhipu",
            },
            {
              text: "讯飞星火",
              link: "/guide/configure-model-platform/spark",
            },
            {
              text: "文心一言",
              link: "/guide/configure-model-platform/wenxin",
            },
            {
              text: "混元大模型",
              link: "/guide/configure-model-platform/hunyuan",
            },

            {
              text: "Moonshot",
              link: "/guide/configure-model-platform/moonshot",
            },
            {
              text: "OpenAI Like",
              link: "/guide/configure-model-platform/openai-like",
            },
            {
              text: "Ollama",
              link: "/guide/configure-model-platform/ollama",
            },
            {
              text: "RWKV",
              link: "/guide/configure-model-platform/rwkv",
            },
          ],
        },
        {
          text: "嵌入模型",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/configure-embedding-model/introduction",
            },
            {
              text: "OpenAI Embeddings",
              link: "/guide/configure-embedding-model/openai-embeddings",
            },
            {
              text: "Gemini Embeddings",
              link: "/guide/configure-embedding-model/gemini-embeddings",
            },
            {
              text: "通义千问 Embeddings",
              link: "/guide/configure-embedding-model/qwen-embeddings",
            },
            {
              text: "智谱 Embeddings",
              link: "/guide/configure-embedding-model/zhipu-embeddings",
            },
            {
              text: "Hugging Face Embeddings",
              link: "/guide/configure-embedding-model/hugging-face-embeddings",
            },
          ],
        },
        {
          text: "向量数据库",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/configure-vector-database/introduction",
            },
            {
              text: "Faiss",
              link: "/guide/configure-vector-database/faiss",
            },
            {
              text: "Milvus",
              link: "/guide/configure-vector-database/milvus",
            },
            {
              text: "Redis",
              link: "/guide/configure-vector-database/redis",
            },
            {
              text: "luna-vdb",
              link: "/guide/configure-vector-database/luna-vdb",
            },
          ],
        },
        {
          text: "Agent 工具",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/model-plugin-system/introduction",
            },
            {
              text: "MCP 支持",
              link: "/guide/model-plugin-system/mcp",
            },
            {
              text: "联网搜索",
              link: "/guide/model-plugin-system/web-search",
            },
            {
              text: "网页浏览",
              link: "/guide/model-plugin-system/web-browser",
            },
            {
              text: "URL 请求",
              link: "/guide/model-plugin-system/request-web",
            },
            {
              text: "OpenAPI 请求",
              link: "/guide/model-plugin-system/specify-api-request",
            },
            {
              text: "文件读写",
              link: "/guide/model-plugin-system/file-io",
            },
            {
              text: "定时任务",
              link: "/guide/model-plugin-system/cron",
            },
            {
              text: "Koishi 命令执行",
              link: "/guide/model-plugin-system/command-execution",
            },
            {
              text: "文生图",
              link: "/guide/model-plugin-system/draw",
            },
            {
              text: "思考工具",
              link: "/guide/model-plugin-system/thinking",
            },
            {
              text: "TODO 工具",
              link: "/guide/model-plugin-system/todo",
            },
            {
              text: "群管（禁言）工具",
              link: "/guide/model-plugin-system/group",
            },
            {
              text: "主动记忆",
              link: "/guide/model-plugin-system/active-memory",
            },
            {
              text: "简易音频生成",
              link: "/guide/model-plugin-system/simple-audio-generation",
            },
          ],
        },
      ],
    },
    {
      text: "进阶",
      items: [
        {
          text: "预设系统",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/preset-system/introduction",
            },
            {
              text: "渲染模板",
              link: "/guide/preset-system/template",
            },
            {
              text: "编写预设",
              link: "/guide/preset-system/write-preset",
            },
            {
              text: "使用预设",
              link: "/guide/preset-system/switch-preset",
            },
            {
              text: "分享预设",
              link: "/guide/preset-system/share-preset",
            },
          ],
        },
        {
          text: "会话配置",
          collapsed: true,
          items: [
            {
              text: "黑名单",
              link: "/guide/session-related/blacklist",
            },
            {
              text: "长期记忆",
              link: "/guide/session-related/long-term-memory",
            },
            {
              text: "聊天限额",
              link: "/guide/session-related/chat-limit",
            },
            {
              text: "并发限制和重试",
              link: "/guide/session-related/concurrency-limit-and-retry",
            },
            {
              text: "会话系统",
              link: "/guide/session-related/conversation",
            },
          ],
        },
        {
          text: "聊天链",
          collapsed: true,
          items: [
            {
              text: "介绍",
              link: "/guide/chat-chain/introduction",
            },
            {
              text: "聊天模式",
              link: "/guide/chat-chain/chat-mode",
            },
            {
              text: "渲染输出",
              link: "/guide/chat-chain/output-mode",
            },
            {
              text: "文本审核",
              link: "/guide/chat-chain/text-censor",
            },
            {
              text: "流式输出",
              link: "/guide/chat-chain/stream",
            },
          ],
        },
      ],
    },
    {
      text: "最佳实践",
      items: [
        {
          text: "伪装推荐插件",
          link: "/guide/best-practice/character-recommended-plugins",
        },
        {
          text: "知识库客服 Bot",
          link: "/guide/best-practice/knowledge-base-and-customer-service-bot",
        },
      ],
    },
    {
      text: "FAQ",
      items: [
        {
          text: "错误码表",
          link: "/guide/faq/error_code",
        },
        {
          text: "常见问题",
          link: "/guide/faq/common-question",
        },
      ],
    },
  ];
}

function sidebarDevelopment(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: "总览",
      link: "/development/introduction",
    },
    {
      text: "起步",
      items: [
        {
          text: "使用 ChatLuna API",
          link: "/development/getting-started",
        },
        {
          text: "扩展 ChatLuna 能力",
          link: "/development/extend-chatluna-api",
        },
      ],
    },
    {
      text: "调用服务",
      items: [
        {
          text: "大语言模型",
          link: "/development/call-core-services/language-model",
        },
        {
          text: "嵌入模型",
          link: "/development/call-core-services/embedding-model",
        },
        {
          text: "Reranker 模型",
          link: "/development/call-core-services/reranker-model",
        },
        {
          text: "向量数据库",
          link: "/development/call-core-services/vector-database",
        },
        {
          text: "模型工具",
          link: "/development/call-core-services/model-tool",
        },
        {
          text: "Agent 与 Sub-Agent",
          link: "/development/call-core-services/agent",
        },
        {
          text: "预设",
          link: "/development/call-core-services/preset",
        },
      ],
    },
    {
      text: "接入服务",
      items: [
        {
          text: "大语言模型",
          link: "/development/connect-to-core-services/language-model",
        },
        {
          text: "嵌入模型",
          link: "/development/connect-to-core-services/embedding-model",
        },
        {
          text: "Reranker 模型",
          link: "/development/connect-to-core-services/reranker-model",
        },
        {
          text: "向量数据库",
          link: "/development/connect-to-core-services/vector-database",
        },
        {
          text: "模型工具",
          link: "/development/connect-to-core-services/model-tool",
        },
        {
          text: "消息读取",
          link: "/development/connect-to-core-services/message-read",
        },
        {
          text: "消息渲染",
          link: "/development/connect-to-core-services/message-render",
        },
      ],
    },
    {
      text: "API 参考",
      items: [
        {
          text: "ChatLuna 服务 （ChatLuna Service）",
          link: "/development/api-reference/chatluna-service",
        },
        {
          text: "ChatLuna 插件 (ChatLuna Plugin)",
          link: "/development/api-reference/chatluna-plugin",
        },
        {
          text: "ChatLuna 事件 (ChatLuna Events)",
          link: "/development/api-reference/chatluna-events",
        },
        {
          text: "会话服务 (Conversation Service)",
          link: "/development/api-reference/conversation-service",
        },
        {
          text: "会话运行时 (Conversation Runtime)",
          link: "/development/api-reference/conversation-runtime",
        },
        {
          text: "ChatLuna 大语言模型核心",
          collapsed: true,
          items: [
            {
              text: "预设 (Preset Template)",
              link: "/development/api-reference/llm-core/preset-template",
            },
            {
              text: "平台服务 (Platform Service)",
              link: "/development/api-reference/llm-core/platform-service",
            },
            {
              text: "平台客户端 (Platform Client)",
              link: "/development/api-reference/llm-core/platform-client",
            },
            {
              text: "模型请求器 (Requester)",
              link: "/development/api-reference/llm-core/requester",
            },
            {
              text: "重排序 (Reranker)",
              link: "/development/api-reference/llm-core/reranker",
            },
            {
              text: "代理 (Agent)",
              link: "/development/api-reference/llm-core/agent",
            },
            {
              text: "上下文管理 (Context Manager)",
              link: "/development/api-reference/llm-core/context-manager",
            },
          ],
        },
        {
          text: "ChatLuna 中间件相关",
          collapsed: true,
          items: [
            {
              text: "消息 (ChatLuna Message)",
              link: "/development/api-reference/middleware/message",
            },
            {
              text: "消息渲染器 (Message Renderer)",
              link: "/development/api-reference/middleware/message-renderer",
            },
            {
              text: "Prompt 渲染服务 (Prompt Renderer)",
              link: "/development/api-reference/middleware/prompt-renderer",
            },
            {
              text: "消息转换器 (Message Transformer)",
              link: "/development/api-reference/middleware/message-transformer",
            },
          ],
        },
        {
          text: "ChatLuna 辅助工具",
          collapsed: true,
          items: [
            {
              text: "日志 (logger)",
              link: "/development/api-reference/chatluna-utils/logger",
            },
            {
              text: "请求工具 (request)",
              link: "/development/api-reference/chatluna-utils/request",
            },
            {
              text: "SSE 工具 (sse)",
              link: "/development/api-reference/chatluna-utils/sse",
            },
            {
              text: "错误 (Error)",
              link: "/development/api-reference/chatluna-utils/error",
            },
            {
              text: "Schema 工具 (Schema)",
              link: "/development/api-reference/chatluna-utils/schema",
            },
            {
              text: "运行时工具 (Runtime)",
              link: "/development/api-reference/chatluna-utils/runtime",
            },
            {
              text: "内容与消息工具 (Content)",
              link: "/development/api-reference/chatluna-utils/content",
            },
          ],
        },
      ],
    },
  ];
}

function sidebarEcosystem(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: "总览",
      link: "/ecosystem/introduction",
    },
    {
      text: "聊天模式 / Agent 模式工具",
      items: [
        {
          text: "搜索服务 (Search Service)",
          link: "/ecosystem/plugin/search-service",
        },
        {
          text: "基础工具合集 (Plugin Common)",
          link: "/ecosystem/plugin/common",
        },
        {
          text: "长期记忆 (Long Term Memory)",
          link: "/ecosystem/plugin/long-term-memory",
        },
        {
          text: "Agent 扩展框架 (Extension Agent)",
          link: "/ecosystem/plugin/extension-agent",
        },
        {
          text: "多模态服务 (Multimodal Service)",
          link: "/ecosystem/plugin/multimodal-service",
        },
      ],
    },
    {
      text: "回复渲染器",
      items: [
        {
          text: "图片渲染器 (Image Renderer)",
          link: "/ecosystem/renderer/image",
        },
      ],
    },
    {
      text: "能力扩展",
      items: [
        {
          text: "知识库 (Knowledge)",
          link: "/ecosystem/extension/knowledge",
        },
        {
          text: "角色卡兼容 (Character Card)",
          link: "/ecosystem/extension/character-card",
        },
        {
          text: "动作 (Action)",
          link: "/ecosystem/extension/action",
        },
      ],
    },
    {
      text: "娱乐插件",
      items: [
        {
          text: "群分析 (Group Analysis)",
          link: "/ecosystem/fun/group-analysis",
        },
        {
          text: "Smash Or Pass",
          link: "/ecosystem/fun/smash-or-pass",
        },
      ],
    },
    {
      text: "其他插件",
      items: [
        {
          text: "伪装群友 (Character)",
          link: "/ecosystem/other/character",
        },
        {
          text: "翻译服务 (Translator)",
          link: "/ecosystem/other/translator",
        },
        {
          text: "预设仓库 (Preset Market)",
          link: "/ecosystem/other/preset-market",
        },
      ],
    },
  ];
}

function about(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: "参与讨论",
      link: "/about/contact",
    },
    {
      text: "赞助者",
      link: "/about/sponsor",
    },
    {
      text: "关于",
      link: "/about/about",
    },
  ];
}

function nav(): DefaultTheme.NavItem[] {
  if (legacy) return [
    { text: "使用指南", link: "/guide/introduction" },
    { text: "开发文档", link: "/development/introduction" },
    { text: "插件生态", link: "/ecosystem/introduction" },
    { text: "ChatLuna v2", link: "https://chatluna.chat" },
  ];
  return [
    { text: "手册", link: "/manual/introduction", activeMatch: "^/manual/" },
    {
      text: "开发",
      activeMatch: "^/(guide|architecture|api)/",
      items: [
        { text: "开发指南", link: "/guide/" },
        { text: "系统架构", link: "/architecture/" },
        { text: "API 参考", link: "/api/" },
      ],
    },
    {
      text: "更多",
      activeMatch: "^/(about|releases)/",
      items: [
        { text: "更新日志", link: "/releases/" },
        { text: "常见问题", link: "/about/faq" },
        { text: "参与讨论", link: "/about/contact" },
        { text: "赞助者", link: "/about/sponsor" },
        { text: "关于 ChatLuna", link: "/about/about" },
      ],
    },
    { text: "V1", link: "https://v1.chatluna.chat" },
  ];
}

function sidebarManual(): DefaultTheme.SidebarItem[] {
  return [
    { text: "起步", collapsed: false, items: [
      { text: "介绍", link: "/manual/introduction" },
      { text: "快速上手", link: "/manual/quickstart" },
    ] },
    { text: "安装", collapsed: false, items: [
      { text: "安装方式", link: "/manual/starter/" },
      { text: "AI 部署", link: "/manual/starter/ai-deploy" },
      { text: "桌面端（推荐）", link: "/manual/starter/desktop" },
      { text: "Docker 部署", link: "/manual/starter/docker" },
      { text: "命令行（CLI）", link: "/manual/starter/cli" },
      { text: "源码构建", link: "/manual/starter/source" },
    ] },
    { text: "基础配置", collapsed: false, items: [
      { text: "控制台", link: "/manual/usage/webui" },
      { text: "聊天", link: "/manual/usage/chat" },
      { text: "模型", link: "/manual/usage/models" },
      { text: "聊天平台", link: "/manual/usage/adapters" },
    ] },
    { text: "角色", collapsed: false, items: [
      { text: "预设", link: "/manual/usage/presets" },
      { text: "伪装", link: "/manual/usage/characters" },
      { text: "印象", link: "/manual/usage/impressions" },
      { text: "表达方式", link: "/manual/usage/expressions" },
    ] },
    { text: "对话控制", collapsed: false, items: [
      { text: "群聊", link: "/manual/usage/groupchat" },
      { text: "场景规则", link: "/manual/usage/rules" },
      { text: "在对话中修改配置", link: "/manual/usage/customize" },
    ] },
    { text: "能力扩展", collapsed: false, items: [
      { text: "长期记忆", link: "/manual/usage/memory" },
      { text: "上下文压缩", link: "/manual/usage/compaction" },
      { text: "会话引用", link: "/manual/usage/sessions" },
      { text: "工具", link: "/manual/usage/tools" },
      { text: "联网搜索", link: "/manual/usage/search" },
      { text: "多媒体", link: "/manual/usage/media" },
      { text: "技能", link: "/manual/usage/skills" },
      { text: "MCP", link: "/manual/usage/mcp" },
      { text: "工作区", link: "/manual/usage/machines" },
      { text: "编码", link: "/manual/usage/coding" },
      { text: "子代理", link: "/manual/usage/subagents" },
      { text: "定时任务", link: "/manual/usage/automation" },
      { text: "后台任务", link: "/manual/usage/background" },
    ] },
    { text: "管理", collapsed: false, items: [
      { text: "权限系统", link: "/manual/usage/permission-system" },
      { text: "权限规则", link: "/manual/usage/permissions" },
      { text: "审批", link: "/manual/usage/approvals" },
      { text: "消息审核", link: "/manual/usage/moderation" },
      { text: "插件市场", link: "/manual/usage/plugins" },
      { text: "插件设置", link: "/manual/usage/plugin-settings" },
      { text: "创作模式", link: "/manual/usage/creator" },
      { text: "指令", link: "/manual/usage/commands" },
      { text: "常用指令", link: "/manual/usage/command-reference" },
    ] },
    { text: "观测", collapsed: false, items: [
      { text: "轨迹", link: "/manual/usage/observability" },
      { text: "上下文检查", link: "/manual/usage/context" },
      { text: "用量统计", link: "/manual/usage/usage" },
      { text: "日志", link: "/manual/usage/logs" },
      { text: "数据管理", link: "/manual/usage/database" },
    ] },
    { text: "运维", collapsed: false, items: [
      { text: "常用场景", link: "/manual/ops/scenarios" },
      { text: "开机自启", link: "/manual/ops/service" },
      { text: "公网部署", link: "/manual/ops/deployment" },
      { text: "实例备份", link: "/manual/ops/backup" },
      { text: "更新实例", link: "/manual/ops/updates" },
      { text: "从 v1 迁移", link: "/manual/ops/migration" },
    ] },
  ];
}

function sidebarDevGuide(): DefaultTheme.SidebarItem[] {
  return [
    { text: "总览", link: "/guide/" },
    { text: "起步", collapsed: false, items: [
      { text: "环境搭建", link: "/guide/develop/setup" },
      { text: "配置文件", link: "/guide/develop/config" },
      { text: "第一个插件", link: "/guide/develop/first-plugin" },
      { text: "编写指令", link: "/guide/develop/commands" },
      { text: "本地调试", link: "/guide/develop/debugging" },
    ] },
    { text: "框架", collapsed: false, items: [
      { text: "生命周期", link: "/guide/plugin/lifecycle" },
      { text: "服务注入", link: "/guide/plugin/service" },
      { text: "事件系统", link: "/guide/plugin/events" },
      { text: "配置构型", link: "/guide/plugin/schema" },
    ] },
    { text: "插件分发", collapsed: false, items: [
      { text: "多入口插件", link: "/guide/develop/entries" },
      { text: "跨插件依赖", link: "/guide/develop/dependencies" },
      { text: "插件包", link: "/guide/develop/bundles" },
      { text: "发布插件", link: "/guide/develop/publish" },
      { text: "更新已有插件", link: "/guide/develop/updating" },
    ] },
    { text: "对话开发", collapsed: false, items: [
      { text: "消息处理", link: "/guide/extend/messages" },
      { text: "路由命名空间", link: "/guide/extend/routing" },
      { text: "路由配置视图", link: "/guide/extend/routing-views" },
      { text: "规则匹配", link: "/guide/extend/predicates" },
      { text: "提示词分区", link: "/guide/extend/prompts" },
      { text: "模板变量", link: "/guide/extend/variables" },
      { text: "执行引擎", link: "/guide/extend/engines" },
      { text: "自定义 Agent 运行时", link: "/guide/extend/agent-runtime" },
      { text: "步骤控制", link: "/guide/extend/steps" },
    ] },
    { text: "工具", collapsed: false, items: [
      { text: "工具开发", link: "/guide/extend/tools" },
      { text: "工具权限", link: "/guide/extend/tool-permissions" },
      { text: "工具返回值", link: "/guide/extend/tool-results" },
    ] },
    { text: "模型", collapsed: false, items: [
      { text: "调用模型", link: "/guide/extend/models" },
      { text: "模型提供商", link: "/guide/extend/provider" },
      { text: "提供商配方", link: "/guide/extend/recipes" },
    ] },
    { text: "聊天平台", collapsed: false, items: [
      { text: "平台适配器", link: "/guide/extend/adapters" },
      { text: "平台能力", link: "/guide/extend/platform-features" },
    ] },
    { text: "存储", collapsed: false, items: [
      { text: "数据存储", link: "/guide/extend/storage" },
      { text: "临时文件", link: "/guide/extend/files" },
      { text: "向量检索", link: "/guide/extend/vector" },
    ] },
    { text: "控制台", collapsed: false, items: [
      { text: "WebUI 扩展", link: "/guide/extend/webui" },
      { text: "共享状态", link: "/guide/extend/webui-data" },
      { text: "扩展插槽", link: "/guide/extend/slots" },
      { text: "自定义会话表单", link: "/guide/extend/routing-webui" },
    ] },
  ];
}

function sidebarArchitecture(): DefaultTheme.SidebarItem[] {
  return [
    { text: "架构总览", link: "/architecture/" },
    { text: "实例运行时", collapsed: false, items: [
      { text: "实例启动", link: "/architecture/boot" },
      { text: "服务作用域", link: "/architecture/context" },
      { text: "配置变更", link: "/architecture/configuration" },
      { text: "进程监管", link: "/architecture/supervisor" },
    ] },
    { text: "消息管线", collapsed: false, items: [
      { text: "入站处理", link: "/architecture/chat-pipeline" },
      { text: "路由解析", link: "/architecture/routing" },
      { text: "唤醒判定", link: "/architecture/activation" },
      { text: "输入调度", link: "/architecture/queue" },
      { text: "消息投递", link: "/architecture/delivery" },
    ] },
    { text: "会话内核", collapsed: false, items: [
      { text: "会话管理", link: "/architecture/conversations" },
      { text: "会话日志", link: "/architecture/session" },
      { text: "执行引擎", link: "/architecture/engine" },
      { text: "Agent 循环", link: "/architecture/agent-loop" },
      { text: "伪装引擎", link: "/architecture/character" },
      { text: "持久化存储", link: "/architecture/storage" },
    ] },
    { text: "上下文管理", collapsed: false, items: [
      { text: "提示词组装", link: "/architecture/prompts" },
      { text: "上下文压缩", link: "/architecture/compaction" },
      { text: "长期记忆", link: "/architecture/memory" },
    ] },
    { text: "模型运行时", collapsed: false, items: [
      { text: "模型绑定", link: "/architecture/models" },
      { text: "流式响应", link: "/architecture/streaming" },
      { text: "故障处理", link: "/architecture/reliability" },
    ] },
    { text: "工具运行时", collapsed: false, items: [
      { text: "工具执行", link: "/architecture/tools" },
      { text: "权限判定", link: "/architecture/permissions" },
      { text: "审批流程", link: "/architecture/approvals" },
      { text: "外部能力接入", link: "/architecture/extensions" },
      { text: "执行环境", link: "/architecture/computer" },
    ] },
    { text: "任务调度", collapsed: false, items: [
      { text: "子代理", link: "/architecture/subagents" },
      { text: "后台任务", link: "/architecture/background" },
      { text: "定时调度", link: "/architecture/tasks" },
    ] },
    { text: "可观测性", collapsed: false, items: [
      { text: "模型请求重建", link: "/architecture/reconstruction" },
      { text: "调用追踪", link: "/architecture/traces" },
    ] },
    { text: "应用层", collapsed: false, items: [
      { text: "HTTP 服务", link: "/architecture/server" },
      { text: "WebUI 状态同步", link: "/architecture/webui" },
      { text: "桌面客户端", link: "/architecture/desktop" },
      { text: "本地实例管理", link: "/architecture/desktop-runtime" },
    ] },
  ];
}

function sidebarApi(): DefaultTheme.SidebarItem[] {
  return [
    { text: "API 参考", link: "/api/" },
    { text: "插件基础", items: [
      { text: "ChatLuna 插件", link: "/api/cordis" },
      { text: "配置构型", link: "/api/schema" },
      { text: "指令注册", link: "/api/commands" },
      { text: "事件分发", link: "/api/events" },
      { text: "ChatLuna 事件", link: "/api/chatluna-events" },
    ] },
    { text: "调用服务", items: [
      { text: "ChatLuna 服务", link: "/api/chatluna" },
      { text: "聊天服务", link: "/api/chat" },
      { text: "会话服务", link: "/api/conversations" },
      { text: "会话运行时", link: "/api/conversation-runtime" },
      { text: "工具服务", link: "/api/tools" },
      { text: "权限服务", link: "/api/permissions" },
    ] },
    { text: "消息处理", items: [
      { text: "平台适配器", link: "/api/adapters" },
      { text: "平台事件对象", link: "/api/platform-session" },
      { text: "消息路由", link: "/api/routing" },
      { text: "消息观察器", link: "/api/observer" },
      { text: "消息转换器", link: "/api/transform" },
      { text: "媒体处理", link: "/api/media" },
      { text: "模型消息", link: "/api/message" },
    ] },
    { text: "会话管理", items: [
      { text: "会话存储服务", link: "/api/sessions" },
      { text: "会话日志", link: "/api/session" },
      { text: "会话引用", link: "/api/session-reference" },
      { text: "执行引擎", link: "/api/engines" },
      { text: "代理服务", link: "/api/agents" },
      { text: "代理实例", link: "/api/agent" },
      { text: "代理运行时", link: "/api/agent-runtime" },
      { text: "子代理", link: "/api/subagents" },
    ] },
    { text: "大语言模型", items: [
      { text: "模型运行时", link: "/api/ai" },
      { text: "模型选择", link: "/api/model-selection" },
      { text: "提供商配方", link: "/api/providers" },
      { text: "预设服务", link: "/api/presets" },
      { text: "提示词渲染", link: "/api/prompt" },
      { text: "上下文压缩", link: "/api/compaction" },
      { text: "长期记忆", link: "/api/memory" },
    ] },
    { text: "扩展服务", items: [
      { text: "工具扩展", collapsed: true, items: [
        { text: "工具检索", link: "/api/tool-search" },
        { text: "技能服务", link: "/api/skills" },
        { text: "MCP 客户端", link: "/api/mcp" },
        { text: "执行环境", link: "/api/computer" },
        { text: "联网搜索", link: "/api/search" },
      ] },
      { text: "任务调度", collapsed: true, items: [
        { text: "定时任务", link: "/api/schedule" },
        { text: "后台任务", link: "/api/background" },
      ] },
      { text: "数据存储", collapsed: true, items: [
        { text: "数据库服务", link: "/api/database" },
        { text: "临时文件", link: "/api/files" },
        { text: "文件监听服务", link: "/api/watcher" },
        { text: "向量检索", link: "/api/vector" },
      ] },
      { text: "控制台", collapsed: true, items: [
        { text: "控制台服务", link: "/api/webui" },
        { text: "动态构型", link: "/api/ui-schema" },
        { text: "控制台客户端", link: "/api/webui-client" },
        { text: "网页聊天客户端", link: "/api/chat-ui" },
        { text: "客户端插槽", link: "/api/slots" },
        { text: "交互服务", link: "/api/interaction" },
        { text: "调用追踪", link: "/api/trace" },
      ] },
    ] },
    { text: "事件参考", items: [
      { text: "聊天事件", link: "/api/chat-events" },
      { text: "代理事件", link: "/api/agent-events" },
      { text: "引擎事件", link: "/api/engine-events" },
      { text: "运行时事件", link: "/api/runtime-events" },
      { text: "控制台事件", link: "/api/webui-events" },
      { text: "扩展插件事件", link: "/api/plugin-events" },
    ] },
    { text: "实例管理", items: [
      { text: "插件配置", link: "/api/config" },
      { text: "插件市场服务", link: "/api/market" },
      { text: "包管理服务", link: "/api/installer" },
      { text: "认证服务", link: "/api/server" },
      { text: "HTTP 接口", collapsed: true, items: [
        { text: "请求认证", link: "/api/http" },
        { text: "会话接口", link: "/api/http-sessions" },
        { text: "消息接口", link: "/api/http-messages" },
        { text: "事件流", link: "/api/http-streams" },
        { text: "模型接口", link: "/api/http-models" },
        { text: "插件接口", link: "/api/http-plugins" },
      ] },
      { text: "命令行", collapsed: true, items: [
        { text: "启动器命令", link: "/api/cli" },
        { text: "插件管理命令", link: "/api/cli-plugins" },
        { text: "维护命令", link: "/api/cli-maintenance" },
      ] },
      { text: "实例配置", collapsed: true, items: [
        { text: "实例清单", link: "/api/configuration" },
        { text: "配置默认值", link: "/api/defaults" },
        { text: "环境变量", link: "/api/environment" },
      ] },
    ] },
    { text: "索引", items: [
      { text: "服务索引", link: "/api/core-services" },
      { text: "扩展点索引", link: "/api/extension-services" },
      { text: "术语表", link: "/api/glossary" },
    ] },
  ];
}

function sidebarReleases(): DefaultTheme.SidebarItem[] {
  return [
    { text: "更新日志", link: "/releases/" },
    { text: "已发布版本", items: [
      { text: "v2.0.0-alpha.5", link: "/releases/v2.0.0-alpha.5.md" },
      { text: "v2.0.0-alpha.4", link: "/releases/v2.0.0-alpha.4.md" },
      { text: "v2.0.0-alpha.3", link: "/releases/v2.0.0-alpha.3.md" },
      { text: "v2.0.0-alpha.2", link: "/releases/v2.0.0-alpha.2.md" },
      { text: "v2.0.0-alpha.1", link: "/releases/v2.0.0-alpha.1.md" },
      { text: "v2.0.0-alpha.0", link: "/releases/v2.0.0-alpha.0.md" },
    ] },
    { text: "升级指南", items: [
      { text: "更新实例", link: "/manual/ops/updates" },
      { text: "更新已有插件", link: "/guide/develop/updating" },
    ] },
  ];
}

function sidebarV2About(): DefaultTheme.SidebarItem[] {
  return [
    { text: "更新日志", link: "/releases/" },
    { text: "常见问题", link: "/about/faq" },
    { text: "参与讨论", link: "/about/contact" },
    { text: "赞助者", link: "/about/sponsor" },
    { text: "关于 ChatLuna", link: "/about/about" },
  ];
}
