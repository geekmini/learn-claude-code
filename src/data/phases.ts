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
    title: "CLI Bootstrap & Terminal UI",
    subtitle: "The foundation — a REPL that feels alive",
    difficulty: "beginner",
    estimatedFiles: "~15 files",
    overview:
      "Claude Code is a React app — but it runs in your terminal. It uses the `commander` package for CLI argument parsing and Ink (a custom React reconciler for terminals) to render a rich interactive UI with colors, spinners, and scrollable output. Everything is TypeScript end-to-end. The entry point bootstraps fast paths for simple flags like --version, then lazy-loads the heavy REPL module.",
    keyConceptsIntro:
      "Understanding how a terminal can run React components is the first mental shift.",
    concepts: [
      {
        title: "Commander (TypeScript CLI Framework)",
        description:
          "Parses CLI arguments (--model, --print, --continue) and dispatches to the right handler. Supports subcommands (mcp, plugin, auth) and pre-action hooks for initialization.",
      },
      {
        title: "Ink — React for Terminals",
        description:
          "A custom React reconciler that renders JSX to ANSI escape sequences. Components like <Box>, <Text>, and custom ones like <Spinner> render to terminal cells. Uses Yoga layout engine for flexbox in the terminal.",
      },
      {
        title: "REPL Loop Architecture",
        description:
          "The core loop: render PromptInput → user types → handlePromptSubmit() → call API → stream response → execute tools → loop. This is a React component lifecycle, not a while loop.",
      },
      {
        title: "Fast Path Bootstrapping",
        description:
          "Performance optimization: simple flags (--version, --help) exit before loading heavy modules. Profiling checkpoints track startup time at each stage. Dynamic imports defer ~135ms of module loading.",
      },
    ],
    architectureAscii: `
  CLI Entry Point (entrypoints/cli.tsx)
  =============================================

  Fast Paths          Full Bootstrap
  ----------          ----------------------------------------
  --version           +---------------------+
  --help              |  Commander (TS)     |
  --daemon            |  Program Setup      |
                      +---------+-----------+
                                |
                                v
                      +---------------------+
                      |  main.tsx           |
                      |  Init + Options     |
                      +---------+-----------+
                                |
                                v
                      +---------------------+
                      |  REPL.tsx (React)   |
                      |                     |
                      |  [PromptInput] --------> User Input
                      |       |             |
                      |       v             |
                      |  [query()] ------------> API Call
                      |       |             |
                      |       v             |
                      |  [Tool Exec] ----------> Side Effects
                      |       |             |
                      |       v             |
                      |  Loop back to       |
                      |  PromptInput        |
                      +---------------------+
`,
    mermaidDiagram: diagrams[1],
    codeSnippet: {
      title: "Simplified REPL Loop (React + Ink)",
      language: "typescript",
      code: `import { render, Box, Text } from "ink";
import { useState } from "react";

// The REPL is a React component, not a while loop
function REPL() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  async function handleSubmit(userInput: string) {
    // 1. Add user message to conversation
    setMessages(prev => [...prev, { role: "user", content: userInput }]);
    setIsStreaming(true);

    // 2. Call the LLM API (streaming)
    const stream = await query({
      messages: [...messages, { role: "user", content: userInput }],
      tools: getTools(),
      systemPrompt: buildSystemPrompt(),
    });

    // 3. Process streaming response + tool calls
    for await (const event of stream) {
      if (event.type === "text") {
        // Update assistant message in real-time
        setMessages(prev => updateLastAssistant(prev, event.text));
      } else if (event.type === "tool_use") {
        // Execute tool and feed result back
        const result = await executeTool(event.tool, event.input);
        setMessages(prev => [...prev, toolResultMessage(result)]);
      }
    }
    setIsStreaming(false);
    // Loop: React re-renders, PromptInput is shown again
  }

  return (
    <Box flexDirection="column">
      <MessageList messages={messages} />
      {isStreaming ? <Spinner /> : <PromptInput onSubmit={handleSubmit} />}
    </Box>
  );
}

// Boot the terminal app
render(<REPL />);`,
    },
    keyFiles: [
      "src/entrypoints/cli.tsx — CLI bootstrap with fast paths",
      "src/main.tsx — Commander program setup (~50 options)",
      "src/screens/REPL.tsx — Main REPL component (React + Ink)",
      "src/replLauncher.tsx — Wraps REPL in App provider",
      "src/ink/ink.tsx — Custom Ink renderer (reconciler, layout)",
      "src/ink/reconciler.ts — React fiber reconciler for terminal",
    ],
    learningObjectives: [
      "Set up a CLI with Commander in TypeScript that parses arguments",
      "Render React components in a terminal using Ink",
      "Build an input → process → display loop as React state",
      "Implement fast-path bootstrapping for instant responses",
    ],
  },
  {
    id: 2,
    title: "LLM Integration & Streaming",
    subtitle: "Talk to Claude — one token at a time",
    difficulty: "beginner",
    estimatedFiles: "~8 files",
    overview:
      "The core of any AI coding assistant is its API client. Claude Code calls the Anthropic Messages API with streaming enabled, processing Server-Sent Events (SSE) as they arrive. Messages are normalized between internal format and API format, with careful attention to prompt caching boundaries that save significant cost.",
    keyConceptsIntro:
      "Streaming is not optional — it's fundamental to the UX. Users see tokens appear in real-time.",
    concepts: [
      {
        title: "Anthropic Messages API",
        description:
          "The API takes a system prompt, message array, and tool definitions. Returns a stream of events: content_block_start, content_block_delta (text chunks), content_block_stop, and message_stop with usage stats.",
      },
      {
        title: "SSE Streaming Protocol",
        description:
          "Server-Sent Events deliver response tokens incrementally. Each event has a type and data field. The client accumulates deltas into a complete AssistantMessage, updating the UI after each chunk.",
      },
      {
        title: "Message Normalization",
        description:
          "Internal messages (UserMessage, AssistantMessage, ToolResultMessage) are converted to/from API format via normalizeMessagesForAPI(). This handles stripping metadata, pairing tool results, and managing attachments.",
      },
      {
        title: "Prompt Caching Strategy",
        description:
          "The system prompt is split at SYSTEM_PROMPT_DYNAMIC_BOUNDARY. Static sections (tool descriptions, base instructions) are cached with 'global' scope across all users. Dynamic sections (user context, AGENTS.md) use session-scoped caching.",
      },
    ],
    architectureAscii: `
  API Request Flow
  =============================================

  +-----------------------------------+
  | Build Request                     |
  |  - System Prompt (static + dyn)   |
  |  - Messages (normalized)          |
  |  - Tools (filtered by perms)      |
  |  - Config (model, max_tokens)     |
  +----------------+------------------+
                   |
                   v
  +-----------------------------------+
  | Anthropic Messages API            |
  | POST /v1/messages (streaming)     |
  +----------------+------------------+
                   |
                   v
  +-----------------------------------+
  | SSE Event Stream                  |
  |  - message_start                  |
  |  - content_block_start            |
  |  - content_block_delta -------> UI update
  |  - content_block_stop            |
  |  - message_stop + usage ------> Cost tracking
  +----------------+------------------+
                   |
                   v
  +-----------------------------------+
  | AssistantMessage                  |
  |  - text blocks                    |
  |  - tool_use blocks --------> Tool Execution
  |  - stop_reason                    |
  +-----------------------------------+


  Prompt Cache Boundary
  ---------------------
  [ STATIC  - cross-org cache      ]  <-- Same for all users
  [   * Tool descriptions           ]      Cached 5min-1hr
  [   * Base system instructions    ]
  [.................................]
  [ DYNAMIC - per-session           ]  <-- Changes per user/turn
  [   * AGENTS.md content           ]
  [   * Git context, current date   ]
  [.................................]
`,
    mermaidDiagram: diagrams[2],
    codeSnippet: {
      title: "Streaming API Client",
      language: "typescript",
      code: `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// The query function is an async generator — it yields events
async function* query(config: QueryConfig) {
  const { systemPrompt, messages, tools, model } = config;

  // Split system prompt for cache optimization
  const [staticPrompt, dynamicPrompt] = splitAtCacheBoundary(systemPrompt);

  const stream = client.messages.stream({
    model: model ?? "claude-sonnet-4-20250514",
    max_tokens: 16384,
    system: [
      { type: "text", text: staticPrompt, cache_control: { type: "ephemeral" } },
      { type: "text", text: dynamicPrompt },
    ],
    messages: normalizeForAPI(messages),
    tools: tools.map(toolToAPISchema),
  });

  // Process SSE events as they arrive
  for await (const event of stream) {
    switch (event.type) {
      case "content_block_delta":
        if (event.delta.type === "text_delta") {
          yield { type: "text", text: event.delta.text };
        } else if (event.delta.type === "input_json_delta") {
          yield { type: "tool_input_delta", delta: event.delta.partial_json };
        }
        break;
      case "content_block_stop":
        yield { type: "block_complete", index: event.index };
        break;
      case "message_stop":
        // Extract usage for cost tracking
        const usage = stream.currentMessage().usage;
        yield { type: "done", usage };
        break;
    }
  }
}`,
    },
    keyFiles: [
      "src/services/api/claude.ts — API client with streaming",
      "src/query.ts — Query orchestrator (async generator)",
      "src/utils/api.ts — Message normalization functions",
      "src/constants/prompts.ts — System prompt with cache boundary",
    ],
    learningObjectives: [
      "Call the Anthropic Messages API with streaming",
      "Process SSE events into a coherent response",
      "Normalize messages between internal and API formats",
      "Implement prompt caching with static/dynamic boundaries",
    ],
  },
  {
    id: 3,
    title: "System Prompt & AGENTS.md",
    subtitle: "Instructions that shape behavior",
    difficulty: "beginner",
    estimatedFiles: "~10 files",
    overview:
      "The system prompt is not a static string — it's a dynamically composed document built from multiple sections. AGENTS.md files (analogous to CLAUDE.md) are discovered by walking the filesystem from the current directory up to root, giving each project custom instructions. The prompt includes user context (OS, shell, git branch) and is designed with caching boundaries to minimize API costs.",
    keyConceptsIntro:
      "The prompt is the soul of the agent. How it's built determines everything the agent can and cannot do.",
    concepts: [
      {
        title: "Composable Prompt Sections",
        description:
          "The system prompt is built from memoized sections: intro, system info, task guidelines, tool docs, MCP instructions, language preferences, and output style. Each section is computed once and cached until /clear or /compact.",
      },
      {
        title: "AGENTS.md Discovery & Loading",
        description:
          "Files are discovered by walking up the directory tree: project-level (./AGENTS.md, ./.claude/AGENTS.md), user-level (~/.claude/AGENTS.md), and managed (/etc/claude-code/AGENTS.md). Closer files have higher priority. Supports @include directives for composition.",
      },
      {
        title: "@include Directive System",
        description:
          "AGENTS.md files can reference other files via @path syntax. A lexer-based extractor processes these from leaf text nodes (skipping code blocks). Supports relative (@./path), home (@~/path), and absolute (@/path) references.",
      },
      {
        title: "Context Injection",
        description:
          "Each turn prepends dynamic context: git status (branch, changes, recent commits), current date, working directory info. This is memoized per-conversation but invalidated on /clear.",
      },
    ],
    architectureAscii: `
  buildSystemPrompt()
  =============================================

  STATIC (cached globally, cross-org)
  +-------------------------------------------+
  |  getIntroSection()                        |
  |  getSystemSection()                       |
  |    - Tool descriptions                    |
  |    - Permission rules                     |
  |  getDoingTasksSection()                   |
  |  getMcpInstructionsSection()              |
  |  getOutputStyleSection()                  |
  +-------------------------------------------+
          ~~~~ CACHE BOUNDARY ~~~~
  DYNAMIC (per-user, per-session)
  +-------------------------------------------+
  |  getUserContext()                          |
  |    - AGENTS.md content                    |
  |  getSystemContext()                        |
  |    - Git branch/status                    |
  |    - Current date                          |
  |  appendedPrompts (plugins)                |
  +-------------------------------------------+


  AGENTS.md Discovery (bottom-up walk)
  -------------------------------------
  /etc/claude-code/AGENTS.md     (managed)
  ~/.claude/AGENTS.md            (user)
  /project/AGENTS.md             (project)
  /project/.claude/AGENTS.md     (project)
  /project/.claude/rules/*.md    (rules)
  /project/AGENTS.local.md       (local)

  Each file can @include other files:
    @./coding-standards.md
    @~/shared-rules.md
`,
    mermaidDiagram: diagrams[3],
    codeSnippet: {
      title: "System Prompt Builder with AGENTS.md Discovery",
      language: "typescript",
      code: `import { memoize } from "lodash-es";
import * as fs from "fs";
import * as path from "path";

// Memoized sections — computed once, cached until /clear
const getIntroSection = memoize(() =>
  \`You are an AI coding assistant. Use tools to help the user.\`
);

const getToolSection = memoize((tools: Tool[]) =>
  tools.map(t => \`- \${t.name}: \${t.description()}\`).join("\\n")
);

// Walk filesystem to discover AGENTS.md files
function discoverAgentsMd(cwd: string): string[] {
  const files: string[] = [];
  let dir = cwd;

  while (true) {
    // Check multiple locations per directory
    for (const candidate of [
      path.join(dir, "AGENTS.md"),
      path.join(dir, ".claude", "AGENTS.md"),
    ]) {
      if (fs.existsSync(candidate)) {
        files.push(candidate);
      }
    }

    const parent = path.dirname(dir);
    if (parent === dir) break; // reached root
    dir = parent;
  }

  // Add user-level and managed files
  const home = process.env.HOME!;
  if (fs.existsSync(path.join(home, ".claude", "AGENTS.md"))) {
    files.push(path.join(home, ".claude", "AGENTS.md"));
  }

  return files.reverse(); // closest to cwd = highest priority (last)
}

// Process @include directives
function processIncludes(content: string, baseDir: string): string {
  return content.replace(/@(\\.\\/[^\\s]+|~\\/[^\\s]+|\\/[^\\s]+)/g, (_, p) => {
    const resolved = p.startsWith("~/")
      ? path.join(process.env.HOME!, p.slice(2))
      : path.resolve(baseDir, p);
    return fs.existsSync(resolved) ? fs.readFileSync(resolved, "utf8") : "";
  });
}

// Compose the full system prompt
function buildSystemPrompt(tools: Tool[], cwd: string): string {
  const staticPart = [
    getIntroSection(),
    getToolSection(tools),
  ].join("\\n\\n");

  const agentFiles = discoverAgentsMd(cwd);
  const agentsContent = agentFiles
    .map(f => processIncludes(fs.readFileSync(f, "utf8"), path.dirname(f)))
    .join("\\n\\n---\\n\\n");

  const dynamicPart = [
    agentsContent,
    \`Current directory: \${cwd}\`,
    \`Date: \${new Date().toISOString().split("T")[0]}\`,
  ].join("\\n\\n");

  return staticPart + "\\n\\n" + dynamicPart;
}`,
    },
    keyFiles: [
      "src/constants/prompts.ts — Prompt sections and cache boundary",
      "src/constants/systemPromptSections.ts — Memoized section builders",
      "src/utils/systemPrompt.ts — Prompt composition logic",
      "src/utils/claudemd.ts — CLAUDE.md discovery and @include processing",
      "src/context.ts — User/system context gathering",
    ],
    learningObjectives: [
      "Build a composable system prompt from memoized sections",
      "Implement filesystem walking to discover instruction files",
      "Process @include directives for modular configurations",
      "Design cache boundaries to optimize API costs",
    ],
  },
  {
    id: 4,
    title: "Tool Framework",
    subtitle: "Teach your agent to act on the world",
    difficulty: "intermediate",
    estimatedFiles: "~12 files",
    overview:
      "Tools are how the agent interacts with the real world. Claude Code defines a rich Tool interface with Zod schema validation, permission checks, concurrency flags, and progress reporting. The buildTool() factory creates complete tools from partial definitions with safe defaults. Tools are registered in a central registry and filtered based on context.",
    keyConceptsIntro:
      "The tool interface is the contract between the LLM and your system. Get it right, and everything else follows.",
    concepts: [
      {
        title: "Tool Interface & buildTool()",
        description:
          "Each tool defines: name, inputSchema (Zod), description, call() executor, isConcurrencySafe(), isReadOnly(), checkPermissions(). The buildTool() factory fills in safe defaults so you only define what's unique.",
      },
      {
        title: "Zod Schema Validation",
        description:
          "Tool inputs are validated against Zod schemas before execution. The schema is also converted to JSON Schema for the API's tool definitions. This gives both runtime validation and type-safe tool implementations.",
      },
      {
        title: "Tool Registry & Filtering",
        description:
          "getAllBaseTools() returns all tools. getTools() filters by: permission deny rules, feature flags, simple mode (only Bash/Read/Edit), and agent type restrictions. MCP tools are merged in via assembleToolPool().",
      },
      {
        title: "Tool Result Handling",
        description:
          "Tools return { data, newMessages?, contextModifier? }. Results under maxResultSizeChars are sent inline to the API. Larger results are persisted to disk and the API receives a file path reference instead.",
      },
    ],
    architectureAscii: `
  Tool System Architecture
  =============================================

  Tool Interface
  +-----------------------------------+
  | name: string                      |
  | inputSchema: ZodSchema            |
  | description(): string             |
  | call(input, ctx): ToolResult      |
  | isConcurrencySafe(): boolean      |
  | isReadOnly(): boolean             |
  | checkPermissions(): PermResult    |
  | validateInput(): ValidationRes    |
  | maxResultSizeChars: number        |
  +-----------------------------------+
                  ^
                  | buildTool()
                  | (fills defaults)
  +-----------------------------------+
  |        Tool Definitions           |
  |  BashTool  FileReadTool  Grep     |
  |  FileEdit  FileWrite  GlobTool    |
  |  AgentTool  MCPTool  WebFetch     |
  +----------------+------------------+
                   |
                   v
  +-----------------------------------+
  |        Tool Registry              |
  |  getAllBaseTools() -> Tool[]       |
  |  getTools(perms)  -> Tool[]       |
  |  assembleToolPool(+MCP) -> Tool[] |
  +----------------+------------------+
                   |
                   v
  +-----------------------------------+
  |    Tool Execution Pipeline        |
  |  1. Parse tool_use from API       |
  |  2. Validate input (Zod)          |
  |  3. Check permissions             |
  |  4. Run pre-tool hooks            |
  |  5. Execute tool.call()           |
  |  6. Run post-tool hooks           |
  |  7. Handle result (inline/disk)   |
  +-----------------------------------+
`,
    mermaidDiagram: diagrams[4],
    codeSnippet: {
      title: "Tool Interface and Factory",
      language: "typescript",
      code: `import { z } from "zod";

// Core tool interface (simplified from Claude Code's Tool.ts)
interface Tool<Input = unknown> {
  name: string;
  description(): string;
  inputSchema: z.ZodSchema<Input>;
  call(input: Input, context: ToolContext): Promise<ToolResult>;
  isConcurrencySafe(): boolean;
  isReadOnly(): boolean;
  checkPermissions(input: Input): PermissionResult;
  maxResultSizeChars: number;
}

type ToolResult<T = string> = {
  data: T;
  newMessages?: Message[];
  contextModifier?: (ctx: ToolContext) => ToolContext;
};

// Safe defaults — you only define what's unique
const TOOL_DEFAULTS = {
  isConcurrencySafe: () => false,
  isReadOnly: () => false,
  checkPermissions: () => ({ behavior: "allow" as const }),
  maxResultSizeChars: 50_000,
};

// Factory: merge your definition with defaults
function buildTool<Input>(def: Partial<Tool<Input>> & {
  name: string;
  inputSchema: z.ZodSchema<Input>;
  call: Tool<Input>["call"];
  description: Tool<Input>["description"];
}): Tool<Input> {
  return { ...TOOL_DEFAULTS, ...def };
}

// Example: define a simple tool
const GlobTool = buildTool({
  name: "Glob",
  inputSchema: z.object({
    pattern: z.string().describe("Glob pattern like **/*.ts"),
    path: z.string().optional(),
  }),
  description: () => "Fast file pattern matching",
  isConcurrencySafe: () => true,  // Read-only, safe to parallelize
  isReadOnly: () => true,
  async call(input, ctx) {
    const files = await glob(input.pattern, { cwd: input.path ?? ctx.cwd });
    return { data: files.join("\\n") };
  },
});`,
    },
    keyFiles: [
      "src/Tool.ts — Tool interface, ToolResult, ToolContext types",
      "src/tools.ts — Tool registry (getAllBaseTools, getTools, assembleToolPool)",
      "src/constants/tools.ts — Tool filtering and preset logic",
      "src/services/tools/toolExecution.ts — Execution pipeline",
      "src/utils/toolResultStorage.ts — Large result persistence",
    ],
    learningObjectives: [
      "Design a tool interface with schema validation",
      "Build a tool factory with safe defaults",
      "Implement a tool registry with filtering",
      "Handle tool results (inline vs. disk persistence)",
    ],
  },
  {
    id: 5,
    title: "Core Tools — File Operations",
    subtitle: "Read, write, search — the developer's toolkit",
    difficulty: "intermediate",
    estimatedFiles: "~20 files",
    overview:
      "The file tools are the most-used tools in Claude Code. FileRead handles text files, PDFs, images, and Jupyter notebooks. FileEdit does surgical string replacements (not line-based patches). Glob uses fast pattern matching, and Grep wraps ripgrep for content search. Each tool has careful permission checks and result size management.",
    keyConceptsIntro:
      "These tools turn the LLM from a chatbot into a code editor. The edit model (exact string replacement) is key to reliability.",
    concepts: [
      {
        title: "FileRead — Multi-Format Reader",
        description:
          "Reads text files with line numbers (cat -n format), PDFs with page ranges, images (resized for the LLM), and Jupyter notebooks with cell outputs. Has maxResultSizeChars: Infinity to prevent disk persistence of read content.",
      },
      {
        title: "FileEdit — Exact String Replacement",
        description:
          "Takes old_string and new_string. The old_string must be unique in the file (or use replace_all flag). This is more reliable than line-based edits because it's immune to line number drift. Generates diffs for preview.",
      },
      {
        title: "Glob — Fast Pattern Matching",
        description:
          "Supports glob patterns like **/*.ts. Concurrent-safe and read-only. Results sorted by modification time. Used by the LLM to discover files before reading them.",
      },
      {
        title: "Grep — Content Search via Ripgrep",
        description:
          "Full regex support with output modes: files_with_matches, content (with context lines), count. Filters by file type or glob pattern. The workhorse for finding code references.",
      },
    ],
    architectureAscii: `
  File Tools Ecosystem
  =============================================

  +------------+  +------------+  +------------+
  | FileRead   |  | FileEdit   |  | FileWrite  |
  |            |  |            |  |            |
  | * text     |  | * exact    |  | * full     |
  | * PDF      |  |   string   |  |   file     |
  | * image    |  |   match    |  |   write    |
  | * .ipynb   |  | * unique   |  | * backup   |
  | * offset   |  |   check    |  |            |
  | * limit    |  | * diff     |  |            |
  +------------+  +------------+  +------------+

  +------------+  +--------------------------+
  |   Glob     |  |          Grep            |
  |            |  |                          |
  | * **/*.ts  |  | * regex patterns         |
  | * fast     |  | * ripgrep backend        |
  | * sorted   |  | * context lines (-A/-B)  |
  |   by mtime |  | * output modes           |
  | * concurrent  |   (files/content/count)  |
  +------------+  +--------------------------+

  Edit Model (why exact string, not lines)
  -----------------------------------------
  old_string: "function add(a, b) {"
  new_string: "function add(a: number,
               b: number): number {"

  [*] Immune to line number drift
  [*] Works after other edits
  [*] Must be unique in file
  [*] Preserves surrounding code
`,
    mermaidDiagram: diagrams[5],
    codeSnippet: {
      title: "FileEdit Tool — Exact String Replacement",
      language: "typescript",
      code: `const FileEditTool = buildTool({
  name: "Edit",
  inputSchema: z.object({
    file_path: z.string().describe("Absolute path to file"),
    old_string: z.string().describe("Exact text to find"),
    new_string: z.string().describe("Replacement text"),
    replace_all: z.boolean().default(false),
  }),
  description: () => "Edit files via exact string replacement",
  isReadOnly: () => false,

  async call(input, ctx) {
    const content = await fs.readFile(input.file_path, "utf8");

    // Uniqueness check — critical for reliability
    const occurrences = countOccurrences(content, input.old_string);
    if (occurrences === 0) {
      throw new Error(\`old_string not found in \${input.file_path}\`);
    }
    if (occurrences > 1 && !input.replace_all) {
      throw new Error(
        \`old_string found \${occurrences} times. \\n\` +
        \`Provide more context to make it unique, or set replace_all: true\`
      );
    }

    // Apply the edit
    const newContent = input.replace_all
      ? content.replaceAll(input.old_string, input.new_string)
      : content.replace(input.old_string, input.new_string);

    await fs.writeFile(input.file_path, newContent);

    // Generate diff for display
    const diff = createUnifiedDiff(content, newContent, input.file_path);
    return { data: diff };
  },
});`,
    },
    keyFiles: [
      "src/tools/FileReadTool/FileReadTool.ts — Multi-format file reader",
      "src/tools/FileEditTool/FileEditTool.ts — Exact string replacement",
      "src/tools/FileWriteTool/FileWriteTool.ts — Full file writes",
      "src/tools/GlobTool/GlobTool.ts — Pattern matching",
      "src/tools/GrepTool/GrepTool.ts — Content search (ripgrep wrapper)",
    ],
    learningObjectives: [
      "Implement a file reader that handles multiple formats",
      "Build an exact-string-match edit tool with uniqueness validation",
      "Wrap external tools (ripgrep) as agent tools",
      "Design concurrent-safe read tools vs. exclusive write tools",
    ],
  },
  {
    id: 6,
    title: "Bash Tool & Sandboxing",
    subtitle: "Let the agent run commands — safely",
    difficulty: "advanced",
    estimatedFiles: "~18 files",
    overview:
      "The Bash tool is the most powerful and most dangerous tool. It executes shell commands with 23+ security validation checks that detect command injection, obfuscated flags, IFS manipulation, zsh-specific attacks, and more. A sandbox adapter wraps execution with file I/O, network, and process restrictions.",
    keyConceptsIntro:
      "Security is not bolted on — it's the core design constraint. Every command is validated before execution.",
    concepts: [
      {
        title: "Security Validation Pipeline",
        description:
          "23+ checks run before every command: incomplete command detection, obfuscated flags (base64/hex), shell metacharacters, dangerous variables, command substitution, zsh attacks, proc filesystem access, unicode whitespace, ANSI escapes, and more.",
      },
      {
        title: "Sandbox Adapter",
        description:
          "Uses @anthropic-ai/sandbox-runtime to wrap commands with: file I/O restrictions (read/write allowlists), network restrictions (block all except allowed hosts), process restrictions (limit to user's allowed tools), and environment variable sanitization.",
      },
      {
        title: "Working Directory Management",
        description:
          "Commands run in the user's working directory. The tool tracks cwd changes, validates paths are within allowed directories, and ensures relative paths resolve correctly.",
      },
      {
        title: "Command Classification",
        description:
          "Commands are classified as safe (read-only: find, grep, ls) or potentially dangerous. Safe commands may skip the sandbox. This classification also feeds into the permission system's auto-approve logic.",
      },
    ],
    architectureAscii: `
  Bash Tool Security Pipeline
  =============================================

  User Command: "git status && rm -rf /"
                |
                v
  +-----------------------------------+
  |   Security Validation (23+)       |
  |                                   |
  |   1. Incomplete commands          |
  |   2. JQ system functions          |
  |   3. Obfuscated flags             |
  |   4. Shell metacharacters         |
  |   5. Dangerous variables          |
  |   6. Command substitution         |
  |   7. Zsh-specific attacks         |
  |   8. Input/output redirect        |
  |   9. Process substitution         |
  |   10. Newline injection           |
  |   11. IFS manipulation            |
  |   12. Brace expansion             |
  |   13. Control characters          |
  |   14. Unicode whitespace          |
  |   15. ANSI escapes                |
  |   16. /proc access                |
  |   ...and more                     |
  |                                   |
  +--------+----------------+---------+
           | PASS           | FAIL
           v                v
  +--------------+   +--------------+
  | Sandbox      |   | BLOCKED      |
  | Adapter      |   | + Error      |
  |              |   +--------------+
  | * File I/O   |
  | * Networking |   Restrictions:
  | * Processes  |   * Allowlisted paths
  +---------+----+   * Blocked hosts
            |        * Limited processes
            v        * Sanitized env vars
  +--------------+
  | Execute      |
  | Command      |
  +--------------+
`,
    mermaidDiagram: diagrams[6],
    codeSnippet: {
      title: "Security Validation Pipeline",
      language: "typescript",
      code: `// Simplified from Claude Code's bashSecurity.ts
interface SecurityCheck {
  name: string;
  check(command: string): string | null; // null = pass, string = error
}

const SECURITY_CHECKS: SecurityCheck[] = [
  {
    name: "obfuscated_flags",
    check(cmd) {
      // Detect base64/hex encoded dangerous flags
      const decoded = tryDecodeObfuscated(cmd);
      if (decoded && isDangerousFlag(decoded)) {
        return \`Obfuscated dangerous flag detected: \${decoded}\`;
      }
      return null;
    },
  },
  {
    name: "command_substitution",
    check(cmd) {
      // Block $(cmd), \`cmd\`, <(cmd), >(cmd)
      if (/\\$\\(|\\$\\{|<\\(|>\\(/.test(cmd)) {
        return "Command substitution detected";
      }
      return null;
    },
  },
  {
    name: "ifs_injection",
    check(cmd) {
      if (/\\bIFS\\s*=/.test(cmd)) {
        return "IFS manipulation detected";
      }
      return null;
    },
  },
  // ... 20+ more checks
];

function validateCommand(command: string): { safe: boolean; error?: string } {
  for (const check of SECURITY_CHECKS) {
    const error = check.check(command);
    if (error) {
      return { safe: false, error: \`[\${check.name}] \${error}\` };
    }
  }
  return { safe: true };
}

// Classify for sandbox decision
function shouldUseSandbox(command: string): boolean {
  const safeCommands = ["ls", "cat", "head", "find", "grep", "git status"];
  return !safeCommands.some(safe => command.startsWith(safe));
}`,
    },
    keyFiles: [
      "src/tools/BashTool/BashTool.ts — Main Bash tool implementation",
      "src/tools/BashTool/bashSecurity.ts — 23+ security validation checks",
      "src/utils/sandbox/sandbox-adapter.ts — Sandbox runtime integration",
      "src/tools/BashTool/shouldUseSandbox.ts — Safe command classification",
    ],
    learningObjectives: [
      "Build a security validation pipeline for shell commands",
      "Implement sandbox isolation for command execution",
      "Classify commands as safe vs. potentially dangerous",
      "Handle output capture, timeouts, and error reporting",
    ],
  },
  {
    id: 7,
    title: "Streaming Tool Execution",
    subtitle: "Execute tools while the response is still arriving",
    difficulty: "advanced",
    estimatedFiles: "~8 files",
    overview:
      "Claude Code doesn't wait for the full API response before executing tools. As tool_use blocks stream in, the StreamingToolExecutor begins execution immediately. Concurrent-safe tools (reads, searches) run in parallel, while write tools get exclusive access. Results are buffered and emitted in the order they were requested, not executed.",
    keyConceptsIntro:
      "This is a major UX win — tools start running before the LLM finishes talking, saving seconds per turn.",
    concepts: [
      {
        title: "StreamingToolExecutor",
        description:
          "Receives tool_use blocks as they stream from the API. Partitions them: concurrent-safe tools (reads, glob, grep) run in parallel; write tools run exclusively. Max concurrency: configurable (default 10).",
      },
      {
        title: "Concurrency Partitioning",
        description:
          "partitionToolCalls() groups tools by concurrency safety. If all pending tools are concurrent-safe, they run together. One non-concurrent tool blocks siblings. Results are buffered and emitted in request order.",
      },
      {
        title: "Tool Input Streaming",
        description:
          "Tool inputs arrive as JSON deltas (input_json_delta events). The executor accumulates partial JSON until the block is complete, then parses and validates the full input before execution.",
      },
      {
        title: "Progress Reporting",
        description:
          "Long-running tools emit progress messages that yield immediately to the UI. This keeps the terminal alive during file searches or long bash commands.",
      },
    ],
    architectureAscii: `
  Streaming Tool Execution Flow
  =============================================

  API Stream
  +----------------------------------+
  | text_delta "I'll search..."      |
  | tool_use: Grep {pattern}    --+  |
  | tool_use: Glob {pattern}    --+  | Start
  | text_delta "and edit..."      |  | immediately
  | tool_use: FileEdit {..}     --+  |
  | message_stop                  |  |
  +-----------+----------------------+
              |
              v
  +--------------------------------------+
  |    StreamingToolExecutor             |
  |                                      |
  |  Concurrent-safe?                    |
  |    |                                 |
  |    +-- YES ---> +-----------+        |
  |    |            | Grep  (*) | parallel
  |    |            | Glob  (*) |        |
  |    |            +-----------+        |
  |    |                                 |
  |    +-- NO ----> +-----------+        |
  |                 | FileEdit  | exclusive
  |                 | (locked)  | (waits)
  |                 +-----------+        |
  |                                      |
  |  Result Buffer (ordered by request)  |
  |  [Grep ok] [Glob ok] [FileEdit ok]  |
  +------------------+-------------------+
                     |
                     v
  Results fed back as tool_result messages
  -> API continues with next turn
`,
    mermaidDiagram: diagrams[7],
    codeSnippet: {
      title: "Streaming Tool Executor (Simplified)",
      language: "typescript",
      code: `class StreamingToolExecutor {
  private pendingResults: Map<string, Promise<ToolResult>> = new Map();
  private completedResults: Map<string, ToolResult> = new Map();
  private maxConcurrency = 10;

  async* execute(
    toolCalls: ToolCall[],
    tools: Map<string, Tool>,
    ctx: ToolContext
  ): AsyncGenerator<ExecutionEvent> {
    // Partition by concurrency safety
    const { concurrent, exclusive } = partitionToolCalls(toolCalls, tools);

    // Run concurrent-safe tools in parallel
    const concurrentPromises = concurrent.map(async (call) => {
      const tool = tools.get(call.name)!;
      yield* this.runWithProgress(tool, call, ctx);
    });

    // Wait for all concurrent tools
    await Promise.all(concurrentPromises);

    // Run exclusive tools serially
    for (const call of exclusive) {
      const tool = tools.get(call.name)!;
      yield* this.runWithProgress(tool, call, ctx);
    }

    // Emit results in original request order
    for (const call of toolCalls) {
      const result = this.completedResults.get(call.id)!;
      yield { type: "tool_result", callId: call.id, result };
    }
  }

  private async* runWithProgress(tool: Tool, call: ToolCall, ctx: ToolContext) {
    yield { type: "tool_start", name: tool.name, callId: call.id };

    try {
      const result = await tool.call(call.input, ctx);
      this.completedResults.set(call.id, result);
      yield { type: "tool_complete", callId: call.id };
    } catch (error) {
      yield { type: "tool_error", callId: call.id, error };
    }
  }
}

function partitionToolCalls(calls: ToolCall[], tools: Map<string, Tool>) {
  const concurrent: ToolCall[] = [];
  const exclusive: ToolCall[] = [];

  for (const call of calls) {
    const tool = tools.get(call.name)!;
    if (tool.isConcurrencySafe()) {
      concurrent.push(call);
    } else {
      exclusive.push(call);
    }
  }

  return { concurrent, exclusive };
}`,
    },
    keyFiles: [
      "src/services/tools/StreamingToolExecutor.ts — Core executor with concurrency",
      "src/services/tools/toolExecution.ts — Execution pipeline and orchestration",
      "src/services/tools/toolOrchestration.ts — Tool call partitioning",
      "src/services/tools/toolHooks.ts — Pre/post execution hooks",
    ],
    learningObjectives: [
      "Execute tools from a streaming API response",
      "Implement concurrent vs. exclusive tool execution",
      "Buffer and order results correctly",
      "Report progress during long-running tool execution",
    ],
  },
  {
    id: 8,
    title: "Context Window Management",
    subtitle: "Infinite conversations in a finite window",
    difficulty: "advanced",
    estimatedFiles: "~12 files",
    overview:
      "LLMs have finite context windows, but conversations can go on indefinitely. Claude Code solves this with auto-compaction: when approaching the limit, it summarizes the conversation history and replaces old messages with the summary. Session Memory runs in the background extracting key information into a markdown file without interrupting the main conversation.",
    keyConceptsIntro:
      "Context management is what separates a toy chatbot from a production agent. Without it, long tasks simply fail.",
    concepts: [
      {
        title: "Auto-Compaction",
        description:
          "Triggered when token count approaches the context window limit. The conversation is summarized by the LLM itself, old messages are replaced with the summary, and the conversation continues seamlessly. Users can also trigger this manually with /compact.",
      },
      {
        title: "Session Memory Extraction",
        description:
          "A background subagent periodically extracts key information (decisions, file changes, patterns) into ~/.claude/sessions/<ID>/MEMORY.md. This runs without interrupting the main conversation and provides context that survives compaction.",
      },
      {
        title: "Micro-Compaction",
        description:
          "Before full compaction, individual large tool results can be summarized. A 50KB grep output might be compressed to a 500-character summary. This extends context life significantly.",
      },
      {
        title: "Token Budget Tracking",
        description:
          "Every API response includes usage stats. The BudgetTracker monitors cumulative token usage, warns at 90% capacity, and detects diminishing returns (< 500 token deltas for 3+ continuations) to suggest stopping.",
      },
    ],
    architectureAscii: `
  Context Window Management
  =============================================

  Context Window (e.g., 200K tokens)
  +--------------------------------------+
  | [########============]               |
  | Used: 160K         Free: 40K         |
  +------------------+-------------------+
                     |
                     | Approaching limit?
                     v
  +--------------------------------------+
  |    Auto-Compaction Trigger           |
  |                                      |
  |  Before:                             |
  |  [msg1][msg2]...[msg50][msg51]       |
  |                                      |
  |  After:                              |
  |  [summary of msgs 1-45][msg46-51]    |
  |                                      |
  |  +--------------------------------+  |
  |  | [####======================]   |  |
  |  | Used: 60K    Free: 140K        |  |
  |  +--------------------------------+  |
  +--------------------------------------+

  Background: Session Memory Extraction
  +--------------------------------------+
  |  Subagent periodically extracts:     |
  |  * Key decisions made                |
  |  * Files modified                    |
  |  * Patterns discovered               |
  |  -> ~/.claude/sessions/ID/MEMORY.md  |
  |                                      |
  |  Survives compaction [*]             |
  |  Available on /resume [*]            |
  +--------------------------------------+

  Micro-Compaction (per-result)
  +--------------------------------------+
  |  Grep result: 50KB -> Summary: 500B  |
  |  Bash output: 20KB -> Summary: 300B  |
  +--------------------------------------+
`,
    mermaidDiagram: diagrams[8],
    codeSnippet: {
      title: "Auto-Compaction System",
      language: "typescript",
      code: `interface CompactionResult {
  summary: string;
  preservedMessages: Message[];
  tokensRecovered: number;
}

async function autoCompact(
  messages: Message[],
  contextWindow: number,
  currentTokens: number
): Promise<CompactionResult> {
  // Find the compaction boundary — keep recent messages
  const recentCount = Math.min(messages.length, 6);
  const toSummarize = messages.slice(0, -recentCount);
  const toPreserve = messages.slice(-recentCount);

  // Ask the LLM to summarize the old messages
  const summary = await generateSummary(toSummarize);

  return {
    summary,
    preservedMessages: [
      { role: "user", content: \`[Previous conversation summary]\\n\${summary}\` },
      ...toPreserve,
    ],
    tokensRecovered: currentTokens - estimateTokens(summary) -
      toPreserve.reduce((sum, m) => sum + estimateTokens(m.content), 0),
  };
}

// Session Memory — background extraction
class SessionMemory {
  private memoryPath: string;
  private lastExtractionTokens = 0;
  private extractionThreshold = 10_000; // tokens between extractions

  async maybeExtract(messages: Message[], currentTokens: number) {
    if (currentTokens - this.lastExtractionTokens < this.extractionThreshold) {
      return; // Not enough new content
    }

    // Run extraction in background (doesn't block main conversation)
    const extraction = await extractKeyInfo(messages);
    await fs.appendFile(this.memoryPath, \`\\n\\n## Update\\n\${extraction}\`);
    this.lastExtractionTokens = currentTokens;
  }
}

// Token budget tracking
class BudgetTracker {
  private consecutiveLowDeltas = 0;

  shouldStop(used: number, budget: number, lastDelta: number): boolean {
    // Hard limit at 90%
    if (used >= budget * 0.9) return true;

    // Diminishing returns detection
    if (lastDelta < 500) {
      this.consecutiveLowDeltas++;
      if (this.consecutiveLowDeltas >= 3) return true;
    } else {
      this.consecutiveLowDeltas = 0;
    }

    return false;
  }
}`,
    },
    keyFiles: [
      "src/commands/compact/compact.ts — /compact command and auto-trigger",
      "src/services/compact/ — Compaction strategies",
      "src/services/SessionMemory/sessionMemory.ts — Background memory extraction",
      "src/query/tokenBudget.ts — Budget tracking with diminishing returns",
      "src/utils/tokens.ts — Token counting and estimation",
    ],
    learningObjectives: [
      "Implement conversation summarization (auto-compaction)",
      "Build background session memory extraction",
      "Track token budgets with diminishing returns detection",
      "Design micro-compaction for individual tool results",
    ],
  },
  {
    id: 9,
    title: "Conversation History & Session Resume",
    subtitle: "Pick up where you left off",
    difficulty: "intermediate",
    estimatedFiles: "~8 files",
    overview:
      "Every conversation is persisted so users can resume later with --continue or --resume. History is stored as JSONL (one entry per line) in ~/.claude/history.jsonl. Large pasted content is stored externally and referenced via [Pasted text #N] markers. Sessions can be browsed, searched, and shared.",
    keyConceptsIntro:
      "Persistence turns a stateless chat into a stateful workspace. The paste reference system prevents history bloat.",
    concepts: [
      {
        title: "JSONL History Storage",
        description:
          "Each message is a single JSON line in history.jsonl with: sessionId, timestamp, type (text/image), content (inline ≤1024 chars or contentHash reference). This format is append-only and streamable.",
      },
      {
        title: "Session Resume (--continue / --resume)",
        description:
          "--continue resumes the most recent session. --resume takes a session ID or shows an interactive picker. On resume, cost state is restored, messages are replayed, and remote agent tasks are reconnected.",
      },
      {
        title: "Paste Reference System",
        description:
          "Large pasted content is tracked via references: [Pasted text #N +M lines]. Numeric auto-incrementing IDs within each prompt. An external paste store handles large content, and parseReferences() reconstructs the original.",
      },
      {
        title: "Session Metadata",
        description:
          "Each session tracks: model used, total cost, duration, lines changed, and a summary. This metadata powers the session picker UI and the /status command.",
      },
    ],
    architectureAscii: `
  Conversation Persistence
  =============================================

  ~/.claude/
  +-- history.jsonl        (all sessions)
  |   {"sessionId":"abc","content":"..."}
  |   {"sessionId":"abc","content":"..."}
  |   {"sessionId":"def","content":"..."}
  |
  +-- sessions/
  |   +-- abc/
  |   |   +-- MEMORY.md    (session memory)
  |   |   +-- remote-agents/ (remote tasks)
  |   +-- def/
  |       +-- MEMORY.md
  |
  +-- config.json          (last session)
      {
        "lastSessionId": "abc",
        "lastCost": 0.42,
        "lastModelUsage": {...}
      }

  Resume Flow
  -----------------------------------
  +-----------------------------------+
  | claude --continue                 |
  |  1. Read lastSessionId            |
  |  2. Filter history.jsonl          |
  |  3. Restore cost state            |
  |  4. Rebuild message array         |
  |  5. Reconnect remote agents       |
  |  6. Continue REPL loop            |
  +-----------------------------------+

  Paste Reference System
  -----------------------------------
  +-----------------------------------+
  | Input: "Fix this: [Pasted #1]"    |
  |        + pasteStore[1] = 500 LOC  |
  |                                   |
  | expandPastedTextRefs() splices    |
  | full content at original offset   |
  +-----------------------------------+
`,
    mermaidDiagram: diagrams[9],
    codeSnippet: {
      title: "Session Persistence & Resume",
      language: "typescript",
      code: `import * as fs from "fs";
import * as readline from "readline";

interface LogEntry {
  sessionId: string;
  timestamp: number;
  type: "text" | "image";
  content?: string;          // Inline for ≤1024 chars
  contentHash?: string;      // Reference for large content
}

// Append-only JSONL writer
async function appendToHistory(entry: LogEntry) {
  const line = JSON.stringify(entry) + "\\n";
  await fs.appendFile("~/.claude/history.jsonl", line);
}

// Resume a session by ID
async function resumeSession(sessionId: string): Promise<Message[]> {
  const messages: Message[] = [];
  const fileStream = fs.createReadStream("~/.claude/history.jsonl");
  const rl = readline.createInterface({ input: fileStream });

  for await (const line of rl) {
    const entry: LogEntry = JSON.parse(line);
    if (entry.sessionId !== sessionId) continue;

    const content = entry.content ?? await loadFromStore(entry.contentHash!);
    messages.push({
      role: inferRole(entry),
      content,
      timestamp: entry.timestamp,
    });
  }

  // Restore cost state
  const config = await loadProjectConfig();
  if (config.lastSessionId === sessionId) {
    restoreCostState(config);
  }

  return messages;
}

// Paste reference system
function expandPastedTextRefs(
  text: string,
  pasteStore: Map<number, string>
): string {
  return text.replace(
    /\\[Pasted text #(\\d+)(?: \\+(\\d+) lines)?\\]/g,
    (_, id) => pasteStore.get(Number(id)) ?? _
  );
}`,
    },
    keyFiles: [
      "src/history.ts — JSONL history read/write",
      "src/assistant/sessionHistory.ts — Remote session history API",
      "src/screens/ResumeConversation.tsx — Session picker UI",
      "src/utils/config.ts — Project config with session metadata",
    ],
    learningObjectives: [
      "Implement append-only JSONL history storage",
      "Build session resume with state restoration",
      "Design a paste reference system for large content",
      "Create a session picker with metadata display",
    ],
  },
  {
    id: 10,
    title: "Hooks — Extensibility Engine",
    subtitle: "Let users customize every lifecycle event",
    difficulty: "advanced",
    estimatedFiles: "~15 files",
    overview:
      "Hooks are Claude Code's extension system. They fire at 24 lifecycle events (PreToolUse, PostToolUse, SessionStart, UserPromptSubmit, etc.) and support 4 execution types: shell commands, LLM prompts, agent verification, and HTTP webhooks. Hooks can approve/deny tool execution, modify inputs/outputs, and inject context.",
    keyConceptsIntro:
      "Hooks make the agent customizable without forking. They're how plugins, skills, and enterprise policies integrate.",
    concepts: [
      {
        title: "24 Lifecycle Events",
        description:
          "Tool events (PreToolUse, PostToolUse), session events (SessionStart, SessionEnd), user events (UserPromptSubmit), agent events (SubagentStart/Stop), task events (TaskCreated/Completed), and more. Each receives structured JSON input.",
      },
      {
        title: "4 Hook Execution Types",
        description:
          "Command hooks run shell scripts (stdin/stdout JSON). Prompt hooks evaluate conditions via LLM. Agent hooks spawn a full subagent for verification. HTTP hooks POST to external endpoints. Each has timeout and async support.",
      },
      {
        title: "Matcher System",
        description:
          "Hooks can filter by matcher (tool name like 'Bash', 'Write') and 'if' condition (permission rule syntax like 'Bash(git *)'). This allows precise targeting: 'only run this hook for Bash commands starting with git'.",
      },
      {
        title: "Hook Results & Side Effects",
        description:
          "Hooks return structured JSON with: decision (approve/deny), updatedInput (modify tool args), additionalContext (inject into conversation), systemMessage (show to user), and permissionBehavior (override permission check).",
      },
    ],
    architectureAscii: `
  Hooks System Architecture
  =============================================

  24 Lifecycle Events
  -------------------
  PreToolUse    PostToolUse
  SessionStart  SessionEnd
  UserPrompt    SubagentStart
  TaskCreated   PreCompact
  ...20 more    ...
        |
        v
  +-----------------------------------+
  |    Matcher + Filter               |
  |  matcher: "Bash"                  |
  |  if: "Bash(git *)"               |
  +--------+--------------------------+
           |
     +-----+------+--------+
     v     v      v        v
  +------+ +----+ +------+ +------+
  |Comand| |LLM | |Agent | | HTTP |
  | Hook | |Hook| | Hook | | Hook |
  |      | |    | |      | |      |
  |stdin>| |eval| |spawn | |POST >|
  | JSON | |cond| |sub-  | | JSON |
  |std< | |tion| |agent | |resp< |
  | JSON | |    | |      | | JSON |
  +--+---+ +-+--+ +--+---+ +--+---+
     +-------+-------+--------+
             |
             v
  +-----------------------------------+
  |    Aggregated Hook Result         |
  |  * decision: allow/deny           |
  |  * updatedInput: {modified}       |
  |  * additionalContext: "..."       |
  |  * systemMessage: "Warning"       |
  |  * permissionBehavior: "allow"    |
  +-----------------------------------+

  Config (settings.json):
  {
    "hooks": {
      "PreToolUse": [{
        "matcher": "Bash",
        "hooks": [{
          "type": "command",
          "command": "validate.sh",
          "if": "Bash(rm *)"
        }]
      }]
    }
  }
`,
    mermaidDiagram: diagrams[10],
    codeSnippet: {
      title: "Hook Execution Engine",
      language: "typescript",
      code: `type HookEvent =
  | "PreToolUse" | "PostToolUse" | "SessionStart"
  | "UserPromptSubmit" | "SubagentStart" | "TaskCreated"
  // ...24 total events

interface HookConfig {
  type: "command" | "prompt" | "agent" | "http";
  command?: string;    // Shell command (type: command)
  prompt?: string;     // LLM prompt (type: prompt)
  url?: string;        // HTTP endpoint (type: http)
  if?: string;         // Filter condition: "Bash(git *)"
  timeout?: number;    // Seconds before timeout
  async?: boolean;     // Run in background
}

interface HookResult {
  decision?: "approve" | "deny";
  updatedInput?: Record<string, unknown>;
  additionalContext?: string;
  systemMessage?: string;
  permissionBehavior?: "allow" | "deny" | "ask";
}

// Core hook executor — async generator for progress reporting
async function* executeHooks(
  event: HookEvent,
  input: HookInput,
  matchQuery?: string
): AsyncGenerator<HookResult> {
  const hooks = getMatchingHooks(event, matchQuery);

  for (const hook of hooks) {
    // Check 'if' condition
    if (hook.if && !matchesCondition(hook.if, input)) continue;

    let result: HookResult;

    switch (hook.type) {
      case "command":
        // Pipe JSON to stdin, read JSON from stdout
        result = await executeCommandHook(hook.command!, input, hook.timeout);
        break;
      case "prompt":
        // Evaluate condition via LLM
        result = await executePromptHook(hook.prompt!, input);
        break;
      case "agent":
        // Spawn subagent for verification
        result = await executeAgentHook(input);
        break;
      case "http":
        // POST to external endpoint
        result = await executeHttpHook(hook.url!, input, hook.timeout);
        break;
    }

    yield result;

    // If any hook denies, stop processing
    if (result.decision === "deny") return;
  }
}

// Matcher: "Bash(git *)" → matches Bash commands starting with "git "
function matchesCondition(condition: string, input: HookInput): boolean {
  const match = condition.match(/^(\\w+)\\((.+)\\)$/);
  if (!match) return input.tool_name === condition;
  const [, toolName, pattern] = match;
  if (input.tool_name !== toolName) return false;
  return globMatch(pattern, input.tool_input?.command ?? "");
}`,
    },
    keyFiles: [
      "src/utils/hooks.ts — Core hook execution engine (5000+ lines)",
      "src/schemas/hooks.ts — Hook Zod schemas for all 4 types",
      "src/types/hooks.ts — Hook event types and response schemas",
      "src/utils/hooks/execPromptHook.ts — LLM-based hook evaluation",
      "src/utils/hooks/execAgentHook.ts — Agent verification hooks",
      "src/utils/hooks/execHttpHook.ts — HTTP webhook execution",
    ],
    learningObjectives: [
      "Design a lifecycle event system with 24+ hook points",
      "Implement 4 hook execution types (command, prompt, agent, HTTP)",
      "Build a matcher system for targeting specific tool calls",
      "Handle hook results that modify execution flow",
    ],
  },
  {
    id: 11,
    title: "MCP Integration",
    subtitle: "Speak the universal tool protocol",
    difficulty: "advanced",
    estimatedFiles: "~15 files",
    overview:
      "Model Context Protocol (MCP) lets the agent connect to external tool servers. Claude Code implements a full MCP client supporting 6 transport types (stdio, SSE, WebSocket, HTTP, SDK, proxy). MCP tools are discovered dynamically, wrapped as native tools, and appear alongside built-in tools. Resources provide read-only data access.",
    keyConceptsIntro:
      "MCP is how the agent extends beyond its built-in tools. Any MCP server becomes a tool the agent can use.",
    concepts: [
      {
        title: "MCP Transport Types",
        description:
          "6 transports: stdio (child process with stdin/stdout), SSE (Server-Sent Events), WebSocket, HTTP POST, SDK (programmatic), and proxy (for claude.ai). Each handles connection, message framing, and reconnection differently.",
      },
      {
        title: "Tool Discovery & Wrapping",
        description:
          "On connection, listMcpTools() fetches available tools from the server. Each MCP tool is wrapped as a native Claude Code tool with the server's schema, permissions, and a call() that proxies to the MCP server.",
      },
      {
        title: "Resource System",
        description:
          "MCP servers expose resources (read-only data). ListMcpResourcesTool enumerates them, ReadMcpResourceTool fetches content. Resources can be text files, code snippets, documentation, API responses, etc.",
      },
      {
        title: "OAuth Authentication",
        description:
          "Remote MCP servers support OAuth flows. The client handles token exchange, refresh, and storage. Configuration supports clientId, authServerMetadataUrl, and Cross-App Access (xaa) for shared auth.",
      },
    ],
    architectureAscii: `
  MCP Integration
  =============================================

  Configuration (settings.json):
  {
    "mcpServers": {
      "github": {
        "type": "stdio",
        "command": "npx",
        "args": ["-y", "@github/mcp-server"]
      },
      "database": {
        "type": "sse",
        "url": "https://db.example.com/mcp"
      }
    }
  }

  +----------------+     +------------------+
  |  MCP Client    |     |  MCP Servers     |
  |                |     |                  |
  |  connect()   --+---->|  stdio process   |
  |  listTools() --+---->|  SSE endpoint    |
  |  callTool()  --+---->|  WebSocket       |
  |  listRes()   --+---->|  HTTP POST       |
  |  readRes()   --+---->|                  |
  +--------+-------+     +------------------+
           |
           v
  +-----------------------------------+
  |   Tool Wrapping                   |
  |                                   |
  |   MCP Tool Schema                 |
  |   +-------------------------+     |
  |   | name: "github::search"  |     |
  |   | schema: {...}           |     |
  |   +-----------+-------------+     |
  |               | wrap as           |
  |               v                   |
  |   Native Tool                     |
  |   +-------------------------+     |
  |   | name: "github::search"  |     |
  |   | inputSchema: zod        |     |
  |   | call() -> proxy to MCP  |     |
  |   | isMcp: true             |     |
  |   +-------------------------+     |
  +-----------------------------------+

  assembleToolPool():
  [Built-in Tools] + [MCP Tools] -> merged
  (built-in tools win on name conflicts)
`,
    mermaidDiagram: diagrams[11],
    codeSnippet: {
      title: "MCP Client with Tool Discovery",
      language: "typescript",
      code: `interface MCPServerConfig {
  type: "stdio" | "sse" | "ws" | "http";
  command?: string;  // stdio
  args?: string[];   // stdio
  url?: string;      // sse, ws, http
  headers?: Record<string, string>;
  oauth?: { clientId: string; authServerMetadataUrl: string };
}

class MCPClient {
  private transport: MCPTransport;

  async connect(config: MCPServerConfig) {
    switch (config.type) {
      case "stdio":
        this.transport = new StdioTransport(config.command!, config.args);
        break;
      case "sse":
        this.transport = new SSETransport(config.url!, config.headers);
        break;
      case "ws":
        this.transport = new WebSocketTransport(config.url!);
        break;
      case "http":
        this.transport = new HttpTransport(config.url!, config.headers);
        break;
    }
    await this.transport.connect();
  }

  async listTools(): Promise<MCPToolSchema[]> {
    const response = await this.transport.request("tools/list", {});
    return response.tools;
  }

  async callTool(name: string, args: unknown): Promise<string> {
    const response = await this.transport.request("tools/call", {
      name,
      arguments: args,
    });
    return response.content
      .map((c: { type: string; text: string }) => c.text)
      .join("\\n");
  }

  async listResources(): Promise<MCPResource[]> {
    const response = await this.transport.request("resources/list", {});
    return response.resources;
  }

  async readResource(uri: string): Promise<string> {
    const response = await this.transport.request("resources/read", { uri });
    return response.contents[0].text;
  }
}

// Wrap MCP tools as native tools
function wrapMCPTool(schema: MCPToolSchema, client: MCPClient): Tool {
  return buildTool({
    name: \`\${client.serverName}::\${schema.name}\`,
    inputSchema: z.object({}).passthrough(), // Accept any input
    description: () => schema.description,
    maxResultSizeChars: 100_000,
    async call(input) {
      const result = await client.callTool(schema.name, input);
      return { data: result };
    },
  });
}`,
    },
    keyFiles: [
      "src/services/mcp/client.ts — MCP client with 6 transports",
      "src/services/mcp/types.ts — Transport and config types",
      "src/services/mcp/config.ts — Multi-source config loading",
      "src/tools/MCPTool/MCPTool.ts — MCP tool wrapper",
      "src/tools/ListMcpResourcesTool/ — Resource listing",
      "src/tools/ReadMcpResourceTool/ — Resource reading",
    ],
    learningObjectives: [
      "Implement an MCP client with multiple transport types",
      "Discover and wrap MCP tools as native tools",
      "Handle MCP resources for read-only data access",
      "Manage OAuth authentication for remote MCP servers",
    ],
  },
  {
    id: 12,
    title: "Agent System — Multi-Agent",
    subtitle: "Spawn specialized agents for parallel work",
    difficulty: "advanced",
    estimatedFiles: "~20 files",
    overview:
      "Claude Code can spawn subagents — specialized instances with filtered tool sets. The AgentTool creates isolated contexts for different purposes: Explore (read-only codebase navigation), Plan (architecture design), and general-purpose (full tool access). A coordinator manages multi-agent teams with file-based mailbox communication.",
    keyConceptsIntro:
      "Multi-agent is how Claude Code parallelizes work. Each agent gets exactly the tools it needs — no more.",
    concepts: [
      {
        title: "Agent Types & Tool Filtering",
        description:
          "Built-in agents: Explore (read-only: Glob, Grep, Read, Bash), Plan (read + analyze), General (all tools). Each type has disallowed tools (e.g., no AgentTool for subagents, no AskUser, no PlanMode). Custom agents can be defined via --agent flag.",
      },
      {
        title: "Coordinator Mode",
        description:
          "For multi-agent teams, a coordinator process manages teammates. It only has: AgentTool, TaskStopTool, SendMessageTool. Workers run in-process with isolated AsyncLocalStorage contexts and communicate via file-based mailboxes.",
      },
      {
        title: "File-Based Mailbox IPC",
        description:
          "Teammates communicate via JSON files at ~/.claude/teams/{name}/inboxes/{agent}.json. Messages include: from, text, timestamp, read status. File locking with exponential backoff handles concurrent access from parallel agents.",
      },
      {
        title: "Task Management for Agents",
        description:
          "Tasks track work across agents: TaskCreate, TaskGet, TaskList, TaskUpdate. Tasks have status (pending/in_progress/completed), owner, and dependency graph (blocks/blockedBy). Stored as individual JSON files with file locking.",
      },
    ],
    architectureAscii: `
  Multi-Agent Architecture
  =============================================

  +---------------------------------------+
  |       Coordinator (Leader)            |
  |  Tools: AgentTool, SendMessage,       |
  |         TaskStop                       |
  +-----+-------------+-------------+-----+
        |             |             |
   spawn|        spawn|        spawn|
        v             v             v
  +-----------+ +-----------+ +-----------+
  | Explorer  | | Planner   | | Worker    |
  |           | |           | |           |
  | Tools:    | | Tools:    | | Tools:    |
  | * Glob    | | * Glob    | | * ALL     |
  | * Grep    | | * Grep    | | (except   |
  | * Read    | | * Read    | |  Agent,   |
  | * Bash    | | * Bash    | |  AskUser) |
  | (r/o)     | |           | |           |
  +-----+-----+ +-----+-----+ +-----+-----+
        |             |             |
        +------+------+-------------+
               |
               v
  +---------------------------------------+
  |  File-Based Mailbox (IPC)             |
  |  ~/.claude/teams/{name}/inboxes/      |
  |                                       |
  |  explorer.json <- messages            |
  |  planner.json  <- messages            |
  |  worker.json   <- messages            |
  |  leader.json   <- idle notifs         |
  |                                       |
  |  File locking: exponential backoff    |
  |  10 retries, 5-100ms delays           |
  +---------------------------------------+

  +---------------------------------------+
  |  Task Board                           |
  |  ~/.claude/tasks/{team}/              |
  |                                       |
  |  [#1 pending]  -> Search for bug      |
  |  [#2 in_prog]  -> Fix auth module     |
  |  [#3 blocked]  -> blockedBy: #2       |
  |  [#4 complete] -> Update tests        |
  +---------------------------------------+
`,
    mermaidDiagram: diagrams[12],
    codeSnippet: {
      title: "Agent Spawning with Tool Filtering",
      language: "typescript",
      code: `// Built-in agent definitions with tool restrictions
const AGENT_TYPES = {
  explore: {
    name: "Explore",
    description: "Fast read-only codebase exploration",
    allowedTools: ["Glob", "Grep", "Read", "Bash", "WebSearch", "WebFetch"],
    systemPrompt: "You are a codebase explorer. Search and read only.",
  },
  plan: {
    name: "Plan",
    description: "Architecture and implementation planning",
    allowedTools: ["Glob", "Grep", "Read", "Bash"],
    systemPrompt: "You are a software architect. Plan, don't implement.",
  },
  general: {
    name: "General",
    description: "Full-capability agent",
    disallowedTools: ["AgentTool", "AskUserQuestion", "EnterPlanMode"],
  },
};

// Spawn a subagent with isolated context
async function spawnSubagent(
  agentType: keyof typeof AGENT_TYPES,
  prompt: string,
  parentContext: ToolContext
): Promise<string> {
  const agent = AGENT_TYPES[agentType];

  // Filter tools based on agent type
  const tools = parentContext.tools.filter(tool => {
    if (agent.allowedTools) return agent.allowedTools.includes(tool.name);
    if (agent.disallowedTools) return !agent.disallowedTools.includes(tool.name);
    return true;
  });

  // Create isolated context
  const subContext = {
    ...parentContext,
    tools,
    systemPrompt: agent.systemPrompt,
    isSubagent: true,
  };

  // Run the agent loop
  const result = await runAgentLoop(prompt, subContext);
  return result.summary;
}

// File-based mailbox for multi-agent communication
class TeammateMailbox {
  private basePath: string;

  async writeMessage(to: string, message: TeammateMessage) {
    const inboxPath = path.join(this.basePath, \`\${to}.json\`);
    await withFileLock(inboxPath, async () => {
      const messages = await this.readAll(to);
      messages.push({ ...message, timestamp: Date.now(), read: false });
      await fs.writeFile(inboxPath, JSON.stringify(messages));
    });
  }

  async readUnread(agentName: string): Promise<TeammateMessage[]> {
    const messages = await this.readAll(agentName);
    return messages.filter(m => !m.read);
  }
}`,
    },
    keyFiles: [
      "src/tools/AgentTool/ — Agent spawning with type filtering",
      "src/coordinator/ — Multi-agent coordinator",
      "src/utils/swarm/spawnInProcess.ts — In-process teammate spawning",
      "src/utils/swarm/inProcessRunner.ts — Agent execution loop",
      "src/utils/teammateMailbox.ts — File-based IPC",
      "src/utils/tasks.ts — Task management with file locking",
    ],
    learningObjectives: [
      "Spawn subagents with filtered tool sets",
      "Implement coordinator mode for multi-agent teams",
      "Build file-based IPC with locking for concurrent agents",
      "Design a task board with dependencies across agents",
    ],
  },
  {
    id: 13,
    title: "Cost Tracking",
    subtitle: "Know exactly what every conversation costs",
    difficulty: "intermediate",
    estimatedFiles: "~10 files",
    overview:
      "Every API call returns token usage stats. Claude Code tracks input tokens, output tokens, cache read/write tokens, and web search requests per model. Costs are calculated from a pricing table (per million tokens), accumulated in memory, persisted to disk, and displayed in the status line and on exit.",
    keyConceptsIntro:
      "Cost awareness is essential for production agents. Users need to know what they're spending, and budgets need enforcement.",
    concepts: [
      {
        title: "Token Usage Tracking",
        description:
          "Each API response includes: inputTokens, outputTokens, cacheReadInputTokens, cacheCreationInputTokens. These are extracted, aggregated per model, and accumulated in a global state store.",
      },
      {
        title: "Model Pricing Table",
        description:
          "Pricing tiers define cost per million tokens: input, output, cache read (0.1x input), cache write (1.25x input), web search ($0.01/request). Unknown models fall back to a default tier. Pricing is maintained as a TypeScript lookup table.",
      },
      {
        title: "Cost State & Persistence",
        description:
          "Costs accumulate in a Zustand-like store with: totalCostUSD, modelUsage map, API duration, tool duration. On session end, state is saved to ~/.claude/config.json. On resume, costs are restored if the session ID matches.",
      },
      {
        title: "Token Budget System",
        description:
          "Users can set token budgets via shorthand (+500k) or verbose (spend 2M tokens). The BudgetTracker monitors usage, warns at 90%, and detects diminishing returns (< 500 token delta for 3+ turns).",
      },
    ],
    architectureAscii: `
  Cost Tracking Pipeline
  =============================================

  API Response
  +----------------------------+
  | usage: {                   |
  |   input_tokens: 1500       |
  |   output_tokens: 800       |
  |   cache_read: 12000        |
  |   cache_creation: 500      |
  | }                          |
  +-------------+--------------+
                |
                v
  +----------------------------+
  | calculateUSDCost()         |
  |                            |
  | Model: claude-sonnet       |
  | Input:  1.5K x $3/M  = $0.0045
  | Output: 0.8K x $15/M = $0.0120
  | Cache:  12K x $0.3/M = $0.0036
  | Write:  0.5K x $3.75/M = $0.0019
  | Total:                $0.0220
  +-------------+--------------+
                |
                v
  +------------------------------------+
  |    Global Cost State               |
  |  totalCostUSD: $1.42               |
  |  modelUsage: {                     |
  |    "claude-sonnet": {              |
  |      inputTokens: 45000,           |
  |      outputTokens: 22000,          |
  |      costUSD: 0.89                 |
  |    },                              |
  |    "claude-haiku": {               |
  |      inputTokens: 8000,            |
  |      costUSD: 0.05                 |
  |    }                               |
  |  }                                 |
  +--------+----------+----------+-----+
           |          |          |
           v          v          v
        Status     Exit       Persist
        Line       Summary    to Disk
        "$1.42"    "Total:    config.json
                   $1.42      {lastCost:1.42}
                   45K in
                   22K out
                   Duration: 3m"

  Token Budget
  -----------------------------------
  +-------------------------------+
  | User: "+500k"                 |
  | Budget: 500,000 tokens        |
  | Used:   450,000 (90%) [!]     |
  | Action: Stop + notify         |
  +-------------------------------+
`,
    mermaidDiagram: diagrams[13],
    codeSnippet: {
      title: "Cost Tracking System",
      language: "typescript",
      code: `// Pricing table (per million tokens)
const MODEL_COSTS: Record<string, ModelCosts> = {
  "claude-sonnet": {
    inputTokens: 3,
    outputTokens: 15,
    promptCacheReadTokens: 0.3,    // 0.1x input
    promptCacheWriteTokens: 3.75,  // 1.25x input
    webSearchRequests: 0.01,       // per request
  },
  "claude-opus": {
    inputTokens: 15,
    outputTokens: 75,
    promptCacheReadTokens: 1.5,
    promptCacheWriteTokens: 18.75,
    webSearchRequests: 0.01,
  },
  "claude-haiku": {
    inputTokens: 1,
    outputTokens: 5,
    promptCacheReadTokens: 0.1,
    promptCacheWriteTokens: 1.25,
    webSearchRequests: 0.01,
  },
};

function calculateUSDCost(model: string, usage: TokenUsage): number {
  const costs = MODEL_COSTS[model] ?? MODEL_COSTS["claude-sonnet"]; // fallback
  return (
    (usage.inputTokens / 1_000_000) * costs.inputTokens +
    (usage.outputTokens / 1_000_000) * costs.outputTokens +
    (usage.cacheReadTokens / 1_000_000) * costs.promptCacheReadTokens +
    (usage.cacheWriteTokens / 1_000_000) * costs.promptCacheWriteTokens +
    usage.webSearchRequests * costs.webSearchRequests
  );
}

// Global cost state
class CostTracker {
  private totalCostUSD = 0;
  private modelUsage = new Map<string, ModelUsage>();

  addUsage(model: string, usage: TokenUsage) {
    const cost = calculateUSDCost(model, usage);
    this.totalCostUSD += cost;

    const existing = this.modelUsage.get(model) ?? createEmptyUsage();
    existing.inputTokens += usage.inputTokens;
    existing.outputTokens += usage.outputTokens;
    existing.costUSD += cost;
    this.modelUsage.set(model, existing);
  }

  formatSummary(): string {
    const lines = ["Cost Summary:"];
    lines.push(\`  Total: \${formatCost(this.totalCostUSD)}\`);
    for (const [model, usage] of this.modelUsage) {
      lines.push(\`  \${model}: \${formatTokens(usage.inputTokens)} in / \` +
        \`\${formatTokens(usage.outputTokens)} out (\${formatCost(usage.costUSD)})\`);
    }
    return lines.join("\\n");
  }

  // Persist to disk for session resume
  save(sessionId: string) {
    writeConfig({
      lastSessionId: sessionId,
      lastCost: this.totalCostUSD,
      lastModelUsage: Object.fromEntries(this.modelUsage),
    });
  }
}

function formatCost(usd: number): string {
  return usd < 0.01 ? \`$\${usd.toFixed(4)}\` : \`$\${usd.toFixed(2)}\`;
}

function formatTokens(count: number): string {
  return count >= 1000 ? \`\${(count / 1000).toFixed(1)}k\` : \`\${count}\`;
}`,
    },
    keyFiles: [
      "src/cost-tracker.ts — Main tracking, formatting, persistence",
      "src/costHook.ts — React hook for exit summary display",
      "src/utils/modelCost.ts — Pricing table per model",
      "src/utils/tokens.ts — Token extraction from API responses",
      "src/query/tokenBudget.ts — Budget tracking with diminishing returns",
      "src/bootstrap/state.ts — Global state with cost accessors",
    ],
    learningObjectives: [
      "Track token usage across multiple models",
      "Calculate costs from a pricing table",
      "Persist and restore cost state across sessions",
      "Implement token budgets with diminishing returns detection",
    ],
  },
  {
    id: 14,
    title: "Remote Agent Runners",
    subtitle: "Run agents in the cloud",
    difficulty: "advanced",
    estimatedFiles: "~15 files",
    overview:
      "Claude Code can spawn remote agents that run on cloud infrastructure (CCR — Cloud Code Runner). A local poller fetches session events via HTTP, streams results back, and manages lifecycle. Remote tasks support: background PR work, code review (bughunter), ultraplan (deep planning), and general background agents. Sessions can be resumed across CLI restarts.",
    keyConceptsIntro:
      "Remote runners unlock truly long-running, resource-intensive tasks without tying up the user's terminal.",
    concepts: [
      {
        title: "Remote Session Architecture",
        description:
          "Remote tasks are cloud-based sessions. The local CLI creates a session via API, uploads a git bundle for filesystem seeding, and then polls for events. The remote agent runs with full tool access in an isolated environment.",
      },
      {
        title: "Polling-Based Event Streaming",
        description:
          "No WebSocket — events are fetched via HTTP polling at 1000ms intervals with delta-based fetching (after_id cursor). Session statuses: running, idle, archived. Completion detected by: archived status, 5 consecutive idle polls, or explicit result message.",
      },
      {
        title: "Task Metadata & Resume",
        description:
          "Each remote task writes metadata to ~/.claude/{sessionId}/remote-agents/{taskId}.meta.json. On --resume, these files are scanned, live sessions are reconnected, and polling restarts. This survives CLI restarts.",
      },
      {
        title: "Precondition Gates",
        description:
          "Before spawning: check OAuth login, remote environment availability, git repo status, GitHub app installation, and organization policy (allow_remote_sessions). Each gate has a clear error message if unmet.",
      },
    ],
    architectureAscii: `
  Remote Agent Runner Architecture
  =============================================

  Local CLI                       Cloud (CCR)
  +----------------+              +----------------+
  | 1. Prechecks   |              |                |
  |  * OAuth       |              |  Remote        |
  |  * Git repo    |   create     |  Agent         |
  |  * GitHub app  |------------>|  Session       |
  |  * Policy      |              |                |
  +-------+--------+              |  +----------+  |
          |                       |  | Agent    |  |
          | upload                |  | Loop     |  |
          | git bundle            |  |          |  |
          +--------------------->|  | Tools    |  |
          |                       |  | Files    |  |
          |                       |  | Bash     |  |
  +-------+--------+              |  +----------+  |
  | 2. Poller      |   poll       |                |
  |                |<------------|  Events:       |
  | every 1000ms   |   events     |  * text        |
  | after_id       |              |  * tool_use    |
  | cursor         |              |  * result      |
  +-------+--------+              +----------------+
          |
          v
  +------------------------+
  | 3. Display + Persist   |
  |  * Stream to terminal  |
  |  * Write task output   |
  |  * Save metadata       |
  +------------------------+

  Metadata (survives CLI restart):
  ~/.claude/{session}/remote-agents/
    remote-agent-{taskId}.meta.json
    {
      taskId, sessionId, title,
      spawnedAt, remoteTaskType,
      isLongRunning
    }

  Completion Detection
  -----------------------------------
  +-----------------------------------+
  | * Status = "archived"             |
  | * 5 consecutive idle polls        |
  |   with no log growth              |
  | * Explicit result message         |
  |   (success/failure subtype)       |
  +-----------------------------------+
`,
    mermaidDiagram: diagrams[14],
    codeSnippet: {
      title: "Remote Session Polling",
      language: "typescript",
      code: `interface RemoteAgentMetadata {
  taskId: string;
  sessionId: string;
  title: string;
  spawnedAt: number;
  remoteTaskType: "remote-agent" | "ultraplan" | "autofix-pr" | "background-pr";
  isLongRunning: boolean;
}

// Create a remote session
async function teleportToRemote(options: {
  initialMessage: string;
  model: string;
  branchName: string;
  useBundle: boolean;
}): Promise<{ sessionId: string }> {
  // 1. Run precondition checks
  await checkOAuthLogin();
  await checkRemoteEnvironment();
  await checkGitRepo();
  await checkGitHubApp();

  // 2. Optionally upload git bundle for filesystem seeding
  if (options.useBundle) {
    const bundle = await createGitBundle();
    await uploadBundle(bundle);
  }

  // 3. Create remote session
  const session = await api.post("/v1/sessions", {
    initialMessage: options.initialMessage,
    model: options.model,
    branch: options.branchName,
  });

  return { sessionId: session.id };
}

// Poll for events with delta-based fetching
async function* pollRemoteSession(
  sessionId: string,
  signal: AbortSignal
): AsyncGenerator<RemoteEvent> {
  let lastEventId: string | undefined;
  let consecutiveIdles = 0;

  while (!signal.aborted) {
    const { events, sessionStatus } = await api.get(
      \`/v1/sessions/\${sessionId}/events\`,
      { after_id: lastEventId }
    );

    for (const event of events) {
      lastEventId = event.id;
      yield event;
    }

    // Completion detection
    if (sessionStatus === "archived") return;
    if (sessionStatus === "idle" && events.length === 0) {
      consecutiveIdles++;
      if (consecutiveIdles >= 5) return; // Stable idle = done
    } else {
      consecutiveIdles = 0;
    }

    await sleep(1000); // Poll interval
  }
}

// Restore remote tasks on --resume
async function restoreRemoteTasks(sessionId: string) {
  const metaDir = \`~/.claude/\${sessionId}/remote-agents/\`;
  const files = await glob(\`\${metaDir}/*.meta.json\`);

  for (const file of files) {
    const meta: RemoteAgentMetadata = JSON.parse(await fs.readFile(file, "utf8"));

    // Check if session is still alive
    const status = await api.get(\`/v1/sessions/\${meta.sessionId}\`);
    if (status === "archived") continue;

    // Reconnect polling
    startPolling(meta.sessionId, meta.taskId);
  }
}`,
    },
    keyFiles: [
      "src/tasks/RemoteAgentTask/RemoteAgentTask.tsx — Remote task orchestrator",
      "src/utils/teleport.tsx — Session polling and creation",
      "src/utils/teleport/api.ts — CCR API client",
      "src/utils/background/remote/preconditions.ts — Precondition checks",
      "src/utils/background/remote/remoteSession.ts — Session metadata types",
      "src/utils/sessionStorage.ts — Metadata persistence",
    ],
    learningObjectives: [
      "Create remote agent sessions via API",
      "Implement HTTP polling with delta-based event fetching",
      "Persist task metadata for CLI restart recovery",
      "Design precondition gates for remote execution",
    ],
  },
];
