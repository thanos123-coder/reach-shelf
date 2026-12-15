# Reach Shelf

Allocate household supplies to shelves using each person’s preferred access zones, shelf space and frequency of use.

Pat reorganizes a shared cupboard. Both housemates prefer the middle shelf, which has 30 cm free. A cereal bin used 14 times weekly needs 20 cm and a spare jug needs 15. Pat wants to reserve the convenient space for the frequent reach.

## Free space with one move

Unplaced supplies now get one-move rearrangement options with the change in known weekly access and free width. Set Mid to 20 cm, Top to 10 cm, the cereal bin to 10 cm and the jug to 20 cm. Moving the bin to Top fits both items and adds 14 visits outside preferred zones.

Every suggested shelf move shows how many weekly visits each person makes outside their preferred zones before and after the move.

![Reach Shelf offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `rescues` in Results. For each unplaced supply, check which item could move and where to put it. A positive knownOutsideChange means more weekly visits outside preferred zones. Verify any missing usage before deciding.

Look up moveItem and unplaced in accessChanges. Add the changes for both items per person before deciding whether the move works for everyone.

Each rescue is independent and prefers options with known usage. It cannot find multi-step swaps. An unplaced item has no previous shelf. Its new outside visits count in full, and items without recorded users have no individual rows.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Clear five more centimetres** — Increase the middle shelf to 35 cm. The 20 cm bin and 15 cm jug both fit there, eliminating the weekly reach to the top shelf.

Choose **Compare examples** to load the second case and inspect `placements`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Record who reaches for each item and how often. A missing visit history puts the item last in the ranking and leaves its reach cost unknown.

## Input reference

- **`shelves`** · Give each shelf a unique shelf code, a zone label and available width in centimetres.
  
  Headers — `shelf`, `zone`, `width`
- **`supplies`** · Enter a unique item and its positive width in centimetres. Treat a group kept together as one item.
  
  Headers — `item`, `width`
- **`visits`** · Each row links item to person, positive weekly uses and preferred, a pipe-separated list of zones that person likes.
  
  Headers — `item`, `person`, `uses`, `preferred`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `placements` · 2 sample rows
- `shelvesLeft` · 2 sample rows
- `exceptions` · 1 sample rows
- `rescues` · 0 sample rows
- `accessChanges` · 0 sample rows

First row of `placements` from the included example

```json
{
  "item": "Cereal bin",
  "shelf": "Mid",
  "zone": "middle",
  "weekly": 14,
  "usageKnown": true,
  "outsidePreference": 0,
  "width": 20
}
```

Check placements with each user. Use shelvesLeft for spare centimetres and exceptions for inconvenient reaches or unplaced supplies. Change a preferred zone or regroup items and compare the exceptions.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv placements
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace shelves=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `reach-shelf --demo`. Remove it with `npm uninstall --global reach-shelf`.

## Method and limits

Consider items by decreasing weekly use, then wider first and item name. Among shelves with enough space, prefer the fewest weekly reaches outside preferred zones. Break ties by the least width left and shelf name. Deduct width immediately. Flag items that cannot fit. This greedy pass never moves earlier choices.

The model assumes suitable shelves and one row of items. Depth, weight and actual access need separate checks. A different arrangement may fit more.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
