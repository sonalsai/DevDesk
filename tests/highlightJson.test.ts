import { describe, it, expect } from 'vitest';
import type { ReactElement } from 'react';
import { highlightJson } from '../src/utils/highlightJson';

type Part = string | ReactElement<{ className: string; children: string }>;
const textOf = (part: Part) => (typeof part === 'string' ? part : part.props.children);

describe('highlightJson', () => {
  it('colors keys, strings and values without changing a single character', () => {
    const json = '{\n  "a \\"b\\"": "x: 1",\n  "n": -1.5e3, "ok": true, "z": [null, "2"]\n}\n';
    const parts = highlightJson(json) as Part[];
    const colored = parts.filter((p) => typeof p !== 'string').map((p) => [p.props.className, p.props.children]);

    expect(parts.map(textOf).join('')).toBe(json);
    expect(colored).toContainEqual(['code-key', '"a \\"b\\""']);
    expect(colored).toContainEqual(['code-string', '"x: 1"']);
    expect(colored).toContainEqual(['code-value', '-1.5e3']);
    expect(colored).toContainEqual(['code-string', '"2"']);
  });

  it('leaves other text and very long text alone', () => {
    expect(highlightJson('name: "x"')).toBe('name: "x"');
    const long = `[${'1,'.repeat(30_000)}1]`;
    expect(highlightJson(long)).toBe(long);
  });
});
