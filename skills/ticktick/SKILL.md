---
name: ticktick
description: >-
  Manage TickTick (and Dida365) tasks and projects using the TickTick MCP tools.
  Use when the user asks to add, list, update, complete, or delete tasks or projects in TickTick.
---

# TickTick Task & Project Management

Use the `ticktick` MCP server tools (`list_projects`, `get_project_data`, `create_project`, `create_task`, `get_task`, `update_task`, `complete_task`, `delete_task`) to manage the user's TickTick account.

## Workflow Guidelines

1. **Resolve project names to IDs:**
   When the user names a list/project (e.g. "Work" or "Shopping"), call `list_projects` first to find the matching `projectId`. If no project is specified, omit `projectId` in `create_task` so it goes to the Inbox.
2. **Map priorities clearly:**
   - `0` = None (default)
   - `1` = Low
   - `3` = Medium
   - `5` = High
3. **Format dates as ISO-8601 with timezone offset:**
   For `startDate` and `dueDate`, include the user's local timezone offset (e.g. `2026-12-02T18:00:00+0800`) and optionally `timeZone` (e.g. `Asia/Taipei`).
4. **If `TICKTICK_ACCESS_TOKEN` is missing:**
   Guide the user to run `npm run auth` (or `node dist/index.js auth --dida` for Dida365) in the plugin/repo directory after creating an app on `https://developer.ticktick.com/manage` with redirect URL `http://127.0.0.1:8787/callback`, then set `TICKTICK_ACCESS_TOKEN` in their environment or `mcp_config.json`.
