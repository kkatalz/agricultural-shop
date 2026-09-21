import { registry, secured, dataOf, json, jsonBody, z } from './registry';
import {
  listPartsQuerySchema,
  listMachinesQuerySchema,
  listCompatibilitiesQuerySchema,
} from './queries';
import {
  ErrorResponse,
  ValidationErrorResponse,
  AuthResponse,
  TokenPair,
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  Category,
  CategoryInput,
  CategoryPatch,
  Machine,
  MachineInput,
  Part,
  PartDetail,
  PartInput,
  PartPatch,
  Photo,
  PhotoUpload,
  Compatibility,
  CompatibilityInput,
  CompatibilityPatch,
  idParam,
  compatibilityKeyParams,
} from './schemas';

/* Reusable error responses, matching src/middleware/error.ts. */
const badRequest = json('Malformed path parameter or unknown reference', ErrorResponse);
const invalid = json('The request body failed validation', ValidationErrorResponse);
const unauthorized = json('Missing, invalid or expired access token', ErrorResponse);
const forbidden = json('Authenticated, but the ADMIN role is required', ErrorResponse);
const notFound = json('No such record', ErrorResponse);
const conflict = (description: string) => json(description, ErrorResponse);

/** The four errors every admin-only write can return. */
const adminErrors = {
  400: invalid,
  401: unauthorized,
  403: forbidden,
};

// ------------------------------------------------------------------ auth

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags: ['Auth'],
  summary: 'Register a new customer',
  description:
    'Always creates a CUSTOMER. The admin account comes from the seed script.',
  request: jsonBody(RegisterRequest),
  responses: {
    201: json('Account created, tokens issued', AuthResponse),
    400: invalid,
    409: conflict('Email already registered'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Log in and get a token pair',
  request: jsonBody(LoginRequest),
  responses: {
    200: json('Signed in', AuthResponse),
    400: invalid,
    401: json('Invalid credentials', ErrorResponse),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  summary: 'Exchange a refresh token for a new pair',
  description:
    'The refresh token sent in is revoked, so each one can be used only once.',
  request: jsonBody(RefreshTokenRequest),
  responses: {
    200: json('New token pair', TokenPair),
    400: invalid,
    401: json('Refresh token invalid, expired or already revoked', ErrorResponse),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags: ['Auth'],
  summary: 'Revoke a refresh token',
  security: secured,
  request: jsonBody(RefreshTokenRequest),
  responses: {
    204: { description: 'Logged out, nothing returned' },
    400: invalid,
    401: unauthorized,
  },
});

// ----------------------------------------------------------------- parts

registry.registerPath({
  method: 'get',
  path: '/parts',
  tags: ['Parts'],
  summary: 'List parts',
  description: 'Public. All filters are optional and combine with AND.',
  request: { query: listPartsQuerySchema },
  responses: {
    200: json(
      'Newest first, with category, OEM codes and photos included',
      dataOf(z.array(Part)),
    ),
    400: invalid,
  },
});

registry.registerPath({
  method: 'post',
  path: '/parts',
  tags: ['Parts'],
  summary: 'Create a part',
  security: secured,
  request: jsonBody(PartInput),
  responses: {
    201: json('Created', dataOf(Part)),
    ...adminErrors,
    409: conflict('SKU or one of the OEM codes is already taken'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/parts/search/oem/{code}',
  tags: ['Parts'],
  summary: 'Find parts by exact OEM code',
  description: 'Public. Exact match, not a substring search.',
  request: {
    params: z.object({
      code: z.string().openapi({ param: { name: 'code', in: 'path' }, example: 'RE504836' }),
    }),
  },
  responses: {
    200: json('Matching parts, empty array if none', dataOf(z.array(Part))),
  },
});

registry.registerPath({
  method: 'get',
  path: '/parts/{id}',
  tags: ['Parts'],
  summary: 'Get one part',
  description: 'Public. Includes the machines this part is compatible with.',
  request: { params: idParam('Part') },
  responses: {
    200: json('The part', dataOf(PartDetail)),
    400: badRequest,
    404: notFound,
  },
});

registry.registerPath({
  method: 'patch',
  path: '/parts/{id}',
  tags: ['Parts'],
  summary: 'Update a part',
  security: secured,
  request: { params: idParam('Part'), ...jsonBody(PartPatch) },
  responses: {
    200: json('Updated', dataOf(Part)),
    ...adminErrors,
    404: notFound,
    409: conflict('SKU or one of the OEM codes is already taken'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/parts/{id}',
  tags: ['Parts'],
  summary: 'Delete a part',
  security: secured,
  request: { params: idParam('Part') },
  responses: {
    200: json('The deleted part', dataOf(Part)),
    400: badRequest,
    401: unauthorized,
    403: forbidden,
    404: notFound,
    409: conflict('The part is referenced by an inquiry'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/parts/{id}/photos',
  tags: ['Parts'],
  summary: 'Upload a photo for a part',
  description:
    'Multipart upload. Marking a photo primary clears the flag on the others.',
  security: secured,
  request: {
    params: idParam('Part'),
    body: {
      required: true,
      content: { 'multipart/form-data': { schema: PhotoUpload } },
    },
  },
  responses: {
    201: json('Photo stored', dataOf(Photo)),
    400: json('No file, wrong type or over the 5 MB limit', ErrorResponse),
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/parts/photos/{id}',
  tags: ['Parts'],
  summary: 'Delete a photo',
  description: 'Removes the database row and the file on disk.',
  security: secured,
  request: { params: idParam('Photo, not the part') },
  responses: {
    200: json('The deleted photo', dataOf(Photo)),
    400: badRequest,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});

// ------------------------------------------------------------ categories

registry.registerPath({
  method: 'get',
  path: '/categories',
  tags: ['Categories'],
  summary: 'List categories',
  description: 'Public, sorted by name.',
  responses: {
    200: json('All categories', dataOf(z.array(Category))),
  },
});

registry.registerPath({
  method: 'post',
  path: '/categories',
  tags: ['Categories'],
  summary: 'Create a category',
  security: secured,
  request: jsonBody(CategoryInput),
  responses: {
    201: json('Created', dataOf(Category)),
    ...adminErrors,
    409: conflict('Name or slug already taken'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/categories/{id}',
  tags: ['Categories'],
  summary: 'Get one category',
  request: { params: idParam('Category') },
  responses: {
    200: json('The category', dataOf(Category)),
    400: badRequest,
    404: notFound,
  },
});

registry.registerPath({
  method: 'patch',
  path: '/categories/{id}',
  tags: ['Categories'],
  summary: 'Update a category',
  security: secured,
  request: { params: idParam('Category'), ...jsonBody(CategoryPatch) },
  responses: {
    200: json('Updated', dataOf(Category)),
    ...adminErrors,
    404: notFound,
    409: conflict('Name or slug already taken'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/categories/{id}',
  tags: ['Categories'],
  summary: 'Delete a category',
  description: 'Refused while any part still points at it.',
  security: secured,
  request: { params: idParam('Category') },
  responses: {
    200: json('The deleted category', dataOf(Category)),
    400: badRequest,
    401: unauthorized,
    403: forbidden,
    404: notFound,
    409: conflict('The category still has parts assigned to it'),
  },
});

// -------------------------------------------------------------- machines

registry.registerPath({
  method: 'get',
  path: '/machines',
  tags: ['Machines'],
  summary: 'List machines',
  description: 'Public, sorted by brand then model.',
  request: { query: listMachinesQuerySchema },
  responses: {
    200: json('Matching machines', dataOf(z.array(Machine))),
    400: invalid,
  },
});

registry.registerPath({
  method: 'post',
  path: '/machines',
  tags: ['Machines'],
  summary: 'Create a machine',
  security: secured,
  request: jsonBody(MachineInput),
  responses: {
    201: json('Created', dataOf(Machine)),
    ...adminErrors,
    409: conflict('This brand and model already exists'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/machines/{id}/parts',
  tags: ['Machines'],
  summary: 'List the parts that fit a machine',
  description: 'Public. The read side of the compatibility table.',
  request: { params: idParam('Machine') },
  responses: {
    200: json('Compatible parts, newest first', dataOf(z.array(Part))),
    400: badRequest,
    404: notFound,
  },
});

// -------------------------------------------------------- compatibility

registry.registerPath({
  method: 'get',
  path: '/compatibilities',
  tags: ['Compatibilities'],
  summary: 'List compatibility links',
  description: 'Public. Filter by part, by machine, or neither.',
  request: { query: listCompatibilitiesQuerySchema },
  responses: {
    200: json(
      'Links, each with its part and machine',
      dataOf(z.array(Compatibility)),
    ),
    400: invalid,
  },
});

registry.registerPath({
  method: 'post',
  path: '/compatibilities',
  tags: ['Compatibilities'],
  summary: 'Link a part to a machine',
  security: secured,
  request: jsonBody(CompatibilityInput),
  responses: {
    201: json('Created', dataOf(Compatibility)),
    400: json('Validation failed, or no such part or machine', ValidationErrorResponse),
    401: unauthorized,
    403: forbidden,
    409: conflict('These two are already linked'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/compatibilities/{partId}/{machineId}',
  tags: ['Compatibilities'],
  summary: 'Edit the note on a link',
  security: secured,
  request: { params: compatibilityKeyParams, ...jsonBody(CompatibilityPatch) },
  responses: {
    200: json('Updated', dataOf(Compatibility)),
    ...adminErrors,
    404: notFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/compatibilities/{partId}/{machineId}',
  tags: ['Compatibilities'],
  summary: 'Remove a link',
  security: secured,
  request: { params: compatibilityKeyParams },
  responses: {
    200: json('The deleted link', dataOf(Compatibility)),
    400: badRequest,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});
