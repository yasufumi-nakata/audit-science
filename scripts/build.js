import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reviews } from "../reviews.js";

const root = join(import.meta.dirname, "..");
const base = "https://www.yasufumi.net/audit-science/";
const issues = "https://github.com/yasufumi-nakata/audit-science/issues/new";

function text(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Missing ${field}`);
  return value.trim();
}

export function prepareReviews(input) {
  if (!Array.isArray(input)) throw new Error("Expected an array of reviews");
  const dois = new Set();
  const ids = new Set();
  return input.map((paper, index) => {
    const field = `reviews[${index}]`;
    const doi = text(paper?.doi, field + ".doi").replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
    if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) throw new Error(`Invalid DOI in ${field}`);
    const key = doi.toLowerCase();
    if (dois.has(key)) throw new Error(`Duplicate DOI ${doi}. Add findings to the existing review.`);
    dois.add(key);

    // Keep permalinks independent of sort order, journal and title edits.
    const id = paper.id ?? key.replace(/[^a-z0-9.]+/g, "-").replace(/-+$/, "");
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9.-]{0,159}$/.test(id) || id.endsWith(".")) {
      throw new Error(`Invalid page ID in ${field}. Set a short lowercase id.`);
    }
    if (id === "index.html" || ids.has(id)) throw new Error(`Duplicate page ID ${id}. Set a distinct id in ${field}.`);
    ids.add(id);

    const title = text(paper.title, field + ".title");
    const journal = text(paper.journal, field + ".journal");
    if (!/^[1-9]\d{3}$/.test(paper.year)) throw new Error(`Invalid publication year in ${field}`);
    // Every page must say who wrote the review and what a person checked.
    const reviewer = text(paper.reviewer, field + ".reviewer");
    // Unless the editor wrote down what they checked, the page says the review was not checked.
    const checked = paper.checked === undefined || paper.checked === false ? null : text(paper.checked, field + ".checked");
    const reviewed = text(paper.reviewed, field + ".reviewed");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewed) || Number.isNaN(Date.parse(reviewed + "T00:00:00Z"))
      || new Date(reviewed + "T00:00:00Z").toISOString().slice(0, 10) !== reviewed) {
      throw new Error(`Invalid review date in ${field}. Use YYYY-MM-DD.`);
    }
    if (!Array.isArray(paper.findings)) throw new Error(`Expected an array in ${field}.findings`);
    const findings = paper.findings.map((item, i) => ({
      title: text(item?.title, `${field}.findings[${i}].title`),
      summary: text(item?.summary, `${field}.findings[${i}].summary`)
    }));
    return { id, doi, title, journal, year: Number(paper.year), reviewer, checked, reviewed, findings };
  });
}

const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

function page(path, title, description, content) {
  const home = path === "papers/" ? "../" : "../../";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#131217">
  <title>${escape(title)} — Paper Audit</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${base}${path}">
  <link rel="icon" href="${home}mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;650;700;750&amp;family=IBM+Plex+Mono:wght@400;500;600&amp;family=Newsreader:opsz,wght@60,450;60,500&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${home}paper.css">
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="${home}"><img src="${home}mark.svg" width="35" height="35" alt="">Paper Audit</a>
      <nav aria-label="Main">
        <a href="${home}#findings">Findings</a>
        <a href="${home}#scorecard">Scorecard</a>
        <a href="${home}#methodology">Methodology</a>
        <a href="${home}#search" id="search-link" aria-label="Search">Search</a>
      </nav>
    </header>
    <main class="review-page">${content}</main>
    <footer>
      <a href="https://audit.science/">A parody of Audit Science ↗</a>
      <a href="https://github.com/yasufumi-nakata/audit-science">GitHub ↗</a>
      <p class="note">Not affiliated with Audit Science. AI-written reviews, not all checked by the editor, and not allegations of misconduct.</p>
    </footer>
  </div>
</body>
</html>
`;
}

const findingCount = paper => `${paper.findings.length} ${paper.findings.length === 1 ? "finding" : "findings"}`;

function paperPage(paper) {
  const { id, title, journal, year, doi, reviewer, checked, reviewed, findings } = paper;
  const source = doi.split("/").map(encodeURIComponent).join("/");
  const report = `${issues}?title=${encodeURIComponent("Correction: " + doi)}`;
  const content = `
      <a class="return" href="../">← All papers</a>
      <div class="publication">${escape(journal)} · ${year}</div>
      <h1>${escape(title)}</h1>
      <a class="doi" href="https://doi.org/${escape(source)}">DOI ${escape(doi)} ↗</a>
      <section class="provenance" aria-labelledby="provenance-title">
        <h2 id="provenance-title">How this review was made</h2>
        <dl>
          <dt>Written by</dt><dd>${escape(reviewer)}</dd>
          <dt>Review date</dt><dd><time datetime="${reviewed}">${reviewed}</time></dd>
          <dt>Checked by the editor</dt><dd>${checked ? escape(checked) : "Not checked. Published as the AI wrote it."}</dd>
        </dl>
      </section>
      <h2>Findings <span>${findings.length}</span></h2>
      ${findings.map((finding, index) => `<article id="finding-${index + 1}">
        <h3><a href="#finding-${index + 1}">${escape(finding.title)}</a></h3>
        <p>${escape(finding.summary)}</p>
      </article>`).join("\n      ") || '<p class="no-findings">This review recorded no findings.</p>'}
      <p class="notice">These findings were written by an AI system and have not been through journal peer review.${checked ? "" : " The editor has not checked them."} They describe possible discrepancies, not allegations of misconduct, fraud or intent by any author. Read the original paper before relying on them. <a href="../../#methodology">Methodology</a> · <a href="${escape(report)}">Report an error ↗</a></p>
    `;
  return page(`papers/${id}/`, title, `${journal} (${year}) · ${findingCount(paper)}. ${title}`, content);
}

function archive(papers) {
  const entries = [...papers].sort((a,b) => b.year - a.year || a.title.localeCompare(b.title, "en"));
  return page("papers/", "Papers audited", "All papers reviewed by Paper Audit, including reviews with no findings.", `
      <a class="return" href="../">← Paper Audit</a>
      <h1>Papers audited <span>${entries.length}</span></h1>
      <p class="notice">Reviews are written by AI, and the editor has not checked every one. Findings are not allegations of misconduct. <a href="../#methodology">Methodology</a></p>
      ${entries.map(paper => `<article>
        <div class="publication">${escape(paper.journal)} · ${paper.year} · ${findingCount(paper)}</div>
        <h3><a href="./${paper.id}/">${escape(paper.title)} ↗</a></h3>
      </article>`).join("\n      ") || '<p class="no-findings">No papers have been audited yet.</p>'}
    `);
}

export async function buildSite(input, output) {
  const papers = prepareReviews(input);
  const folder = join(output, "papers");
  // Rebuild the full collection so removed reviews leave no stale pages.
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  for (const file of ["paper.css", "paper.js", "mark.svg"]) {
    await copyFile(join(root, file), join(output, file));
  }
  const findings = papers.reduce((n, paper) => n + paper.findings.length, 0);
  const home = (await readFile(join(root, "index.html"), "utf8"))
    .replace('id="paper-count">0', 'id="paper-count">' + papers.length.toLocaleString("en-US"))
    .replace('id="finding-count">0', 'id="finding-count">' + findings.toLocaleString("en-US"))
    .replace('id="empty"', papers.length ? 'id="empty" hidden' : 'id="empty"');
  await writeFile(join(output, "index.html"), home);
  await writeFile(join(output, "reviews.js"), "export const reviews = " + JSON.stringify(papers) + ";\n");
  await writeFile(join(folder, "index.html"), archive(papers));
  for (const paper of papers) {
    const target = join(folder, paper.id);
    await mkdir(target);
    await writeFile(join(target, "index.html"), paperPage(paper));
  }
}

if (import.meta.main) {
  await buildSite(reviews, join(root, "dist"));
  console.log(`Generated the paper index and ${reviews.length} individual pages.`);
}
