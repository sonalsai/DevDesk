# API testing and collections

## Checks

Open the **Tests** tab of a request and add checks. They run after every send.

| Check | Passes when |
| :--- | :--- |
| `status_code` | The status is exactly the expected one |
| `status_2xx` | The status is 200 to 299 |
| `response_time` | The reply arrives within the given milliseconds |
| `header_exists` | The header is present (upper and lower case do not matter) |
| `header_equals` | The header has the expected value |
| `body_contains` | The reply contains the text |
| `json_path_exists` | The path exists in the JSON reply |
| `json_path_equals` | The value at the path equals the expected value |

Browsers hide most headers of other sites unless the server lists them in `Access-Control-Expose-Headers`, so a header check can fail even though the server sent the header.

### JSON paths

Use dots for objects and brackets for lists: `$.users[0].email`. The leading `$.` is optional.

## Use a value from one reply in the next request

Open the **Chaining** tab and add a rule, for example path `$.auth.token` and variable `token`. After the request succeeds, the value is saved in the active environment and `{{token}}` works in other requests.

## Run a collection

**Run** on the Collections page sends every request in order. Values from earlier replies are available to later requests. A request without checks passes when its status is below 400. When it is done you can download a JUnit XML or JSON report.

## Variables

`{{name}}` is replaced with the value from the active environment. These are filled in for you:

| Variable | Value |
| :--- | :--- |
| `{{$guid}}`, `{{$uuid}}` | A random UUID |
| `{{$timestamp}}` | Current time in seconds |
| `{{$isoTimestamp}}` | Current time as ISO 8601 |
| `{{$randomInt}}` | A number from 1 to 1000 |
| `{{$randomEmail}}`, `{{$randomIp}}`, `{{$randomString}}`, `{{$randomBoolean}}` | Random test values |

## Import and export

- **Postman v2.1**: collections in both directions.
- **HAR 1.2**: import a recording from the browser's developer tools, or export a collection. A HAR file contains full requests, tokens included, so be careful who you share it with.
- **cURL**: paste a command into the API Client, or copy a request as cURL.
