export const diagrams: Record<number, string> = {
  1: `flowchart TD
    Entry["CLI Entry Point<br/>(entrypoints/cli.tsx)"]
    Entry --> FastCheck{Fast path?}
    FastCheck -->|--version| Exit1["Print version & exit"]
    FastCheck -->|--help| Exit2["Print help & exit"]
    FastCheck -->|--daemon| Exit3["Start daemon"]
    FastCheck -->|No| Commander

    Commander["Commander (TS)<br/>Program Setup<br/>~50 CLI options"]
    Commander --> Main["main.tsx<br/>Init + Options"]
    Main --> REPL["REPL.tsx (React + Ink)"]

    REPL --> Input["PromptInput"]
    Input -->|User types| Query["query()"]
    Query -->|Streaming| API["Anthropic API"]
    API -->|SSE events| Stream["Stream Response"]
    Stream --> Tools{"Tool calls?"}
    Tools -->|Yes| Exec["Execute Tools"]
    Exec --> Input
    Tools -->|No| Input

    style Entry fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style REPL fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style API fill:#3b1f2b,stroke:#dc2626,color:#fca5a5
    style Commander fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  2: `flowchart TD
    Build["Build Request"]
    Build --> Sys["System Prompt<br/>(static + dynamic)"]
    Build --> Msgs["Messages<br/>(normalized)"]
    Build --> ToolDefs["Tool Definitions<br/>(filtered)"]
    Build --> Cfg["Config<br/>(model, max_tokens)"]

    Sys & Msgs & ToolDefs & Cfg --> API["POST /v1/messages<br/>(streaming)"]

    API --> SSE["SSE Event Stream"]
    SSE --> E1["message_start"]
    SSE --> E2["content_block_delta --> UI"]
    SSE --> E3["content_block_stop"]
    SSE --> E4["message_stop + usage --> Cost"]

    SSE --> Result["AssistantMessage"]
    Result --> Text["Text Blocks"]
    Result --> ToolUse["tool_use Blocks --> Execution"]
    Result --> Stop["stop_reason"]

    subgraph Cache ["Prompt Cache Boundary"]
        Static["STATIC (global)<br/>Tool descriptions<br/>Base instructions"]
        Dynamic["DYNAMIC (per-session)<br/>AGENTS.md content<br/>Git context, date"]
    end

    style API fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style SSE fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Static fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Dynamic fill:#3b2e1a,stroke:#eab308,color:#fef08a`,

  3: `flowchart TD
    subgraph Static ["STATIC (cached globally)"]
        Intro["getIntroSection()"]
        System["getSystemSection()<br/>- Tool descriptions<br/>- Permission rules"]
        Tasks["getDoingTasksSection()"]
        MCP["getMcpInstructionsSection()"]
        Style["getOutputStyleSection()"]
    end

    subgraph Dynamic ["DYNAMIC (per-session)"]
        User["getUserContext()<br/>- AGENTS.md content"]
        SysCtx["getSystemContext()<br/>- Git branch/status<br/>- Current date"]
        Plugins["appendedPrompts (plugins)"]
    end

    Static --> Boundary["~~~~ CACHE BOUNDARY ~~~~"]
    Boundary --> Dynamic

    subgraph Discovery ["AGENTS.md Discovery (bottom-up)"]
        D1["/etc/claude-code/AGENTS.md (managed)"]
        D2["~/.claude/AGENTS.md (user)"]
        D3["/project/AGENTS.md (project)"]
        D4["/project/.claude/rules/*.md"]
        D5["/project/AGENTS.local.md (local)"]
    end

    Discovery -.->|loaded into| User

    style Static fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Dynamic fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Boundary fill:#3b1f2b,stroke:#dc2626,color:#fca5a5
    style Discovery fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  4: `flowchart TD
    subgraph Interface ["Tool Interface"]
        I1["name: string"]
        I2["inputSchema: ZodSchema"]
        I3["description(): string"]
        I4["call(input, ctx): ToolResult"]
        I5["isConcurrencySafe(): boolean"]
        I6["isReadOnly(): boolean"]
        I7["checkPermissions(): PermResult"]
        I8["maxResultSizeChars: number"]
    end

    Interface -->|buildTool fills defaults| Defs

    subgraph Defs ["Tool Definitions"]
        T1["BashTool"]
        T2["FileReadTool"]
        T3["GrepTool"]
        T4["FileEditTool"]
        T5["AgentTool"]
        T6["MCPTool"]
    end

    Defs --> Registry

    subgraph Registry ["Tool Registry"]
        R1["getAllBaseTools() --> Tool[]"]
        R2["getTools(perms) --> Tool[]"]
        R3["assembleToolPool(+MCP) --> Tool[]"]
    end

    Registry --> Pipeline

    subgraph Pipeline ["Execution Pipeline"]
        P1["1. Parse tool_use from API"]
        P2["2. Validate input (Zod)"]
        P3["3. Check permissions"]
        P4["4. Run pre-tool hooks"]
        P5["5. Execute tool.call()"]
        P6["6. Run post-tool hooks"]
        P7["7. Handle result"]
        P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7
    end

    style Interface fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Registry fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Pipeline fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  5: `flowchart LR
    subgraph Read ["FileRead"]
        R1["Text files (cat -n)"]
        R2["PDFs (page ranges)"]
        R3["Images (resized)"]
        R4["Jupyter notebooks"]
    end

    subgraph Edit ["FileEdit"]
        E1["old_string --> new_string"]
        E2["Uniqueness check"]
        E3["replace_all flag"]
        E4["Generates diff"]
    end

    subgraph Write ["FileWrite"]
        W1["Full file write"]
        W2["Backup tracking"]
    end

    subgraph Search ["Search Tools"]
        G1["Glob: **/*.ts<br/>Pattern matching"]
        G2["Grep: regex search<br/>ripgrep backend"]
    end

    Read -.->|"discover"| Search
    Search -.->|"then read"| Read
    Read -.->|"then edit"| Edit

    subgraph Model ["Edit Model (why exact string?)"]
        M1["Immune to line number drift"]
        M2["Works after other edits"]
        M3["Must be unique in file"]
    end

    style Read fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Edit fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Search fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Model fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  6: `flowchart TD
    Cmd["User Command"]
    Cmd --> Validate

    subgraph Validate ["Security Validation (23+ checks)"]
        V1["Incomplete commands"]
        V2["Obfuscated flags (base64/hex)"]
        V3["Shell metacharacters"]
        V4["Command substitution"]
        V5["IFS / env manipulation"]
        V6["Zsh-specific attacks"]
        V7["Unicode whitespace"]
        V8["ANSI escape injection"]
        V9["/proc filesystem access"]
        V10["...and 14 more"]
    end

    Validate -->|PASS| Sandbox
    Validate -->|FAIL| Blocked["BLOCKED + Error"]

    subgraph Sandbox ["Sandbox Adapter"]
        S1["File I/O restrictions"]
        S2["Network restrictions"]
        S3["Process restrictions"]
        S4["Env var sanitization"]
    end

    Sandbox --> Classify{"Safe command?"}
    Classify -->|"ls, git status"| Direct["Execute directly"]
    Classify -->|"rm, curl, etc"| Wrapped["Execute in sandbox"]

    style Validate fill:#3b1f2b,stroke:#dc2626,color:#fca5a5
    style Sandbox fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Blocked fill:#7f1d1d,stroke:#dc2626,color:#fca5a5`,

  7: `flowchart TD
    subgraph Stream ["API Stream (arriving)"]
        S1["text_delta: 'I will search...'"]
        S2["tool_use: Grep"]
        S3["tool_use: Glob"]
        S4["text_delta: 'and edit...'"]
        S5["tool_use: FileEdit"]
        S6["message_stop"]
    end

    S2 & S3 -->|"start immediately"| Executor

    subgraph Executor ["StreamingToolExecutor"]
        Check{"Concurrent-safe?"}
        Check -->|YES| Parallel["Run in parallel"]
        Check -->|NO| Serial["Run exclusively (wait)"]

        subgraph Parallel ["Concurrent Execution"]
            P1["Grep *"]
            P2["Glob *"]
        end

        Serial --> Exclusive["FileEdit (locked)"]
    end

    S5 -->|"after stream"| Serial

    Executor --> Buffer["Result Buffer<br/>(ordered by request)"]
    Buffer --> B1["Grep result"]
    Buffer --> B2["Glob result"]
    Buffer --> B3["FileEdit result"]
    Buffer --> Feed["Feed back as tool_result messages"]

    style Stream fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Parallel fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Exclusive fill:#3b2e1a,stroke:#eab308,color:#fef08a`,

  8: `flowchart TD
    Window["Context Window (e.g. 200K tokens)"]
    Window --> Monitor["Token Monitor"]
    Monitor -->|"Approaching limit"| Auto["Auto-Compaction Trigger"]

    subgraph Auto ["Auto-Compaction"]
        Before["Before:<br/>[msg1][msg2]...[msg50][msg51]"]
        After["After:<br/>[summary of msgs 1-45][msg46-51]"]
        Before -->|"LLM summarizes"| After
    end

    Auto -->|"Recovered ~100K tokens"| Window

    subgraph Background ["Session Memory (background)"]
        Extract["Subagent extracts:<br/>- Key decisions<br/>- Files modified<br/>- Patterns discovered"]
        Extract --> Memory["~/.claude/sessions/ID/MEMORY.md"]
    end

    subgraph Micro ["Micro-Compaction"]
        Big["Grep result: 50KB"]
        Small["Summary: 500 bytes"]
        Big -->|"summarize"| Small
    end

    subgraph Budget ["Token Budget"]
        Track["BudgetTracker monitors usage"]
        Track --> Warn["Warn at 90%"]
        Track --> Dim["Detect diminishing returns<br/>(< 500 token delta x3)"]
    end

    style Auto fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Background fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Micro fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Budget fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  9: `flowchart TD
    subgraph Storage ["~/.claude/"]
        History["history.jsonl<br/>(all sessions, JSONL)"]
        Sessions["sessions/<br/>abc/MEMORY.md<br/>def/MEMORY.md"]
        Config["config.json<br/>(last session metadata)"]
    end

    subgraph Entry ["LogEntry"]
        E1["sessionId"]
        E2["timestamp"]
        E3["type: text | image"]
        E4["content (inline <= 1024 chars)"]
        E5["contentHash (large -> external store)"]
    end

    Entry -->|"append"| History

    subgraph Resume ["Resume Flow (--continue)"]
        R1["1. Read lastSessionId"]
        R2["2. Filter history.jsonl"]
        R3["3. Restore cost state"]
        R4["4. Rebuild messages"]
        R5["5. Reconnect remote agents"]
        R6["6. Continue REPL loop"]
        R1 --> R2 --> R3 --> R4 --> R5 --> R6
    end

    Config -->|"lastSessionId"| Resume
    History -->|"filter by sessionId"| Resume

    subgraph Paste ["Paste Reference System"]
        Input["'Fix this: [Pasted #1]'"]
        Store["pasteStore[1] = 500 LOC"]
        Expand["expandPastedTextRefs()<br/>splices at original offset"]
        Input --> Expand
        Store --> Expand
    end

    style Storage fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Resume fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Paste fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0`,

  10: `flowchart TD
    subgraph Events ["24 Lifecycle Events"]
        E1["PreToolUse / PostToolUse"]
        E2["SessionStart / SessionEnd"]
        E3["UserPromptSubmit"]
        E4["SubagentStart / SubagentStop"]
        E5["TaskCreated / TaskCompleted"]
        E6["PreCompact / PostCompact"]
        E7["...and 12 more"]
    end

    Events --> Matcher["Matcher + Filter<br/>matcher: 'Bash'<br/>if: 'Bash(git *)'"]

    Matcher --> Types

    subgraph Types ["4 Hook Execution Types"]
        H1["Command Hook<br/>stdin --> JSON --> stdout"]
        H2["Prompt Hook<br/>LLM evaluates condition"]
        H3["Agent Hook<br/>Spawn subagent verifier"]
        H4["HTTP Hook<br/>POST JSON to endpoint"]
    end

    Types --> Result

    subgraph Result ["Hook Result"]
        R1["decision: allow / deny"]
        R2["updatedInput: modify tool args"]
        R3["additionalContext: inject text"]
        R4["permissionBehavior: override"]
    end

    Result -->|"deny"| Block["Block Execution"]
    Result -->|"allow + modified"| Continue["Continue with changes"]

    style Events fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Types fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Result fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Block fill:#3b1f2b,stroke:#dc2626,color:#fca5a5`,

  11: `flowchart TD
    subgraph Config ["Configuration (settings.json)"]
        C1["stdio: command + args"]
        C2["sse: url + headers"]
        C3["ws: WebSocket url"]
        C4["http: POST endpoint"]
    end

    Config --> Client["MCP Client"]

    subgraph Client ["MCP Client"]
        Connect["connect()"]
        ListTools["listTools()"]
        CallTool["callTool()"]
        ListRes["listResources()"]
        ReadRes["readResource()"]
    end

    Client <-->|"transport"| Servers

    subgraph Servers ["MCP Servers"]
        S1["GitHub MCP"]
        S2["Database MCP"]
        S3["Custom MCP"]
    end

    ListTools --> Wrap["Tool Wrapping"]

    subgraph Wrap ["Wrap as Native Tools"]
        W1["name: 'github::search'"]
        W2["inputSchema: from MCP"]
        W3["call() --> proxy to MCP"]
        W4["isMcp: true"]
    end

    Wrap --> Pool["assembleToolPool()<br/>[Built-in Tools] + [MCP Tools]<br/>(built-in wins on conflict)"]

    style Config fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Client fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Servers fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Wrap fill:#3b2e1a,stroke:#eab308,color:#fef08a`,

  12: `flowchart TD
    Leader["Coordinator (Leader)<br/>Tools: AgentTool, SendMessage, TaskStop"]

    Leader -->|"spawn"| Explorer
    Leader -->|"spawn"| Planner
    Leader -->|"spawn"| Worker

    subgraph Explorer ["Explorer Agent"]
        E1["Glob, Grep, Read, Bash<br/>(read-only)"]
    end

    subgraph Planner ["Planner Agent"]
        P1["Glob, Grep, Read, Bash<br/>(read + analyze)"]
    end

    subgraph Worker ["Worker Agent"]
        W1["ALL tools<br/>(except Agent, AskUser)"]
    end

    Explorer & Planner & Worker <-->|"messages"| Mailbox

    subgraph Mailbox ["File-Based Mailbox (IPC)"]
        M1["~/.claude/teams/name/inboxes/"]
        M2["explorer.json"]
        M3["planner.json"]
        M4["worker.json"]
        M5["File locking: exponential backoff"]
    end

    subgraph Tasks ["Task Board"]
        T1["#1 pending --> Search for bug"]
        T2["#2 in_progress --> Fix auth"]
        T3["#3 blocked (by #2)"]
        T4["#4 completed --> Update tests"]
    end

    Leader --> Tasks
    Worker --> Tasks

    style Leader fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Explorer fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Planner fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Worker fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style Mailbox fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,

  13: `flowchart TD
    Response["API Response<br/>usage: { input, output, cache_read, cache_write }"]
    Response --> Calc["calculateUSDCost(model, usage)"]

    subgraph Pricing ["Model Pricing Table (per M tokens)"]
        PR1["Sonnet: $3 in / $15 out"]
        PR2["Opus: $15 in / $75 out"]
        PR3["Haiku: $1 in / $5 out"]
        PR4["Cache read: 0.1x input"]
        PR5["Cache write: 1.25x input"]
    end

    Pricing --> Calc

    Calc --> State["Global Cost State"]

    subgraph State ["Cost State"]
        S1["totalCostUSD: $1.42"]
        S2["modelUsage: Map per model"]
        S3["API duration"]
        S4["Tool duration"]
    end

    State --> Display

    subgraph Display ["Display"]
        D1["Status Line: $1.42"]
        D2["Exit Summary:<br/>Total, per-model breakdown"]
        D3["Persist to config.json<br/>for session resume"]
    end

    subgraph BudgetSys ["Token Budget"]
        B1["User: '+500k'"]
        B2["Track: 450K / 500K (90%)"]
        B3["Warn + stop"]
        B4["Diminishing returns<br/>< 500 delta x3 turns"]
        B1 --> B2 --> B3
        B2 --> B4
    end

    style Pricing fill:#27272a,stroke:#3f3f46,color:#e4e4e7
    style State fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Display fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style BudgetSys fill:#3b2e1a,stroke:#eab308,color:#fef08a`,

  14: `flowchart TD
    subgraph Prechecks ["Precondition Gates"]
        PC1["OAuth login?"]
        PC2["Remote env available?"]
        PC3["Git repo?"]
        PC4["GitHub app installed?"]
        PC5["Org policy allows?"]
    end

    Prechecks -->|"all pass"| Create["Create Remote Session"]
    Create -->|"optional"| Bundle["Upload git bundle<br/>(filesystem seeding)"]

    subgraph Cloud ["Cloud (CCR)"]
        Agent["Remote Agent Session"]
        Agent --> Loop["Agent Loop"]
        Loop --> ATools["Full tool access"]
        Loop --> AFiles["File operations"]
        Loop --> ABash["Bash execution"]
    end

    Create --> Cloud

    subgraph Poller ["Local Poller (1000ms)"]
        Poll["GET /v1/sessions/id/events<br/>after_id cursor (delta fetch)"]
        Poll --> Display2["Stream to terminal"]
        Poll --> Persist["Write task output to disk"]
        Poll --> Meta["Save metadata for resume"]
    end

    Cloud -->|"events"| Poller

    subgraph Complete ["Completion Detection"]
        CD1["Status = archived"]
        CD2["5x consecutive idle polls"]
        CD3["Explicit result message"]
    end

    Poller --> Complete

    subgraph MetaFile ["Metadata (survives restart)"]
        MF1["~/.claude/session/remote-agents/"]
        MF2["taskId, sessionId, title"]
        MF3["spawnedAt, remoteTaskType"]
    end

    Meta --> MetaFile
    MetaFile -->|"on --resume"| Reconnect["Reconnect polling"]

    style Cloud fill:#1e3a5f,stroke:#2563eb,color:#93c5fd
    style Poller fill:#1a2e1a,stroke:#22c55e,color:#bbf7d0
    style Prechecks fill:#3b2e1a,stroke:#eab308,color:#fef08a
    style Complete fill:#27272a,stroke:#3f3f46,color:#e4e4e7`,
};
