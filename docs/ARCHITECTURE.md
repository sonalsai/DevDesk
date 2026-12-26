# Architecture

DevDesk is a static React app. It has no backend: state lives in the browser, and requests go straight from the browser to the address you type.

```text
src/
├── components/
│   ├── shell/       # AppShell (page switch, shortcuts), Sidebar, CommandPalette
│   ├── common/      # Shared pieces: Modal, ConfirmDialog, CodeEditor, ToolLayout, …
│   ├── tools/       # One file per tool, loaded when opened
│   └── views/       # Pages: workspace/, api/, SettingsView, DocsGuideView
├── registry/
│   ├── navigation.ts    # Sidebar, API pages and page names
│   └── toolsRegistry.ts # List of tools
├── context/         # WorkspaceContext (all saved data), toasts, language
├── services/        # Logic without UI: api/, config/, image/, interop/, logs/, i18n/, storage, …
├── hooks/  types/  utils/
tests/               # Vitest tests for the services
```

## State and storage

- `WorkspaceContext` holds the whole workspace and saves it to `localStorage` under `devdesk_workspace_v3` after every change. The data inside has its own version number, currently 6.
- `migrateWorkspaceData` in `services/storage.ts` fills in missing fields and converts older data. Before data older than version 6 is converted, a snapshot of it is kept.
- Snapshots are stored in IndexedDB (`services/snapshots.ts`). They are created by the user, and automatically before an import, a restore, or when `localStorage` is full.
- Saved data that cannot be read is set aside, not overwritten. Settings offers it as a download.
- Open API tabs are kept in `sessionStorage`, so they survive a reload but not a closed window.
- Two open windows stay in step through the browser's `storage` event.

## Navigation

The current page is in the address after `#`, for example `#/tool/json-formatter`. `services/route.ts` reads and builds these, so reload, bookmarks and the browser's Back button work.

## Security

- `services/redact.ts` is the one place that decides what counts as a secret. History and exports both use it.
- Checks and JSONPath are read by a small interpreter. There is no `eval`.
- Markdown and regex previews escape their input before adding any tags. Links that could run script are left as text.
- An uploaded SVG is only shown as an image, so a script inside it cannot run.
