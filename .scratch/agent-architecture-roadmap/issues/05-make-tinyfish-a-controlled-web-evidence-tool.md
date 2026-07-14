# 05 — Make TinyFish a controlled web evidence tool

**What to build:** Convert URL browsing through TinyFish from a pre-processing orchestrator into a normal registry tool that the agent can call only when a user request actually needs external web evidence.

**Blocked by:** 04 — Route tools through validated executor hooks.

**Status:** ready-for-agent

- [ ] A shopper request containing a URL can produce web evidence through the same tool policy and tracing path as other tools.
- [ ] TinyFish is not run as an automatic side pre-processor before normal intent handling.
- [ ] Web extraction failures return safe, inspectable errors without blocking unrelated catalog-only sales flows.
- [ ] The response includes source evidence when TinyFish successfully extracts useful page information.
- [ ] Tests cover URL requests that should call the web evidence tool and ordinary catalog requests that should not.
