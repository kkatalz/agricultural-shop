import {
  OpenAPIRegistry,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

/**
 * Teaches zod the extra `.openapi()` method used across src/docs to attach
 * descriptions and examples. It patches zod itself, so it has to run once,
 * before any other docs module calls `.openapi()`.
 */
extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

export const bearerAuth = registry.registerComponent(
  'securitySchemes',
  'bearerAuth',
  {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'Paste the `accessToken` returned by /auth/login.',
  },
);

/** Attach to any operation that goes through requireAuth. */
export const secured = [{ [bearerAuth.name]: [] }];

/** Every successful response outside /auth is wrapped in { data: ... }. */
export const dataOf = <T extends z.ZodTypeAny>(schema: T) =>
  z.object({ data: schema });

/** Shorthand for a JSON response body. */
export const json = (description: string, schema: z.ZodTypeAny) => ({
  description,
  content: { 'application/json': { schema } },
});

/** Shorthand for a JSON request body. */
export const jsonBody = (schema: z.ZodTypeAny) => ({
  body: {
    required: true,
    content: { 'application/json': { schema } },
  },
});

export { z };
