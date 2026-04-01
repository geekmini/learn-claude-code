export const diagrams: Record<number, string> = {
  1: `flowchart TD
    Entry["CLI Entry (cli.tsx)"]
    Entry --> Init["init() — config, env, telemetry"]
    Init --> Commander["Commander — parse args"]
    Commander --> REPL["REPL.tsx (React + Ink)"]

    REPL --> Input["PromptInput — user types"]
    Input --> Query["query() — async generator"]
    Query --> API["Anthropic API (streaming)"]
    API --> Stream["Stream Response"]
    Stream --> Check{"tool_use blocks?"}
    Check -->|Yes| Exec["Execute Tools"]
    Exec --> Query
    Check -->|No| Input

    style Entry fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style REPL fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style API fill:#3b1f2b,stroke:#dc2626,color:#fca5a5
    style Exec fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  2: `flowchart TD
    subgraph Interface ["Tool Interface (Tool.ts)"]
        I1["name: string"]
        I2["inputSchema: ZodSchema"]
        I3["description(): string"]
        I4["call(input, ctx): ToolResult"]
        I5["isConcurrencySafe(): boolean"]
        I6["isReadOnly(): boolean"]
        I7["checkPermissions(): PermResult"]
    end

    Interface -->|"buildTool() fills defaults"| Registry

    subgraph Registry ["Tool Registry (tools.ts)"]
        R1["getAllBaseTools() → 45+ tools"]
        R2["getTools(perms) → filtered"]
        R3["assembleToolPool(+MCP) → final"]
    end

    Registry --> Pipeline

    subgraph Pipeline ["Execution Pipeline"]
        P1["1. Validate input (Zod)"]
        P2["2. Check permissions"]
        P3["3. Run pre-tool hooks"]
        P4["4. Execute tool.call()"]
        P5["5. Run post-tool hooks"]
        P6["6. Handle result"]
        P1 --> P2 --> P3 --> P4 --> P5 --> P6
    end

    style Interface fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Registry fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Pipeline fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  3: `flowchart TD
    subgraph Static ["STATIC (cached globally)"]
        Intro["getIntroSection()"]
        System["getSystemSection()"]
        Tasks["getDoingTasksSection()"]
        Tools["getUsingYourToolsSection()"]
        Style["getToneAndStyleSection()"]
    end

    subgraph Dynamic ["DYNAMIC (per-session)"]
        User["getUserContext() — CLAUDE.md"]
        Sys["getSystemContext() — git, date"]
        MCP["MCP instructions"]
        Mem["Memory (memdir/)"]
    end

    Static --> Boundary["__CACHE_BOUNDARY__"]
    Boundary --> Dynamic

    subgraph Discovery ["CLAUDE.md Discovery"]
        D1["/etc/claude-code/CLAUDE.md (managed)"]
        D2["~/.claude/CLAUDE.md (user)"]
        D3["project/CLAUDE.md (project)"]
        D4[".claude/rules/*.md"]
        D5["CLAUDE.md.local (local)"]
    end

    Discovery -.->|"loaded into"| User

    subgraph MemDir ["Persistent Memory (~/.claude/memdir/)"]
        M1["auto/ — session summaries"]
        M2["archive/ — old memories"]
    end

    MemDir -.->|"loaded into"| Mem

    style Static fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Dynamic fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Boundary fill:#3b1f2b,stroke:#dc2626,color:#fca5a5
    style Discovery fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style MemDir fill:#1e3a5f,stroke:#2563eb,color:#93c5fd`,

  4: `flowchart TD
    User["User Request"]
    User --> Plan{"Complex task?"}
    Plan -->|Yes| Enter["EnterPlanMode"]
    Enter --> Todo["TodoWrite — list steps"]
    Todo --> Review["User reviews plan"]
    Review --> Exit["ExitPlanMode"]
    Exit --> Execute["Execute steps"]
    Plan -->|No| Execute

    Execute --> Loop["Agent Loop"]
    Loop --> Check{"Next step?"}
    Check -->|Yes| Tool["Execute Tool"]
    Tool --> Update["Update TodoWrite"]
    Update --> Check
    Check -->|No| Done["Complete"]

    style Enter fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Todo fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Execute fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Done fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  5: `flowchart TD
    Parent["Parent Agent (Coordinator)"]
    Parent -->|"AgentTool.call()"| Spawn["Spawn Subagent"]

    Spawn --> Context["Create Isolated Context"]

    subgraph Context ["Context Isolation"]
        C1["Frozen parent state"]
        C2["Cloned file cache (LRU)"]
        C3["Narrowed tool pool"]
        C4["Own abort controller"]
        C5["Own message history"]
    end

    Context --> Query["Subagent query() loop"]
    Query --> Tools["Execute tools"]
    Tools --> Query
    Query --> Result["Return result"]
    Result -->|"task-notification XML"| Parent

    style Parent fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Context fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Query fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Result fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  6: `flowchart TD
    User["User: /commit"]
    User --> Skill["SkillTool.call()"]
    Skill --> Lookup["Look up skill by name"]
    Lookup --> Found{"Skill found?"}
    Found -->|Yes| Inject["Inject skill prompt"]
    Found -->|No| Error["Error: unknown skill"]

    Inject --> Execute["Execute as tool result"]

    subgraph Skills ["70+ Slash Commands"]
        S1["/commit — git commit"]
        S2["/review — code review"]
        S3["/compact — compress context"]
        S4["/help — show commands"]
        S5["/memory — view memory"]
        S6["/cost — show costs"]
        S7["... 64 more"]
    end

    Skills -.->|"registered in"| Lookup

    style Skill fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Skills fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Inject fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  7: `flowchart TD
    Window["Context Window (200K tokens)"]
    Window --> Monitor["Token Monitor"]
    Monitor -->|"Approaching limit"| Auto["Auto-Compaction"]

    subgraph Auto ["Auto-Compaction"]
        Before["[msg1][msg2]...[msg50][msg51]"]
        After["[summary of 1-45][msg46-51]"]
        Before -->|"LLM summarizes"| After
    end

    Auto --> Window

    subgraph Micro ["Micro-Compaction"]
        Big["Grep result: 50KB"]
        Small["Summary: 500 bytes"]
        Big -->|"truncate + summarize"| Small
    end

    subgraph Memory ["Memory Extraction"]
        Extract["Background subagent extracts"]
        Extract --> Save["~/.claude/memdir/auto/"]
    end

    style Auto fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Micro fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Memory fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  8: `flowchart TD
    Create["TaskCreate"]
    Create --> State["TaskState"]

    subgraph State ["Task States"]
        S1["pending"]
        S2["in_progress"]
        S3["completed"]
        S4["failed"]
        S5["killed"]
        S1 --> S2
        S2 --> S3
        S2 --> S4
        S2 --> S5
    end

    State --> Types

    subgraph Types ["Task Types"]
        T1["local_agent — subagent query loop"]
        T2["local_bash — shell command"]
        T3["remote_agent — Vercel function"]
        T4["in_process_teammate — team member"]
    end

    Types --> Hooks

    subgraph Hooks ["Lifecycle Hooks"]
        H1["TaskCreated — on register"]
        H2["TaskProgress — on update"]
        H3["TaskCompleted — on finish"]
    end

    Hooks --> Output["Output file on disk"]

    style State fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Types fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Hooks fill:#3b2e1a,stroke:#eab308,color:#fef08a`,

  9: `flowchart TD
    Agent["Main Agent"]
    Agent -->|"spawn"| BG1["Background Agent Task"]
    Agent -->|"spawn"| BG2["Background Shell Task"]

    subgraph BG1 ["LocalAgentTask"]
        A1["Own query() loop"]
        A2["Isolated context"]
        A3["Streams progress"]
    end

    subgraph BG2 ["LocalShellTask"]
        B1["Child process"]
        B2["Output capture"]
        B3["Timeout handling"]
    end

    BG1 & BG2 -->|"events"| Queue["Notification Queue"]
    Queue --> Agent

    subgraph Lifecycle ["Task Lifecycle"]
        L1["TaskCreated hook fires"]
        L2["Progress streams to UI"]
        L3["TaskCompleted hook fires"]
        L4["Result as task-notification"]
        L1 --> L2 --> L3 --> L4
    end

    style BG1 fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style BG2 fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Queue fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Lifecycle fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  10: `flowchart TD
    Coordinator["Coordinator Agent"]
    Coordinator -->|"TeamCreateTool"| Team["Create Team"]
    Coordinator -->|"AgentTool"| W1["Worker A"]
    Coordinator -->|"AgentTool"| W2["Worker B"]

    subgraph W1 ["Worker A (Explorer)"]
        WA1["Read-only tools"]
        WA2["Glob, Grep, Read, Bash"]
    end

    subgraph W2 ["Worker B (Implementer)"]
        WB1["All tools"]
        WB2["Edit, Write, Bash"]
    end

    W1 & W2 <-->|"SendMessage"| Mailbox

    subgraph Mailbox ["File-Based Mailbox IPC"]
        M1["worker-a/inbox.json"]
        M2["worker-b/inbox.json"]
        M3["File locking + backoff"]
    end

    Coordinator --> Tasks["Task Board"]
    W1 & W2 --> Tasks

    style Coordinator fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style W1 fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style W2 fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Mailbox fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  11: `flowchart TD
    subgraph Classifier ["Auto-Mode Classifier"]
        C1["Evaluate transcript"]
        C2["2-stage XML eval"]
        C3["Confidence: high/med/low"]
        C1 --> C2 --> C3
    end

    Classifier --> Decision{"Safe?"}
    Decision -->|"high confidence"| Auto["Auto-approve"]
    Decision -->|"low confidence"| Ask["Prompt user"]

    subgraph Proactive ["Proactive Execution"]
        P1["Dream tasks — agent initiates"]
        P2["File watchers — react to changes"]
        P3["Scheduled — cron triggers"]
    end

    subgraph Governance ["Self-Governance"]
        G1["Scan task board"]
        G2["Claim unclaimed tasks"]
        G3["Timeout-based release"]
        G1 --> G2 --> G3
    end

    Proactive --> Governance

    style Classifier fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Auto fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Ask fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Proactive fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Governance fill:#3b1f2b,stroke:#dc2626,color:#fca5a5`,
};
