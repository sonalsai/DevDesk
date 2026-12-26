export interface GitignorePreset {
  id: string;
  name: string;
  description: string;
  patterns: string[];
}

export const GITIGNORE_PRESETS: GitignorePreset[] = [
  {
    id: 'node',
    name: 'Node.js & NPM / Yarn / Pnpm',
    description: 'Dependencies, lockfile variants, npm debug logs, and build artifacts',
    patterns: [
      'node_modules/',
      'npm-debug.log*',
      'yarn-debug.log*',
      'yarn-error.log*',
      'pnpm-debug.log*',
      '.pnpm-store/',
      '.npm',
      '.yarn/cache',
      '.yarn/unplugged',
      '.yarn/build-state.yml',
    ],
  },
  {
    id: 'react-vite',
    name: 'React & Vite',
    description: 'Vite build output directory, dev server cache, and TypeScript builds',
    patterns: [
      'dist/',
      'dist-ssr/',
      '*.local',
      '.vite/',
      '*.tsbuildinfo',
      '.eslintcache',
    ],
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    description: 'Next.js build cache, telemetry, and exported standalone bundles',
    patterns: [
      '.next/',
      'out/',
      '.next/cache/',
      'next-env.d.ts',
    ],
  },
  {
    id: 'python',
    name: 'Python',
    description: 'Bytecode, virtualenvs, __pycache__, mypy, pytest, and dist artifacts',
    patterns: [
      '__pycache__/',
      '*.py[cod]',
      '*$py.class',
      '.venv/',
      'venv/',
      'env/',
      'ENV/',
      '*.egg-info/',
      '.eggs/',
      'dist/',
      'build/',
      '.pytest_cache/',
      '.mypy_cache/',
      '.ruff_cache/',
    ],
  },
  {
    id: 'java',
    name: 'Java & Gradle / Maven',
    description: 'Class files, Gradle wrapper build artifacts, and Maven target directories',
    patterns: [
      '*.class',
      '*.jar',
      '*.war',
      '*.ear',
      'target/',
      'build/',
      '.gradle/',
      'gradle-app.setting',
      '!gradle-wrapper.jar',
    ],
  },
  {
    id: 'go',
    name: 'Go',
    description: 'Compiled binaries and test outputs',
    patterns: [
      '*.exe',
      '*.exe~',
      '*.dll',
      '*.so',
      '*.dylib',
      'bin/',
      'dist/',
      '*.test',
    ],
  },
  {
    id: 'rust',
    name: 'Rust / Cargo',
    description: 'Cargo target artifacts and debug build symbols',
    patterns: [
      'target/',
      '**/*.rs.bk',
    ],
  },
  {
    id: 'docker',
    name: 'Docker',
    description: 'Docker config and local compose overrides',
    patterns: [
      '.docker/',
      'docker-compose.override.yml',
    ],
  },
  {
    id: 'env-files',
    name: 'Environment & Secrets (.env)',
    description: 'Prevent leaking local secrets, tokens, API keys, and environment files',
    patterns: [
      '.env',
      '.env.local',
      '.env.development.local',
      '.env.test.local',
      '.env.production.local',
      '*.env',
      '*.pem',
      '*.key',
      'credentials.json',
      'secrets.yaml',
    ],
  },
  {
    id: 'os-system',
    name: 'Operating System (macOS & Windows)',
    description: 'macOS .DS_Store, Windows Thumbs.db, desktop.ini, and spotfiles',
    patterns: [
      '.DS_Store',
      '.DS_Store?',
      '._*',
      '.Spotlight-V100',
      '.Trashes',
      'ehthumbs.db',
      'Thumbs.db',
      'desktop.ini',
    ],
  },
  {
    id: 'ides',
    name: 'IDEs (VS Code, JetBrains, Sublime)',
    description: 'Workspace state, history, editor configs, and project metadata',
    patterns: [
      '.vscode/*',
      '!.vscode/settings.json',
      '!.vscode/tasks.json',
      '!.vscode/launch.json',
      '!.vscode/extensions.json',
      '.idea/',
      '*.suo',
      '*.ntvs*',
      '*.njsproj',
      '*.swp',
      '*~',
    ],
  },
];

/**
 * Combines selected preset IDs and custom patterns into a clean .gitignore document.
 */
export function generateGitignoreContent(
  selectedPresetIds: string[],
  customPatterns: string[] = []
): string {
  const chunks: string[] = [
    '# Created with DevDesk',
    '',
  ];

  for (const id of selectedPresetIds) {
    const preset = GITIGNORE_PRESETS.find((p) => p.id === id);
    if (!preset) continue;

    chunks.push(`### ${preset.name} ###`);
    for (const pattern of preset.patterns) {
      chunks.push(pattern);
    }
    chunks.push('');
  }

  if (customPatterns.some((pat) => pat.trim())) {
    chunks.push('### Custom Patterns ###');
    for (const pat of customPatterns) {
      if (pat.trim()) chunks.push(pat.trim());
    }
    chunks.push('');
  }

  return chunks.join('\n');
}
