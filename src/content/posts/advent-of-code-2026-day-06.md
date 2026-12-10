---
title: 'AOC 2026 - Day 6: Obscured Airfield'
description: 'Day 6 of the Advent of Code with Snowflake SQL: a tangled grid of lights, a recursive CTE hunch, and why I had to pass on this one.'
pubDate: 2026-12-09T10:00:00Z
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-06.jpg'
draft: true
---

Confession time. [Day 6](https://adventofcode.com/2026/day/6) came and went, and I didn't solve it. I started it, played with it a bit, and then real life (and work) knocked on the door, and I just couldn't dedicate more time to the challenges. Still, I thought it was worth sharing the idea I had, and why it didn't work out.

## The challenge in brief

The airfield has a brand new lighting system: a square grid of lights, where each light is wired to the lights next to it. The problem is that it's all tangled up, and the instruction manual (the puzzle input) only says which light is connected to which, like `5-7,6,2` for "light 5 is connected to lights 7, 6, and 2". The goal is to find the ID of the light exactly in the middle of the grid.

## The hunch

Walking through connections, one link at a time? When I see something like that, my SQL brain immediately says: [recursive CTE](https://docs.snowflake.com/en/user-guide/queries-cte)! And the first steps are actually easy with plain SQL: since the grid is square, its size is just the square root of the number of lights, and the corners are the only lights with exactly two connections. In the sample, those are 4, 2, 3, and 7. The middle light, then, is the one exactly the same number of hops away from all four corners.

## Why it didn't work

Measuring those hops is where it gets tricky. A recursive CTE works one iteration at a time, and each iteration can only see the rows produced by the previous one: it doesn't remember which lights it has already visited. And in a grid there are many, many paths between two lights, so it would end up walking all of them. To stop at the first visit, I'd need to remember every light found so far, and that means, once again, a Snowflake Scripting loop, like the one I wrote on [Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/). That's where I ran out of time.

## Conclusion

Day 6, skipped, but at least I got a better feeling for where a recursive CTE fits, and where it doesn't. The good news is that my hunch wasn't wasted: on Day 7, with a little twist, a recursive CTE did the job. See you there!
