# Quickstart

Complete the 4-step onboarding wizard (`/setup`) after launching your instance to connect a model, enable optional packs, pair your owner account, and start chatting.

## Open the Console

- **Desktop Client**: Automatically signs in locally and opens `/setup` with no token prompt.
- **Docker / CLI**: Open `http://127.0.0.1:5028` in your browser and enter the one-time access token printed in the startup logs (unless you configured `CHATLUNA_TOKEN`).

## The 4-Step `/setup` Wizard

1. **Model**: Select a provider and enter your API key if the service requires one. For a local server, select **Ollama**, **LM Studio**, or **vLLM** and check the address. For your own gateway, select **Custom Provider**. Click **Test** and choose a **Default Model**. You can optionally set a custom WebUI access token (at least 12 chars, 3 character classes, no spaces) at the bottom of this step.

![Setup Step 1: Model](/webui/setup-model.png)

2. **Extensions**: Core packs (14 preinstalled bundles covering search, workspace, memory, MCP, skills, character, platforms, and console) are already active. Select any remaining optional packs (such as `coding`) or sub-plugins if needed, or click **Next** directly.

3. **Platform**: Connect a chat adapter (QQ, OneBot, Discord, Telegram, Feishu, DingTalk, WeChat, KOOK) and save credentials until it shows online. Click **DM Pairing** and send the 6-digit one-time command from your personal account to the bot in a private message:

```text
chatluna.bind 123456
```

   Alternatively, pick a recent DM sender, enter an owner ID manually, launch the **Interactive Chat Guide** for guided QR/form onboarding, or click **Next** to use WebChat only.

::: warning Protect Your Binding Code
Anyone who redeems the binding code becomes the instance owner with level 5 permissions. Codes expire in 10 minutes and invalidate after 5 failed attempts.
:::

4. **Finish**: Review model connectivity, active packs, and platform status, then click **Start Chatting** (`/chat`) or **Go to Console**.

## Send Your First Message

Type a message in WebChat (`/chat`) or send a DM to your paired bot. You can also send `/setup` in a private chat to run the interactive persona interview, `/link` to associate additional platform accounts with the same owner, and inspect every turn in the console **Traces** page.

![WebChat Workspace](/webui/chat.png)

## Next Steps

- [Desktop & Deploy](./desktop): Installation details for Desktop Full/Lite, Docker, and CLI.
- [Full Chinese Manual](/manual/introduction): Detailed guides for rules, characters, memory, tools, MCP, and deployment.
- [Operations & Scenarios (中文)](/manual/ops/scenarios): Practical recipes for QQ, Feishu, Discord, and public HTTPS access.
