import './registry';

import { listPartsQuerySchema as parts } from '../schemas/part.schema';
import { listMachinesQuerySchema as machines } from '../schemas/machine.schema';
import { listCompatibilitiesQuerySchema as compatibilities } from '../schemas/compatibility.schema';

/*
 * The query schemas the controllers actually parse, with a description added to
 * the fields that need one. Rebuilding each field from `.shape` means the rules
 * still come from src/schemas: only the prose lives here.
 */

export const listPartsQuerySchema = parts.extend({
  category: parts.shape.category.openapi({ description: 'Category id' }),
  machineId: parts.shape.machineId.openapi({
    description: 'Only parts marked compatible with this machine',
  }),
  search: parts.shape.search.openapi({
    description: 'Substring match on name, SKU or description',
  }),
});

export const listMachinesQuerySchema = machines.extend({
  brand: machines.shape.brand.openapi({ description: 'Exact brand match' }),
  search: machines.shape.search.openapi({
    description: 'Substring match on brand or model',
  }),
});

export const listCompatibilitiesQuerySchema = compatibilities;
