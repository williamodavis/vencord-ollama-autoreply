# OllamaAutoReply (Vencord Userplugin)

A custom [Vencord](https://vencord.dev/) userplugin that lets you hand off individual Discord DM conversations to a local or LAN-hosted [Ollama](https://ollama.com/) model. Built primarily for scambaiting and wasting the time of Discord spam DMs.

> **Disclaimer:** Automatically sending messages from a user account violates Discord's Terms of Service. Use this plugin at your own risk and only on chats you explicitly choose to hand over.

## Features

- **Per-chat 3-state toggle:** Click the robot button in any DM chat bar (or right-click a DM in the sidebar → **AI Takeover (Ollama)**) to cycle between:
  - **Off** (muted icon)
  - **Normal** (green icon) — casual scambaiter persona
  - **Ragebait** (red icon) — smug, pedantic, frustrating persona
- **Global master toggle:** Adds a quick pause/resume switch in the bottom-left user panel (next to Mute/Deafen) so you can pause all auto-replies at once without losing your selected chats or loading models into VRAM.
- **30-second mode settle guard:** Changing a chat's mode cancels any queued reply and waits at least 30 seconds before responding, so cycling from Off → Normal → Ragebait never triggers an unintended reply.
- **Human-like reply timing:**
  - Normal delay: randomized 1–10 minutes.
  - Rare long break: 10% chance to wait 45–75 minutes.
  - Active chat quick replies: if you replied within the last 5 minutes, 80% chance to reply within 5–20 seconds.
  - Shows a typing indicator only while Ollama is actively generating a reply.
- **Image vision & safe link previews:**
  - Uses a lightweight Ollama vision model (default `qwen3-vl:2b`) to read Discord image attachments and embed thumbnails, caching descriptions per URL.
  - **IP-leak safe:** Image fetches are strictly restricted to Discord's own CDN/proxy hosts (`cdn.discordapp.com`, `media.discordapp.net`, `images-ext-1/2.discordapp.net`). Webpage links are read solely from Discord's built-in `message.embeds` metadata without ever making direct requests to third-party URLs.
- **Mention resolution:** Converts raw `<@id>`, `<#id>`, and custom emoji tags into readable `@username`, `#channel`, and `:emoji:` before sending context to the model.
- **Editable system prompts:** Both the Normal and Ragebait system prompts are directly editable via multiline text areas in Vencord plugin settings, with one-click reset to defaults.

## Prerequisites

- Official Discord desktop client
- [Node.js](https://nodejs.org/) (v18+) and [pnpm](https://pnpm.io/)
- [Git](https://git-scm.com/)
- An [Ollama](https://ollama.com/) server running locally or on your LAN

## Setup & Building

Vencord userplugins require building Vencord from source.

### 1. Clone Vencord and add the plugin

```bash
git clone https://github.com/Vendicated/Vencord.git
cd Vencord
pnpm install --frozen-lockfile

mkdir -p src/userplugins/ollamaAutoReply
# Copy index.tsx and native.ts from this repo into src/userplugins/ollamaAutoReply/
```

### 2. Build and inject Vencord

```bash
pnpm build
pnpm inject
```

> **Note:** Because this plugin uses `native.ts` (Electron main-process IPC to bypass Discord's Content Security Policy), you must **fully quit and relaunch Discord** (not just `Ctrl+R`) after building for the first time or after editing `native.ts`.

### 3. Configure Ollama

If Ollama is running on another machine on your LAN, make sure it listens on `0.0.0.0:11434`:

```bash
sudo mkdir -p /etc/systemd/system/ollama.service.d
printf '[Service]\nEnvironment="OLLAMA_HOST=0.0.0.0:11434"\n' | sudo tee /etc/systemd/system/ollama.service.d/override.conf
sudo systemctl daemon-reload
sudo systemctl restart ollama
```

Pull your chat model (and optionally a small vision model for reading images):

```bash
# Optional: create a dedicated model from Modelfile.example
ollama create discord-scambaiter -f Modelfile.example

# Optional: lightweight vision model (~2 GB) for reading screenshots/attachments
ollama pull qwen3-vl:2b
```

## Usage

1. Open **Discord Settings → Vencord → Plugins**, search for **OllamaAutoReply**, and enable it.
2. Open the plugin settings and set **Ollama URL** (e.g., `http://localhost:11434` or `http://192.168.1.50:11434`) and **Model** to match your Ollama setup.
3. Open a DM and click the **robot icon** in the chat bar to cycle **Off → Normal (green) → Ragebait (red)**.
4. Use the **bottom-left panel robot icon** next to Mute/Deafen to pause or resume all AI replies globally. While paused, selected chats appear **amber** in the chat bar.

## Settings Reference

| Setting | Default | Description |
| :--- | :--- | :--- |
| **Global Enabled** | `true` | Master switch to enable or pause all AI auto-replies globally (also controlled by the bottom-left panel button). |
| **Ollama URL** | `http://localhost:11434` | Base URL of your Ollama server. |
| **Model** | `discord-scambaiter` | Ollama chat model name to use for generating replies. |
| **Vision Enabled** | `true` | Caption Discord image attachments and embed thumbnails using the vision model. |
| **Vision Model** | `qwen3-vl:2b` | Ollama vision model used to describe images. |
| **Read Embeds** | `true` | Include Discord link preview metadata (site, title, description) in chat context without fetching URLs directly. |
| **Normal Mode System Prompt** | *(built-in)* | Editable prompt used in Normal mode. Leave blank to fall back to the prompt baked into your Ollama Modelfile. |
| **Ragebait Mode System Prompt** | *(built-in)* | Editable prompt used in Ragebait mode. |
| **Context Messages** | `20` | Number of recent messages from the channel included as conversation history. |
| **Min / Max Delay Minutes** | `1` / `10` | Random wait window (in minutes) before replying to incoming messages. |
| **Long Delay Chance (%)** | `10` | Percentage chance to take a longer break before replying. |
| **Long Delay Min / Max Minutes** | `45` / `75` | Wait window (in minutes) when a long break triggers. |
| **Active Chat Window Minutes** | `5` | If your last message in the chat was sent within this window, treat the conversation as active. |
| **Active Chat Quick Reply Chance (%)** | `80` | Percentage chance to reply within 5–20 seconds when the chat is active. |
| **Mode Settle Seconds** | `30` | Minimum seconds a chat must remain on a mode before the bot is allowed to respond. |
| **Reply On Enable** | `true` | Schedule a reply automatically if the other person sent the last message when you enable takeover. |
| **Show Typing** | `true` | Trigger Discord's typing indicator while Ollama is generating a reply. |
| **DMs Only** | `true` | Restrict the chat bar toggle button to DMs and Group DMs. Turn off to allow server channels. |
| **Max Replies Per Chat** | `0` | Automatically turn off takeover after this many AI replies in a chat (`0` = unlimited). |
| **Active / Ragebait Channels** | `""` | Comma-separated channel IDs currently enabled (managed automatically by the UI). |

## License

GPL-3.0 — see [LICENSE](LICENSE).
