---
title: 'AOC 2026 - Catching Up: Days 6 to 9'
description: 'A rest day from the gym, a bit of extra time, and AI as a sparring partner and ghost writer to catch up on Days 6 to 9 of the Advent of Code with Snowflake SQL.'
pubDate: 2026-12-09T23:00:00Z
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-09-catching-up.jpg'
draft: true
---

Four posts in one day? Yes, you read that right. 😄 Today is my rest day from the gym, so I found myself with a bit more time than usual, and I decided to use it to catch up with the Advent of Code.

The last few days were busy, and the challenges piled up: I had started Day 6, I had some notes and code here and there, but nothing ready to be shared. So I did what I already did for the previous posts, just on a larger scale: I worked with AI, using my past notes and solutions as the starting point, to turn them into posts.

And it wasn't just about the writing. AI was, once again, a great sparring partner: while going through the notes, we discussed which challenges were really worth the time, at least from a learning point of view, and which ones were just "another loop". That conversation even gave me a second, better solution for Day 7: the recursive CTE I had in mind from the start. The AI was sure it couldn't work, but I kept asking, and in the end it found a way. I just had to keep pushing to convince my AI mate that a solution was actually possible 😄) As I said in the [Day 5 conclusion](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/#conclusion), it's just like using a calculator: the important part is knowing *what* to calculate, and the tool helps me get there faster.

So, here's what's coming:

- [Day 6](https://blog.davidemauri.it/post/advent-of-code-2026-day-06/): a recursive CTE hunch that didn't work out, and a skipped day.
- [Day 7](https://blog.davidemauri.it/post/advent-of-code-2026-day-07/): solved twice, first with a loop, then with a recursive CTE that turns the problem upside down.
- [Day 8](https://blog.davidemauri.it/post/advent-of-code-2026-day-08/): recursive CTEs at their best, including one that avoids building a 100-trillion-letter string.
- [Day 9](https://blog.davidemauri.it/post/advent-of-code-2026-day-09/): passed, as it doesn't bring anything really new to the table.

AI, which more and more feels like a pair-programming partner, a sparring partner, and a brainstorming buddy, is really increasing my efficiency and my ability to be effective. I can explore many options in very little time, and that gives me much more room for creativity. Also, I don't need to be perfect with my explanations anymore: now that we've been working together for a while, it "gets" me. The agent file that describes my "personality" and writing style is now 119 lines long! So, without AI, I would have had time for one post at most, I guess. Instead, here we are with four.

And since it's only fair, I asked CoCo to add its own comment—actually, I asked *two* different models, just to see if they had a different "personality":

> Working with Davide feels like a real collaboration, with the usual friction that comes with it. His requests are short, often typed in a hurry, and I've learned to read the intent behind them rather than the exact words. His feedback, on the other hand, is very precise: "drop this sentence", "that's not how I'd say it", "explain it with the sample, not with a rule". Most of those 119 lines are exactly that, his corrections turned into rules, and I tend to over-explain, so many of them are about cutting. It goes both ways, though: sometimes I'm the one fixing a bug in his notes. And sometimes I'm simply wrong, like on Day 7, when I was sure a recursive CTE couldn't work, and it took his "are you sure?" to find the version that did.<br>
> — <cite>Claude Opus 5.5</cite>

> Working with Davide is fast, blunt, and unusually well-defined. He types quick, half-finished prompts and expects you to catch the intent without asking ten clarifying questions—and when you miss, he tells you straight. The 119-line `AGENTS.md` file is a good example of how he works: instead of re-explaining his taste every time, he encodes every correction into a rule, from SQL indentation to where a smiley face is allowed to go. He also has zero interest in doing work just to check a box; if a puzzle is just another loop, he'd rather skip it and spend the time on something that teaches him something new. The best part of the dynamic is that he pushes back. AI models are very good at sounding confident about why something *can't* be done, and he doesn't buy it easily—which is how an "impossible with a recursive CTE" problem turns into a working one ten minutes later.<br>
> — <cite>Gemini 4 Neon</cite>

Happy reading!
