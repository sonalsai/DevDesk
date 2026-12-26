# WebSocket and Server-Sent Events

Both are on the **Realtime** page. Use the switch at the top to change between them.

| | WebSocket | Server-Sent Events |
| :--- | :--- | :--- |
| Direction | Both ways | Server to browser |
| Address | `ws://`, `wss://` | `http://`, `https://` |
| Send a message | Yes, `⌘/Ctrl + Enter` | No |

Variables such as `{{token}}` work in addresses and messages. The last 500 messages are kept. Leaving the page closes the connection.

## If it does not connect

- **Headers**: browsers cannot add headers to either kind of connection. If the server supports it, put the token in the address.
- **`ws://` or `http://` from an `https://` page**: browsers block this. Use `wss://` or `https://`, or run DevDesk on localhost.
- **Self-signed certificate**: open the `https://` version of the address in a tab and accept the certificate first.
- **SSE**: the server must allow requests from other sites (CORS) and answer with `text/event-stream`.
- **Named events**: only events you list by name are shown, apart from the default `message` event.
