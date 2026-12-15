---
title: 'AOC 2026 - Day 11: Sprawling Warehouse'
description: 'Day 11 of the Advent of Code with Snowflake SQL: why I skipped Days 10 and 12, folding a whole assembly program in one query with REDUCE for Part 1, and using an anonymous Python stored procedure to merge intervals backward for Part 2.'
pubDate: 2026-12-13
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-11.webp'
---

Skipping right to [Day 11](https://adventofcode.com/2026/day/11)! Before diving in, a quick note on [Day 10](https://adventofcode.com/2026/day/10) and [Day 12](https://adventofcode.com/2026/day/12): with limited time, I'm sticking to my rule of focusing only on the challenges that let me play with something new in Snowflake. Day 10 is a multi-robot maze navigation puzzle, which in SQL means yet another loop. Day 12 is a clever recursive room-expansion maze, but implementing shortest-path dynamic programming eight levels deep in SQL would be a lot of boilerplate loops. Day 11, instead, looked like a great excuse to push `REDUCE` further, and Part 2 ended up giving me the perfect reason to bring Python right inside Snowflake SQL.

## The challenge in brief

The Elves need to locate the official North Pole hard copy of pi (item number `2026`) in a massive warehouse, but someone spilled coffee on the only computer that runs the warehouse logistics software. All we have is the program itself (the puzzle input), written in a tiny assembly language with a single register called `acc` and just two instructions:

- `acc = acc + X` adds `X` to `acc`.
- `acc = X - acc` subtracts `acc` from `X`.

Any instruction can also have an optional condition at the end: `if acc < Y` or `if acc > Y`. There are no jumps and no loops: you just start with `acc = 2026` and run the instructions from top to bottom. For the 12-line sample program, the final value is `3545`.

## Loading the input

Same setup as the earlier days: I uploaded `day-11-input.txt` to my user stage with `snow stage copy -c TRIAL ./day-11-input.txt @~/` and loaded it into a temporary table, one instruction per row:

```snowflake-sql
CREATE SCHEMA IF NOT EXISTS DAY11;
USE SCHEMA DAY11;

CREATE FILE FORMAT IF NOT EXISTS raw_lines
    TYPE = CSV
    FIELD_DELIMITER = NONE
    COMPRESSION = NONE
    MULTI_LINE = FALSE;

CREATE OR REPLACE TEMPORARY TABLE instructions
AS
SELECT
    METADATA$FILE_ROW_NUMBER AS id,
    TRIM($1) AS line
FROM
    @~/day-11-input.txt (FILE_FORMAT => 'raw_lines')
WHERE
    TRIM($1) <> '';
```

That's it, super easy. We're now ready for the challenge!

## Part 1

Since the program runs straight from top to bottom with a single register, just to try something different, we can use the [`REDUCE`](https://docs.snowflake.com/en/sql-reference/functions/reduce) function instead of building a recursive CTE. I can parse each instruction into a JSON-like `OBJECT` with `OBJECT_CONSTRUCT`, collect them in order with `ARRAY_AGG`, and fold the entire program in one shot:

```snowflake-sql
WITH parsed
AS (
    SELECT
        id,
        OBJECT_CONSTRUCT(
            'op', IFF(line LIKE 'acc = acc + %', 'add', 'sub'),
            'x', TO_NUMBER(REGEXP_SUBSTR(line, '(-?\\d+)', 1, 1)),
            'cmp', REGEXP_SUBSTR(line, 'if acc ([<>]) (-?\\d+)', 1, 1, 'e', 1),
            'y', TO_NUMBER(REGEXP_SUBSTR(line, 'if acc ([<>]) (-?\\d+)', 1, 1, 'e', 2))
        ) AS instr
    FROM
        instructions
)
SELECT
    REDUCE(
        ARRAY_AGG(instr) WITHIN GROUP (ORDER BY id),
        2026::NUMBER(38, 0),
        (acc, i) -> CASE
            WHEN i:cmp IS NULL
              OR (i:cmp = '<' AND acc < i:y::NUMBER)
              OR (i:cmp = '>' AND acc > i:y::NUMBER)
            THEN IFF(i:op = 'add', acc + i:x::NUMBER, i:x::NUMBER - acc)
            ELSE acc
        END
    ) AS answer
FROM
    parsed;
```

I already used `REDUCE` back on [Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/) for a small octal conversion helper, but here it *is* the whole engine. `REDUCE` starts with `2026`, walks through the array of instruction objects in line order, and applies the lambda to update `acc` whenever the condition is missing or true.

On the sample it returns `3545`, and on my 172-instruction input it runs in a blink. Part 1, done.

## Part 2

Of course, there's a twist. The manual says the software actually works the other way around: it takes a *location ID* (which is any integer number, even negative) and returns the *item number*. We need to count how many location IDs produce `2026`. That's quite a complex problem. Given the whole set of integers, we have to find the ones that, passed through the steps of the algorithm (the logistic software instructions), return `2026`. Since the set of integers is infinite, it looks like we have a problem.

In fact, running the program forward is out of the question: location IDs can be any number, so we need to be smart. For example, we could calculate the minimum and maximum numbers that could generate `2026` given the provided algorithm... but unfortunately, even if we compute a `[min, max]` bounding box for the given challenge input, it spans 142 trillion integers. Just a bit too much 😅. So, just like on Day 7 and Day 8, the solution is most likely found by solving the problem **backward**: starting from the solution, `2026`, and then finding what numbers, given the provided algorithm, lead to it.

Let's see how it works on the last four instructions of the sample:

```txt
Step 9:  acc = 4765 - acc if acc < 2382
Step 10: acc = acc + -1 if acc < 2384
Step 11: acc = 4769 - acc if acc < 2385
Step 12: acc = acc + -359
```

We start at the end with a single interval: `[2026, 2026]`.

**Step 12** (`acc = acc + -359`)

What is the range of numbers that will generate `2026`? Easy to calculate, and the range is just one number: `2026 + 359`. So the range that contains the solution is `[2385, 2385]`.

**Step 11** (`acc = 4769 - acc if acc < 2385`)

What is the range of numbers that will generate `[2385, 2385]`? There are two ways to reach `2385`:

- If we start with an `acc` greater than or equal to `2385`, the `if` doesn't trigger, so `acc` stays unchanged and must already be `2385`.
- If we start with an `acc` smaller than `2385`, the instruction runs, so `4769 - acc = 2385`, which gives `acc = 2384`.

So there are two numbers, now, that could generate `2026` once Step 12 is done: `[2384, 2385]`.

**Step 10** (`acc = acc + -1 if acc < 2384`)

What is the range of numbers that will generate `[2384, 2385]`? Again, two cases:

- If we start with an `acc` greater than or equal to `2384`, the `if` doesn't trigger, and all of `[2384, 2385]` are already `>= 2384`, so no changes to the range.
- If we start with an `acc` smaller than `2384`, the instruction runs, so `acc + -1` must land in `[2384, 2385]`, which means the only values possible are `[2385, 2386]`... but that is impossible, since none of those numbers are `< 2384`.

You can also see why this branch is impossible by collapsing Steps 10, 11, and 12 into a single equation for any `x < 2384`:

```txt
Step 10 (x < 2384):  x - 1                     (which is < 2383, so Step 11 also triggers)
Step 11 (< 2385):    4769 - (x - 1) = 4770 - x
Step 12:             (4770 - x) - 359 = 4411 - x

4411 - x = 2026  -->  x = 2385
```

Contradiction: we assumed `x < 2384` to enter the `if` branch, but the only number that produces `2026` is `2385`. It looks like there are some steps in the algorithm for which the `if` part leads to a contradiction: that's ok, definitely a trick somehow expected in these challenges 😅. We'll just ignore that part and make no changes to the interval of numbers we're using to find the solution.

So after Step 10, the range is still `[2384, 2385]`.

**Step 9** (`acc = 4765 - acc if acc < 2382`)

What is the range of numbers that will generate `[2384, 2385]`? Again, two cases:

- If we start with an `acc` greater than or equal to `2382`, the `if` doesn't trigger, and all of `[2384, 2385]` are already `>= 2382`, so no changes to the range.
- If we start with an `acc` smaller than `2382`, the instruction runs, so `4765 - acc` must land in `[2384, 2385]`, which means `acc` must be in `[2380, 2381]`, and all of those numbers are `< 2382`, so this range is valid too.

So now there are two ranges that could generate `2026` once the algorithm is finished: `[2380, 2381]` and `[2384, 2385]` (4 valid numbers in total).

Ok, back to the real input now. 96 of the 172 instructions have an `if`, so the binary tree has 2^96 theoretical branches and 129 trillion (!!!!) valid answers. Without a trick, tracking all those branches would explode immediately.

The trick is **merging adjacent (or overlapping) intervals at every step**. We already saw it happen in Step 11: the two branches produced `2384` and `2385`, and since they touch each other, we combined `[2384, 2384]` and `[2385, 2385]` into a single `[2384, 2385]` interval. At each step, we sort all the resulting intervals and glue together any two where the next one starts at or right after the previous one ends (for example, `[10, 20]` and `[21, 35]` become `[10, 35]`). On my real input, that simple merge is so effective that the first 110 backward steps collapse into **one single interval** covering over a billion numbers, and the whole program finishes with just 118,024 intervals!

I first tried doing this in pure SQL:
- A nested [`TRANSFORM`](https://docs.snowflake.com/en/sql-reference/functions/transform) inside `REDUCE` failed because the inner lambda can't reference the outer lambda's variable.
- A recursive CTE can't deduplicate or merge intervals per step, so it blows up exponentially.
- A Snowflake Scripting `WHILE` loop works in theory, but running 172 `INSERT OVERWRITE` statements adds a lot of overhead and takes way too long.

So, since Part 2 required (yet another) loop, this time I decided to try doing it with Python directly inside Snowflake, using an [anonymous Python stored procedure](https://docs.snowflake.com/en/sql-reference/sql/call-with) (`WITH ... AS PROCEDURE ... CALL`):

```snowflake-sql
WITH find_intervals AS PROCEDURE (target NUMBER)
RETURNS TABLE (lo NUMBER, hi NUMBER)
LANGUAGE PYTHON
RUNTIME_VERSION = '3.11'
PACKAGES = ('snowflake-snowpark-python')
HANDLER = 'solve'
AS
$$
import re

def solve(session, target):
    rows = session.sql("SELECT line FROM instructions ORDER BY id DESC").collect()
    intervals = [(int(target), int(target))]

    for row in rows:

        # Decode instructions
        line = row['LINE']
        op = 'add' if line.startswith('acc = acc + ') else 'sub'
        x = int(re.search(r'(-?\d+)', line).group(1))
        m = re.search(r'if acc ([<>]) (-?\d+)', line)
        cmp_op, y = (m.group(1), int(m.group(2))) if m else (None, None)

        nxt = []
        for lo, hi in intervals:
            # Branch 1: condition was false (instruction did not run)
            if cmp_op is not None:
                nlo = max(lo, y) if cmp_op == '<' else lo
                nhi = min(hi, y) if cmp_op == '>' else hi
                if nlo <= nhi:
                    nxt.append((nlo, nhi))

            # Branch 2: condition was true (instruction ran)
            tlo = lo - x if op == 'add' else x - hi
            thi = hi - x if op == 'add' else x - lo
            if cmp_op == '<':
                thi = min(thi, y - 1)
            elif cmp_op == '>':
                tlo = max(tlo, y + 1)
            if tlo <= thi:
                nxt.append((tlo, thi))

        # Check if there are intervals that are adjacent and thus need
        # to be merged
        nxt.sort()
        merged = []
        for a, b in nxt:
            if merged and a <= merged[-1][1] + 1:
                merged[-1] = (merged[-1][0], max(merged[-1][1], b))
            else:
                merged.append((a, b))
        intervals = merged

    return session.create_dataframe(intervals, schema=["LO", "HI"])
$$
CALL find_intervals(2026);
```

`find_intervals` implements the exact same backward algorithm we just walked through in Steps 12, 11, 10, and 9. It takes just `target` (`2026`) and runs right away without creating a permanent procedure in the schema. Inside, it queries `instructions` in reverse order via `session.sql(...)`, starts with `[(2026, 2026)]`, checks both branches on every current interval, keeps only the valid sub-intervals (`lo <= hi`), sorts them, and merges any that overlap or touch. Because it declares `RETURNS TABLE (lo NUMBER, hi NUMBER)` and returns `session.create_dataframe(intervals, schema=["LO", "HI"])`, the anonymous procedure hands back a regular SQL result set of all the surviving intervals.

Then, to get the final answer right in SQL, I query that result set with [`RESULT_SCAN`](https://docs.snowflake.com/en/sql-reference/functions/result_scan) and `LAST_QUERY_ID()`, which lets me run a normal `SELECT` on the output of the statement that just ran:

```snowflake-sql
SELECT
    COUNT(*) AS intervals,
    SUM(hi - lo + 1) AS answer
FROM
    TABLE(RESULT_SCAN(LAST_QUERY_ID()));
```

The `answer` is `40`, as expected, with sample data, so the process is correct. Using the real challenge input, it generates the solution in just a few seconds. 

## Conclusion

Day 11 was definitely worth the time. Part 1 showed how expressive `REDUCE` can be when paired with `OBJECT_CONSTRUCT` and `ARRAY_AGG`. Part 2 forced me to play with an anonymous Python stored procedure easily reading data from a table and generating the resultset on the fly. Part 2 was tough! It was cool to work with AI, starting from exploring a binary tree to solve the problem and moving to refining the solution until we got a good one. AI wrote all the code making it possible to tackle the whole challenge in just a few hours. I really love working with AI because it feels so similar to SQL: I can declare *what* I want to do, and AI figures out how to make it happen. Just like SQL and the query optimizer! 😍

And with that, my Advent of Code 2026 series wraps up! It was a fun ride exploring Snowflake SQL, from `ACCUMULATE` and `REDUCE` to recursive CTEs, Snowflake Scripting loops, and Snowpark Python. Thanks for following along!
