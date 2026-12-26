import type { ApiRequest, Environment } from '../../types/api';
import { buildResolvedUrl, buildResolvedHeaders, buildResolvedBody } from './apiExecutor';
import { generateCurlCommand } from './curlParser';

export type SupportedLanguage =
  | 'curl'
  | 'javascript-fetch'
  | 'javascript-axios'
  | 'python-requests'
  | 'python-httpx'
  | 'go'
  | 'java'
  | 'php';

/** A JSON string is also a valid string literal in JavaScript, Python, Go and Java. */
const quote = (text: string) => JSON.stringify(text);
const quotePhp = (text: string) => `'${text.replace(/[\\']/g, '\\$&')}'`;

/** Rewrites JSON as Python, leaving the text inside strings alone. */
const jsonToPython = (json: string) =>
  json.replace(/"(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b/g, (token) => {
    if (token.startsWith('"')) return token.replace(/\\\//g, '/');
    return { true: 'True', false: 'False', null: 'None' }[token]!;
  });

const indent = (text: string, spaces: number) => text.replace(/\n/g, `\n${' '.repeat(spaces)}`);

export function generateCodeSnippet(
  lang: SupportedLanguage,
  request: ApiRequest,
  environment?: Environment
): string {
  if (lang === 'curl') return generateCurlCommand(request, environment);

  const { method } = request;
  const url = buildResolvedUrl(request, environment) || 'https://api.example.com/v1/resource';
  const headers = buildResolvedHeaders(request, environment);
  const resolvedBody = buildResolvedBody(request, environment);

  let body = typeof resolvedBody === 'string' ? resolvedBody : '';
  if (resolvedBody instanceof FormData) {
    // Written out by hand, so every language can send it without a multipart library
    const boundary = 'devdesk-form-boundary';
    const parts = Array.from(
      resolvedBody,
      ([name, value]) =>
        `--${boundary}\r\nContent-Disposition: form-data; name="${name.replace(/"/g, '%22')}"\r\n\r\n${value}\r\n`
    );
    body = `${parts.join('')}--${boundary}--\r\n`;
    headers['Content-Type'] = `multipart/form-data; boundary=${boundary}`;
  }

  let json = '';
  if (request.body.type === 'json') {
    try {
      json = JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      // Not valid JSON: sent as plain text, like the API client does
    }
  }

  const headerEntries = Object.entries(headers);
  const headersJson = JSON.stringify(headers, null, 2);

  switch (lang) {
    case 'javascript-fetch': {
      const options = [`method: ${quote(method)}`, `headers: ${indent(headersJson, 2)}`];
      if (body) options.push(`body: ${json ? `JSON.stringify(${indent(json, 2)})` : quote(body)}`);
      return `const response = await fetch(${quote(url)}, {\n  ${options.join(',\n  ')},\n});\nconsole.log(response.status);\nconsole.log(await response.text());`;
    }

    case 'javascript-axios': {
      const options = [
        `method: ${quote(method.toLowerCase())}`,
        `url: ${quote(url)}`,
        `headers: ${indent(headersJson, 2)}`,
      ];
      if (body) options.push(`data: ${json ? indent(json, 2) : quote(body)}`);
      return `import axios from 'axios';\n\nconst response = await axios({\n  ${options.join(',\n  ')},\n});\nconsole.log(response.data);`;
    }

    case 'python-requests':
    case 'python-httpx': {
      const lib = lang === 'python-httpx' ? 'httpx' : 'requests';
      const lines = [`import ${lib}`, '', `url = ${quote(url)}`, `headers = ${headersJson}`];
      let bodyArg = '';
      if (json) {
        lines.push(`payload = ${jsonToPython(json)}`);
        bodyArg = ', json=payload';
      } else if (body) {
        lines.push(`payload = ${quote(body)}`);
        bodyArg = lib === 'httpx' ? ', content=payload' : ', data=payload.encode("utf-8")';
      }
      lines.push(
        '',
        `response = ${lib}.request(${quote(method)}, url, headers=headers${bodyArg})`,
        'print(response.status_code)',
        'print(response.text)'
      );
      return lines.join('\n');
    }

    case 'go': {
      const imports = ['fmt', 'io', 'net/http', ...(body ? ['strings'] : [])];
      return `package main

import (
${imports.map((name) => `\t"${name}"`).join('\n')}
)

func main() {
\treq, err := http.NewRequest(${quote(method)}, ${quote(url)}, ${body ? `strings.NewReader(${quote(body)})` : 'nil'})
\tif err != nil {
\t\tpanic(err)
\t}
${headerEntries.map(([k, v]) => `\treq.Header.Set(${quote(k)}, ${quote(v)})\n`).join('')}
\tres, err := http.DefaultClient.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer res.Body.Close()

\tbody, err := io.ReadAll(res.Body)
\tif err != nil {
\t\tpanic(err)
\t}
\tfmt.Println(res.Status)
\tfmt.Println(string(body))
}`;
    }

    case 'java':
      return `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(${quote(url)}))
${headerEntries.map(([k, v]) => `            .header(${quote(k)}, ${quote(v)})\n`).join('')}            .method(${quote(method)}, HttpRequest.BodyPublishers.${body ? `ofString(${quote(body)})` : 'noBody()'})
            .build();

        HttpResponse<String> response = HttpClient.newHttpClient()
            .send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(response.statusCode());
        System.out.println(response.body());
    }
}`;

    case 'php':
      return `<?php

$curl = curl_init();

curl_setopt_array($curl, [
    CURLOPT_URL => ${quotePhp(url)},
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => ${quotePhp(method)},
${body ? `    CURLOPT_POSTFIELDS => ${quotePhp(body)},\n` : ''}    CURLOPT_HTTPHEADER => [
${headerEntries.map(([k, v]) => `        ${quotePhp(`${k}: ${v}`)},\n`).join('')}    ],
]);

$response = curl_exec($curl);

if ($response === false) {
    echo 'cURL error: ' . curl_error($curl);
} else {
    echo $response;
}`;
  }
}
