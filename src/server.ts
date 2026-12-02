import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TickTickClient } from './ticktick-client.js';

function jsonResult(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: 'text' as const, text: `Error: ${message}` }],
    isError: true,
  };
}

/**
 * Creates and configures the TickTick MCP server with all project and task tools.
 */
export function createTickTickServer(client: TickTickClient): McpServer {
  const server = new McpServer({
    name: 'ticktick-mcp',
    version: '0.1.0',
  });

  server.tool(
    'list_projects',
    'List all TickTick projects (lists) for the authenticated user.',
    {},
    async () => {
      try {
        const projects = await client.listProjects();
        return jsonResult(projects);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'get_project_data',
    'Get a TickTick project along with its uncompleted tasks and Kanban columns.',
    {
      projectId: z.string().min(1).describe('The TickTick project ID.'),
    },
    async ({ projectId }) => {
      try {
        const data = await client.getProjectData(projectId);
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'create_project',
    'Create a new TickTick project (list).',
    {
      name: z.string().min(1).describe('Name of the project.'),
      color: z.string().optional().describe('Hex color code, e.g. "#F18181".'),
      viewMode: z.enum(['list', 'kanban', 'timeline']).optional().describe('Project view mode.'),
      kind: z.enum(['TASK', 'NOTE']).optional().describe('Project kind (TASK or NOTE).'),
    },
    async (args) => {
      try {
        const project = await client.createProject(args);
        return jsonResult(project);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'get_task',
    'Get a specific TickTick task by project ID and task ID.',
    {
      projectId: z.string().min(1).describe('The project ID the task belongs to.'),
      taskId: z.string().min(1).describe('The task ID.'),
    },
    async ({ projectId, taskId }) => {
      try {
        const task = await client.getTask(projectId, taskId);
        return jsonResult(task);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'create_task',
    'Create a new to-do task in TickTick.',
    {
      title: z.string().min(1).describe('Title of the task.'),
      projectId: z
        .string()
        .optional()
        .describe('Target project/list ID. Omit to add to the default Inbox.'),
      content: z.string().optional().describe('Task body/notes.'),
      desc: z.string().optional().describe('Detailed description for checklist tasks.'),
      isAllDay: z.boolean().optional().describe('Whether the task is an all-day task.'),
      startDate: z
        .string()
        .optional()
        .describe('Start date in ISO-8601 format, e.g. "2026-11-27T09:00:00+0800".'),
      dueDate: z
        .string()
        .optional()
        .describe('Due date in ISO-8601 format, e.g. "2026-11-28T18:00:00+0800".'),
      timeZone: z.string().optional().describe('IANA time zone, e.g. "Asia/Taipei".'),
      priority: z
        .union([z.literal(0), z.literal(1), z.literal(3), z.literal(5)])
        .optional()
        .describe('Priority: 0 = None, 1 = Low, 3 = Medium, 5 = High.'),
      repeatFlag: z.string().optional().describe('Recurrence rule in RRULE format.'),
      reminders: z.array(z.string()).optional().describe('Reminder triggers, e.g. ["TRIGGER:PT0S"].'),
      items: z
        .array(
          z.object({
            title: z.string().min(1),
            status: z.number().optional(),
            isAllDay: z.boolean().optional(),
            startDate: z.string().optional(),
            timeZone: z.string().optional(),
          }),
        )
        .optional()
        .describe('Optional checklist subtasks.'),
    },
    async (args) => {
      try {
        const task = await client.createTask(args);
        return jsonResult(task);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'update_task',
    'Update an existing TickTick task.',
    {
      taskId: z.string().min(1).describe('The ID of the task to update.'),
      projectId: z.string().min(1).describe('The project ID the task belongs to.'),
      title: z.string().optional().describe('New task title.'),
      content: z.string().optional().describe('New task body/notes.'),
      desc: z.string().optional().describe('New description.'),
      isAllDay: z.boolean().optional().describe('Whether the task is an all-day task.'),
      startDate: z.string().optional().describe('New start date (ISO-8601).'),
      dueDate: z.string().optional().describe('New due date (ISO-8601).'),
      timeZone: z.string().optional().describe('IANA time zone.'),
      priority: z
        .union([z.literal(0), z.literal(1), z.literal(3), z.literal(5)])
        .optional()
        .describe('Priority: 0 = None, 1 = Low, 3 = Medium, 5 = High.'),
      repeatFlag: z.string().optional().describe('Recurrence rule in RRULE format.'),
      reminders: z.array(z.string()).optional().describe('Reminder triggers.'),
    },
    async ({ taskId, ...rest }) => {
      try {
        const task = await client.updateTask(taskId, { id: taskId, ...rest });
        return jsonResult(task);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'complete_task',
    'Mark a TickTick task as completed.',
    {
      projectId: z.string().min(1).describe('The project ID the task belongs to.'),
      taskId: z.string().min(1).describe('The task ID to complete.'),
    },
    async ({ projectId, taskId }) => {
      try {
        await client.completeTask(projectId, taskId);
        return jsonResult({ ok: true, projectId, taskId, status: 'completed' });
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'delete_task',
    'Permanently delete a TickTick task.',
    {
      projectId: z.string().min(1).describe('The project ID the task belongs to.'),
      taskId: z.string().min(1).describe('The task ID to delete.'),
    },
    async ({ projectId, taskId }) => {
      try {
        await client.deleteTask(projectId, taskId);
        return jsonResult({ ok: true, projectId, taskId, status: 'deleted' });
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  return server;
}
