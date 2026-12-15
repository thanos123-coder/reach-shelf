# Reach Shelf

Household logistics · Product report · Version 0.2.0 · 15 December 2026

**Allocate household supplies to shelves using each person’s preferred access zones, shelf space and frequency of use.**

## Who would open it

Pat reorganizes a shared cupboard. Both housemates prefer the middle shelf, which has 30 cm free. A cereal bin used 14 times weekly needs 20 cm and a spare jug needs 15. Pat wants to reserve the convenient space for the frequent reach.

## Free space with one move

The cupboard plan can leave a wide item on the counter even with enough space across two shelves. Reach Shelf places the most frequently used items first and never moves one again. A smaller item occupying the only wide shelf can block a later item that has nowhere else to go.

Unplaced supplies now get one-move rearrangement options with the change in known weekly access and free width.

Select `rescues` in **Results**. For each unplaced supply, check which item could move and where to put it. A positive knownOutsideChange means more weekly visits outside preferred zones. Verify any missing usage before deciding.

**Worked example** — Set Mid to 20 cm, Top to 10 cm, the cereal bin to 10 cm and the jug to 20 cm. Moving the bin to Top fits both items and adds 14 visits outside preferred zones.

## Research and comparison

* [IKEA kitchen organization ideas](https://www.ikea.com/us/en/rooms/kitchen/how-to/how-to-organize-kitchen-cabinets-and-drawers-8-ideas-that-save-time-and-space-pube8ed7a50/) — IKEA suggests keeping everyday tools and ingredients near the main work area. Relocating one of those items has a frequency-dependent cost that should accompany any space saving.

* [Dynamics 365 warehouse slotting](https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/warehouse-slotting) — The slotting workflow combines demand by item and assigns picking locations using factors including quantities and physical dimensions. Household shelf choices similarly depend on both fit and use.

Demand-based placement explains why Reach Shelf starts with the cereal bin. Its first pass can still strand a supply when the popular item could fit somewhere else. A limited rearrangement can expose that trade without asking the household to reorganize every shelf.

## Design and verification for version 0.2

Add a one-move rescue for each unplaced supply. Name the placed item to relocate, its destination and the shelf freed for the new item. Show the resulting free widths and change in known weekly visits outside preferred zones.

Check whether moving a single resident to another shelf creates enough space for the stranded item. For each resident, precompute its best feasible alternate shelf by visit penalty and a stable tie break. Then compare residents for each blocked item. Keep widths as scaled integers and mark missing usage explicitly. Evaluate each rescue against the unchanged plan.

**Check this case** — With a 20 cm preferred shelf and a 10 cm high shelf, a popular 10 cm jar can strand a 20 cm tray. Moving the jar high frees exactly enough space. If it has seven middle-only visits, report seven displaced visits when the tray prefers the middle. At 9.999 cm the alternate shelf fails.

Separate rescues may claim the same space. Two-step swaps and shelf depth remain outside this check.

**Implementation limits** — Each rescue is independent and prefers options with known usage. It cannot find multi-step swaps.

## Follow-up review

Every suggested shelf move shows how many weekly visits each person makes outside their preferred zones before and after the move.

Look up moveItem and unplaced in accessChanges. Add the changes for both items per person before deciding whether the move works for everyone.

**Regression case** — A bin move adds seven outside visits for Pat and saves six for Jo. Two rescues using the same move share one set of visit rows.

An unplaced item has no previous shelf. Its new outside visits count in full, and items without recorded users have no individual rows.

## Alternate example · Clear five more centimetres

Increase the middle shelf to 35 cm. The 20 cm bin and 15 cm jug both fit there, eliminating the weekly reach to the top shelf.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `placements` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Record who reaches for each item and how often. A missing visit history puts the item last in the ranking and leaves its reach cost unknown.

## Why build a separate tool

Use household-specific reach preferences, remaining shelf width and visit frequency to propose a placement sheet and show awkward or unplaced items.

Try that task with [sysadminsmedia/homebox](https://github.com/sysadminsmedia/homebox) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`home storage organizer stars:>=1000`](https://github.com/search?type=repositories&q=home+storage+organizer+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`home storage organizer in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=home+storage+organizer+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`shelves`** — Give each shelf a unique shelf code, a zone label and available width in centimetres.

* **`supplies`** — Enter a unique item and its positive width in centimetres. Treat a group kept together as one item.

* **`visits`** — Each row links item to person, positive weekly uses and preferred, a pipe-separated list of zones that person likes.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Consider items by decreasing weekly use, then wider first and item name. Among shelves with enough space, prefer the fewest weekly reaches outside preferred zones. Break ties by the least width left and shelf name. Deduct width immediately. Flag items that cannot fit. This greedy pass never moves earlier choices.

## What to do with the result

Check placements with each user. Use shelvesLeft for spare centimetres and exceptions for inconvenient reaches or unplaced supplies. Change a preferred zone or regroup items and compare the exceptions.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`shelves`** — `shelf` (string), `zone` (string), `width` (number)

* **`supplies`** — `item` (string), `width` (number)

* **`visits`** — `item` (string), `person` (string), `uses` (number), `preferred` (string)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`placements`** · 2 → 2 rows. `item`, `shelf`, `zone`, `weekly`, `usageKnown`, `outsidePreference`, `width`.

* **`shelvesLeft`** · 2 → 2 rows. `shelf`, `freeCm`.

* **`exceptions`** · 1 → 0 rows. `item`, `person`, `shelf`, `weekly`, `reason`.

* **`rescues`** · 0 → 0 rows. Empty in both examples.

* **`accessChanges`** · 0 → 0 rows. Empty in both examples.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

The model assumes suitable shelves and one row of items. Depth, weight and actual access need separate checks. A different arrangement may fit more.

## Acceptance cases

The cereal bin leaves 10 cm on the middle shelf. A 15 cm jug fits exactly on a second 15 cm shelf. With no alternative it remains unplaced.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* High frequency wins the preferred zone
* Without another shelf the jug stays unplaced
* Decimal centimetres fit exactly
* Unknown supplies cannot silently affect the ranking
* An item without visits is not scored as a known preference match
* A single relocation fits the jug at a seven-visit cost
* A thousandth missing at the destination prevents rescue
* Unknown usage is surfaced and separate rescues do not consume space
* A shelf zone cannot contain the separator used for alternative preferences
* A rescue can help one resident but cost another visits, without repeating a shared move

## Pilot before broader release

Try the plan for one cupboard. Tally inconvenient reaches for a week before and after the change.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
