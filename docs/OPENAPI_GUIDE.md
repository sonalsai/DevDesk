# OpenAPI

DevDesk reads OpenAPI 3.0 and 3.1 documents in JSON or YAML.

## Import

Open **OpenAPI** and choose **Import**. You can pick a file, paste the text, or give a URL. The server behind a URL must allow requests from other sites (CORS).

You see a summary first: title, servers, number of operations, and any warnings.

## What you get

- **A collection** with one request per operation. Query parameters, headers and an example body are filled in. References inside the document (`$ref`) are followed; references to other files are not.
- **Path parameters** become variables: `/users/{id}` becomes `/users/{{id}}`.
- **An environment per server**, with its address in `base_url`. Switch environments to switch servers.

The explorer lists every operation with its parameters and schemas, and can open any of them in the API Client.
