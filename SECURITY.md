# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.x     | Yes       |

## Architectural Security Guarantees

BOP is designed around privacy-first, local-first execution:

- Essential utilities run locally in the browser without uploading files.
- Server-side processing validates magic-byte file signatures, enforces size and
  concurrency bounds, inspects archives for path traversal and decompression
  bombs, stores temporary files outside the web root with opaque identifiers,
  and deletes artifacts deterministically and on expiration.
- Anonymous sessions are isolated via HMAC-SHA256 signed tokens (`X-BOP-Session`)
  and short-lived download tokens to prevent cross-user artifact access (IDOR).
- Logs never record document contents, prompts, secrets, or API keys.

## Reporting a Vulnerability

Please do **not** publish exploit details in public issues.

1. Report security vulnerabilities privately to the maintainers via GitHub
   Security Advisories or the project security contact.
2. Include a clear description, affected endpoint/processor, and minimal
   reproduction steps.
3. Maintainers aim to acknowledge reports within 48 hours and coordinate a fix
   and disclosure timeline.