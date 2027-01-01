import { figures } from "./figures.js";
import { reviews } from "./reviews.js";
import { effectNames, figureKey, funderNames, issueNames, noticeNames, sourceNames, sourceText, statusNames } from "./labels.js";
import { within, yen } from "./money.js";

const byId = id => document.getElementById(id);
const query = byId("q");
const journal = byId("journal");
const source = byId("source");
const status = byId("status");
const issue = byId("issue");
const effect = byId("effect");
const place = byId("place");
const amount = byId("amount");
const sort = byId("sort");
const filters = [journal, place, source, status, issue, effect, amount];
const fields = [query, ...filters, sort];
const rank = byId("rank");
const clear = byId("clear");
const empty = byId("empty");
const more = byId("more");
// The list opens short. A new search or filter starts it short again.
const first = 20;
let all = false;
const findings = reviews.flatMap(paper => paper.findings.map((finding, i) => ({paper, finding, number: i + 1})));
const count = n => n.toLocaleString("en-US");
const tr = (en, ja) => document.documentElement.lang === "ja" ? ja : en;
const figureOf = finding => figures[figureKey(finding)] ?? "";
byId("paper-count").textContent = count(reviews.length);
byId("finding-count").textContent = count(findings.length);

// One row per group: its papers, how many of them have public funding, its findings and the known budgets.
// A project that several papers name counts once, by its number.
function group(name, label, link, papers, found) {
  const funded = papers.filter(paper => paper.funders);
  const projects = Object.assign({}, ...funded.map(paper => paper.projects));
  return {name, label, link, papers: papers.length, funded: funded.length, found, budget: Object.values(projects).reduce((sum, amount) => sum + amount, 0)};
}
const journals = [...new Set(reviews.map(paper => paper.journal))].sort().map(name => {
  const papers = reviews.filter(paper => paper.journal === name);
  const found = papers.reduce((sum, paper) => sum + paper.findings.length, 0);
  return group(name, name, found ? "#findings?journal=" + encodeURIComponent(name) : "papers/", papers, found);
});
const effects = Object.keys(effectNames).map(name => {
  const found = findings.filter(({finding}) => finding.effect === name);
  return group(name, effectNames[name], "#findings?effect=" + encodeURIComponent(name), [...new Set(found.map(({paper}) => paper))], found.length);
}).filter(({found}) => found);

function scoreRow({name, label, link, papers, funded, found, budget}, most) {
  const bar = (parts, total) => element("div", parts.map(([kind, value]) => {
    const part = element("i", [], {className: kind});
    part.style.width = 100 * value / total + "%";
    return part;
  }).filter(part => parseFloat(part.style.width)), {className: "bar", ariaHidden: "true"});
  const cell = (text, detail, chart) => element("div", [element("b", text), " ", element("span", detail), ...(chart ? [chart] : [])]);
  return element("a", [
    element("h3", tr(name, label)),
    cell(count(papers), tr(papers === 1 ? "paper" : "papers", "本") + tr(`, ${count(funded)} publicly funded`, `（公的資金あり ${count(funded)}本）`), bar([["money", funded], ["a", papers - funded]], most.papers)),
    cell(count(found), tr(found === 1 ? "finding" : "findings", "件の指摘")),
    budget ? cell(tr(yen(budget, "en"), yen(budget, "ja")), "", bar([["money", budget]], most.budget))
      : cell("—", funded ? tr("budget not known", "予算額は不明") : tr("no funding found", "資金は見つからず"))
  ], {href: link});
}

function showScorecard() {
  byId("score-summary").textContent = reviews.length
    ? tr("Papers, findings and funding on this site. The papers were chosen for their critical findings, so this does not compare journals.", "このサイトに載せた論文の、指摘と資金の集計です。重大な指摘がある論文を選んで載せているため、雑誌どうしの比較には使えません。") : tr("No papers have been audited yet.", "監査した論文はまだありません。");
  const show = (id, groups) => {
    const most = {papers: Math.max(...groups.map(row => row.papers)), budget: Math.max(...groups.map(row => row.budget))};
    byId(id).replaceChildren(...groups.map(row => scoreRow(row, most)));
  };
  const key = rank.value;
  show("journals", key === "name" ? journals : [...journals].sort((a, b) => b[key] - a[key] || b.papers - a.papers));
  show("effects", effects);
}

if (reviews.length) byId("method-status").hidden = true;
else byId("ranking").hidden = true;
for (const {name, found} of journals) if (found) journal.add(new Option(name, name));
for (const [select, names, key] of [[source, sourceNames, "source"], [status, statusNames, "status"], [issue, issueNames, "issue"], [effect, effectNames, "effect"]]) {
  for (const name of Object.keys(names).filter(name => findings.some(({finding}) => finding[key] === name))) {
    const option = new Option(name, name);
    // lang.js shows this text in Japanese.
    option.dataset.ja = names[name];
    select.add(option);
  }
  // "All" and one more leave nothing to choose.
  select.hidden = select.length < 3;
}
byId("filters").hidden = !findings.length;
byId("random").hidden = findings.length < 2;

function element(name, content, properties = {}) {
  const node = document.createElement(name);
  node.append(...[content].flat());
  return Object.assign(node, properties);
}

function findingEntry({paper, finding, number}) {
  const page = "papers/" + paper.id + "/";
  const tags = [[finding.source, sourceNames, "source"], [finding.status, statusNames, "open"],
    [finding.issue, issueNames], [finding.effect, effectNames]].filter(([name]) => name)
    .map(([name, names, className = ""]) => element("li", tr(name, names[name]), {className}));
  for (const {type, doi} of paper.notices) {
    const link = element("a", tr(type, noticeNames[type]) + " ↗", {href: "https://doi.org/" + doi});
    tags.push(element("li", link, {className: "alert"}));
  }
  const links = [
    finding.audit && element("a", tr(`Audit Science finding ${finding.audit} ↗`, `Audit Science の指摘 ${finding.audit} ↗`), {href: "https://audit.science/finding/" + finding.audit}),
    finding.own && element("span", tr(`Paper Audit’s own finding ${finding.own}`, `Paper Audit 自身の指摘 ${finding.own}`)),
    finding.outside && element("a", tr(...sourceText(finding)), {href: finding.url}),
    // A figure names the funding itself.
    paper.funders && !figureOf(finding) && element("a", tr("Funding: " + paper.funders.join(", "), "資金：" + paper.funders.map(name => funderNames[name]).join("、")) + " ↗", {href: page + "#funding"})
  ].filter(Boolean);
  const text = [
    element("h3", element("a", tr(finding.title, finding.title_ja ?? finding.title), {href: page + "#finding-" + number})),
    ...(tags.length ? [element("ul", tags, {className: "tags"})] : []),
    element("p", tr(finding.summary, finding.summary_ja ?? finding.summary)),
    element("a", paper.title + " · " + paper.journal + " (" + paper.year + ") ↗", {href: page}),
    ...(links.length ? [element("div", links, {className: "links"})] : [])
  ];
  // The build drew the figure as HTML with both languages in it.
  const figure = document.createElement("template");
  figure.innerHTML = figureOf(finding);
  return figure.innerHTML ? element("article", [element("div", text), figure.content], {className: "drawn"}) : element("article", text);
}

function showResults() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  const matches = findings.filter(({paper, finding}) => {
    if (journal.value && journal.value !== paper.journal) return false;
    if (source.value && source.value !== finding.source) return false;
    if (status.value && status.value !== finding.status) return false;
    if (issue.value && issue.value !== finding.issue) return false;
    if (effect.value && effect.value !== finding.effect) return false;
    if (place.value && !paper.places.includes(place.value)) return false;
    // "none" is for papers without public funding. A budget of 0 is not known.
    if (amount.value && (amount.value === "none" ? paper.funders : !within(paper.budget, amount.value))) return false;
    const text = [paper.title, paper.journal, paper.doi, paper.year, finding.title, finding.summary, finding.title_ja, finding.summary_ja,
      finding.audit, finding.source, sourceNames[finding.source], finding.by, finding.status, statusNames[finding.status], ...(paper.funders ?? []).flatMap(name => [name, funderNames[name]])].join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });
  // Papers without a known budget come last either way.
  const budget = ({paper}) => paper.budget || 0;
  matches.sort({
    new: (a,b) => b.paper.year - a.paper.year,
    old: (a,b) => a.paper.year - b.paper.year,
    most: (a,b) => budget(b) - budget(a),
    least: (a,b) => !budget(a) - !budget(b) || budget(a) - budget(b),
    // By who made the finding, with the newest first in each group.
    ...Object.fromEntries(["audit", "own", "outside"].map(key => [key, (a,b) => !a.finding[key] - !b.finding[key] || b.paper.year - a.paper.year]))
  }[sort.value]);
  byId("results").replaceChildren(...(all ? matches : matches.slice(0, first)).map(findingEntry));
  const rest = all ? 0 : matches.length - first;
  more.hidden = rest <= 0;
  more.textContent = tr(`Show ${rest} more`, `残り${rest}件を表示`);
  byId("matches").textContent = tr(`${count(matches.length)} of ${count(findings.length)} findings`, `${count(findings.length)}件中 ${count(matches.length)}件`);
  empty.hidden = !!matches.length;
  const searching = !!(query.value.trim() || filters.some(select => select.value));
  empty.querySelector("h3").textContent = searching ? tr("No matching findings.", "一致する指摘はありません。") : tr("Nothing to report.", "報告する指摘はありません。");
  empty.querySelector("p").textContent = reviews.length
    ? (searching ? tr("Try a different search.", "別の言葉で検索してください。") : tr("No findings have been published.", "公開した指摘はありません。"))
    : tr("No papers have been audited yet.", "監査した論文はまだありません。");
  clear.hidden = !searching;
}

function setTitle() {
  const open = ["methodology", "scorecard"].find(id => !byId(id).hidden);
  const names = {methodology: tr("Methodology", "方法"), scorecard: tr("Scorecard", "集計")};
  document.title = "Paper Audit — " + (names[open] ?? tr("AI review", "AIレビュー"));
}

function route() {
  const [page, options] = location.hash.slice(1).split("?");
  const overview = !["methodology","scorecard"].includes(page);
  byId("overview").hidden = !overview;
  byId("methodology").hidden = page !== "methodology";
  byId("scorecard").hidden = page !== "scorecard";
  const current = overview ? "findings" : page;
  document.querySelector("nav [aria-current]")?.removeAttribute("aria-current");
  document.querySelector('nav a[href="#' + current + '"]').setAttribute("aria-current", "page");
  setTitle();
  if (overview) {
    const chosen = new URLSearchParams(options);
    for (const field of fields) {
      field.value = chosen.get(field.id) ?? "";
      // A select that has no such option is now empty. Go back to its first one.
      if (field.selectedIndex === -1) field.selectedIndex = 0;
    }
    all = !!history.state?.all;
    showResults();
  }
  if (page === "search" || page === "findings") {
    byId("findings").scrollIntoView();
    if (page === "search") query.focus({preventScroll:true});
  } else window.scrollTo(0,0);
}

function focusSearch() {
  if (byId("overview").hidden) location.hash = "search";
  else query.focus();
}
byId("search-link").onclick = e => { e.preventDefault(); focusSearch(); };
document.addEventListener("keydown", e => {
  if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && e.target !== query) {
    e.preventDefault();
    focusSearch();
  }
});
// Shows what was chosen and keeps it in the address, so that it is all still there on coming back from a paper's page.
// Without that, the browser puts the choices back into the controls by itself, and the cards do not follow.
function choose(long) {
  all = long;
  showResults();
  const chosen = new URLSearchParams(fields.filter(field => field === sort ? sort.selectedIndex : field.value.trim()).map(field => [field.id, field.value]));
  history.replaceState({all}, "", ("#findings?" + chosen).replace(/\?$/, ""));
}
query.form.onsubmit = e => e.preventDefault();
query.oninput = () => choose(false);
for (const select of [...filters, sort]) select.onchange = query.oninput;
rank.onchange = showScorecard;
clear.onclick = () => {
  for (const field of [query, ...filters]) field.value = "";
  choose(false);
};
function showAll() {
  choose(true);
  return byId("results").children;
}
more.onclick = () => showAll()[first].querySelector("a").focus({preventScroll:true});
byId("random").onclick = () => {
  const items = showAll();
  if (items.length) items[Math.floor(Math.random() * items.length)].scrollIntoView({block:"center"});
};
window.addEventListener("hashchange", route);
document.addEventListener("paper-audit-lang", () => { setTitle(); showScorecard(); showResults(); });
showScorecard();
route();
