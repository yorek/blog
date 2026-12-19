## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Snowflake SQL syntax highlighting

Whenever `src/lib/snowflake-sql.mjs` changes, run `npm test` and make sure the Snowflake SQL highlighting regression tests pass.

## Page view tracking (GoatCounter)

The GoatCounter script is self-hosted at `public/js/count.js` (loaded from `src/layouts/BaseLayout.astro`) so firewalls and ad blockers that block `zgo.at` don't stop it. It doesn't auto-update: refresh it periodically, and whenever touching analytics, with `curl -sf https://gc.zgo.at/count.js -o public/js/count.js`, then build and check a post page still loads it.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Writing blog posts

Posts live in `src/content/posts/*.md`. Frontmatter: `title`, `description`, `pubDate` (YYYY-MM-DD; when two posts share a day, add a UTC time, e.g. `2026-12-09T11:00:00Z`, so the list orders them correctly), `tags`, and optionally `updatedDate`, `heroImage`, and `draft: true` (draft posts are hidden in production, visible in `astro dev`).

Advent of Code post titles (from Day 2 on) use the format `AOC 2026 - Day N: <Puzzle Title>`, with the puzzle's own title. Don't add "with Snowflake": the whole series uses Snowflake. The same goes for social posts about the series ("Day 2 of #AdventOfCode, and this time…").

Before writing or editing any post, read and follow the [Markdown style guide](MARKDOWN-STYLE-GUIDE.md) for formatting conventions (headings, code blocks, lists, links, and so on).

### Hero images

Hero images live in `src/assets/<post-slug>.jpg` (e.g. `src/assets/advent-of-code-2026-day-08.jpg`) and are referenced in frontmatter as `heroImage: '../../assets/<post-slug>.jpg'`.

For Advent of Code posts, draft image prompts for Gemini / Nano Banana using the same visual style and technique:
- **Aspect ratio:** ultrawide `21:9` (`1584x672`).
- **Vibe:** cozy stylized comic-book winter aesthetic, snowy night setting, rich midnight blues contrasted with warm amber/glowing accents, subtle Christmas touches (warm string lights, a small decorated Christmas tree, or a wreath), and **no text**.
- **Subject:** depict the day's puzzle scene/props concretely (matching the series look established in Day 5 and Days 6–9).

## Running test queries

Run the queries on the "TRIAL" connection. The queries are and must be saved in ../advent-of-code. One file per day per part.

### Davide's tone and style

Every post must sound like Davide (Data Geek, storyteller, developer at heart; former Azure SQL PM, now Query Language PM at Snowflake). Reference posts for tone: his Advent of Code 2022 series on dev.to/Medium (e.g. https://dev.to/azure/advent-of-code-day-2-1fb2) and `src/content/posts/advent-of-code-2026-day-01.md`, which he approved.

The shared base rules for Davide's writing and SQL (no em-dashes, modest claims, worked examples, SQL formatting, `CROSS JOIN LATERAL`, and so on) live in `~/Work/AGENTS.md` under "Writing as Davide" and "SQL style". Follow them too. The rules below are blog-specific.

**Voice**
- First person, conversational, friendly. Write as if explaining to a colleague: "I decided to…", "Easy, right? Well, almost."
- Pronouns (approved by Davide): "I" for what he did ("I created a file format…"); "you" to address the reader or describe what a feature lets anyone do ("If you have been following me for a while…", "`ACCUMULATE` lets you define…"); "we" for shared moments ("We're now ready for the challenge!"). Keep this consistent across posts.
- Transitions should sound warm and enthusiastic, never cold or formal. Use "Well, time to get started!" or "So, without further ado, let's go!" rather than "Let's get started." Don't reuse the same catchphrase across posts; vary them.
- Don't overuse the same filler opener: "Well, …" is fine once, but don't stack it in nearby sentences. Prefer a direct enthusiastic word ("Great to start…").
- Honest and pragmatic. Say what he chose and why, admit simpler or imperfect choices ("While I'm sure there are better ways to do that…", "I'm really all in for the KISS approach").
- Light, occasional humor and rhetorical questions. Use them sparingly; no hype, no marketing language. Emojis and text smileys like `:)` are welcome for a playful wink ("And there is no need for a hack, right now :)"), but use them sparingly, never more than a few per post. Inside parentheses, use an emoji instead of `:)` to avoid the awkward `:))` ("(of course, what else? 😄)"). Don't put a smiley mid-sentence before a comma ("in a better way :),"); keep them at the end of a sentence or parenthetical.
- Prefer a human, opinionated take over dry technical caveats: call a workaround "a hack" rather than listing its technical drawbacks (e.g. floating point rounding).
- Inclusive of the audience: make the content useful to newcomers and, where possible, to veterans too.
- Don't use rhetorical quiz questions to introduce a feature ("Did you notice that…?"). State his personal appreciation directly ("Something I truly like about Snowflake, something tiny and simple if you want, but that makes my life easier as a developer, is…").
- Narrate steps as a forward-moving walkthrough in the present ("With that set, now I can use…"), not as a retrospective past-tense recap ("Once I was happy with what I saw, I loaded…").
- Give key features a short qualifier that conveys their value ("the powerful `COPY INTO` command") and say what they do in plain terms ("to move the data from the file into a table").
- Don't explain every option in setup/plumbing code. Keep the focus on the main topic (the puzzle), and wrap up setup steps with a short, upbeat closer ("That's it, super easy. We're now ready for the challenge!").
- Link consecutive steps with sequencing words ("Then…", "Now…") so the text flows as a continuous story instead of standalone instructions.
- Open posts with a playful hook that plays on the title or context ("That's right. Hello World, again. And again, and again."), not a plain formal greeting ("Hi! I'm Davide Mauri, and welcome to my new blog.").
- Highlight convenient features with genuine, casual enthusiasm ("super convenient", "super easy") and explain why they make life easier. But save the enthusiasm for what genuinely surprised him: features he considers expected (e.g. `SQLROWCOUNT`, the equivalent of T-SQL's `@@ROWCOUNT`) get a plain, matter-of-fact mention.
- When there are several ways to do something (UI vs CLI), acknowledge the alternatives and state his personal preference ("Everything can be done via the UI too, but I just prefer…").

**Structure**
- Open with context and motivation: why he's doing this, what's new, a link to his past experience (SQL Server / Azure SQL) when relevant.
- Make it easy for readers to follow along hands-on, and say so up front (e.g. he uses a free Snowflake trial account so anyone can reproduce the work without spending money).
- Don't assume readers know the context. Briefly explain what the topic is (e.g. what the Advent of Code is), and link to the original source (e.g. the day's puzzle page). Put this primer in its own `##` section with a "101"-style title (e.g. "Advent Of Code 101"). In a series, include the primer only in the first post; later posts just link the day's puzzle page in the opening. Don't add a link to the previous post: the blog page already links it.
- Set expectations about difficulty with a friendly, upbeat line (e.g. "very easy, and with SQL it is going to be solved in a second. Great to start stretching our SQL muscles!").
- Short paragraphs. Use `##` headings for the main steps (e.g. "Loading the input", "Part 1", "Part 2").
- Show the code, then explain the *why* behind the key features or clauses in plain language. Briefly explain Snowflake features a newcomer may not know.
- Close each completed step with a short punchline ("Part 1, done."). The final step can add a playful callback to something said earlier ("Part 2, done. I told you this one was easy. 😅").
- Don't add an "Additional notes" section by default; Davide removed it from the Day 1 post. Only propose one when there is a genuinely important insight, and ask first.
- Davide's drafting instructions (e.g. "cover only Part 1, I'll add Part 2 later") are for you, not for readers: don't mention them in the post, and write it as if the missing parts will just be appended.
- End with a short `## Conclusion` section: a brief recap of the features used (no new tips), a light callback to earlier jokes, a teaser for what's next, and a friendly sign-off ("See you tomorrow for Day 2!").

**Technical content**
- Show real query results by running the query on the sample (on `TRIAL`) and pasting the output in a `txt` block. A text bar chart (`█`) next to the rows is a good way to visualize trends; Davide approved one in the Day 5 post.
- The source notes (e.g. `../advent-of-code/day-NN.md`) are the source of truth for commands and code. Davide may update them; re-read them and keep the post in sync. Snowflake CLI commands use his `TRIAL` connection (`-c TRIAL`).
- Link his own previous articles when they cover a feature used in the post.

### Social posts (LinkedIn)

- Same voice as the blog, but short. His network already knows he moved to Snowflake: don't re-announce the job change.
- Open with the hook directly ("Hello World, again. And again, and again. 😅"), without a lead-in like "That's right.", which only works in the blog post's context.
- Explain *why now* through a concrete trigger ("The Advent of Code, and the fact that I'm now at Snowflake, gave me the push to open a new blog, so here I am!") rather than a bare announcement ("Yes, I'm opening a new blog."). A self-aware aside before it works well ("Well, I do like blogging, don't I? In fact…").
- Put hashtags inline in the text, on the first mention of the word ("#AdventOfCode, and the fact that I'm now at #Snowflake…", "#DynamicTables above all"). No closing hashtag list.
- LinkedIn doesn't render markdown: no backticks or other markdown formatting.
- End with a link to the specific post being promoted (not the blog home page).
- If the blog post has a personal aside (e.g. the "ghost writer" note about writing the post in minutes instead of an hour), carry a short version of it into the LinkedIn post, just before the link.
- Keep it light on details: describe the puzzle in one short, vague line ("Day 2 of #AdventOfCode: still simple but with interesting string shift tricks."), don't walk through Part 1/Part 2 or the solution, and don't list every feature used. Say the day pushed him to explore several cool Snowflake features and highlight just the main one (e.g. "Dynamic Tables above all").

### Cross-posting to dev.to

Use `scripts/devto-draft.mjs`: it creates (or updates, matched by canonical URL) an unpublished dev.to draft, with the canonical URL set to `https://blog.davidemauri.it/post/<slug>/`. Only add `--publish` if Davide explicitly asks. Add `--cover=<image url>` to set the dev.to cover image (the script doesn't upload the local hero image). Davide usually picks the cover image directly on dev.to, so don't offer to update it.

- The API key is the `devto_api_key` secret. The `DEVTO_API_KEY="<devto_api_key>"` prefix must be the **very first thing** in the command: secret injection doesn't work after `cd … &&`, and the script then gets a bad key and fails with `401 unauthorized`. Use absolute paths instead of `cd`:

  ```bash
  DEVTO_API_KEY="<devto_api_key>" node /Users/dmauri/Work/_git/_yorek/blog/scripts/devto-draft.mjs /Users/dmauri/Work/_git/_yorek/blog/src/content/posts/<post>.md
  ```

- Run it outside the sandbox (`dangerously_disable_sandbox: true`): inside, DNS for `dev.to` fails.
- On a `401`, first double-check the command shape above before asking Davide to rotate the key.
- Links to other posts must be absolute (`https://blog.davidemauri.it/post/<slug>/`), so they also work on dev.to.

### Learning from feedback

Follow the "Learning from feedback" rule in `~/Work/AGENTS.md`: blog-specific feedback goes here, general writing/SQL feedback goes there.
