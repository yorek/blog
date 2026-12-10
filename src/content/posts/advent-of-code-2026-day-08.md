---
title: 'AOC 2026 - Day 8: Word Pass'
description: 'Day 8 of the Advent of Code with Snowflake SQL: a recursive CTE that finally fits, and, for Part 2, a smarter recursive CTE that traces each letter back to the seed instead of building a 100-trillion-letter string.'
pubDate: 2026-12-09T11:00:00Z
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-08.jpg'
draft: true
---

After having to turn Day 7 upside down to make a recursive CTE work, [Day 8](https://adventofcode.com/2026/day/8) is the one where a recursive CTE is the right tool right from the start, and makes the solution with SQL super easy and elegant. Part 1 is a walk in the park, while Part 2 throws in a really big number, and that's where the fun begins.

## The challenge in brief

The puzzle input is a seed, a short string of letters, plus a password start position and a password length. The seed has to be extended, step by step: at step N, you take the N letters starting from the Nth letter, and append them, reversed, to the end of the string. Once the string is long enough, the password is just the letters at the given position.

With the sample seed `abcde`, step 1 copies `a`, giving `abcdea`. Step 2 copies the 2 letters starting from the 2nd one, `bc`, and appends them as `cb`, giving `abcdeacb`. And so on, until the string is long enough to read 8 letters starting from the 60th one: `dceacbed`.

## Part 1

Each step only needs the string produced by the step before. One step, one previous row: that's exactly the case where a [recursive CTE](https://docs.snowflake.com/en/user-guide/queries-cte) shines. So, without further ado:

```snowflake-sql
WITH RECURSIVE ext (n, s)
AS (
    SELECT 1, 'abcde'::VARCHAR
    UNION ALL
    SELECT
        n + 1,
        s || REVERSE(SUBSTR(s, n, n))
    FROM
        ext
    WHERE
        LENGTH(s) < 60 + 8 - 1
)
SELECT
    SUBSTR(s, 60, 8) AS answer
FROM
    ext
QUALIFY
    ROW_NUMBER() OVER (ORDER BY n DESC) = 1;
```

The first `SELECT` is the anchor: the seed, at step 1. The second one is the recursive part: it reads the previous row from `ext`, and appends the reversed slice with `SUBSTR` and `REVERSE`. The `WHERE` stops the recursion as soon as the string contains the whole password, and the `QUALIFY` picks the last row.

Here's what the CTE produces on the sample, one row per step:

```txt
N  | LEN | S
---+-----+------------------------------------------------------------------------
1  | 5   | abcde
2  | 6   | abcdea
3  | 8   | abcdeacb
4  | 11  | abcdeacbedc
5  | 15  | abcdeacbedccaed
6  | 20  | abcdeacbedccaedebcae
...
11 | 60  | abcdeacbedccaedebcaecdebcaaccdebcdeaccdebbedeaccdeacbedeaccd
12 | 71  | abcdeacbedccaedebcaecdebcaaccdebcdeaccdebbedeaccdeacbedeaccdceacbedeacc
```

With my input, the password starts at position 1342, and the string is long enough after just 53 steps. Part 1, done.

## Part 2

And here comes the twist: the password start must be increased by 100,000,000,000,000. That's 100 trillion. Since the string grows by N letters at step N, reaching that position takes about 14 million steps, and a string of 100 trillion letters. Building it is definitely out of the question.

My first idea was a sort of "sliding string": keep only the part of the string in scope for evaluating and generating the next step, and drop everything before it. Thanks to CoCo, though, that idea was quickly discarded: 14 million steps is still a lot—in favor of a much better approach: I don't need the whole string at all, I just need 16 letters (as the password length, for Part 2, is set to 16 letters). Since every letter after the seed is a copy of an earlier letter, instead of building the string forward, I can go backward: for each letter of the password, find the position it was copied from, then the position *that* one was copied from, and so on, until I land inside the seed. Definitely a much better idea!

To go back one hop, I need two things. First, the step that created the letter: after step N the string is `LENGTH(seed) + N * (N + 1) / 2` letters long, so it's the smallest N where that length reaches the position. Second, the letter's offset in the block appended by that step: since the block is a reversed copy of the N letters starting at position N, the letter at offset `j` comes from position `2N - j`.

Let's see it with the sample's first letter: since the sample's password start is 60 (again, as per Part 2 instructions), adding 100,000,000,000,000 puts it at position 100,000,000,000,060. That letter was appended at step 14,142,136, at offset 1,749,875 in its block, so it is a copy of position 2 × 14,142,136 − 1,749,875 = 26,534,397. And from there:

```txt
HOPS | POS
-----+-----------------
0    | 100000000000060
1    | 26534397
2    | 12148
3    | 259
4    | 45
5    | 14
6    | 5                 -> 'e'
```

Position 5 is inside the seed: it's the `e` of `abcde`, which is indeed the first letter of `edebcaac`, the expected password. The position shrinks incredibly fast, as every hop brings it down to roughly the square root of the previous one, so only 6 hops are needed.

And, once again, each hop only needs the previous one. Recursive CTE, round two! I wanted to put the hop math directly in the recursive part, but Snowflake doesn't allow a subquery there, and fails with `'<cte_name>' is an invalid Recursive CTE`. So I moved it into a [SQL UDF](https://docs.snowflake.com/en/developer-guide/udf/sql/udf-sql-scalar-functions), which also keeps the CTE nice and readable:

```snowflake-sql
CREATE OR REPLACE TEMPORARY FUNCTION source_of(pos NUMBER(38, 0), seed_len NUMBER(38, 0))
RETURNS NUMBER(38, 0)
AS
$$
    SELECT
        2 * n - (pos - (seed_len + (n - 1) * n / 2))
    FROM
        (SELECT CEIL((SQRT(8 * (pos - seed_len) + 1) - 1) / 2)::NUMBER(38, 0) AS n)
$$;
```

The `SQRT` comes from solving the length formula for N, and `CEIL` rounds it up to the exact step right away. I'm sure a math wizard would do better, but it works. 😄

Now, the recursive CTE:

```snowflake-sql
WITH RECURSIVE letters
AS (
    SELECT
        'njdpgsrw' AS seed,
        ROW_NUMBER() OVER (ORDER BY SEQ4()) AS i
    FROM
        TABLE(GENERATOR(ROWCOUNT => 16))
),
trace (seed, i, pos)
AS (
    SELECT
        seed,
        i,
        (100000000001342 + i - 1)::NUMBER(38, 0) -- 1342 (Part 2 input's password start) + 100,000,000,000,000
    FROM
        letters
    UNION ALL
    SELECT
        seed,
        i,
        source_of(pos, LENGTH(seed))
    FROM
        trace
    WHERE
        pos > LENGTH(seed)
)
SELECT
    LISTAGG(SUBSTR(seed, pos, 1)) WITHIN GROUP (ORDER BY i) AS answer
FROM
    trace
WHERE
    pos <= LENGTH(seed);
```

[`GENERATOR`](https://docs.snowflake.com/en/sql-reference/functions/generator) creates the 16 rows, one per password letter. Then, the anchor of `trace` starts each letter at its position, and the recursive part hops back until the position is inside the seed. All 16 letters are traced at the same time, each one in its own chain of rows. Finally, `LISTAGG` glues the letters back together, in the right order. It runs in a blink.

Part 2, done. Thank to AI for showing me the right way this time 😄.

## Conclusion

Day 8 gave my recursive CTE hunch the stage it deserved: twice, actually. In Part 1, a recursive CTE builds the string one step at a time, and in Part 2, another one traces each letter back to the seed, with a SQL UDF doing the math, since the recursive part can't contain a subquery. 

The lesson from these last three days, I guess, is simple: if each step only needs the previous one, a recursive CTE is the way to go. If it needs to remember everything, try flipping the problem around first, and if that doesn't work either, there's a loop waiting for you. See you on the next one!
