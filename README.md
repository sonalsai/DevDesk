# DevDesk

A developer toolbox that runs in your browser: everyday tools, an API client, and a place for your tasks, notes and snippets. No account, no server.

## What is inside

| Area | What it does |
| :--- | :--- |
| **Format and convert** | JSON Formatter, YAML ↔ JSON, CSV ↔ JSON, JSON to TypeScript, SQL Formatter, Text Diff, Markdown Preview, Case Converter, Text Line Tools |
| **Images** | Image Converter, Image ↔ Base64, Favicon Generator, SVG Toolkit, Photo Info Remover, Palette from Image, Image Compare, Social Image Maker, Placeholder Image |
| **Encode and decode** | JWT Decoder with signature check, Base64, URL Encoder, Hash Generator for text and files |
| **Generate** | UUID, Password, QR Code, Fake Data, CSS, .gitignore |
| **Look up and test** | Regex Tester, Timestamp, Color Converter, Cron Helper, HTTP Status Codes, Log Viewer, URL Parser, JSON Schema Validator, Chmod Calculator, Subnet Calculator |
| **API Client** | REST requests with tabs, authentication, checks on the response, cURL import and export, and code for 8 languages and libraries |
| **Collections** | Save requests, run a whole collection, download a JUnit report. Imports and exports Postman v2.1 and HAR 1.2 |
| **Environments** | Variables such as `{{base_url}}` for requests, plus a `.env` editor and comparison |
| **GraphQL, Realtime** | GraphQL queries with a schema browser, WebSocket and Server-Sent Events |
| **Mock Server** | Fake API routes, called from the API Client with a `mock://` address |
| **OpenAPI** | Import and browse OpenAPI 3.0 and 3.1 files, and turn them into collections |
| **Workspace** | Tasks, projects, snippets and a scratchpad |

Press `⌘K` (`Ctrl+K`) to find anything. The other shortcuts are listed on the Guide page inside the app.

## Run it

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/sonalsai/DevDesk.git
cd DevDesk
npm install
npm run dev
```

Then open <http://localhost:5173>.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types and builds the site into `dist/` |
| `npm run preview` | Serves the built site |
| `npm test` | Runs the tests |
| `npm run lint` | Runs the linter |

The build is a static site: put `dist/` on any web host.

## Your data

- Everything you save stays in this browser (`localStorage`, with snapshots in IndexedDB). It is not encrypted and does not sync.
- Files and images you open in a tool are read in the browser. They are not uploaded and not saved.
- There is no tracking. DevDesk uses the network when you send a request, open a connection or load a URL, and to load its fonts from Google Fonts.
- Tokens, passwords and secret variables are left out of request history and of exported backups, unless you choose **Include secrets**. Notes, snippets and logs are exported as they are.
- Clearing the browser's site data deletes your workspace, so export a backup from Settings now and then.

## Limits

DevDesk is a web page, so browser rules apply:

- A server must allow requests from other sites (CORS), or the browser hides its reply. Use **Copy as cURL** to send the same request from a terminal.
- A page cannot set headers such as `Cookie`, `Host` or `Origin`, and cannot add headers to a WebSocket.
- The app needs a connection to load. It has no offline mode.
- The language setting translates the menu and page names only.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](docs/DEVELOPER_GUIDE.md)
- [API testing and collections](docs/API_TESTING_GUIDE.md)
- [Mock server](docs/MOCK_SERVER_GUIDE.md)
- [OpenAPI](docs/OPENAPI_GUIDE.md)
- [WebSocket and SSE](docs/REALTIME_PROTOCOLS.md)

## License

[MIT](LICENSE)
