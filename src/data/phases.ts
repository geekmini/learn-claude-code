export interface Concept {
  title: string;
  description: string;
}

export interface Phase {
  id: number;
  title: string;
  subtitle: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedFiles: string;
  overview: string;
  keyConceptsIntro: string;
  concepts: Concept[];
  architectureAscii: string;
  mermaidDiagram: string;
  codeSnippet: {
    title: string;
    language: string;
    code: string;
  };
  keyFiles: string[];
  learningObjectives: string[];
}

import { diagrams } from "./diagrams";

export const phases: Phase[] = [
  {
    id: 1,
    title: "The Agent Loop",
    subtitle: "The core cycle — query, stream, execute, repeat",
    difficulty: "beginner",
    estimatedFiles: "~6 files",
    overview:
      "Every AI coding agent starts with the same fundamental loop: send messages to an LLM, stream the response, check if the model wants to call tools, execute them, and feed results back. Claude Code implements this as a React + Ink terminal application built on Bun, using async generators to stream from the Anthropic API.",
    keyConceptsIntro:
      "The agent loop is deceptively simple — a while loop that calls an LLM and executes tools. The complexity lives in how each piece is implemented.",
    concepts: [
      {
        title: "The REPL (React + Ink)",
        description:
          "The interactive loop is a React component rendered in the terminal via a custom Ink renderer. User input, message display, and streaming are all React state managed with hooks like useInput and useState.",
      },
      {
        title: "Async Generator Streaming",
        description:
          "The query() function is an async generator (async function*) that yields events as they arrive from the Anthropic API via SSE. This enables real-time token-by-token rendering in the terminal.",
      },
      {
        title: "Tool-Use Loop",
        description:
          "When the API response contains tool_use content blocks, the agent executes each tool and appends the results as tool_result messages. The loop continues until the model returns end_turn.",
      },
      {
        title: "CLI Bootstrap",
        description:
          "cli.tsx handles fast-paths (--version, --help) then defers to main.tsx which sets up Commander, initializes config/telemetry, and mounts the REPL component via Ink's createRoot().",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[1],
    codeSnippet: {
      title: "Minimal Agent Loop",
      language: "typescript",
      code: `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// The core agent loop — everything else builds on this
async function agentLoop(userMessage: string) {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  while (true) {
    // 1. Query the model (streaming)
    const stream = client.messages.stream({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16384,
      messages,
      tools: getToolDefinitions(),
    });

    const response = await stream.finalMessage();

    // 2. Check for tool use
    const toolBlocks = response.content.filter(
      (b) => b.type === "tool_use"
    );

    if (toolBlocks.length === 0) {
      // No tools — agent is done, print text response
      const text = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("");
      console.log(text);
      break;
    }

    // 3. Execute tools and collect results
    messages.push({ role: "assistant", content: response.content });

    const toolResults = await Promise.all(
      toolBlocks.map(async (block) => ({
        type: "tool_result" as const,
        tool_use_id: block.id,
        content: await executeTool(block.name, block.input),
      }))
    );

    messages.push({ role: "user", content: toolResults });
    // 4. Loop back to query with tool results
  }
}`,
    },
    keyFiles: [
      "src/entrypoints/cli.tsx — CLI entry point with fast-path checks",
      "src/main.tsx — Commander setup, Ink root creation, REPL launch",
      "src/screens/REPL.tsx — Core interactive loop component",
      "src/query.ts — Query composition and tool loop orchestration",
      "src/services/api/claude.ts — Anthropic API streaming client",
    ],
    learningObjectives: [
      "Build a while-loop agent that queries an LLM and executes tools",
      "Use async generators to stream API responses in real-time",
      "Understand the tool_use / tool_result message protocol",
      "Set up a CLI with fast-path optimization and React terminal rendering",
    ],
  },
  {
    id: 2,
    title: "Tools",
    subtitle: "One interface, forty-five implementations",
    difficulty: "beginner",
    estimatedFiles: "~50 files",
    overview:
      "Tools are the agent's hands. Claude Code defines a unified Tool interface with 45+ implementations — from file I/O (Read, Edit, Write) to shell execution (Bash) to search (Glob, Grep) to web access (WebFetch, WebSearch). Each tool declares its input schema with Zod, whether it's concurrency-safe, read-only, and how to check permissions. A tool registry assembles the available pool per request.",
    keyConceptsIntro:
      "The tool system is designed for safety and extensibility. Every tool follows the same interface, making it trivial to add new capabilities.",
    concepts: [
      {
        title: "Tool Interface",
        description:
          "Every tool implements: name, inputSchema (Zod), description(), call(), isConcurrencySafe(), isReadOnly(), and checkPermissions(). The buildTool() helper fills sensible defaults so most tools only define what's unique.",
      },
      {
        title: "Tool Registry & Pool",
        description:
          "getAllBaseTools() returns all available tools. getTools(permissionContext) filters by deny rules. assembleToolPool() merges built-in tools with MCP tools, with built-ins winning on name conflicts.",
      },
      {
        title: "Execution Pipeline",
        description:
          "Each tool call flows through: input validation (Zod) → permission check → pre-tool hooks → tool.call() → post-tool hooks → result handling. The StreamingToolExecutor runs concurrent-safe tools in parallel.",
      },
      {
        title: "Result Size Management",
        description:
          "Each tool declares maxResultSizeChars. Large results are saved to disk with a preview sent to the model, preventing context window explosion from huge grep outputs or file reads.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[2],
    codeSnippet: {
      title: "Tool Interface and buildTool Helper",
      language: "typescript",
      code: `import { z } from "zod";

// Simplified Tool interface from Claude Code's Tool.ts
interface Tool<Input = unknown> {
  name: string;
  description(): string;
  inputSchema: z.ZodSchema<Input>;
  call(input: Input, context: ToolContext): Promise<ToolResult>;
  isConcurrencySafe(input: Input): boolean;
  isReadOnly(input: Input): boolean;
  checkPermissions(input: Input, ctx: ToolContext): Promise<PermResult>;
  maxResultSizeChars: number;
}

// buildTool fills defaults — most tools only override a few fields
function buildTool<Input>(def: Partial<Tool<Input>>): Tool<Input> {
  return {
    isConcurrencySafe: () => false,
    isReadOnly: () => false,
    checkPermissions: async () => ({ behavior: "allow" }),
    maxResultSizeChars: 30_000,
    ...def,
  } as Tool<Input>;
}

// Example: a minimal Grep tool
const GrepTool = buildTool({
  name: "Grep",
  description: () => "Search file contents using ripgrep",
  inputSchema: z.object({
    pattern: z.string(),
    path: z.string().optional(),
    include: z.string().optional(),
  }),
  isConcurrencySafe: () => true,   // safe to run in parallel
  isReadOnly: () => true,           // doesn't modify anything
  async call(input, ctx) {
    const args = ["rg", "--json", input.pattern];
    if (input.path) args.push(input.path);
    if (input.include) args.push("--glob", input.include);
    const result = await exec(args);
    return { type: "text", text: result.stdout };
  },
});`,
    },
    keyFiles: [
      "src/Tool.ts — Central tool interface and buildTool helper",
      "src/tools.ts — Tool registry: getAllBaseTools, getTools, assembleToolPool",
      "src/services/tools/toolExecution.ts — Main execution pipeline (1,745 LOC)",
      "src/services/tools/StreamingToolExecutor.ts — Concurrent execution with backpressure",
      "src/tools/BashTool/ — Bash with 23 security validators",
    ],
    learningObjectives: [
      "Design a unified tool interface with schema validation",
      "Build a tool registry with permission-based filtering",
      "Implement concurrent vs serial tool execution",
      "Handle large tool results without blowing the context window",
    ],
  },
  {
    id: 3,
    title: "System Prompt & Memory",
    subtitle: "Instructions that shape behavior — and persist across sessions",
    difficulty: "intermediate",
    estimatedFiles: "~15 files",
    overview:
      "The system prompt is built from static sections (intro, tool descriptions, task guidelines) and dynamic sections (CLAUDE.md content, git status, MCP instructions). A cache boundary separates the two — static parts are cached globally across orgs, dynamic parts are per-session. CLAUDE.md files are discovered hierarchically from managed → user → project → local. Persistent memory in ~/.claude/memdir/ survives across sessions.",
    keyConceptsIntro:
      "The system prompt is not a single string — it's an array of sections with a cache boundary that enables prompt caching. Memory extends the agent's knowledge beyond a single conversation.",
    concepts: [
      {
        title: "Static vs Dynamic Sections",
        description:
          "Static sections (intro, tool descriptions, style) are memoized and cached globally. Dynamic sections (CLAUDE.md, git context, date) change per session. A __CACHE_BOUNDARY__ marker separates them for Anthropic's prompt caching.",
      },
      {
        title: "CLAUDE.md Hierarchical Discovery",
        description:
          "Instructions load from five levels: /etc/claude-code/CLAUDE.md (managed), ~/.claude/CLAUDE.md (user), project/CLAUDE.md (project), .claude/rules/*.md (rules), and CLAUDE.md.local (local). Later files take priority. The @include directive pulls in referenced files.",
      },
      {
        title: "Persistent Memory (memdir/)",
        description:
          "~/.claude/memdir/ stores auto-generated session summaries and user-created memory files. A background subagent extracts key decisions, patterns, and files from each session. Memory is injected as nested_memory blocks in messages.",
      },
      {
        title: "Prompt Caching",
        description:
          "Static sections use cache_control with scope: 'global' (cross-org caching). Dynamic sections use scope: 'org'. This dramatically reduces input token costs — the expensive tool descriptions and instructions are cached across all users.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[3],
    codeSnippet: {
      title: "System Prompt Builder",
      language: "typescript",
      code: `import { memoize } from "lodash-es";

const CACHE_BOUNDARY = "__SYSTEM_PROMPT_DYNAMIC_BOUNDARY__";

// Static sections — computed once, cached across turns
const getIntroSection = memoize(() =>
  "You are Claude Code, an AI assistant. Use tools to help the user."
);

const getToolSection = memoize((tools: Tool[]) =>
  tools.map((t) => \`- \${t.name}: \${t.description()}\`).join("\\n")
);

// Dynamic sections — recomputed per session
const getUserContext = memoize(async (): Promise<string | null> => {
  const claudeMds = await discoverClaudeMds([
    "/etc/claude-code/CLAUDE.md",  // managed
    "~/.claude/CLAUDE.md",          // user
    "CLAUDE.md",                    // project
    ".claude/rules/*.md",           // rules
    "CLAUDE.md.local",              // local (gitignored)
  ]);
  return claudeMds.length > 0
    ? claudeMds.map((f) => f.content).join("\\n\\n")
    : null;
});

// Build the full system prompt with cache boundary
async function getSystemPrompt(tools: Tool[]): Promise<string[]> {
  const sections: string[] = [];

  // Static (cacheable globally)
  sections.push(getIntroSection());
  sections.push(getToolSection(tools));

  // Cache boundary marker
  sections.push(CACHE_BOUNDARY);

  // Dynamic (per-session)
  const claudeMd = await getUserContext();
  if (claudeMd) sections.push(claudeMd);
  sections.push(\`Current date: \${new Date().toISOString()}\`);

  // Memory from persistent storage
  const memory = await loadMemoryFiles("~/.claude/memdir/");
  if (memory) sections.push(memory);

  return sections;
}`,
    },
    keyFiles: [
      "src/constants/prompts.ts — System prompt section assembly (914 LOC)",
      "src/context.ts — getUserContext(), getSystemContext() with memoization",
      "src/utils/claudemd.ts — CLAUDE.md discovery, hierarchy, @include",
      "src/utils/api.ts — splitSysPromptPrefix() for cache boundary",
      "src/memdir/ — Persistent memory directory management",
    ],
    learningObjectives: [
      "Build a system prompt from composable, cacheable sections",
      "Implement hierarchical config file discovery (CLAUDE.md)",
      "Use prompt caching to reduce token costs across turns",
      "Design persistent memory that survives across sessions",
    ],
  },
  {
    id: 4,
    title: "Planning",
    subtitle: "Plan before you act — list steps, then execute",
    difficulty: "intermediate",
    estimatedFiles: "~8 files",
    overview:
      "Complex tasks need planning before execution. Claude Code supports plan mode — a permission mode where the agent proposes changes but pauses before executing. The TodoWrite tool lets the agent create a structured task list before coding. This plan-before-act pattern reduces wasted work and gives users control over the approach.",
    keyConceptsIntro:
      "Planning is a first-class concept in Claude Code. The agent can switch between planning and execution modes, and maintain a todo list that tracks progress.",
    concepts: [
      {
        title: "Plan Mode",
        description:
          "EnterPlanMode switches the permission mode so the agent can read and analyze but must pause before writes. The agent explores, builds understanding, then proposes a plan. ExitPlanMode restores the previous permission mode for execution.",
      },
      {
        title: "TodoWrite Tool",
        description:
          "TodoWrite creates and manages a structured task list. Each todo has a title, status (pending/in_progress/completed), and optional description. The agent updates todos as it works, giving the user visibility into progress.",
      },
      {
        title: "Permission Mode Switching",
        description:
          "Permission modes (default, plan, acceptEdits, bypassPermissions) control what the agent can do without asking. Plan mode is the most restrictive — read-only until the user approves the plan.",
      },
      {
        title: "Nag Reminder Pattern",
        description:
          "When TodoWrite has items, a system reminder nudges the agent to update progress. This prevents the agent from silently diverging from its stated plan.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[4],
    codeSnippet: {
      title: "TodoWrite and Plan Mode",
      language: "typescript",
      code: `import { z } from "zod";

interface TodoItem {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "completed";
  description?: string;
}

class TodoManager {
  private items: TodoItem[] = [];

  add(title: string, description?: string): TodoItem {
    const item: TodoItem = {
      id: crypto.randomUUID().slice(0, 8),
      title,
      status: "pending",
      description,
    };
    this.items.push(item);
    return item;
  }

  update(id: string, status: TodoItem["status"]) {
    const item = this.items.find((i) => i.id === id);
    if (item) item.status = status;
  }

  // Injected into system prompt as a reminder
  getNagReminder(): string | null {
    const pending = this.items.filter((i) => i.status !== "completed");
    if (pending.length === 0) return null;
    return [
      "Your current plan:",
      ...pending.map((i) => \`  [\${i.status}] \${i.title}\`),
      "Update your todos as you make progress.",
    ].join("\\n");
  }
}

// Plan mode — restrict permissions until plan is approved
const EnterPlanModeTool = buildTool({
  name: "EnterPlanMode",
  inputSchema: z.object({}),
  async call(_input, ctx) {
    // Save current mode, switch to plan (read-only)
    ctx.setPreviousMode(ctx.permissionMode);
    ctx.setPermissionMode("plan");
    return { text: "Entered plan mode. Propose your approach." };
  },
});

const ExitPlanModeTool = buildTool({
  name: "ExitPlanMode",
  inputSchema: z.object({}),
  async call(_input, ctx) {
    ctx.setPermissionMode(ctx.previousMode ?? "default");
    return { text: "Exited plan mode. Executing plan." };
  },
});`,
    },
    keyFiles: [
      "src/tools/TodoWriteTool/TodoWriteTool.ts — Todo management",
      "src/tools/EnterPlanModeTool/ — Enter read-only plan mode",
      "src/tools/ExitPlanModeTool/ — Exit plan mode",
      "src/utils/permissions/PermissionMode.ts — Mode definitions",
    ],
    learningObjectives: [
      "Implement a plan-before-act workflow for complex tasks",
      "Build a todo manager that tracks agent progress",
      "Design permission modes that restrict agent capabilities",
      "Use nag reminders to keep the agent on track",
    ],
  },
  {
    id: 5,
    title: "Subagents",
    subtitle: "Clean context per subtask — isolated agents for parallel work",
    difficulty: "intermediate",
    estimatedFiles: "~10 files",
    overview:
      "When a task is too complex for a single agent, the coordinator spawns subagents. Each subagent gets an isolated context: frozen parent state, cloned file cache, narrowed tool pool, and its own message history. The subagent runs its own query() loop and returns results as structured XML. This is how Claude Code parallelizes work — multiple subagents can explore, implement, and test simultaneously.",
    keyConceptsIntro:
      "Subagents are the key to scaling agent capability. Each one is a complete agent loop with strong isolation guarantees — mutations in one subagent never leak to another.",
    concepts: [
      {
        title: "Context Isolation",
        description:
          "createSubagentContext() freezes the parent state (getAppState returns a snapshot), clones the LRU file cache, narrows the tool pool (ASYNC_AGENT_ALLOWED_TOOLS), and creates a new abort controller. The subagent can't accidentally corrupt the parent.",
      },
      {
        title: "AgentTool",
        description:
          "The AgentTool spawns a subagent with a description, prompt, optional model override, and subagent_type (Explore, Plan, general-purpose). It creates a LocalAgentTask, runs the subagent's query loop, and returns the result wrapped in task-notification XML.",
      },
      {
        title: "Tool Pool Narrowing",
        description:
          "Subagents get a restricted tool set. They can't use AgentTool (no spawning sub-subagents by default), AskUserQuestion, or plan mode tools. This prevents unbounded recursion and keeps subagents focused.",
      },
      {
        title: "Result Streaming",
        description:
          "Subagent progress streams back to the parent in real-time via task progress hooks. The final result is wrapped as a task-notification XML block that the parent agent can parse and act on.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[5],
    codeSnippet: {
      title: "Subagent Spawning",
      language: "typescript",
      code: `// Simplified from AgentTool and forkedAgent.ts

function createSubagentContext(
  parentContext: ToolUseContext,
  agentId: string,
): ToolUseContext {
  return {
    ...parentContext,

    // Frozen parent state — subagent mutations don't leak
    getAppState: () => structuredClone(parentContext.getAppState()),
    setAppState: () => {}, // no-op — subagent can't mutate parent

    // Cloned file cache — no cross-agent pollution
    readFileState: parentContext.readFileState.clone(),

    // Narrowed tool pool — subagents can't spawn sub-subagents
    tools: parentContext.tools.filter(
      (t) => ASYNC_AGENT_ALLOWED_TOOLS.includes(t.name)
    ),

    // Own abort controller
    abortController: new AbortController(),

    // Fresh message history
    messages: [],
  };
}

async function runSubagent(
  prompt: string,
  parentContext: ToolUseContext,
): Promise<string> {
  const agentId = \`agent-\${crypto.randomUUID().slice(0, 8)}\`;
  const ctx = createSubagentContext(parentContext, agentId);

  // Run the subagent's own query loop
  const messages = [{ role: "user" as const, content: prompt }];
  let result = "";

  while (true) {
    const response = await query({
      messages,
      tools: ctx.tools,
      context: ctx,
    });

    if (response.stopReason === "end_turn") {
      result = extractText(response.content);
      break;
    }

    // Tool loop continues inside the subagent
    messages.push(...response.newMessages);
  }

  return \`<task-notification>\\n\${result}\\n</task-notification>\`;
}`,
    },
    keyFiles: [
      "src/tools/AgentTool/AgentTool.tsx — Agent spawning UI and logic",
      "src/tools/AgentTool/runAgent.ts — Agent execution orchestration",
      "src/utils/forkedAgent.ts — Context isolation creation",
      "src/tasks/LocalAgentTask/ — Agent task state management",
      "src/constants/tools.ts — ASYNC_AGENT_ALLOWED_TOOLS list",
    ],
    learningObjectives: [
      "Spawn isolated subagents with frozen parent state",
      "Narrow tool pools to prevent unbounded recursion",
      "Stream subagent progress back to the parent",
      "Design context isolation that prevents cross-agent pollution",
    ],
  },
  {
    id: 6,
    title: "Skills",
    subtitle: "Load on demand — inject knowledge when needed",
    difficulty: "intermediate",
    estimatedFiles: "~12 files",
    overview:
      "Skills are load-on-demand capabilities invoked via slash commands (/commit, /review, /compact). Instead of stuffing every possible instruction into the system prompt, skills inject specialized knowledge as tool results only when needed. Claude Code has 70+ slash commands, each registered with a description, handler, and optional display formatter.",
    keyConceptsIntro:
      "Skills keep the system prompt lean. Knowledge is injected through tool results at the moment it's relevant, rather than consuming tokens on every turn.",
    concepts: [
      {
        title: "Slash Command System",
        description:
          "Each command (e.g., /commit) registers a name, description, and async handler. Commands are discoverable via /help and autocomplete. Some commands are disabled in non-interactive or remote modes.",
      },
      {
        title: "SkillTool",
        description:
          "The SkillTool wraps slash commands as callable tools. When the model invokes it, the skill's prompt is injected as a tool result — putting specialized instructions directly in the conversation where they're needed.",
      },
      {
        title: "Two-Layer Injection",
        description:
          "Layer 1: The skill's system instructions are injected via tool results. Layer 2: Hook-based skills (like Vercel plugins) use PreToolUse hooks to inject additional context based on file patterns being accessed.",
      },
      {
        title: "Deferred Tool Loading",
        description:
          "Tools marked shouldDefer: true aren't included in the initial prompt. They require ToolSearch before they can be called. This keeps the tool list manageable while supporting 45+ tools.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[6],
    codeSnippet: {
      title: "Skill System and Slash Commands",
      language: "typescript",
      code: `// Simplified from Claude Code's command system

interface Command {
  name: string;
  description: string;
  isEnabled?: () => boolean;
  handler: (args: string, context: CommandContext) => Promise<void>;
}

// Register slash commands
const commands: Command[] = [
  {
    name: "commit",
    description: "Create a git commit",
    async handler(args, ctx) {
      // Inject commit-specific instructions as tool result
      const skillPrompt = \`
        Analyze staged changes and create a commit.
        Follow conventional commits format.
        Include Co-Authored-By trailer.
      \`;
      ctx.injectAsToolResult(skillPrompt);
    },
  },
  {
    name: "compact",
    description: "Compress conversation context",
    async handler(_args, ctx) {
      await ctx.compactConversation();
    },
  },
  {
    name: "cost",
    description: "Show session cost breakdown",
    async handler(_args, ctx) {
      const summary = ctx.getCostTracker().formatSummary();
      ctx.displayMessage(summary);
    },
  },
];

// SkillTool — makes slash commands callable by the model
const SkillTool = buildTool({
  name: "Skill",
  inputSchema: z.object({
    skill: z.string().describe("The skill name, e.g. 'commit'"),
    args: z.string().optional(),
  }),
  async call(input, ctx) {
    const command = commands.find((c) => c.name === input.skill);
    if (!command) return { text: \`Unknown skill: \${input.skill}\` };
    await command.handler(input.args ?? "", ctx);
    return { text: \`Skill '\${input.skill}' executed.\` };
  },
});`,
    },
    keyFiles: [
      "src/commands.ts — Command registration (70+ commands)",
      "src/commands/ — Individual command implementations (103 directories)",
      "src/tools/SkillTool/ — Skill as callable tool",
      "src/tools/ToolSearchTool/ — Deferred tool discovery",
    ],
    learningObjectives: [
      "Build a slash command system with registration and discovery",
      "Inject specialized knowledge as tool results, not system prompt",
      "Implement deferred tool loading to keep prompts lean",
      "Design a two-layer injection pattern (tool results + hooks)",
    ],
  },
  {
    id: 7,
    title: "Compact",
    subtitle: "Three-layer compression for infinite conversations",
    difficulty: "advanced",
    estimatedFiles: "~10 files",
    overview:
      "A 200K context window fills up fast when every tool result, code snippet, and conversation turn consumes tokens. Claude Code uses three-layer compression: micro-compaction (summarize individual large tool results), auto-compaction (LLM-summarize old messages when approaching the limit), and memory extraction (a background subagent saves key decisions to persistent memory for future sessions).",
    keyConceptsIntro:
      "Context management is the difference between an agent that works for 5 minutes and one that works for hours. Each compression layer targets a different problem.",
    concepts: [
      {
        title: "Micro-Compaction",
        description:
          "Large tool results (e.g., 50KB grep output) are truncated and summarized inline. Each tool declares maxResultSizeChars. Results exceeding this are saved to disk with a preview sent to the model.",
      },
      {
        title: "Auto-Compaction",
        description:
          "When the token count approaches the context window limit, the system triggers auto-compaction. An LLM call summarizes older messages (e.g., messages 1-45) into a compact summary, preserving recent messages (46-51) verbatim.",
      },
      {
        title: "Memory Extraction",
        description:
          "A background subagent extracts key decisions, modified files, and discovered patterns from the session. These are saved to ~/.claude/memdir/auto/ as markdown files that persist across sessions.",
      },
      {
        title: "Token Budget Tracking",
        description:
          "A budget tracker monitors cumulative token usage. Users can set budgets (+500k). The tracker warns at 90% usage and detects diminishing returns — if the last 3 turns each generated fewer than 500 new tokens, something is stuck.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[7],
    codeSnippet: {
      title: "Three-Layer Compaction",
      language: "typescript",
      code: `// Layer 1: Micro-compaction — per tool result
function microCompact(result: string, maxChars: number): string {
  if (result.length <= maxChars) return result;

  // Save full result to disk
  const path = saveToDisk(result);

  // Return truncated preview
  return [
    result.slice(0, maxChars / 2),
    \`\\n... [\${result.length - maxChars} chars truncated] ...\`,
    \`Full result saved to: \${path}\`,
    result.slice(-500), // keep the tail for context
  ].join("\\n");
}

// Layer 2: Auto-compaction — summarize old messages
async function autoCompact(
  messages: Message[],
  tokenLimit: number,
): Promise<Message[]> {
  const totalTokens = countTokens(messages);
  if (totalTokens < tokenLimit * 0.9) return messages; // not yet

  // Keep recent messages verbatim
  const keepCount = 6;
  const oldMessages = messages.slice(0, -keepCount);
  const recentMessages = messages.slice(-keepCount);

  // LLM summarizes old messages
  const summary = await summarize(oldMessages);

  return [
    { role: "system", content: \`[Compacted] \${summary}\` },
    ...recentMessages,
  ];
}

// Layer 3: Memory extraction — background subagent
async function extractSessionMemory(
  messages: Message[],
): Promise<void> {
  const extraction = await querySubagent({
    prompt: \`Extract key decisions, files modified, and patterns
              discovered from this conversation. Format as markdown.\`,
    messages,
  });

  await Bun.write(
    \`~/.claude/memdir/auto/session-\${sessionId}.md\`,
    extraction,
  );
}`,
    },
    keyFiles: [
      "src/utils/queryContext.ts — Context compression orchestration",
      "src/constants/toolLimits.ts — maxResultSizeChars per tool",
      "src/memdir/ — Persistent memory directory",
      "src/commands/compact/ — /compact slash command",
    ],
    learningObjectives: [
      "Implement three layers of context compression",
      "Truncate large tool results while preserving usefulness",
      "Summarize old messages with an LLM to recover tokens",
      "Extract session memory for future conversations",
    ],
  },
  {
    id: 8,
    title: "Tasks",
    subtitle: "Track every unit of work — from pending to done",
    difficulty: "intermediate",
    estimatedFiles: "~12 files",
    overview:
      "As the agent spawns subagents, runs background commands, and coordinates work, it needs a structured way to track progress. The task system provides this: TaskCreate, TaskUpdate, TaskGet, TaskList, and TaskStop tools manage a board of tasks with states (pending → in_progress → completed/failed/killed), types (local_agent, local_bash, remote_agent, in_process_teammate), and lifecycle hooks.",
    keyConceptsIntro:
      "Tasks are the coordination primitive. Every background operation — subagent, shell command, remote execution — becomes a tracked task with observable state.",
    concepts: [
      {
        title: "Task States",
        description:
          "Tasks flow through: pending → in_progress → completed/failed/killed. Terminal states (completed, failed, killed) trigger the TaskCompleted lifecycle hook. Tasks track start time, end time, and total paused duration.",
      },
      {
        title: "Task Types",
        description:
          "local_agent (subagent query loop), local_bash (shell command), remote_agent (Vercel function), in_process_teammate (persistent team member), local_workflow (workflow execution), monitor_mcp (MCP server monitoring).",
      },
      {
        title: "File-Backed Output",
        description:
          "Each task writes output to a file on disk (outputFile). TaskOutput reads from this file with offset-based pagination. This prevents large task results from consuming memory.",
      },
      {
        title: "Lifecycle Hooks",
        description:
          "TaskCreated fires when a task is registered. TaskProgress fires on state updates. TaskCompleted fires on terminal states. These hooks enable external monitoring and automation.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[8],
    codeSnippet: {
      title: "Task Management System",
      language: "typescript",
      code: `// Simplified from Claude Code's task system

type TaskStatus = "pending" | "in_progress" | "completed" | "failed" | "killed";
type TaskType = "local_agent" | "local_bash" | "remote_agent" | "in_process_teammate";

interface TaskState {
  id: string;
  type: TaskType;
  status: TaskStatus;
  description: string;
  startTime: number;
  endTime?: number;
  outputFile: string;   // disk-backed output
  outputOffset: number; // stream offset
}

class TaskBoard {
  private tasks = new Map<string, TaskState>();

  create(type: TaskType, description: string): TaskState {
    const task: TaskState = {
      id: crypto.randomUUID().slice(0, 8),
      type,
      status: "pending",
      description,
      startTime: Date.now(),
      outputFile: \`/tmp/tasks/\${this.id}.output\`,
      outputOffset: 0,
    };
    this.tasks.set(task.id, task);

    // Fire lifecycle hook
    executeHook("TaskCreated", { taskId: task.id, type, description });
    return task;
  }

  update(id: string, status: TaskStatus) {
    const task = this.tasks.get(id);
    if (!task) return;

    task.status = status;
    if (isTerminal(status)) {
      task.endTime = Date.now();
      executeHook("TaskCompleted", {
        taskId: id,
        status,
        duration: task.endTime - task.startTime,
      });
    }
  }

  list(filter?: { status?: TaskStatus }): TaskState[] {
    const tasks = [...this.tasks.values()];
    if (filter?.status) return tasks.filter((t) => t.status === filter.status);
    return tasks;
  }
}

function isTerminal(status: TaskStatus): boolean {
  return status === "completed" || status === "failed" || status === "killed";
}`,
    },
    keyFiles: [
      "src/Task.ts — Task base types and ID generation",
      "src/tasks/types.ts — TaskState union type",
      "src/tasks/LocalAgentTask/ — Agent task orchestration",
      "src/tasks/LocalShellTask/ — Shell command tracking",
      "src/tools/TaskCreateTool/ — Create task tool",
    ],
    learningObjectives: [
      "Design a task board with state machine transitions",
      "Implement file-backed task output for memory efficiency",
      "Fire lifecycle hooks on task state changes",
      "Track multiple concurrent tasks of different types",
    ],
  },
  {
    id: 9,
    title: "Background Tasks",
    subtitle: "Keep thinking while slow operations run",
    difficulty: "advanced",
    estimatedFiles: "~8 files",
    overview:
      "Not every operation should block the agent. Background tasks run shell commands, subagent queries, and remote executions asynchronously. The agent continues its main loop while background work progresses. A notification queue surfaces results when they complete, and the agent can check task status or read output at any time.",
    keyConceptsIntro:
      "Background execution lets the agent parallelize work. Multiple subagents can explore different parts of a codebase simultaneously while the coordinator plans the next steps.",
    concepts: [
      {
        title: "LocalAgentTask",
        description:
          "A subagent running its own query() loop in the background. It has isolated context, streams progress via hooks, and writes output to disk. The parent agent is notified when it completes.",
      },
      {
        title: "LocalShellTask",
        description:
          "A shell command running as a child process. Output is captured to disk. Supports timeout handling and abort signals. Used for long-running builds, tests, or scripts.",
      },
      {
        title: "Notification Queue",
        description:
          "Background task completions are queued as notifications. The agent receives them on its next turn as system messages, similar to how emails arrive in an inbox. The agent decides when to process them.",
      },
      {
        title: "Task Output Streaming",
        description:
          "TaskOutput reads from a task's output file with offset-based pagination. This lets the agent peek at partial results before a task completes, useful for monitoring long-running builds.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[9],
    codeSnippet: {
      title: "Background Task Execution",
      language: "typescript",
      code: `// Simplified from LocalAgentTask and notification system

class BackgroundManager {
  private notifications: Notification[] = [];

  async spawnAgent(
    prompt: string,
    parentContext: ToolUseContext,
  ): Promise<string> {
    const taskId = taskBoard.create("local_agent", prompt).id;

    // Run in background — don't await
    this.runAgentAsync(taskId, prompt, parentContext);
    return taskId;
  }

  private async runAgentAsync(
    taskId: string,
    prompt: string,
    parentContext: ToolUseContext,
  ) {
    const ctx = createSubagentContext(parentContext, taskId);
    taskBoard.update(taskId, "in_progress");

    try {
      const result = await runSubagent(prompt, ctx);

      // Write result to disk
      await Bun.write(taskBoard.get(taskId).outputFile, result);
      taskBoard.update(taskId, "completed");

      // Queue notification for parent
      this.notifications.push({
        taskId,
        type: "task_completed",
        summary: result.slice(0, 500),
      });
    } catch (err) {
      taskBoard.update(taskId, "failed");
      this.notifications.push({
        taskId,
        type: "task_failed",
        summary: String(err),
      });
    }
  }

  // Called each turn — inject pending notifications
  drainNotifications(): string | null {
    if (this.notifications.length === 0) return null;

    const msgs = this.notifications.map(
      (n) => \`<task-notification>
  Task \${n.taskId}: \${n.type}
  \${n.summary}
</task-notification>\`
    );
    this.notifications = [];
    return msgs.join("\\n");
  }
}`,
    },
    keyFiles: [
      "src/tasks/LocalAgentTask/LocalAgentTask.tsx — Background agent orchestration",
      "src/tasks/LocalShellTask/LocalShellTask.tsx — Background shell tasks",
      "src/context/NotificationContext.ts — Notification queue",
      "src/tools/TaskOutputTool/ — Read task output with pagination",
    ],
    learningObjectives: [
      "Run agent subprocesses without blocking the main loop",
      "Queue notifications for completed background tasks",
      "Stream partial output from long-running operations",
      "Coordinate multiple background tasks with a notification inbox",
    ],
  },
  {
    id: 10,
    title: "Agent Teams",
    subtitle: "Teammates, mailboxes, and a coordinator",
    difficulty: "advanced",
    estimatedFiles: "~15 files",
    overview:
      "For large tasks, a single agent isn't enough. Claude Code supports agent teams: a coordinator spawns persistent teammates via TeamCreateTool, communicates via SendMessage through file-based mailboxes, and orchestrates work with a specialized system prompt. Each teammate has a role (Explorer, Implementer), a restricted tool set, and runs its own query loop. The coordinator's prompt says 'you orchestrate workers' and only has AgentTool, SendMessageTool, and TaskStopTool.",
    keyConceptsIntro:
      "Agent teams turn a single AI assistant into a software engineering team. The coordinator plans, the workers execute, and the mailbox system keeps them in sync.",
    concepts: [
      {
        title: "Coordinator Mode",
        description:
          "When enabled, the system prompt changes to 'you orchestrate workers.' The coordinator only has 3 tools: AgentTool (spawn), SendMessageTool (communicate), TaskStopTool (terminate). All actual work is delegated to workers.",
      },
      {
        title: "SendMessage & Mailbox",
        description:
          "SendMessage delivers messages to teammates via file-based mailboxes (~/.claude/teams/name/inboxes/). Messages queue up and are delivered on the recipient's next poll. File locking with exponential backoff handles concurrency.",
      },
      {
        title: "In-Process Teammates",
        description:
          "Unlike one-shot subagents, teammates are persistent — they maintain state across messages. An InProcessTeammateTask keeps the teammate alive, ready to receive work via its mailbox. This avoids re-spinning context for repeated interactions.",
      },
      {
        title: "Worker Tool Filtering",
        description:
          "Workers get role-specific tool pools. An Explorer gets read-only tools (Glob, Grep, Read, Bash). An Implementer gets all tools except Agent and AskUser. The coordinator applies COORDINATOR_MODE_ALLOWED_TOOLS to itself.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[10],
    codeSnippet: {
      title: "Agent Team Coordination",
      language: "typescript",
      code: `// Simplified from coordinator and teammate system

const COORDINATOR_TOOLS = ["AgentTool", "SendMessageTool", "TaskStopTool"];

function getCoordinatorSystemPrompt(): string {
  return \`You are a coordinator. You orchestrate workers to complete tasks.

Available tools: AgentTool (spawn workers), SendMessage (communicate),
TaskStop (terminate workers).

Delegate ALL implementation work to workers. You plan, they execute.\`;
}

// File-based mailbox for inter-agent communication
class Mailbox {
  private basePath: string;

  constructor(teamName: string) {
    this.basePath = \`~/.claude/teams/\${teamName}/inboxes\`;
  }

  async send(to: string, message: string) {
    const inboxPath = \`\${this.basePath}/\${to}.json\`;

    // File locking with exponential backoff
    await withFileLock(inboxPath, async () => {
      const inbox = await readJSON(inboxPath).catch(() => []);
      inbox.push({
        from: "coordinator",
        content: message,
        timestamp: Date.now(),
      });
      await writeJSON(inboxPath, inbox);
    });
  }

  async receive(agentName: string): Promise<Message[]> {
    const inboxPath = \`\${this.basePath}/\${agentName}.json\`;

    return withFileLock(inboxPath, async () => {
      const inbox = await readJSON(inboxPath).catch(() => []);
      await writeJSON(inboxPath, []); // drain
      return inbox;
    });
  }
}

// TeamCreate spawns a persistent teammate
const TeamCreateTool = buildTool({
  name: "TeamCreate",
  inputSchema: z.object({
    name: z.string(),
    role: z.enum(["explorer", "implementer"]),
  }),
  async call(input, ctx) {
    const teammate = new InProcessTeammate({
      name: input.name,
      tools: getToolsForRole(input.role),
      mailbox: new Mailbox(ctx.teamName),
    });
    teammate.start(); // begins polling mailbox
    return { text: \`Teammate '\${input.name}' created as \${input.role}\` };
  },
});`,
    },
    keyFiles: [
      "src/coordinator/coordinatorMode.ts — Coordinator system prompt and mode",
      "src/tools/TeamCreateTool/ — Spawn persistent teammates",
      "src/tools/SendMessageTool/ — Inter-agent mailbox messaging",
      "src/tasks/InProcessTeammateTask/ — Persistent teammate state",
      "src/constants/tools.ts — COORDINATOR_MODE_ALLOWED_TOOLS",
    ],
    learningObjectives: [
      "Build a coordinator that delegates work to specialized workers",
      "Implement file-based mailbox IPC with locking",
      "Create persistent teammates that maintain state across messages",
      "Filter tool pools by agent role (explorer vs implementer)",
    ],
  },
  {
    id: 11,
    title: "Autonomous Agents",
    subtitle: "Scan the board, claim tasks, govern yourself",
    difficulty: "advanced",
    estimatedFiles: "~10 files",
    overview:
      "The final level of agent sophistication: autonomous operation. Claude Code's auto-mode uses an LLM-based classifier to evaluate whether tool calls are safe to auto-approve, eliminating the need for human confirmation on routine operations. Proactive execution (dream tasks) lets the agent initiate work without being asked. Self-governance means agents can scan the task board, claim unclaimed tasks, and release them on timeout.",
    keyConceptsIntro:
      "Autonomous agents reduce human overhead from 'approve every action' to 'review the results.' This requires trust built on classifiers, budgets, and governance rules.",
    concepts: [
      {
        title: "Auto-Mode Classifier",
        description:
          "The yoloClassifier evaluates the full conversation transcript to determine if a tool call is safe. It uses a 2-stage XML evaluation (fast check + thinking mode) and returns confidence levels (high/medium/low). High-confidence approvals bypass the user dialog.",
      },
      {
        title: "Proactive Execution",
        description:
          "Dream tasks let the agent initiate work proactively — based on file watchers that detect changes, cron-triggered schedules, or the agent's own initiative. The agent creates tasks and begins work without explicit user instruction.",
      },
      {
        title: "Task Board Self-Governance",
        description:
          "Autonomous teammates scan the task board for unclaimed pending tasks, claim them by setting status to in_progress and owner to their agent ID, execute the work, and release the task on completion or timeout. This enables fully autonomous multi-agent workflows.",
      },
      {
        title: "Permission Layering",
        description:
          "Safety comes from layers: hooks first (fast, local rules), then the classifier (LLM inference), then user dialog (if neither approved). Each layer can short-circuit. Deny rules always win — no classifier can override an explicit deny.",
      },
    ],
    architectureAscii: "",
    mermaidDiagram: diagrams[11],
    codeSnippet: {
      title: "Auto-Mode Classifier",
      language: "typescript",
      code: `// Simplified from yoloClassifier.ts

interface ClassifierResult {
  decision: "approve" | "deny" | "ask";
  confidence: "high" | "medium" | "low";
  reason: string;
}

async function autoModeClassifier(
  tool: Tool,
  input: unknown,
  transcript: Message[],
): Promise<ClassifierResult> {
  // Stage 1: Fast XML evaluation
  const fastResult = await evaluateWithLLM({
    model: "claude-haiku",
    prompt: \`Given this conversation and tool call, is it safe to auto-approve?
Tool: \${tool.name}
Input: \${JSON.stringify(input)}

Respond with XML:
<decision>approve|deny|ask</decision>
<confidence>high|medium|low</confidence>
<reason>brief explanation</reason>\`,
    messages: transcript.slice(-10), // recent context
  });

  // Stage 2: If low confidence, use thinking mode for deeper analysis
  if (fastResult.confidence === "low") {
    return evaluateWithThinking(tool, input, transcript);
  }

  return fastResult;
}

// Self-governance: agents claim tasks from the board
async function autonomousTaskLoop(
  agent: Agent,
  taskBoard: TaskBoard,
) {
  while (!agent.abortSignal.aborted) {
    // Scan for unclaimed tasks
    const pending = taskBoard.list({ status: "pending" });
    const unclaimed = pending.filter((t) => !t.owner);

    if (unclaimed.length > 0) {
      // Claim the first matching task
      const task = unclaimed[0];
      taskBoard.update(task.id, "in_progress");
      taskBoard.setOwner(task.id, agent.id);

      try {
        await agent.execute(task);
        taskBoard.update(task.id, "completed");
      } catch {
        taskBoard.update(task.id, "failed");
      }
    }

    // Poll interval
    await Bun.sleep(1000);
  }
}`,
    },
    keyFiles: [
      "src/utils/permissions/yoloClassifier.ts — Auto-mode transcript classifier",
      "src/utils/permissions/bashClassifier.ts — Bash-specific safety classifier",
      "src/hooks/toolPermission/ — Permission decision layering",
      "src/types/permissions.ts — Permission modes and decision types",
    ],
    learningObjectives: [
      "Build an LLM-based classifier for auto-approving safe operations",
      "Implement proactive agent execution (dream tasks, file watchers)",
      "Design self-governing agents that claim and release tasks",
      "Layer permission checks: hooks → classifier → user dialog",
    ],
  },
];
