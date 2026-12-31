import test from "node:test";
import assert from "node:assert/strict";
import {
  basisState,
  bakery,
  multiply,
  optimalRow,
  tied,
  dot,
  graphTrace,
  frontier,
  jobs,
  edges,
  vertices,
} from "../src/models.js";
import { ARCS, MAX_FLOW, MIN_COST_FLOW, SHORTEST_LEN } from "../src/flows.js";
import { catalog, pdf } from "../src/catalog.js";
const close = (x, y) =>
  assert.ok(Math.abs(x - y) < 1e-7, `${x} differs from ${y}`);
test("All improving columns count, including nonbasic slacks", () => {
  assert.equal(optimalRow([[0, 0, 0, 4, -2, 1, 95]], 0), false);
  assert.equal(optimalRow([[0, 2, 0, -4, 0, 1, 105]], 0), false);
  assert.equal(optimalRow([[4, 2, 0, 0, 0, 1, 125]], 0), true);
  const ratios = [4, 5, 4].map((ratio) => ({ ratio, ok: true }));
  assert(tied(ratios, 2, 0));
  assert(!tied(ratios, 1, 0));
});
test("Every improving bakery path remains feasible and reaches the same certificate", () => {
  function walk(basis, previous) {
    const { rows, rhs, B, inv, rc, prices, z } = basisState(basis);
    assert(z > previous);
    multiply(B, inv).forEach((r, i) =>
      r.forEach((v, j) => close(v, +(i === j))),
    );
    assert(rhs.every((x) => x >= 0));
    if (rc.every((v) => v <= 1e-9)) {
      close(z, 23);
      close(rhs[basis.indexOf(3)], 3);
      prices.forEach((p, i) => close(p, [1, 0, 1][i]));
      return;
    }
    rc.forEach((v, j) => {
      if (v <= 1e-9) return;
      const ratios = rows.map((row, i) =>
        row[j] > 0 ? rhs[i] / row[j] : Infinity,
      );
      const i = ratios.indexOf(Math.min(...ratios));
      walk(
        basis.map((k, l) => (l === i ? j : k)),
        z,
      );
    });
  }
  walk([2, 3, 4], -1);
});
test("Machine cap sweep agrees with the three analytic profit bounds", () => {
  for (let cap = 0; cap <= 180; cap++) {
    const { x, y, profit, hours } = frontier(cap);
    close(profit, Math.min(1.5 * cap, 84 + cap / 10, 100));
    assert(
      x >= 0 &&
        y >= 0 &&
        hours <= cap + 1e-9 &&
        10 * x + 5 * y <= 300.00001 &&
        x + y <= 40.00001,
    );
  }
});
test("Lab 06 paths satisfy every edge inequality and both tree algorithms cost 71", () => {
  for (const v of vertices) {
    const frame = graphTrace("Dijkstra", v).at(-1);
    assert.equal(frame.chosen.length, 5);
    for (const e of edges)
      assert(Math.abs(frame.dist[e.a] - frame.dist[e.b]) <= e.w);
    if (v === "B") assert.equal(frame.dist.F, 23);
    for (const alg of ["Prim", "Kruskal"]) {
      const { chosen, seen } = graphTrace(alg, v).at(-1);
      assert.equal(seen.length, 6);
      assert.equal(chosen.length, 5);
      assert.equal(
        chosen.reduce((s, e) => s + e.w, 0),
        71,
      );
    }
  }
});
test("Flow feasibility, cut and minimum-cost certificates", () => {
  assert.equal(SHORTEST_LEN, 7);
  for (const solution of [MAX_FLOW, MIN_COST_FLOW]) {
    for (const [node, net] of Object.entries(solution.balance))
      assert.equal(
        net,
        node === "s" ? -solution.value : node === "t" ? solution.value : 0,
      );
  }
  assert.equal(MAX_FLOW.value, 23);
  assert.equal(
    MAX_FLOW.value,
    ARCS.filter((e) => e.v === "t").reduce((s, e) => s + e.cap, 0),
  );
  assert.equal(MIN_COST_FLOW.value, 12);
  assert.equal(MIN_COST_FLOW.totalCost, 101);
  // An improving residual cycle would contradict these nonnegative reduced costs.
  const d = { s: 0, a: 4, b: 2, c: 5, d: 7, e: 6, f: 7, t: 11 };
  for (const { u, v, cost, cap } of ARCS) {
    const q = MIN_COST_FLOW.arcFlow[u + "->" + v] || 0;
    const r = cost + d[u] - d[v];
    if (q < cap) assert(r >= 0);
    if (q > 0) assert(r <= 0);
  }
});
test("Example 15.15 respects machine order, duration, non-overlap and makespan", () => {
  const P = [
    [3, 2, 4],
    [4, 2, 1],
    [1, 3, 3],
    [2, 2, 3],
  ];
  const route = ["123", "213", "312", "132"];
  jobs.forEach((ops, j) => {
    assert.equal(ops.map((o) => o[0]).join(""), route[j]);
    ops.forEach(([m, s, d], i) => {
      assert.equal(d, P[j][m - 1]);
      if (i) assert(s >= ops[i - 1][1] + ops[i - 1][2]);
    });
  });
  for (const m of [1, 2, 3]) {
    let end = 0;
    for (const [, s, d] of jobs
      .flat()
      .filter((o) => o[0] === m)
      .sort((a, b) => a[1] - b[1])) {
      assert(s >= end);
      end = s + d;
    }
  }
  assert.equal(Math.max(...jobs.flat().map(([, s, d]) => s + d)), 12);
});
test("Book references and stable routes", () => {
  assert.equal(new Set(catalog.map((d) => d.id)).size, 19);
  assert(catalog.every((d) => d.page > 0 && Number(pdf(d.page).split("#page=")[1]) <= 554));
});
