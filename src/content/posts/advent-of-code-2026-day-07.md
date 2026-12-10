---
title: 'AOC 2026 - Day 7: Lava Flows'
description: 'Day 7 of the Advent of Code with Snowflake SQL: finding an emergency backup shovel, solved twice, first with a Snowflake Scripting loop, then with a recursive CTE that turns the problem upside down.'
pubDate: 2026-12-09T10:30:00Z
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-07.jpg'
draft: true
---

Two solutions for the price of one! [Day 7](https://adventofcode.com/2026/day/7) is a treasure hunt for an emergency backup shovel, and I solved it twice: first with a loop, and then, after a second look, with the recursive CTE I had in mind from the very beginning.

## The challenge in brief

The puzzle input is a list of instructions to find the shovel. Some locations have coordinates (`A is at 10606,13707`), some are an offset from another location (`B is +17,-161 from A`), and some are halfway between two other locations (`D is between E and B`). To find the SHOVEL, you need to walk through this chain of relationships, one link at a time, and that is usually a great use case for recursive CTEs.

## The wall

A [recursive CTE](https://docs.snowflake.com/en/user-guide/queries-cte) works one iteration at a time, and each iteration can only see the rows produced by the previous one. That's perfect for walking a chain, where every step only needs to know where the last one ended.

My first idea was to start from the known locations and resolve the others, iteration after iteration. But a location that is "between E and B" needs both E and B to be known, and they could have been found at any point in the past, not necessarily in the last iteration. That means referencing the CTE twice in the recursive part, and Snowflake tells you quite clearly that it's not allowed:

```txt
Recursive member of CTE has multiple self-references
```

## The loop way

If this sounds familiar, it's because I hit the same wall on [Day 5](https://blog.davidemauri.it/post/advent-of-code-2026-day-05/), so I went for the same way out: a loop with Snowflake Scripting. After parsing each instruction into a `rules` table (name, type, offset, and the one or two locations it depends on), I put the locations with known coordinates, the "at" ones, into a `known` table. Then, the loop:

```snowflake-sql
EXECUTE IMMEDIATE
$$
DECLARE
    new_rows INTEGER DEFAULT 1;
    step INTEGER DEFAULT 0;
BEGIN
    WHILE (new_rows > 0) DO
        step := step + 1;
        INSERT INTO known
        SELECT
            r.name,
            CASE r.type
                WHEN 'from' THEN k1.x + r.x
                WHEN 'between' THEN (k1.x + k2.x) / 2
            END,
            CASE r.type
                WHEN 'from' THEN k1.y + r.y
                WHEN 'between' THEN (k1.y + k2.y) / 2
            END,
            :step
        FROM
            rules r
        INNER JOIN
            known k1 ON k1.name = r.dep1
        LEFT JOIN
            known k2 ON k2.name = r.dep2
        WHERE
            r.type <> 'at'
            AND (r.type = 'from' OR k2.name IS NOT NULL)
            AND r.name NOT IN (SELECT name FROM known)
        QUALIFY
            ROW_NUMBER() OVER (PARTITION BY r.name ORDER BY r.id) = 1;
        new_rows := SQLROWCOUNT;
    END WHILE;
END;
$$;
```

Each round resolves every location whose dependencies are all in `known`, no matter when they were found: that's exactly the "any previous row" access the recursive CTE couldn't give me. The `QUALIFY` is there because the input defines some locations more than once, so I keep only the first definition. And, just like on Day 5, `SQLROWCOUNT` stops the loop as soon as a round finds nothing new. With my input, the loop resolves 233 locations in 17 rounds, and the shovel is among them.

## The recursive way

Problem solved, but something kept bugging me. Do I really need all 233 locations? I only need one: the shovel. So, what if I flip the direction, and start from the SHOVEL instead of from the known locations?

With the sample, the SHOVEL is between F and C, so it's `½·F + ½·C`. C is `-91,+60` from D, so that becomes `½·F + ½·D + ½·(-91,+60)`. D is between E and B, and so on, replacing each location with what it's made of, until only "at" locations, the ones with known coordinates, are left. Each replacement only needs the row being replaced, and the `rules` table: no need to look at any other row of the CTE. One self-reference. Recursive CTE, here we go!

```snowflake-sql
WITH RECURSIVE first_rules
AS (
    SELECT
        *
    FROM
        rules
    QUALIFY
        ROW_NUMBER() OVER (PARTITION BY name ORDER BY id) = 1
),
terms (name, weight, offset_x, offset_y)
AS (
    SELECT 'SHOVEL', 1::FLOAT, 0::FLOAT, 0::FLOAT
    UNION ALL
    SELECT
        IFF(s.side = 0, r.dep1, r.dep2),
        t.weight * IFF(r.type = 'between', 0.5, 1),
        IFF(s.side = 0, t.offset_x + IFF(r.type = 'from', t.weight * r.x, 0), 0),
        IFF(s.side = 0, t.offset_y + IFF(r.type = 'from', t.weight * r.y, 0), 0)
    FROM
        terms t
    INNER JOIN
        first_rules r ON r.name = t.name AND r.type <> 'at'
    INNER JOIN
        (SELECT 0 AS side UNION ALL SELECT 1) s ON s.side = 0 OR r.type = 'between'
)
SELECT
    ROUND(SUM(t.weight * r.x + t.offset_x))::INT || ',' || ROUND(SUM(t.weight * r.y + t.offset_y))::INT AS answer
FROM
    terms t
INNER JOIN
    first_rules r ON r.name = t.name AND r.type = 'at';
```

Each row of `terms` is one term of the SHOVEL formula: a location, its weight, and the offsets collected along the way. The join with the two-row `side` table turns a "between" into two rows, one per dependency, each with half the weight, while a "from" only keeps one row and adds its offset. The offset goes only to the first of the two rows, otherwise it would be counted twice: I found out the hard way, with a wrong answer on my first try. 😅

Here's how the sample unfolds, one level of recursion at a time:

```txt
DEPTH | NAME   | WEIGHT | OFFSET_X | OFFSET_Y
------+--------+--------+----------+----------
0     | SHOVEL | 1.0    | 0.0      | 0.0
1     | C      | 0.5    | 0.0      | 0.0
1     | F      | 0.5    | 0.0      | 0.0
2     | D      | 0.5    | -45.5    | 30.0
3     | B      | 0.25   | 0.0      | 0.0
3     | E      | 0.25   | -45.5    | 30.0
4     | A      | 0.25   | 4.25     | -40.25
```

F, E, and A are "at" locations, so the recursion stops there, and the final `SUM` does the math: for X, that's `0.5 × 9960 + 0.25 × 10379 + 0.25 × 10606 − 45.5 + 4.25 = 10185`. Together with Y, the SHOVEL is at `10185,13797`, just like in the puzzle. With my input, the formula has 49 terms, 17 levels deep, and the answer is the same one found by the loop.

One honest caveat: if the same location is used by more than one path, it gets expanded once per path, since the CTE doesn't remember what it has already expanded. With heavily shared dependencies, the rows could grow very fast. But that's not the case with the given input, so: Day 7, done. Twice!

## Conclusion

Two solutions, and a lesson learned, I guess: a recursive CTE can only look at the previous iteration (something that I honestly didn't remember or never had the occasion to face), so when the bottom-up approach needs to remember everything, try turning the problem upside down. And if that doesn't work either, a Snowflake Scripting loop with `SQLROWCOUNT` is still there to help. And Day 8? That's where recursive CTEs really shine. See you there!
