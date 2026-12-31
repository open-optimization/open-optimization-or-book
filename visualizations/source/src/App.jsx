import React, { useEffect, useState } from "react";
import ModelingIntroduction from "../modeling_introduction.jsx";
import ExcelSolverDemo from "../excel_solver_demo.jsx";
import NetworkFlowDemo from "../network_flow_demo.jsx";
import ObjectiveSliderDemo from "../objective_slider_demo.jsx";
import SimplexDictionaryDemo from "../simplex_dictionary_demo.jsx";
import TwoPhaseSimplexDemo from "../two_phase_simplex_demo.jsx";
import SimplexTableauDemo from "../simplex_tableau_demo.jsx";
import TableauPivoterDemo from "../tableau_pivoter_demo.jsx";
import SensitivityWalkthroughDemo from "../sensitivity_walkthrough_demo.jsx";
import DualitySensitivityDemo from "../duality_sensitivity_demo.jsx";
import DualConstructionDemo from "../dual_construction_demo.jsx";
import LpSolversDemo from "../lp_solvers_demo.jsx";
import BranchBoundDemo from "../branch_bound_demo.jsx";
import GanttDemo from "../gantt_demo.jsx";
import DualSimplexDemo from "../dual_simplex_demo.jsx";
import QuizDemo from "../quiz_demo.jsx";
import { Printing, Mix, Gantt, BakeryPrices } from "./Examples";
import { BasisExplorer, Pareto, GraphLab } from "./Explorers";
import { catalog, groups, pdf } from "./catalog";
import {
  ArrowUpRight,
  LibraryBig,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
const views = {
  "modeling-intro": Printing,
  "excel-solver": ExcelSolverDemo,
  "lp-solvers": Mix,
  "network-flow": NetworkFlowDemo,
  "objective-slider": ObjectiveSliderDemo,
  "simplex-dictionary": SimplexDictionaryDemo,
  "two-phase-simplex": TwoPhaseSimplexDemo,
  "matrix-explorer": BasisExplorer,
  "simplex-tableau": SimplexTableauDemo,
  "tableau-pivoter": TableauPivoterDemo,
  "sensitivity-walkthrough": SensitivityWalkthroughDemo,
  "duality-sensitivity": BakeryPrices,
  "dual-construction": DualConstructionDemo,
  "pareto-frontier": Pareto,
  "graph-algorithms": GraphLab,
  "gantt-jobshop": Gantt,
  "branch-bound": BranchBoundDemo,
  "dual-simplex": DualSimplexDemo,
  "concept-quiz": QuizDemo,
};
const extras = {
  "modeling-intro": [
    "Practice · Sam’s Bakery and model building",
    ModelingIntroduction,
  ],
  "lp-solvers": ["Compare four modeling languages", LpSolversDemo],
  "duality-sensitivity": ["Practice · Wood and labor", DualitySensitivityDemo],
  "gantt-jobshop": ["Practice · Three jobs with CP-SAT", GanttDemo],
};
function Cover() {
  return (
    <svg viewBox="0 0 335 194" aria-hidden="true">
      <defs>
        <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 24V0H24" stroke="#aedcd6" fill="none" opacity=".23" />
        </pattern>
      </defs>
      <rect width="335" height="194" fill="url(#grid)" />
      <path d="M40 15V170H319" fill="none" stroke="#e0ece9" />
      <path
        d="M40 170V92L153 37L249 80V170Z"
        fill="#238780"
        fillOpacity=".65"
        stroke="#b6f3de"
        strokeWidth="2"
      />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${i * 44 + 10} 5l104 165`}
          stroke="#fff"
          strokeDasharray="4 6"
          opacity=".56"
        />
      ))}
      <path d="M206 12L313 181" stroke="#ffc17a" strokeWidth="3" />
      {[
        [40, 170],
        [40, 92],
        [153, 37],
        [249, 80],
        [249, 170],
      ].map(([x, y]) => (
        <circle
          key={[x, y]}
          cx={x}
          cy={y}
          r={x === 249 && y === 80 ? 8 : 5}
          fill={x === 249 && y === 80 ? "#ffc17a" : "white"}
        />
      ))}
    </svg>
  );
}
function Home() {
  const [q, search] = useState("");
  const results = catalog.filter((d) =>
    [d.title, d.section, d.description, groups[d.group]]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  return (
    <main className="library">
      <header>
        <div className="wrap mast">
          <div>
            <a href="../">← Mathematical Programming and Operations Research</a>
            <h1>Interactive visualizations</h1>
            <p>Book 1 · Modeling, Algorithms, and Complexity</p>
          </div>
          <Cover />
        </div>
      </header>
      <div className="wrap">
        <div className="browse">
          <b>{results.length} activities</b>
          <input
            type="search"
            placeholder="Find a topic or section"
            aria-label="Find a topic or section"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <a href="../python-labs/">Python labs ↗</a>
        </div>
        {groups.map(
          (g, i) =>
            results.some((d) => d.group === i) && (
              <section key={g}>
                <h2>{g}</h2>
                <div className="tiles">
                  {results
                    .filter((d) => d.group === i)
                    .map((d) => (
                      <a className="tile" href={"#" + d.id} key={d.id}>
                        <span>
                          § {d.section} · {d.kind}
                          <ChevronRight size={16} />
                        </span>
                        <h3>{d.title}</h3>
                        <p>{d.description}</p>
                      </a>
                    ))}
                </div>
              </section>
            ),
        )}
        {!results.length && (
          <p>
            No matches.{" "}
            <button onClick={() => search("")}>Show all activities</button>
          </p>
        )}
      </div>
    </main>
  );
}
function Lesson({ d }) {
  const [extra, change] = useState(false);
  const opt = extras[d.id],
    Component = extra ? opt[1] : views[d.id];
  const next = catalog[catalog.indexOf(d) + 1];
  return (
    <>
      <nav className="top">
        <div className="wrap">
          <a href="#">
            <ChevronLeft size={18} />
            All visualizations
          </a>
          <span>
            § {d.section} · {d.title}
          </span>
          <a href={pdf(d.page)} target="_blank" rel="noreferrer">
            <LibraryBig size={16} />
            Book p. {d.page}
            <ArrowUpRight size={15} />
          </a>
        </div>
      </nav>
      <main className="lesson wrap">
        {opt && (
          <div className="bar switch">
            {["Book example", opt[0]].map((t, i) => (
              <button
                key={t}
                aria-pressed={extra === !!i}
                onClick={() => change(!!i)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <Component />
        <footer>
          <a href="#">← All activities</a>
          {next && <a href={"#" + next.id}>Next · {next.title} →</a>}
        </footer>
      </main>
    </>
  );
}
function current() {
  return catalog.find((d) => d.id === location.hash.replace(/^#\/?/, ""));
}
export default function App() {
  const [active, set] = useState(current);
  useEffect(() => {
    const update = () => {
      set(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    document.title =
      (active?.title || "Interactive visualizations") + " · Open Optimization";
  }, [active]);
  return active ? <Lesson key={active.id} d={active} /> : <Home />;
}
