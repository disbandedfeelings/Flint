# Voice input

Flint supports push-to-talk transcription through Groq Whisper
(`whisper-large-v3-turbo`).

## Using it

1. Click the microphone button in the command island (or its keyboard flow).
2. Speak; release / click again to stop.
3. The audio (WebM/Opus, ≤ 25 MB) is sent to Groq from the **main process** —
   your API key never enters the renderer.
4. The transcript lands in the prompt box for review before sending.

## Requirements

- A saved, tested Groq key (Settings).
- Microphone permission — Electron only grants `media` to the app's own
  webContents.

## Limits

- Recordings are capped at 25 MB.
- Transcription timeouts at 60 s; rate limits (429) ask you to retry later.
- Audio is not stored — it is forwarded once and discarded.
