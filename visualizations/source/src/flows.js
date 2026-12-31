export const ARCS = [
  { u: "s", v: "a", w: 4, cap: 8, cost: 4 },
  { u: "s", v: "b", w: 2, cap: 12, cost: 2 },
  { u: "s", v: "c", w: 5, cap: 10, cost: 5 },
  { u: "a", v: "d", w: 3, cap: 6, cost: 3 },
  { u: "a", v: "e", w: 2, cap: 4, cost: 2 },
  { u: "b", v: "a", w: 1, cap: 4, cost: 1 },
  { u: "b", v: "e", w: 4, cap: 8, cost: 4 },
  { u: "b", v: "f", w: 6, cap: 6, cost: 6 },
  { u: "c", v: "f", w: 3, cap: 10, cost: 3 },
  { u: "d", v: "t", w: 4, cap: 6, cost: 4 },
  { u: "d", v: "e", w: 1, cap: 3, cost: 1 },
  { u: "e", v: "t", w: 2, cap: 9, cost: 2 },
  { u: "e", v: "f", w: 1, cap: 2, cost: 1 },
  { u: "f", v: "t", w: 5, cap: 8, cost: 5 },
];

export const SHORTEST_PATH = ["s", "b", "a", "e", "t"];
const key = (u, v) => u + "->" + v;
export function plan(paths) {
  const arcFlow = {},
    balance = {};
  for (const [path, q] of paths)
    for (let i = 1; i < path.length; i++) {
      const k = key(path[i - 1], path[i]);
      arcFlow[k] = (arcFlow[k] || 0) + q;
    }
  let totalCost = 0;
  for (const { u, v, cap, cost } of ARCS) {
    const q = arcFlow[key(u, v)] || 0;
    if (q > cap) throw Error("Capacity exceeded");
    balance[u] = (balance[u] || 0) - q;
    balance[v] = (balance[v] || 0) + q;
    totalCost += q * cost;
  }
  if (Object.keys(balance).some((v) => v !== "s" && v !== "t" && balance[v]))
    throw Error("Flow imbalance");
  return { arcFlow, balance, totalCost, value: balance.t };
}
export const SHORTEST_LEN = plan([[SHORTEST_PATH, 1]]).totalCost;
export const MAX_FLOW = plan([
  ["sadt", 6],
  ["saet", 2],
  ["sbet", 7],
  ["scft", 8],
]);
export const MIN_COST_FLOW = plan([
  ["sbaet", 4],
  ["sbet", 5],
  ["sadt", 3],
]);
export const pythonArcs =
  "ARCS = [\n" +
  ARCS.map(
    ({ u, v, w, cap, cost }) =>
      '    ("' + u + '","' + v + '",' + w + "," + cap + "," + cost + "),",
  ).join("\n") +
  "\n]\n";
