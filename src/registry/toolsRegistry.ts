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
    category: 'Formatters & Parsers',
    icon: Braces,
    keywords: ['json', 'format', 'prettify', 'beautify', 'validate', 'minify', 'compress', 'tree', 'sort'],
    component: JsonFormatter,
    isPopular: true,
  },
  {
    id: 'yaml-toolkit',
    name: 'YAML ↔ JSON',
    description: 'Check YAML, tidy it, or convert between YAML and JSON.',
    category: 'Formatters & Parsers',
    icon: FileCode,
    keywords: ['json', 'yaml', 'yml', 'convert', 'validate', 'format', 'config', 'kubernetes'],
    component: YamlTool,
    isPopular: true,
  },
  {
    id: 'jwt-decoder',
    name: 'JWT Decoder',
    description: 'Decode and inspect JSON Web Tokens (Header, Payload, Claims, Expiration).',
    category: 'Encoding & Security',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'decode', 'bearer', 'auth', 'claims', 'expiration'],
    component: JwtDecoder,
    isPopular: true,
  },
  {
    id: 'base64',
    name: 'Base64',
    description: 'Encode and decode text strings to and from Base64 with URL-safe option.',
    category: 'Encoding & Security',
    icon: Binary,
    keywords: ['base64', 'encode', 'decode', 'btoa', 'atob', 'binary', 'string'],
    component: Base64Tool,
    isPopular: true,
  },
  {
    id: 'url-encoder',
    name: 'URL Encoder / Decoder',
    description: 'Encode special URL query parameters and decode percent-encoded URLs.',
    category: 'Encoding & Security',
    icon: Link2,
    keywords: ['url', 'uri', 'encode', 'decode', 'querystring', 'percent'],
    component: UrlEncoderTool,
    isPopular: false,
  },
  {
    id: 'uuid-generator',
    name: 'UUID Generator',
    description: 'Generate cryptographically secure Version 4 UUIDs individually or in bulk.',
    category: 'Generators',
    icon: Fingerprint,
    keywords: ['uuid', 'guid', 'v4', 'random', 'id', 'crypto'],
    component: UuidGenerator,
    isPopular: true,
  },
  {
    id: 'regex-tester',
    name: 'Regex Tester',
    description: 'Test regular expressions against target text with real-time match groups and flags.',
    category: 'Inspectors & Helpers',
    icon: Search,
    keywords: ['regex', 'regular expression', 'pattern', 'match', 'test', 'groups'],
    component: RegexTester,
    isPopular: true,
  },
  {
    id: 'timestamp',
    name: 'Timestamp Converter',
    description: 'Convert between Unix timestamps (seconds & milliseconds) and human readable dates.',
    category: 'Inspectors & Helpers',
    icon: Clock,
    keywords: ['timestamp', 'epoch', 'date', 'time', 'unix', 'iso'],
    component: TimestampTool,
    isPopular: true,
  },
  {
    id: 'hash-generator',
    name: 'Hash Generator',
    description: 'Create SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text.',
    category: 'Encoding & Security',
    icon: Hash,
    keywords: ['hash', 'sha', 'sha1', 'sha256', 'sha512', 'checksum', 'digest'],
    component: HashGenerator,
    isPopular: false,
  },
  {
    id: 'password-generator',
    name: 'Password Generator',
    description: 'Generate strong, customizable passwords with entropy rating and symbol control.',
    category: 'Generators',
    icon: Lock,
    keywords: ['password', 'generator', 'security', 'random', 'entropy'],
    component: PasswordGenerator,
    isPopular: true,
  },
  {
    id: 'text-diff',
    name: 'Text Diff Checker',
    description: 'Side-by-side and unified diff viewer to compare two text snippets with inline highlights.',
    category: 'Inspectors & Helpers',
    icon: GitCompare,
    keywords: ['diff', 'compare', 'difference', 'delta', 'text', 'code'],
    component: TextDiffTool,
    isPopular: false,
  },
  {
    id: 'markdown-preview',
    name: 'Markdown Preview',
    description: 'Write Markdown and see it rendered as you type.',
    category: 'Inspectors & Helpers',
    icon: FileText,
    keywords: ['markdown', 'md', 'preview', 'editor', 'render'],
    component: MarkdownPreviewTool,
    isPopular: false,
  },
  {
    id: 'color-converter',
    name: 'Color Converter',
    description: 'Convert between HEX, RGB, and HSL color formats with preview and WCAG contrast check.',
    category: 'Inspectors & Helpers',
    icon: Palette,
    keywords: ['color', 'hex', 'rgb', 'hsl', 'contrast', 'converter'],
    component: ColorConverter,
    isPopular: false,
  },
  {
    id: 'cron-helper',
    name: 'Cron Helper',
    description: 'See what a cron schedule means and when it runs next.',
    category: 'Inspectors & Helpers',
    icon: Calendar,
    keywords: ['cron', 'schedule', 'cronjob', 'timer', 'parse', 'interval'],
    component: CronHelper,
    isPopular: true,
  },
  {
    id: 'http-status',
    name: 'HTTP Status Codes',
    description: 'Look up what a status code means, or check the headers a URL returns.',
    category: 'Inspectors & Helpers',
    icon: Globe,
    keywords: ['http', 'status', 'code', '404', '500', 'headers', 'cors', 'inspect'],
    component: HttpStatusTool,
    isPopular: false,
  },
  {
    id: 'log-viewer',
    name: 'Log Viewer',
    description: 'Open a log file, then search and filter it by level, source or time.',
    category: 'Inspectors & Helpers',
    icon: ScrollText,
    keywords: ['log', 'logs', 'viewer', 'search', 'filter', 'error', 'json lines'],
    component: LogViewer,
    isPopular: false,
  },
  {
    id: 'gitignore',
    name: '.gitignore Generator',
    description: 'Pick what your project uses and copy a ready .gitignore file.',
    category: 'Generators',
    icon: FileX2,
    keywords: ['git', 'gitignore', 'ignore', 'template'],
    component: GitignoreTool,
    isPopular: false,
  },
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS_REGISTRY.find((t) => t.id === id);
}
