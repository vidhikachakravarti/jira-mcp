# JIRA MCP Server - Architecture & Flow Diagrams

This document provides **detailed** visual flowcharts showing how the JIRA MCP Server works, from initial setup through to JIRA API calls with minute-by-minute breakdowns.

---

## 1. Complete User Journey: Setup to Execution

This diagram shows the ENTIRE flow from launching Claude to executing either duplicate detection or volume analysis:

```mermaid
flowchart TD
    Start([👤 User launches<br/>Claude Desktop]) --> HasMCP{Has JIRA MCP<br/>configured?}

    HasMCP -->|No - First time| Setup[📋 SETUP PHASE]
    HasMCP -->|Yes| AskQuestion[💬 USER INTERACTION PHASE]

    Setup --> S1[Step 1: User opens Finder/Explorer]
    S1 --> S2[Step 2: Navigate to:<br/>MacOS: ~/Library/Application Support/Claude/<br/>Windows: %APPDATA%/Claude/]
    S2 --> S3[Step 3: Open or create:<br/>claude_desktop_config.json]

    S3 --> S4[Step 4: Get JIRA API Token]
    S4 --> S4A[4a: Open browser]
    S4A --> S4B[4b: Go to id.atlassian.com/<br/>manage-profile/security/api-tokens]
    S4B --> S4C[4c: Login to Atlassian account]
    S4C --> S4D[4d: Click 'Create API token']
    S4D --> S4E[4e: Name it e.g., 'Claude MCP']
    S4E --> S4F[4f: COPY TOKEN - shown only once!]

    S4F --> S5[Step 5: Add to config file]
    S5 --> S5Config[Add JSON configuration:<br/>{<br/> 'mcpServers': {<br/>  'jira': {<br/>   'command': 'node',<br/>   'args': '/path/to/jira-mcp/build/index.js',<br/>   'env': {<br/>    'JIRA_BASE_URL': 'https://yourorg.atlassian.net',<br/>    'JIRA_EMAIL': 'you@company.com',<br/>    'JIRA_API_TOKEN': 'paste-token-here'<br/>   }<br/>  }<br/> }<br/>}]

    S5Config --> S6[Step 6: Save config file]
    S6 --> S7[Step 7: Restart Claude Desktop]
    S7 --> S8[Step 8: Claude loads MCP server]
    S8 --> Ready[✅ Setup Complete<br/>MCP Server Running]

    Ready --> AskQuestion

    AskQuestion --> UserInput[User types question in Claude]

    UserInput --> ClaudeAnalyze{Claude analyzes intent}

    ClaudeAnalyze -->|Duplicate Detection Intent| DupFlow[🔍 DUPLICATE DETECTION FLOW]
    ClaudeAnalyze -->|Volume Analysis Intent| VolFlow[📊 VOLUME ANALYSIS FLOW]

    %% DUPLICATE DETECTION FLOW
    DupFlow --> D1[User asks:<br/>'Are there duplicates for<br/>login page timeout issue?']
    D1 --> D2[Claude extracts:<br/>- Keywords: login, page, timeout<br/>- Context: issue description<br/>- Intent: Find similar tickets]

    D2 --> D3[Claude calls search_issues tool]
    D3 --> D4[MCP Server → JiraClient]
    D4 --> D5[JiraClient searches JIRA API:<br/>- Summary field<br/>- Description field<br/>- Custom text fields<br/>- Comments]

    D5 --> D6[JIRA REST API returns results:<br/>e.g., 3 matching tickets]
    D6 --> D7[JiraClient returns to MCP]
    D7 --> D8[MCP returns to Claude]

    D8 --> D9[Claude analyzes similarity:<br/>- Ticket 1: 95% match HIGH<br/>- Ticket 2: 65% match MEDIUM<br/>- Ticket 3: 40% match LOW]

    D9 --> D10[Claude presents results to user:<br/><br/>'Found 3 similar tickets:<br/>1. PROJ-456 Login timeout mobile 95%<br/>2. PROJ-423 Session timeout 65%<br/>3. PROJ-401 Login slow 40%<br/><br/>What would you like to do?']

    D10 --> D11{User chooses action}

    D11 -->|Option 1| D12A[1. Create new ticket anyway]
    D11 -->|Option 2| D12B[2. Update existing ticket]
    D11 -->|Option 3| D12C[3. Do nothing]

    D12A --> D13A[User provides ticket details]
    D13A --> D14A[Claude calls create_issue tool]
    D14A --> D15A[MCP → JiraClient → JIRA API]
    D15A --> D16A[JIRA creates new ticket:<br/>PROJ-789]
    D16A --> D17A[Claude confirms:<br/>'✅ Created PROJ-789<br/>Status: Open<br/>Priority: High']
    D17A --> End1([End])

    D12B --> D13B[User says which ticket:<br/>'Update PROJ-456']
    D13B --> D14B[User provides new info:<br/>'Also happens on Safari 17']
    D14B --> D15B[Claude calls add_comment tool]
    D15B --> D16B[MCP → JiraClient → JIRA API]
    D16B --> D17B[JIRA adds comment to PROJ-456]
    D17B --> D18B[Claude confirms:<br/>'✅ Added comment to PROJ-456<br/>Watchers notified']
    D18B --> End2([End])

    D12C --> D19C[Claude confirms:<br/>'Okay, no action taken.<br/>You can always search again.']
    D19C --> End3([End])

    %% VOLUME ANALYSIS FLOW
    VolFlow --> V1[User asks:<br/>'How many bugs were<br/>created last week?']
    V1 --> V2[Claude extracts:<br/>- Time range: 'last week' = Nov 30-Dec 6<br/>- Issue type: Bug<br/>- Intent: Count tickets]

    V2 --> V3[Claude calls search_issues tool<br/>with date filters]
    V3 --> V4[MCP Server → JiraClient]
    V4 --> V5[JiraClient searches JIRA API:<br/>JQL: created >= 2025-11-30<br/>AND created <= 2025-12-06<br/>AND issuetype = Bug]

    V5 --> V6[JIRA REST API returns:<br/>18 bugs with all fields]
    V6 --> V7[JiraClient returns to MCP]
    V7 --> V8[MCP returns to Claude]

    V8 --> V9[Claude aggregates data:<br/>- Total: 18 bugs<br/>- By Priority: High 4, Med 9, Low 5<br/>- By Status: Open 12, In Progress 4<br/>- By Component: Mobile 7, Web 6, API 5]

    V9 --> V10[Claude presents summary:<br/><br/>'📊 Last Week Bug Report:<br/>Total: 18 bugs<br/><br/>Priority Breakdown:<br/>🔴 High: 4 bugs 22%<br/>🟡 Medium: 9 bugs 50%<br/>🟢 Low: 5 bugs 28%<br/><br/>Status:<br/>• Open: 12<br/>• In Progress: 4<br/><br/>Top Areas:<br/>• Mobile: 7 bugs<br/>• Web: 6 bugs<br/>• API: 5 bugs']

    V10 --> V11[Claude lists ticket descriptions:<br/><br/>'Here are the tickets:<br/><br/>HIGH PRIORITY:<br/>• PROJ-890: Login crashes on iOS<br/>  Created: Dec 5<br/>• PROJ-885: Payment timeout<br/>  Created: Dec 3<br/>...<br/><br/>MEDIUM PRIORITY:<br/>• PROJ-888: Search no results<br/>  Created: Dec 4<br/>...']

    V11 --> V12{User wants details?}
    V12 -->|Yes| V13[User: 'Show me PROJ-890']
    V12 -->|No| V14[User satisfied with summary]

    V13 --> V15[Claude calls get_issue tool]
    V15 --> V16[MCP → JiraClient → JIRA API]
    V16 --> V17[JIRA returns full issue details]
    V17 --> V18[Claude shows:<br/>'🎫 PROJ-890<br/>Summary: Login crashes on iOS<br/>Description: Users on iOS 17...<br/>Status: Open<br/>Priority: High<br/>Assignee: John Smith<br/>Created: Dec 5, 2025<br/>Comments: 2<br/>Attachments: crash_log.txt']
    V18 --> End4([End])

    V14 --> End5([End])

    style Start fill:#FFD700
    style Setup fill:#FFE4B5
    style S5Config fill:#E6E6FA
    style Ready fill:#90EE90
    style DupFlow fill:#FFB6C1
    style VolFlow fill:#DDA0DD
    style D10 fill:#FFF9C4
    style D11 fill:#FFDAB9
    style V10 fill:#E0F7FA
    style V11 fill:#B2EBF2
```

---

## 2. Detailed Tool Execution: Duplicate Detection with User Choice

This sequence diagram shows the complete interaction including user decision-making:

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude
    participant MCP as MCP Server
    participant JC as JiraClient<br/>(Our Code)
    participant API as JIRA REST API<br/>(Atlassian)

    Note over User,Claude: 🎯 USER ASKS ABOUT DUPLICATES
    User->>Claude: "Are there any existing tickets<br/>about login page timeout?"

    Note over Claude: Analyze Intent:<br/>Type: Duplicate Detection<br/>Extract Keywords: login, page, timeout

    Note over Claude: Build JQL Query:<br/>text ~ "login" AND text ~ "timeout"

    Claude->>MCP: Tool Call: search_issues<br/>{<br/> jql: "text ~ 'login' AND text ~ 'timeout'",<br/> maxResults: 50<br/>}

    Note over MCP: Route to handler:<br/>case "search_issues"

    MCP->>JC: jiraClient.searchIssues(jql, 50)

    Note over JC: Our JiraClient code formats request:<br/>- Adds auth headers<br/>- Builds request body

    JC->>API: POST /rest/api/3/search<br/>Authorization: Basic [token]<br/>Body: {jql, maxResults, fields}

    Note over API: Atlassian's servers:<br/>- Authenticate<br/>- Search database<br/>- Filter by permissions

    API-->>JC: 200 OK<br/>{issues: [<br/> {key: "PROJ-456", fields: {...}},<br/> {key: "PROJ-423", fields: {...}},<br/> {key: "PROJ-401", fields: {...}}<br/>]}

    JC-->>MCP: Return JiraIssue[]

    MCP-->>Claude: Tool result with 3 issues

    Note over Claude: AI Semantic Analysis:<br/>PROJ-456: "Login timeout on mobile"<br/> → 95% match (HIGH)<br/>PROJ-423: "Session timeout too short"<br/> → 65% match (MEDIUM)<br/>PROJ-401: "Login page slow to load"<br/> → 40% match (LOW)

    Claude-->>User: "✅ Found 3 similar tickets:<br/><br/>1. 🔴 PROJ-456 - Login timeout on mobile<br/>   Similarity: Very High (95%)<br/>   Status: In Progress | Priority: High<br/>   Why: Exact match for login timeout<br/><br/>2. 🟡 PROJ-423 - Session timeout too short<br/>   Similarity: Medium (65%)<br/>   Status: Open | Priority: Medium<br/>   Why: Related to timeouts, different context<br/><br/>3. ⚪ PROJ-401 - Login page slow to load<br/>   Similarity: Low (40%)<br/>   Status: Resolved | Priority: Low<br/>   Why: Mentions login, but performance issue<br/><br/>💡 Recommendation: PROJ-456 is very likely<br/>the same issue.<br/><br/>What would you like to do?<br/>1️⃣ Create a new ticket anyway<br/>2️⃣ Add comment to PROJ-456<br/>3️⃣ Do nothing for now"

    User->>Claude: "Add comment to PROJ-456"

    Note over Claude: User chose Option 2<br/>Need: issue key + comment text

    Claude-->>User: "What would you like to add<br/>to PROJ-456?"

    User->>Claude: "Also happening on Safari 17.2<br/>with same error"

    Note over Claude: Call add_comment tool

    Claude->>MCP: Tool Call: add_comment<br/>{<br/> issueKey: "PROJ-456",<br/> comment: "Also happening on Safari 17.2..."<br/>}

    MCP->>JC: jiraClient.addComment("PROJ-456", text)

    Note over JC: Format comment to ADF<br/>(Atlassian Document Format)

    JC->>API: POST /rest/api/3/issue/PROJ-456/comment<br/>Body: {body: {ADF formatted comment}}

    Note over API: JIRA creates comment<br/>Notifies watchers

    API-->>JC: 201 Created

    JC-->>MCP: Success

    MCP-->>Claude: Comment added

    Claude-->>User: "✅ Comment added to PROJ-456<br/><br/>💬 'Also happening on Safari 17.2<br/>with same error'<br/><br/>🔔 Watchers and assignee have been notified.<br/><br/>The team will see your update!"

    Note over User,Claude: 🎉 COMPLETE - User avoided duplicate ticket
```

---

## 3. Detailed Tool Execution: Volume Analysis with Descriptions

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude
    participant MCP as MCP Server
    participant JC as JiraClient<br/>(Our Code)
    participant API as JIRA REST API<br/>(Atlassian)

    Note over User,Claude: 📊 USER ASKS ABOUT VOLUME
    User->>Claude: "How many bugs were raised<br/>last week? Show me what they are."

    Note over Claude: Analyze Intent:<br/>Type: Volume Analysis<br/>Extract: time range, issue type<br/>Calculate: "last week" = Nov 30 - Dec 6

    Note over Claude: Build JQL Query with date range

    Claude->>MCP: Tool Call: search_issues<br/>{<br/> jql: "created >= 2025-11-30<br/>  AND created <= 2025-12-06<br/>  AND issuetype = Bug",<br/> maxResults: 100<br/>}

    MCP->>JC: jiraClient.searchIssues(jql, 100)

    Note over JC: Format request with fields:<br/>summary, description, priority,<br/>status, created, assignee, components

    JC->>API: POST /rest/api/3/search<br/>Body: {jql, maxResults, fields: [...]}

    Note over API: Execute JQL query:<br/>- Filter by date range<br/>- Filter by issue type<br/>- Sort by created DESC

    API-->>JC: 200 OK<br/>{<br/> issues: [18 bugs],<br/> total: 18<br/>}

    JC-->>MCP: Return array of 18 JiraIssue objects

    MCP-->>Claude: Tool result with all bug data

    Note over Claude: AI Aggregation & Analysis:<br/>Count: 18 total<br/>Priority: High 4, Med 9, Low 5<br/>Status: Open 12, In Progress 4, Done 2<br/>Components: Mobile 7, Web 6, API 5

    Claude-->>User: "📊 Bug Volume Report: Last Week<br/>(Nov 30 - Dec 6, 2025)<br/><br/>📈 Total Bugs Created: 18<br/><br/>🔴 Priority Breakdown:<br/>• High Priority: 4 bugs (22%)<br/>• Medium Priority: 9 bugs (50%)<br/>• Low Priority: 5 bugs (28%)<br/><br/>📊 Status Distribution:<br/>• Open: 12 bugs (67%)<br/>• In Progress: 4 bugs (22%)<br/>• Resolved: 2 bugs (11%)<br/><br/>🎯 By Component:<br/>• Mobile App: 7 bugs (39%)<br/>• Web Dashboard: 6 bugs (33%)<br/>• API: 5 bugs (28%)<br/><br/>⚠️ Note: 39% increase vs previous week<br/><br/>Here are the ticket details:<br/><br/>🔴 HIGH PRIORITY (4 bugs):<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>1. PROJ-890: Login page crashes on iOS<br/>   Status: Open | Component: Mobile<br/>   Created: Dec 5 | Assignee: John Smith<br/>   Description: Users on iOS 17 experiencing<br/>   immediate crashes when accessing login...<br/><br/>2. PROJ-885: Payment processing timeout<br/>   Status: In Progress | Component: API<br/>   Created: Dec 3 | Assignee: Sarah Johnson<br/>   Description: Payment gateway timing out<br/>   after 30 seconds, users unable to complete...<br/><br/>3. PROJ-880: Data loss on form submission<br/>   Status: Open | Component: Web<br/>   Created: Dec 2 | Assignee: Mike Chen<br/>   Description: Users losing form data when<br/>   clicking submit button on contact form...<br/><br/>4. PROJ-875: Security vulnerability in auth<br/>   Status: In Progress | Component: API<br/>   Created: Nov 30 | Assignee: Alice Wong<br/>   Description: Potential token exposure in<br/>   authentication flow...<br/><br/>🟡 MEDIUM PRIORITY (9 bugs):<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>5. PROJ-888: Search returns no results<br/>   Status: Open | Component: Web<br/>   Created: Dec 4<br/>   Description: Search functionality broken...<br/><br/>6. PROJ-883: Notification emails delayed<br/>   Status: Open | Component: API<br/>   Created: Dec 3<br/>   Description: Email notifications sent...<br/><br/>[... 7 more medium priority bugs]<br/><br/>🟢 LOW PRIORITY (5 bugs):<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>[... 5 low priority bugs]<br/><br/>Would you like details on any specific bug?"

    User->>Claude: "Show me full details for PROJ-890"

    Note over Claude: User wants specific issue<br/>Call get_issue tool

    Claude->>MCP: Tool Call: get_issue<br/>{issueKey: "PROJ-890"}

    MCP->>JC: jiraClient.getIssue("PROJ-890")

    JC->>API: GET /rest/api/3/issue/PROJ-890

    Note over API: Return complete issue data:<br/>all fields, comments, attachments

    API-->>JC: 200 OK<br/>{full issue object}

    JC-->>MCP: Complete JiraIssue

    MCP-->>Claude: Full issue details

    Claude-->>User: "🎫 PROJ-890: Login page crashes on iOS<br/><br/>📋 DETAILS<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>Status: Open<br/>Priority: High<br/>Type: Bug<br/>Created: Dec 5, 2025 2:30 PM<br/>Updated: Dec 6, 2025 10:15 AM<br/>Reporter: Jane Doe<br/>Assignee: John Smith<br/>Component: Mobile App<br/>Labels: ios, critical, login<br/><br/>📝 DESCRIPTION<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>Users on iOS 17 are experiencing immediate<br/>crashes when attempting to access the login<br/>page. The app closes completely and returns<br/>to the home screen.<br/><br/>Reproduction steps:<br/>1. Open app on iOS 17 device<br/>2. Tap 'Login' button<br/>3. App crashes immediately<br/><br/>Expected: Login page should load<br/>Actual: App crashes<br/><br/>💬 COMMENTS (3)<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>John Smith - Dec 6, 10:15 AM<br/>'Investigating. Seems related to iOS 17<br/>navigation API changes.'<br/><br/>Jane Doe - Dec 6, 9:30 AM<br/>'Confirmed on iPhone 14 Pro and iPhone 15'<br/><br/>Sarah Johnson - Dec 5, 3:45 PM<br/>'Also happening on Safari 17.2 with same error'<br/><br/>📎 ATTACHMENTS (1)<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>• crash_log.txt (uploaded Dec 5)<br/><br/>🔗 LINKS<br/>━━━━━━━━━━━━━━━━━━━━━━━━━━<br/>View in JIRA:<br/>https://yourorg.atlassian.net/browse/PROJ-890"

    Note over User,Claude: 🎉 COMPLETE - User has full context
```

---

## 4. Component Architecture: What's What

```mermaid
graph TB
    subgraph User_Computer["💻 User's Computer"]
        Claude[Claude Desktop App]
        ConfigFile[claude_desktop_config.json<br/>Contains API token]
        MCPServer[MCP Server Process<br/>build/index.js]
        JiraClientCode[JiraClient Class<br/>src/jira-client.ts<br/><br/>OUR CODE that:<br/>• Formats requests<br/>• Adds authentication<br/>• Converts to ADF format]
    end

    subgraph Atlassian_Cloud["☁️ Atlassian Cloud"]
        TokenAPI[API Token Service<br/>id.atlassian.com]
        JiraREST[JIRA REST API<br/>yourorg.atlassian.net/rest/api/3<br/><br/>ATLASSIAN'S SERVICE that:<br/>• Stores tickets<br/>• Executes searches<br/>• Manages workflows]
        Database[(JIRA Database<br/>Your tickets, projects, users)]
    end

    User -->|Types question| Claude
    Claude -->|Loads via config| ConfigFile
    ConfigFile -->|Starts| MCPServer
    Claude -->|MCP Protocol| MCPServer
    MCPServer -->|Calls methods| JiraClientCode
    JiraClientCode -->|HTTPS requests| JiraREST
    JiraREST -->|Queries| Database

    User -->|Creates token at| TokenAPI
    TokenAPI -->|Returns token| User
    User -->|Pastes in| ConfigFile

    style Claude fill:#9370DB
    style MCPServer fill:#4169E1
    style JiraClientCode fill:#20B2AA
    style JiraREST fill:#FF6347
    style Database fill:#FFD700
    style TokenAPI fill:#FFA500
```

**Key Distinction:**
- **JiraClient** = Our TypeScript code that makes calling JIRA easier
- **JIRA REST API** = Atlassian's actual servers where your tickets live

---

## 5. Original Complete Setup & Connection Flow

```mermaid
flowchart TD
    Start([User wants to connect<br/>JIRA to Claude]) --> Step1[Step 1: Install Node.js 18+]

    Step1 --> Step2[Step 2: Clone/download<br/>jira-mcp project]
    Step2 --> Step3[Step 3: Run 'npm install'<br/>Installs dependencies:<br/>- @modelcontextprotocol/sdk<br/>- axios<br/>- typescript]

    Step3 --> Step4[Step 4: Run 'npm run build'<br/>Compiles TypeScript to JavaScript<br/>Output: build/index.js]

    Step4 --> Step5{Step 5: Get JIRA<br/>API Token}

    Step5 --> S5A[5a: Login to JIRA account]
    S5A --> S5B[5b: Go to<br/>id.atlassian.com/manage-profile/security/api-tokens]
    S5B --> S5C[5c: Click 'Create API token']
    S5C --> S5D[5d: Name it 'Claude MCP']
    S5D --> S5E[5e: Copy token<br/>one-time only!]

    S5E --> Step6[Step 6: Create .env file<br/>OR prepare for config]

    Step6 --> Step7{Step 7: Configure<br/>Claude Desktop}

    Step7 --> S7A[7a: Open config file<br/>MacOS: ~/Library/Application Support/Claude/claude_desktop_config.json<br/>Windows: %APPDATA%/Claude/claude_desktop_config.json]

    S7A --> S7B[7b: Add JIRA MCP server config]

    S7B --> Config[Add this JSON:<br/>{<br/> 'mcpServers': {<br/>  'jira': {<br/>   'command': 'node',<br/>   'args': '/absolute/path/build/index.js',<br/>   'env': {<br/>    'JIRA_BASE_URL': 'https://yourorg.atlassian.net',<br/>    'JIRA_EMAIL': 'you@company.com',<br/>    'JIRA_API_TOKEN': 'your-token'<br/>   }<br/>  }<br/> }<br/>}]

    Config --> Step8[Step 8: Save config file]
    Step8 --> Step9[Step 9: Restart Claude Desktop]

    Step9 --> Step10[Step 10: Claude Desktop loads<br/>MCP servers on startup]

    Step10 --> Launch{Launch MCP Server}

    Launch --> L1[Claude runs command:<br/>'node /path/to/build/index.js']
    L1 --> L2[index.ts reads env vars:<br/>JIRA_BASE_URL<br/>JIRA_EMAIL<br/>JIRA_API_TOKEN]

    L2 --> ValidCheck{All env vars<br/>present?}

    ValidCheck -->|No| Error1[Console error:<br/>'Missing required environment variables']
    Error1 --> Exit1[Process exits with code 1]
    Exit1 --> UserSees1[User sees error in<br/>Claude Desktop logs]

    ValidCheck -->|Yes| L3[Create JiraClient instance<br/>with credentials]

    L3 --> L4[Initialize MCP Server:<br/>name: 'jira-mcp'<br/>version: '1.0.0'<br/>capabilities: tools]

    L4 --> L5[Register 8 tools:<br/>- search_issues<br/>- get_issue<br/>- create_issue<br/>- update_issue<br/>- get_transitions<br/>- transition_issue<br/>- add_comment<br/>- get_projects]

    L5 --> L6[Connect to StdioServerTransport]
    L6 --> L7[Console log:<br/>'Jira MCP Server running on stdio']

    L7 --> Ready([✅ MCP Server Ready<br/>Waiting for tool calls])

    Ready --> UserReady[User can now ask<br/>JIRA questions in Claude]

    style Start fill:#FFD700
    style Ready fill:#90EE90
    style Error1 fill:#FF6B6B
    style Config fill:#87CEEB
```

---

## 2. Overall MCP Architecture

```mermaid
graph TB
    User[👤 User] -->|Natural language query| Claude[🤖 Claude Desktop]
    Claude -->|MCP Protocol| MCPServer[📦 JIRA MCP Server]
    MCPServer -->|Calls tool functions| JiraClient[🔧 Jira Client]
    JiraClient -->|HTTP REST API| JiraAPI[☁️ JIRA Cloud API]
    JiraAPI -->|JSON Response| JiraClient
    JiraClient -->|Structured data| MCPServer
    MCPServer -->|Tool result| Claude
    Claude -->|AI-processed answer| User

    style Claude fill:#9370DB
    style MCPServer fill:#4169E1
    style JiraClient fill:#20B2AA
    style JiraAPI fill:#FF6347
```

**Flow Explanation:**
1. User asks Claude a question in natural language
2. Claude determines which MCP tool(s) to use
3. MCP Server receives tool call and executes it
4. Jira Client makes authenticated API request
5. JIRA API returns data
6. Response flows back through the chain
7. Claude processes and presents results to user

---

## 2. Query Type Detection: Which Tool Gets Called?

```mermaid
flowchart TD
    UserQuery([User asks a question<br/>in Claude Desktop]) --> Claude{Claude analyzes<br/>user intent}

    Claude -->|"Are there duplicates for..."<br/>"Similar tickets to..."<br/>"Check if exists..."| DupIntent[DUPLICATE DETECTION<br/>Intent detected]

    Claude -->|"How many tickets..."<br/>"Count of bugs..."<br/>"Volume analysis..."| VolIntent[VOLUME ANALYSIS<br/>Intent detected]

    Claude -->|"Show me PROJ-123"<br/>"Details for..."<br/>"What's the status of..."| DetailIntent[ISSUE DETAILS<br/>Intent detected]

    Claude -->|"Create a ticket..."<br/>"Report a bug..."<br/>"New issue for..."| CreateIntent[CREATE ISSUE<br/>Intent detected]

    Claude -->|"Update PROJ-123..."<br/>"Change priority..."<br/>"Assign to..."| UpdateIntent[UPDATE ISSUE<br/>Intent detected]

    Claude -->|"List all projects"<br/>"What projects exist?"<br/>"Show projects"| ProjectIntent[LIST PROJECTS<br/>Intent detected]

    Claude -->|"Move to In Progress"<br/>"Transition to..."<br/>"Change status to..."| TransIntent[TRANSITION ISSUE<br/>Intent detected]

    Claude -->|"Add comment..."<br/>"Reply to..."<br/>"Note on ticket"| CommentIntent[ADD COMMENT<br/>Intent detected]

    DupIntent --> Tool1[🔧 Tool: search_issues<br/>Purpose: Find similar tickets<br/>Method: Keyword extraction + JQL]

    VolIntent --> Tool2[🔧 Tool: search_issues<br/>Purpose: Count tickets<br/>Method: Date range + filters]

    DetailIntent --> Tool3[🔧 Tool: get_issue<br/>Purpose: Get full ticket data<br/>Method: Issue key lookup]

    CreateIntent --> Tool4[🔧 Tool: create_issue<br/>Purpose: Create new ticket<br/>Method: POST with fields]

    UpdateIntent --> Tool5[🔧 Tool: update_issue<br/>Purpose: Modify existing ticket<br/>Method: PUT with changes]

    ProjectIntent --> Tool6[🔧 Tool: get_projects<br/>Purpose: List all projects<br/>Method: GET all accessible]

    TransIntent --> Tool7A[🔧 Tool: get_transitions<br/>Purpose: Get available states]
    Tool7A --> Tool7B[🔧 Tool: transition_issue<br/>Purpose: Change status<br/>Method: POST with transition ID]

    CommentIntent --> Tool8[🔧 Tool: add_comment<br/>Purpose: Add comment text<br/>Method: POST with body]

    Tool1 --> Execute[Execute MCP tool call]
    Tool2 --> Execute
    Tool3 --> Execute
    Tool4 --> Execute
    Tool5 --> Execute
    Tool6 --> Execute
    Tool7B --> Execute
    Tool8 --> Execute

    Execute --> Response[Return data to Claude]
    Response --> Process[Claude processes & formats<br/>for user]
    Process --> Display([Display answer to user])

    style DupIntent fill:#FFB6C1
    style VolIntent fill:#DDA0DD
    style DetailIntent fill:#87CEEB
    style CreateIntent fill:#90EE90
    style UpdateIntent fill:#F0E68C
    style ProjectIntent fill:#FFA07A
    style TransIntent fill:#98FB98
    style CommentIntent fill:#DEB887
```

---

## 3. Detailed Flow: Duplicate Detection

### User Query: "Are there any duplicates for payment processing failures on checkout page?"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server<br/>(index.ts)
    participant Client as JiraClient<br/>(jira-client.ts)
    participant API as JIRA REST API

    User->>Claude: "Are there any duplicates for<br/>payment processing failures<br/>on checkout page?"

    Note over Claude: Step 1: Intent Recognition<br/>Type: Duplicate Detection<br/>Keywords: payment, processing,<br/>failure, checkout

    Note over Claude: Step 2: Keyword Extraction<br/>Primary: ["payment", "processing"]<br/>Secondary: ["failure", "checkout"]<br/>Context: Looking for existing tickets

    Note over Claude: Step 3: JQL Construction<br/>Strategy: Text search across<br/>summary + description

    Claude->>MCP: MCP Tool Call: search_issues<br/>{<br/> "jql": "text ~ 'payment' AND text ~ 'processing'<br/>  AND text ~ 'failure' AND text ~ 'checkout'<br/>  ORDER BY created DESC",<br/> "maxResults": 50<br/>}

    Note over MCP: Step 4: Receive tool call<br/>Handler: CallToolRequestSchema<br/>Tool name: "search_issues"<br/>Arguments: {jql, maxResults}

    MCP->>MCP: Extract parameters:<br/>jql = "text ~ 'payment'..."<br/>maxResults = 50

    MCP->>Client: Call jiraClient.searchIssues(<br/> jql,<br/> maxResults<br/>)

    Note over Client: Step 5: Prepare API request<br/>Method: POST<br/>Endpoint: /rest/api/3/search<br/>Auth: Basic (email:token)

    Client->>Client: Build request body:<br/>{<br/> "jql": "text ~ 'payment'...",<br/> "maxResults": 50,<br/> "fields": [<br/>  "summary", "status",<br/>  "assignee", "priority",<br/>  "issuetype", "created",<br/>  "updated", "description"<br/> ]<br/>}

    Client->>API: POST https://yourorg.atlassian.net/rest/api/3/search<br/>Headers:<br/> Authorization: Basic base64(email:token)<br/> Content-Type: application/json<br/>Body: {jql, maxResults, fields}

    Note over API: Step 6: JIRA processes query<br/>- Parse JQL<br/>- Search index<br/>- Filter by permissions<br/>- Return matching issues

    API-->>Client: HTTP 200 OK<br/>{<br/> "issues": [<br/>  {<br/>   "key": "PROJ-456",<br/>   "fields": {<br/>    "summary": "Checkout payment gateway timeout",<br/>    "description": "Users report failures...",<br/>    "status": {"name": "In Progress"},<br/>    "priority": {"name": "High"},<br/>    "created": "2025-11-15T10:30:00",<br/>    ...<br/>   }<br/>  },<br/>  {<br/>   "key": "PROJ-389",<br/>   "fields": {...}<br/>  },<br/>  ...<br/> ],<br/> "total": 12<br/>}

    Client-->>MCP: Return JiraIssue[]:<br/>[<br/> {id, key, fields: {summary, status, ...}},<br/> ...<br/>]

    Note over MCP: Step 7: Format response<br/>Convert to JSON string

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "{ issues: [...], total: 12 }"<br/> }]<br/>}

    Note over Claude: Step 8: AI Analysis<br/>- Parse all returned issues<br/>- Compare summaries semantically<br/>- Analyze descriptions<br/>- Check status (Open/In Progress)<br/>- Rank by similarity

    Note over Claude: Similarity Analysis:<br/>PROJ-456: HIGH (90%)<br/>- Both mention "payment" + "checkout"<br/>- Both about failures/timeout<br/>- Status: In Progress<br/><br/>PROJ-389: MEDIUM (65%)<br/>- Mentions checkout<br/>- Different root cause (UI vs payment)<br/><br/>PROJ-234: LOW (40%)<br/>- Only shares "payment" keyword<br/>- Different context (email)

    Claude-->>User: "I found 3 potentially similar tickets:<br/><br/>1. ⚠️ PROJ-456 (High Similarity - 90%)<br/>   Summary: Checkout payment gateway timeout<br/>   Status: In Progress<br/>   Created: Nov 15, 2025<br/>   Why similar: Both describe payment<br/>   processing failures at checkout.<br/>   Specific issue covers gateway timeouts.<br/><br/>2. PROJ-389 (Medium Similarity - 65%)<br/>   Summary: Users unable to complete purchase<br/>   Status: Open<br/>   Why similar: Related to checkout but<br/>   focuses on UI issues, not payment<br/>   processing.<br/><br/>3. PROJ-234 (Low Similarity - 40%)<br/>   Summary: Payment confirmation email not sending<br/>   Status: Closed<br/>   Why similar: Contains 'payment' but<br/>   different context (notifications).<br/><br/>💡 Recommendation: PROJ-456 appears to be<br/>the same issue. Consider adding your details<br/>there instead of creating a duplicate.<br/><br/>Would you like to see full details for PROJ-456?"

    User->>Claude: "Yes, show me PROJ-456 details"

    Note over Claude: New Intent: Get Issue Details<br/>Tool needed: get_issue

    Claude->>MCP: MCP Tool Call: get_issue<br/>{<br/> "issueKey": "PROJ-456"<br/>}

    MCP->>Client: jiraClient.getIssue("PROJ-456")

    Client->>API: GET /rest/api/3/issue/PROJ-456

    API-->>Client: HTTP 200 OK<br/>{full issue details}

    Client-->>MCP: Return JiraIssue object

    MCP-->>Claude: Tool result with all fields

    Claude-->>User: [Displays comprehensive issue details<br/>including all fields, comments, attachments]
```

**Key Points:**
- **Tool Used:** `search_issues` (primary), then `get_issue` (secondary)
- **JQL Construction:** Claude builds text search query from keywords
- **AI Intelligence:** Semantic similarity analysis happens in Claude, not MCP
- **Data Flow:** User → Claude → MCP → JiraClient → JIRA API → back

---

## 4. Detailed Flow: Volume Analysis

### User Query: "How many bugs were created last week?"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server
    participant Client as JiraClient
    participant API as JIRA REST API

    User->>Claude: "How many bugs were<br/>created last week?"

    Note over Claude: Step 1: Intent Recognition<br/>Type: Volume Analysis<br/>Time Range: "last week"<br/>Filter: Issue type = Bug

    Note over Claude: Step 2: Time Calculation<br/>Today: Dec 7, 2025<br/>"Last week" = Nov 30 - Dec 6<br/>Start: 2025-11-30<br/>End: 2025-12-06

    Note over Claude: Step 3: JQL Construction<br/>Components:<br/>- created >= 2025-11-30<br/>- created <= 2025-12-06<br/>- issuetype = Bug

    Claude->>MCP: MCP Tool Call: search_issues<br/>{<br/> "jql": "created >= 2025-11-30<br/>  AND created <= 2025-12-06<br/>  AND issuetype = Bug<br/>  ORDER BY created DESC",<br/> "maxResults": 100<br/>}

    Note over MCP: Step 4: Parse tool call<br/>Handler: switch (name)<br/>Case: "search_issues"

    MCP->>Client: jiraClient.searchIssues(jql, 100)

    Note over Client: Step 5: Build API request<br/>POST /rest/api/3/search

    Client->>API: POST /rest/api/3/search<br/>{<br/> "jql": "created >= 2025-11-30...",<br/> "maxResults": 100,<br/> "fields": [<br/>  "summary", "priority",<br/>  "status", "assignee",<br/>  "created", "components"<br/> ]<br/>}

    Note over API: Execute search:<br/>- Filter by date range<br/>- Filter by issue type<br/>- Sort by created DESC<br/>- Return up to 100 results

    API-->>Client: HTTP 200 OK<br/>{<br/> "issues": [<br/>  {<br/>   "key": "PROJ-890",<br/>   "fields": {<br/>    "summary": "Login page crashes on iOS",<br/>    "priority": {"name": "High"},<br/>    "status": {"name": "Open"},<br/>    "created": "2025-12-05T14:20:00"<br/>   }<br/>  },<br/>  {<br/>   "key": "PROJ-888",<br/>   "fields": {<br/>    "summary": "Search returns no results",<br/>    "priority": {"name": "Medium"},<br/>    "status": {"name": "In Progress"},<br/>    "created": "2025-12-04T09:15:00"<br/>   }<br/>  },<br/>  ... (16 more bugs)<br/> ],<br/> "total": 18<br/>}

    Client-->>MCP: Return array of 18 JiraIssue objects

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "[JSON with 18 bug objects]"<br/> }]<br/>}

    Note over Claude: Step 6: Data Analysis<br/>Total Count: 18 bugs<br/><br/>Aggregate by Priority:<br/>- High: 4 bugs (PROJ-890, ...)<br/>- Medium: 9 bugs (PROJ-888, ...)<br/>- Low: 5 bugs<br/><br/>Aggregate by Status:<br/>- Open: 12<br/>- In Progress: 4<br/>- Resolved: 2<br/><br/>Aggregate by Component:<br/>- Mobile App: 7 bugs<br/>- Web Dashboard: 6 bugs<br/>- API: 5 bugs<br/><br/>Time Distribution:<br/>- Nov 30: 2<br/>- Dec 1: 3<br/>- Dec 2: 1<br/>- Dec 3: 4<br/>- Dec 4: 3<br/>- Dec 5: 3<br/>- Dec 6: 2

    Note over Claude: Step 7: Trend Comparison<br/>Need to compare to previous week<br/>Construct new query for Nov 23-29

    Claude->>MCP: MCP Tool Call: search_issues<br/>{<br/> "jql": "created >= 2025-11-23<br/>  AND created <= 2025-11-29<br/>  AND issuetype = Bug",<br/> "maxResults": 100<br/>}

    MCP->>Client: jiraClient.searchIssues(jql, 100)
    Client->>API: POST /rest/api/3/search
    API-->>Client: HTTP 200 OK (13 bugs)
    Client-->>MCP: Return 13 bugs
    MCP-->>Claude: Tool result

    Note over Claude: Compare weeks:<br/>Last week: 18 bugs<br/>Previous week: 13 bugs<br/>Change: +5 bugs (+38%)

    Claude-->>User: "📊 Bug Volume: Last Week (Nov 30 - Dec 6)<br/><br/>Total Bugs Created: 18<br/><br/>🔴 Priority Breakdown:<br/>• High Priority: 4 bugs (22%)<br/>• Medium Priority: 9 bugs (50%)<br/>• Low Priority: 5 bugs (28%)<br/><br/>📈 Status Distribution:<br/>• Open: 12 bugs (67%)<br/>• In Progress: 4 bugs (22%)<br/>• Resolved: 2 bugs (11%)<br/><br/>🎯 Top Affected Areas:<br/>• Mobile App: 7 bugs<br/>• Web Dashboard: 6 bugs<br/>• API: 5 bugs<br/><br/>📉 Trend Analysis:<br/>Last week: 18 bugs<br/>Previous week: 13 bugs<br/>Change: +5 bugs (+38% increase)<br/><br/>⚠️ Notable: Bug creation increased by 38%,<br/>primarily in Mobile App component. Consider<br/>allocating additional QA resources.<br/><br/>Would you like to see the high priority bugs?"

    User->>Claude: "Yes, show me the high priority ones"

    Note over Claude: Filter already retrieved data<br/>No new MCP call needed<br/>Extract 4 high-priority bugs

    Claude-->>User: "🔴 High Priority Bugs (4 total):<br/><br/>1. PROJ-890 - Login page crashes on iOS<br/>   Status: Open<br/>   Created: Dec 5<br/>   Component: Mobile App<br/><br/>2. PROJ-885 - Payment processing timeout<br/>   Status: In Progress<br/>   Created: Dec 3<br/>   Component: API<br/><br/>3. PROJ-880 - Data loss on form submission<br/>   Status: Open<br/>   Created: Dec 2<br/>   Component: Web Dashboard<br/><br/>4. PROJ-875 - Security vulnerability in auth<br/>   Status: In Progress<br/>   Created: Nov 30<br/>   Component: API<br/><br/>Would you like details on any specific bug?"
```

**Key Points:**
- **Tool Used:** `search_issues` (called 2 times for comparison)
- **Time Parsing:** Claude converts "last week" to exact dates
- **JQL Construction:** Date range filters + issue type filter
- **Aggregation:** Claude performs all data aggregation and analysis
- **No Additional Tools:** Claude can answer follow-ups from cached data

---

## 5. Detailed Flow: Creating a New Ticket

### User Query: "Create a bug ticket for login page crash on Safari"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server
    participant Client as JiraClient
    participant API as JIRA REST API

    User->>Claude: "Create a bug ticket for<br/>login page crash on Safari"

    Note over Claude: Step 1: Intent Recognition<br/>Action: CREATE ISSUE<br/>Extract:<br/>- Issue Type: Bug<br/>- Summary: "Login page crash on Safari"<br/>- Missing: Project key

    Claude-->>User: "Which project should I create this in?<br/>Available projects: PROJ, WEB, MOBILE"

    Note over Claude: Calls get_projects first<br/>to show available options

    Claude->>MCP: MCP Tool Call: get_projects<br/>{}

    MCP->>Client: jiraClient.getProjects()

    Client->>API: GET /rest/api/3/project<br/>Headers:<br/> Authorization: Basic base64(email:token)

    API-->>Client: HTTP 200 OK<br/>[<br/> {"key": "PROJ", "name": "Main Project"},<br/> {"key": "WEB", "name": "Web Team"},<br/> {"key": "MOBILE", "name": "Mobile Team"}<br/>]

    Client-->>MCP: Return project array
    MCP-->>Claude: Tool result with projects

    User->>Claude: "WEB project"

    Note over Claude: Step 2: Prepare Issue Data<br/>- projectKey: "WEB"<br/>- summary: "Login page crash on Safari"<br/>- issueType: "Bug"<br/>- description: (auto-generated)<br/>- priority: (ask user or default)

    Claude-->>User: "Should this be High, Medium, or Low priority?"

    User->>Claude: "High priority"

    Note over Claude: Step 3: Create Issue<br/>All required fields collected

    Claude->>MCP: MCP Tool Call: create_issue<br/>{<br/> "projectKey": "WEB",<br/> "summary": "Login page crash on Safari",<br/> "issueType": "Bug",<br/> "description": "Users are experiencing crashes on the login page when using Safari browser.",<br/> "priority": "High"<br/>}

    Note over MCP: Step 4: Receive tool call<br/>Handler: case "create_issue"<br/>Extract all parameters

    MCP->>MCP: Extract params:<br/>projectKey = "WEB"<br/>summary = "Login page..."<br/>issueType = "Bug"<br/>description = "Users are..."<br/>priority = "High"

    MCP->>Client: jiraClient.createIssue({<br/> projectKey,<br/> summary,<br/> issueType,<br/> description,<br/> priority<br/>})

    Note over Client: Step 5: Format for JIRA API<br/>Description needs ADF format<br/>(Atlassian Document Format)

    Client->>Client: Build issue payload:<br/>{<br/> "fields": {<br/>  "project": {"key": "WEB"},<br/>  "summary": "Login page crash on Safari",<br/>  "issuetype": {"name": "Bug"},<br/>  "description": {<br/>   "type": "doc",<br/>   "version": 1,<br/>   "content": [{<br/>    "type": "paragraph",<br/>    "content": [{<br/>     "type": "text",<br/>     "text": "Users are experiencing..."<br/>    }]<br/>   }]<br/>  },<br/>  "priority": {"name": "High"}<br/> }<br/>}

    Client->>API: POST /rest/api/3/issue<br/>Headers:<br/> Authorization: Basic base64(email:token)<br/> Content-Type: application/json<br/>Body: {formatted issue data}

    Note over API: Step 6: JIRA processes request<br/>- Validates project exists<br/>- Validates issue type<br/>- Validates priority<br/>- Checks permissions<br/>- Generates issue key<br/>- Creates issue

    API-->>Client: HTTP 201 Created<br/>{<br/> "id": "10234",<br/> "key": "WEB-567",<br/> "self": "https://...atlassian.net/rest/api/3/issue/10234"<br/>}

    Note over Client: Step 7: Fetch full issue details<br/>API returns minimal data<br/>Need to call GET to get full details

    Client->>API: GET /rest/api/3/issue/WEB-567

    API-->>Client: HTTP 200 OK<br/>{full issue object}

    Client-->>MCP: Return complete JiraIssue object

    Note over MCP: Step 8: Format response

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "{<br/>   'key': 'WEB-567',<br/>   'fields': {<br/>    'summary': 'Login page crash on Safari',<br/>    'status': {'name': 'Open'},<br/>    'priority': {'name': 'High'},<br/>    'created': '2025-12-07T10:30:00',<br/>    ...<br/>   }<br/>  }"<br/> }]<br/>}

    Claude-->>User: "✅ Bug ticket created successfully!<br/><br/>🎫 WEB-567: Login page crash on Safari<br/>📊 Status: Open<br/>🔴 Priority: High<br/>📅 Created: Dec 7, 2025 10:30 AM<br/><br/>🔗 View in JIRA:<br/>https://yourorg.atlassian.net/browse/WEB-567<br/><br/>Would you like to add more details or<br/>assign it to someone?"

    User->>Claude: "Assign it to john@company.com"

    Note over Claude: New action: Update issue<br/>Tool needed: update_issue<br/>Need assignee ID, not email

    Claude-->>User: "I need the user ID for assignment.<br/>Let me search for john@company.com's ID first."

    Note over Claude: In a real implementation,<br/>you'd add a get_users tool<br/>For now, assuming we have the ID

    Claude->>MCP: MCP Tool Call: update_issue<br/>{<br/> "issueKey": "WEB-567",<br/> "assignee": "557058:f8e8f8e8-1234-5678"<br/>}

    MCP->>Client: jiraClient.updateIssue(<br/> "WEB-567",<br/> {assignee: "557058:..."})<br/>)

    Client->>API: PUT /rest/api/3/issue/WEB-567<br/>{<br/> "fields": {<br/>  "assignee": {"id": "557058:..."}<br/> }<br/>}

    API-->>Client: HTTP 204 No Content

    Client-->>MCP: void (success)

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "Issue WEB-567 updated successfully"<br/> }]<br/>}

    Claude-->>User: "✅ Assigned WEB-567 to John Smith<br/>(john@company.com)"
```

**Key Points:**
- **Tools Used:** `get_projects` → `create_issue` → `update_issue`
- **Multi-step Process:** Claude orchestrates multiple tool calls
- **Data Transformation:** Plain text → ADF format for JIRA
- **Conversational:** Claude asks for missing required fields
- **Return Value:** Create returns the new issue key for reference

---

## 6. Detailed Flow: Transitioning Issue Status

### User Query: "Move WEB-567 to In Progress"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server
    participant Client as JiraClient
    participant API as JIRA REST API

    User->>Claude: "Move WEB-567 to In Progress"

    Note over Claude: Step 1: Intent Recognition<br/>Action: TRANSITION ISSUE<br/>Issue Key: WEB-567<br/>Target Status: "In Progress"

    Note over Claude: Step 2: Get Available Transitions<br/>JIRA uses transition IDs, not status names<br/>Need to find ID for "In Progress" transition

    Claude->>MCP: MCP Tool Call: get_transitions<br/>{<br/> "issueKey": "WEB-567"<br/>}

    Note over MCP: Handler: case "get_transitions"

    MCP->>Client: jiraClient.getTransitions("WEB-567")

    Client->>API: GET /rest/api/3/issue/WEB-567/transitions

    Note over API: Returns transitions based on:<br/>- Current issue status<br/>- Workflow configuration<br/>- User permissions

    API-->>Client: HTTP 200 OK<br/>{<br/> "transitions": [<br/>  {<br/>   "id": "11",<br/>   "name": "In Progress",<br/>   "to": {<br/>    "id": "3",<br/>    "name": "In Progress"<br/>   }<br/>  },<br/>  {<br/>   "id": "21",<br/>   "name": "Done",<br/>   "to": {<br/>    "id": "4",<br/>    "name": "Done"<br/>   }<br/>  },<br/>  {<br/>   "id": "31",<br/>   "name": "Blocked",<br/>   "to": {<br/>    "id": "5",<br/>    "name": "Blocked"<br/>   }<br/>  }<br/> ]<br/>}

    Client-->>MCP: Return transitions array

    MCP-->>Claude: Tool Result:<br/>[Available transitions with IDs]

    Note over Claude: Step 3: Match Target Status<br/>User wants: "In Progress"<br/>Available transitions:<br/>- ID "11": In Progress ✓<br/>- ID "21": Done<br/>- ID "31": Blocked<br/><br/>Selected: Transition ID "11"

    Claude->>MCP: MCP Tool Call: transition_issue<br/>{<br/> "issueKey": "WEB-567",<br/> "transitionId": "11"<br/>}

    Note over MCP: Handler: case "transition_issue"

    MCP->>Client: jiraClient.transitionIssue(<br/> "WEB-567",<br/> "11"<br/>)

    Client->>Client: Build transition payload:<br/>{<br/> "transition": {<br/>  "id": "11"<br/> }<br/>}

    Client->>API: POST /rest/api/3/issue/WEB-567/transitions<br/>Body: {<br/> "transition": {"id": "11"}<br/>}

    Note over API: Execute transition:<br/>- Validate transition is available<br/>- Check user permissions<br/>- Update issue status<br/>- Trigger any workflow post-functions

    API-->>Client: HTTP 204 No Content

    Client-->>MCP: void (success)

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "Issue WEB-567 transitioned successfully"<br/> }]<br/>}

    Claude-->>User: "✅ WEB-567 moved to In Progress<br/><br/>Current status: In Progress<br/>Updated: Dec 7, 2025 10:35 AM"

    Note over Claude: Optional: Could also call<br/>get_issue to show full<br/>updated details
```

**Key Points:**
- **Tools Used:** `get_transitions` (required) → `transition_issue`
- **Two-step Process:** Must get transition IDs first (JIRA requirement)
- **Status Name → ID Mapping:** Claude matches user's status name to transition ID
- **Workflow Aware:** Only shows transitions allowed by workflow
- **Permission Checked:** API validates user can perform transition

---

## 7. Detailed Flow: Searching for Tickets

### User Query: "Show me all open bugs assigned to me in the WEB project"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server
    participant Client as JiraClient
    participant API as JIRA REST API

    User->>Claude: "Show me all open bugs<br/>assigned to me in the WEB project"

    Note over Claude: Step 1: Parse Search Criteria<br/>- Project: WEB<br/>- Issue Type: Bug<br/>- Status: Open<br/>- Assignee: currentUser()

    Note over Claude: Step 2: Build JQL Query<br/>Construct query string

    Note over Claude: JQL Components:<br/>project = WEB<br/>AND issuetype = Bug<br/>AND status = Open<br/>AND assignee = currentUser()

    Claude->>MCP: MCP Tool Call: search_issues<br/>{<br/> "jql": "project = WEB AND issuetype = Bug<br/>  AND status = Open AND assignee = currentUser()<br/>  ORDER BY priority DESC, created DESC",<br/> "maxResults": 50<br/>}

    MCP->>Client: jiraClient.searchIssues(jql, 50)

    Client->>API: POST /rest/api/3/search<br/>{<br/> "jql": "project = WEB...",<br/> "maxResults": 50,<br/> "fields": [<br/>  "summary", "status", "priority",<br/>  "created", "updated", "assignee"<br/> ]<br/>}

    Note over API: Execute JQL query:<br/>- currentUser() resolves to<br/>  authenticated user<br/>- Filter by all criteria<br/>- Sort by priority DESC,<br/>  then created DESC

    API-->>Client: HTTP 200 OK<br/>{<br/> "issues": [<br/>  {<br/>   "key": "WEB-567",<br/>   "fields": {<br/>    "summary": "Login page crash on Safari",<br/>    "status": {"name": "Open"},<br/>    "priority": {"name": "High"},<br/>    "created": "2025-12-07T10:30:00"<br/>   }<br/>  },<br/>  {<br/>   "key": "WEB-552",<br/>   "fields": {<br/>    "summary": "Search filter not working",<br/>    "status": {"name": "Open"},<br/>    "priority": {"name": "Medium"},<br/>    "created": "2025-12-05T14:20:00"<br/>   }<br/>  },<br/>  {<br/>   "key": "WEB-548",<br/>   "fields": {<br/>    "summary": "Typo in footer text",<br/>    "status": {"name": "Open"},<br/>    "priority": {"name": "Low"},<br/>    "created": "2025-12-04T09:15:00"<br/>   }<br/>  }<br/> ],<br/> "total": 3<br/>}

    Client-->>MCP: Return 3 JiraIssue objects

    MCP-->>Claude: Tool Result with 3 bugs

    Note over Claude: Step 3: Format Results<br/>Group by priority<br/>Add visual indicators

    Claude-->>User: "📋 Your Open Bugs in WEB Project (3 total)<br/><br/>🔴 High Priority (1)<br/>• WEB-567 - Login page crash on Safari<br/>  Created: Dec 7, 2025<br/><br/>🟡 Medium Priority (1)<br/>• WEB-552 - Search filter not working<br/>  Created: Dec 5, 2025<br/><br/>🟢 Low Priority (1)<br/>• WEB-548 - Typo in footer text<br/>  Created: Dec 4, 2025<br/><br/>Would you like details on any of these?"

    User->>Claude: "Show me WEB-567"

    Claude->>MCP: MCP Tool Call: get_issue<br/>{"issueKey": "WEB-567"}

    MCP->>Client: jiraClient.getIssue("WEB-567")
    Client->>API: GET /rest/api/3/issue/WEB-567
    API-->>Client: Full issue data
    Client-->>MCP: JiraIssue object
    MCP-->>Claude: Tool result

    Claude-->>User: [Full issue details including<br/>description, comments, attachments,<br/>linked issues, etc.]
```

**Key Points:**
- **Tool Used:** `search_issues` → `get_issue` (follow-up)
- **JQL Expertise:** Claude translates natural language to JQL
- **Built-in Functions:** Uses `currentUser()` for authenticated user
- **Sorting:** Intelligent default sorting (priority DESC, created DESC)
- **Result Formatting:** Claude groups and formats for readability

---

## 8. Detailed Flow: Adding Comments

### User Query: "Add a comment to WEB-567 saying 'Fixed in Safari 17.2'"

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Claude as Claude Desktop
    participant MCP as MCP Server
    participant Client as JiraClient
    participant API as JIRA REST API

    User->>Claude: "Add a comment to WEB-567<br/>saying 'Fixed in Safari 17.2'"

    Note over Claude: Step 1: Intent Recognition<br/>Action: ADD COMMENT<br/>Issue Key: WEB-567<br/>Comment Text: "Fixed in Safari 17.2"

    Claude->>MCP: MCP Tool Call: add_comment<br/>{<br/> "issueKey": "WEB-567",<br/> "comment": "Fixed in Safari 17.2"<br/>}

    Note over MCP: Handler: case "add_comment"

    MCP->>Client: jiraClient.addComment(<br/> "WEB-567",<br/> "Fixed in Safari 17.2"<br/>)

    Note over Client: Format comment body<br/>Must use ADF format

    Client->>Client: Build comment payload:<br/>{<br/> "body": {<br/>  "type": "doc",<br/>  "version": 1,<br/>  "content": [<br/>   {<br/>    "type": "paragraph",<br/>    "content": [<br/>     {<br/>      "type": "text",<br/>      "text": "Fixed in Safari 17.2"<br/>     }<br/>    ]<br/>   }<br/>  ]<br/> }<br/>}

    Client->>API: POST /rest/api/3/issue/WEB-567/comment<br/>Body: {formatted comment}

    Note over API: Create comment:<br/>- Validate issue exists<br/>- Check user permissions<br/>- Save comment<br/>- Update issue updated timestamp<br/>- Send notifications

    API-->>Client: HTTP 201 Created<br/>{<br/> "id": "10150",<br/> "author": {<br/>  "displayName": "You",<br/>  "emailAddress": "you@company.com"<br/> },<br/> "body": {...},<br/> "created": "2025-12-07T10:40:00"<br/>}

    Client-->>MCP: void (success)

    MCP-->>Claude: Tool Result:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "Comment added to WEB-567"<br/> }]<br/>}

    Claude-->>User: "✅ Comment added to WEB-567<br/><br/>💬 'Fixed in Safari 17.2'<br/>🕐 Posted: Dec 7, 2025 10:40 AM<br/><br/>Watchers and assignees have been notified."
```

**Key Points:**
- **Tool Used:** `add_comment` (single call)
- **ADF Format:** Plain text converted to Atlassian Document Format
- **Notifications:** JIRA automatically notifies watchers
- **Author:** Uses authenticated user as comment author
- **Simple Operation:** One-step process, no lookup needed

---

## 9. Complete Tool Reference Matrix

| Tool Name | Purpose | Input Parameters | API Endpoint | HTTP Method | Return Type | Common Use Cases |
|-----------|---------|------------------|--------------|-------------|-------------|------------------|
| **search_issues** | Search JIRA with JQL | • `jql` (string, required)<br/>• `maxResults` (number, optional, default: 50) | `/rest/api/3/search` | POST | Array of JiraIssue objects | • Duplicate detection<br/>• Volume analysis<br/>• Finding tickets by criteria<br/>• Custom searches |
| **get_issue** | Get single issue details | • `issueKey` (string, required)<br/>Example: "PROJ-123" | `/rest/api/3/issue/{issueKey}` | GET | Single JiraIssue object | • View ticket details<br/>• Follow-up after search<br/>• Verify issue status |
| **create_issue** | Create new ticket | • `projectKey` (string, required)<br/>• `summary` (string, required)<br/>• `issueType` (string, required)<br/>• `description` (string, optional)<br/>• `priority` (string, optional)<br/>• `assignee` (string, optional) | `/rest/api/3/issue` | POST | Created JiraIssue object | • Report new bugs<br/>• Create feature requests<br/>• Add tasks |
| **update_issue** | Modify existing ticket | • `issueKey` (string, required)<br/>• `summary` (string, optional)<br/>• `description` (string, optional)<br/>• `priority` (string, optional)<br/>• `assignee` (string, optional) | `/rest/api/3/issue/{issueKey}` | PUT | void (success) | • Change priority<br/>• Update description<br/>• Reassign tickets<br/>• Edit summary |
| **get_transitions** | Get available status changes | • `issueKey` (string, required) | `/rest/api/3/issue/{issueKey}/transitions` | GET | Array of transition objects | • Required before transitioning<br/>• Check workflow options<br/>• Validate permissions |
| **transition_issue** | Change issue status | • `issueKey` (string, required)<br/>• `transitionId` (string, required) | `/rest/api/3/issue/{issueKey}/transitions` | POST | void (success) | • Move to In Progress<br/>• Mark as Done<br/>• Change to any workflow status |
| **add_comment** | Add comment to issue | • `issueKey` (string, required)<br/>• `comment` (string, required) | `/rest/api/3/issue/{issueKey}/comment` | POST | void (success) | • Add updates<br/>• Document fixes<br/>• Communicate with team |
| **get_projects** | List all accessible projects | None | `/rest/api/3/project` | GET | Array of project objects | • Discover available projects<br/>• Select project for new issue<br/>• Scope searches |

---

## 10. Data Transformation Through Layers

```mermaid
flowchart LR
    subgraph User_Layer["👤 User Layer"]
        NL[Natural Language:<br/>'How many bugs<br/>were created<br/>last week?']
    end

    subgraph Claude_Layer["🤖 Claude Intelligence Layer"]
        Intent[Intent Recognition:<br/>Volume Analysis]
        Parse[Time Parsing:<br/>'last week' → dates]
        JQL[JQL Construction:<br/>'created >= DATE AND<br/>created <= DATE AND<br/>issuetype = Bug']
        ToolCall[MCP Tool Call:<br/>search_issues jql, maxResults]
    end

    subgraph MCP_Layer["📦 MCP Server Layer"]
        Receive[Receive Tool Call]
        Extract[Extract Parameters]
        Route[Route to Handler]
        CallClient[Call JiraClient Method]
    end

    subgraph Client_Layer["🔧 JIRA Client Layer"]
        Format[Format API Request]
        Auth[Add Authentication]
        BuildBody[Build Request Body]
        HTTP[HTTP Request]
    end

    subgraph API_Layer["☁️ JIRA API Layer"]
        Validate[Validate Credentials]
        Execute[Execute JQL Query]
        Filter[Filter by Permissions]
        Return[Return JSON Response]
    end

    subgraph Response_Flow["⬅️ Response Flow"]
        Parse_JSON[Parse JSON]
        Map[Map to TypeScript Types]
        Stringify[Stringify for MCP]
        AI_Analysis[AI Analysis & Aggregation]
        Format_Response[Format for User]
    end

    NL --> Intent --> Parse --> JQL --> ToolCall
    ToolCall --> Receive --> Extract --> Route --> CallClient
    CallClient --> Format --> Auth --> BuildBody --> HTTP
    HTTP --> Validate --> Execute --> Filter --> Return
    Return --> Parse_JSON --> Map --> Stringify --> AI_Analysis --> Format_Response

    Format_Response -.->|Display| NL

    style User_Layer fill:#FFE4E1
    style Claude_Layer fill:#E6E6FA
    style MCP_Layer fill:#E0F7FA
    style Client_Layer fill:#E8F5E9
    style API_Layer fill:#FFF9C4
    style Response_Flow fill:#F3E5F5
```

---

## 11. Authentication Flow Detail

```mermaid
flowchart TD
    Start([User sets up MCP]) --> Config[Add to claude_desktop_config.json:<br/>{<br/> 'env': {<br/>  'JIRA_BASE_URL': '...',<br/>  'JIRA_EMAIL': '...',<br/>  'JIRA_API_TOKEN': '...'<br/> }<br/>}]

    Config --> Restart[Restart Claude Desktop]

    Restart --> Launch[Claude Desktop launches MCP server:<br/>node build/index.js]

    Launch --> ReadEnv[index.ts reads env variables:<br/>const JIRA_BASE_URL = process.env.JIRA_BASE_URL<br/>const JIRA_EMAIL = process.env.JIRA_EMAIL<br/>const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN]

    ReadEnv --> CreateClient[Create JiraClient with credentials:<br/>new JiraClient<br/> baseUrl<br/> email<br/> apiToken<br/>]

    CreateClient --> AxiosSetup[Axios client configured with:<br/>baseURL: baseUrl + '/rest/api/3'<br/>auth: {<br/> username: email,<br/> password: apiToken<br/>}<br/>headers: {<br/> Accept: 'application/json',<br/> Content-Type: 'application/json'<br/>}]

    AxiosSetup --> Ready[MCP Server Ready]

    Ready --> UserQuery[User asks question]

    UserQuery --> ToolExec[Tool executed]

    ToolExec --> HTTPReq[HTTP request to JIRA]

    HTTPReq --> AuthHeader[Authorization header added automatically:<br/>Authorization: Basic base64email:token]

    AuthHeader --> JiraReceive[JIRA receives request]

    JiraReceive --> JiraValidate{JIRA validates<br/>credentials}

    JiraValidate -->|Valid| Success[✅ Process request<br/>Return data]
    JiraValidate -->|Invalid| Fail[❌ Return 401 Unauthorized]

    Fail --> ErrorUser[User sees:<br/>'Authentication failed.<br/>Check your API token.']

    Success --> DataUser[User sees data]

    style Config fill:#FFE4B5
    style AuthHeader fill:#98FB98
    style Success fill:#90EE90
    style Fail fill:#FF6B6B
```

---

## 12. Error Handling Scenarios

### Scenario 1: Network Error (JIRA Unreachable)

```mermaid
sequenceDiagram
    participant User
    participant Claude
    participant MCP
    participant Client
    participant Network

    User->>Claude: "Search for bugs"
    Claude->>MCP: search_issues(...)
    MCP->>Client: searchIssues(...)
    Client->>Network: POST https://jira.atlassian.net/...

    Note over Network: Network timeout<br/>or DNS failure

    Network-->>Client: ECONNREFUSED / ETIMEDOUT
    Client-->>MCP: throw new Error("Network error")

    Note over MCP: Catch block in index.ts:<br/>catch (error) {<br/> const errorMessage = error.message<br/> return {<br/>  content: [{<br/>   type: 'text',<br/>   text: `Error: ${errorMessage}`<br/>  }],<br/>  isError: true<br/> }<br/>}

    MCP-->>Claude: Error response with isError: true
    Claude-->>User: "I encountered a network error trying<br/>to reach JIRA. Please check:<br/>1. Your internet connection<br/>2. JIRA_BASE_URL is correct<br/>3. JIRA instance is accessible"
```

### Scenario 2: Invalid API Token (401 Unauthorized)

```mermaid
sequenceDiagram
    participant User
    participant Claude
    participant MCP
    participant Client
    participant JIRA

    User->>Claude: "Get issue PROJ-123"
    Claude->>MCP: get_issue("PROJ-123")
    MCP->>Client: getIssue("PROJ-123")
    Client->>JIRA: GET /rest/api/3/issue/PROJ-123<br/>Authorization: Basic [token]

    Note over JIRA: Token is invalid<br/>or expired

    JIRA-->>Client: HTTP 401 Unauthorized<br/>{<br/> "errorMessages": [<br/>  "Basic authentication with<br/>  passwords is deprecated."<br/> ]<br/>}

    Client-->>MCP: throw Error("401: Unauthorized")
    MCP-->>Claude: Error: 401: Unauthorized
    Claude-->>User: "🔒 Authentication Failed<br/><br/>Your JIRA API token appears to be invalid<br/>or expired. Please:<br/><br/>1. Generate a new API token:<br/>   https://id.atlassian.com/manage-profile/security/api-tokens<br/>2. Update your Claude Desktop config<br/>3. Restart Claude Desktop"
```

### Scenario 3: Issue Not Found (404)

```mermaid
sequenceDiagram
    participant User
    participant Claude
    participant MCP
    participant JIRA

    User->>Claude: "Show me FAKE-999"
    Claude->>MCP: get_issue("FAKE-999")
    MCP->>JIRA: GET /rest/api/3/issue/FAKE-999

    Note over JIRA: Issue doesn't exist

    JIRA-->>MCP: HTTP 404 Not Found
    MCP-->>Claude: Error: 404: Not Found
    Claude-->>User: "❌ Issue FAKE-999 not found.<br/><br/>This could mean:<br/>• The issue doesn't exist<br/>• You don't have permission to view it<br/>• The issue key is misspelled<br/><br/>Would you like to search for similar issues?"
```

---

## 13. Complete Example: End-to-End Duplicate Detection

This diagram shows EVERY step from user question to final answer:

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 User
    participant CD as 🤖 Claude Desktop
    participant M as 📦 MCP Server
    participant J as 🔧 JiraClient
    participant API as ☁️ JIRA API

    rect rgb(255, 228, 225)
    Note over U,CD: 🎯 USER INPUT PHASE
    U->>CD: Types: "Are there any existing tickets<br/>about login page timeouts?"
    end

    rect rgb(230, 230, 250)
    Note over CD: 🧠 CLAUDE INTELLIGENCE PHASE
    Note over CD: 1. Analyze intent → Duplicate Detection
    Note over CD: 2. Extract keywords:<br/>   - "login"<br/>   - "page"<br/>   - "timeout"
    Note over CD: 3. Determine search strategy:<br/>   Use text search across all fields
    Note over CD: 4. Construct JQL:<br/>   text ~ "login" AND<br/>   text ~ "timeout"
    Note over CD: 5. Select tool: search_issues
    end

    rect rgb(224, 247, 250)
    Note over CD,M: 📡 MCP PROTOCOL PHASE
    CD->>M: MCP Request:<br/>{<br/> "method": "tools/call",<br/> "params": {<br/>  "name": "search_issues",<br/>  "arguments": {<br/>   "jql": "text ~ 'login' AND text ~ 'timeout'",<br/>   "maxResults": 50<br/>  }<br/> }<br/>}

    Note over M: 6. Parse MCP request
    Note over M: 7. Validate tool name
    Note over M: 8. Extract arguments
    Note over M: 9. Route to handler:<br/>   switch(name) → case "search_issues"
    end

    rect rgb(232, 245, 233)
    Note over M,J: 🔧 CLIENT LAYER PHASE
    M->>J: jiraClient.searchIssues(<br/> "text ~ 'login' AND text ~ 'timeout'",<br/> 50<br/>)

    Note over J: 10. Prepare API call
    Note over J: 11. Build request body:<br/>    {<br/>     "jql": "...",<br/>     "maxResults": 50,<br/>     "fields": [...]<br/>    }
    Note over J: 12. Add authentication<br/>    auth: {<br/>     username: email,<br/>     password: apiToken<br/>    }
    end

    rect rgb(255, 249, 196)
    Note over J,API: ☁️ JIRA API PHASE
    J->>API: POST https://yourorg.atlassian.net/rest/api/3/search<br/>Headers:<br/> Authorization: Basic base64(email:token)<br/> Content-Type: application/json<br/>Body:<br/> {"jql": "text ~ 'login' AND text ~ 'timeout'", ...}

    Note over API: 13. Authenticate request
    Note over API: 14. Parse JQL query
    Note over API: 15. Execute search in database
    Note over API: 16. Filter by user permissions
    Note over API: 17. Format results

    API-->>J: HTTP 200 OK<br/>{<br/> "issues": [<br/>  {<br/>   "key": "WEB-456",<br/>   "fields": {<br/>    "summary": "Login timeout on mobile",<br/>    "description": "Users experiencing...",<br/>    "status": {"name": "In Progress"},<br/>    "priority": {"name": "High"},<br/>    "created": "2025-12-01"<br/>   }<br/>  },<br/>  {<br/>   "key": "WEB-423",<br/>   "fields": {<br/>    "summary": "Session timeout too short",<br/>    ...<br/>   }<br/>  },<br/>  {<br/>   "key": "WEB-401",<br/>   "fields": {<br/>    "summary": "Login page slow to load",<br/>    ...<br/>   }<br/>  }<br/> ],<br/> "total": 3<br/>}
    end

    rect rgb(232, 245, 233)
    Note over J,M: ⬅️ RESPONSE UP THROUGH CLIENT
    J-->>M: Return JiraIssue[]:<br/>[<br/> {key: "WEB-456", fields: {...}},<br/> {key: "WEB-423", fields: {...}},<br/> {key: "WEB-401", fields: {...}}<br/>]

    Note over M: 18. Receive issue array
    Note over M: 19. Convert to JSON string
    end

    rect rgb(224, 247, 250)
    Note over M,CD: 📡 MCP RESPONSE PHASE
    M-->>CD: MCP Response:<br/>{<br/> "content": [{<br/>  "type": "text",<br/>  "text": "[JSON string with 3 issues]"<br/> }]<br/>}
    end

    rect rgb(230, 230, 250)
    Note over CD: 🧠 CLAUDE ANALYSIS PHASE
    Note over CD: 20. Parse returned issues
    Note over CD: 21. Semantic similarity analysis:<br/><br/>    WEB-456:<br/>    - Summary: "Login timeout on mobile"<br/>    - Match: login ✓ timeout ✓<br/>    - Similarity: 95% (VERY HIGH)<br/><br/>    WEB-423:<br/>    - Summary: "Session timeout too short"<br/>    - Match: timeout ✓, login ✗<br/>    - Similarity: 60% (MEDIUM)<br/><br/>    WEB-401:<br/>    - Summary: "Login page slow to load"<br/>    - Match: login ✓, timeout ✗<br/>    - Similarity: 45% (LOW)

    Note over CD: 22. Rank by similarity
    Note over CD: 23. Check status (prefer open issues)
    Note over CD: 24. Format user-friendly response
    end

    rect rgb(255, 228, 225)
    Note over CD,U: 📝 USER RESPONSE PHASE
    CD-->>U: "✅ I found 3 similar tickets about login<br/>and timeouts:<br/><br/>1. 🔴 WEB-456 - Login timeout on mobile<br/>   Similarity: Very High (95%)<br/>   Status: In Progress<br/>   Priority: High<br/>   Created: Dec 1, 2025<br/>   <br/>   💡 Why it matches: This ticket directly<br/>   addresses login timeout issues. Same<br/>   keywords and context as your query.<br/>   <br/>2. 🟡 WEB-423 - Session timeout too short<br/>   Similarity: Medium (60%)<br/>   Status: Open<br/>   Priority: Medium<br/>   <br/>   💡 Why it matches: Related to timeouts<br/>   but focuses on session duration, not<br/>   login specifically.<br/><br/>3. ⚪ WEB-401 - Login page slow to load<br/>   Similarity: Low (45%)<br/>   Status: Resolved<br/>   Priority: Low<br/>   <br/>   💡 Why it matches: Mentions login page<br/>   but about performance, not timeouts.<br/><br/>🎯 Recommendation: WEB-456 is very likely<br/>the same issue you're asking about. I<br/>recommend adding your details as a comment<br/>there instead of creating a new ticket.<br/><br/>Would you like to:<br/>a) See full details for WEB-456<br/>b) Add a comment to WEB-456<br/>c) Create a new ticket anyway"
    end

    rect rgb(255, 228, 225)
    U->>CD: "Show me full details for WEB-456"
    end

    rect rgb(224, 247, 250)
    CD->>M: get_issue({"issueKey": "WEB-456"})
    M->>J: getIssue("WEB-456")
    J->>API: GET /rest/api/3/issue/WEB-456
    API-->>J: Full issue JSON
    J-->>M: JiraIssue object
    M-->>CD: Tool result
    CD-->>U: [Displays complete issue with<br/>description, comments, attachments]
    end
```

---

## Summary

### What Happens When a User Asks a Question

1. **User Input:** Natural language question in Claude Desktop
2. **Claude Analysis:** Intent detection, keyword extraction, JQL construction
3. **Tool Selection:** Claude chooses appropriate MCP tool
4. **MCP Protocol:** Tool call sent to MCP server via stdio
5. **Request Routing:** MCP server routes to correct handler
6. **Client Layer:** JiraClient formats API request with auth
7. **API Call:** HTTPS request to JIRA REST API
8. **JIRA Processing:** Query execution, permission filtering
9. **Response:** JSON data flows back up the chain
10. **AI Analysis:** Claude analyzes, aggregates, ranks results
11. **User Response:** Natural language answer with insights

### Key Architectural Principles

- **Separation of Concerns:** Each layer has clear responsibility
- **Natural Language Interface:** Users don't need JQL knowledge
- **AI Intelligence:** Claude provides semantic analysis, not just keyword matching
- **Type Safety:** TypeScript throughout for reliability
- **Secure Auth:** API tokens via environment variables
- **Error Handling:** Graceful degradation with helpful error messages
- **Conversational:** Multi-turn interactions for complex workflows

### Data Transformations

```
Natural Language
    ↓
Intent + Keywords
    ↓
JQL Query
    ↓
MCP Tool Call
    ↓
HTTP Request
    ↓
JIRA JSON
    ↓
TypeScript Types
    ↓
AI Analysis
    ↓
Formatted Response
    ↓
User-Friendly Answer
```

This architecture enables powerful JIRA interactions through simple conversations!
