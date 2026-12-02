export interface TickTickProject {
  id: string;
  name: string;
  color?: string;
  closed?: boolean;
  groupId?: string;
  viewMode?: string;
  permission?: string;
  kind?: string;
}

export interface TickTickChecklistItem {
  id?: string;
  title: string;
  status?: number;
  completedTime?: string;
  isAllDay?: boolean;
  sortOrder?: number;
  startDate?: string;
  timeZone?: string;
}

export interface TickTickTask {
  id: string;
  projectId: string;
  title: string;
  isAllDay?: boolean;
  completedTime?: string;
  content?: string;
  desc?: string;
  dueDate?: string;
  items?: TickTickChecklistItem[];
  priority?: number;
  reminders?: string[];
  repeatFlag?: string;
  sortOrder?: number;
  startDate?: string;
  status?: number;
  timeZone?: string;
  tags?: string[];
}

export interface TickTickProjectData {
  project: TickTickProject;
  tasks: TickTickTask[];
  columns?: Array<{ id: string; projectId: string; name: string; sortOrder?: number }>;
}

export interface CreateProjectInput {
  name: string;
  color?: string;
  sortOrder?: number;
  viewMode?: 'list' | 'kanban' | 'timeline';
  kind?: 'TASK' | 'NOTE';
}

export interface CreateTaskInput {
  title: string;
  projectId?: string;
  content?: string;
  desc?: string;
  isAllDay?: boolean;
  startDate?: string;
  dueDate?: string;
  timeZone?: string;
  reminders?: string[];
  repeatFlag?: string;
  priority?: 0 | 1 | 3 | 5;
  sortOrder?: number;
  items?: TickTickChecklistItem[];
}

export interface UpdateTaskInput {
  id: string;
  projectId: string;
  title?: string;
  content?: string;
  desc?: string;
  isAllDay?: boolean;
  startDate?: string;
  dueDate?: string;
  timeZone?: string;
  reminders?: string[];
  repeatFlag?: string;
  priority?: 0 | 1 | 3 | 5;
  sortOrder?: number;
  items?: TickTickChecklistItem[];
}

export class TickTickApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
    message?: string,
  ) {
    super(message ?? `TickTick API error (${status}): ${body}`);
    this.name = 'TickTickApiError';
  }
}

export const DEFAULT_BASE_URL = 'https://api.ticktick.com/open/v1';

/**
 * Lightweight client for the TickTick Open API v1.
 */
export class TickTickClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(
    private readonly accessToken: string,
    options: { baseUrl?: string; fetchFn?: typeof fetch } = {},
  ) {
    if (!accessToken.trim()) {
      throw new Error('TickTick access token must not be empty.');
    }
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.fetchFn = options.fetchFn ?? fetch;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.accessToken}`,
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await this.fetchFn(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    if (!response.ok) {
      throw new TickTickApiError(response.status, text);
    }

    if (!text) {
      return undefined as T;
    }
    return JSON.parse(text) as T;
  }

  async listProjects(): Promise<TickTickProject[]> {
    return this.request<TickTickProject[]>('GET', '/project');
  }

  async getProjectData(projectId: string): Promise<TickTickProjectData> {
    return this.request<TickTickProjectData>('GET', `/project/${encodeURIComponent(projectId)}/data`);
  }

  async createProject(input: CreateProjectInput): Promise<TickTickProject> {
    return this.request<TickTickProject>('POST', '/project', input);
  }

  async getTask(projectId: string, taskId: string): Promise<TickTickTask> {
    return this.request<TickTickTask>(
      'GET',
      `/project/${encodeURIComponent(projectId)}/task/${encodeURIComponent(taskId)}`,
    );
  }

  async createTask(input: CreateTaskInput): Promise<TickTickTask> {
    return this.request<TickTickTask>('POST', '/task', input);
  }

  async updateTask(taskId: string, input: UpdateTaskInput): Promise<TickTickTask> {
    return this.request<TickTickTask>('POST', `/task/${encodeURIComponent(taskId)}`, input);
  }

  async completeTask(projectId: string, taskId: string): Promise<void> {
    await this.request<void>(
      'POST',
      `/project/${encodeURIComponent(projectId)}/task/${encodeURIComponent(taskId)}/complete`,
    );
  }

  async deleteTask(projectId: string, taskId: string): Promise<void> {
    await this.request<void>(
      'DELETE',
      `/task/${encodeURIComponent(projectId)}/${encodeURIComponent(taskId)}`,
    );
  }
}
