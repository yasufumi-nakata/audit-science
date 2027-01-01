import assert from "node:assert/strict";
import test from "node:test";
import { missing, readCsv, report } from "../scripts/check-notices.js";

const papers = [{
  id: "10.1000-a", doi: "10.1000/A", title: "Paper [A]", journal: "Journal", year: 2024,
  notices: [{ type: "Correction published", doi: "10.1000/a" }]
}];
const notice = (type, doi, paper = "10.1000/a") => ({ paper, type, doi, source: "Crossref" });
const kinds = (...notices) => missing(papers, notices).map(({ kind, doi }) => [kind, doi]);

test("reports only the notices that the site lacks, each once", () => {
  assert.deepEqual(kinds(notice("correction", "10.1000/A"), notice("new_version", "10.1000/v2"), notice("retraction", "10.1000/r", "10.1000/other")), []);
  assert.deepEqual(kinds(notice("erratum", "10.1000/e"), notice("Correction", "10.1000/E"), notice("Expression of concern", "")), [["訂正", "10.1000/e"], ["懸念表明", ""]]);
  // At the same DOI as the correction that the site shows.
  assert.deepEqual(kinds(notice("retraction", "10.1000/a")), [["撤回", "10.1000/a"]]);
});

test("writes an issue only when there is something to report", () => {
  assert.equal(report([]), "");
  const text = report(missing(papers, [notice("retraction", "10.1000/r"), notice("correction", "")]));
  assert.match(text, /告知が2件見つかりました/);
  assert.match(text, /- \*\*撤回\*\*：\[Paper \\\[A\\\]\]\(https:\/\/www\.yasufumi\.net\/audit-science\/papers\/10\.1000-a\/\).*https:\/\/doi\.org\/10\.1000\/r（Crossref の記録）/);
  assert.match(text, /- \*\*訂正\*\*：.*DOI なし/);
});

test("reads commas, quotes and line breaks inside a field", () => {
  assert.deepEqual(readCsv('Title,Notes,OriginalPaperDOI\r\n"A, ""B""","one\r\ntwo",10.1000/a\r\nC,,\r\n'), [
    { Title: 'A, "B"', Notes: "one\r\ntwo", OriginalPaperDOI: "10.1000/a" }, { Title: "C", Notes: "", OriginalPaperDOI: "" }
  ]);
});
