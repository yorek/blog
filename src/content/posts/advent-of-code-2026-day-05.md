---
title: 'AOC 2026 - Day 5: Rhythmic Factory'
description: 'Day 5 of the Advent of Code with Snowflake SQL: a fancy microwave with weird buttons, SQL UDFs to keep the button logic in one place, REDUCE for an octal conversion, and a Snowflake Scripting loop with EXECUTE IMMEDIATE and SQLROWCOUNT to explore every reachable number.'
pubDate: 2026-12-05
tags: ['snowflake', 'sql', 'adventofcode']
heroImage: '../../assets/advent-of-code-2026-day-05.jpg'
---

[Day 5](https://adventofcode.com/2026/day/5) is another challenge where you have to parse a string of instructions or commands. This time, they're the buttons of a fancy microwave, and the challenge is all about figuring out which numbers can show up on its screen. Part 1 was very easy, a simple permutation game. Part 2, instead, was much more challenging: I tried hard to solve it without an iteration, but in the end I had to come to terms with it and write my first loop of the series. Also, this time I used AI even more than usual, and it made me think a bit about it. Spoiler: it's just like calculating a square root (more on that in the [conclusion](#conclusion) 😄).

## The challenge in brief

The microwave screen starts at `0`, and the puzzle input is the list of available buttons. For the sample, it is:

```txt
[9] [*9] [/2] [1->9] [oct] [bksp]
```

Each button does something different to the displayed value:

- `[9]` appends a `9` (and if the screen shows `0`, it replaces it): `0` becomes `9`, and `9` becomes `99`.
- `[*9]` multiplies by 9, and `[/2]` divides by 2, rounding down.
- `[1->9]` replaces every `1` with a `9`: `101` becomes `909`.
- `[oct]` replaces the value with its octal representation: `9` becomes `11`.
- `[bksp]` removes the last digit, and a single digit becomes `0`.

Part 1 asks for the sum of all the distinct numbers that can be displayed with *at most three* button presses. For example, `[9][oct][bksp]` gives `9`, then `11`, then `1`. For the sample, there are 22 distinct numbers, and their sum is 4268.

## Loading the input

The input is a single line, so this time I don't need a stage: I just put the buttons into a table, one row per button, with `SPLIT_TO_TABLE`:

```snowflake-sql
CREATE OR REPLACE TEMPORARY TABLE buttons
AS
SELECT
    index AS id,
    TRIM(value, '[]') AS button
FROM
    TABLE(SPLIT_TO_TABLE('[9] [*9] [/2] [1->9] [oct] [bksp] [noop]', ' '));
```

The `[noop]` at the end is a button I added myself: it does nothing, and I need it because the challenge says "at most three" button presses, not exactly three.

That's it, super easy. We're now ready for the challenge!

## Part 1

My first idea was to generate all the possible sequences of button presses, which, in math terms, are [permutations with repetition](https://en.wikipedia.org/wiki/Permutation#Permutations_with_repetition): the order matters, and the same button can be pressed more than once. With three presses, that's just three `CROSS JOIN`s of the `buttons` table with itself. The only problem is that "at most three" also includes sequences of zero, one, and two presses. And that's where `noop` comes in: since it does nothing, `[9][noop][noop]` is the same as pressing `[9]` alone, and `[noop][noop][noop]` keeps the screen at `0`. So all the shorter sequences come for free:

```snowflake-sql
CREATE OR REPLACE TEMPORARY TABLE "sequences"
AS
SELECT
    ROW_NUMBER() OVER (ORDER BY b1.id, b2.id, b3.id) AS id,
    b1.button AS press_1,
    b2.button AS press_2,
    b3.button AS press_3,
    '0'::VARCHAR AS display_value
FROM
    buttons b1
CROSS JOIN
    buttons b2
CROSS JOIN
    buttons b3;
```

With 7 buttons (`noop` included), that's 7 × 7 × 7 = 343 sequences. Some of them give the same result, but I only need the distinct values at the end, so that's not a problem.

I keep the displayed value as a string, since most of the buttons (append, replace, backspace) are really string operations. The arithmetic ones just convert it to a number and back.

Now, I need to apply each button to the displayed value. That's a `CASE` with one branch per button type, and since I need it three times (once per press), I put it in a [SQL UDF](https://docs.snowflake.com/en/developer-guide/udf/sql/udf-sql-scalar-functions), so that the logic lives in one place:

```snowflake-sql
CREATE OR REPLACE TEMPORARY FUNCTION press(display_value VARCHAR, button VARCHAR)
RETURNS VARCHAR
AS
$$
    CASE
        WHEN button = 'noop' THEN display_value
        WHEN button = 'bksp' THEN IFF(LEN(display_value) = 1, '0', LEFT(display_value, LEN(display_value) - 1))
        WHEN button = 'oct' THEN to_octal(TO_NUMBER(display_value))
        WHEN button LIKE '*%' THEN (TO_NUMBER(display_value) * TRY_TO_NUMBER(SUBSTR(button, 2)))::VARCHAR
        WHEN button LIKE '/%' THEN FLOOR(TO_NUMBER(display_value) / TRY_TO_NUMBER(SUBSTR(button, 2)))::VARCHAR
        WHEN button LIKE '%->%' THEN TO_NUMBER(REPLACE(display_value, SPLIT_PART(button, '->', 1), SPLIT_PART(button, '->', 2)))::VARCHAR
        WHEN button RLIKE '[0-9]+' THEN IFF(display_value = '0', button, display_value || button)
    END
$$;
```

Only one thing is worth a note: I use `TRY_TO_NUMBER` for the button argument because I found out the hard way that, at least in the Part 2 loop, Snowflake ended up evaluating it for buttons like `9` too, and `TO_NUMBER('')` raises an error.

And what about `oct`? Snowflake can show a number in hexadecimal with `TO_CHAR(255, 'XX')`, but I couldn't find anything for octal. I didn't want to spend too much time on this side quest of writing a decimal-to-octal conversion, so I asked CoCo to create one for me:

```snowflake-sql
CREATE OR REPLACE TEMPORARY FUNCTION to_octal(n NUMBER(38))
RETURNS VARCHAR
AS
$$
    REDUCE(
        ARRAY_GENERATE_RANGE(0, 20),
        0::NUMBER(38),
        (acc, k) -> acc + MOD(TRUNC(n / POWER(8, k)), 8) * POWER(10, k)::NUMBER(38)
    )::VARCHAR
$$;
```

The interesting part here is [`REDUCE`](https://docs.snowflake.com/en/sql-reference/functions/reduce): it walks through an array, applying a lambda to each element, and carries an accumulator along the way. So, with `ARRAY_GENERATE_RANGE` providing the digit positions, the lambda just needs to compute one octal digit at a time and add it to `acc`, with no loop and no recursion needed. If you come from SQL Server, as I do, lambdas in SQL are something really nice to have, and I'm happy this side quest gave me a good excuse to use one. 😄

Since `press` calls `to_octal`, I create `to_octal` first. Then, the three presses:

```snowflake-sql
CREATE OR REPLACE TEMPORARY TABLE results
AS
SELECT
    id,
    press_1,
    press_2,
    press_3,
    press(display_value, press_1) AS display_1,
    press(display_1, press_2) AS display_2,
    press(display_2, press_3) AS display_3
FROM
    "sequences";
```

Each press uses the result of the previous one, and, thanks to Snowflake letting me reuse a column alias in the same `SELECT` list, I can follow the value as it changes. For `[9][oct][bksp]`, `display_1` is `9`, `display_2` is `11`, and `display_3` is `1`, just as expected.

The answer is the sum of the distinct final values:

```snowflake-sql
SELECT SUM(DISTINCT TO_NUMBER(display_3)) AS answer FROM results;
```

Part 1, done.

## Part 2

Part 2 asks for *every* number that can be displayed, with any number of presses. The only limit is the screen: it can show at most four digits, and a button that would go beyond that simply does nothing.

With no limit on the presses, generating all the sequences is out of the question: every press multiplies the rows by 7.

The good news, though, is that the screen itself puts a limit on the problem: if it can show only four digits, there are at most 10,000 values to find. It doesn't really matter how many presses you do: at some point you'll end up, potentially, generating all the numbers from 0 to 9999, and that's the whole space of our problem.

So, I can't generate all the possible sequences of button presses up front: I need to build them incrementally, one press at a time, and figure out along the way whether I've reached the limit of what that sequence can produce. Start from `0`, press every button on it, keep the new values, press every button on those, and so on, until a round doesn't find any new value. Sounds iterative to me. Like a loop. I don't like writing loops in SQL, as *usually* they are just an easy escape hatch to avoid solving the problem with set math, but it looks like this is not the case. To be honest, I'm not super happy about this solution, as I have the hunch that a better one is possible. Unfortunately, I don't have time to explore other options at the moment, so I decided to go with this one.

First, the four-digit rule. I renamed the `CASE` function from Part 1 to `apply_button`, and the new `press` wraps it:

```snowflake-sql
CREATE OR REPLACE TEMPORARY FUNCTION press(display_value VARCHAR, button VARCHAR)
RETURNS VARCHAR
AS
$$
    IFF(LEN(apply_button(display_value, button)) > 4, display_value, apply_button(display_value, button))
$$;
```

If the result is longer than four digits, the button does nothing, and the screen keeps the previous value.

Then, the loop. Before giving up on sets, I tried a recursive CTE, but each iteration only sees the rows from the previous one, and here I need to remember *all* the values found so far. Otherwise, I could end up with infinite loops. So I had to come to terms with it, and I went with a loop in [Snowflake Scripting](https://docs.snowflake.com/en/developer-guide/snowflake-scripting/index), and a single table, `button_press_sequences`, that holds every value reached so far, along with the iteration that first found it and the buttons pressed to get there:

```snowflake-sql
DECLARE
    i INTEGER DEFAULT 0;         -- current iteration (number of presses so far)
    new_rows INTEGER DEFAULT 1;  -- values added by the last round; 1 to enter the loop
BEGIN
    -- every value reached so far, with the iteration that first found it and the buttons pressed to get there
    CREATE OR REPLACE TEMPORARY TABLE button_press_sequences (display_value VARCHAR, iteration INTEGER, presses VARCHAR);

    -- the screen starts at 0, with no buttons pressed
    INSERT INTO button_press_sequences VALUES ('0', 0, '');

    -- keep pressing until a round finds no new value
    WHILE (new_rows > 0) DO
        INSERT INTO button_press_sequences
        SELECT
            n.display_value,
            :i + 1,
            MIN(n.presses)             -- two values can lead to the same new one in the same round: keep one sequence
        FROM
            (
                -- press every button on the values found in the last round only:
                -- older values were already expanded in earlier rounds
                SELECT
                    press(s.display_value, b.button) AS display_value,
                    s.presses || '[' || b.button || ']' AS presses
                FROM
                    button_press_sequences s
                CROSS JOIN
                    buttons b
                WHERE
                    s.iteration = :i
            ) n
        WHERE
            -- keep only new never-seen values
            n.display_value NOT IN (SELECT display_value FROM button_press_sequences)
        GROUP BY
            n.display_value;

        new_rows := SQLROWCOUNT;       -- rows inserted by the INSERT above
        i := i + 1;
    END WHILE;

    RETURN i;                          -- number of rounds run, including the last empty one
END;
```

This is an [anonymous block](https://docs.snowflake.com/en/developer-guide/snowflake-scripting/blocks#using-an-anonymous-block): a Snowflake Scripting block that runs right away, without having to create a stored procedure first. I'm running this in Snowsight, where the anonymous block works as it is. But, as the documentation [explains](https://docs.snowflake.com/en/developer-guide/snowflake-scripting/running-examples), not every client can parse it:

> Currently, the following interfaces do not correctly parse Snowflake Scripting blocks: Snowflake CLI, and the `execute_stream()` and `execute_string()` methods in Python Connector code.

In those cases, you need [`EXECUTE IMMEDIATE`](https://docs.snowflake.com/en/sql-reference/sql/execute-immediate) to run the block, passing it as a string with `$$` once again as a delimiter (`EXECUTE IMMEDIATE $$ DECLARE ... END; $$;`). A bit quirky and unusual, IMHO, but that's OK.

The `NOT IN` is the key part: it keeps only the values that are not in `button_press_sequences` yet, so that each value is added only once. The number of new values grows at first, as every new value opens up new possibilities, but since there are at most 10,000 values, at some point the count starts converging, until a round adds nothing at all. It's easy to see it with a query that counts the new values found in each iteration, and compares them with the previous one:

```snowflake-sql
SELECT
    iteration,
    COUNT(*) AS new_values,
    new_values - LAG(new_values) OVER (ORDER BY iteration) AS delta
FROM
    button_press_sequences
GROUP BY
    iteration
ORDER BY
    iteration;
```

Here are the results on the sample, with a little bar chart on the side:

```txt
ITERATION | NEW_VALUES | DELTA |
----------+------------+-------+-----------------------------------------
0         | 1          |       | █
1         | 1          | 0     | █
2         | 4          | 3     | █
3         | 16         | 12    | █
4         | 56         | 40    | █
5         | 171        | 115   | ███
6         | 464        | 293   | █████████
7         | 1031       | 567   | █████████████████████
8         | 1743       | 712   | ███████████████████████████████████
9         | 1985       | 242   | ████████████████████████████████████████
10        | 1397       | -588  | ████████████████████████████
11        | 734        | -663  | ███████████████
12        | 307        | -427  | ██████
13        | 104        | -203  | ██
14        | 23         | -81   | █
15        | 3          | -20   | █
```

The new values peak at iteration 9, and from there the delta turns negative: fewer and fewer new values in each round, until the loop stops.

And how do I know when to stop? With [`SQLROWCOUNT`](https://docs.snowflake.com/en/developer-guide/snowflake-scripting/dml-status), which returns the number of rows affected by the last DML statement, just like `@@ROWCOUNT` in T-SQL: as soon as the `INSERT` adds no rows, the loop ends.

On the sample, the loop finds 8,040 distinct values, and the 16th round finds nothing new. And thanks to the `presses` column, I can also see how each value was reached: for example, `89` comes from `[9][*9][1->9]`, just like in the puzzle text. Looking at the last values found is fun too:

```snowflake-sql
SELECT * FROM button_press_sequences
ORDER BY iteration DESC
LIMIT 50;
```

```txt
DISPLAY_VALUE | ITERATION | PRESSES
--------------+-----------+------------------------------------------------------------------------
7522          | 15        | [9][*9][*9][bksp][oct][*9][oct][oct][1->9][/2][oct][/2][oct][1->9][oct]
7096          | 15        | [9][*9][*9][oct][1->9][/2][bksp][oct][9][/2][oct][/2][1->9][oct][1->9]
6304          | 15        | [9][*9][/2][oct][*9][*9][/2][oct][oct][/2][/2][oct][oct][/2][oct]
6553          | 14        | [9][*9][1->9][*9][/2][/2][oct][1->9][9][/2][oct][/2][oct][oct]
6774          | 14        | [9][*9][1->9][/2][9][/2][*9][oct][oct][/2][1->9][oct][/2][oct]
...
```

Only three values need 15 presses, and they take quite a ride through `oct` and `/2` to get there!

The answer is, once again, the sum of all the values:

```snowflake-sql
SELECT SUM(TO_NUMBER(display_value)) AS answer FROM button_press_sequences;
```

And it's 35,332,647, exactly the number in the puzzle text.

Part 2, done.

## Conclusion

Day 5 was a nice mix of set-based thinking and good old procedural code. As I said, I'm not completely happy with my Part 2 solution, but it works, and sometimes that's all that matters.

Also, a consideration about AI. It's the weekend, and I didn't have a lot of time, so I used AI as a sparring partner to find and think through the solution, but also to help me write the code that was not key to the solution, like the octal conversion. At the beginning it didn't feel "right", but then I realized that I already do the same when I use a calculator. I don't remember *at all* how to calculate a square root by hand, and yet I don't feel guilty using a calculator to get the square root of something. The important part is understanding *when* to use the square root, and the calculator just helps me be more efficient. The same goes for logarithm tables (for those who had them printed in a book, back in the days 😄). Once I realized that, I felt I was just using my time in a better way. That is cool :)

And, since weekends are busy with family time, most likely I won't be able to do Day 6. See you for the next challenge!
