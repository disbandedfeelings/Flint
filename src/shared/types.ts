export type PermissionMode = 'ask-every-time' | 'ask-risky' | 'full-trust';
export type ToolName = 'run_command' | 'run_code' | 'read_file' | 'write_file' | 'append_file' | 'list_dir' | 'search_files' | 'file_info' | 'make_dir' | 'copy' | 'move' | 'rename' | 'delete' | 'open_path' | 'launch_app' | 'list_processes' | 'kill_process' | 'get_system_info' | 'clipboard_read' | 'clipboard_write' | 'take_screenshot' | 'notify';
export interface ToolCall { id: string; type: 'function'; function: { name: ToolName; arguments: string } }
export type AgentEventType = 'text' | 'step' | 'tool-start' | 'tool-output' | 'tool-end' | 'approval' | 'done' | 'error';
export interface AgentEvent {
  type: AgentEventType;
  runId: string;
  /** Stable id for a tool execution step. */
  id?: string;
  text?: string;
  tool?: string;
  args?: unknown;
  result?: unknown;
  exitCode?: number | null;
  durationMs?: number;
  stream?: 'stdout' | 'stderr';
}
export interface ToolResult { ok: boolean; output: string; exitCode?: number | null; durationMs: number }
export type GroqConnectionState = 'not-connected' | 'saved' | 'ok' | 'rejected' | 'rate-limited' | 'network-error' | 'error';
export interface GroqTestResult {
  ok: boolean;
  state: GroqConnectionState;
  status: number | null;
  count: number;
  models: string[];
  message: string;
  at: string;
}
export interface KeyStatus {
  hasKey: boolean;
  keyHint?: string;
  encryptionAvailable?: boolean;
  backend?: string;
  storePath?: string;
  state?: GroqConnectionState;
  message?: string;
  lastError?: string;
  lastErrorAt?: string;
  lastTestAt?: string;
  lastStatus?: number | null;
  modelCount?: number;
  error?: string;
}
export interface UndoInfo { id: string; count: number; at: string | null }
export interface NoteMeta { name: string; path: string; size: number; modified: string; tags: string[] }
export interface NoteContent extends NoteMeta { content: string }
export interface NoteSearchHit { name: string; snippet: string }
export interface FlintAPI {
  getConfig(): Promise<{ model: string; permissionMode: PermissionMode; fullTrust: boolean; autoLaunch: boolean; version?: string }>;
  setApiKey(key: string): Promise<{ hasKey: boolean; keyHint: string; backend: string }>;
  removeApiKey(): Promise<{ hasKey: boolean }>;
  getKeyStatus(): Promise<KeyStatus>;
  testKey(): Promise<GroqTestResult>;
  listModels(): Promise<string[]>;
  getModels(): Promise<string[]>;
  setModel(model: string): Promise<void>;
  setPermissionMode(mode: PermissionMode): Promise<{ mode: PermissionMode; fullTrust: boolean }>;
  confirmFullTrust(): Promise<boolean>;
  setAutoLaunch(enabled: boolean): Promise<void>;
  runAgent(prompt: string, conversationId?: string): Promise<string>;
  stopRun(): Promise<void>;
  approve(runId: string, approved: boolean): Promise<void>;
  onAgentEvent(callback: (event: AgentEvent) => void): () => void;
  getSystemInfo(): Promise<any>;
  listProcesses(): Promise<any[]>;
  listApplications(): Promise<any[]>;
  launchApp(name: string, action?: 'open' | 'close'): Promise<void>;
  killProcess(pid: number): Promise<void>;
  listDir(path?: string): Promise<any[]>;
  pickFolder(): Promise<string | null>;
  organizePreview(path?: string): Promise<any[]>;
  organizeApply(path?: string): Promise<string>;
  undoOrganization(journalId: string): Promise<void>;
  getLatestUndo(): Promise<UndoInfo | null>;
  getAuditLog(query?: string): Promise<any[]>;
  getWorkflows(): Promise<any[]>;
  getChats(): Promise<any[]>;
  deleteChat(id: string): Promise<void>;
  saveChatMessage(conversationId: string, role: 'user' | 'assistant', content: string): Promise<void>;
  saveWorkflow(workflow: any): Promise<string>;
  deleteWorkflow(id: string): Promise<void>;
  runWorkflow(id: string): Promise<void>;
  takeScreenshot(): Promise<string>;
  recordAndTranscribe(audio: Uint8Array): Promise<string>;
  setWindowState(state: { width: number; height: number; x?: number; y?: number; maximized?: boolean }): Promise<void>;
  onKillHotkey(callback: () => void): () => void;
  listNotes(): Promise<NoteMeta[]>;
  readNote(name: string): Promise<NoteContent>;
  writeNote(name: string, content: string): Promise<void>;
  deleteNote(name: string): Promise<void>;
  renameNote(from: string, to: string): Promise<void>;
  searchNotes(query: string): Promise<NoteSearchHit[]>;
  noteBacklinks(name: string): Promise<string[]>;
  openTodayNote(): Promise<NoteContent>;
  revealNotesVault(): Promise<string>;
  onNotesChanged(callback: () => void): () => void;
}
