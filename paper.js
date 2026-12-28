import { reviews } from "./reviews.js";

const byId = id => document.getElementById(id);
const query = byId("q");
const journal = byId("journal");
const sort = byId("sort");
const clear = byId("clear");
const empty = byId("empty");
const findings = reviews.flatMap(paper => paper.findings.map((finding, i) => ({paper, finding, number: i + 1})));
const count = n => n.toLocaleString("en-US");
byId("paper-count").textContent = count(reviews.length);
byId("finding-count").textContent = count(findings.length);

if (reviews.length) {
  byId("score-summary").textContent = "Completed reviews by journal";
  byId("method-status").hidden = true;
  for (const name of [...new Set(reviews.map(p => p.journal))].sort()) {
    const papers = reviews.filter(p => p.journal === name);
    const n = papers.reduce((total, p) => total + p.findings.length, 0);
    const row = document.createElement("a");
    row.href = n ? "#findings?journal=" + encodeURIComponent(name) : "papers/";
    row.textContent = name + " · " + count(papers.length) + " audited · " + count(n) + " findings";
    byId("journals").append(row);
    if (n) journal.add(new Option(name, name));
  }
}
byId("filters").hidden = !findings.length;
byId("random").hidden = findings.length < 2;

function showResults() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  const matches = findings.filter(({paper, finding}) => {
    if (journal.value && journal.value !== paper.journal) return false;
    const text = [paper.title, paper.journal, paper.doi, paper.year, finding.title, finding.summary].join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });
  matches.sort((a,b) => (a.paper.year - b.paper.year) * (sort.value === "new" ? -1 : 1));
  byId("results").replaceChildren(...matches.map(({paper, finding, number}) => {
    const article = document.createElement("article");
    const title = document.createElement("h3");
    const link = document.createElement("a");
    const summary = document.createElement("p");
    const source = document.createElement("a");
    link.href = "papers/" + paper.id + "/#finding-" + number;
    link.textContent = finding.title;
    title.append(link);
    summary.textContent = finding.summary;
    source.href = "papers/" + paper.id + "/";
    source.textContent = paper.title + " · " + paper.journal + " (" + paper.year + ") ↗";
    article.append(title, summary, source);
    return article;
  }));
  empty.hidden = !!matches.length;
  const searching = !!(query.value.trim() || journal.value);
  empty.querySelector("h3").textContent = searching ? "No matching findings." : "Nothing to report.";
  empty.querySelector("p").textContent = reviews.length
    ? (searching ? "Try a different search." : "No findings have been published.")
    : "No papers have been audited yet.";
  clear.hidden = !searching;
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
  document.title = "Paper Audit — " + (overview ? "AI review" : byId(page).querySelector("h1").textContent);
  if (overview) {
    journal.value = new URLSearchParams(options).get("journal") || "";
    query.value = "";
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
query.form.onsubmit = e => { e.preventDefault(); showResults(); };
query.oninput = journal.onchange = sort.onchange = showResults;
clear.onclick = () => {
  query.value = journal.value = "";
  showResults();
  query.focus();
};
byId("random").onclick = () => {
  const items = byId("results").children;
  if (items.length) items[Math.floor(Math.random() * items.length)].scrollIntoView({block:"center"});
};
window.addEventListener("hashchange", route);
route();
