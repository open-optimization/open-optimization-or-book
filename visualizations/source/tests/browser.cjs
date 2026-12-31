const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "localhost") return route.abort();
      const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      if (!/^assets\/[\w.-]+$|^index\.html$/.test(name))
        return route.fulfill({ status: 404 });
      return route.fulfill({ path: "dist/" + name });
    });
    page.setDefaultTimeout(3500);
    const body = () => page.locator("body").innerText();
    const btn = (name) => page.getByRole("button", { name }).first();
    const open = async (id) => {
      await page.goto("http://localhost/#" + id);
      await page.waitForFunction(
        () => document.querySelector(".top span")?.innerText.length > 0,
      );
      await page.waitForTimeout(70);
    };
    async function check(id) {
      await page.waitForTimeout(50);
      assert.deepEqual(errors, [], id + " " + errors.join(", "));
      assert.deepEqual(
        await page.locator(".katex-error").allInnerTexts(),
        [],
        id,
      );
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 840 });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          width,
          id,
        );
      }
    }
    await page.goto("http://localhost/");
    const ids = await page
      .locator(".tile")
      .evaluateAll((a) => a.map((l) => l.hash.slice(1)));
    assert.equal(new Set(ids).size, 19);
    for (const id of ids) {
      await open(id);
      await check(id);
      if (await page.locator(".switch").count()) {
        await page.locator(".switch button").last().click();
        await check(id + " practice");
      }
    }
    console.log("19 demos + practice tabs at 390 and 1280 px");
    const t = page
      .locator("table")
      .filter({ hasText: "RHS" })
      .filter({ hasText: "basis" })
      .first();
    async function pivot(j, i) {
      await t.locator("th").nth(j).press("Enter");
      await t.locator("tbody tr").nth(i).press("Space");
    }
    await open("simplex-tableau");
    await btn(/Klee/).click();
    for (const [j, i, z] of [
      [1, 1, 20],
      [2, 2, 30],
      [4, 1, 50],
      [3, 3, 75],
      [1, 1, 95],
      [5, 2, 105],
      [4, 1, 125],
    ]) {
      await pivot(j, i);
      assert.equal(
        +(await t.locator("tbody tr").first().locator("td").last().innerText()),
        z,
      );
      assert.equal((await body()).includes("★ OPTIMAL"), z === 125);
    }
    assert.match(await body(), /Dual objective = 125/);
    await btn(/Degenerate/).click();
    await pivot(1, 3);
    assert.match(await body(), /step 1 \/ 1/);
    await btn(/Small bakery/).click();
    await pivot(2, 3);
    await pivot(1, 1);
    assert.match(await body(), /Dual objective = 23/);
    await check("tableau");
    await open("matrix-explorer");
    for (const label of [/x₂ · reduced/, /s₃ ·/, /x₁ · reduced/, /s₁ ·/])
      await btn(label).click();
    assert.match(await body(), /profit \$23/);
    await btn(/Undo/).click();
    await btn(/Reset/).click();
    await open("simplex-dictionary");
    const enter = page.locator("button").filter({ hasText: /enter .*coef/i });
    await enter.nth(1).click();
    const rows = page.locator("div[role=button]");
    await rows.nth(0).click();
    assert.match(await body(), /isn't the minimum/);
    await rows.nth(2).click();
    await enter.first().click();
    await rows.first().click();
    assert.match(await body(), /23/);
    await check("dictionary");
    console.log("Klee–Minty, tied pivot, matrix, dictionary and bakery");
    await open("branch-bound");
    for (const [label, z] of [
      [/branch on x1/, 19],
      [/branch on x2/, 19],
      [/0\/1 knapsack/, 44],
      [/Two-resource/, 20.5],
      [/Deeper tree/, 14],
      [/Infeasibility \+/, 11],
    ]) {
      await btn(label).click();
      await btn(/run to end/i).click();
      const text = await body();
      assert(text.includes("primal = " + z), text.slice(0, 1200));
      await check(String(label));
    }
    await open("two-phase-simplex");
    for (const label of [
      /Diet/,
      /Equality system/,
      /Infeasible LP/,
      /Mixed =/,
      /Two ≥/,
    ]) {
      await btn(label).click();
      await check(String(label));
      if (label.source === "Diet") {
        await pivot(1, 2);
        await pivot(2, 1);
        await btn(/Switch to Phase 2/).click();
        console.log("Diet", await t.innerText());
        assert.match(await t.innerText(), /6\.6/);
      }
    }
    await open("sensitivity-walkthrough");
    for (const label of [
      /Small bakery/,
      /Wood & Labor/,
      /non-basic at optimum/,
      /3 variables/,
      /One constraint/,
    ]) {
      await btn(label).click();
      for (const tab of await page
        .locator("button")
        .filter({ hasText: /Δ/ })
        .all()) {
        await tab.click();
        await check(String(label));
      }
    }
    await open("dual-construction");
    for (let i = 0; i < 6; i++) {
      await btn(/Next stage/).click();
      await check("dual stage " + i);
    }
    await open("dual-simplex");
    for (const name of [
      /After tightening/,
      /Branch bound/,
      /Constructed tableau/,
    ]) {
      await btn(name).click();
      await check(String(name));
    }
    console.log("All branch trees, two phases, sensitivity ranges and duality");
    await open("graph-algorithms");
    for (const m of ["Dijkstra", "Prim", "Kruskal"]) {
      await btn(m).click();
      await btn("Finish").click();
      if (m !== "Dijkstra") assert.match(await body(), /edges cost 71/);
      else assert.match(await body(), /F 23/);
    }
    await open("pareto-frontier");
    await btn("180").click();
    assert.match(await body(), /\$100/);
    await open("objective-slider");
    for (const label of [
      /Example 6.3/,
      /Practice LP/,
      /Ch. 16/,
      /Convex NLP/,
      /Nonconvex NLP/,
    ]) {
      await btn(label).click();
      if (await btn("Snap to optimum").count())
        await btn("Snap to optimum").click();
      await check(String(label));
    }
    await open("network-flow");
    for (const name of [/Shortest path/, /Max flow/, /Min-cost flow/]) {
      await btn(name).click();
      await check(String(name));
      assert.match(
        await page.locator("pre").first().innerText(),
        /ARCS = \[\n/,
      );
    }
    await open("excel-solver");
    for (const [tab, expected] of [
      [/Exercise 3.4/, /173\.33/],
      [/Knapsack/, /240/],
      [/Curve fit/, /0\.002147/],
    ]) {
      await btn(tab).click();
      await page.locator("summary").first().click();
      assert.match(await body(), expected);
    }
    await open("concept-quiz");
    await page.locator("select").selectOption("2");
    assert.match(await body(), /Question 1 of 1 /);
    await page.locator("select").selectOption("17");
    assert.match(await body(), /Question 1 of 20 /);
    await check("quiz");
    console.log("Graph, Pareto, slider, flow, Excel and quiz passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
