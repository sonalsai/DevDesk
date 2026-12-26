# Contributing

Setup and commands are in the [README](../README.md#run-it). Before you open a pull request, these must pass:

```bash
npm run lint
npm test
npm run build
```

## Add a tool

1. Create `src/components/tools/MyTool.tsx`. Wrap the content in `ToolLayout`, as the other tools do.
2. Add an entry to `TOOLS_REGISTRY` in `src/registry/toolsRegistry.ts`, with a lazy import like the ones above it.

It then shows up on the home page and in the search dialog. `kind` decides its icon color and its group on the home page; `summary` is the short text under its name.

Use the shared parts before writing new ones:

- `src/components/common/ToolParts.tsx`: panels, copy buttons, and fields such as sliders and colors.
- `src/components/common/FileDrop.tsx`: choose, drop or paste a file.
- `useImage` opens an image. `useWork` runs slow work again when its input changes: save and copy its `value`, which always belongs to the current input, and use `last` only for display.

If a tool needs a package, import it only from that tool or its service, so that it loads when the tool is opened.

## Add a page

1. Add its name to `VIEWS` in `src/types/index.ts`.
2. Add it to `src/registry/navigation.ts`.
3. Add a case to `renderContent` in `src/components/shell/AppShell.tsx`.

## Rules

- DevDesk stays a static site. Do not add features that need a server, and do not add buttons that only pretend to work.
- Put logic in `src/services` and add a small test for it.
- If you store a new kind of credential, add it to `src/services/redact.ts`.
- If you change the shape of saved data, raise `WORKSPACE_VERSION` in `src/services/storage.ts` and handle the old shape in `migrateWorkspaceData`.
