import axios, { AxiosInstance } from 'axios';

export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description?: string;
    status: {
      name: string;
    };
    issuetype: {
      name: string;
    };
    priority?: {
      name: string;
    };
    assignee?: {
      displayName: string;
      emailAddress: string;
    };
    reporter?: {
      displayName: string;
      emailAddress: string;
    };
    created: string;
    updated: string;
    [key: string]: any;
  };
}

export interface CreateIssueParams {
  projectKey: string;
  summary: string;
  description?: string;
  issueType: string;
  priority?: string;
  assignee?: string;
}

export interface UpdateIssueParams {
  summary?: string;
  description?: string;
  priority?: string;
  assignee?: string;
}

export class JiraClient {
  private client: AxiosInstance;

  constructor(config: JiraConfig) {
    this.client = axios.create({
      baseURL: `${config.baseUrl}/rest/api/3`,
      auth: {
        username: config.email,
        password: config.apiToken,
      },
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  async searchIssues(jql: string, maxResults: number = 50): Promise<JiraIssue[]> {
    const response = await this.client.post('/search', {
      jql,
      maxResults,
      fields: ['summary', 'status', 'assignee', 'priority', 'issuetype', 'created', 'updated', 'description', 'reporter'],
    });
    return response.data.issues;
  }

  async getIssue(issueKey: string): Promise<JiraIssue> {
    const response = await this.client.get(`/issue/${issueKey}`);
    return response.data;
  }

  async createIssue(params: CreateIssueParams): Promise<JiraIssue> {
    const issueData: any = {
      fields: {
        project: {
          key: params.projectKey,
        },
        summary: params.summary,
        issuetype: {
          name: params.issueType,
        },
      },
    };

    if (params.description) {
      issueData.fields.description = {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: params.description,
              },
            ],
          },
        ],
      };
    }

    if (params.priority) {
      issueData.fields.priority = { name: params.priority };
    }

    if (params.assignee) {
      issueData.fields.assignee = { id: params.assignee };
    }

    const response = await this.client.post('/issue', issueData);
    return this.getIssue(response.data.key);
  }

  async updateIssue(issueKey: string, params: UpdateIssueParams): Promise<void> {
    const updateData: any = {
      fields: {},
    };

    if (params.summary) {
      updateData.fields.summary = params.summary;
    }

    if (params.description) {
      updateData.fields.description = {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: params.description,
              },
            ],
          },
        ],
      };
    }

    if (params.priority) {
      updateData.fields.priority = { name: params.priority };
    }

    if (params.assignee) {
      updateData.fields.assignee = { id: params.assignee };
    }

    await this.client.put(`/issue/${issueKey}`, updateData);
  }

  async getTransitions(issueKey: string): Promise<any[]> {
    const response = await this.client.get(`/issue/${issueKey}/transitions`);
    return response.data.transitions;
  }

  async transitionIssue(issueKey: string, transitionId: string): Promise<void> {
    await this.client.post(`/issue/${issueKey}/transitions`, {
      transition: {
        id: transitionId,
      },
    });
  }

  async addComment(issueKey: string, comment: string): Promise<void> {
    await this.client.post(`/issue/${issueKey}/comment`, {
      body: {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: comment,
              },
            ],
          },
        ],
      },
    });
  }

  async getProjects(): Promise<any[]> {
    const response = await this.client.get('/project');
    return response.data;
  }
}
