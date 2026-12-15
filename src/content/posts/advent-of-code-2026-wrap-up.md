---
title: 'AOC 2026 - Wrap-Up: Snowflake SQL and Cooking with AI'
description: 'Wrapping up my Advent of Code 2026 experiment: what I learned about Snowflake SQL across the challenges, and what happened when I tried to run the whole series with AI like a chef leading a kitchen crew.'
pubDate: 2026-12-15
tags: ['snowflake', 'sql', 'adventofcode', 'ai']
heroImage: '../../assets/advent-of-code-2026-wrap-up.jpg'
draft: true
---

That's a wrap on [Advent of Code 2026](https://adventofcode.com/2026)! Even though I skipped a few days along the way (Days 6, 9, 10, and 12, mostly to avoid writing yet another boilerplate loop when time was tight), this was one of the most fun and eye-opening experiments I have done in a while.

Because, if I have to be honest, my original goal for this series was actually double:

1. **Learn more about Snowflake SQL** by pushing it on weird, non-standard puzzles every day.
2. **Even more importantly:** try to do *everything* without writing the code or the blog posts myself, working with AI like a chef with his crew.

Let's look at how both parts went.

## What I learned about Snowflake

Back in 2022 I did Advent of Code with T-SQL and Azure SQL. Doing it again in 2026 with Snowflake gave me a great hands-on tour of what makes Snowflake SQL tick, and also where SQL naturally hits a wall.

Here's a quick recap of the features that stood out across the series:

- **Stages and loading ([Day 1](https://blog.davidemauri.it/post/advent-of-code-2026-day-01/)):** uploading puzzle inputs with `snow stage copy` and querying them straight from `@~/` with `METADATA$FILE_ROW_NUMBER` made setup super fast on every single day.
- **Higher-order functions and custom aggregates ([Day 1](https://blog.davidemauri.it/post/advent-of-code-2026-day-01/), [Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/), [Day 11](https://blog.davidemauri.it/post/advent-of-code-2026-day-11/)):** `ACCUMULATE` let me build a custom `PRODUCT` aggregate on Day 1, and `REDUCE` went from a tiny octal helper on Day 5 to a full assembly-language interpreter in a single query on Day 11.
- **Arrays, flattening, and Dynamic Tables ([Day 2](https://blog.davidemauri.it/post/advent-of-code-2026-day-02/), [Day 3](https://blog.davidemauri.it/post/advent-of-code-2026-day-03/)):** `ARRAY_GENERATE_RANGE` + `LATERAL FLATTEN` became my go-to pattern for turning strings and 2D grids into relational rows, and Dynamic Tables were a fun way to model a multi-step pipeline declaratively.
- **Bitwise aggregates ([Day 4](https://blog.davidemauri.it/post/advent-of-code-2026-day-04/)):** `BITOR_AGG` and `BITCOUNT` turned a messy barcode-matching problem into clean, fast bitmath.
- **Recursive CTEs, and their limits ([Day 6](https://blog.davidemauri.it/post/advent-of-code-2026-day-06/), [Day 7](https://blog.davidemauri.it/post/advent-of-code-2026-day-07/), [Day 8](https://blog.davidemauri.it/post/advent-of-code-2026-day-08/)):** a recursive CTE can only see the previous iteration, not arbitrary earlier rows. That stopped a bottom-up approach on Day 6 and Day 7, until we flipped Day 7 upside down into a top-down expansion. And on Day 8, pairing a backward recursive CTE with a tiny SQL UDF (`source_of`) and `GENERATOR` + `SEQ4()` solved a 100-trillion-character puzzle cleanly in milliseconds.
- **Snowflake Scripting and Python inside SQL ([Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/), [Day 11](https://blog.davidemauri.it/post/advent-of-code-2026-day-11/)):** when a puzzle truly needed iteration, Snowflake Scripting (`WHILE`, `EXECUTE IMMEDIATE`, `SQLROWCOUNT`) got the job done on Day 5. And on Day 11 Part 2, when 172 rounds of sorting and merging intervals made a SQL loop too slow, dropping into an anonymous Snowpark Python stored procedure (`WITH ... AS PROCEDURE ... CALL`) returning a `TABLE` and querying it with `RESULT_SCAN(LAST_QUERY_ID())` gave me the best of both worlds without leaving Snowflake.

## Working with AI like a chef with his crew

Now to the part I cared about even more.

Going into this Advent of Code, I set myself a personal challenge: **don't write the code or the blog posts by hand**. Instead, treat AI like a chef treats his kitchen crew. Yes, I can step in, write a line of code if needed, or fix a paragraph that doesn't sound like me. That's part of being the chef. But my main job was to supervise, instruct, direct, correct, and lead.

And just as importantly: **not without listening and getting feedback**.

I really wanted to push my use of AI to the next level. Not as a passive autocomplete or a fancy search engine, where you type a prompt and copy-paste whatever comes out, but as a real **sounding board and sparring partner**.

A few moments from this series really drove that home for me:

- **Pushing back when the AI says "no":** on [Day 7](https://blog.davidemauri.it/post/advent-of-code-2026-day-07/), I had a hunch that a recursive CTE could work. The AI initially told me it couldn't. I kept pushing, and together we found the top-down reformulation that made it work.
- **Listening when the AI has a better idea:** on [Day 8](https://blog.davidemauri.it/post/advent-of-code-2026-day-08/), my first instinct for Part 2 was a "sliding string" approach. The AI immediately steered me toward tracing positions backward instead, which saved hours and led to a much cleaner solution.
- **Brainstorming through dead ends fast:** on [Day 11](https://blog.davidemauri.it/post/advent-of-code-2026-day-11/) Part 2, we went from forward brute-force, to bounding boxes, to symbolic binary trees, to backward interval merging, to an anonymous Python stored procedure, all in a couple of hours. Exploring that many options alone would have taken days.
- **Teaching the AI my voice:** over the course of the series, my `AGENTS.md` grew into a detailed style guide (down to my SQL formatting, how I explain things through worked examples, and the fact that I practically never use em-dashes 😄). As I wrote in the [Catching Up](https://blog.davidemauri.it/post/advent-of-code-2026-day-09-catching-up/) post, I don't even have to explain myself perfectly anymore: it gets me.

And as I realized on Day 11, working this way feels a lot like writing SQL. Actually, I think years of SQL and declarative programming helped me a lot here. When you write SQL for a living, you train your brain to think in terms of *defining what you want* rather than *defining every single step to get what you want*. Working with an AI agent requires that exact same mindset: you declare the goal, the constraints, and the shape of the result you expect, you inspect the "execution plan" when something looks off, you nudge it in the right direction, and you let the engine do the heavy lifting. It turns out that thinking declaratively is a pretty great superpower for working with AI too.

## Conclusion

This experiment worked even better than I hoped. Not only did I get to explore a ton of Snowflake SQL (and Snowpark Python) features in a fun, practical way, but it genuinely changed how I work with AI. I came out of these twelve days with much more confidence in my artificial pair programmer and thought companion, and a much clearer sense of how to lead it, challenge it, and learn from it.

The next big question for me now is: how do we make SQL and AI work even better together? I feel there is a really strong connection between the two, but something is still missing, and I cannot wait to start working on it next year!

Thanks for reading along through Advent of Code 2026. See you on the next adventure! :)
