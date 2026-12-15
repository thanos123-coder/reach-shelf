import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("High frequency wins the preferred zone", () => {
  const data = structuredClone(example);
  const r = analyze(data);
  assert.equal(r.placements[0].weekly, 14);
  assert.deepEqual(
    r.shelvesLeft.map((s) => s.freeCm),
    [10, 0],
  );
  assert.equal(r.exceptions[0].person, "Jo");
});
test("Without another shelf the jug stays unplaced", () => {
  const data = structuredClone(example);
  data.shelves.pop();
  const r = analyze(data);
  assert.equal(r.placements.length, 1);
  assert.equal(r.exceptions[0].item, "Spare jug");
  assert.match(r.exceptions[0].reason, /No shelf/);
});
test("Decimal centimetres fit exactly", () => {
  const data = structuredClone(example);
  data.shelves = [{ shelf: "One", zone: "middle", width: 35.3 }];
  data.supplies[0].width = 20.1;
  data.supplies[1].width = 15.2;
  assert.equal(analyze(data).shelvesLeft[0].freeCm, 0);
});
test("Unknown supplies cannot silently affect the ranking", () => {
  const data = structuredClone(example);
  data.visits[0].item = "Milk";
  assert.throws(() => analyze(data), /Unknown item/);
});

test("An item without visits is not scored as a known preference match", () => {
  const x = structuredClone(example);
  x.visits.pop();
  const r = analyze(x);
  assert.equal(r.placements[1].usageKnown, false);
  assert.equal(r.placements[1].outsidePreference, "Unknown");
  assert.match(r.exceptions[0].reason, /usage/);
});

function strandedExample(width = 10) {
  const d = structuredClone(example);
  d.shelves[0].width = 20;
  d.shelves[1].width = width;
  d.supplies[0].width = 10;
  d.supplies[1].width = 20;
  d.visits.splice(1, 1);
  return d;
}
test("A single relocation fits the jug at a seven-visit cost", () => {
  const r = analyze(strandedExample());
  const [m] = r.rescues;
  assert.deepEqual(
    [m.unplaced, m.placeOn, m.moveItem, m.moveTo, m.knownOutsideChange],
    ["Spare jug", "Mid", "Cereal bin", "Top", 7],
  );
  assert.deepEqual([m.freeAfterPlacementCm, m.freeAfterMoveCm], [0, 0]);
  assert.equal(r.placements[0].shelf, "Mid");
});
test("A thousandth missing at the destination prevents rescue", () => {
  assert.equal(analyze(strandedExample(9.999)).rescues[0].status, "No one-move fit");
  assert.deepEqual(analyze(example).rescues, []);
});
test("Unknown usage is surfaced and separate rescues do not consume space", () => {
  const d = strandedExample();
  d.visits.pop();
  d.supplies.push({ item: "Another jug", width: 20 });
  const r = analyze(d).rescues;
  assert.equal(r.length, 2);
  assert.ok(r.every((x) => x.unknownItems === 1 && x.moveTo === "Top" && x.status === "Check missing usage"));
});

test("A shelf zone cannot contain the separator used for alternative preferences", () => {
  const x = structuredClone(example);
  x.shelves[0].zone = x.visits[0].preferred = "low|middle";
  assert.throws(() => analyze(x), /one zone.*preferred/);
  x.shelves[0].zone = "middle";
  assert.equal(analyze(x).placements[0].outsidePreference, 0);
  x.shelves[0].width = 20.0000000001;
  assert.throws(() => analyze(x), /decimal/);
});
test("A rescue can help one resident but cost another visits, without repeating a shared move", () => {
  const x = structuredClone(example);
  x.shelves[0].width = 20;
  x.shelves[1].width = x.supplies[0].width = 10;
  x.supplies[1].width = 20;
  x.supplies.push({ item: "Tray", width: 20 });
  x.visits[1].uses = 6;
  x.visits[1].preferred = "high";
  const { rescues, accessChanges } = analyze(x);
  assert.equal(rescues.length, 2);
  assert.equal(rescues[0].knownOutsideChange, 1);
  assert.deepEqual(
    accessChanges.map((r) => [r.item, r.person, r.knownOutsideChange]),
    [
      ["Cereal bin", "Pat", 7],
      ["Cereal bin", "Jo", -6],
      ["Spare jug", "Jo", 0],
    ],
  );
});
