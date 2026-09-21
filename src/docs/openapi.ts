import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry';
import { env } from '../config/env';

// Importing these runs their registry.register / registerPath calls.
import './schemas';
import './paths';

const generator = new OpenApiGeneratorV3(registry.definitions);

const openapi = generator.generateDocument({
  openapi: '3.0.3',
  info: {
    title: 'Agricultural Shop API',
    version: '0.1.0',
    description: [
      'REST API for a catalogue of agricultural spare parts.',
      '',
      'Parts belong to a category, carry OEM codes and photos, and are linked to the',
      'machines they fit through compatibility records.',
      '',
      '### Authentication',
      '',
      'Register or log in to get an `accessToken`, then click **Authorize** above and paste it.',
      'Every write endpoint additionally requires the `ADMIN` role; reading is public.',
      '',
      'Access tokens are short lived. When one expires, `POST /auth/refresh` exchanges a',
      'refresh token for a new pair and revokes the old refresh token.',
      '',
      '### Responses',
      '',
      'Successful responses are wrapped in `{ "data": ... }`, except for the auth endpoints,',
      'which return the token pair at the top level. Errors are `{ "error": "message" }`.',
      '',
      'Request body and query rules on this page are generated from the same zod schemas',
      'the API validates against, so they cannot drift apart.',
    ].join('\n'),
  },
  servers: [
    {
      url: 'https://agricultural-shop.onrender.com/api',
      description: 'Production (Render)',
    },
    {
      url: `http://localhost:${env.PORT}/api`,
      description: 'Local development',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Registration, login, token refresh and logout' },
    { name: 'Parts', description: 'Spare parts, their OEM codes and photos' },
    { name: 'Categories', description: 'Part categories' },
    { name: 'Machines', description: 'Machines a part can fit' },
    {
      name: 'Compatibilities',
      description: 'The many-to-many link between a part and a machine',
    },
  ],
});

export default openapi;
