import YAML from 'yaml';
import type {
  HttpMethod,
  ApiCollection,
  ApiRequest,
  Environment,
  KeyValueParam,
  OpenApiSpecification,
  OpenApiOperation,
} from '../../types/api';

export interface OpenApiParseResult {
  specification: OpenApiSpecification;
  warnings: string[];
  errors: string[];
}

/** Follows a local reference such as "#/components/schemas/Pet". Returns undefined if it leads nowhere. */
function deref(doc: any, node: any): any {
  for (let hops = 0; typeof node?.$ref === 'string'; hops++) {
    if (hops > 20 || !node.$ref.startsWith('#/')) return undefined;
    node = node.$ref
      .slice(2)
      .split('/')
      .reduce(
        (parent: any, key: string) => parent?.[decodeURIComponent(key).replace(/~1/g, '/').replace(/~0/g, '~')],
        doc
      );
  }
  return node;
}

const STRING_SAMPLES: Record<string, string> = {
  'date-time': '2026-01-01T00:00:00Z',
  date: '2026-01-01',
  uuid: '00000000-0000-4000-8000-000000000000',
  email: 'user@example.com',
  uri: 'https://example.com',
};

/** Builds an example value for a schema. `path` holds the schemas being expanded, to stop at cycles. */
export function sampleFromSchema(schemaOrRef: any, doc: any, path: any[] = []): any {
  const schema = deref(doc, schemaOrRef);
  if (!schema || typeof schema !== 'object' || path.includes(schema)) return null;
  const given = schema.example ?? schema.examples?.[0] ?? schema.default ?? schema.const ?? schema.enum?.[0];
  if (given !== undefined) return given;

  const inner = [...path, schema];
  if (schema.allOf || schema.properties) {
    const sample: Record<string, any> = {};
    for (const part of schema.allOf ?? []) Object.assign(sample, sampleFromSchema(part, doc, inner));
    for (const [key, prop] of Object.entries(schema.properties ?? {})) {
      if (!deref(doc, prop)?.readOnly) sample[key] = sampleFromSchema(prop, doc, inner);
    }
    return sample;
  }
  if (schema.oneOf || schema.anyOf) return sampleFromSchema((schema.oneOf ?? schema.anyOf)[0], doc, inner);

  const type = Array.isArray(schema.type) ? schema.type.find((t: string) => t !== 'null') : schema.type;
  if (type === 'array' || schema.items) return schema.items ? [sampleFromSchema(schema.items, doc, inner)] : [];
  if (type === 'object') return {};
  if (type === 'integer' || type === 'number') return schema.minimum ?? 0;
  if (type === 'boolean') return false;
  if (type === 'string') return STRING_SAMPLES[schema.format] ?? 'string';
  return null;
}

/** Example request body and its content type, or null when the operation takes none. */
export function sampleRequestBody(
  op: OpenApiOperation,
  doc: any
): { contentType: string; sample: any } | null {
  const content = op.requestBody?.content;
  if (!content) return null;
  const types = Object.keys(content);
  const contentType = types.find((t) => /json/i.test(t)) ?? types[0];
  if (!contentType) return null;

  const media = content[contentType];
  const firstExample = deref(doc, Object.values(media.examples ?? {})[0]);
  return { contentType, sample: media.example ?? firstExample?.value ?? sampleFromSchema(media.schema, doc) };
}

/** Swagger 2 describes the body as parameters; turns those into an OpenAPI 3 requestBody. */
function swagger2Body(params: any[], consumes: string[] | undefined): any {
  const body = params.find((p) => p.in === 'body');
  if (body) {
    const contentType = consumes?.find((t) => /json/i.test(t)) ?? consumes?.[0] ?? 'application/json';
    return { required: body.required, description: body.description, content: { [contentType]: { schema: body.schema } } };
  }
  const fields = params.filter((p) => p.in === 'formData');
  if (fields.length === 0) return undefined;
  const contentType = consumes?.find((t) => /form/i.test(t)) ?? 'application/x-www-form-urlencoded';
  const properties = Object.fromEntries(fields.map((f) => [f.name, f]));
  return { content: { [contentType]: { schema: { type: 'object', properties } } } };
}

/**
 * Parses raw JSON or YAML text into a standard OpenAPI 3.0 / 3.1 specification object.
 */
export function parseOpenApiDocument(rawContent: string): OpenApiParseResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!rawContent || !rawContent.trim()) {
    return {
      specification: createEmptySpec(),
      warnings,
      errors: ['Specification content is empty'],
    };
  }

  let doc: any = null;

  // Try JSON first, fallback to YAML
  try {
    doc = JSON.parse(rawContent);
  } catch {
    try {
      doc = YAML.parse(rawContent);
    } catch (yamlErr: any) {
      return {
        specification: createEmptySpec(),
        warnings,
        errors: [`Failed to parse document as JSON or YAML: ${yamlErr.message}`],
      };
    }
  }

  if (!doc || typeof doc !== 'object') {
    return {
      specification: createEmptySpec(),
      warnings,
      errors: ['Document root must be a valid JSON or YAML object'],
    };
  }

  // Version check (OpenAPI 3.0.x / 3.1.x or Swagger 2.0)
  const openapiVersion = doc.openapi || doc.swagger;
  if (!openapiVersion && !doc.paths) {
    return {
      specification: createEmptySpec(),
      warnings,
      errors: ['Document does not contain valid OpenAPI/Swagger root fields ("openapi"/"swagger" or "paths")'],
    };
  }
  if (!openapiVersion) {
    warnings.push('Document does not declare an "openapi" or "swagger" version string. Assuming OpenAPI 3.0.');
  }

  if (!doc.paths || typeof doc.paths !== 'object') {
    errors.push('Document is missing required "paths" definition object');
  }

  if (errors.length > 0) {
    return {
      specification: createEmptySpec(),
      warnings,
      errors,
    };
  }

  const title = doc.info?.title || 'Imported API';
  const version = doc.info?.version || '1.0.0';
  const description = doc.info?.description || '';

  // Extract Servers
  const servers: Array<{ url: string; description?: string }> = [];
  if (Array.isArray(doc.servers)) {
    doc.servers.forEach((s: any) => {
      if (s?.url) {
        servers.push({
          url: s.url.replace(/\{(\w+)\}/g, (match: string, name: string) => s.variables?.[name]?.default ?? match),
          description: s.description,
        });
      }
    });
  } else if (doc.host) {
    // Swagger 2.0 fallback
    const scheme = doc.schemes?.[0] || 'https';
    servers.push({
      url: `${scheme}://${doc.host}${doc.basePath || ''}`,
      description: 'Host from Swagger 2.0',
    });
  }

  if (servers.length === 0) {
    servers.push({ url: 'https://api.example.com', description: 'Default fallback host' });
    warnings.push('No servers were defined in the document. Added fallback server "https://api.example.com".');
  }

  if (servers.some((s) => !/^https?:\/\//i.test(s.url))) {
    warnings.push('A server address is relative. Set base_url to a full address before sending requests.');
  }

  const externalRef = JSON.stringify(doc).match(/"\$ref":"([^#"][^"]*)"/)?.[1];
  if (externalRef) {
    warnings.push(`References to other files are not loaded (for example "${externalRef}").`);
  }

  // Extract Tags
  const tags: Array<{ name: string; description?: string }> = [];
  if (Array.isArray(doc.tags)) {
    doc.tags.forEach((t: any) => {
      if (t?.name) {
        tags.push({ name: t.name, description: t.description });
      }
    });
  }

  // Extract Operations from Paths
  const operations: OpenApiOperation[] = [];
  const paths = doc.paths || {};

  const validMethods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

  Object.keys(paths).forEach((path) => {
    const pathItem = deref(doc, paths[path]);
    if (!pathItem || typeof pathItem !== 'object') return;

    validMethods.forEach((method) => {
      const op = pathItem[method.toLowerCase()];
      if (op && typeof op === 'object') {
        const opTags = Array.isArray(op.tags) ? op.tags : ['Default'];
        const parameters: OpenApiOperation['parameters'] = [];

        // An operation-level parameter replaces the path-level one with the same name and place
        const rawParams = new Map<string, any>();
        [...(pathItem.parameters || []), ...(op.parameters || [])].forEach((ref: any) => {
          const p = deref(doc, ref);
          if (p?.name && p?.in) rawParams.set(`${p.in}:${p.name}`, p);
        });
        rawParams.forEach((p) => {
          if (p.in === 'body' || p.in === 'formData') return;
          // Swagger 2 puts the type on the parameter itself
          const schema = deref(doc, p.schema) ?? (p.type ? { type: p.type, format: p.format } : undefined);
          parameters.push({
            name: p.name,
            in: p.in,
            required: !!p.required,
            description: p.description,
            schema,
            example: p.example ?? schema?.example ?? p.default ?? schema?.default,
          });
        });

        operations.push({
          id: op.operationId || `op-${method.toLowerCase()}-${path.replace(/[^a-zA-Z0-9]/g, '_')}`,
          path,
          method,
          operationId: op.operationId,
          summary: op.summary || `${method} ${path}`,
          description: op.description || '',
          tags: opTags,
          parameters,
          requestBody:
            deref(doc, op.requestBody) ?? swagger2Body([...rawParams.values()], op.consumes ?? doc.consumes),
          responses: op.responses || {},
          security: op.security || doc.security,
        });
      }
    });
  });

  if (operations.length === 0) {
    warnings.push('No valid HTTP operations found in the "paths" object.');
  }

  const schemas = doc.components?.schemas || doc.definitions || {};
  const securitySchemes = doc.components?.securitySchemes || doc.securityDefinitions || {};

  return {
    specification: {
      openapiVersion: openapiVersion || '3.0.0',
      title,
      version,
      description,
      servers,
      tags,
      operations,
      schemas,
      securitySchemes,
      rawSpec: doc,
    },
    warnings,
    errors,
  };
}

function createEmptySpec(): OpenApiSpecification {
  return {
    openapiVersion: '3.0.0',
    title: 'Empty Specification',
    version: '1.0.0',
    description: '',
    servers: [],
    tags: [],
    operations: [],
    schemas: {},
    securitySchemes: {},
  };
}

/**
 * Converts a parsed OpenAPI specification into a DevDesk ApiCollection and associated ApiRequests.
 */
export function generateCollectionFromOpenApi(
  spec: OpenApiSpecification,
  collectionName?: string
): {
  collection: ApiCollection;
  requests: ApiRequest[];
  environments: Environment[];
} {
  const collectionId = `col-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const collection: ApiCollection = {
    id: collectionId,
    name: collectionName || spec.title || 'Imported API',
    description: spec.description || `Generated from OpenAPI ${spec.openapiVersion} (${spec.operations.length} endpoints)`,
    order: 0,
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
  };

  const requests: ApiRequest[] = spec.operations.map((op, idx) => {
    const queryParams: KeyValueParam[] = [];
    const headers: KeyValueParam[] = [
      { id: `h-acc-${idx}`, key: 'Accept', value: 'application/json', enabled: true },
    ];

    op.parameters.forEach((param, pIdx) => {
      if (param.in === 'query') {
        queryParams.push({
          id: `p-${idx}-${pIdx}`,
          key: param.name,
          value: param.example !== undefined ? String(param.example) : '',
          enabled: !!param.required,
          description: param.description,
        });
      } else if (param.in === 'header') {
        headers.push({
          id: `h-${idx}-${pIdx}`,
          key: param.name,
          value: param.example !== undefined ? String(param.example) : '',
          enabled: !!param.required,
          description: param.description,
        });
      }
    });

    const body: ApiRequest['body'] = {
      type: 'none',
      rawText: '',
      jsonContent: '',
      formParams: [],
      multipartParams: [],
    };
    const bodySample = sampleRequestBody(op, spec.rawSpec);
    if (bodySample) {
      const { contentType, sample } = bodySample;
      const fields: KeyValueParam[] = Object.entries(sample ?? {}).map(([key, value], fIdx) => ({
        id: `f-${idx}-${fIdx}`,
        key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value),
        enabled: true,
      }));

      if (/multipart/i.test(contentType)) {
        body.type = 'multipart';
        body.multipartParams = fields;
      } else if (/urlencoded/i.test(contentType)) {
        body.type = 'form-urlencoded';
        body.formParams = fields;
      } else {
        headers.push({ id: `h-ct-${idx}`, key: 'Content-Type', value: contentType, enabled: true });
        if (/json/i.test(contentType)) {
          body.type = 'json';
          body.jsonContent = JSON.stringify(sample ?? {}, null, 2);
        } else {
          body.type = 'raw';
          body.rawText = typeof sample === 'string' ? sample : '';
        }
      }
    }

    return {
      id: `req-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      collectionId,
      name: op.summary || `${op.method} ${op.path}`,
      description: op.description,
      method: op.method,
      // {petId} becomes the variable {{petId}}
      url: `{{base_url}}${op.path.replace(/\{([^{}]+)\}/g, '{{$1}}')}`,
      params: queryParams,
      headers,
      body,
      auth: { type: 'none' },
      createdAt: now,
      updatedAt: now,
    };
  });

  const environments: Environment[] = mapServersToEnvironments(spec);

  return {
    collection,
    requests,
    environments,
  };
}

/**
 * Maps OpenAPI servers array into DevDesk Environments.
 */
export function mapServersToEnvironments(spec: OpenApiSpecification): Environment[] {
  const now = new Date().toISOString();
  const pathParams = new Map(
    spec.operations.flatMap((op) => op.parameters.filter((p) => p.in === 'path').map((p) => [p.name, p]))
  );
  return spec.servers.map((server, sIdx) => ({
    id: `env-openapi-${Date.now()}-${sIdx}`,
    name:
      server.description ||
      (spec.servers.length === 1 ? `${spec.title} Host` : `Server ${sIdx + 1}`),
    description: `Auto-generated environment from OpenAPI server: ${server.url}`,
    variables: [
      {
        id: `var-${sIdx}-base`,
        key: 'base_url',
        value: server.url.replace(/\/+$/, ''),
        isSecret: false,
        enabled: true,
      },
      ...Array.from(pathParams.values(), (p) => ({
        id: `var-${sIdx}-${p.name}`,
        key: p.name,
        value: String(p.example ?? 1),
        isSecret: false,
        enabled: true,
      })),
    ],
    createdAt: now,
    updatedAt: now,
  }));
}
