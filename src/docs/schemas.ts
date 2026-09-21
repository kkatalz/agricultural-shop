import { registry, z } from './registry';

import {
  registerSchema,
  loginSchema,
  refreshSchema,
} from '../schemas/auth.schema';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../schemas/category.schema';
import { createMachineSchema } from '../schemas/machine.schema';
import { createPartSchema, updatePartSchema } from '../schemas/part.schema';
import {
  createCompatibilitySchema,
  updateCompatibilitySchema,
} from '../schemas/compatibility.schema';

/*
 * Request bodies are the very zod schemas the validate() middleware runs, so
 * the documented rules cannot drift from the enforced ones.
 *
 * Responses have no zod schema in the app (they are Prisma rows), so the shapes
 * below are written out once here, for documentation only.
 */

// ---------------------------------------------------------------- errors

export const ErrorResponse = registry.register(
  'Error',
  z
    .object({ error: z.string() })
    .openapi({ example: { error: 'Part not found' } }),
);

export const ValidationErrorResponse = registry.register(
  'ValidationError',
  z.object({
    error: z.string().openapi({ example: 'Validation error' }),
    details: z.array(
      z.object({
        field: z.string().openapi({ example: 'priceRetail' }),
        message: z.string().openapi({ example: 'Price must be positive' }),
      }),
    ),
  }),
);

// ------------------------------------------------------------------ auth

export const User = registry.register(
  'User',
  z.object({
    id: z.number().int().openapi({ example: 1 }),
    email: z.string().email().openapi({ example: 'admin@example.com' }),
    name: z.string().openapi({ example: 'Admin' }),
    role: z.enum(['ADMIN', 'CUSTOMER']).openapi({ example: 'ADMIN' }),
  }),
);

const tokenPair = z.object({
  accessToken: z.string().openapi({
    description: 'JWT, short lived (JWT_ACCESS_TTL)',
  }),
  refreshToken: z.string().openapi({
    description: 'JWT, stored server side so it can be revoked',
  }),
});

export const TokenPair = registry.register('TokenPair', tokenPair);

export const AuthResponse = registry.register(
  'AuthResponse',
  tokenPair.extend({ user: User }),
);

export const RegisterRequest = registry.register(
  'RegisterRequest',
  registerSchema.openapi({
    example: {
      email: 'customer@example.com',
      password: 'supersecret',
      name: 'Ivan Petrenko',
      phone: '0956587909',
    },
  }),
);

export const LoginRequest = registry.register(
  'LoginRequest',
  loginSchema.openapi({
    example: { email: 'admin@example.com', password: 'adminpassword' },
  }),
);

export const RefreshTokenRequest = registry.register(
  'RefreshTokenRequest',
  refreshSchema,
);

// ------------------------------------------------------------ categories

export const Category = registry.register(
  'Category',
  z.object({
    id: z.number().int().openapi({ example: 1 }),
    name: z.string().openapi({ example: 'Filters' }),
    slug: z.string().openapi({ example: 'filters' }),
  }),
);

export const CategoryInput = registry.register(
  'CategoryInput',
  createCategorySchema.openapi({
    example: { name: 'Filters', slug: 'filters' },
  }),
);

export const CategoryPatch = registry.register(
  'CategoryPatch',
  updateCategorySchema,
);

// -------------------------------------------------------------- machines

export const Machine = registry.register(
  'Machine',
  z.object({
    id: z.number().int().openapi({ example: 4 }),
    brand: z.string().openapi({ example: 'John Deere' }),
    model: z.string().openapi({ example: '6155M' }),
    yearFrom: z.number().int().nullable().openapi({ example: 2015 }),
    yearTo: z.number().int().nullable().openapi({ example: 2021 }),
  }),
);

export const MachineInput = registry.register(
  'MachineInput',
  createMachineSchema.openapi({
    description: 'yearTo must be greater than or equal to yearFrom',
    example: {
      brand: 'John Deere',
      model: '6155M',
      yearFrom: 2015,
      yearTo: 2021,
    },
  }),
);

// ----------------------------------------------------------------- parts

export const OemCode = registry.register(
  'OemCode',
  z.object({
    id: z.number().int().openapi({ example: 7 }),
    code: z.string().openapi({ example: 'RE504836' }),
    brand: z.string().nullable().openapi({ example: 'John Deere' }),
    partId: z.number().int().openapi({ example: 3 }),
  }),
);

export const Photo = registry.register(
  'Photo',
  z.object({
    id: z.number().int().openapi({ example: 2 }),
    url: z.string().openapi({
      description: 'Served statically from /uploads',
      example: '/uploads/1714060800000-123456789.jpg',
    }),
    isPrimary: z.boolean().openapi({ example: true }),
    partId: z.number().int().openapi({ example: 3 }),
  }),
);

const part = z.object({
  id: z.number().int().openapi({ example: 3 }),
  sku: z.string().openapi({ example: 'FLT-0012' }),
  name: z.string().openapi({ example: 'Engine oil filter' }),
  description: z.string().openapi({
    example: 'Spin-on oil filter for 6-cylinder engines.',
  }),
  priceRetail: z.number().int().openapi({
    description: 'Retail price as a whole number, in the smallest currency unit',
    example: 45000,
  }),
  stock: z.number().int().openapi({ example: 12 }),
  categoryId: z.number().int().openapi({ example: 1 }),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  category: Category,
  oemCodes: z.array(OemCode),
  photos: z.array(Photo),
});

export const Part = registry.register('Part', part);

export const PartDetail = registry.register(
  'PartDetail',
  part.extend({
    compatibilities: z.array(
      z.object({
        partId: z.number().int(),
        machineId: z.number().int(),
        note: z.string().nullable(),
        machine: Machine,
      }),
    ),
  }),
);

export const PartInput = registry.register(
  'PartInput',
  createPartSchema.openapi({
    example: {
      sku: 'FLT-0012',
      name: 'Engine oil filter',
      description: 'Spin-on oil filter for 6-cylinder engines.',
      priceRetail: 45000,
      stock: 12,
      categoryId: 1,
      oemCodes: [{ code: 'RE504836', brand: 'John Deere' }],
    },
  }),
);

export const PartPatch = registry.register(
  'PartPatch',
  updatePartSchema.openapi({
    description: 'Every field optional. Sending `oemCodes` replaces the whole list.',
  }),
);

export const PhotoUpload = registry.register(
  'PhotoUpload',
  z.object({
    photo: z
      .string()
      .openapi({ type: 'string', format: 'binary' })
      .describe('JPEG, PNG, WEBP or GIF, up to 5 MB'),
    isPrimary: z.enum(['true', 'false']).optional(),
  }),
);

// -------------------------------------------------------- compatibility

export const Compatibility = registry.register(
  'Compatibility',
  z.object({
    partId: z.number().int().openapi({ example: 3 }),
    machineId: z.number().int().openapi({ example: 4 }),
    note: z
      .string()
      .nullable()
      .openapi({ example: 'Fits engines built after 2017' }),
    part: Part,
    machine: Machine,
  }),
);

export const CompatibilityInput = registry.register(
  'CompatibilityInput',
  createCompatibilitySchema.openapi({
    example: { partId: 3, machineId: 4, note: 'Fits engines built after 2017' },
  }),
);

export const CompatibilityPatch = registry.register(
  'CompatibilityPatch',
  updateCompatibilitySchema.openapi({
    example: { note: 'Fits engines built after 2017' },
  }),
);

// ------------------------------------------------------------ parameters

export const idParam = (what: string) =>
  z.object({
    id: z.coerce.number().int().positive().openapi({
      param: { name: 'id', in: 'path', description: `${what} id` },
      example: 1,
    }),
  });

export const compatibilityKeyParams = z.object({
  partId: z.coerce.number().int().positive().openapi({
    param: { name: 'partId', in: 'path' },
    example: 3,
  }),
  machineId: z.coerce.number().int().positive().openapi({
    param: { name: 'machineId', in: 'path' },
    example: 4,
  }),
});
