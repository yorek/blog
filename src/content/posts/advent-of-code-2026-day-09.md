---
title: 'AOC 2026 - Day 9: Peaceful Parlor'
description: 'Day 9 of the Advent of Code with Snowflake SQL: a broken soft serve machine, and why I decided to pass on this one.'
pubDate: 2026-12-09T12:00:00Z
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-09.jpg'
draft: true
---

Short post today, as I'm going to pass on [Day 9](https://adventofcode.com/2026/day/9). Not because it's too hard, but because, at least from what I have seen, it doesn't bring anything really new to the table, so I preferred to focus my time on [Day 8](https://blog.davidemauri.it/post/advent-of-code-2026-day-08/) instead, which was much more interesting to me because of the recursive CTE.

## The challenge in brief

The Elves just want some ice cream, but the soft serve machine is broken, and its mainboard is a grid of damaged traces. Each tile is either an obstruction (`#`), a known trace (`|`, `-`, `F`, `7`, `L`, `J`), or a damaged one (`.`), and the job is to deduce the shape of as many damaged traces as possible, knowing that every trace connects in exactly two directions. For example, the top-left corner of the sample must be an `F`, since there is nothing above it or to its left.

## Why I'm passing

Every deduction can unlock a new one in a neighboring tile, which can unlock another one, in any direction. So the solution is to apply the rules to the whole grid, again and again, until a round doesn't deduce anything new.

Sounds familiar? It's the very same pattern I used on [Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/) and [Day 7](https://blog.davidemauri.it/post/advent-of-code-2026-day-07/): a Snowflake Scripting loop that stops when `SQLROWCOUNT` says nothing changed. And this time, flipping the problem around, the trick that saved Day 7, doesn't help either: there's no single target to start from, since every tile depends on its neighbors, and they depend on it in turn.

I was hoping for a chance to use window functions, or even `MATCH_RECOGNIZE`, but they don't really fit. `LAG` and `LEAD` can give each tile its neighbors in one pass, but one pass only applies one round of deductions, so the loop is still needed around it. And `MATCH_RECOGNIZE` finds patterns along a single ordered sequence, while here every tile depends on both its row and its column.

So, a third loop post wouldn't be that interesting to read, I guess, and with the little time I have, I'd rather save it for the days that can teach me (and you) something new about Snowflake.

## Conclusion

Day 9, skipped, but for a good reason. 😄 If an upcoming challenge has some nicely ordered data, I'll be more than happy to finally give `MATCH_RECOGNIZE` a try. See you on the next one!
