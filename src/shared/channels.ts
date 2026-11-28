/**
 * The complete invoke-channel contract between the sandboxed renderer and main.
 * Every channel here must be registered exactly once in the main process; the
 * ChannelRegistry refuses duplicate registrations and startup verifies that no
 * channel is missing.
 */
export const INVOKE_CHANNELS = [
  'config:get',
  'config:key:set',
  'config:key:remove',
  'config:key:status',
  'config:model:set',
  'config:permission:set',
  'config:full-trust:confirm',
  'config:auto-launch:set',
  'groq:models',
  'groq:test',
  'agent:run',
  'agent:stop',
  'agent:approve',
  'chats:list',
  'chats:save-message',
  'chats:delete',
  'workflows:list',
  'workflows:save',
  'workflows:delete',
  'workflows:run',
  'system:info',
  'system:processes',
  'system:kill',
  'apps:list',
  'apps:launch',
  'files:list',
  'files:pick-folder',
  'files:organize:preview',
  'files:organize:apply',
  'files:organize:undo',
  'files:undo:latest',
  'audit:list',
  'desktop:screenshot',
  'voice:record-transcribe',
  'window:state',
  'notes:list',
  'notes:read',
  'notes:write',
  'notes:delete',
  'notes:rename',
  'notes:search',
  'notes:backlinks',
  'notes:today',
  'notes:reveal'
] as const;

export type InvokeChannel = typeof INVOKE_CHANNELS[number];
