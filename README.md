# Ollama Client — 非官方自訂優先版 (Unofficial, customization-first fork)

> [!IMPORTANT]
> **這不是官方版本。** 本專案是 [Shishir435/ollama-client](https://github.com/Shishir435/ollama-client) 的非官方分支，以「自訂優先」為方向修改，與原作者沒有關聯，也未經其認可或支援。
>
> - 本分支的修改**使用 AI 代理（Claude Code）進行**，由維護者審閱後採用。行為可能與官方版不同，請自行評估後使用。
> - 問題請回報到[本分支的 Issues](https://github.com/weiwei54321/ollama-client/issues)，不要回報給官方專案。
> - 想要官方、已上架的版本，請到[原專案](https://github.com/Shishir435/ollama-client)。
>
> **This is not the official release.** It is an unofficial, customization-first fork of [Shishir435/ollama-client](https://github.com/Shishir435/ollama-client), not affiliated with or endorsed by its author. Changes in this fork are **made with AI coding agents (Claude Code)** and reviewed by the maintainer, so behaviour may differ from the official extension. Report problems to [this fork's issues](https://github.com/weiwei54321/ollama-client/issues), not upstream.

A browser side panel for chatting with local and self-hosted LLMs. Your chats, files and embeddings stay on your machine.

<p>
  <img alt="License" src="https://img.shields.io/badge/License-MIT-111827?style=for-the-badge" />
  <img alt="Unofficial fork" src="https://img.shields.io/badge/Unofficial-fork-b45309?style=for-the-badge" />
  <img alt="Modified with AI agents" src="https://img.shields.io/badge/Modified%20with-AI%20agents-6d28d9?style=for-the-badge" />
</p>

## How this fork differs

Customization first: limits that were fixed in the official build are raised and exposed as settings, and the browser agent is tuned to finish more tasks on hosted models. Notable changes so far:

- **Browser agent persistence setting** (Settings → Agent): Standard, Patient (default) or Persistent, controlling retries, refusals and the per-step answer budget. The malformed-answer budget refills with every well-formed answer instead of running out over a long task.
- **Clearer agent failures:** each refused step shows its full reason in the work log, and a failed run names why the model's answer was refused.
- **Agent fixes:** tool arguments cut off mid-JSON are reported as such; plans in Chinese, Japanese, Korean and Thai are no longer refused; search forms are not blocked by read-only scope limits; a single-requirement task completes even when the model leaves the requirement id off its answer.

This fork is not published to any extension store. Build it from source.

## Get started

1. Build the extension (see [Development](#development)): `pnpm install && pnpm build`.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `build/chrome-mv3-prod`.
3. Start a model server — Ollama, LM Studio or llama.cpp — then open the side panel, pick a model, chat.

## Features

- **Streaming chat** in the side panel, with stop, edit-in-place, branching, tags, export, print and backup.
- **Providers:** Ollama, LM Studio and llama.cpp built in; vLLM, LocalAI, KoboldCPP or any OpenAI-compatible server, and Anthropic, as custom providers.
- **Local RAG** over your files: hybrid keyword + vector search, with offline embeddings bundled in the extension.
- **Browser context:** attach tabs, selected text, files or images; tool-capable models can read the current tab and open tabs themselves.
- **Web search** (optional) through SearXNG, Brave or Tavily.
- **Vision** for models that support images.
- **Selection button:** send highlighted text on any page straight to chat.
- **Browser agent** (experimental, off by default): the model can open sites, search, click and fill forms, asking you before anything consequential.
- **Privacy screen:** see everything stored, back it up, or wipe it. No telemetry.

## Browser support

| Feature | Chrome / Edge / Brave | Firefox |
| --- | :---: | :---: |
| Chat, providers, history | ✅ | ✅ |
| Local RAG and offline embeddings | ✅ | ✅ |
| Images, web search, tab tools | ✅ | ✅ |
| Selection button | ✅ | ✅ |
| Tab groups | ✅ | optional permission |
| Browser agent (experimental) | ✅ | ❌ |
| Minimum version | 116 | 114 |

The agent drives pages through Chrome's debugger API, which Firefox does not offer, so Firefox builds leave it out entirely.

## Providers

| Provider | Default endpoint |
| --- | --- |
| Ollama | `http://localhost:11434` |
| LM Studio | `http://localhost:1234/v1` |
| llama.cpp (`llama-server`) | `http://localhost:8000/v1` |
| OpenAI-compatible | your URL |
| Anthropic | `https://api.anthropic.com/v1` |

Models with no saved provider mapping route to Ollama.

## olc CLI (optional)

`olc` starts or reuses Ollama with extension access already configured, so you skip setting `OLLAMA_ORIGINS` by hand. It needs Node.js 22.12+. In this fork, run it from the repository rather than an install script:

```bash
pnpm olc                # Ollama with extension access
pnpm proxy:bundle       # bundle it to packages/olc/dist/olc.mjs
```

The bundled CLI takes the same options:

```bash
olc                # Ollama with extension access
olc --lan          # also reachable from your trusted network
olc -b codex       # Codex as an OpenAI-compatible provider on :8083
olc -b opencode    # OpenCode on :8084
olc -b fm          # Apple's on-device model on :8085 (macOS 27)
olc -b laya        # Laya decision API on 127.0.0.1:8086
olc -b searxng     # local web search on 127.0.0.1:8080
olc list           # running Ollama, proxy, and Docker services
olc --help
```

Add the Codex, OpenCode or Apple endpoints in the extension as a custom OpenAI-compatible provider at `http://127.0.0.1:<port>/v1`. See [packages/olc/README.md](packages/olc/README.md) for details.

## Private web search

Run [SearXNG](https://docs.searxng.org/) through olc. Docker Desktop or Docker Engine with the Compose v2 plugin must be installed and running; olc creates the local config and starts SearXNG with Valkey without a repository clone or downloaded setup files:

```bash
olc -b searxng
olc -b searxng status
olc list
olc -b searxng stop            # pause; preserve containers and data
olc -b searxng rm              # remove containers; preserve config and data
olc -b searxng rm --purge-data # delete SearXNG data and managed config
```

Set `http://localhost:8080` in Settings → Knowledge & web → Web search. If port 8080 is occupied, start it with `olc -b searxng --port 18080` and use `http://localhost:18080`. SearXNG listens on `127.0.0.1` only. Brave and Tavily need only an API key.

## Privacy

Local providers keep everything on your machine. A remote provider sees what you send it, and a remote search provider sees your queries. Chat history, files and embeddings are stored locally. Diagnostics are content-free and never uploaded. Don't expose a model server to the internet without authentication.

## Development

```bash
git clone https://github.com/weiwei54321/ollama-client.git
cd ollama-client
pnpm install
pnpm dev            # Chrome
pnpm dev:firefox    # Firefox
pnpm build          # production build in build/chrome-mv3-prod
```

Run `pnpm verify` before a PR. See [CONTRIBUTING.md](./CONTRIBUTING.md), [AGENTS.md](./AGENTS.md) for architecture and conventions, and [tools/README.md](tools/README.md) for commands.

## License and credit

[MIT](./LICENCE). Original work © 2025 Shishir Chaurasiya ([Shishir435/ollama-client](https://github.com/Shishir435/ollama-client)); the copyright and license notice are kept as the MIT license requires. Modifications in this fork are made with AI coding agents and are not the original author's responsibility.
