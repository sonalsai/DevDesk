import { Validator, type Schema } from '@cfworker/json-schema';

export interface SchemaIssue {
  /** Such as users[0].name, or $ for the whole document */
  path: string;
  message: string;
}

/** "#/users/0/name" → "users[0].name" */
function readablePath(location: string): string {
  const steps = location.split('/').slice(1).map((step) => decodeURIComponent(step).replaceAll('~1', '/').replaceAll('~0', '~'));
  return steps.reduce((path, step) => (/^\d+$/.test(step) ? `${path}[${step}]` : path ? `${path}.${step}` : step), '') || '$';
}

// These only say that something inside them is wrong, and that is listed too
const WRAPPERS = new Set(['properties', 'patternProperties', 'additionalProperties', 'unevaluatedProperties', 'items', 'prefixItems', 'additionalItems', 'unevaluatedItems', '$ref', '$dynamicRef', 'allOf', 'dependentSchemas']);

const parse = (text: string, side: string) => {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${side}: ${(err as Error).message}`, { cause: err });
  }
};

/** Checks JSON against a schema. `error` is set when one of the two texts can't be used. */
export function validateJson(json: string, schemaText: string): { error?: string; issues?: SchemaIssue[] } {
  try {
    const data = parse(json, 'JSON');
    const schema = parse(schemaText, 'Schema');
    if (typeof schema !== 'boolean' && (typeof schema !== 'object' || schema === null || Array.isArray(schema))) {
      return { error: 'Schema: it must be an object, such as {"type": "object"}.' };
    }
    let errors;
    try {
      const draft = /draft-0?(4|7)/.exec(schema.$schema ?? '')?.[1] ?? (/2019-09/.test(schema.$schema ?? '') ? '2019-09' : '2020-12');
      errors = new Validator(schema as Schema, draft as '4' | '7' | '2019-09' | '2020-12', false).validate(data).errors;
    } catch (err) {
      return { error: `Schema: ${(err as Error).message.split('\n')[0]}` };
    }
    const issues = errors
      .filter((e) => !WRAPPERS.has(e.keyword))
      .map((e) => ({
        path: readablePath(e.instanceLocation),
        message: e.keyword === 'false' ? 'This is not allowed here.' : e.error.replace(/^Instance /, 'This ').replace(/^This type/, 'Its type'),
      }));
    return { issues };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
