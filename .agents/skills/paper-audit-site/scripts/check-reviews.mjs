// Read a candidate or batch without writing drafts into Git or the Pages build.
import { readFileSync } from "node:fs";
import { prepareReviews } from "../../../../scripts/build.js";

const paperKeys = new Set(["id", "doi", "title", "journal", "year", "reviewer", "reviewed", "checked", "notice", "findings"]);
const findingKeys = new Set(["title", "summary", "title_ja", "summary_ja", "issue", "effect", "audit", "own", "outside", "source", "status", "dated", "url", "by"]);

function checkFields(value, allowed, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${path} にオブジェクトが必要です。`);
  }
  // Unknown keys can contain private identifiers. Report only their location.
  if (Object.keys(value).some(key => !allowed.has(key))) {
    throw new Error(`${path} に公開形式で使わない項目があります。`);
  }
}

function validate(input) {
  const rows = Array.isArray(input) ? input : [input];
  for (const [i, paper] of rows.entries()) {
    checkFields(paper, paperKeys, `reviews[${i}]`);
    if (Array.isArray(paper.findings)) {
      paper.findings.forEach((finding, j) => checkFields(finding, findingKeys, `reviews[${i}].findings[${j}]`));
    }
  }

  // Use the production validator, but keep the submitted DOI and page IDs out of logs.
  try {
    return prepareReviews(rows);
  } catch (error) {
    if (error.message.startsWith("Duplicate DOI")) throw new Error("入力内で DOI が重複しています。");
    if (error.message.startsWith("Duplicate page ID")) throw new Error("入力内でページ ID が重複しています。");
    if (error.message.startsWith("Duplicate finding")) throw new Error("入力内で指摘の番号が重複しています。");
    const path = error.message.match(/reviews\[\d+\](?:\.[a-z_]+(?:\[\d+\])?)*/i)?.[0] ?? "入力";
    if (error.message.startsWith("Invalid date")) throw new Error(`${path} は実在する日付（YYYY-MM-DD）にしてください。`);
    if (error.message.startsWith("Invalid publication year")) throw new Error(`${path}.year は4桁で指定してください。`);
    if (error.message.startsWith("Invalid DOI")) throw new Error(`${path}.doi の形式を確認してください。`);
    if (error.message.startsWith("Invalid page ID")) throw new Error(`${path}.id は公開 URL に使えない形式です。`);
    if (error.message.startsWith("Unknown label")) throw new Error(`${path} は labels.js にある語にしてください。`);
    throw new Error(`${path} の必須項目または形式を確認してください。`);
  }
}

try {
  if (process.stdin.isTTY) throw new Error("標準入力から原稿の JSON を渡してください。");
  const papers = validate(JSON.parse(readFileSync(0, "utf8")));
  const findings = papers.reduce((total, paper) => total + paper.findings.length, 0);
  console.log(`形式確認済み　論文 ${papers.length} 報、指摘 ${findings} 件。公開可否は未判定です。`);
} catch (error) {
  console.error(error instanceof SyntaxError ? "入力を JSON として読み込めません。" : error.message);
  process.exitCode = 1;
}
