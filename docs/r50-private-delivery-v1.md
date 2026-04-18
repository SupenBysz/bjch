# R50 Private Delivery v1 Scope Marker

Scope: `contract-touch`

This repository owns the desktop runtime proof for R50.

Allowed R50 work:

- Consume `privateRuntime.mirrorBaseUrl`.
- Mirror private events to the customer private domain.
- Preserve local outbox and replay-proof behavior when the private domain is unavailable.
- Validate end-to-end behavior against the R50 customer server.

Forbidden drift:

- Do not call legacy APIs directly.
- Do not use raw customer IPs, localhost or HTTP as private endpoints.
- Do not store customer deployment or Cloudflare concerns in the desktop client.

R50 acceptance:

- Login/refresh receives the accepted private domain.
- Chat, translation, deletion and risk evaluation use KT4-native private-service contracts.
