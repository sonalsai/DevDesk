# Mock server

The mock server answers requests made **inside DevDesk**. A web page cannot open a network port, so other programs cannot reach it.

## Use a mock route

1. Open **Mock Server** and create a route, for example `GET /api/v1/users/:id`.
2. Press **Open in API Client**, or type the address yourself: `mock://api/v1/users/42`.
3. Send the request. Checks, chaining and collection runs work as they do for a real API.

`:id` matches any single part of the path.

## Scenarios

A route can have several answers, such as 200, 404 and 500. The active one is returned until you pick another. Each has its own status, headers, body and delay (up to 5 seconds).

Answers include the header `x-devdesk-mock: true`. A path that matches no route returns 404. Recent calls are listed on the Mock Server page.
