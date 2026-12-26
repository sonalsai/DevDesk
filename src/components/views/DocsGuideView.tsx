import React from 'react';
import { useWorkspace } from '@/hooks';
import type { ViewType } from '../../types';

const START: { view: ViewType; title: string; text: string }[] = [
  { view: 'all-tools', title: 'Use a tool', text: 'Format JSON, decode a JWT, test a regex, compare text and more. Star the ones you use often and they show up on Home.' },
  { view: 'api-client', title: 'Send an API request', text: 'Type a URL and press Send. Save it to a collection to run it again later, or paste a cURL command to import it.' },
  { view: 'environments', title: 'Reuse values', text: 'Store values such as base_url or a token in an environment, then write {{base_url}} in any request.' },
  { view: 'mock-server', title: 'Fake an API', text: 'Create a route, then call it from the API client with a mock:// address. No server is needed.' },
  { view: 'tasks', title: 'Keep track of work', text: 'Tasks, projects, snippets and a scratchpad, all in one place.' },
];

const SHORTCUTS = [
  ['⌘ K / Ctrl K, or /', 'Search tools, pages and saved items'],
  ['N', 'New task'],
  ['S', 'Open the scratchpad'],
  ['⌘ Enter / Ctrl Enter', 'Send the API request or message'],
  ['⌘ S / Ctrl S', 'Save the API request'],
  ['Shift Tab', 'Leave a code editor (Tab adds spaces there)'],
  ['Esc', 'Close a window'],
];

const LIMITS = [
  ['A request fails with a CORS error', 'The browser only lets DevDesk read replies from servers that allow it. This is a browser rule, so the same request can still work in a terminal: use Copy as cURL.'],
  ['Some headers are missing', 'Browsers do not let a page set headers such as Cookie, Host or Origin, and hide most reply headers from other sites.'],
  ['WebSocket headers', 'Browsers cannot send custom headers when opening a WebSocket. Put a token in the URL if your server supports it.'],
];

export const DocsGuideView: React.FC = () => {
  const { setActiveView } = useWorkspace();

  return (
    <div className="workspace-page" style={{ maxWidth: 820 }}>
      <div className="page-heading">
        <h1 className="page-title">Getting started</h1>
        <p className="page-subtitle">DevDesk is a set of developer tools that runs in your browser. There is no account and no server.</p>
      </div>

      <section className="settings-section-card">
        <h2 className="settings-heading">What you can do</h2>
        {START.map(({ view, title, text }) => (
          <div key={view} className="settings-row">
            <div className="settings-label-group">
              <span className="settings-title">{title}</span>
              <span className="settings-desc">{text}</span>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => setActiveView(view)} aria-label={`Open: ${title}`}>
              Open
            </button>
          </div>
        ))}
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Keyboard shortcuts</h2>
        <dl style={{ margin: 0 }}>
          {SHORTCUTS.map(([keys, action]) => (
            <div key={keys} className="settings-row">
              <dt className="settings-title">{action}</dt>
              <dd style={{ margin: 0 }}>
                <kbd className="kbd-shortcut">{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Where your data goes</h2>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
          <li>Tools work inside your browser. What you paste into them is not sent anywhere.</li>
          <li>Tasks, notes, requests and environments are saved in this browser, without encryption. Anyone who can use this browser profile can read them.</li>
          <li>Network traffic only happens when you send a request, open a connection or load a URL, and it goes straight to that address. The page also loads its fonts from Google Fonts.</li>
          <li>Data does not sync between browsers. Use Export and Import in Settings to move it.</li>
        </ul>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Limits of a browser app</h2>
        {LIMITS.map(([title, text]) => (
          <div key={title} className="settings-row">
            <div className="settings-label-group">
              <span className="settings-title">{title}</span>
              <span className="settings-desc">{text}</span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
