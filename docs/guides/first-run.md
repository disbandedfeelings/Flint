# First run

1. Launch Flint (`npm start` in dev, or the installed shortcut).
2. Open **Settings** from the sidebar (or `Alt+9`).
3. Paste a Groq API key from <https://console.groq.com/keys> into the API key
   field and press **Save**. The key is encrypted with Windows DPAPI before it
   touches disk.
4. Press **Test key** — Flint fetches your live model list. Pick a model from
   the dropdown (defaults to `llama-3.3-70b-versatile`).
5. Optionally enable **Start with Windows**.

## First conversation

Type in the command island at the bottom (or open **Assistant**, `Alt+2`) and
press Enter / Send. Flint streams the reply and can call desktop tools —
approve or reject each risky action when prompted.

## Hotkeys

- `Ctrl+Alt+Space` — show/hide the window.
- `Ctrl+Alt+K` — stop the current run and kill child processes.
- `Alt+1..9` — jump to sidebar views.
