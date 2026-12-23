# Private links instead of accounts

Status: accepted (2026-12-22)

## Context

Someone who has just lost a dog will not make an account. But the old site let nobody edit, close or remove a post, and
it handed people's email addresses to strangers.

## Decision

A post goes up once its email address is confirmed. After that, signed links (`website/src/lib/links.ts`, an HMAC with
`LINK_SECRET`) open one post or one side of one conversation. Messages pass through the site, and neither side sees the
other's address. "Find my post again" emails the links to the address on the post.

## Consequences

- Whoever holds a link can act on that post, so links are only emailed or kept on the owner's own device, private pages
  are kept out of search engines, and no other site is told their address.
- Changing `LINK_SECRET` breaks every link already sent.
- Email is not optional in production: without it nobody can confirm a post.
