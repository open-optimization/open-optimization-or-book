// Pure models shared by the teaching views and regression tests.
export const bakery = {
  key: "bakery",
  name: "Small bakery · §9.1.1",
  blurb:
    "x₁ = x counts loaves, x₂ = y counts cakes. The rows track oven hours, flour and sugar. Which resource will have slack?",
  c: [2, 3],
  A: [
    [1, 1],
    [2, 1],
    [1, 2],
  ],
  b: [9, 16, 14],
};
export const optimalRow = (T, m) => T[m].slice(0, -1).every((v) => v >= -1e-9);
export function tied(ratios, i, k) {
  return (
    k >= 0 &&
    ratios[i]?.ok &&
    Math.abs(ratios[i].ratio - ratios[k].ratio) < 1e-9
  );
}
export const dot = (u, v) => u.reduce((sum, a, i) => sum + a * v[i], 0);
export const transpose = (M) => M[0].map((_, j) => M.map((row) => row[j]));
export const multiply = (A, B) =>
  A.map((row) => transpose(B).map((col) => dot(row, col)));
function inverse(M) {
  const n = M.length,
    rows = M.map((r, i) => [...r, ...M.map((_, j) => +(i === j))]);
  for (let j = 0; j < n; j++) {
    const k = rows.findIndex((r, i) => i >= j && Math.abs(r[j]) > 1e-10);
    if (k < 0) throw Error("Singular basis");
    [rows[j], rows[k]] = [rows[k], rows[j]];
    const p = rows[j][j];
    rows[j] = rows[j].map((v) => v / p);
    rows.forEach((row, i) => {
      if (i !== j) rows[i] = row.map((v, k) => v - row[j] * rows[j][k]);
    });
  }
  return rows.map((r) => r.slice(n));
}
export function basisState(basis, model = bakery) {
  const { A, b, c } = model;
  const full = A.map((r, i) => [...r, ...b.map((_, j) => +(i === j))]);
  const cost = [...c, ...b.map(() => 0)];
  const B = full.map((r) => basis.map((j) => r[j])),
    inv = inverse(B);
  const rows = multiply(inv, full),
    rhs = inv.map((r) => dot(r, b));
  const prices = multiply([basis.map((j) => cost[j])], inv)[0];
  const rc = cost.map(
    (v, j) =>
      v -
      dot(
        prices,
        full.map((r) => r[j]),
      ),
  );
  return { full, B, inv, rows, rhs, prices, rc, z: dot(prices, b), basis };
}
// Maximize profit subject to the additional machine-hour cap in Exercise 4.6.
export function frontier(cap) {
  const lines = [
    [1, 0, 0],
    [0, 1, 0],
    [10, 5, 300],
    [4, 4, 160],
    [2, 6, 180],
    [2, 6, cap],
  ];
  const points = [];
  for (const [a, b, h] of lines)
    for (const [c, d, k] of lines) {
      const det = a * d - b * c;
      if (!det) continue;
      const x = (h * d - b * k) / det,
        y = (a * k - c * h) / det;
      if (
        x >= 0 &&
        y >= 0 &&
        lines.slice(2).every(([u, v, r]) => u * x + v * y <= r + 1e-8)
      )
        points.push({ x, y, profit: 3 * x + 2 * y, hours: 2 * x + 6 * y });
    }
  return points.sort((a, b) => b.profit - a.profit || a.hours - b.hours)[0];
}
export const vertices = ["A", "B", "C", "E", "F", "G"];
export const edges =
  "AB11 AC33 AE14 AF41 AG15 BC25 BE43 BF23 BG13 CE17 CF37 CG36 EF16 EG45 FG19"
    .split(" ")
    .map((s) => ({ a: s[0], b: s[1], id: s.slice(0, 2), w: +s.slice(2) }));
export function graphTrace(method, start, graph = edges) {
  const dist = Object.fromEntries(
    vertices.map((v) => [v, v === start ? 0 : Infinity]),
  );
  const seen = new Set(),
    parent = {},
    chosen = [],
    trace = [];
  function record(note, edge) {
    if (edge) chosen.push(edge);
    trace.push({
      note,
      chosen: [...chosen],
      dist: { ...dist },
      seen: [...seen],
      parent: { ...parent },
    });
  }
  if (method === "Kruskal") {
    const group = Object.fromEntries(vertices.map((v) => [v, v]));
    for (const e of [...graph].sort(
      (a, b) => a.w - b.w || a.id.localeCompare(b.id),
    )) {
      if (group[e.a] === group[e.b])
        record(`Skip ${e.id}. Its endpoints are already connected.`);
      else {
        const old = group[e.b];
        for (const v of vertices) if (group[v] === old) group[v] = group[e.a];
        seen.add(e.a);
        seen.add(e.b);
        record(`Accept ${e.id} (${e.w}). It joins two components.`, e);
      }
      if (chosen.length === vertices.length - 1) break;
    }
  } else {
    const path = method === "Dijkstra";
    while (seen.size < vertices.length) {
      const u = vertices
        .filter((v) => !seen.has(v))
        .sort((a, b) => dist[a] - dist[b])[0];
      if (!isFinite(dist[u])) break;
      seen.add(u);
      for (const e of graph) {
        const v = e.a === u ? e.b : e.b === u ? e.a : null;
        if (!v || seen.has(v)) continue;
        const score = (path ? dist[u] : 0) + e.w;
        if (score < dist[v]) {
          dist[v] = score;
          parent[v] = e;
        }
      }
      record(
        u === start
          ? `Start at ${u}. Review its neighbors.`
          : path
            ? `Settle ${u} at distance ${dist[u]} from ${start} via ${parent[u].id}.`
            : `Add ${u} via ${parent[u].id}, a cheapest crossing edge (${dist[u]}).`,
        parent[u],
      );
    }
  }
  return trace;
}
export const jobs = [
  [
    [1, 2, 3],
    [2, 5, 2],
    [3, 7, 4],
  ],
  [
    [2, 0, 2],
    [1, 6, 4],
    [3, 11, 1],
  ],
  [
    [3, 0, 3],
    [1, 5, 1],
    [2, 7, 3],
  ],
  [
    [1, 0, 2],
    [3, 3, 3],
    [2, 10, 2],
  ],
];
