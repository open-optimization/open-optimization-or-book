import React, { useState } from "react";
import { basisState, frontier, vertices, edges, graphTrace } from "./models";

export const fmt = (x) =>
  Math.abs(x) < 1e-8 ? "0" : Number(x.toFixed(3)).toString();
const names = ["x₁", "x₂", "s₁", "s₂", "s₃"];
function Matrix({ title, rows, cols = [], labels = [], mark = [] }) {
  return (
    <div className="matrix">
      <h3>{title}</h3>
      <div className="scroll">
        <table aria-label={title}>
          {cols.length > 0 && (
            <thead>
              <tr>
                {labels.length > 0 && <th />}
                {cols.map((n, j) => (
                  <th className={mark.includes(j) ? "marked" : ""} key={j}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {labels.length > 0 && <th>{labels[i]}</th>}
                {r.map((x, j) => (
                  <td className={mark.includes(j) ? "marked" : ""} key={j}>
                    {fmt(x)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export function BasisExplorer() {
  const [history, set] = useState([[2, 3, 4]]);
  const [enter, pick] = useState(null);
  const basis = history.at(-1);
  const { full, B, inv, rows, rhs, prices, rc, z } = basisState(basis);
  const labels = basis.map((j) => names[j]),
    free = names.map((_, j) => j).filter((j) => !basis.includes(j));
  const ratios = rows.map((row, i) =>
    enter !== null && row[enter] > 1e-9 ? rhs[i] / row[enter] : Infinity,
  );
  const limit = Math.min(...ratios);
  const done = rc.every((v) => v <= 1e-9);
  const terms = (r) =>
    free
      .filter((j) => Math.abs(r[j]) > 1e-9)
      .map(
        (j) =>
          ` ${r[j] < 0 ? "−" : "+"} ${Math.abs(r[j]) === 1 ? "" : fmt(Math.abs(r[j]))}${names[j]}`,
      )
      .join("");
  function move(h) {
    set(h);
    pick(null);
  }
  return (
    <div className="lab">
      <h1>One pivot, three views</h1>
      <p>
        Loaves x₁ earn $2 and cakes x₂ earn $3. Each column of A describes how a
        variable enters the oven, flour and sugar equations. Follow the
        highlighted basis through the matrices and both forms of simplex.
      </p>
      <div className="bar">
        <b>
          Pivot {history.length - 1} · z = {fmt(z)}
        </b>
        <button
          disabled={history.length === 1}
          onClick={() => move(history.slice(0, -1))}
        >
          Undo
        </button>
        <button onClick={() => move([[2, 3, 4]])}>Reset</button>
      </div>
      <div className="cards">
        <Matrix
          title="A · including slacks"
          rows={full}
          cols={names}
          mark={basis}
        />
        <Matrix title="B · ordered basis" rows={B} cols={labels} />
        <Matrix title="B⁻¹ · row operations" rows={inv} />
        <Matrix
          title="B⁻¹b · basic values"
          labels={labels}
          rows={rhs.map((v) => [v])}
        />
      </div>
      <div className="split">
        <div className="board">
          <h3>Dictionary · Chapter 8</h3>
          <p className="eq">
            z = {fmt(z)}
            {terms(rc)}
          </p>
          {rows.map((r, i) => (
            <p key={i} className="eq">
              {labels[i]} = {fmt(rhs[i])}
              {terms(r.map((v) => -v))}
            </p>
          ))}
        </div>
        <Matrix
          title="Tableau · Chapter 10"
          labels={["z", ...labels]}
          cols={[...names, "RHS"]}
          rows={[
            [...rc.map((v) => -v), z],
            ...rows.map((r, i) => [...r, rhs[i]]),
          ]}
          mark={[enter]}
        />
      </div>
      <p className="guide">
        The tableau body is B⁻¹A. Moving terms across the equals sign flips
        their signs. A positive dictionary reduced cost appears as a negative
        z-row entry.
      </p>
      {done ? (
        <div className="board" role="status">
          <h3>Optimal · profit ${fmt(z)}</h3>Prices for oven time, flour and
          sugar are {prices.map(fmt).join(", ")}. Which resource is left over?{" "}
          <a href="#sensitivity-walkthrough">Check the ranges →</a>
        </div>
      ) : (
        <>
          <h3>1 · Choose an improving variable</h3>
          <div className="bar">
            {free.map((j) => (
              <button
                disabled={rc[j] <= 1e-9}
                key={j}
                aria-pressed={j === enter}
                onClick={() => pick(j)}
              >
                {names[j]} · reduced cost {fmt(rc[j])}
              </button>
            ))}
          </div>
          {enter !== null && (
            <>
              <h3>2 · Which basic variable reaches zero first?</h3>
              <div className="bar">
                {ratios.map((v, i) => (
                  <button
                    key={i}
                    disabled={!isFinite(v) || v > limit + 1e-9}
                    onClick={() =>
                      move([
                        ...history,
                        basis.map((j, k) => (k === i ? enter : j)),
                      ])
                    }
                  >
                    {labels[i]} ·{" "}
                    {isFinite(v)
                      ? `${fmt(rhs[i])} / ${fmt(rows[i][enter])} = ${fmt(v)}`
                      : "no limit"}
                  </button>
                ))}
              </div>
              <p>
                Each unit adds {fmt(rc[enter])} to profit. Predict z after a
                step of {fmt(limit)} before clicking the leaving row.
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
const orange = "#b94b22",
  teal = "#08766c",
  navy = "#153453";
export function Pareto() {
  const [cap, set] = useState(90);
  const p = frontier(cap);
  const X = (h) => 54 + h * 2.8,
    Y = (z) => 302 - z * 2.6;
  return (
    <div className="lab">
      <h1>How much machine time is worth buying?</h1>
      <p>
        Exercise 4.6 · Maximize 3x₁ + 2x₂ under the original material and labor
        limits, but cap machine time 2x₁ + 6x₂ at ε hours. A smaller cap favors
        lower machine use. When does more time stop helping?
      </p>
      <div className="split">
        <div className="board">
          <h3>Efficient plans · higher and further left is better</h3>
          <svg
            viewBox="0 0 600 355"
            role="img"
            aria-label={`Profit ${fmt(p.profit)} at ${fmt(p.hours)} machine hours`}
          >
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <path d={`M54 ${Y(v)}H560`} stroke="#d6e1e3" />
                <text x="44" y={Y(v) + 5} textAnchor="end">
                  ${v}
                </text>
              </g>
            ))}
            {[0, 30, 60, 90, 120, 150, 180].map((v) => (
              <text key={v} x={X(v)} y="322" textAnchor="middle">
                {v}
              </text>
            ))}
            <text x="300" y="349" textAnchor="middle">
              Machine hours used
            </text>
            <text x="12" y="20">
              Profit
            </text>
            <polyline
              points={[0, 60, 160]
                .map((h) => `${X(h)},${Y(frontier(h).profit)}`)
                .join(" ")}
              fill="none"
              stroke={teal}
              strokeWidth="5"
            />
            <path
              d={`M${X(cap)} 26V302`}
              stroke={navy}
              strokeDasharray="5 5"
              strokeWidth="2"
            />
            <circle
              cx={X(p.hours)}
              cy={Y(p.profit)}
              r="9"
              fill={orange}
              stroke="white"
              strokeWidth="2"
            />
          </svg>
          <p>
            Teal curve · efficient plans &nbsp; / &nbsp; Dashed line · budget
            &nbsp; / &nbsp; Dot · chosen plan
          </p>
        </div>
        <div className="board">
          <label>
            Machine budget ε <b>{cap} hours</b>
            <input
              type="range"
              min="0"
              max="180"
              value={cap}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <div className="bar">
            {[60, 90, 120, 150, 180].map((v) => (
              <button key={v} aria-pressed={cap === v} onClick={() => set(v)}>
                {v}
              </button>
            ))}
          </div>
          <output aria-live="polite" className="big">
            ${fmt(p.profit)}
          </output>
          <p>
            Make {fmt(p.x)} units of product 1 and {fmt(p.y)} of product 2.
          </p>
          <p>
            Material {fmt(10 * p.x + 5 * p.y)} / 300 kg
            <br />
            Labor {fmt(4 * p.x + 4 * p.y)} / 160 h<br />
            Machine {fmt(p.hours)} / {cap} h
          </p>
          <p className="guide">
            {cap >= 160
              ? "Both material and labor bind. Additional machine time goes unused."
              : `One more hour raises profit by $${fmt(frontier(cap + 1).profit - p.profit)}.`}
          </p>
        </div>
      </div>
      <details>
        <summary>Compare the five exercise budgets</summary>
        <Matrix
          title="Efficient production plans"
          cols={["Cap", "x₁", "x₂", "Hours used", "Profit"]}
          rows={[60, 90, 120, 150, 180].map((v) => {
            const r = frontier(v);
            return [v, r.x, r.y, r.hours, r.profit];
          })}
        />
      </details>
    </div>
  );
}
const pos = {
  A: [82, 130],
  B: [275, 52],
  G: [480, 130],
  F: [480, 320],
  E: [275, 398],
  C: [82, 320],
};
export function GraphLab() {
  const [method, choose] = useState("Dijkstra"),
    [start, root] = useState("B"),
    [step, set] = useState(0);
  const [all, show] = useState(false);
  const path = method === "Dijkstra",
    kr = method === "Kruskal";
  const trace = graphTrace(method, start),
    frame = trace[step],
    last = step === trace.length - 1;
  const view = edges.filter(
    (e) =>
      all ||
      frame.chosen.includes(e) ||
      (!kr && (e.a === start || e.b === start)),
  );
  return (
    <div className="lab">
      <h1>Shortest paths or a spanning tree?</h1>
      <p>
        Exercises 14.1–14.2 · Use the same six sites and 15 links as Lab 06.
        Should a planner minimize each trip from a depot or the total cost of
        building a network?
      </p>
      <div className="bar">
        {["Dijkstra", "Prim", "Kruskal"].map((m) => (
          <button
            key={m}
            aria-pressed={method === m}
            onClick={() => {
              choose(m);
              set(0);
            }}
          >
            {m}
          </button>
        ))}
        {!kr && (
          <label>
            Start{" "}
            <select
              value={start}
              onChange={(e) => {
                root(e.target.value);
                set(0);
              }}
            >
              {vertices.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => show(e.target.checked)}
          />{" "}
          All links
        </label>
      </div>
      <div className="split">
        <div className="board">
          <svg viewBox="0 0 555 450" role="img" aria-label={frame.note}>
            {[...view]
              .sort(
                (a, b) =>
                  Number(frame.chosen.includes(a)) -
                  Number(frame.chosen.includes(b)),
              )
              .map((e) => (
                <line
                  key={e.id}
                  x1={pos[e.a][0]}
                  y1={pos[e.a][1]}
                  x2={pos[e.b][0]}
                  y2={pos[e.b][1]}
                  stroke={frame.chosen.includes(e) ? teal : "#b6c9d2"}
                  strokeWidth={frame.chosen.includes(e) ? 6 : 2}
                />
              ))}
            {view.map((e) => {
              const a = pos[e.a],
                b = pos[e.b],
                t = 0.24;
              return (
                <text
                  key={e.id}
                  x={a[0] * (1 - t) + b[0] * t}
                  y={a[1] * (1 - t) + b[1] * t + 6}
                  textAnchor="middle"
                  stroke="white"
                  strokeWidth="7"
                  paintOrder="stroke"
                  fontSize="18"
                >
                  {e.w}
                </text>
              );
            })}
            {vertices.map((v) => (
              <g key={v} transform={`translate(${pos[v]})`}>
                <circle
                  r="23"
                  fill={frame.seen.includes(v) ? navy : "white"}
                  stroke={navy}
                  strokeWidth="2"
                />
                <text
                  textAnchor="middle"
                  y="7"
                  fontSize="21"
                  fill={frame.seen.includes(v) ? "white" : navy}
                >
                  {v}
                </text>
              </g>
            ))}
          </svg>
          <p>
            Heavy lines are selected edges. Thin lines show{" "}
            {all
              ? "remaining links"
              : kr
                ? "no candidates in this view"
                : "other links from the start"}
            .
          </p>
        </div>
        <section className="board">
          <h3>
            {method} · Step {step + 1} of {trace.length}
          </h3>
          <p>
            {path
              ? "Choose the smallest total distance from the start."
              : kr
                ? "Scan edges by weight, skipping cycles."
                : "Choose the cheapest link that extends the tree."}
          </p>
          <p role="status" className="guide">
            {frame.note}
          </p>
          <div className="bar">
            <button disabled={!step} onClick={() => set(step - 1)}>
              Back
            </button>
            <button disabled={last} onClick={() => set(step + 1)}>
              Next
            </button>
            <button onClick={() => set(last ? 0 : trace.length - 1)}>
              {last ? "Restart" : "Finish"}
            </button>
          </div>
          {kr ? (
            <p>Accepted links in order</p>
          ) : (
            <>
              <h3>{path ? "Tentative distance" : "Cheapest connection"}</h3>
              <p>
                {vertices
                  .map(
                    (v) =>
                      `${v} ${isFinite(frame.dist[v]) ? frame.dist[v] : "∞"}${frame.seen.includes(v) ? " ✓" : ""}`,
                  )
                  .join(" · ")}
              </p>
            </>
          )}
          <b>{frame.chosen.map((e) => e.id).join(" · ") || "No links yet"}</b>
          <p>
            Selected edges cost {frame.chosen.reduce((s, e) => s + e.w, 0)}.
          </p>
          {last && (
            <p>
              Compare B to F. The direct edge costs 23. The minimum spanning
              tree takes B–A–E–F for 41, but connects all sites for 71.
            </p>
          )}
        </section>
      </div>
      <details>
        <summary>Check every edge weight</summary>
        <p>{edges.map((e) => e.id + " " + e.w).join(" · ")}</p>
      </details>
    </div>
  );
}
