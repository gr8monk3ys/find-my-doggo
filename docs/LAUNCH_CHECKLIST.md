# Putting it online

Steps marked **you** need the owner: they make an account, spend money or publish. Do them in order. Keep keys out of
chats, issues and commits; paste them only into Vercel's settings page.

There is an empty Vercel project named `find-my-doggo` in the Personal team, made on 2026-12-22 for a private preview.
It is not connected to this repository and nothing is being served.

## Before

1. **You: database.** In [Neon](https://console.neon.tech), create a project called `find-my-doggo`. Copy the *pooled*
   connection string. Tables are made on the first visit.
2. **You: email.** In [Resend](https://resend.com), verify a domain you own and make a key that can only send. Without
   email nobody can confirm a post, so the site cannot open without this.
3. **You: Vercel project.** Open `find-my-doggo` and check Root Directory is `website` and Node.js is 22.x. Under
   Storage, create a Blob store and connect it.
4. **You: settings.** Under Environment Variables, for Production:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the string from step 1 |
   | `RESEND_API_KEY` | the key from step 2 |
   | `MAIL_FROM` | `Find My Doggo <hello@your-domain>` |
   | `LINK_SECRET` | the output of `openssl rand -hex 32`. Never change it later: every private link stops working |
   | `CRON_SECRET` | another `openssl rand -hex 32` |
   | `GEOCODER_USER_AGENT` | `find-my-doggo (an address people can write to)`; OpenStreetMap asks for it |
   | `SUPPORT_EMAIL` | where reports go; `support@lscaturchio.xyz` if left out |

   For Preview, set only `SAMPLE_BOARD` to `1`: sample dogs in memory, hidden from search engines.
5. **You: connect the repository** (Settings, Git). From then on, a merge to `master` publishes. Vercel makes a new
   project's first build the live one, so merge the finished site first.

## After

6. `npm run smoke -- https://the-address` from `website/`. Every feature should read `on`.
7. Post a dog yourself, confirm it, message it from another address, mark it home and delete it.
8. **You:** set the repository variable `PRODUCTION_URL` to the address. `deploy-watchdog.yml` then checks the site daily.
9. When a domain is attached, set `NEXT_PUBLIC_SITE_URL` to it.

## Later, if people use it

- A paid place search (`GEOCODER_URL`) and map source (`NEXT_PUBLIC_TILE_URL`). The free ones are for light use.
- Error reporting. Today errors are only in Vercel's logs.
