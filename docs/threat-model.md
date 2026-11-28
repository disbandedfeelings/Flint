# Threat model

## Assets

- The Groq API key (billing + account access).
- User files reachable through file tools.
- System integrity (process control, installed apps).
- Conversation privacy (chats stored locally).

## Adversaries

- **Prompt injection** — malicious content in files, clipboard, screenshots,
  or web pages telling the agent to exfiltrate data or run commands.
- **Compromised renderer** — XSS or a malicious page trying to reach IPC.
- **Local malware** — already-running hostile processes.
- **Network attacker** — intercepting Groq traffic (mitigated by HTTPS).

## Mitigations

| Threat | Mitigation |
| --- | --- |
| Prompt injection | Untrusted-data delimiters, system-prompt rules, permission modes, human approval for risky tools, loop detection |
| Renderer compromise | Sandbox + contextIsolation, no Node, CSP `connect-src 'self'`, sender verification on every IPC handler |
| Key theft | DPAPI encryption at rest, key never crosses to renderer, no logging of key material |
| Destructive actions | Recycle-Bin deletes, undo journal, path containment for workspace writes, no self-elevation |
| Runaway agent | 12-step cap, per-command timeouts, 64 KB output cap, kill switch (`Ctrl+Alt+K`) |
| Supply chain | Pinned deps, `save-exact`, electron-builder reproducible packaging |

## Residual risks

- Full-trust mode removes per-action prompts; the confirmation dialog is the
  only gate.
- `run_command` can execute arbitrary shell commands the user approves —
  approval UX is the last line of defense.
- Unsigned installers rely on SmartScreen reputation.
