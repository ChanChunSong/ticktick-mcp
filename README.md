# ticktick-mcp

A lightweight **Model Context Protocol (MCP)** server & **Antigravity Plugin** for the **TickTick Open API v1** (also compatible with **Dida365 / 滴答清單**).

Use it with Antigravity, Claude Desktop, Cursor, or any MCP-compatible client to list projects, create tasks, update tasks, complete tasks, and delete tasks directly from chat.

---

## Features / Tools

| Tool | Description |
| :--- | :--- |
| `list_projects` | List all projects (lists) |
| `get_project_data` | Get a project along with its uncompleted tasks and Kanban columns |
| `create_project` | Create a new project/list |
| `get_task` | Get a single task by `projectId` and `taskId` |
| `create_task` | Create a new task (title, project, due date, priority, notes, subtasks, reminders, recurrence) |
| `update_task` | Update an existing task |
| `complete_task` | Mark a task as completed |
| `delete_task` | Permanently delete a task |

---

## Installation

### Option 1: Install as an Antigravity Plugin

```bash
git clone https://github.com/ChanChunSong/ticktick-mcp.git ~/.gemini/config/plugins/ticktick
cd ~/.gemini/config/plugins/ticktick
npm install && npm run build
```

Then run `npm run auth` (see below) and set `TICKTICK_ACCESS_TOKEN` in your environment (or directly inside `~/.gemini/config/plugins/ticktick/mcp_config.json`).

### Option 2: Install as a Standalone MCP Server (Antigravity / Claude Desktop / Cursor)

```bash
git clone https://github.com/ChanChunSong/ticktick-mcp.git
cd ticktick-mcp
npm install && npm run build
```

Add to your MCP config (for Antigravity: `~/.gemini/config/mcp_config.json`):

```json
{
  "mcpServers": {
    "ticktick": {
      "command": "node",
      "args": ["/path/to/ticktick-mcp/dist/index.js"],
      "env": {
        "TICKTICK_ACCESS_TOKEN": "YOUR_ACCESS_TOKEN_HERE"
      }
    }
  }
}
```

> **Using Dida365 (滴答清單)?** Also add `"TICKTICK_BASE_URL": "https://api.dida365.com/open/v1"` inside `"env"`.

### Option 3: Run via `npx` (if published to npm)

```json
{
  "mcpServers": {
    "ticktick": {
      "command": "npx",
      "args": ["-y", "ticktick-mcp"],
      "env": {
        "TICKTICK_ACCESS_TOKEN": "YOUR_ACCESS_TOKEN_HERE"
      }
    }
  }
}
```

---

## Get a TickTick Access Token

1. Go to the [TickTick Developer Portal](https://developer.ticktick.com/manage) (or [Dida365 Developer Portal](https://developer.dida365.com/manage)) and create an app.
2. Set the **OAuth Redirect URL** to:
   ```text
   http://127.0.0.1:8787/callback
   ```
3. Run the interactive auth helper:
   ```bash
   npm run auth
   # Or for Dida365 (滴答清單):
   node dist/index.js auth --dida
   ```
4. Follow the browser prompt and copy the printed `TICKTICK_ACCESS_TOKEN`.

---

## Development

```bash
npm run build   # Compile TypeScript to dist/
npm test        # Run unit tests
```
