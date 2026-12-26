import React, { useState } from 'react';
import { WebSocketView } from './WebSocketView';
import { SseView } from './SseView';

const KINDS = [
  { id: 'websocket', label: 'WebSocket', hint: 'Send and receive messages' },
  { id: 'sse', label: 'Event stream (SSE)', hint: 'Listen to events from a server' },
] as const;

export const RealtimeView: React.FC = () => {
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('websocket');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div role="group" aria-label="Connection type" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingBottom: 14 }}>
        {KINDS.map((k) => (
          <button
            key={k.id}
            className={`btn btn-sm ${kind === k.id ? 'btn-on' : 'btn-secondary'}`}
            aria-pressed={kind === k.id}
            title={k.hint}
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>{kind === 'websocket' ? <WebSocketView /> : <SseView />}</div>
    </div>
  );
};
