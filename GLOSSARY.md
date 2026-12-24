# Glossary

The words the code uses. Use them in issues, tests and commits.

**Post** (`PublicPost`, table `posts`): One lost or found dog on the board. Its `kind` is `lost` or `found`. _Avoid_: listing, report, dog record.

**Poster**: How a post looks: a sheet on the wall, and the page you print.

**Board** (`searchBoard`): Every post a stranger can see and search. A post is on it once it is confirmed, until it goes home, expires, or is hidden.

**Poster's owner** (`OwnedPost`): Whoever wrote the post, the dog's owner or its finder. Their email is on the server only.

**Draft**: A post whose email address has not been confirmed. Nobody else can see it. Deleted after 2 days.

**Private link** (`src/lib/links.ts`): A signed address that stands in for a login. The link is the key to one post or one conversation.

**Sighting**: "I saw this dog", with a place and time. Only the poster's owner sees it.

**Conversation** (`threads.ts`): Messages between the poster's owner and one other person, through private pages. Neither sees the other's email.

**Secret**: A detail the owner keeps off the post, to check that a caller really has the dog.

**Home**: The dog is back. The poster comes down and the good news stays up for 14 days.

**Report**: A stranger says something is wrong with a post. Three hide it until support looks.

**Review**: The private page support opens to put a hidden post back or remove it.

**Sample** (`samples.ts`): A made-up dog, marked on its page. Never on a hosted database.

**Features** (`features()`): What this copy can really do, from its settings. Words that promise something check here first.
