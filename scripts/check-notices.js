// Prints, as the Japanese text of an issue, the notices on the site's papers that Crossref or Retraction Watch list and the site lacks.
// .github/workflows/notices.yml runs it every week. It changes nothing on the site, because someone has to read the notice first.
// Usage: node scripts/check-notices.js retraction_watch.csv
import { readFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { reviews } from "../reviews.js";
import { prepareReviews } from "./build.js";

// The types of both lists, in lower case with underscores.
const kinds = {
  retraction: "撤回", removal: "撤回", withdrawal: "撤回", partial_retraction: "一部撤回", reinstatement: "撤回の取消し",
  expression_of_concern: "懸念表明", correction: "訂正", corrigendum: "訂正", erratum: "訂正", addendum: "補足", clarification: "補足"
};

// Notes in Retraction Watch's list can hold commas, quotes and line breaks.
export function readCsv(text) {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"([^"]*(?:""[^"]*)*)"|([^,\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push((quoted?.replaceAll('""', '"') ?? plain).trim());
    if (end !== ",") rows.push([]);
  }
  const [names, ...items] = rows.filter(row => row.length > 1);
  return items.map(row => Object.fromEntries(names.map((name, i) => [name, row[i]])));
}

export function missing(papers, notices) {
  const byDoi = new Map(papers.map(paper => [paper.doi.toLowerCase(), paper]));
  const found = new Map();
  for (const { paper: of, type, doi, source } of notices) {
    const paper = byDoi.get(of.toLowerCase());
    const name = type.toLowerCase().replaceAll(" ", "_");
    // A new version or edition is not a notice.
    if (!paper || name.startsWith("new_")) continue;
    const kind = kinds[name] ?? type;
    // Some journals put every notice at the paper's own DOI, so a known correction there must not hide a retraction.
    const known = paper.notices.some(notice => notice.doi.toLowerCase() === doi.toLowerCase() && (notice.type === "Retraction published") === (kind === "撤回"));
    const key = [paper.id, kind, doi.toLowerCase()].join(" ");
    if (!known && !found.has(key)) found.set(key, { paper, kind, doi, source });
  }
  return [...found.values()];
}

export function report(found) {
  if (!found.length) return "";
  return `掲載中の論文に、サイトにまだ載せていない雑誌の告知が${found.length}件見つかりました。

${found.map(({ paper, kind, doi, source }) => `- **${kind}**：[${paper.title.replace(/[\\`*_[\]<>]/g, "\\$&")}](https://www.yasufumi.net/audit-science/papers/${paper.id}/)（${paper.journal}、${paper.year}年）。告知：${doi ? `https://doi.org/${doi}` : `DOI なし（論文は https://doi.org/${paper.doi}）`}（${source} の記録）`).join("\n")}

告知を読み、どの箇所についてのものかを確かめてから、\`reviews.js\` の \`notice\` に足してください。ほかの出典の指摘（\`outside\`）は、まだ対応がないものだけを載せる決まりなので、外してください。撤回のときは、論文を外すか、撤回と示して残すかを決めてください。
`;
}

async function crossref(dois) {
  const query = new URLSearchParams({ filter: dois.map(doi => "doi:" + doi).join(), select: "DOI,updated-by", rows: dois.length });
  for (let wait = 5; ; wait *= 4) {
    const response = await fetch("https://api.crossref.org/works?" + query).catch(error => error);
    if (response.ok) {
      const { items } = (await response.json()).message;
      const absent = dois.filter(doi => !items.some(item => item.DOI.toLowerCase() === doi.toLowerCase()));
      if (absent.length) throw new Error(`Crossref has no record of ${absent.join(", ")}`);
      return items.flatMap(item => (item["updated-by"] ?? []).map(({ type, DOI }) => ({ paper: item.DOI, type, doi: DOI, source: "Crossref" })));
    }
    if (wait > 80) throw new Error(`Crossref did not answer: ${response.status ?? response}`);
    await setTimeout(wait * 1000);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const papers = prepareReviews(reviews);
  const notices = [];
  for (let i = 0; i < papers.length; i += 50) notices.push(...await crossref(papers.slice(i, i + 50).map(({ doi }) => doi)));
  const listed = readCsv(await readFile(process.argv[2], "utf8"));
  for (const name of ["OriginalPaperDOI", "RetractionNature", "RetractionDOI"]) {
    if (!(name in (listed[0] ?? {}))) throw new Error(`Retraction Watch's list has no ${name}`);
  }
  // Where a notice has no DOI, the list says nothing or "unavailable".
  for (const { OriginalPaperDOI: paper = "", RetractionNature: type = "", RetractionDOI: doi } of listed) {
    notices.push({ paper, type, doi: /^10\.\d{4,9}\/\S+$/.test(doi) ? doi : "", source: "Retraction Watch" });
  }
  const found = missing(papers, notices);
  console.error(`${papers.length} papers, ${listed.length} records in Retraction Watch's list, ${found.length} notices that the site lacks`);
  process.stdout.write(report(found));
}
