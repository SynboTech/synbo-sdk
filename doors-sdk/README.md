# @synbo/doors-sdk

Generated TypeScript types + typed client for the SynboDoor API.

- Contract source: `SynboDoors/contracts/doors.openapi.json` (OpenAPI 3.1)
- Regenerate from SynboDoors: `npm run contract:gen-ts` (writes into this package)

## Install

```bash
# monorepo / sibling checkout
npm install file:../sdk/doors-sdk
# or from SynboDoors apps:
# "@synbo/doors-sdk": "file:../../../FrontApp/sdk/doors-sdk"
```

```ts
import {createDoorsClient, type Project} from '@synbo/doors-sdk';

const client = createDoorsClient({baseUrl: 'https://doors.example.com'});
```
