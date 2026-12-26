type Shape =
  | { kind: 'plain'; name: string }
  | { kind: 'list'; item: Shape | null }
  | { kind: 'object'; fields: Map<string, { shape: Shape; optional: boolean }> }
  | { kind: 'union'; options: Shape[] };

function readShape(value: unknown): Shape {
  if (value === null) return { kind: 'plain', name: 'null' };
  if (Array.isArray(value)) return { kind: 'list', item: value.length ? merge(value.map(readShape)) : null };
  if (typeof value !== 'object') return { kind: 'plain', name: typeof value };
  return { kind: 'object', fields: new Map(Object.entries(value).map(([key, v]) => [key, { shape: readShape(v), optional: false }])) };
}

/** One shape that fits them all: objects become one object, where a key some lack is optional. */
function merge(shapes: Shape[]): Shape {
  const flat = shapes.flatMap((shape) => (shape.kind === 'union' ? shape.options : [shape]));
  const options: Shape[] = [];

  const objects = flat.filter((shape) => shape.kind === 'object');
  const lists = flat.filter((shape) => shape.kind === 'list');
  let mergedObjects = false;
  let mergedLists = false;
  const names = new Set<string>();
  for (const shape of flat) {
    if (shape.kind === 'plain' && !names.has(shape.name)) {
      names.add(shape.name);
      options.push(shape);
    } else if (shape.kind === 'list' && !mergedLists) {
      mergedLists = true;
      const items = lists.flatMap((list) => list.item ?? []);
      options.push({ kind: 'list', item: items.length ? merge(items) : null });
    } else if (shape.kind === 'object' && !mergedObjects) {
      mergedObjects = true;
      const keys = [...new Set(objects.flatMap((object) => [...object.fields.keys()]))];
      const fields = new Map(
        keys.map((key) => {
          const found = objects.flatMap((object) => object.fields.get(key) ?? []);
          return [key, { shape: merge(found.map((f) => f.shape)), optional: found.length < objects.length || found.some((f) => f.optional) }];
        })
      );
      options.push({ kind: 'object', fields });
    }
  }
  return options.length === 1 ? options[0] : { kind: 'union', options };
}

function typeName(text: string): string {
  const name = (text.match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => word[0].toUpperCase() + word.slice(1)).join('');
  return /^\p{L}/u.test(name) ? name : `Type${name}`;
}

const singular = (word: string) =>
  /ies$/i.test(word) ? word.replace(/ies$/i, 'y') : /(ss|us|is)$/i.test(word) ? word : word.replace(/(?<=ch|sh|x|ss)es$|s$/i, '');

interface Options {
  rootName?: string;
  style?: 'interface' | 'type';
}

/** Writes TypeScript types that describe a JSON sample. Throws when the text is not JSON. */
export function jsonToTypescript(json: string, { rootName = 'Root', style = 'interface' }: Options = {}): string {
  const root = typeName(rootName);
  const blocks: string[] = [];
  const bodies = new Map<string, string>(); // The body of each object, to its name
  const taken = new Set<string>();

  const write = (shape: Shape, name: string): string => {
    if (shape.kind === 'plain') return shape.name;
    if (shape.kind === 'union') return shape.options.map((option) => write(option, name)).join(' | ');
    if (shape.kind === 'list') {
      if (!shape.item) return 'unknown[]';
      const single = singular(name);
      const item = write(shape.item, taken.has(name) && single === name ? `${name}Item` : single);
      return shape.item.kind === 'union' ? `(${item})[]` : `${item}[]`;
    }
    if (shape.fields.size === 0) return 'Record<string, unknown>';

    // Its place in the file comes before the objects inside it
    const place = blocks.push('') - 1;
    let unique = name;
    for (let n = 2; taken.has(unique) && name !== root; n++) unique = `${name}${n}`;
    const isNew = !taken.has(unique);
    taken.add(unique);
    const lines = [...shape.fields].map(([key, field]) => {
      const label = /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(key) ? key : JSON.stringify(key);
      return `  ${label}${field.optional ? '?' : ''}: ${write(field.shape, typeName(key))};`;
    });
    const body = `{\n${lines.join('\n')}\n}`;
    const existing = bodies.get(body);
    if (existing) {
      if (isNew) taken.delete(unique);
      return existing;
    }
    bodies.set(body, unique);
    blocks[place] = style === 'interface' ? `export interface ${unique} ${body}` : `export type ${unique} = ${body};`;
    return unique;
  };

  const shape = readShape(JSON.parse(json));
  if (shape.kind !== 'object' || shape.fields.size === 0) {
    taken.add(root);
    const place = blocks.push('') - 1;
    blocks[place] = `export type ${root} = ${write(shape, root)};`;
  } else write(shape, root);
  return blocks.filter(Boolean).join('\n\n') + '\n';
}
