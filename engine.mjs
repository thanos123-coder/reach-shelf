function amount(value, field, low = 0, high = 1000000) {
  ensure(
    Number.isFinite(value) && value >= low && value <= high,
    field + " must be between " + low + " and " + high,
  );
  return value;
}
function unique(seen, code, field) {
  ensure(!seen.has(code), "Duplicate " + field + " " + code);
  seen.add(code);
}
function fixed(value, field, scale = 100) {
  amount(value, field);
  const rounded = Math.round(value * scale);
  ensure(rounded / scale === value, field + " has too many decimal places");
  return rounded;
}
function groupBy(input, select) {
  const groups = new Map();
  for (const row of input) {
    const k = select(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(row);
  }
  return groups;
}
function key(...fields) {
  return JSON.stringify(fields);
}
function cmp(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function parts(value, field, optional = false) {
  if (optional && value === "") return [];
  ensure(typeof value === "string" && value.length <= 2000, field + " needs a short pipe-separated list");
  const list = value.split("|").map((v) => label(v.trim(), field));
  ensure(new Set(list).size === list.length, "Duplicate entry in " + field);
  return list;
}
function whole(value, field, low = 0, high = 1000000) {
  ensure(
    Number.isSafeInteger(value) && value >= low && value <= high,
    field + " must be a whole number from " + low + " to " + high,
  );
  return value;
}
function indexBy(table, field, maximum = 500, minimum = 1) {
  rows(table, field, maximum, minimum);
  const map = new Map();
  for (const row of table) {
    const code = label(row[field], field);
    ensure(!map.has(code), "Duplicate " + field + " " + code);
    map.set(code, row);
  }
  return map;
}
function label(value, field) {
  ensure(
    typeof value === "string" && value.trim().length > 0 && value === value.trim() && value.length <= 150,
    field + " must be a nonblank code up to 150 characters without surrounding spaces",
  );
  return value;
}
function rows(table, name, maximum = 500, minimum = 1) {
  ensure(
    Array.isArray(table) && table.length >= minimum && table.length <= maximum,
    name + " needs " + minimum + " to " + maximum + " rows",
  );
}
function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
export const example = {
  shelves: [
    { shelf: "Mid", zone: "middle", width: 30 },
    { shelf: "Top", zone: "high", width: 15 },
  ],
  supplies: [
    { item: "Cereal bin", width: 20 },
    { item: "Spare jug", width: 15 },
  ],
  visits: [
    { item: "Cereal bin", person: "Pat", uses: 7, preferred: "middle" },
    { item: "Cereal bin", person: "Jo", uses: 7, preferred: "middle|low" },
    { item: "Spare jug", person: "Jo", uses: 1, preferred: "middle" },
  ],
};
export function analyze({ shelves, supplies, visits }) {
  indexBy(shelves, "shelf", 300, 0);
  const items = indexBy(supplies, "item", 500);
  rows(visits, "visits", 2000, 0);
  const capacity = shelves.map((s) => {
    label(s.zone, "zone");
    ensure(
      !s.zone.includes("|"),
      "Use one zone per shelf. Separate multiple zones with | only in preferred.",
    );
    const remaining = fixed(s.width, "shelf width", 1000);
    return { ...s, remaining };
  });
  const seen = new Set(),
    users = groupBy(
      visits.map((v) => {
        ensure(items.has(v.item), "Unknown item " + v.item);
        label(v.person, "person");
        whole(v.uses, "uses", 1);
        unique(seen, key(v.person, v.item), "person and item");
        return { ...v, zones: new Set(parts(v.preferred, "preferred")) };
      }),
      (v) => v.item,
    );
  const order = supplies
    .map((s) => {
      const people = users.get(s.item) || [],
        size = fixed(s.width, "item width", 1000);
      ensure(size > 0, "Item width must be positive");
      return { ...s, size, people, weekly: people.reduce((n, v) => n + v.uses, 0) };
    })
    .sort((a, b) => b.weekly - a.weekly || b.size - a.size || cmp(a.item, b.item));
  const placements = [],
    exceptions = [],
    assigned = [],
    stranded = [];
  const penalty = (people, zone) => people.reduce((n, v) => n + (v.zones.has(zone) ? 0 : v.uses), 0);
  for (const { item, size, people, weekly } of order) {
    const fits = capacity
      .filter((s) => s.remaining >= size)
      .map((s) => ({ s, cost: people.reduce((n, v) => n + (v.zones.has(s.zone) ? 0 : v.uses), 0) }));
    fits.sort((a, b) => a.cost - b.cost || a.s.remaining - b.s.remaining || cmp(a.s.shelf, b.s.shelf));
    if (!fits.length) {
      stranded.push({ item, size, people });
      exceptions.push({ item, person: "", shelf: "", weekly, reason: "No shelf has enough width" });
      continue;
    }
    const { s, cost } = fits[0];
    s.remaining -= size;
    assigned.push({ item, size, people, s, cost });
    placements.push({
      item,
      shelf: s.shelf,
      zone: s.zone,
      weekly,
      usageKnown: people.length > 0,
      outsidePreference: people.length ? cost : "Unknown",
      width: size / 1000,
    });
    if (!people.length)
      exceptions.push({ item, person: "", shelf: s.shelf, weekly, reason: "No usage recorded" });
    for (const v of people)
      if (!v.zones.has(s.zone))
        exceptions.push({
          item,
          person: v.person,
          shelf: s.shelf,
          weekly: v.uses,
          reason: "Outside preferred zones",
        });
  }
  const rescues = [],
    accessChanges = [];
  // A given resident always has the same best destination, even when
  // several unplaced items rely on it. Describe each move only once.
  const described = new Set();
  function describe(item, people, from, to) {
    if (described.has(item)) return;
    described.add(item);
    for (const v of people) {
      const before = from && !v.zones.has(from.zone) ? v.uses : 0,
        after = v.zones.has(to.zone) ? 0 : v.uses;
      accessChanges.push({
        item,
        person: v.person,
        fromShelf: from?.shelf ?? "",
        toShelf: to.shelf,
        weeklyUses: v.uses,
        previousOutside: from ? before : "Unplaced",
        proposedOutside: after,
        knownOutsideChange: after - before,
      });
    }
  }
  if (stranded.length) {
    // No earlier move is actually applied. Every candidate starts with the same shelf balances.
    const options = [];
    for (const resident of assigned) {
      let dest;
      for (const shelf of capacity) {
        if (shelf === resident.s || shelf.remaining < resident.size) continue;
        const cost = penalty(resident.people, shelf.zone);
        if (
          !dest ||
          cost < dest.cost ||
          (cost === dest.cost &&
            (shelf.remaining < dest.shelf.remaining ||
              (shelf.remaining === dest.shelf.remaining && shelf.shelf < dest.shelf.shelf)))
        )
          dest = { shelf, cost };
      }
      if (dest) options.push({ resident, dest });
    }
    for (const supply of stranded) {
      let best;
      for (const { resident, dest } of options) {
        const left = resident.s.remaining + resident.size - supply.size;
        if (left < 0) continue;
        const change = dest.cost - resident.cost + penalty(supply.people, resident.s.zone);
        const unknown = Number(!resident.people.length) + Number(!supply.people.length);
        if (
          !best ||
          unknown < best.unknown ||
          (unknown === best.unknown &&
            (change < best.change || (change === best.change && resident.item < best.resident.item)))
        )
          best = { resident, dest, left, change, unknown };
      }
      if (best) {
        describe(best.resident.item, best.resident.people, best.resident.s, best.dest.shelf);
        describe(supply.item, supply.people, null, best.resident.s);
      }
      rescues.push({
        unplaced: supply.item,
        status: !best ? "No one-move fit" : best.unknown ? "Check missing usage" : "One move fits",
        placeOn: best?.resident.s.shelf ?? "",
        moveItem: best?.resident.item ?? "",
        moveTo: best?.dest.shelf.shelf ?? "",
        knownOutsideChange: best?.change ?? "",
        unknownItems: best?.unknown ?? "",
        freeAfterPlacementCm: best ? best.left / 1000 : "",
        freeAfterMoveCm: best ? (best.dest.shelf.remaining - best.resident.size) / 1000 : "",
      });
    }
  }
  return {
    placements,
    shelvesLeft: capacity.map((s) => ({ shelf: s.shelf, freeCm: s.remaining / 1000 })),
    exceptions,
    rescues,
    accessChanges,
  };
}
