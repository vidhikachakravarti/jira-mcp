#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { JiraClient } from './jira-client.js';

// Get configuration from environment variables
const JIRA_BASE_URL = process.env.JIRA_BASE_URL;
const JIRA_EMAIL = process.env.JIRA_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;

if (!JIRA_BASE_URL || !JIRA_EMAIL || !JIRA_API_TOKEN) {
  console.error('Missing required environment variables: JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN');
  process.exit(1);
}

// Initialize Jira client
const jiraClient = new JiraClient({
  baseUrl: JIRA_BASE_URL,
  email: JIRA_EMAIL,
  apiToken: JIRA_API_TOKEN,
});

// Define available tools
const tools: Tool[] = [
  {
    name: 'search_issues',
    description: 'Search for Jira issues using JQL (Jira Query Language)',
    inputSchema: {
      type: 'object',
      properties: {
        jql: {
          type: 'string',
          description: 'JQL query string (e.g., "project = PROJ AND status = Open")',
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results to return (default: 50)',
          default: 50,
        },
      },
      required: ['jql'],
    },
  },
  {
    name: 'get_issue',
    description: 'Get details of a specific Jira issue by its key',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'The issue key (e.g., "PROJ-123")',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'create_issue',
    description: 'Create a new Jira issue',
    inputSchema: {
      type: 'object',
      properties: {
        projectKey: {
          type: 'string',
          description: 'The project key (e.g., "PROJ")',
        },
        summary: {
          type: 'string',
          description: 'Issue summary/title',
        },
        description: {
          type: 'string',
          description: 'Issue description',
        },
        issueType: {
          type: 'string',
          description: 'Issue type (e.g., "Task", "Bug", "Story")',
        },
        priority: {
          type: 'string',
          description: 'Priority (e.g., "High", "Medium", "Low")',
        },
        assignee: {
          type: 'string',
          description: 'Assignee user ID',
        },
      },
      required: ['projectKey', 'summary', 'issueType'],
    },
  },
  {
    name: 'update_issue',
    description: 'Update an existing Jira issue',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'The issue key (e.g., "PROJ-123")',
        },
        summary: {
          type: 'string',
          description: 'New summary/title',
        },
        description: {
          type: 'string',
          description: 'New description',
        },
        priority: {
          type: 'string',
          description: 'New priority',
        },
        assignee: {
          type: 'string',
          description: 'New assignee user ID',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'get_transitions',
    description: 'Get available transitions for an issue',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'The issue key (e.g., "PROJ-123")',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'transition_issue',
    description: 'Transition an issue to a new status',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'The issue key (e.g., "PROJ-123")',
        },
        transitionId: {
          type: 'string',
          description: 'The transition ID (get from get_transitions)',
        },
      },
      required: ['issueKey', 'transitionId'],
    },
  },
  {
    name: 'add_comment',
    description: 'Add a comment to a Jira issue',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'The issue key (e.g., "PROJ-123")',
        },
        comment: {
          type: 'string',
          description: 'The comment text',
        },
      },
      required: ['issueKey', 'comment'],
    },
  },
  {
    name: 'get_projects',
    description: 'Get all accessible Jira projects',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

// Create server instance
const server = new Server(
  {
    name: 'jira-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools,
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'search_issues': {
        const { jql, maxResults = 50 } = args as { jql: string; maxResults?: number };
        const issues = await jiraClient.searchIssues(jql, maxResults);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(issues, null, 2),
            },
          ],
        };
      }

      case 'get_issue': {
        const { issueKey } = args as { issueKey: string };
        const issue = await jiraClient.getIssue(issueKey);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(issue, null, 2),
            },
          ],
        };
      }

      case 'create_issue': {
        const { projectKey, summary, description, issueType, priority, assignee } = args as any;
        const issue = await jiraClient.createIssue({
          projectKey,
          summary,
          description,
          issueType,
          priority,
          assignee,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(issue, null, 2),
            },
          ],
        };
      }

      case 'update_issue': {
        const { issueKey, summary, description, priority, assignee } = args as any;
        await jiraClient.updateIssue(issueKey, {
          summary,
          description,
          priority,
          assignee,
        });
        return {
          content: [
            {
              type: 'text',
              text: `Issue ${issueKey} updated successfully`,
            },
          ],
        };
      }

      case 'get_transitions': {
        const { issueKey } = args as { issueKey: string };
        const transitions = await jiraClient.getTransitions(issueKey);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(transitions, null, 2),
            },
          ],
        };
      }

      case 'transition_issue': {
        const { issueKey, transitionId } = args as { issueKey: string; transitionId: string };
        await jiraClient.transitionIssue(issueKey, transitionId);
        return {
          content: [
            {
              type: 'text',
              text: `Issue ${issueKey} transitioned successfully`,
            },
          ],
        };
      }

      case 'add_comment': {
        const { issueKey, comment } = args as { issueKey: string; comment: string };
        await jiraClient.addComment(issueKey, comment);
        return {
          content: [
            {
              type: 'text',
              text: `Comment added to ${issueKey}`,
            },
          ],
        };
      }

      case 'get_projects': {
        const projects = await jiraClient.getProjects();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(projects, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Jira MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
