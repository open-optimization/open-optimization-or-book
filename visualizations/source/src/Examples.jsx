import React, { useState } from "react";
import { jobs } from "./models";
import { fmt } from "./Explorers";

export function Workshop() {
  const [edge, setEdge] = useState(false),
    [z, set] = useState(300);
  const a = edge ? 2 : 8,
    b = edge ? 1 : 6,
    cap = edge ? 35 : 32,
    opt = edge ? 80 : 360;
  const X = (x) => 50 + 12 * x,
    Y = (y) => 340 - 9 * y;
  const pts = [
    [0, 0],
    [cap, 0],
    [cap, 80 - 2 * cap],
    [30, 20],
    [0, 30],
  ];
  return (
    <div className="split">
      <div className="board">
        <svg
          viewBox="0 0 550 400"
          role="img"
          aria-label={`Furniture feasible region. Profit line at ${z}.`}
        >
          <clipPath id="frame">
            <rect x="50" y="15" width="480" height="325" />
          </clipPath>
          {[0, 10, 20, 30, 40].map((v) => (
            <g key={v}>
              <path d={`M${X(v)} 15V340`} stroke="#dae3e3" />
              <text x={X(v)} y="363" textAnchor="middle">
                {v}
              </text>
              {v <= 30 && (
                <>
                  <text x="40" y={Y(v) + 4} textAnchor="end">
                    {v}
                  </text>
                  <path d={`M50 ${Y(v)}H530`} stroke="#dae3e3" />
                </>
              )}
            </g>
          ))}
          <polygon
            points={pts.map(([x, y]) => [X(x), Y(y)].join(",")).join(" ")}
            stroke="#00756e"
            strokeWidth="3"
            fill="#ceedeb"
          />
          <path
            d={`M50 ${Y(z / b)} L530 ${Y((z - 40 * a) / b)}`}
            stroke="#bf4c1b"
            strokeWidth="4"
            clipPath="url(#frame)"
            strokeDasharray="10 4"
          />
          {pts.map(([x, y]) => (
            <circle key={[x, y]} cx={X(x)} cy={Y(y)} r="6" fill="#183455" />
          ))}
          <text x="48" y="30">
            Tables
          </text>
          <text x="280" y="390">
            Chairs
          </text>
        </svg>
      </div>
      <div className="board">
        <h3>Furniture workshop</h3>
        <div className="bar">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              aria-pressed={edge === v}
              onClick={() => {
                setEdge(v);
                set(v ? 60 : 300);
              }}
            >
              Example {v ? "6.3" : "6.1"}
            </button>
          ))}
        </div>
        <p>
          2x₁ + x₂ ≤ 80 · carpentry
          <br />
          x₁ + 3x₂ ≤ 90 · finishing
          <br />
          x₁ ≤ {cap} · chair demand
        </p>
        <label>
          Profit {a}x₁ + {b === 1 ? "" : b}x₂ = <b>{z}</b>
          <input
            type="range"
            value={z}
            min="0"
            max={opt + 25}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <button onClick={() => set(opt)}>Snap to optimum</button>
        <p className="guide" role="status">
          {z > opt
            ? "The line misses the feasible region. Lower the profit target."
            : z < opt
              ? "This target is attainable. Try a higher profit."
              : edge
                ? "Every point from (30, 20) to (35, 10) earns $80. The objective is parallel to the carpentry boundary."
                : "The last contact is (30, 20). Profit is $360."}
        </p>
      </div>
    </div>
  );
}
export function Printing() {
  const [x, setX] = useState(30),
    [y, setY] = useState(20);
  const valid = x <= 45 && x + y <= 60 && 2 * x + 3 * y <= 150;
  return (
    <section className="lab">
      <h1>What should the shop print?</h1>
      <p>
        Example 2.1 · Shirts sell for $15 and cost $5. Bags sell for $12 and
        cost $4. Write the profit per item before moving the sliders.
      </p>
      <div className="split">
        <div className="board">
          <label>
            Shirts x₁ · {x}
            <input
              type="range"
              min="0"
              max="60"
              value={x}
              onChange={(e) => setX(+e.target.value)}
            />
          </label>
          <label>
            Tote bags x₂ · {y}
            <input
              type="range"
              min="0"
              max="60"
              value={y}
              onChange={(e) => setY(+e.target.value)}
            />
          </label>
          <output className="big">${10 * x + 8 * y}</output>
          <p>10x₁ + 8x₂ · {valid ? "Feasible plan" : "Infeasible plan"}</p>
        </div>
        <div className="board">
          {[
            ["Press hours · 2x₁ + 3x₂", 2 * x + 3 * y, 150],
            ["Packaging hours · x₁ + x₂", x + y, 60],
            ["Shirt demand · x₁", x, 45],
          ].map(([name, q, v]) => (
            <div key={name}>
              <b>{name}</b> {q} / {v}{" "}
              {q > v ? " · over limit" : q === v ? " · binding" : ""}
              <meter aria-label={name} min="0" max={v} value={Math.min(v, q)} />
            </div>
          ))}
        </div>
      </div>
      <details>
        <summary>Check the best weekly plan</summary>
        <p>
          45 shirts and 15 bags earn $570. Profit equals 8(x₁ + x₂) + 2x₁, at
          most 8(60) + 2(45). This feasible plan meets that bound.
        </p>
        <button
          onClick={() => {
            setX(45);
            setY(15);
          }}
        >
          Load this plan
        </button>
      </details>
    </section>
  );
}
export function Mix() {
  const [hours, set] = useState(160),
    [show, reveal] = useState(false);
  const a = 60 - hours / 4,
    b = hours / 2 - 60;
  return (
    <section className="lab">
      <h1>Would you buy one more labor hour?</h1>
      <p>
        Section 4.2 · Set the labor budget. Predict the change in profit before
        revealing the result.
      </p>
      <div className="split">
        <pre className="board">{`import pulp as pl
m = pl.LpProblem("Mix", pl.LpMaximize)
x1 = pl.LpVariable("x1", 0)
x2 = pl.LpVariable("x2", 0)
m += 3*x1 + 2*x2
m += 10*x1 + 5*x2 <= 300, "Material"
m += 4*x1 + 4*x2 <= ${hours}, "Labor"
m += 2*x1 + 6*x2 <= 180, "Machine"
m.solve(pl.PULP_CBC_CMD(msg=False))
if m.status == pl.LpStatusOptimal:
    print(x1.value(), x2.value())
    print(pl.value(m.objective))`}</pre>
        <div className="board">
          <label>
            Labor hours · {hours}
            <input
              type="range"
              min="120"
              max="168"
              value={hours}
              onChange={(e) => {
                set(+e.target.value);
                reveal(false);
              }}
            />
          </label>
          <div className="bar">
            <button onClick={() => set(160)}>Reset to 160</button>
            <button disabled={hours === 168} onClick={() => set(hours + 1)}>
              +1 hour
            </button>
            <button onClick={() => reveal(!show)}>
              {show ? "Hide" : "Reveal"} solution
            </button>
          </div>
          {show && (
            <div role="status">
              <b className="big">${fmt(3 * a + 2 * b)}</b>Make {a} and {b}{" "}
              units. Material and labor bind throughout this range. Their
              intersection gives x₁ = 60 − h/4 and x₂ = h/2 − 60. One hour from
              160 to 161 earns 25 cents. Decline the $1 offer.
            </div>
          )}
          <p>
            <a href="../python-labs/">Run the model in Lab 01</a>
          </p>
        </div>
      </div>
    </section>
  );
}
export function Gantt() {
  const [selected, pick] = useState(0),
    [time, seek] = useState(12);
  return (
    <section className="lab">
      <h1>When can the next operation start?</h1>
      <p>
        Example 15.15 · Follow a job through three machines. Colored blocks show
        the schedule up to the hour you select. Job and machine numbers begin at
        1.
      </p>
      <div className="bar">
        {jobs.map((ops, j) => (
          <button key={j} aria-pressed={selected === j} onClick={() => pick(j)}>
            Job {j + 1}
          </button>
        ))}
      </div>
      <div className="board">
        <svg
          viewBox="0 0 680 260"
          role="img"
          aria-label="Four-job schedule on three machines. Completion at hour 12."
        >
          {Array.from({ length: 13 }, (_, t) => (
            <g key={t}>
              <path d={`M${60 + t * 49} 35V226`} stroke="#dae4e6" />
              <text x={60 + t * 49} y="24" textAnchor="middle">
                {t}
              </text>
            </g>
          ))}
          {[1, 2, 3].map((m) => (
            <text key={m} x="14" y={12 + m * 62}>
              M{m}
            </text>
          ))}
          {jobs.flatMap((ops, j) =>
            ops.map(([m, s, d]) =>
              s >= time ? null : (
                <g key={j + "-" + m} opacity={j === selected ? 1 : 0.53}>
                  <rect
                    x={61 + s * 49}
                    y={m * 62 - 20}
                    height="52"
                    rx="5"
                    width={49 * Math.min(time - s, d) - 2}
                    fill={["#153655", "#00776e", "#a04315", "#554286"][j]}
                  />
                  <text
                    x={60 + 49 * (s + Math.min(time - s, d) / 2)}
                    y={m * 62 + 12}
                    fill="white"
                    textAnchor="middle"
                  >
                    J{j + 1}
                  </text>
                </g>
              ),
            ),
          )}
          <path
            d={`M${60 + 49 * time} 34V226`}
            stroke="#c14718"
            strokeWidth="3"
          />
        </svg>
        <label>
          Hour {time} of 12
          <input
            type="range"
            min="0"
            max="12"
            value={time}
            onChange={(e) => seek(+e.target.value)}
          />
        </label>
        <p>
          Job {selected + 1} ·{" "}
          {jobs[selected]
            .map(([m, s, d]) => `M${m} [${s}, ${s + d})`)
            .join(" → ")}
        </p>
      </div>
      <p className="guide">
        This four-job plan finishes in 12 hours. Example 15.16 uses different
        Duplo data. The extra CP-SAT example below has three jobs and uses
        zero-based indexing, so J0 is its first job.
      </p>
    </section>
  );
}

import { bakery, basisState, dot } from "./models";
export function BakeryPrices() {
  const [b, setB] = useState(bakery.b);
  const candidates = [];
  // Enumerate the ten possible bases and keep primal and dual feasible pairs.
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 4; j++)
      for (let k = j + 1; k < 5; k++) {
        const v = basisState([i, j, k], { ...bakery, b });
        if (v.rhs.every((x) => x >= -1e-8) && v.rc.every((x) => x <= 1e-8))
          candidates.push(v);
      }
  const v = candidates[0],
    plan = bakery.c.map((_, j) => v.rhs[v.basis.indexOf(j)] ?? 0);
  return (
    <section className="lab">
      <h1>What is one more unit worth?</h1>
      <p>
        Maximize 2x₁ + 3x₂ at the bakery. Change one supply and compare the
        value of the plan with the cost of its dual certificate.
      </p>
      <div className="split">
        <div className="board">
          {["Oven hours", "Flour", "Sugar"].map((name, i) => (
            <label key={name}>
              {name} · {b[i]} available · {fmt(b[i] - dot(bakery.A[i], plan))}{" "}
              unused
              <input
                type="range"
                min="1"
                max="30"
                value={b[i]}
                onChange={(e) =>
                  setB(b.map((x, j) => (i === j ? +e.target.value : x)))
                }
              />
            </label>
          ))}
          <button onClick={() => setB(bakery.b)}>Reset bakery</button>
        </div>
        <div className="board" aria-live="polite">
          <h3>
            Loaves {fmt(plan[0])} · Cakes {fmt(plan[1])}
          </h3>
          <p>Resource prices π = ({v.prices.map(fmt).join(", ")})</p>
          <p>
            Primal profit = {fmt(v.z)}
            <br />
            Dual cost bᵀπ = {fmt(dot(b, v.prices))}
          </p>
          <p className="guide">
            {candidates.length > 1
              ? "At this breakpoint more than one basis is optimal. Reduce or increase a supply by one and compare the two changes in profit."
              : "These prices hold while the basis stays optimal. A resource with slack has zero price. Check the slack separately when a price is zero."}
          </p>
        </div>
      </div>
    </section>
  );
}
