// Filters and sorts a list that the build wrote. Each row has its values in data attributes named after
// the controls. Several values are joined with "|".
import { within, yen } from "./money.js";

const byId = id => document.getElementById(id);
const form = document.querySelector(".filters");
// A paper with many authors has the end of its list in a <details>.
const [list, rest] = document.querySelectorAll(".rows");
const room = list.childElementCount;
const rows = [...list.children, ...(rest?.children ?? [])];
const { q, place, sort } = form.elements;
const selects = [...form.querySelectorAll("select")].filter(select => select !== sort);
const fields = [q, ...selects, sort].filter(Boolean);
const first = sort.value;

const amount = row => Number(row.dataset.amount) || 0;
const position = row => [...place.options].findIndex(option => option.value === row.dataset.place);
// Papers with a finding from a source that passes the test come first.
const from = test => (a, b) => b.dataset.by.split("|").some(test) - a.dataset.by.split("|").some(test);
const [audit, own] = ["Audit Science", "Paper Audit’s own"].map(source => name => name === source);
// Array.sort is stable, so rows that tie keep the page's own order.
const orders = {
  page: () => 0,
  new: (a, b) => b.dataset.year - a.dataset.year,
  old: (a, b) => a.dataset.year - b.dataset.year,
  most: (a, b) => amount(b) - amount(a),
  // Rows without a known amount come last either way.
  least: (a, b) => !amount(a) - !amount(b) || amount(a) - amount(b),
  audit: from(audit),
  own: from(own),
  outside: from(name => name && !audit(name) && !own(name)),
  place: (a, b) => position(a) - position(b) || amount(b) - amount(a),
  name: (a, b) => a.dataset.name.localeCompare(b.dataset.name, "en")
};

function show() {
  const ja = document.documentElement.lang === "ja";
  const words = q ? q.value.toLowerCase().trim().split(/\s+/) : [];
  const matches = rows.filter(({ dataset }) => words.every(word => dataset.search.includes(word))
    && selects.every(({ name, value }) => !value || dataset[name].split("|").includes(value)
      || (name === "amount" && within(Number(dataset.amount), value)))).sort(orders[sort.value]);
  list.replaceChildren(...(rest ? matches.slice(0, room) : matches));
  if (rest) {
    const more = matches.slice(room);
    rest.replaceChildren(...more);
    const details = rest.closest("details");
    details.hidden = !more.length;
    details.querySelector("summary").textContent = ja ? `残り${more.length}人を表示` : `${more.length} more ${more.length === 1 ? "author" : "authors"}`;
  }

  const count = byId("list-count");
  if (count) {
    count.textContent = form.dataset.of === "people"
      ? (ja ? `${rows.length}人中 ${matches.length}人` : `${matches.length} of ${rows.length} people`)
      : (ja ? `${rows.length}本中 ${matches.length}本` : `${matches.length} of ${rows.length} papers`);
    byId("list-clear").hidden = !fields.some(field => field !== sort && field.value);
    byId("list-empty").hidden = matches.length > 0;
  }
  if (byId("funding-total")) showTotal(matches, ja);

  const url = new URL(location.href);
  for (const { name, value } of fields) {
    if (value && !(name === "sort" && value === first)) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  }
  history.replaceState(null, "", url);
}

// With a funder chosen, add up that funder's projects only, not everything the papers name.
// Several papers can name one project. Its number makes it count once.
function showTotal(matches, ja) {
  const { value, selectedOptions } = form.elements.funder;
  const parts = matches.flatMap(row => row.dataset.parts.split("|").filter(Boolean).map(part => part.split(":")))
    .filter(([name]) => !value || name === value);
  const amounts = new Map(parts.map(([, amount, project]) => [project, Number(amount)]));
  const total = [...amounts.values()].reduce((sum, amount) => sum + amount, 0);
  const projects = amounts.size;
  const of = value ? selectedOptions[0].textContent + (ja ? "：" : ": ") : "";
  byId("funding-total").textContent = of + (!projects ? (ja ? "分かっている予算額はありません" : "No known budgets")
    : ja ? `予算額が公表されている${projects}課題の合計 ${yen(total, "ja")}`
    : `${yen(total, "en")} across ${projects} ${projects === 1 ? "project" : "projects"} with a published budget`);
}

const asked = new URLSearchParams(location.search);
for (const field of fields) {
  if (!asked.has(field.name)) continue;
  field.value = asked.get(field.name);
  // An unknown option leaves a select empty. Go back to its first option.
  if (field.selectedIndex === -1) field.selectedIndex = 0;
}
form.hidden = false;
if (byId("list-summary")) byId("list-summary").hidden = false;
form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", show);
byId("list-clear")?.addEventListener("click", () => {
  for (const field of fields) if (field !== sort) field.value = "";
  show();
});
document.addEventListener("paper-audit-lang", show);
show();
