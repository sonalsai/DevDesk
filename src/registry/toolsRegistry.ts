import { lazy } from 'react';
import type { ToolDefinition } from '../types/tools';
import {
  Braces,
  KeyRound,
  Binary,
  Link2,
  Fingerprint,
  Search,
  Clock,
  Hash,
  Lock,
  GitCompare,
  FileText,
  Palette,
  Calendar,
  FileCode,
  FileX2,
  Globe,
  ScrollText,
} from 'lucide-react';

// Code-split developer tools to minimize initial bundle size and isolate runtime dependencies
const JsonFormatter = lazy(() => import('../components/tools/JsonFormatter').then((m) => ({ default: m.JsonFormatter })));
const YamlTool = lazy(() => import('../components/tools/YamlTool').then((m) => ({ default: m.YamlTool })));
const JwtDecoder = lazy(() => import('../components/tools/JwtDecoder').then((m) => ({ default: m.JwtDecoder })));
const Base64Tool = lazy(() => import('../components/tools/Base64Tool').then((m) => ({ default: m.Base64Tool })));
const UrlEncoderTool = lazy(() => import('../components/tools/UrlEncoderTool').then((m) => ({ default: m.UrlEncoderTool })));
const UuidGenerator = lazy(() => import('../components/tools/UuidGenerator').then((m) => ({ default: m.UuidGenerator })));
const RegexTester = lazy(() => import('../components/tools/RegexTester').then((m) => ({ default: m.RegexTester })));
const TimestampTool = lazy(() => import('../components/tools/TimestampTool').then((m) => ({ default: m.TimestampTool })));
const HashGenerator = lazy(() => import('../components/tools/HashGenerator').then((m) => ({ default: m.HashGenerator })));
const PasswordGenerator = lazy(() => import('../components/tools/PasswordGenerator').then((m) => ({ default: m.PasswordGenerator })));
const TextDiffTool = lazy(() => import('../components/tools/TextDiffTool').then((m) => ({ default: m.TextDiffTool })));
const MarkdownPreviewTool = lazy(() => import('../components/tools/MarkdownPreviewTool').then((m) => ({ default: m.MarkdownPreviewTool })));
const ColorConverter = lazy(() => import('../components/tools/ColorConverter').then((m) => ({ default: m.ColorConverter })));
const CronHelper = lazy(() => import('../components/tools/CronHelper').then((m) => ({ default: m.CronHelper })));
const GitignoreTool = lazy(() => import('../components/tools/GitignoreTool').then((m) => ({ default: m.GitignoreTool })));
const HttpStatusTool = lazy(() => import('../components/tools/HttpStatusTool').then((m) => ({ default: m.HttpStatusTool })));
const LogViewer = lazy(() => import('../components/tools/LogViewer').then((m) => ({ default: m.LogViewer })));

export const TOOLS_REGISTRY: ToolDefinition[] = [
  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Check, format, minify and sort JSON, or browse it as a tree.',
    summary: 'Check and format',
    kind: 'format',
    icon: Braces,
    keywords: ['json', 'format', 'prettify', 'beautify', 'validate', 'minify', 'compress', 'tree', 'sort'],
    component: JsonFormatter,
  },
  {
    id: 'yaml-toolkit',
    name: 'YAML ↔ JSON',
    description: 'Check YAML, tidy it, or convert between YAML and JSON.',
    summary: 'Convert either way',
    kind: 'format',
    icon: FileCode,
    keywords: ['json', 'yaml', 'yml', 'convert', 'validate', 'format', 'config', 'kubernetes'],
    component: YamlTool,
  },
  {
    id: 'jwt-decoder',
    name: 'JWT Decoder',
    description: 'Read a JSON Web Token: header, payload, claims and expiry.',
    summary: 'Read claims and expiry',
    kind: 'encode',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'decode', 'bearer', 'auth', 'claims', 'expiration'],
    component: JwtDecoder,
  },
  {
    id: 'base64',
    name: 'Base64',
    description: 'Encode text to Base64 and back, with a URL-safe option.',
    summary: 'Encode and decode',
    kind: 'encode',
    icon: Binary,
    keywords: ['base64', 'encode', 'decode', 'btoa', 'atob', 'binary', 'string'],
    component: Base64Tool,
  },
  {
    id: 'url-encoder',
    name: 'URL Encoder / Decoder',
    description: 'Encode text for a URL, or decode a percent-encoded one.',
    summary: 'Encode and decode',
    kind: 'encode',
    icon: Link2,
    keywords: ['url', 'uri', 'encode', 'decode', 'querystring', 'percent'],
    component: UrlEncoderTool,
  },
  {
    id: 'uuid-generator',
    name: 'UUID Generator',
    description: 'Make random version 4 UUIDs, one or many.',
    summary: 'One or many',
    kind: 'generate',
    icon: Fingerprint,
    keywords: ['uuid', 'guid', 'v4', 'random', 'id', 'crypto'],
    component: UuidGenerator,
  },
  {
    id: 'regex-tester',
    name: 'Regex Tester',
    description: 'Test a regular expression and see its matches and groups.',
    summary: 'See matches and groups',
    kind: 'lookup',
    icon: Search,
    keywords: ['regex', 'regular expression', 'pattern', 'match', 'test', 'groups'],
    component: RegexTester,
  },
  {
    id: 'timestamp',
    name: 'Timestamp Converter',
    description: 'Convert Unix timestamps to dates and back.',
    summary: 'Unix time to dates',
    kind: 'lookup',
    icon: Clock,
    keywords: ['timestamp', 'epoch', 'date', 'time', 'unix', 'iso'],
    component: TimestampTool,
  },
  {
    id: 'hash-generator',
    name: 'Hash Generator',
    description: 'Create SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text.',
    summary: 'SHA-1 to SHA-512',
    kind: 'encode',
    icon: Hash,
    keywords: ['hash', 'sha', 'sha1', 'sha256', 'sha512', 'checksum', 'digest'],
    component: HashGenerator,
  },
  {
    id: 'password-generator',
    name: 'Password Generator',
    description: 'Make a strong random password and see its strength.',
    summary: 'Strong and random',
    kind: 'generate',
    icon: Lock,
    keywords: ['password', 'generator', 'security', 'random', 'entropy'],
    component: PasswordGenerator,
  },
  {
    id: 'text-diff',
    name: 'Text Diff Checker',
    description: 'Compare two texts, side by side or as one list of changes.',
    summary: 'Compare two texts',
    kind: 'format',
    icon: GitCompare,
    keywords: ['diff', 'compare', 'difference', 'delta', 'text', 'code'],
    component: TextDiffTool,
  },
  {
    id: 'markdown-preview',
    name: 'Markdown Preview',
    description: 'Write Markdown and see it rendered as you type.',
    summary: 'See it as you type',
    kind: 'format',
    icon: FileText,
    keywords: ['markdown', 'md', 'preview', 'editor', 'render'],
    component: MarkdownPreviewTool,
  },
  {
    id: 'color-converter',
    name: 'Color Converter',
    description: 'Convert HEX, RGB and HSL colors, and check contrast.',
    summary: 'HEX, RGB and HSL',
    kind: 'lookup',
    icon: Palette,
    keywords: ['color', 'hex', 'rgb', 'hsl', 'contrast', 'converter'],
    component: ColorConverter,
  },
  {
    id: 'cron-helper',
    name: 'Cron Helper',
    description: 'See what a cron schedule means and when it runs next.',
    summary: 'See the next runs',
    kind: 'lookup',
    icon: Calendar,
    keywords: ['cron', 'schedule', 'cronjob', 'timer', 'parse', 'interval'],
    component: CronHelper,
  },
  {
    id: 'http-status',
    name: 'HTTP Status Codes',
    description: 'Look up what a status code means, or check the headers a URL returns.',
    summary: 'What each code means',
    kind: 'lookup',
    icon: Globe,
    keywords: ['http', 'status', 'code', '404', '500', 'headers', 'cors', 'inspect'],
    component: HttpStatusTool,
  },
  {
    id: 'log-viewer',
    name: 'Log Viewer',
    description: 'Open a log file, then search and filter it by level, source or time.',
    summary: 'Search and filter logs',
    kind: 'lookup',
    icon: ScrollText,
    keywords: ['log', 'logs', 'viewer', 'search', 'filter', 'error', 'json lines'],
    component: LogViewer,
  },
  {
    id: 'gitignore',
    name: '.gitignore Generator',
    description: 'Pick what your project uses and copy a ready .gitignore file.',
    summary: 'For your stack',
    kind: 'generate',
    icon: FileX2,
    keywords: ['git', 'gitignore', 'ignore', 'template'],
    component: GitignoreTool,
  },
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS_REGISTRY.find((t) => t.id === id);
}
