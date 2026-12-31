import { catalog, groups, pdf } from "./src/catalog.js";
import { writeFileSync } from "node:fs";
const url =
  "https://open-optimization.github.io/open-optimization-or-book/visualizations/";
const guide = groups
  .map(
    (name, i) =>
      "## " +
      name +
      "\n\n" +
      catalog
        .filter((x) => x.group === i)
        .map(
          (x) =>
            `- [${x.title}](${url}#${x.id}) · [${x.section}, p. ${x.page}](${pdf(x.page)}) · ${x.kind}. ${x.description}`,
        )
        .join("\n"),
  )
  .join("\n\n");
writeFileSync(
  "../README.md",
  `# Interactive visualizations for Deterministic Operations Research

[Open all ${catalog.length} activities](${url}). Links below use printed page numbers and open the corresponding PDF page. Extensions use additional examples.

${guide}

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
`,
);
