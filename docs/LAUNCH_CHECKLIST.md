# Putting it online

About 30 minutes, in this order. All of it is the owner's to do, because it makes services, handles keys and
publishes. Paste keys only into Vercel's settings page, never into a chat, an issue or a commit.

**What it costs** (prices read on 2026-12-22):

| Service | Free up to | After that |
| --- | --- | --- |
| [Neon](https://neon.com/pricing), the database | 1 GB and 100 compute hours a month | It stops until next month. Nothing is billed |
| [Resend](https://resend.com/pricing), email | 3,000 emails a month, 100 a day | Email stops until the limit resets, so new posts can't be confirmed |
| [Vercel](https://vercel.com/pricing), hosting | The free Hobby plan is enough for a site that makes no money | An existing Pro plan adds no fee for one more project |
| [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing), photos | 1 GB on Hobby | On Pro about $0.023 per GB a month plus $0.05 per GB viewed, out of the plan's monthly credit |
| Web address | A subdomain of a domain you own | A new domain costs a yearly fee |

There is already an empty Vercel project named `find-my-doggo` in the Personal team. It is not connected to this
repository, and nothing is being served.

## 1. Publish the code to `master`

1. Open the pull request on GitHub, press **Ready for review**, then **Merge**. Nothing goes live yet: the
   repository is not connected to Vercel until step 6. (Vercel makes a project's first build the live one, so the
   finished site has to be on `master` before that.)

## 2. Database

1. In [Vercel](https://vercel.com/dashboard), pick the **Personal** team and open the `find-my-doggo` project.
2. Open **Storage**, press **Create Database** and choose **Neon**.
3. Pick a region in the western US and the **Free** plan. Leave the extras (Auth, Realtime) off.
4. Name it `find-my-doggo` and press **Create**.
5. When it asks which project to connect, pick `find-my-doggo` and tick **Production** only. Leave the prefix empty.

This adds `DATABASE_URL` for you. The tables are made on the first visit.

## 3. Photo storage

1. Still in **Storage**, press **Create Storage** and choose **Blob**, then **Continue**.
2. Set access to **Public**. The posters are public, and the site stores photos under names nobody can guess.
3. Name it `find-my-doggo-photos`.
4. Tick **Add a read-write token env var to this connection**. Without it photos disappear.
5. Press **Create**. Then, on the store's **Projects** tab, take **Preview** off the connection.

This adds `BLOB_READ_WRITE_TOKEN` for you.

## 4. Email

1. In [Resend](https://resend.com/domains), check that the domain you will send from says **Verified**.
   `lscaturchio.xyz` does. For another domain, press **Add Domain** and add the DNS records it lists.
2. Open **API Keys** and press **Create API Key**. Name it `find-my-doggo`, set the permission to **Sending access**
   and pick that one domain.
3. Copy the key. Resend shows it once. Paste it in the next step.

## 5. Settings

1. Make two long random values. In a terminal, run this twice and keep both:

   ```sh
   openssl rand -hex 32
   ```

2. In the Vercel project, open **Settings**, then **Environment Variables**. Add these for **Production** only:

   | Name | Value |
   | --- | --- |
   | `RESEND_API_KEY` | the key from step 4 |
   | `MAIL_FROM` | `Find My Doggo <findmydoggo@lscaturchio.xyz>`, or an address on the domain you chose |
   | `LINK_SECRET` | the first random value. Never change it later: every private link stops working |
   | `CRON_SECRET` | the second random value |
   | `SUPPORT_EMAIL` | an inbox you read. Reports of bad posts go there |
   | `GEOCODER_USER_AGENT` | `find-my-doggo (that same address)`. OpenStreetMap asks for a way to reach you |
   | `NEXT_PUBLIC_SITE_URL` | `https://findmydoggo.lscaturchio.xyz`, or the address you chose |

3. For **Preview** only, add `SAMPLE_BOARD` with the value `1`. Previews then show sample dogs and stay out of search
   engines.

## 6. Go live

1. In **Settings**, **Build and Deployment**, check that Root Directory is `website` and Node.js is 22.x.
2. In **Settings**, **Domains**, add the address you chose. For a domain Vercel already manages, there is nothing
   else to set.
3. In **Settings**, **Deployment Protection**, set Vercel Authentication to **Standard Protection**. The project was
   made with a login on every address, and visitors would be stopped by it.
4. In **Settings**, **Git**, connect `gr8monk3ys/find-my-doggo`. **This is the step that publishes.** From now on,
   every merge to `master` does.
5. If no build starts by itself, open **Deployments**, press **Create Deployment** and pick `master`.

## 7. Check it

1. From `website/`, run `npm run smoke -- https://findmydoggo.lscaturchio.xyz`. Every feature should read `on`.
2. Post a dog yourself, confirm it from the email, message it from another address, mark it home and delete it.
   The real map, place search and email are first used here: the tests use stand-ins for them.
3. On GitHub, open **Settings**, **Secrets and variables**, **Actions**, **Variables**, and add `PRODUCTION_URL`
   with the address. `deploy-watchdog.yml` then checks the site every day and emails you when something breaks.

**To take it down again:** in the Vercel project, open **Settings**, **General** and press **Pause Project**.

## Later, if people use it

- A paid place search (`GEOCODER_URL`) and map source (`NEXT_PUBLIC_TILE_URL`). The free ones are for light use.
- Error reporting. Today errors are only in Vercel's logs.
