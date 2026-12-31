# Interactive visualizations for Deterministic Operations Research

[Open all 19 activities](https://open-optimization.github.io/open-optimization-or-book/visualizations/). Links below use printed page numbers and open the corresponding PDF page. Extensions use additional examples.

## Modeling and software

- [From words to a model](https://open-optimization.github.io/open-optimization-or-book/visualizations/#modeling-intro) · [2.1, p. 13](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=35) · Book example. Test a shirt and tote bag order against press time, packaging and demand.
- [Excel Solver](https://open-optimization.github.io/open-optimization-or-book/visualizations/#excel-solver) · [3.2, p. 46](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=68) · Book exercise. Set up the widget and gadget model from Exercise 3.4.
- [Python and PuLP](https://open-optimization.github.io/open-optimization-or-book/visualizations/#lp-solvers) · [4.2, p. 51](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=73) · Book example. Price an extra hour of labor. Compare PuLP, AMPL, Gurobi and CPLEX on a second LP.
- [Network flow](https://open-optimization.github.io/open-optimization-or-book/visualizations/#network-flow) · [5.4, p. 83](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=105) · Practice. Trace a shortest path, certify maximum flow and ship 12 units at minimum cost.
- [Objective-level slider](https://open-optimization.github.io/open-optimization-or-book/visualizations/#objective-slider) · [6.2, p. 112](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=134) · Book example. Move a profit line across the workshop and find an entire edge of optimal plans.

## Simplex and sensitivity

- [Simplex dictionary](https://open-optimization.github.io/open-optimization-or-book/visualizations/#simplex-dictionary) · [8.3, p. 158](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=180) · Book example. Choose an entering variable and check the ratio test at the bakery.
- [Two-phase simplex](https://open-optimization.github.io/open-optimization-or-book/visualizations/#two-phase-simplex) · [8.2.1, p. 157](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=179) · Practice. Build a feasible basis or show why a model cannot be satisfied.
- [Basis matrix explorer](https://open-optimization.github.io/open-optimization-or-book/visualizations/#matrix-explorer) · [9.1.1, p. 203](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=225) · Book example. Watch B, its inverse, the dictionary and the tableau change together.
- [Simplex tableau](https://open-optimization.github.io/open-optimization-or-book/visualizations/#simplex-tableau) · [10.1, p. 219](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=241) · Book example. Follow the bakery through pivots, or try a tie and a degenerate step.
- [Row operations](https://open-optimization.github.io/open-optimization-or-book/visualizations/#tableau-pivoter) · [10.2, p. 220](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=242) · Practice. Replay a Gauss–Jordan pivot one row at a time.
- [Sensitivity ranges](https://open-optimization.github.io/open-optimization-or-book/visualizations/#sensitivity-walkthrough) · [11.2, p. 235](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=257) · Book example. Find how far a resource or price can change before the basis changes.

## Duality and trade-offs

- [Shadow prices](https://open-optimization.github.io/open-optimization-or-book/visualizations/#duality-sensitivity) · [12.2, p. 257](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=279) · Book example. Vary the bakery’s supply and compare the primal and dual values.
- [Build the dual](https://open-optimization.github.io/open-optimization-or-book/visualizations/#dual-construction) · [12.3, p. 264](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=286) · Book example. Change row directions and variable signs to see their dual counterparts.
- [Pareto frontier](https://open-optimization.github.io/open-optimization-or-book/visualizations/#pareto-frontier) · [13.3, p. 297](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=319) · Book exercise. Trade machine hours for profit in the product mix from Exercise 4.6.

## Networks and integer decisions

- [Paths and spanning trees](https://open-optimization.github.io/open-optimization-or-book/visualizations/#graph-algorithms) · [14.4, p. 313](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=335) · Book exercise. Compare Dijkstra, Prim and Kruskal on the six sites in Exercise 14.1.
- [Job-shop scheduling](https://open-optimization.github.io/open-optimization-or-book/visualizations/#gantt-jobshop) · [15.8, p. 379](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=401) · Book example. Follow a four-job plan through three machines, hour by hour.
- [Branch and bound](https://open-optimization.github.io/open-optimization-or-book/visualizations/#branch-bound) · [16.2, p. 394](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=416) · Book example. Choose the first split in Example 16.1 and watch the bounds close.
- [Dual simplex](https://open-optimization.github.io/open-optimization-or-book/visualizations/#dual-simplex) · [16.3.2, p. 398](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=420) · Extension. Repair a basis after tightening a resource or branching. Try after Chapters 12 and 16.

## Review

- [Concept quiz](https://open-optimization.github.io/open-optimization-or-book/visualizations/#concept-quiz) · [2–16, p. 13](../Intro-Math-Programming/baseText/book/book1-main.pdf#page=35) · Self-check. Filter 20 questions by topic and the last chapter you completed.

## Local development

From the visualizations directory run

    cd source
    npm ci
    npm test
    npm run dev

To run browser checks, install Playwright locally without updating the lockfile.

    npm install --no-save --package-lock=false playwright
    npx playwright install chromium
    npm run browser

To use installed Google Chrome, set CHROME_CHANNEL=chrome. Browser checks serve the production build locally.

## Publishing

Edit source/src/catalog.js to change chapter references. Run npm run guide from source to refresh this file. Run npm run build and copy dist/index.html and dist/assets to the visualizations directory, replacing obsolete hashed bundles. Commit the sources, guide and published build together.
