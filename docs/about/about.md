<script setup>
import { data as contributors } from '../.vitepress/theme/data/contributors.data'
</script>

# 关于

## 这个项目是怎么来的？

2022 年 11 月，ChatGPT 一经发布便在全世界范围内引发了广泛关注。

几个月后，随着 OpenAI 逐渐开放 `gpt-3.5-turbo` 的 API，我萌生了将其接入 QQ 的想法。

最初，我使用的是 Koishi 框架下的 [openai](https://github.com/TomLBZ/koishi-plugin-openai) 插件。

在实际使用与定制过程中，随着改动越来越多，我逐渐意识到：与其在既有插件上不断修补，不如从零构建一个完全符合自身需求的插件。

ChatLuna 便由此诞生。

## 为什么叫 ChatLuna？

Luna 代表月亮，象征着启发与指引。如同月光照亮夜空，ChatLuna 旨在通过人工智能为用户带来智慧的光芒；同时，月相的变化与循环，也契合了 ChatLuna 持续迭代与进化的设计理念。

Chat 与 Luna 相结合，寄托了我们的愿景：打造一个兼具智能与人性化体验的插件，让 AI 交互变得更加自然、温暖。

## 团队里都有谁？

ChatLuna 是由 [dingyi222666](https://github.com/dingyi222666) 作为项目的主要发起和维护者。在项目的迭代过程中，也有许多社区开发者通过 Pull Request 一起推动了它的成长（点击头像可前往对应的 GitHub 主页，也可直接[在 GitHub 查看主仓库贡献者](https://github.com/ChatLunaLab/chatluna/graphs/contributors)）。

<sponsors :data="contributors" />

我们衷心感谢每一位为本项目提供过任何帮助的开发者或用户。
