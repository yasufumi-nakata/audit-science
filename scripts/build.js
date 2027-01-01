import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as people from "../authors.js";
import { audited, outsideRead, reviews } from "../reviews.js";
import { figures } from "../figures.js";
import { checked as fundingRead, funding } from "../funding.js";
import { effectNames, figureKey, funderNames, isOpen, issueNames, noticeNames, sourceNames, sourceText, statusNames } from "../labels.js";
import { within, yen } from "../money.js";
import { drawFigure } from "./figure.js";
import { both, escape } from "./html.js";

const root = join(import.meta.dirname, "..");
const base = "https://www.yasufumi.net/audit-science/";
const issues = "https://github.com/yasufumi-nakata/audit-science/issues/new";

function text(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Missing ${field}`);
  return value.trim();
}

function label(value, names, field) {
  if (!Object.hasOwn(names, value)) throw new Error(`Unknown label in ${field}`);
  return value;
}

function day(value, field) {
  const date = text(value, field);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z"))
    || new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date) throw new Error(`Invalid date in ${field}. Use YYYY-MM-DD.`);
  return date;
}

function prepareFinding(item, field) {
  const finding = { title: text(item?.title, field + ".title"), summary: text(item?.summary, field + ".summary") };
  // Japanese is optional, but the title and the summary need it together.
  if (item.title_ja !== undefined || item.summary_ja !== undefined) {
    finding.title_ja = text(item.title_ja, field + ".title_ja");
    finding.summary_ja = text(item.summary_ja, field + ".summary_ja");
  }
  if (item.issue !== undefined) finding.issue = label(item.issue, issueNames, field + ".issue");
  if (item.effect !== undefined) finding.effect = label(item.effect, effectNames, field + ".effect");
  // A finding has one number, which says who made it. It must never look like one from somewhere else.
  const kinds = ["audit", "own", "outside"].filter(kind => item[kind] !== undefined);
  if (kinds.length > 1) throw new Error(`Two sources in ${field}. Give one of audit, own and outside`);
  const [kind] = kinds;
  if (!kind) return finding;
  if (!Number.isInteger(item[kind]) || item[kind] < 1) throw new Error(`Invalid number in ${field}.${kind}`);
  finding[kind] = item[kind];
  if (kind !== "outside") {
    finding.source = kind === "audit" ? "Audit Science" : "Paper Audit’s own";
    finding.status = "Found by AI, not confirmed";
    return finding;
  }
  finding.source = label(item.source, sourceNames, field + ".source");
  finding.status = label(item.status, statusNames, field + ".status");
  finding.dated = day(item.dated, field + ".dated");
  finding.url = text(item.url, field + ".url");
  if (!/^https:\/\/\S+$/.test(finding.url)) throw new Error(`Invalid link in ${field}.url`);
  if (item.by !== undefined) finding.by = [item.by].flat().map(name => text(name, field + ".by"));
  return finding;
}

export function prepareReviews(input) {
  if (!Array.isArray(input)) throw new Error("Expected an array of reviews");
  const dois = new Set();
  const ids = new Set();
  const numbers = new Set();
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
    const reviewed = day(paper.reviewed, field + ".reviewed");
    if (!Array.isArray(paper.findings)) throw new Error(`Expected an array in ${field}.findings`);
    const findings = paper.findings.map((item, i) => prepareFinding(item, `${field}.findings[${i}]`));
    for (const finding of findings) {
      const number = figureKey(finding);
      if (number && numbers.has(number)) throw new Error(`Duplicate finding ${number} in ${field}`);
      numbers.add(number);
    }
    // One notice, or a list of them in the order of publication.
    const notices = [paper.notice ?? []].flat().map(({ type, doi }) => {
      if (!/^10\.\d{4,9}\/\S+$/.test(doi)) throw new Error(`Invalid DOI in ${field}.notice.doi`);
      return { type: label(type, noticeNames, field + ".notice.type"), doi };
    });
    return { id, doi, title, journal, year: Number(paper.year), reviewer, checked, reviewed, notices, findings };
  });
}

const audit = "https://audit.science/";
// Said on the lists. Who made a finding differs, and nothing here is this site's judgement of a person.
const disclosure = ["The auditor differs by source. Most findings were made by AI, and some by universities that investigated a paper or by readers. AI wrote the summaries and drew the figures, and the editor has not checked every one.", "出典ごとに監査者が異なります。多くはAIによる指摘で、論文を調べた大学の認定や、読者の指摘もあります。要約と図はAIが作ったもので、編集者がすべてを確認したわけではありません。"];

function page(path, title, titleJa, description, content, script = "") {
  const home = path.split("/").length === 2 ? "../" : "../../";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#131217">
  <title${titleJa ? ` data-ja="${escape(titleJa)} — Paper Audit"` : ""}>${escape(title)} — Paper Audit</title>
  <meta name="description" content="${escape(description)}">${path.startsWith("authors/") ? `
  <meta name="robots" content="noindex">` : ""}
  <link rel="canonical" href="${base}${path}">
  <link rel="icon" href="${home}mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;650;700;750&amp;family=IBM+Plex+Mono:wght@400;500;600&amp;family=Newsreader:opsz,wght@60,450;60,500&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${home}paper.css">
  <script src="${home}lang.js"></script>${script && `
  <script type="module" src="${home}${script}"></script>`}
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="${home}"><img src="${home}mark.svg" width="35" height="35" alt="">Paper Audit</a>
      <nav aria-label="Main" data-ja-aria-label="メイン">
        <a href="${home}#findings">${both("Findings", "指摘")}</a>
        <a href="${home}#scorecard">${both("Scorecard", "集計")}</a>
        <a href="${home}funding/"${path === "funding/" ? ' aria-current="page"' : ""}>${both("Funding", "資金")}</a>
        <a href="${home}authors/"${path.startsWith("authors/") ? ' aria-current="page"' : ""}>${both("Authors", "著者")}</a>
        <a href="${home}#methodology">${both("Methodology", "方法")}</a>
        <a href="${home}#search" id="search-link" aria-label="Search" data-ja-aria-label="検索"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="m15.5 15.5 6 6"/></svg><span>${both("Search", "検索")}</span></a>
      </nav>
      <button id="lang" type="button" hidden></button>
    </header>
    <main class="review-page">${content}</main>
    <footer>
      <a href="https://audit.science/">${both("A parody of Audit Science ↗", "Audit Science のパロディ ↗")}</a>
      <a href="https://github.com/yasufumi-nakata/audit-science">GitHub ↗</a>
      <p class="note">${both("Not affiliated with Audit Science or any other source. Most findings, and all summaries and figures, were made by AI, and the editor has not checked them all. This site makes no allegation of misconduct.", "Audit Science やほかの出典とは提携していません。指摘の多くと、すべての要約と図はAIによるもので、編集者がすべてを確認したわけではありません。このサイトが不正を告発するものではありません。")}</p>
    </footer>
  </div>
</body>
</html>
`;
}

const findingCount = paper => `${paper.findings.length} ${paper.findings.length === 1 ? "finding" : "findings"}`;
const findingCountBoth = paper => both(findingCount(paper), `指摘${paper.findings.length}件`);

const doiUrl = doi => escape("https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/"));
const plain = item => item.title_ja ? both(escape(item.title), escape(item.title_ja)) : escape(item.title);
const summary = item => item.summary_ja ? both(escape(item.summary), escape(item.summary_ja)) : escape(item.summary);
const labels = (findings, key) => [...new Set(findings.map(finding => finding[key]).filter(Boolean))];

// Who made the findings and how far they are confirmed, then what they are about, then what the journal published.
function tagList(findings, notices, extra = "") {
  const list = (key, names, kind = () => "") => labels(findings, key).map(name => `<li${kind(name)}>${both(name, names[name])}</li>`);
  const tags = [
    ...list("source", sourceNames, () => ' class="source"'),
    ...list("status", statusNames, name => ` class="${isOpen(name) ? "open" : "confirmed"}"`),
    ...list("issue", issueNames), ...list("effect", effectNames),
    ...notices.map(({ type, doi }) => `<li class="alert"><a href="${doiUrl(doi)}">${both(type + " ↗", noticeNames[type] + " ↗")}</a></li>`), extra
  ].join("");
  return tags && `<ul class="tags">${tags}</ul>`;
}

// How the findings of a page came about, by who made them, and what to keep in mind. "drawn" is for pages with figures.
const kindOf = ({ audit, own, outside, status }) => audit ? "audit" : own ? "own" : outside ? status : "none";
const origins = {
  none: () => ["These findings were written by an AI system and have not been through journal peer review.", "指摘はAIが書いたもので、雑誌の査読は受けていません。"],
  audit: drawn => drawn
    ? ["Audit Science’s AI made these findings, and another AI wrote the summaries and drew the figures from its descriptions. They have not been through journal peer review.", "指摘は Audit Science のAIによるもので、要約と図はその説明をもとに別のAIが作りました。雑誌の査読は受けていません。"]
    : ["Audit Science’s AI made these findings, and another AI wrote the summaries from its descriptions. They have not been through journal peer review.", "指摘は Audit Science のAIによるもので、要約はその説明をもとに別のAIが書きました。雑誌の査読は受けていません。"],
  own: () => ["AI that the editor of this site runs made these findings from the published paper. Another AI compared the numbers with the paper, wrote the summaries and drew the figures. They have not been through journal peer review.", "指摘は、このサイトの編集者が動かしているAIが、公開された論文から見つけたものです。別のAIが数値を論文と照合し、要約と図を作りました。雑誌の査読は受けていません。"],
  "Found by AI, not confirmed": () => ["AI that a user of the site named above runs made these findings. Another AI compared the numbers with the paper, worked them out again, wrote the summaries and drew the figures. They have not been through journal peer review.", "指摘は、上に記したサイトの利用者が、AIを使って見つけたものです。別のAIが数値を論文と照合して計算し直し、要約と図を作りました。雑誌の査読は受けていません。"],
  "Public comment, not confirmed": () => ["A reader pointed this out in public, and neither the journal nor an institution has confirmed it. An AI compared it with the paper, wrote the summaries and drew the figures.", "読者が公開の場で指摘したもので、雑誌も機関も確認していません。AIが論文と照合し、要約と図を作りました。"],
  "Public comment, confirmed by a correction": () => ["A reader pointed this out in public, and the journal’s correction later confirmed it. An AI read both, wrote the summaries and drew the figures.", "読者が公開の場で指摘し、のちに雑誌の訂正で確認されたものです。AIが両方を読み、要約と図を作りました。"],
  "Institutional finding": () => ["The institution named above investigated this paper and published these findings. This site did not make them. An AI read the institution’s documents and the journal’s notices, wrote the summaries and drew the figures.", "この論文を調べて認定したのは、上に記した機関です。このサイトの判断ではありません。AIが機関の公表資料と雑誌の告知を読み、要約と図を作りました。"]
};
const caution = kind => kind === "Institutional finding"
  ? ["This page does not say whom the institution held responsible. Being an author does not mean having been involved. Read the institution’s documents and the original paper before relying on the summaries.", "誰の責任とされたかは、このページには書いていません。著者であることは、関与を意味しません。利用する前に、機関の公表資料と元の論文を読んでください。"]
  : ["They describe possible discrepancies, not allegations of misconduct, fraud or intent by any author. Read the original paper before relying on them.", "食い違いの可能性を示すもので、著者の不正や意図を主張するものではありません。利用する前に元の論文を読んでください。"];
// Several texts as one, each only once.
const joined = texts => [[0, " "], [1, ""]].map(([i, space]) => [...new Set(texts.map(text => text[i]))].join(space));

// Who made a finding, in the box about the review.
function maker({ audit: number, own, source, by, url }) {
  if (number) return `<a href="${audit}">${both("Audit Science’s AI ↗", "Audit Science のAI ↗")}</a>`;
  if (own) return both("Paper Audit’s own AI audit", "Paper Audit 自身のAI監査");
  const [en, ja = en] = [by].flat();
  return `<a href="${escape(url)}">${both(`${source}${by ? ` (${escape(en)})` : ""} ↗`, `${sourceNames[source]}${by ? `（${escape(ja)}）` : ""} ↗`)}</a>`;
}

// The line under a finding that leads to where it was published.
function sourceLine(finding) {
  const { audit: number, own, outside, url } = finding;
  if (number) return `<a href="${audit}finding/${number}">${both(`Audit Science finding ${number} ↗`, `Audit Science の指摘 ${number} ↗`)}</a>`;
  if (own) return `<div class="own">${both(`Paper Audit’s own finding ${own}`, `Paper Audit 自身の指摘 ${own}`)}</div>`;
  return outside ? `<a href="${escape(url)}">${both(...sourceText(finding).map(escape))}</a>` : "";
}

function paperPage(paper, grant, figureOf, budgets, authors) {
  const { id, title, journal, year, doi, reviewer, checked, reviewed, notices, findings } = paper;
  const report = `${issues}?title=${encodeURIComponent("Correction: " + doi)}`;
  const drawn = findings.some(finding => figureOf(finding));
  const kinds = findings.length ? [...new Set(findings.map(kindOf))] : ["none"];
  const origin = joined(kinds.map(kind => origins[kind](drawn)));
  const advice = joined(kinds.map(caution));
  const makers = [...new Set(findings.filter(({ source }) => source).map(maker))];
  // What the reviewer did. Audit Science's findings were not compared with the paper.
  const role = kinds.includes("own") ? both("Compared with the paper and written by", "論文との照合と執筆")
    : findings.some(({ outside }) => outside) ? both("Compared with the source and written by", "出典との照合と執筆")
    : !makers.length ? both("Written by", "執筆") : drawn ? both("Summaries and figures by", "要約と図") : both("Summaries by", "要約");
  const priced = grant ? grant.funders.filter(({ items }) => items.some(item => item.amount)).map(({ name }) => name) : [];
  const credits = [["KAKENHI", "KAKEN", "KAKEN"], ["AMED", "AMEDfind", "AMEDfind"], ["MEXT", "MEXT’s programme reviews", "文科省の行政事業レビュー"]].filter(([funder]) => priced.includes(funder));
  const content = `
      <a class="return" href="../">${both("← All papers", "← 論文一覧")}</a>
      <div class="publication">${escape(journal)} · ${year}</div>
      <h1 lang="en-US">${escape(title)}</h1>
      <a class="doi" href="${doiUrl(doi)}">DOI ${escape(doi)} ↗</a>
      ${tagList([], notices)}
      ${fundingLine(grant, "#funding")}
      ${authors.lists.has(paper) ? authorSection(paper, authors) : ""}
      <section class="provenance" aria-labelledby="provenance-title">
        <h2 id="provenance-title">${both("How this review was made", "このレビューについて")}</h2>
        <dl>
          ${makers.length ? `<dt>${both("Findings by", "指摘")}</dt><dd>${makers.join("<br>")}</dd>
          ` : ""}<dt>${role}</dt><dd>${escape(reviewer)}</dd>
          <dt>${both("Date written", "執筆日")}</dt><dd><time datetime="${reviewed}">${reviewed}</time></dd>
          <dt>${both("Checked by the editor", "編集者の確認")}</dt><dd>${checked ? escape(checked) : both("Not checked. Published as the AI wrote it.", "未確認。AIが書いたまま公開しています。")}</dd>
        </dl>
      </section>
      <h2>${both("Findings", "指摘")} <span>${findings.length}</span></h2>
      ${findings.map((finding, index) => `<article id="finding-${index + 1}">
        <h3><a href="#finding-${index + 1}">${plain(finding)}</a></h3>
        ${tagList([finding], [])}
        <p>${summary(finding)}</p>
        ${sourceLine(finding)}
        ${figureOf(finding) ?? ""}
      </article>`).join("\n      ") || `<p class="no-findings">${both("This review recorded no findings.", "このレビューに指摘はありません。")}</p>`}
      <p class="notice">${both(`${origin[0]}${checked ? "" : " The editor has not checked them."} ${advice[0]}`, `${origin[1]}${checked ? "" : "編集者も確認していません。"}${advice[1]}`)} <a href="../../#methodology">${both("Methodology", "方法")}</a> · <a href="${escape(report)}">${both("Report an error ↗", "誤りを報告 ↗")}</a></p>${grant ? `
      <section id="funding">
        <h2>${both("Funding", "資金")}</h2>
        ${fundingDetails(grant, true)}
        ${budgetScale(grant, budgets)}
        <p class="caption">${grant.evidence === "paper" ? "" : `${both(...evidence[grant.evidence].map((name, i) => name + (i ? "。" : ".")))} `}${grant.note ? both(`Budgets are for whole projects. ${escape(grant.note[0])}`, `予算額は研究課題全体の額です。${escape(grant.note[1])}`) : both("Budgets are for whole projects. How much of a budget went to this paper is not known.", "予算額は研究課題全体の額で、この論文に使われた額ではありません。")}${priced.includes("MEXT") ? ` ${both("MEXT’s amounts are only what its reviews list as paid to the lead institution in the years shown.", "文科省の他事業の額は、行政事業レビューに載っている代表機関への支出額で、表示の年度の分だけです。")}` : ""}${credits.length ? ` ${both(`Source: ${new Intl.ListFormat("en-GB").format(credits.map(([, en]) => en))}, added up for this site.`, `出典：${credits.map(([, , ja]) => ja).join("、")}${credits.at(-1)[0] === "MEXT" ? "" : " "}をもとに集計。`)}` : ""} <a href="../../funding/">${both("All funding ↗", "資金の一覧 ↗")}</a></p>
      </section>` : ""}
    `;
  return page(`papers/${id}/`, title, null, `${journal} (${year}) · ${findingCount(paper)}. ${title}`, content, content.includes('class="filters"') ? "list.js" : "");
}

// Filters, which list.js runs. The options hold both languages.
const options = pairs => pairs.map(([value, en, ja]) => `<option value="${escape(value)}" data-ja="${escape(ja)}">${escape(en)}</option>`).join("");
const select = (name, en, ja, pairs) => `<label><span>${both(en, ja)}</span><select name="${name}">${options(pairs)}</select></label>`;
const any = ["", "All", "すべて"];
const search = (en, ja) => `<label><span>${both("Search", "検索")}</span><input name="q" type="search" autocomplete="off" placeholder="${en}" data-ja-placeholder="${ja}"></label>`;
const orders = (...pairs) => select("sort", "Sort", "並び順", pairs);
const newest = ["new", "Newest first", "新しい順"];
const oldest = ["old", "Oldest first", "古い順"];
const largestBudget = ["most", "Largest budget first", "予算額が多い順"];
const smallestBudget = ["least", "Smallest budget first", "予算額が少ない順"];
const auditFirst = ["audit", "Audit Science first", "Audit Science が先"];
const ownFirst = ["own", "Paper Audit first", "Paper Audit が先"];
const outsideFirst = ["outside", "Other sources first", "ほかの出典が先"];
const sourcesOf = paper => labels(paper.findings, "source");
const statusesOf = paper => labels(paper.findings, "status");
const isOutside = paper => paper.findings.some(({ outside }) => outside);
// The names in a list that at least one row uses, as options.
const usedOptions = (names, values) => Object.entries(names).filter(([name]) => values.includes(name)).map(([name, ja]) => [name, name, ja]);
// Thousands of yen, "from..to". The last one is for papers without Japanese public funding.
const budgetRanges = [["100000..", "¥100 million or more", "1億円以上"], ["30000..100000", "¥30 to 100 million", "3,000万円以上1億円未満"],
  ["1..30000", "Under ¥30 million", "3,000万円未満"], ["0..1", "Not known", "不明"]];
const unfunded = ["none", "No public funding found", "公的資金は見つからず"];
// The institutions in a list, those with the most rows first.
function placeOptions(rows, institutions) {
  const counts = new Map();
  for (const name of rows.flat()) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].sort(([a, m], [b, n]) => n - m || a.localeCompare(b, "ja")).map(([name, n]) => [name, `${institutions[name]} (${n})`, `${name}（${n}）`]);
}
const listSummary = (extra = "") => `<div id="list-summary" hidden><p aria-live="polite"><b id="list-count"></b>${extra}</p><button id="list-clear" type="button" hidden>${both("Clear filters", "絞り込みを解除")}</button></div>`;
const listEmpty = (en, ja) => `<p id="list-empty" class="no-findings" hidden>${both(en, ja)}</p>`;
const dataset = values => Object.entries(values).map(([key, value]) => `data-${key}="${escape(value)}"`).join(" ");

function archive(papers, grantOf, { placesOf, institutions }) {
  const entries = [...papers].sort((a,b) => b.year - a.year || a.title.localeCompare(b.title, "en"));
  return page("papers/", "Papers audited", "監査した論文", "All papers listed on Paper Audit, with the number of findings on each.", `
      <a class="return" href="../">← Paper Audit</a>
      <h1>${both("Papers audited", "監査した論文")} <span>${entries.length}</span></h1>
      <p class="notice">${both(`${disclosure[0]} This site makes no allegation of misconduct. Budgets are for whole projects, not the money spent on a paper.`, `${disclosure[1]}このサイトが不正を告発するものではありません。予算額は研究課題全体の額で、論文に使われた額ではありません。`)} <a href="../#methodology">${both("Methodology", "方法")}</a></p>
      ${entries.length ? `<form class="filters" role="search" data-of="papers" hidden>
        ${search("Title, journal, DOI…", "論文名、雑誌、DOI など")}
        ${select("place", "Institution", "所属", [any, ...placeOptions(entries.map(placesOf), institutions)])}
        ${select("by", "Source of the findings", "指摘の出典", [any, ...usedOptions(sourceNames, entries.flatMap(sourcesOf))])}
        ${select("status", "Status", "状態", [any, ...usedOptions(statusNames, entries.flatMap(statusesOf))])}
        ${select("amount", "Known budget", "予算額", [any, ...budgetRanges, unfunded])}
        ${orders(newest, oldest, largestBudget, smallestBudget, auditFirst, ownFirst, outsideFirst)}
      </form>
      ${listSummary()}
      <div class="rows">${entries.map(paper => `<article ${dataset({ year: paper.year, place: placesOf(paper).join("|"), by: sourcesOf(paper).join("|"), status: statusesOf(paper).join("|"), amount: grantOf.has(paper) ? sum(grantItems(grantOf.get(paper))) : "none", search: [paper.title, paper.journal, paper.year, paper.doi].join(" ").toLowerCase() })}>
        <div class="publication">${escape(paper.journal)} · ${paper.year} · ${findingCountBoth(paper)}${sourcesOf(paper).filter(name => name !== "Audit Science").map(name => ` · <span class="own">${both(name, sourceNames[name])}</span>`).join("")}</div>
        <h3><a href="./${paper.id}/">${escape(paper.title)} ↗</a></h3>
        ${fundingLine(grantOf.get(paper), `./${paper.id}/#funding`)}
      </article>`).join("\n      ")}</div>
      ${listEmpty("No papers match these filters.", "条件に合う論文はありません。")}
      <p class="caption">${both("Institutions are the Japanese ones that a paper names.", "所属は、論文に書かれた日本の機関です。")}</p>` : `<p class="no-findings">${both("No papers have been audited yet.", "監査した論文はまだありません。")}</p>`}
    `, entries.length ? "list.js" : "");
}

const evidence = {
  paper: ["Named in the paper", "論文に記載"],
  index: ["Named only in OpenAlex", "OpenAlex にのみ記載"],
  kaken: ["Listed only in KAKEN", "KAKEN にのみ記載"]
};
const sources = ["https://kaken.nii.ac.jp/", "https://amedfind.amed.go.jp/", "https://projectdb.jst.go.jp/", "https://www.mext.go.jp/", "https://rssystem.go.jp/"];

const reviewLink = ["programme reviews ↗", "行政事業レビュー ↗"].map(name => `<a href="https://www.mext.go.jp/a_menu/kouritsu/detail/1334066.htm">${name}</a>`);

// Titles, journals and findings come from the reviews, so a row holds only the DOI and the funding.
export function prepareFunding(input, papers) {
  const byDoi = new Map(papers.map(paper => [paper.doi.toLowerCase(), paper]));
  const dois = new Set();
  // Several papers can name one project. Its number lets a total count it once.
  const projects = new Map();
  return input.map((row, index) => {
    const field = `funding[${index}]`;
    const named = new Set();
    const doi = text(row.doi, field + ".doi").toLowerCase();
    if (dois.has(doi)) throw new Error(`Duplicate DOI ${row.doi} in funding`);
    dois.add(doi);
    if (!byDoi.has(doi)) throw new Error(`No review for ${row.doi} in ${field}`);
    if (!Object.hasOwn(evidence, row.evidence)) throw new Error(`Invalid evidence in ${field}`);
    if (!Array.isArray(row.funders) || !row.funders.length) throw new Error(`Missing funders in ${field}`);
    for (const { name, items } of row.funders) {
      if (!Object.hasOwn(funderNames, name)) throw new Error(`Invalid funder in ${field}`);
      if (!items?.length) throw new Error(`Empty funder in ${field}`);
      for (const item of items) {
        text(item.text, field + ".funders.text");
        const paid = Object.values(item.paid ?? {});
        for (const { url } of paid) text(url, field + ".funders.paid.url");
        for (const url of [item.url, item.ja_url, ...paid.map(({ url }) => url)]) {
          if (url && !sources.some(source => url.startsWith(source))) throw new Error(`Unexpected link in ${field}`);
        }
        if (item.amount !== undefined && !(Number.isInteger(item.amount) && item.amount > 0)) throw new Error(`Invalid amount in ${field}`);
        if (item.paid) {
          for (const i of [0, 1]) text(item.payee?.[i], field + ".funders.payee");
          // A missing year would make the sum too low without anyone noticing.
          const [first, last] = item.years;
          const expected = Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
          if (Object.keys(item.paid).join() !== expected.join() || sum(paid) !== item.amount) {
            throw new Error(`The years do not add up to the amount in ${field}`);
          }
        }
        const key = item.url ?? item.text;
        const first = projects.get(key) ?? { item, number: projects.size + 1 };
        if (first.item.amount !== item.amount || first.item.shared !== item.shared) throw new Error(`Two budgets for ${item.text} in ${field}`);
        if (item.amount && named.has(key)) throw new Error(`${item.text} is listed twice in ${field}`);
        named.add(key);
        projects.set(key, first);
      }
    }
    if (row.note) for (const i of [0, 1]) text(row.note[i], field + ".note");
    const funders = row.funders.map(({ name, items }) => ({ name, items: items.map(item => ({ ...item, project: projects.get(item.url ?? item.text).number })) }));
    return { paper: byDoi.get(doi), evidence: row.evidence, note: row.note, funders };
  });
}

const counted = items => items.filter(item => item.amount && !item.shared);
const grantItems = row => counted(row.funders.flatMap(funder => funder.items));
const sum = items => items.reduce((total, item) => total + item.amount, 0);
// Projects that several papers name, each only once.
const once = items => [...new Map(items.map(item => [item.project, item])).values()];
const yenBoth = amount => both(yen(amount, "en"), yen(amount, "ja"));

// One line that says who funded a paper and with how much. It stands at the foot of its figures and in the archive.
function fundingLine(grant, link) {
  if (!grant) return `<div class="money">${both("No Japanese public funding was found for this paper.", "この論文に、日本の公的資金は見つかっていません。")}</div>`;
  const known = grantItems(grant);
  // The amount belongs to these funders only, so the others are named apart.
  const [paid, others] = [true, false].map(has => grant.funders.filter(({ items }) => has === counted(items).length > 0).map(({ name }) => name));
  const paidJa = paid.map(name => funderNames[name]).join("と ");
  const [en, ja] = grant.evidence === "paper" ? ["", ""] : evidence[grant.evidence];
  const text = [
    known.length && [`for ${known.length} ${paid.join(" and ")} ${known.length === 1 ? "project" : "projects"}`, `${paidJa}${/[A-Z]$/.test(paidJa) ? " " : ""}の${known.length}課題の予算額です`],
    others.length && [`${known.length ? "Other funding" : "Funding"}: ${others.join(", ")}`, `${known.length ? "ほかの資金" : "資金"}：${others.map(name => funderNames[name]).join("、")}`]
  ].filter(Boolean);
  if (en) text[0] = [`${text[0][0]} (${en[0].toLowerCase()}${en.slice(1)})`, `${text[0][1]}（${ja}）`];
  return `<a class="money" href="${link}"><i>¥</i><b>${known.length ? yenBoth(sum(known)) : both("Budget not known", "予算額は不明")}</b><span>${both(text.map(([en]) => en + ".").join(" "), text.map(([, ja]) => ja + "。").join(""))}</span></a>`;
}

// Where a paper's budget stands among all papers with a known one. Budgets differ a hundredfold, so each step of the scale is ten times the last.
function budgetScale(grant, budgets) {
  const own = sum(grantItems(grant));
  if (!own || budgets.length < 2) return "";
  const [low, high] = [Math.min(...budgets) / 1.5, Math.max(...budgets) * 1.5];
  const place = value => Number((100 * Math.log(value / low) / Math.log(high / low)).toFixed(2));
  const steps = [1000, 10000, 100000, 1000000, 10000000].filter(step => step > low && step < high);
  const dot = value => `<i style="left:${place(value)}%"></i>`;
  const larger = budgets.filter(budget => budget > own).length;
  return `<figure class="figure scale">
          <figcaption>${both(`Among the ${budgets.length} papers on this site with a known budget`, `予算額が分かった${budgets.length}本の中での位置`)}</figcaption>
          <div class="budget-scale" aria-hidden="true">${budgets.filter(budget => budget !== own).map(dot).join("")}<b style="left:${place(own)}%"></b>${steps.map(step => `<span style="left:${place(step)}%">${yenBoth(step)}</span>`).join("")}</div>
          <div class="figure-note">${both(`This paper is number ${larger + 1} by budget. Each dot is one paper.`, `この論文は、金額の多い順で${larger + 1}番目です。点は1つが論文1本です。`)}</div>
        </figure>`;
}

function years([first, last]) {
  return first === last ? both(`FY${first}`, `${first}年度`) : both(`FY${first}–${last}`, `${first}〜${last}年度`);
}

function funderItem(item) {
  const label = item.ja ? both(escape(item.text), escape(item.ja)) : escape(item.text);
  const link = item.url
    ? `<a href="${escape(item.url)}"${item.ja_url ? ` data-ja-href="${escape(item.ja_url)}"` : ""}>${label}</a>` : label;
  const notes = [
    item.now && both(`now ${escape(item.now)}`, `現在の番号 ${escape(item.now)}`),
    item.printed && both(`printed as ${escape(item.printed)}`, `論文の表記 ${escape(item.printed)}`),
    item.kaken && both("number given only in KAKEN", "番号は KAKEN にのみ記載")
  ].filter(Boolean).map(note => ` <small>${note}</small>`).join("");
  if (!item.years) return link + notes;
  return `${link}${notes} <b>${item.amount ? yenBoth(item.amount) : both("Budget not published", "予算額は非公表")}</b> <small>${years(item.years)}</small>${
    item.shared ? ` <small>${both("Shared platform, not in totals", "共用の基盤のため合計に含めません")}</small>` : ""}`;
}

// "largest" is the paper's largest budget. With it, every project gets a bar to compare them.
function funderEntry({ name, items }, largest) {
  const label = `<dt>${both(name, funderNames[name])}</dt>`;
  if (!items.some(item => item.years)) return `${label}<dd>${items.map(funderItem).join(", ")}</dd>`;
  const bar = item => largest && item.amount && !item.shared ? `<i class="project" style="width:${Number((100 * item.amount / largest).toFixed(1))}%"></i>` : "";
  const grants = `<ul class="grants">${items.map(item => `<li>${funderItem(item)}${bar(item)}</li>`).join("")}</ul>`;
  if (items.length < 6) return `${label}<dd>${grants}</dd>`;
  return `${label}<dd><details><summary>${both(`${items.length} projects`, `${items.length}課題`)} <b>${yenBoth(sum(counted(items)))}</b></summary>${grants}</details></dd>`;
}

function fundingDetails(row, bars = false) {
  const known = grantItems(row);
  const largest = bars && known.length > 1 && Math.max(...known.map(item => item.amount));
  return `<p class="budget">${known.length
    ? `<b>${yenBoth(sum(known))}</b> ${both(known.length === 1 ? "budget of 1 project" : `total budget of ${known.length} projects`, `${known.length}課題の予算額${known.length === 1 ? "" : "の合計"}`)}`
    : both("Budget not known", "予算額は不明")}</p>
        <dl class="funders">
          ${row.funders.map(funder => funderEntry(funder, largest)).join("\n          ")}
        </dl>`;
}

function fundingEntry(row, places) {
  const { paper, funders } = row;
  const known = grantItems(row);
  const search = [paper.title, paper.journal, paper.year, paper.doi, ...funders.flatMap(funder => [
    funder.name, funderNames[funder.name], ...funder.items.flatMap(item => [item.text, item.ja, item.now, item.printed])
  ])].filter(Boolean).join(" ").toLowerCase();
  const data = { year: paper.year, issue: labels(paper.findings, "issue").join("|"), effect: labels(paper.findings, "effect").join("|"),
    source: row.evidence, amount: sum(known), place: places.join("|"), funder: funders.map(funder => funder.name).join("|"),
    // "KAKENHI:4680:7" is the funder, the budget of one project in thousands of yen and the number that the project has on this page.
    parts: funders.flatMap(({ name, items }) => counted(items).map(({ amount, project }) => [name, amount, project].join(":"))).join("|"), search };
  return `<article ${dataset(data)}>
        <div class="publication">${escape(paper.journal)} · ${paper.year} · ${findingCountBoth(paper)}</div>
        <h3 lang="en-US"><a href="../papers/${paper.id}/">${escape(paper.title)} ↗</a></h3>
        ${tagList(paper.findings, paper.notices, row.evidence === "paper" ? "" : `<li class="alert">${both(...evidence[row.evidence])}</li>`)}
        ${fundingDetails(row)}
      </article>`;
}

function fundingPage(rows, dates, { placesOf, institutions }) {
  const used = (names, key) => usedOptions(names, rows.flatMap(row => labels(row.paper.findings, key)));
  const has = name => rows.filter(row => row.funders.some(funder => funder.name === name));
  const tally = ["KAKENHI", "AMED", "JST", "MEXT"].map(name => {
    const known = once(has(name).flatMap(row => counted(row.funders.find(funder => funder.name === name).items)));
    const [en, ja] = ["en", "ja"].map(lang => yen(sum(known), lang));
    return `<div><dt>${both(name, funderNames[name])}</dt><dd>${has(name).length}</dd><dd class="amount">${known.length ? both(`${en} for ${known.length} ${known.length === 1 ? "project" : "projects"}`, `${known.length}課題で${ja}`) : name === "JST" ? both("Budgets not published", "予算額は非公表") : both("Budgets not looked up", "予算額は未調査")}</dd></div>`;
  });
  const outside = rows.filter(row => row.evidence !== "paper").length;
  const reviewed = rows.flatMap(row => row.funders.flatMap(({ items }) => items.filter(item => item.paid)));
  // The page names and explains only the sources that a row uses.
  const from = key => rows.some(row => row.evidence === key);
  const databases = [
    ["index", "OpenAlex", "“Named only in OpenAlex” means that the paper’s own funding statement has not been read.", "「OpenAlex にのみ記載」は、論文の資金欄を読めていないものです。"],
    ["kaken", "KAKEN", "“Listed only in KAKEN” means that no Japanese public funder was found in the paper, or that its funding statement could not be read, but a project report in KAKEN, Japan’s grant database, lists it as an output.", "「KAKEN にのみ記載」は、論文に日本の公的資金が見つからないか、資金欄を読めておらず、KAKEN（科研費データベース）の成果報告に載っていたものです。"]
  ].filter(([key]) => from(key)).map(([, name, en, ja]) => ({ name, en, ja }));
  return page("funding/", "Funding", "資金", "Japanese public funding of the papers on Paper Audit, with grant numbers and project budgets.", `
      <a class="return" href="../">← Paper Audit</a>
      <h1>${both("Funding", "資金")} <span>${rows.length}</span></h1>
      <p class="lede">${both("Papers on this site with Japanese public funding.", "このサイトの論文のうち、日本の公的資金があるもの。")}</p>
      <p class="notice">${both(`Budgets are for whole projects. How much of a budget went to a paper is rarely known, and a grant may not have paid for the part in question. ${disclosure[0]} This site makes no allegation of misconduct by any author, institution or funder.`, `予算額は研究課題全体の額です。そのうちいくらが論文に使われたかはほとんど分からず、指摘された部分に使われたとも限りません。${disclosure[1]}このサイトが、著者・機関・資金提供者の不正を主張するものではありません。`)} <a href="${issues}?title=${encodeURIComponent("Correction: Funding page")}">${both("Report an error ↗", "誤りを報告 ↗")}</a></p>
      <dl class="tally">
        ${tally.join("\n        ")}
      </dl>
      <p class="caption">${both(`Papers with each funder, and the budgets of the projects they name. A paper can count more than once, and a project that several papers name is added up once.${outside ? ` For ${outside} of the ${rows.length}, the funding was found only in ${databases.map(({ name }) => name).join(" or ")}.` : ""}`, `資金ごとの論文数と、その研究課題の予算額です。1本を複数の資金で数えることがあります。複数の論文に出てくる課題の額は、1回だけ足しています。${outside ? `${rows.length}本のうち${outside}本は、${databases.map(({ name }) => name).join(" か ")} でだけ資金が見つかりました。` : ""}`)}</p>
      <form class="filters" role="search" data-of="papers" hidden>
        ${search("Title, grant number…", "論文名、課題番号など")}
        ${select("funder", "Funder", "資金", [any, ...Object.entries(funderNames).filter(([name]) => has(name).length).map(([name, ja]) => [name, name, ja])])}
        ${select("amount", "Known budget", "予算額", [any, ...budgetRanges])}
        ${select("place", "Institution", "所属", [any, ...placeOptions(rows.map(row => placesOf(row.paper)), institutions)])}
        ${select("effect", "Effect", "影響", [any, ...used(effectNames, "effect")])}
        ${select("issue", "Type of finding", "指摘の種類", [any, ...used(issueNames, "issue")])}
        ${select("year", "Year", "発行年", [any, ...[...new Set(rows.map(row => row.paper.year))].sort((a, b) => b - a).map(year => [String(year), String(year), String(year)])])}
        ${select("source", "Funding source", "資金の出典", [any, ...Object.entries(evidence).filter(([key]) => from(key)).map(([key, [en, ja]]) => [key, en, ja])])}
        ${orders(newest, oldest, largestBudget, smallestBudget)}
      </form>
      ${listSummary(` <span id="funding-total"></span>`)}
      <div class="rows">${rows.map(row => fundingEntry(row, placesOf(row.paper))).join("\n      ")}</div>
      ${listEmpty("No papers match these filters.", "条件に合う論文はありません。")}
      <h2>${both("How this list was made", "この一覧の作り方")}</h2>
      <p class="caption">${both(`The papers are those on this site. Each has a finding that Audit Science rated critical as of ${dates.findings}, one of Paper Audit’s own, or one from another source. The type and effect of a finding from Audit Science follow its categories. Institutions are the Japanese ones that a paper names.`, `対象は、このサイトに載せた論文です。どれも、Audit Science が「重大（critical）」とした指摘（${dates.findings} 時点）か、Paper Audit 自身の指摘か、ほかの出典の指摘があります。Audit Science の指摘の種類と影響は、その分類に沿っています。所属は、論文に書かれた日本の機関です。`)}</p>
      <p class="caption">${both(`Funding was read on ${dates.funding} from the papers, Crossref, Europe PMC, OpenAlex and KAKEN${rows.some(({ paper }) => isOutside(paper)) ? `, and on ${dates.outside} for the papers with findings from other sources` : ""}. A paper is missing if none of these showed Japanese public funding, so the list may be incomplete.`, `資金は、論文、Crossref、Europe PMC、OpenAlex、KAKEN で調べました（${dates.funding} 時点${rows.some(({ paper }) => isOutside(paper)) ? `、ほかの出典の指摘がある論文は ${dates.outside} 時点` : ""}）。どれにも日本の公的資金がなかった論文は載せていないため、漏れがあるかもしれません。`)}</p>
      ${databases.length ? `<p class="caption">${both(databases.map(({ en }) => en).join(" "), databases.map(({ ja }) => ja).join(""))}</p>` : ""}
      <p class="caption">${both("KAKENHI budgets come from KAKEN and AMED budgets from AMEDfind. They cover direct and indirect costs over all years, including planned ones in KAKEN. JST’s project database does not give budgets. Those of other funders were not looked up, except for the MEXT projects below. Shared platforms and hubs are left out of the totals.", "予算額は、科研費が KAKEN、AMED が AMEDfind の公表額です。直接経費と間接経費を合わせた全年度の額で、KAKEN の額には今後の予定分も含みます。JST のデータベースには予算額がありません。その他の資金の予算額は、下の文科省の課題を除いて調べていません。多くの研究者が共用する基盤や拠点は、合計に含めていません。")}</p>${reviewed.length ? `
      <p class="caption">${both(`For MEXT’s other programmes, only the projects with a grant number were looked up. Their amounts are what the ministry’s yearly ${reviewLink[0]} list as paid to the lead institution, including money carried over to the next year. Later years, and partners that the reviews leave out, are not included, so a whole budget can be larger. Each amount links to the review that lists it.`, `文科省の他事業は、課題番号が分かるものだけを調べました。金額は、文科省が毎年公表する${reviewLink[1]}に載っている、代表機関への支出額の合計で、翌年度に繰り越した分も含みます。今後の年度の分と、レビューに載っていない分担機関の分は含まないため、実際の予算額はこれより多い可能性があります。年度ごとの額は、その額が載っているレビューにリンクしています。`)}</p>
      <ul class="caption grants">
        ${reviewed.map(({ text, ja, payee, paid }) => `<li>${both(`${escape(text)}, ${escape(payee[0])}: ${Object.entries(paid).map(([year, { amount, url }]) => `<a href="${escape(url)}">${yen(amount, "en")} in FY${year} ↗</a>`).join(", ")}`, `${escape(ja ?? text)}（${escape(payee[1])}）：${Object.entries(paid).map(([year, { amount, url }]) => `<a href="${escape(url)}">${year}年度 ${yen(amount, "ja")} ↗</a>`).join("、")}`)}</li>`).join("\n        ")}
      </ul>` : ""}
      <p class="caption">${both("KAKENHI are Japan’s Grants-in-Aid for Scientific Research, run by JSPS and MEXT. MEXT here means its other programmes. AMED and JST are national funding agencies.", "科研費は JSPS と文科省の補助金です。「文科省の他事業」は科研費以外を指します。")}</p>
      <p class="caption">${both(`Sources: ${kakenName[0]}, <a href="https://amedfind.amed.go.jp/amed/">AMEDfind (Japan Agency for Medical Research and Development) ↗</a>, MEXT’s ${reviewLink[0]} and the government’s <a href="https://rssystem.go.jp/">programme review site ↗</a>. Their data was selected, translated and added up for this site.`, `出典：${kakenName[1]}、<a href="https://amedfind.amed.go.jp/amed/">AMEDfind（日本医療研究開発機構） ↗</a>、文科省の${reviewLink[1]}、<a href="https://rssystem.go.jp/">行政事業レビュー見える化サイト ↗</a>。データは、このサイトで選んで訳し、集計したものです。`)}</p>
    `, "list.js");
}

// Authors. The papers give the names. KAKEN gives the grants that the identified ones have led.
const amountOf = ({ paid = {}, later = 0, total = 0 }) => Object.values(paid).reduce((all, amount) => all + amount, 0) + later + total;

// A name without case, accents, spaces and hyphens, which differ between papers.
const letters = name => name.normalize("NFKD").toLowerCase().replace(/\P{L}/gu, "");

export function prepareAuthors({ authors = {}, pending = [], samePerson = {}, researchers = {}, places = {}, institutions = {}, grantTypes = {} }, papers) {
  const byDoi = new Map(papers.map(paper => [paper.doi.toLowerCase(), paper]));
  const amount = (value, field) => {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid amount in ${field}`);
  };
  const byNumber = new Map(Object.entries(researchers).map(([number, person]) => {
    const field = `researchers[${number}]`;
    if (!/^\d{8}$/.test(number)) throw new Error(`Invalid researcher number in ${field}`);
    for (const key of ["en", "ja"]) text(person[key], `${field}.${key}`);
    label(person.place, institutions, field + ".place");
    if (person.page !== undefined && !Number.isInteger(person.page)) throw new Error(`Invalid page in ${field}`);
    const ids = new Set();
    const grants = person.grants.map(grant => {
      const at = `${field}.grants[${grant.id}]`;
      if (!/^[A-Z]+-\w+$/.test(grant.id) || ids.has(grant.id)) throw new Error(`Invalid or duplicate grant in ${at}`);
      ids.add(grant.id);
      text(grant.title, at + ".title");
      label(grant.type, grantTypes, at + ".type");
      const [first, last] = grant.years;
      for (const [year, value] of Object.entries(grant.paid ?? {})) {
        if (year < first || year > last) throw new Error(`Year outside the grant in ${at}`);
        amount(value, at);
      }
      for (const key of ["later", "total"]) if (grant[key] !== undefined) amount(grant[key], at);
      return { ...grant, amount: amountOf(grant) };
    }).sort((a, b) => b.years[0] - a.years[0]);
    const known = grants.filter(grant => grant.amount);
    return [number, { ...person, number, grants, known, total: sum(known), papers: [] }];
  }));
  const lists = new Map(Object.entries(authors).map(([doi, names]) => {
    const paper = byDoi.get(doi.toLowerCase());
    if (!paper) throw new Error(`No review for the authors of ${doi}`);
    return [paper, names.map(entry => {
      const [name, number] = [entry].flat();
      text(name, `authors of ${doi}`);
      if (number === undefined) return { name };
      const person = byNumber.get(number);
      if (!person) throw new Error(`Unknown researcher ${number} in the authors of ${doi}`);
      if (person.papers.includes(paper)) throw new Error(`Researcher ${number} is listed twice in ${doi}`);
      person.papers.push(paper);
      return { name, person };
    })];
  }));
  for (const { number, papers } of byNumber.values()) if (!papers.length) throw new Error(`Researcher ${number} wrote none of the papers`);
  const unread = new Set(pending.map(doi => {
    const paper = byDoi.get(doi.toLowerCase());
    if (!paper || !lists.has(paper)) throw new Error(`No authors for the pending paper ${doi}`);
    return paper;
  }));
  const named = new Map(Object.entries(places).map(([doi, names]) => {
    const paper = byDoi.get(doi.toLowerCase());
    if (!paper) throw new Error(`No review for the institutions of ${doi}`);
    if (new Set(names).size !== names.length) throw new Error(`Duplicate institution in ${doi}`);
    for (const name of names) label(name, institutions, `institutions of ${doi}`);
    return [paper, names];
  }));
  // Everyone that the papers name, with their papers. Two entries without a number are one person only when samePerson says so.
  const byName = Map.groupBy([...lists].flatMap(([paper, names]) => names.filter(({ person }) => !person).map(({ name }) => ({ name, paper }))), ({ name }) => letters(name));
  const checkedNames = new Map(Object.entries(samePerson).map(([name, place]) => [letters(name), { name, place }]));
  for (const [key, { name }] of checkedNames) if (!(byName.get(key)?.length > 1)) throw new Error(`${name} in samePerson is not in several papers`);
  const others = [...byName].flatMap(([key, entries]) => {
    if (entries.length > 1 && !checkedNames.has(key)) throw new Error(`${entries[0].name} is in the author lists ${entries.length} times. Check whether it is one person and add the name to samePerson`);
    const { name, place } = checkedNames.get(key) ?? {};
    return place ? [{ en: name, place, papers: entries.map(({ paper }) => paper) }] : entries.map(({ name, paper }) => ({ en: name, papers: [paper] }));
  });
  return { lists, unread, placesOf: paper => named.get(paper) ?? [], researchers: [...byNumber.values()], everyone: [...byNumber.values(), ...others], institutions, grantTypes };
}

// research-er.jp asks automated readers to stay away, so its page numbers are known for a few people only.
// The others get a web search of that site for the name and institution.
function profileLink({ page, ja, place }) {
  const name = /^\p{Script=Han}+ \S+$/u.test(ja) ? ja.replace(" ", "") : ja;
  return page
    ? `<a href="https://research-er.jp/researchers/view/${page}">${both("research-er.jp ↗", "日本の研究.com ↗")}</a>`
    : `<a href="https://www.google.com/search?q=${encodeURIComponent(`site:research-er.jp/researchers ${name} ${place}`)}">${both("Find on research-er.jp ↗", "日本の研究.com で探す ↗")}</a>`;
}

// Sums of KAKENHI over a career, in thousands of yen.
const totalRanges = [["500000..", "¥500 million or more", "5億円以上"], ["100000..500000", "¥100 to 500 million", "1億円以上5億円未満"], ["30000..100000", "¥30 to 100 million", "3,000万円以上1億円未満"],
  ["10000..30000", "¥10 to 30 million", "1,000万円以上3,000万円未満"], ["1..10000", "Under ¥10 million", "1,000万円未満"], ["0..1", "None led", "代表課題なし"]];
const largestTotal = ["most", "Largest total first", "累計額が多い順"];
const smallestTotal = ["least", "Smallest total first", "累計額が少ない順"];
const byPlace = ["place", "By institution", "所属ごと"];
// A shorter list needs no filters.
const listed = 5;

const projectCount = n => both(`${n} ${n === 1 ? "project" : "projects"}`, `${n}課題`);
const share = (part, whole) => `<i class="project" style="width:${Number((100 * part / whole).toFixed(1))}%"></i>`;
// One person alone has nothing to compare with, so no bar.
const personAmount = ({ total, known }, largest) => total
  ? `<b>${yenBoth(total)}</b> <small>${projectCount(known.length)}</small>${largest ? share(total, largest) : ""}`
  : `<small>${both("None led", "代表課題なし")}</small>`;

function authorSection(paper, { lists, unread, institutions, read }) {
  const names = lists.get(paper);
  const known = names.map(({ name, person }, i) => ({ name, person, place: i + 1 })).filter(({ person }) => person);
  const others = names.filter(({ person }) => !person).map(({ name }) => escape(name));
  const largest = known.length > 1 && Math.max(...known.map(({ person }) => person.total));
  const table = rows => `<table class="people">
          <thead><tr><th scope="col">${both("Author", "著者")}</th><th scope="col">${both("KAKENHI led, in total", "科研費の累計")}</th><td></td></tr></thead>
          <tbody class="rows">${rows.map(({ name, person, place }) => `
            <tr ${dataset({ place: person.place, amount: person.total })}><th scope="row"><a href="../../authors/${person.number}/">${both(escape(name), escape(person.ja))}</a> <small>${both(`No. ${place} · ${institutions[person.place]}`, `${place}番目 · ${escape(name)} · ${person.place}`)}</small></th><td>${personAmount(person, largest)}</td><td>${profileLink(person)}</td></tr>`).join("")}
          </tbody>
        </table>`;
  // A long list would push the findings off the screen, so the rest opens on request.
  const first = known.length > 8 ? 6 : known.length;
  const rest = known.slice(first);
  return `<section id="authors" aria-labelledby="authors-title">
        <h2 id="authors-title">${both("Authors", "著者")} <span>${names.length}</span></h2>
        ${known.length >= listed ? `<form class="filters" hidden>
          ${select("place", "Institution", "所属", [any, ...placeOptions(known.map(({ person }) => person.place), institutions)])}
          ${select("amount", "KAKENHI led, in total", "科研費の累計", [any, ...totalRanges.filter(([range]) => known.some(({ person }) => within(person.total, range)))])}
          ${orders(["page", "Order in the paper", "論文での順"], largestTotal, smallestTotal, byPlace)}
        </form>` : ""}
        ${known.length ? table(known.slice(0, first)) : ""}${rest.length ? `
        <details><summary>${both(`${rest.length} more authors`, `残り${rest.length}人を表示`)}</summary>${table(rest)}</details>` : ""}
        ${others.length ? `<p class="others"><b>${unread.has(paper) ? both("KAKENHI not looked up yet:", "科研費の累計はまだ調べていません：") : known.length ? both("Not identified in KAKEN:", "KAKEN で特定していない著者：") : both("None identified in KAKEN:", "KAKEN で特定できた人はいません：")}</b> ${others.join(", ")}</p>` : ""}${statusesOf(paper).includes("Institutional finding") ? `
        <p class="caption">${both("Being an author does not mean having been involved in what the institution found.", "著者であることは、機関が認定した行為への関与を意味しません。")}</p>` : ""}
        ${known.length ? `<p class="caption">${both(`Amounts are all the KAKENHI grants that each person has led, added up from KAKEN on ${read}. They are not the funding of this paper. The institution is the latest one in KAKEN.`, `金額は、その人が研究代表者として獲得した科研費の累計です（KAKEN をもとに集計、${read} 時点）。この論文の研究費ではありません。所属は KAKEN にある最新のものです。`)} <a href="../../authors/">${both("All authors ↗", "著者の一覧 ↗")}</a></p>` : ""}
      </section>`;
}

const fiscalYear = date => Number(date.slice(0, 4)) - (date.slice(5, 7) < "04" ? 1 : 0);

// What each fiscal year brought. Later years are planned, so they are drawn faintly.
function yearChart(person, now) {
  const byYear = {};
  for (const { paid = {} } of person.grants) for (const [year, amount] of Object.entries(paid)) byYear[year] = (byYear[year] ?? 0) + amount;
  const used = Object.keys(byYear).map(Number);
  if (used.length < 3) return "";
  const [first, last] = [Math.min(...used), Math.max(...used)];
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const top = Math.max(...Object.values(byYear));
  const step = [1, 2, 5].flatMap(n => [1, 10, 100, 1000].map(power => n * power * 100)).sort((a, b) => a - b).find(size => top / size <= 4);
  const ceiling = Math.ceil(top / step) * step;
  const ticks = Array.from({ length: ceiling / step }, (_, i) => (i + 1) * step);
  const height = amount => Number((100 * amount / ceiling).toFixed(2));
  const place = year => Number((100 * (year - first + .5) / years.length).toFixed(2));
  // Label both ends, and round years between them that leave room for the text on a phone.
  const near = Math.ceil(years.length / 6);
  const every = [2, 5, 10].find(n => n >= near) ?? 10;
  const marks = years.filter(year => year === first || year === last || (year % every === 0 && year - first >= near && last - year >= near));
  const without = person.known.reduce((all, { total = 0, later = 0 }) => all + total + later, 0);
  return `<figure class="figure by-year">
          <figcaption>${both("Amount by fiscal year", "年度別の配分額")}</figcaption>
          ${last > now ? `<div class="legend"><span><i></i>${both(`Through FY${now}`, `${now}年度まで`)}</span><span><i class="planned"></i>${both("Planned", "今後の予定")}</span></div>
          ` : ""}<div class="plot">
            <div class="axis-y" aria-hidden="true">${ticks.map(tick => `<span style="bottom:${height(tick)}%">${yenBoth(tick)}</span>`).join("")}</div>
            <ol style="--ticks:${ticks.length}">${years.map((year, i) => `<li${i >= years.length / 2 ? ' class="late"' : ""}><i${year > now ? ' class="planned"' : ""} style="height:${height(byYear[year] ?? 0)}%"></i><span>${both(`FY${year}`, `${year}年度`)} <b>${byYear[year] ? yenBoth(byYear[year]) : both("None", "なし")}</b></span></li>`).join("")}</ol>
            <div class="axis-x" aria-hidden="true">${marks.map(year => `<span style="left:${place(year)}%">${year}</span>`).join("")}</div>
          </div>${without ? `
          <div class="figure-note">${both(`Not drawn: ${yen(without, "en")} that KAKEN does not split by year.`, `KAKEN に年度別の内訳がない ${yen(without, "ja")}は、図に含めていません。`)}</div>` : ""}
        </figure>`;
}

const kakenName = [`<a href="https://kaken.nii.ac.jp/">KAKEN, the Database of Grants-in-Aid for Scientific Research (National Institute of Informatics) ↗</a>`, `<a href="https://kaken.nii.ac.jp/">KAKEN：科学研究費助成事業データベース（国立情報学研究所） ↗</a>`];
const creditKaken = both(`Source: ${kakenName[0]}, processed for this site.`,
  `出典：${kakenName[1]}を加工して作成。`);

function authorPage(person, { institutions, grantTypes, lists, read }, grantOf) {
  const { number, en, ja, place, post, year, joined, grants, known, total, papers } = person;
  const largest = Math.max(...known.map(grant => grant.amount));
  const now = fiscalYear(read);
  const span = known.length && [Math.min(...known.map(grant => grant.years[0])), Math.max(...known.map(grant => grant.years[1]))];
  const planned = known.reduce((all, { paid = {}, later = 0 }) => all + later + Object.entries(paid).reduce((n, [y, amount]) => n + (y > now ? amount : 0), 0), 0);
  const note = grant => [
    grant.declined && both(`declined in FY${grant.declined}`, `${grant.declined}年度に辞退`),
    grant.ended && both(`ended early in FY${grant.ended}`, `${grant.ended}年度で終了`),
    grant.held && both("on hold", "留保中"),
    grant.selected && both(`selected in FY${grant.selected}, no award shown`, `${grant.selected}年度に採択、交付の記載なし`)
  ].filter(Boolean).map(text => ` · ${text}`).join("");
  const row = grant => `
            <tr ${dataset({ year: grant.years[0], amount: grant.amount })}><th scope="row"><a href="https://kaken.nii.ac.jp/en/grant/KAKENHI-${grant.id}/" data-ja-href="https://kaken.nii.ac.jp/ja/grant/KAKENHI-${grant.id}/" lang="ja-JP">${escape(grant.title)}</a> <small>${both(grantTypes[grant.type], grant.type)} · ${grant.id.replace(/^\w+-/, "")} · ${years(grant.years)}${note(grant)}</small></th><td>${grant.amount
    ? `<b>${yenBoth(grant.amount)}</b>${share(grant.amount, largest)}`
    : `<small>${grant.declined || grant.held || grant.selected ? both("Not counted", "合計に含めず") : both("Not given in KAKEN", "KAKEN に記載なし")}</small>`}</td></tr>`;
  const counts = [
    known.length && both(`${known.length} ${known.length === 1 ? "project" : "projects"} led`, `研究代表者としての${known.length}課題`), span && years(span),
    planned && both(`${yen(planned, "en")} of it planned for FY${now + 1} or later`, `うち${yen(planned, "ja")}は${now + 1}年度以降の予定額`)
  ].filter(Boolean).join(" · ");
  return page(`authors/${number}/`, en, ja, `KAKENHI grants led by ${en}, from KAKEN.`, `
      <a class="return" href="../">${both("← All authors", "← 著者一覧")}</a>
      <div class="publication">${both("Author", "著者")} · KAKEN ${number}</div>
      <h1>${both(escape(en), escape(ja))}</h1>
      <p class="lede">${both(`${institutions[place]} (FY${year})`, `${escape([place, post].filter(Boolean).join(" "))}（${year}年度）`)}</p>
      <p class="links">${profileLink(person)}<a href="https://nrid.nii.ac.jp/en/nrid/10000${number}/" data-ja-href="https://nrid.nii.ac.jp/ja/nrid/10000${number}/">${both("KAKEN ↗", "KAKEN の研究者ページ ↗")}</a></p>
      <section class="total" aria-labelledby="total-title">
        <h2 id="total-title">${both("Total KAKENHI awarded", "累計獲得資金（科研費）")}</h2>
        <p class="sum">${total ? yenBoth(total) : both("None led", "代表課題なし")}</p>
        ${counts ? `<p class="caption">${counts}</p>` : ""}
        ${yearChart(person, now)}
        <p class="caption">${both(`The total adds up the KAKENHI projects this person led, with direct and indirect costs. It covers whole projects, including what went to co-investigators.${joined ? ` Another ${joined} ${joined === 1 ? "project" : "projects"} they joined but did not lead ${joined === 1 ? "is" : "are"} left out.` : ""} AMED, JST and other funds are not included, so the total can differ from the one on research-er.jp.`, `研究代表者を務めた科研費の合計です。直接経費と間接経費を合わせた課題全体の額で、分担者に渡った分も含みます。${joined ? `分担者などとして参加した${joined}課題は含めていません。` : ""}AMED や JST などの資金も含まないため、日本の研究.com の金額とは異なることがあります。`)}</p>
      </section>
      ${grants.length ? `<h2>${both("Projects led", "代表を務めた課題")} <span>${grants.length}</span></h2>
      ${grants.length >= listed ? `<form class="filters" hidden>
        ${orders(newest, oldest, ["most", "Largest amount first", "配分額が多い順"], ["least", "Smallest amount first", "配分額が少ない順"])}
      </form>` : ""}
      <table class="people">
          <thead><tr><th scope="col">${both("Project", "課題")}</th><th scope="col">${both("Amount", "配分額")}</th></tr></thead>
          <tbody class="rows">${grants.map(row).join("")}
          </tbody>
      </table>${grants.some(grant => grant.declined || grant.ended) ? `
      <p class="caption">${both("Projects that were declined or ended early count only the years before that.", "辞退した課題と途中で終了した課題は、それまでに配分された年度の分だけを数えています。")}</p>` : ""}` : ""}
      <h2>${both("Papers on this site", "このサイトの論文")} <span>${papers.length}</span></h2>
      ${papers.map(paper => {
    const names = lists.get(paper);
    const at = names.findIndex(name => name.person === person) + 1;
    return `<article>
        <div class="publication">${escape(paper.journal)} · ${paper.year} · ${both(`author ${at} of ${names.length}`, `著者${names.length}人中${at}番目`)} · ${findingCountBoth(paper)}</div>
        <h3 lang="en-US"><a href="../../papers/${paper.id}/">${escape(paper.title)} ↗</a></h3>
        ${fundingLine(grantOf.get(paper), `../../papers/${paper.id}/#funding`)}
      </article>`;
  }).join("\n      ")}
      <p class="notice">${both("The findings on these papers come from the sources named with them, most of them AI, and the editor has not checked every one. This person may not have worked on the part in question. Nothing here says or suggests that they did anything wrong.", "論文への指摘は、それぞれに記した出典のもので、多くはAIによる検出です。編集者がすべてを確認したわけではありません。指摘された部分をこの人が担当したとは限りません。このページは、本人の不正を主張するものではありません。")} <a href="${escape(`${issues}?title=${encodeURIComponent(`Correction: author ${number}`)}`)}">${both("Report an error ↗", "誤りを報告 ↗")}</a></p>
      <p class="caption">${both("The person was matched to KAKEN by the grants that a paper names, by co-investigators, or by name and institution. A mix-up with someone of the same name is still possible.", "KAKEN の研究者との対応は、論文にある課題番号、共同研究者、氏名と所属から判断しました。同姓同名の別人である可能性は残ります。")}</p>
      <p class="caption">${creditKaken}</p>
    `, grants.length >= listed ? "list.js" : "");
}

const several = everyone => everyone.filter(({ papers }) => papers.length > 1);
const paperCount = n => both(`${n} ${n === 1 ? "paper" : "papers"}`, `${n}本`);

// Who is named on the most papers of this site. Nearly everyone is on one, so they share the last row.
function ranking(everyone, institutions, papers) {
  const family = ({ en }) => en.split(" ").at(-1);
  const top = several(everyone).sort((a, b) => b.papers.length - a.papers.length || family(a).localeCompare(family(b), "en"));
  if (!top.length) return "";
  const rank = n => 1 + everyone.filter(({ papers }) => papers.length > n).length;
  const row = (n, name, detail, links) => `
            <tr><th scope="row"><span class="rank">${both(`#${rank(n)}`, `${rank(n)}位`)}</span>${name} <small>${detail}</small></th><td><b>${paperCount(n)}</b>${share(n, top[0].papers.length)}</td><td>${links}</td></tr>`;
  const rest = everyone.length - top.length;
  return `<section id="listed" aria-labelledby="listed-title">
        <h2 id="listed-title">${both("Most listed authors", "記載数ランキング")}</h2>
        <p class="caption">${both(`Authors by how many of the ${papers} papers here name them. The site lists only papers with a serious finding, so the count says nothing about the rest of a person’s work, or about their part in what was found.`, `このサイトの${papers}本のうち、著者として名前が載っている本数の順です。重大な指摘がある論文だけを載せているため、その人の仕事全体を表すものではありません。指摘された部分への関与を示すものでもありません。`)}</p>
        <table class="people ranking">
          <thead><tr><th scope="col">${both("Author", "著者")}</th><th scope="col">${both("Listed on", "記載数")}</th><th scope="col">${both("Papers", "論文")}</th></tr></thead>
          <tbody>${top.map(({ number, en, ja, place, papers }) => {
    const [placeEn, placeJa] = number ? [institutions[place], place] : place;
    return row(papers.length, number ? `<a href="./${number}/">${both(escape(en), escape(ja))}</a>` : `<b>${escape(en)}</b>`, both(escape(placeEn), `${number ? `${escape(en)} · ` : ""}${escape(placeJa)}`),
      papers.map(paper => `<a href="../papers/${paper.id}/">${escape(paper.journal)} (${paper.year}) ↗</a>`).join(" "));
  }).join("")}${rest ? row(1, both(`${rest} others`, `ほかの${rest}人`), both("Named on their papers’ pages", "名前は各論文のページにあります"), "") : ""}
          </tbody>
        </table>
      </section>`;
}

function authorIndex({ researchers, everyone, institutions, lists, unread, read }) {
  const people = [...researchers].sort((a, b) => b.total - a.total || a.en.localeCompare(b.en, "en"));
  const largest = Math.max(...people.map(person => person.total));
  const all = [...lists.values()].flat().length;
  return page("authors/", "Authors", "著者", "Authors of the papers on Paper Audit and the KAKENHI grants they have led.", `
      <a class="return" href="../">← Paper Audit</a>
      <h1>${both("Authors", "著者")} <span>${people.length}</span></h1>
      <p class="lede">${both("Authors of the papers on this site, and the KAKENHI grants they have led.", "このサイトの論文の著者と、研究代表者として獲得した科研費の累計。")}</p>
      <p class="notice">${both("These people wrote papers that have a finding on this site. Most findings were made by AI, and the editor may not have checked them. The authors may not have worked on the part in question, and being listed here does not mean that they did anything wrong. The amounts are not the money spent on those papers.", "このサイトに指摘がある論文の著者です。指摘の多くはAIによるもので、編集者が確認していないことがあります。指摘された部分をその人が担当したとは限りません。ここに載っていることは、不正を意味しません。金額は、その論文に使われた額ではありません。")}</p>
      ${ranking(everyone, institutions, lists.size)}
      ${people.length ? `<h2>${both("KAKENHI led, in total", "科研費の累計")}</h2>
      <form class="filters" role="search" data-of="people" hidden>
        ${search("Name or institution", "氏名、所属")}
        ${select("place", "Institution", "所属", [any, ...placeOptions(people.map(person => person.place), institutions)])}
        ${select("amount", "KAKENHI led, in total", "科研費の累計", [any, ...totalRanges])}
        ${orders(largestTotal, smallestTotal, byPlace, ["name", "Name", "氏名順（ローマ字）"])}
      </form>
      ${listSummary()}
      <table class="people">
          <thead><tr><th scope="col">${both("Author", "著者")}</th><th scope="col">${both("KAKENHI led, in total", "科研費の累計")}</th><td></td></tr></thead>
          <tbody class="rows">${people.map(person => `
            <tr ${dataset({ place: person.place, amount: person.total, name: person.en.split(" ").reverse().join(" ").toLowerCase(), search: [person.en, person.ja, person.ja.replaceAll(" ", ""), person.place, institutions[person.place]].join(" ").toLowerCase() })}><th scope="row"><a href="./${person.number}/">${both(escape(person.en), escape(person.ja))}</a> <small>${both(institutions[person.place], `${escape(person.en)} · ${person.place}`)}${person.papers.length > 1 ? ` · ${both(`${person.papers.length} papers here`, `論文${person.papers.length}本`)}` : ""}</small></th><td>${personAmount(person, largest)}</td><td>${profileLink(person)}</td></tr>`).join("")}
          </tbody>
      </table>
      ${listEmpty("Nobody matches these filters.", "条件に合う著者はいません。")}` : ""}
      <h2>${both("How this list was made", "この一覧の作り方")}</h2>
      <p class="caption">${both(`The papers have ${all} author entries. This list has the ${people.length} people who could be identified in KAKEN, by the grants that a paper names, by co-investigators, or by name and institution. A mix-up with someone of the same name is still possible. The others are named on each paper’s page only.${unread.size ? ` Most of them are outside Japan or wrote one of the ${unread.size} papers whose authors have not been looked up in KAKEN yet.` : " Most of them are outside Japan."}`, `論文の著者は延べ${all}人です。このうち KAKEN で特定できた${people.length}人を載せています。論文にある課題番号、共同研究者、氏名と所属から判断しました。同姓同名の別人である可能性は残ります。そのほかの著者は、各論文のページに名前だけを載せています。${unread.size ? `多くは、海外の人か、KAKEN での照合がまだの${unread.size}本の著者です。` : "多くは海外の人です。"}`)}</p>
      <p class="caption">${both("The ranking covers all authors. People who share a name were told apart by KAKEN number, institution and co-authors.", "記載数ランキングは、すべての著者を対象にしています。名前が同じ人は、KAKEN の研究者番号、所属、共著者で見分けました。")}</p>
      <p class="caption">${both(`Amounts were read in KAKEN on ${read}. They add up the projects each person led, for whole projects, with direct and indirect costs and what is planned for later years. AMED, JST and other funds are not included. The institution is the latest one in KAKEN, which can differ from the one on the paper.`, `金額は KAKEN で調べました（${read} 時点）。研究代表者を務めた課題の、直接経費と間接経費を合わせた課題全体の額で、今後の予定額も含みます。AMED や JST などの資金は含みません。所属は KAKEN にある最新のもので、論文に書かれた所属とは異なることがあります。`)}</p>
      <p class="caption">${both("The links to research-er.jp open that site’s page for the person, or a web search of the site for their name and institution.", "日本の研究.com へのリンクは、本人のページか、氏名と所属でそのサイトの中を探す検索結果を開きます。")}</p>
      <p class="caption">${creditKaken}</p>
    `, people.length ? "list.js" : "");
}

// The Scorecard only links to the ranking. The home page is open to search engines, and the author pages are not.
const byAuthor = everyone => several(everyone).length ? `<h2>${both("By author", "著者別")}</h2>
          <p class="caption">${both(`Of the ${everyone.length} authors, ${several(everyone).length} are named on more than one paper.`, `著者${everyone.length}人のうち、2本以上に名前が載っているのは${several(everyone).length}人です。`)} <a href="authors/#listed">${both("Most listed authors ↗", "著者の記載数ランキング ↗")}</a></p>` : "";

// Figures join the findings by number. figureKey in labels.js says how each source is filed.
export function checkFigures(input, papers) {
  const numbers = new Set(papers.flatMap(paper => paper.findings.map(finding => String(figureKey(finding)))));
  for (const number of Object.keys(input)) {
    if (!numbers.has(number)) throw new Error(`No finding for figure ${number}`);
  }
}

export async function buildSite(input, output, { funding = [], figures = {}, people: named = {}, dates = { findings: audited, outside: outsideRead, funding: fundingRead, authors: people.checked } } = {}) {
  const papers = prepareReviews(input);
  checkFigures(figures, papers);
  const folder = join(output, "papers");
  const authorFolder = join(output, "authors");
  // Rebuild the full collection so removed reviews leave no stale pages.
  for (const path of [folder, authorFolder]) {
    await rm(path, { recursive: true, force: true });
    await mkdir(path, { recursive: true });
  }
  for (const file of ["paper.css", "paper.js", "labels.js", "lang.js", "money.js", "list.js", "mark.svg"]) {
    await copyFile(join(root, file), join(output, file));
  }
  const findings = papers.reduce((n, paper) => n + paper.findings.length, 0);
  const grants = prepareFunding(funding, papers);
  const grantOf = new Map(grants.map(row => [row.paper, row]));
  const budgets = grants.map(row => sum(grantItems(row))).filter(Boolean);
  const authors = { ...prepareAuthors(named, papers), read: dates.authors };
  const home = (await readFile(join(root, "index.html"), "utf8"))
    .replace('id="paper-count">0', 'id="paper-count">' + papers.length.toLocaleString("en-US"))
    .replace('id="finding-count">0', 'id="finding-count">' + findings.toLocaleString("en-US"))
    .replace('id="funding-papers">0', 'id="funding-papers">' + grants.length.toLocaleString("en-US"))
    .replaceAll("<!-- audited -->", dates.findings)
    .replaceAll("<!-- outside -->", dates.outside)
    .replaceAll("<!-- funded -->", grants.length)
    .replaceAll("<!-- budgets -->", budgets.length)
    .replace("<!-- places -->", options(placeOptions(papers.flatMap(paper => paper.findings.map(() => authors.placesOf(paper))), authors.institutions)))
    .replace("<!-- amounts -->", options([...budgetRanges, unfunded]))
    .replace("<!-- by author -->", byAuthor(authors.everyone))
    .replace('id="empty"', papers.length ? 'id="empty" hidden' : 'id="empty"');
  await writeFile(join(output, "index.html"), home);
  // The funding line in a figure links from where the figure stands.
  const draw = (paper, finding, link) => Object.hasOwn(figures, figureKey(finding))
    ? drawFigure(figureKey(finding), figures[figureKey(finding)], fundingLine(grantOf.get(paper), link)) : undefined;
  await writeFile(join(output, "reviews.js"), "export const reviews = " + JSON.stringify(papers.map(paper => {
    const grant = grantOf.get(paper);
    // The budget of each project goes along, by its number, so that a total over several papers counts a shared project once.
    return { ...paper, funders: grant?.funders.map(funder => funder.name), budget: grant && sum(grantItems(grant)),
      projects: grant && Object.fromEntries(grantItems(grant).map(({ project, amount }) => [project, amount])), places: authors.placesOf(paper) };
  })) + ";\n");
  await writeFile(join(output, "figures.js"), "export const figures = " + JSON.stringify(Object.fromEntries(papers.flatMap(paper =>
    paper.findings.map(finding => [figureKey(finding), draw(paper, finding, `papers/${paper.id}/#funding`)]).filter(([, figure]) => figure)))) + ";\n");
  await mkdir(join(output, "funding"), { recursive: true });
  await writeFile(join(output, "funding", "index.html"), fundingPage(grants, dates, authors));
  await writeFile(join(folder, "index.html"), archive(papers, grantOf, authors));
  for (const paper of papers) {
    const target = join(folder, paper.id);
    await mkdir(target);
    await writeFile(join(target, "index.html"), paperPage(paper, grantOf.get(paper), finding => draw(paper, finding, "#funding"), budgets, authors));
  }
  await writeFile(join(authorFolder, "index.html"), authorIndex(authors));
  for (const person of authors.researchers) {
    const target = join(authorFolder, person.number);
    await mkdir(target);
    await writeFile(join(target, "index.html"), authorPage(person, authors, grantOf));
  }
  await addVersion(output);
}

// Browsers keep scripts and styles for hours. With their version in the address, a new page always loads the new ones.
async function addVersion(output) {
  const names = await readdir(output, { recursive: true });
  const assets = names.filter(name => /^[a-z]+\.(?:css|js)$/.test(name)).sort();
  const hash = createHash("sha256");
  for (const name of assets) hash.update(await readFile(join(output, name)));
  const version = `?v=${hash.digest("hex").slice(0, 10)}"`;
  for (const name of [...assets, ...names.filter(name => name.endsWith(".html"))]) {
    const before = await readFile(join(output, name), "utf8");
    const after = name.endsWith(".html") ? before.replace(/( (?:href|src)="(?:\.\.\/)*[a-z]+\.(?:css|js))"/g, "$1" + version)
      : before.replace(/^(import .* from "\.\/[a-z]+\.js)"/gm, "$1" + version);
    if (after !== before) await writeFile(join(output, name), after);
  }
}

if (import.meta.main) {
  await buildSite(reviews, join(root, "dist"), { funding, figures, people });
  console.log(`Generated the paper index, ${reviews.length} individual pages, ${Object.keys(figures).length} figures, a funding page with ${funding.length} papers and ${Object.keys(people.researchers).length} author pages.`);
}
