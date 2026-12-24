# Finish the noticeboard and redesign it

## What is there today (read 2026-12-22, v0.4.0)

Works: posting, browsing, text search, a map with clusters, messaging a poster, a contact form.

Broken or missing for a real user:

- A phone photo over 5 MB is refused, and Vercel refuses any request over 4.5 MB. Most phone photos fail.
- Photos keep their EXIF data, so a photo taken at home publishes the home's GPS position.
- Nobody can edit a post, take it down, or say the dog is home. Every post stays forever.
- An address nobody confirmed can be used to post. A typo means the owner never hears anything, silently.
- A finder's email is handed to the poster, and a reply hands over the poster's.
- There is no way to search near a place, only by words.
- No way to report a bad post, and no way for us to remove one except SQL.
- Rate limits live in one server's memory, so they do nothing once there are two.

Filler: a home page of counts ("0 dogs reunited"), three generic steps, the look of another site
(same paper, serif and mono labels as lscaturchio.xyz), a theme switch, a beta feedback dialog.

## The finished journeys

**I lost my dog.** Post on a phone in about two minutes: photo, what the dog looks like, where and when it was
last seen, an email. Confirm by email, and the post is up. The owner gets a private page: messages, sightings
on a map in time order, a poster to print, edit, renew, mark home, delete.

**I found a dog.** The same form with the finder's questions. Straight after, the lost dogs posted nearby.
Owners of those lost dogs get an email.

**I saw that dog.** Two taps on a lost dog's page: where, when. It goes to the owner and nobody else.

**I have that dog / that is my dog.** A message. Both sides talk on a private page. Neither sees the other's email.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Sign-in | None. A private link per post, emailed, re-sendable | A password is one more thing to fail at when your dog is missing |
| Email confirmation | A post is public only after its email is confirmed; without a mailer (local), at once | A mistyped address is a lost dog nobody can report. It also stops most spam |
| Sightings | Private to the owner | Missing Animal Response Network advice: crowds that turn up at a sighting chase the dog |
| Location | Rounded to about 100 m, house numbers dropped from the public text | People lose dogs from their own yard |
| Photos | Shrunk on the phone, re-encoded on the server; one per post | Fits the 4.5 MB limit, removes GPS data |
| Contact | Private conversation page, email only says "you have a message" | Neither address is shared |
| Bad posts | Report link; 3 reports from different people hide a post until reviewed; review page behind a key | Nobody is watching the board at 2 am |
| Old posts | 60 days, then off the board unless renewed; personal data deleted 30 days after that | A board of old dogs is useless |
| Database | Postgres: PGlite locally, Neon when deployed (was libSQL/Turso) | The owner already runs Neon for his other apps; Turso would be a new account |
| Sample dogs | Only from `npm run seed`, marked "Sample", refused on a hosted database | No invented listings in public |

## What it costs to run

Neon, Vercel Blob, Resend and OpenStreetMap all have a free level that covers a small board. OpenStreetMap's
search allows about one lookup a second for the whole site, so lookups are cached and only happen on a button press.

## Look: fluorescent poster board

The advice for lost-dog posters is neon board and giant letters, so the site is made of that. Lost is yellow
board, found is pink board, home is white. Black marker on top. The one bold thing is the type: a dog's name
stretches or squeezes to fill the width of its board, as it does when someone letters a poster by hand.
Everything else is plain and large: Atkinson Hyperlegible for reading, black buttons, white ground.

- Colour: board yellow `#FFF01F`, board pink `#FF8ACB`, marker `#000000`, paper `#FFFFFF`, pavement `#E9ECEF`, alarm `#B3001B`, focus `#0047FF`
- Type: Anybody (variable width, 50 to 150) for LOST, FOUND and names only. Atkinson Hyperlegible Next for all else
- Home opens on two boards that fill the phone: LOST MY DOG, FOUND A DOG. They are the buttons
- The post form is the poster: it fills in as you type
- Refuses: cream paper, serifs, capital-letter labels above headings, cards with shadows, counts, icons as decoration

## Order of work

1. Data layer on Postgres, tests first: posts, tokens, threads, sightings, reports, expiry, limits
2. Mail, photos, places
3. Routes
4. Pages and the new look
5. End-to-end runs on a production build, axe, screenshots at phone and desktop width
6. README, launch checklist, glossary, ADRs

## Changed after the first build (2026-12-22)

The owner asked for a look that could win a design award. The flat yellow poster board became a whole wall: painted
blue plywood with every poster stapled to it, and a poster that comes down when the dog is home. `DESIGN.md` has the
result. The journeys above did not change.
