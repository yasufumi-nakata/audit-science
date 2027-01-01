import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import * as people from "../authors.js";
import { buildSite, prepareAuthors, prepareFunding, prepareReviews } from "../scripts/build.js";
import { drawFigure } from "../scripts/figure.js";
import { figures } from "../figures.js";
import { funding } from "../funding.js";
import { figureKey } from "../labels.js";
import { within, yen } from "../money.js";
import { reviews } from "../reviews.js";

const paper = {
  title: 'Test <title> & "quotes"', journal: "Test journal", year: 2025,
  doi: "https://doi.org/10.0000/Test.1", reviewer: "Example AI <model>",
  reviewed: "2026-12-29", findings: []
};

// Without the version in their address, which has its own test.
const scripts = html => [...html.matchAll(/<script\b[^>]*>/g)].map(([tag]) => tag.replace(/\?v=[0-9a-f]{10}(?=")/, ""));
// The text a reader of one language sees: the other language's elements are hidden by paper.css.
const inLanguage = (html, lang) => html.replace(new RegExp(`<span lang="${lang === "en" ? "ja" : "en"}">.*?</span>`, "g"), "")
  .replace(new RegExp(`<span lang="${lang}">(.*?)</span>`, "g"), "$1");

async function site(t, items, options) {
  const dir = await mkdtemp(join(tmpdir(), "paper-audit-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildSite(items, dir, options);
  return dir;
}
// The value that a generated module exports.
const data = async (dir, name) => JSON.parse((await readFile(join(dir, name), "utf8")).replace(/^export const \w+ = /, "").replace(/;\n$/, ""));
const budgetOf = row => row.funders.flatMap(funder => funder.items).filter(item => item.amount && !item.shared).reduce((sum, item) => sum + item.amount, 0);

const imported = {
  ...paper, doi: "10.0000/imported", notice: { type: "Correction published", doi: "10.0000/notice" },
  findings: [
    { title: "One <b>", summary: "First & text", title_ja: "一つ目 <b>", summary_ja: "本文 & 説明", issue: "Data duplication", effect: "Changes outcome", audit: 12 },
    { title: "Two", summary: "Second text", issue: "Image duplication", effect: "Undermines a key figure", audit: 34 }
  ]
};

test("empty data yields an empty archive and no paper directories", async t => {
  const dir = await site(t, []);
  assert.deepEqual(await readdir(join(dir, "papers")), ["index.html"]);
  assert.match(await readFile(join(dir, "papers/index.html"), "utf8"), /No papers have been audited/);
  assert.equal(await readFile(join(dir, "reviews.js"), "utf8"), "export const reviews = [];\n");
});

test("one static URL per review, including zero findings and multiple findings", async t => {
  const another = {
    ...paper, id: "000002", doi: "10.0000/test-2", title: "Second test",
    findings: [{title: "First", summary: "A < B"}, {title: "Second", summary: "B & C"}]
  };
  const dir = await site(t, [paper, another]);
  const read = name => readFile(join(dir, name), "utf8");
  const home = await read("index.html");
  assert.match(home, /id="paper-count">2</);
  assert.match(home, /id="finding-count">2</);
  const archive = await read("papers/index.html");
  assert.match(archive, /href="\.\/10\.0000-test\.1\/"/);
  assert.match(archive, /href="\.\/000002\/"/);
  const noFindings = await read("papers/10.0000-test.1/index.html");
  assert.match(noFindings, /Test &lt;title&gt; &amp; &quot;quotes&quot;/);
  assert.match(noFindings, /This review recorded no findings/);
  assert.match(noFindings, /href="https:\/\/doi.org\/10\.0000\/Test.1"/);
  const multi = await read("papers/000002/index.html");
  assert.match(multi, /href="https:\/\/www.yasufumi.net\/audit-science\/papers\/000002\/"/);
  assert.match(multi, /href="\.\.\/\.\.\/paper\.css\?v=/);
  assert.equal(multi.match(/<article /g).length, 2);
  assert.match(multi, /<article id="finding-2">/);
  assert.match(multi, /A &lt; B/);
  assert.match(multi, /B &amp; C/);
  assert.deepEqual(scripts(multi), ['<script src="../../lang.js">']);

  await buildSite([{...another, title: "Updated test"}], dir);
  assert.deepEqual((await readdir(join(dir, "papers"))).sort(), ["000002", "index.html"]);
  assert.match(await read("papers/000002/index.html"), /Updated test/);
  assert.match(await read("index.html"), /id="paper-count">1</);
  assert.match(await read("index.html"), /id="finding-count">2</);
});

test("permalinks survive reordering, title edits and DOI formatting", () => {
  const other = {...paper, doi: "10.0000/second"};
  const [first] = prepareReviews([paper, other]);
  const [, last] = prepareReviews([other, {...paper, title: "Edit", doi: "doi:10.0000/TEST.1"}]);
  assert.equal(first.id, last.id);
});

test("fail the build on duplicate, unsafe or incomplete inputs", () => {
  assert.throws(() => prepareReviews([paper, {...paper, doi: "10.0000/test.1"}]), /Duplicate DOI/);
  assert.throws(() => prepareReviews([paper, {...paper, doi: "10.0000/second", id: "10.0000-test.1"}]), /Duplicate page ID/);
  assert.throws(() => prepareReviews([{...paper, id: "../outside"}]), /Invalid page ID/);
  assert.throws(() => prepareReviews([{...paper, doi: "no DOI"}]), /Invalid DOI/);
  assert.throws(() => prepareReviews([{...paper, findings: [{title: "Test"}]}]), /summary/);
  assert.throws(() => prepareReviews([{...paper, reviewer: " "}]), /reviewer/);
  assert.throws(() => prepareReviews([{...paper, checked: " "}]), /checked/);
  assert.throws(() => prepareReviews([{...paper, reviewed: "2026-02-30"}]), /Invalid date in reviews\[0\]\.reviewed/);
  assert.throws(() => prepareReviews([{...paper, reviewed: "29/12/2026"}]), /Invalid date in reviews\[0\]\.reviewed/);
  const [first, second] = imported.findings;
  const withFinding = changes => () => prepareReviews([{...imported, findings: [{...first, ...changes}]}]);
  assert.throws(withFinding({summary_ja: undefined}), /summary_ja/);
  assert.throws(withFinding({issue: "Fraud"}), /Unknown label in reviews\[0\]\.findings\[0\]\.issue/);
  assert.throws(withFinding({effect: "toString"}), /Unknown label/);
  assert.throws(withFinding({audit: "12"}), /Invalid number in reviews\[0\]\.findings\[0\]\.audit/);
  assert.throws(() => prepareReviews([{...imported, findings: [first, {...second, audit: 12}]}]), /Duplicate finding 12/);
  assert.throws(() => prepareReviews([{...imported, notice: {type: "Retracted?", doi: "10.0000/notice"}}]), /Unknown label/);
  assert.throws(() => prepareReviews([{...imported, notice: {type: "Correction published", doi: "notice"}}]), /Invalid DOI/);
  assert.throws(() => prepareReviews([{...imported, notice: [imported.notice, {type: "Correction published", doi: "notice"}]}]), /Invalid DOI/);
});

test("every page says who reviewed, what a person checked and what a finding is not", async t => {
  const checkedPaper = {...paper, id: "000003", doi: "10.0000/test-3", checked: "The editor compared finding 1 with Figure 2.",
    findings: [{title: "One", summary: "Text"}]};
  const dir = await site(t, [paper, checkedPaper]);
  const read = name => readFile(join(dir, name), "utf8");
  for (const name of ["papers/10.0000-test.1/index.html", "papers/000003/index.html"]) {
    const html = inLanguage(await read(name), "en");
    assert.match(html, /How this review was made/);
    assert.match(html, /Written by<\/dt><dd>Example AI &lt;model&gt;<\/dd>/);
    assert.match(html, /<time datetime="2026-12-29">2026-12-29<\/time>/);
    assert.match(html, /not allegations of misconduct, fraud or intent/);
    assert.match(html, /Not affiliated with Audit Science/);
    assert.match(html, /href="\.\.\/\.\.\/#methodology"/);
  }
  const unchecked = inLanguage(await read("papers/10.0000-test.1/index.html"), "en");
  assert.match(unchecked, /Checked by the editor<\/dt><dd>Not checked\. Published as the AI wrote it\.<\/dd>/);
  assert.match(unchecked, /The editor has not checked them\./);
  const checkedPage = inLanguage(await read("papers/000003/index.html"), "en");
  assert.match(checkedPage, /Checked by the editor<\/dt><dd>The editor compared finding 1 with Figure 2\.<\/dd>/);
  assert.doesNotMatch(checkedPage, /The editor has not checked them/);
  assert.match(checkedPage, /issues\/new\?title=Correction%3A%2010\.0000%2Ftest-3/);
  const japanese = inLanguage(await read("papers/10.0000-test.1/index.html"), "ja");
  assert.match(japanese, /編集者の確認<\/dt><dd>未確認。AIが書いたまま公開しています。<\/dd>/);
  assert.match(japanese, /著者の不正や意図を主張するものではありません/);
  assert.match(japanese, /編集者も確認していません/);
  assert.doesNotMatch(inLanguage(await read("papers/000003/index.html"), "ja"), /編集者も確認していません/);
  const archive = await read("papers/index.html");
  assert.match(archive, /This site makes no allegation of misconduct/);
  assert.match(archive, /出典ごとに監査者が異なります/);
  const home = await read("index.html");
  assert.match(home, /the editor has not checked every one/);
  assert.match(home, /does not check every one/);
  assert.match(home, /not affiliated with or endorsed by Audit Science/);
  assert.match(home, /id="disclosure"><span lang="en">The auditor differs by source\./);
  assert.match(home, /<span lang="ja">出典ごとに監査者が異なります。/);
  assert.match(home, /This site makes no allegation of misconduct/);
  assert.match(home, /Who audited them differs by source/);
  assert.match(home, /監査者は出典ごとに異なり/);
  // The day for Audit Science, then the day for the other sources.
  assert.equal(home.match(/as read on \d{4}-\d{2}-\d{2}/g).length, 2);
  assert.equal(home.match(/（\d{4}-\d{2}-\d{2} 時点）/g).length, 2);
  assert.match(home, /issues\/new/);
  assert.match(await read("reviews.js"), /"checked":null/);
  assert.deepEqual(prepareReviews([{...paper, checked: false}])[0].checked, null);
});

test("a finding from Audit Science is credited, tagged and linked in both languages", async t => {
  const dir = await site(t, [paper, imported]);
  const source = await readFile(join(dir, "papers/10.0000-imported/index.html"), "utf8");
  const html = inLanguage(source, "en");
  const japanese = inLanguage(source, "ja");
  assert.match(html, /Findings by<\/dt><dd><a href="https:\/\/audit\.science\/">Audit Science’s AI/);
  assert.match(html, /Summaries by<\/dt><dd>Example AI &lt;model&gt;/);
  assert.match(html, /Audit Science’s AI made these findings, and another AI wrote the summaries/);
  assert.match(html, /The editor has not checked them\./);
  assert.match(japanese, /指摘は Audit Science のAIによるもので、要約はその説明をもとに別のAIが書きました/);
  assert.match(japanese, /編集者も確認していません/);
  for (const number of [12, 34]) assert.ok(html.includes(`href="https://audit.science/finding/${number}"`));
  assert.match(html, /One &lt;b&gt;/);
  assert.match(html, /<li class="source">Audit Science<\/li><li class="open">Found by AI, not confirmed<\/li><li>Data duplication<\/li><li>Changes outcome<\/li>/);
  assert.match(html, /<li class="alert"><a href="https:\/\/doi\.org\/10\.0000\/notice">Correction published ↗/);
  assert.match(japanese, /一つ目 &lt;b&gt;/);
  assert.match(japanese, /本文 &amp; 説明/);
  assert.match(japanese, /<li>データの重複<\/li><li>結論に影響<\/li>/);
  // A finding without Japanese shows in English to both.
  assert.match(japanese, /Second text/);
  assert.doesNotMatch(await readFile(join(dir, "papers/10.0000-test.1/index.html"), "utf8"), /Audit Science’s AI/);
});

test("a finding of Paper Audit's own is marked, and never credited to Audit Science", async t => {
  const own = {...paper, doi: "10.0000/own", findings: [{...imported.findings[0], audit: undefined, own: 1}]};
  const good = { type: "pairs", title: ["Test", "試験"], groups: [{ heads: ["A", "B"], rows: [["x", "1.5", "2.5"]] }] };
  const dir = await site(t, [imported, own], { figures: { 12: good, "own-1": good } });
  const source = await readFile(join(dir, "papers/10.0000-own/index.html"), "utf8");
  const html = inLanguage(source, "en");
  const japanese = inLanguage(source, "ja");
  assert.match(html, /Findings by<\/dt><dd>Paper Audit’s own AI audit<\/dd>/);
  assert.match(html, /Compared with the paper and written by<\/dt><dd>Example AI &lt;model&gt;/);
  assert.match(html, /<div class="own">Paper Audit’s own finding 1<\/div>/);
  assert.match(html, /<li class="source">Paper Audit’s own<\/li><li class="open">Found by AI, not confirmed<\/li>/);
  assert.match(html, /AI that the editor of this site runs made these findings/);
  assert.match(html, /The editor has not checked them\./);
  assert.match(japanese, /Paper Audit 自身の指摘 1/);
  assert.match(japanese, /指摘は、このサイトの編集者が動かしているAIが/);
  assert.doesNotMatch(source, /audit\.science\/finding|Audit Science’s AI|Audit Science のAI/);
  assert.match(source, /<figure class="figure /);
  // Findings from Audit Science keep their own wording and link.
  assert.doesNotMatch(await readFile(join(dir, "papers/10.0000-imported/index.html"), "utf8"), /class="own"|own AI audit/);
  assert.deepEqual(Object.keys(await data(dir, "figures.js")), ["12", "own-1"]);
  const withOwn = changes => () => prepareReviews([{...own, findings: [{...own.findings[0], ...changes}]}]);
  assert.throws(withOwn({own: "1"}), /Invalid number in .*\.own/);
  assert.throws(withOwn({own: 0}), /Invalid number in .*\.own/);
  assert.throws(withOwn({audit: 12}), /Two sources/);
  assert.throws(() => prepareReviews([own, {...own, doi: "10.0000/own-2"}]), /Duplicate finding own-1/);
});

test("a finding from another source names it, links to it and says how far it is confirmed", async t => {
  const finding = (outside, source, status, more) => ({ ...imported.findings[0], audit: undefined, title: `Outside ${outside}`, outside, source, status, dated: "2026-03-31", url: `https://example.com/${outside}?a=1&b=2`, ...more });
  const from = (name, findings, more) => ({ ...paper, doi: `10.0000/${name}`, findings, ...more });
  const items = [
    from("university", [finding(1, "Kyoto University", "Institutional finding")], { notice: [{ type: "Correction published", doi: "10.0000/c" }, { type: "Expression of concern published", doi: "10.0000/e" }] }),
    from("site", [finding(2, "Audit Academia", "Found by AI, not confirmed", { by: "@user, model" })]),
    from("reader", [finding(3, "Anonymous reader", "Public comment, confirmed by a correction", { by: ["in the correction", "訂正"] })])
  ];
  const dir = await site(t, [imported, ...items]);
  const read = async (name, lang) => inLanguage(await readFile(join(dir, `papers/10.0000-${name}/index.html`), "utf8"), lang);
  const university = await read("university", "en");
  assert.match(university, /<li class="source">Kyoto University<\/li><li class="confirmed">Institutional finding<\/li>/);
  assert.match(university, /Findings by<\/dt><dd><a href="https:\/\/example\.com\/1\?a=1&amp;b=2">Kyoto University ↗/);
  assert.match(university, /<a href="https:\/\/example\.com\/1\?a=1&amp;b=2">Source: Kyoto University, 2026-03-31 ↗/);
  assert.match(university, /This site did not make them\./);
  assert.match(university, /does not say whom the institution held responsible/);
  // Both notices, in the order of the data.
  assert.match(university, /doi\.org\/10\.0000\/c">Correction published ↗<\/a><\/li><li class="alert"><a href="https:\/\/doi\.org\/10\.0000\/e">Expression of concern published ↗/);
  assert.match(await read("university", "ja"), /出典：京都大学、2026-03-31 ↗/);
  assert.match(await read("university", "ja"), /<li class="confirmed">機関認定<\/li>/);
  const academia = await read("site", "en");
  assert.match(academia, /<li class="source">Audit Academia<\/li><li class="open">Found by AI, not confirmed<\/li>/);
  assert.match(academia, /Source: Audit Academia \(@user, model\), 2026-03-31 ↗/);
  assert.match(academia, /not allegations of misconduct, fraud or intent by any author/);
  assert.match(await read("reader", "en"), /<li class="confirmed">Public comment, confirmed by a correction<\/li>/);
  assert.match(await read("reader", "ja"), /出典：匿名の読者（訂正）、2026-03-31 ↗/);
  // None of them looks like a finding of Audit Science or of this site.
  for (const name of ["university", "site", "reader"]) assert.doesNotMatch(await read(name, "en"), /audit\.science\/finding|Audit Science’s AI|own AI audit|Paper Audit’s own/, name);
  // The list of papers filters by source and by status, with only the options that it needs.
  const list = await readFile(join(dir, "papers/index.html"), "utf8");
  assert.deepEqual(controls(list).get("by"), ["Audit Science", "Audit Academia", "Kyoto University", "Anonymous reader"]);
  assert.deepEqual(controls(list).get("status"), ["Found by AI, not confirmed", "Public comment, confirmed by a correction", "Institutional finding"]);
  const withOutside = changes => () => prepareReviews([from("site", [finding(2, "Audit Academia", "Found by AI, not confirmed", changes)])]);
  for (const [changes, message] of [
    [{ source: "Somewhere" }, /Unknown label in .*\.source/], [{ source: undefined }, /\.source/], [{ status: "Proved" }, /Unknown label in .*\.status/],
    [{ dated: "2026-02-30" }, /Invalid date in .*\.dated/], [{ url: "http://example.com/" }, /Invalid link/], [{ url: "javascript:alert(1)" }, /Invalid link/],
    [{ url: undefined }, /\.url/], [{ by: " " }, /\.by/], [{ outside: 0 }, /Invalid number/], [{ own: 1 }, /Two sources/]
  ]) assert.throws(withOutside(changes), message);
  assert.throws(() => prepareReviews([items[0], from("again", [finding(1, "Audit Academia", "Found by AI, not confirmed")])]), /Duplicate finding outside-1/);
});

test("the published data gives every finding a source, a type, an effect and both languages", async t => {
  const dir = await site(t, reviews, { funding, figures });
  const read = name => readFile(join(dir, name), "utf8");
  const papers = prepareReviews(reviews);
  const home = await read("index.html");
  assert.match(home, new RegExp(`id="paper-count">${papers.length}<`));
  assert.match(home, new RegExp(`id="finding-count">${papers.flatMap(paper => paper.findings).length}<`));
  assert.match(home, new RegExp(`<a href="funding/"><b id="funding-papers">${funding.length}<`));
  assert.doesNotMatch(home, /<!-- (?:audited|outside) -->/);
  // Retracted papers stay out.
  assert.ok(papers.every(({ notices }) => notices.every(({ type }) => type !== "Retraction published")));
  assert.deepEqual(scripts(home), ['<script src="lang.js">', '<script type="module" src="paper.js">']);
  for (const paper of papers) {
    const html = await read(`papers/${paper.id}/index.html`);
    assert.doesNotMatch(html, /undefined|NaN|\[object/, paper.doi);
    for (const finding of paper.findings) {
      for (const key of ["issue", "effect", "title_ja", "summary_ja"]) assert.ok(finding[key], `${paper.doi} ${key}`);
      // Each finding says who made it: a link to Audit Science or another source, or a number of Paper Audit's own.
      assert.ok(finding.audit || finding.own || finding.outside, paper.doi);
      assert.ok(finding.source && finding.status, paper.doi);
      if (finding.outside) assert.ok(html.includes(`<a href="${finding.url}"><span lang="en">Source: ${finding.source}`), paper.doi);
      assert.equal(html.includes(`href="https://audit.science/finding/${finding.audit}"`), !!finding.audit, paper.doi);
      assert.equal(html.includes(`Paper Audit’s own finding ${finding.own}<`), !!finding.own, paper.doi);
    }
    // Only papers with funding show it, and the home page knows which.
    assert.equal(html.includes('<section id="funding">'), funding.some(row => row.doi.toLowerCase() === paper.doi.toLowerCase()), paper.doi);
  }
  const published = await data(dir, "reviews.js");
  assert.equal(published.filter(paper => paper.funders).length, funding.length);
});

test("every finding has a figure on both pages, with the paper's funding at its foot", async t => {
  const dir = await site(t, reviews, { funding, figures });
  const drawn = await data(dir, "figures.js");
  const papers = prepareReviews(reviews);
  assert.deepEqual(new Set(Object.keys(drawn)), new Set(papers.flatMap(paper => paper.findings.map(finding => String(figureKey(finding))))));
  const grants = new Map(prepareFunding(funding, papers).map(row => [row.paper.id, row]));
  for (const { id, findings } of papers) {
    const html = await readFile(join(dir, `papers/${id}/index.html`), "utf8");
    const row = grants.get(id);
    assert.equal(html.match(/<figure class="figure (?!scale)/g).length, findings.length, id);
    for (const finding of findings) {
      const key = figureKey(finding);
      const figure = drawn[key];
      // The two pages differ only in where the funding links to.
      assert.ok(html.includes(figure.replace(`href="papers/${id}/#funding"`, 'href="#funding"')), id);
      assert.match(figure, /<figcaption>(?:<span lang="en">.+<\/span><span lang="ja">.+<\/span>|[^<]+)<\/figcaption>/);
      assert.doesNotMatch(figure, /undefined|NaN|\[object/, id);
      // Published pictures are not copied. Their figures say that they are drawings.
      assert.doesNotMatch(figure, /<img|<image|data:|https?:/);
      assert.equal(/Drawing, not the actual images/.test(figure), figures[key].type === "image", id);
      const total = row && budgetOf(row);
      const [en, ja] = !row ? ["No Japanese public funding was found for this paper.", "この論文に、日本の公的資金は見つかっていません。"]
        : total ? [yen(total, "en"), yen(total, "ja")] : ["Budget not known", "予算額は不明"];
      assert.ok(inLanguage(figure, "en").includes(en), id);
      assert.ok(inLanguage(figure, "ja").includes(ja), id);
      assert.equal(figure.includes(`<a class="money" href="papers/${id}/#funding">`), !!row, id);
    }
  }
});

test("the paper index and the scorecard use the same budgets as the funding page", async t => {
  const dir = await site(t, reviews, { funding, figures });
  const read = name => readFile(join(dir, name), "utf8");
  const budgets = funding.map(budgetOf);
  const known = budgets.filter(Boolean).length;
  const published = await data(dir, "reviews.js");
  assert.equal(published.reduce((sum, paper) => sum + (paper.budget ?? 0), 0), budgets.reduce((sum, budget) => sum + budget, 0));
  assert.equal(published.filter(paper => paper.budget).length, known);
  const home = await read("index.html");
  assert.match(home, new RegExp(`Budgets are known for ${known} of the ${funding.length} funded papers`));
  assert.match(home, new RegExp(`公的資金がある${funding.length}本のうち、予算額が分かったのは${known}本です`));
  const archive = await read("papers/index.html");
  assert.equal(archive.match(/<a class="money" /g).length, funding.length);
  assert.equal(archive.match(/<div class="money">/g).length, reviews.length - funding.length);
  // Only a paper with a known budget has a place on the scale.
  const scales = await Promise.all(prepareReviews(reviews).map(({ id }) => read(`papers/${id}/index.html`).then(html => html.includes('class="budget-scale"'))));
  assert.equal(scales.filter(Boolean).length, known);
});

test("figures show exact steps and the digits that two values share", () => {
  const draw = rows => inLanguage(drawFigure(1, { type: "pairs", title: "Test", groups: [{ heads: ["A", "B"], rows }] }), "en");
  assert.match(draw([["x", "0.75712581", "1.45712581"]]), /0\.7<mark>5712581<\/mark>.*\+0\.7<.*1\.4<mark>5712581<\/mark>/);
  assert.match(draw([["x", "0.3", "0.1"]]), /<b class="key">−0\.2<\/b>/);
  assert.match(draw([["x", "3.622", "3.622"]]), /<mark>3\.622<\/mark>.*<b>=<\/b>/);
  assert.match(draw([["x", "2.09", "2.21", true]]), /sum 4\.3</);
});

test("fail the build on a broken or unmatched figure", async t => {
  const rows = [["x", "1.5", "2.5"]];
  const good = { type: "pairs", title: ["Test", "試験"], groups: [{ heads: ["A", "B"], rows }], count: { n: 1, of: 2, text: "values" } };
  assert.match(drawFigure(7, good), /<b>1<small> \/ 2<\/small><\/b>/);
  const picture = { name: "A", size: [100, 100] };
  const image = { type: "image", title: "Test", a: picture, b: picture, together: "B on A", matrix: [1, 0, 0, 1, 0, 0] };
  assert.match(drawFigure(7, image), /class="frame a"/);
  // A drawing says where the real pictures are, in the words of its data when it has some.
  assert.match(drawFigure(7, image), /Drawing, not the actual images\. See the original finding for those\./);
  assert.match(drawFigure(7, { ...image, scene: "blot", see: ["See the correction.", "訂正で見られます。"] }), /Drawing, not the actual images\. See the correction\.<.*模式図です。訂正で見られます。/);
  for (const [figure, message] of [
    [undefined, /Figure 7: unknown type/],
    [{ ...good, type: "toString" }, /unknown type/],
    [{ ...good, title: undefined }, /a text must be/],
    [{ ...good, title: ["Test", "試験", "?"] }, /a text must be/],
    [{ ...good, groups: [] }, /"groups"/],
    [{ ...good, groups: [{ heads: ["A", "B"], rows: [["x", "1.5", "about 2"]] }] }, /is not a number/],
    [{ ...good, count: { n: 3, of: 2, text: "values" } }, /count is wrong/],
    [{ ...image, matrix: [1, 0, 0, 1, 0] }, /"matrix"/],
    [{ ...image, scene: "photo" }, /unknown scene/],
    [{ ...image, see: ["See the paper."] }, /"see"/],
    // A missing value must stop the build, not count as zero.
    [{ type: "curves", title: "Test", a: "A", b: "B", together: "Both", parts: [{ y: [1, null, 3] }] }, /a number is missing/],
    [{ type: "bars", title: "Test", names: [["a", "A"]], max: 100, rows: [{ name: "x", parts: [["a", null]], total: "?" }] }, /a number is missing/],
    [{ ...image, matrix: [1, 0, 0, 1, null, 0] }, /a number is missing/]
  ]) assert.throws(() => drawFigure(7, figure), message);
  await assert.rejects(site(t, [imported], { figures: { 99: good } }), /No finding for figure 99/);
  const dir = await site(t, [imported], { figures: { 12: good } });
  const html = inLanguage(await readFile(join(dir, "papers/10.0000-imported/index.html"), "utf8"), "en");
  assert.match(html, /Summaries and figures by<\/dt>/);
  assert.match(html, /wrote the summaries and drew the figures/);
});

test("the funding page lists every paper with its funders and limits", async t => {
  const dir = await site(t, reviews, { funding, figures });
  const source = await readFile(join(dir, "funding/index.html"), "utf8");
  const html = inLanguage(source, "en");
  const japanese = inLanguage(source, "ja");
  assert.equal(html.match(/<article /g).length, funding.length);
  for (const { paper } of prepareFunding(funding, prepareReviews(reviews))) {
    assert.ok(html.includes(`<a href="../papers/${paper.id}/">`), paper.doi);
  }
  assert.match(html, /aria-current="page">Funding</);
  assert.match(html, /href="\.\.\/paper\.css\?v=/);
  assert.match(html, /the editor has not checked every one/);
  assert.match(html, /no allegation of misconduct by any author, institution or funder/);
  assert.match(html, /Budgets are for whole projects/);
  assert.match(japanese, /aria-current="page">資金</);
  assert.match(japanese, /著者・機関・資金提供者の不正を主張するものではありません/);
  assert.match(japanese, /予算額は研究課題全体の額です/);
  assert.doesNotMatch(source, /undefined|NaN|\[object/);
  assert.deepEqual(scripts(source), ['<script src="../lang.js">', '<script type="module" src="../list.js">']);
  assert.match(await readFile(join(dir, "papers/index.html"), "utf8"), /<a href="\.\.\/funding\/">/);
});

test("the funding page names and explains only the sources that its rows use", async t => {
  const row = (doi, evidence) => ({ doi, evidence, funders: [{ name: "KAKENHI", items: [{ text: "1" }] }] });
  for (const [first, second, sentence, japanese] of [
    ["paper", "paper"],
    ["paper", "index", "For 1 of the 2, the funding was found only in OpenAlex.", "2本のうち1本は、OpenAlex でだけ資金が見つかりました。"],
    ["paper", "kaken", "For 1 of the 2, the funding was found only in KAKEN.", "2本のうち1本は、KAKEN でだけ資金が見つかりました。"],
    ["index", "kaken", "For 2 of the 2, the funding was found only in OpenAlex or KAKEN.", "2本のうち2本は、OpenAlex か KAKEN でだけ資金が見つかりました。"]
  ]) {
    const dir = await site(t, [paper, imported], { funding: [row("10.0000/test.1", first), row("10.0000/imported", second)] });
    const html = await readFile(join(dir, "funding/index.html"), "utf8");
    if (sentence) for (const text of [sentence, japanese]) assert.ok(html.includes(text), text);
    else assert.doesNotMatch(html, /was found only in|でだけ資金が見つかりました/);
    for (const [key, label] of [["index", "“Named only in OpenAlex” means"], ["kaken", "“Listed only in KAKEN” means"]]) {
      assert.equal(html.includes(label), [first, second].includes(key), `${first}, ${second}: ${key}`);
      assert.equal(html.includes(`<option value="${key}"`), [first, second].includes(key), `${first}, ${second}: ${key}`);
    }
  }
});

test("each paper's budget adds up its grants and leaves shared platforms out", async t => {
  const dir = await site(t, reviews, { funding, figures });
  const html = await readFile(join(dir, "funding/index.html"), "utf8");
  const shown = new Map([...html.matchAll(/<article [^>]* data-amount="(\d+)"[^>]* data-parts="([^"]*)"[^>]*>.*?<a href="\.\.\/papers\/([^"]+)\/">/gs)]
    .map(([, budget, parts, id]) => [id, { total: Number(budget), parts: parts.split("|").map(part => part.split(":")) }]));
  assert.equal(shown.size, funding.length);
  let shared = 0;
  for (const { paper, funders } of prepareFunding(funding, prepareReviews(reviews))) {
    const items = funders.flatMap(funder => funder.items);
    const counted = items.filter(item => item.amount && !item.shared);
    shared += items.filter(item => item.shared).length;
    const { total, parts } = shown.get(paper.id);
    assert.equal(total, counted.reduce((sum, item) => sum + item.amount, 0), paper.doi);
    // One part per project with an amount: the funder, the amount and the number of the project.
    assert.deepEqual(parts.filter(([name]) => name), funders.flatMap(({ name, items }) => items.filter(item => item.amount && !item.shared).map(item => [name, String(item.amount), String(item.project)])), paper.doi);
  }
  assert.equal(html.match(/Shared platform, not in totals/g).length, shared);
  // The totals at the top count a project that several papers name once.
  const unique = new Map(funding.flatMap(({ funders }) => funders.flatMap(({ name, items }) => items.filter(item => item.amount && !item.shared).map(item => [item.url ?? item.text, { name, amount: item.amount }]))));
  for (const name of new Set([...unique.values()].map(project => project.name))) {
    const amounts = [...unique.values()].filter(project => project.name === name).map(({ amount }) => amount);
    assert.ok(inLanguage(html, "ja").includes(`${amounts.length}課題で${yen(amounts.reduce((sum, amount) => sum + amount, 0), "ja")}<`), name);
  }
});

test("a project that several papers name counts once in every total", async t => {
  const project = { text: "1", url: "https://kaken.nii.ac.jp/en/grant/KAKENHI-PROJECT-1/", amount: 3000, years: [2020, 2021] };
  const row = (doi, ...items) => ({ doi, evidence: "paper", funders: [{ name: "KAKENHI", items }] });
  const rows = [row("10.0000/test.1", project), row("10.0000/imported", project, { text: "2", amount: 2000, years: [2020, 2021] })];
  const dir = await site(t, [paper, imported], { funding: rows });
  const html = await readFile(join(dir, "funding/index.html"), "utf8");
  assert.match(inLanguage(html, "ja"), /<dd class="amount">2課題で500万円</);
  assert.match(inLanguage(html, "ja"), /複数の論文/);
  // Each paper still shows all it names, and the browser gets the projects to add up by number.
  const published = await data(dir, "reviews.js");
  assert.deepEqual(published.map(({ budget }) => budget), [3000, 5000]);
  assert.deepEqual(published.map(({ projects }) => Object.values(projects)), [[3000], [3000, 2000]]);
  const numbers = published.map(({ projects }) => Object.keys(projects));
  assert.ok(numbers[1].includes(numbers[0][0]));
  const papers = prepareReviews([paper, imported]);
  assert.throws(() => prepareFunding([rows[0], row("10.0000/imported", { ...project, amount: 4000 })], papers), /Two budgets for 1/);
  assert.throws(() => prepareFunding([row("10.0000/imported", project, project)], papers), /listed twice/);
});

test("MEXT amounts say whom each year paid and link to the review that says so", async t => {
  const items = [
    { text: "Own 1", url: "https://www.mext.go.jp/own", amount: 3000, years: [2020, 2021], payee: ["A University", "A大学"], paid: { 2020: { amount: 1000, url: "https://www.mext.go.jp/2021.xlsx" }, 2021: { amount: 2000, url: "https://rssystem.go.jp/project/2022" } } },
    { text: "Hub 2", ja: "ハブ 2", amount: 5000, years: [2021, 2021], payee: ["B University", "B大学"], paid: { 2021: { amount: 5000, url: "https://rssystem.go.jp/project/hub" } }, shared: true },
    { text: "Not looked up" }
  ];
  const dir = await site(t, [imported], { funding: [{ doi: imported.doi, evidence: "paper", funders: [{ name: "MEXT", items }] }] });
  const [list, own] = await Promise.all(["funding/index.html", "papers/10.0000-imported/index.html"].map(name => readFile(join(dir, name), "utf8")));
  // The total covers one of the three, so it says how many.
  assert.match(inLanguage(list, "en"), /<dd class="amount">¥3 million for 1 project</);
  assert.match(inLanguage(list, "ja"), /<dd class="amount">1課題で300万円</);
  const [mext, rs, hub] = ["https://www.mext.go.jp/2021.xlsx", "https://rssystem.go.jp/project/2022", "https://rssystem.go.jp/project/hub"];
  for (const [lang, first, second] of [
    ["en", `Own 1, A University: <a href="${mext}">¥1 million in FY2020 ↗</a>, <a href="${rs}">¥2 million in FY2021 ↗</a>`, `Hub 2, B University: <a href="${hub}">¥5 million in FY2021 ↗</a>`],
    ["ja", `Own 1（A大学）：<a href="${mext}">2020年度 100万円 ↗</a>、<a href="${rs}">2021年度 200万円 ↗</a>`, `ハブ 2（B大学）：<a href="${hub}">2021年度 500万円 ↗</a>`]
  ]) for (const item of [first, second]) assert.ok(inLanguage(list, lang).includes(`<li>${item}</li>`), item);
  assert.match(inLanguage(own, "en"), /MEXT’s amounts are only what its reviews list as paid to the lead institution in the years shown\. Source: MEXT’s programme reviews, added up/);
  assert.match(inLanguage(own, "ja"), /出典：文科省の行政事業レビューをもとに集計。/);
});

test("amounts read correctly in both languages", () => {
  for (const [thousands, en, ja] of [
    [4160, "¥4.2 million", "416万円"], [16900, "¥16.9 million", "1,690万円"], [100000, "¥100 million", "1億円"],
    [169260, "¥169 million", "1億6,926万円"], [7698340, "¥7.70 billion", "76億9,834万円"]
  ]) {
    assert.equal(yen(thousands, "en"), en);
    assert.equal(yen(thousands, "ja"), ja);
  }
});

// The filters of a page and the values of its rows.
const controls = html => new Map([...html.matchAll(/<select name="(\w+)">(.*?)<\/select>/g)].map(([, name, options]) => [name, [...options.matchAll(/<option value="([^"]+)"/g)].map(([, value]) => value)]));
const rowValues = (html, name) => [...html.matchAll(new RegExp(`<(?:article|tr) (?:[^>]* )?data-${name}="([^"]*)"`, "g"))].map(([, value]) => value);

test("every filter option matches a row, every row has an option, and both languages are complete", async t => {
  const dir = await site(t, reviews, { funding, figures, people });
  const read = name => readFile(join(dir, name), "utf8");
  const papers = prepareReviews(reviews).map(({ id }) => `papers/${id}/index.html`);
  const authors = Object.keys(people.researchers).map(number => `authors/${number}/index.html`);
  const all = ["index.html", "funding/index.html", "papers/index.html", "authors/index.html", ...papers, ...authors];
  let forms = 0;
  for (const name of all) {
    const page = await read(name);
    assert.equal(page.match(/ lang="en"/g).length - 1, page.match(/ lang="ja"/g).length, `${name}: the first lang="en" is <html>`);
    assert.match(page, /<button id="lang"/);
    assert.doesNotMatch(page, /undefined|NaN|\[object|<!-- /, name);
    if (!page.includes('class="filters"')) continue;
    forms++;
    assert.ok(scripts(page).at(-1).includes("list.js"), name);
    for (const [control, options] of controls(page)) {
      if (control === "sort") {
        assert.ok(options.every(option => ["page", "new", "old", "most", "least", "audit", "own", "outside", "place", "name"].includes(option)), name);
        // Sorting by year, source or name needs that value on every row.
        for (const [option, key] of [["new", "year"], ["old", "year"], ["audit", "by"], ["own", "by"], ["outside", "by"], ["place", "place"], ["name", "name"]]) if (options.includes(option)) assert.ok(rowValues(page, key).length, `${name}: ${key}`);
      } else if (control === "amount") {
        const values = rowValues(page, "amount");
        const matches = (value, option) => value === option || within(Number(value), option);
        for (const option of options) assert.ok(values.some(value => matches(value, option)), `${name}: ${option}`);
        for (const value of values) assert.equal(options.filter(option => matches(value, option)).length, 1, `${name}: ${value}`);
      } else assert.deepEqual(new Set(options), new Set(rowValues(page, control).flatMap(value => value.split("|")).filter(Boolean)), `${name}: ${control}`);
    }
  }
  assert.ok(forms > 4);
  // The number after an institution is the number of rows it finds.
  const list = await read("authors/index.html");
  for (const [, place, label] of list.match(/<select name="place">(.*?)<\/select>/)[1].matchAll(/<option value="([^"]+)" data-ja="[^"]+">([^<]+)</g)) {
    assert.ok(label.endsWith(`(${rowValues(list, "place").filter(value => value === place).length})`), label);
  }
  // The home page filters findings with the same options.
  const home = await read("index.html");
  const published = await data(dir, "reviews.js");
  const found = published.flatMap(paper => paper.findings.map(() => paper));
  for (const [, place, n] of home.match(/<select [^>]*id="place">(.*?)<\/select>/)[1].matchAll(/<option value="([^"]+)" data-ja="[^"]+">[^<]+ \((\d+)\)</g)) {
    assert.equal(found.filter(paper => paper.places.includes(place)).length, Number(n), place);
  }
  const amounts = [...home.match(/<select [^>]*id="amount">(.*?)<\/select>/)[1].matchAll(/<option value="([^"]+)"/g)].map(([, value]) => value);
  for (const paper of published) assert.equal(amounts.filter(option => option === "none" ? !paper.funders : within(paper.budget, option)).length, 1, paper.id);
});

test("findings and papers can be sorted by who made the finding", async t => {
  const own = {...paper, doi: "10.0000/own", findings: [{...imported.findings[0], audit: undefined, own: 1}]};
  const dir = await site(t, [imported, own]);
  const read = name => readFile(join(dir, name), "utf8");
  for (const html of [await read("index.html"), await read("papers/index.html")]) {
    assert.match(html, /<option value="audit" data-ja="Audit Science が先">Audit Science first<\/option>/);
    assert.match(html, /<option value="own" data-ja="Paper Audit が先">Paper Audit first<\/option>/);
    assert.match(html, /<option value="outside" data-ja="ほかの出典が先">Other sources first<\/option>/);
  }
  const list = await read("papers/index.html");
  assert.deepEqual(rowValues(list, "by"), ["Audit Science", "Paper Audit’s own"]);
  // Only the paper with a finding of Paper Audit's own says so.
  assert.equal(list.match(/<span class="own">/g).length, 1);
  assert.match(list, /data-by="Paper Audit’s own"[^>]*>\s*<div class="publication">[^\n]*<span class="own">/);
});

test("the address of a script or style changes with its content, on every page", async t => {
  const versions = async items => {
    const dir = await site(t, items);
    const pages = (await readdir(dir, { recursive: true })).filter(name => /\.(?:html|js)$/.test(name));
    const found = new Set();
    for (const name of pages) {
      const source = await readFile(join(dir, name), "utf8");
      const local = name.endsWith(".js") ? source.matchAll(/^import .* from "\.\/([^"]+)";$/gm) : source.matchAll(/ (?:href|src)="(?:\.\.\/)*([a-z]+\.(?:css|js)[^"]*)"/g);
      for (const [, address] of local) {
        assert.match(address, /^[a-z]+\.(?:css|js)\?v=[0-9a-f]{10}$/, name);
        found.add(address.split("?v=")[1]);
      }
      if (name.endsWith(".html")) assert.match(source, /paper\.css\?v=/, name);
    }
    assert.equal(found.size, 1);
    return [...found][0];
  };
  const first = await versions([paper]);
  assert.equal(await versions([paper]), first);
  assert.notEqual(await versions([{...paper, title: "Another title"}]), first);
});

test("ranges include their start and leave out their end", () => {
  assert.deepEqual([99, 100, 199, 200].map(amount => within(amount, "100..200")), [false, true, true, false]);
  assert.deepEqual([0, 1].map(amount => within(amount, "0..1")), [true, false]);
  assert.ok(within(1e9, "100.."));
  assert.ok(!within(undefined, "0..1") && !within(NaN, "100.."));
});

test("a paper lists its authors with the KAKENHI each has led, and everyone identified has a page", async t => {
  const dir = await site(t, reviews, { funding, figures, people });
  const read = name => readFile(join(dir, name), "utf8");
  const papers = prepareReviews(reviews);
  const totalOf = number => people.researchers[number].grants.reduce((sum, { paid = {}, later = 0, total = 0 }) => sum + later + total + Object.values(paid).reduce((all, amount) => all + amount, 0), 0);
  assert.deepEqual(new Set((await readdir(join(dir, "authors"))).filter(name => name !== "index.html")), new Set(Object.keys(people.researchers)));
  assert.deepEqual(new Set(Object.keys(people.authors)), new Set(papers.map(paper => paper.doi)));
  for (const { id, doi, title } of papers) {
    const html = await read(`papers/${id}/index.html`);
    const names = people.authors[doi].map(entry => [entry].flat());
    assert.match(html, new RegExp(`<h2 id="authors-title">.*<span>${names.length}</span></h2>`));
    // The funding and the authors stand above the findings.
    const places = ['class="money"', 'id="authors"', 'id="provenance-title"', 'id="finding-1"'].map(part => html.indexOf(part));
    assert.deepEqual(places, [...places].sort((a, b) => a - b), id);
    const section = html.slice(places[1], places[2]);
    names.forEach(([name, number], i) => {
      if (!number) return assert.ok(section.includes(name.replaceAll("'", "&#39;")), `${id}: ${name}`);
      const row = section.match(new RegExp(`<tr [^>]*><th scope="row"><a href="../../authors/${number}/">.*</tr>`))[0];
      const total = totalOf(number);
      assert.ok(inLanguage(row, "en").includes(`No. ${i + 1} ·`) && inLanguage(row, "ja").includes(`${i + 1}番目 ·`), id);
      assert.ok(inLanguage(row, "ja").includes(total ? yen(total, "ja") : "代表課題なし"), id);
      assert.match(row, /href="https:\/\/(research-er\.jp\/researchers\/view\/\d+|www\.google\.com\/search\?q=site%3Aresearch-er\.jp%2Fresearchers%20[^"]+)"/);
    });
    assert.equal(section.match(/<tr data-/g)?.length ?? 0, names.filter(([, number]) => number).length, id);
    assert.ok(title);
  }
  for (const [number, { en, ja, grants }] of Object.entries(people.researchers)) {
    const html = await read(`authors/${number}/index.html`);
    const total = totalOf(number);
    assert.ok(inLanguage(html, "en").includes(`<h1>${en}</h1>`) && inLanguage(html, "ja").includes(`<h1>${ja}</h1>`), number);
    assert.match(html, new RegExp(`<p class="sum">.*${total ? yen(total, "ja") : "代表課題なし"}`));
    assert.equal(html.match(/<tr data-year/g)?.length ?? 0, grants.length, number);
    // The bars of the years and the amounts outside them make up the total.
    assert.equal(html.match(/<article>/g).length, Object.values(people.authors).filter(names => names.some(entry => entry[1] === number)).length, number);
    assert.match(html, /not included, so the total can differ from the one on research-er\.jp/);
    assert.match(html, /このページは、本人の不正を主張するものではありません/);
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.ok(html.includes(`https://nrid.nii.ac.jp/ja/nrid/10000${number}/`));
    assert.match(html, /国立情報学研究所） ↗<\/a>を加工して作成/);
  }
  const list = await read("authors/index.html");
  assert.equal(list.match(/<tr data-/g).length, Object.keys(people.researchers).length);
  assert.match(list, /being listed here does not mean that they did anything wrong/);
  assert.doesNotMatch(await read("index.html"), /noindex/);
  assert.doesNotMatch(await read("funding/index.html"), /noindex/);
});

test("the ranking counts the papers of every author and never merges namesakes", async t => {
  const dir = await site(t, reviews, { funding, figures, people });
  const read = name => readFile(join(dir, name), "utf8");
  const plain = name => name.normalize("NFKD").toLowerCase().replace(/[^a-z]/g, "");
  const counts = new Map();
  for (const names of Object.values(people.authors)) for (const [name, number] of names.map(entry => [entry].flat())) {
    const key = number ?? plain(name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const html = await read("authors/index.html");
  const rows = html.match(/<table class="people ranking">.*?<\/table>/s)[0].match(/<tr><th scope="row">.*?<\/tr>/gs).map(row => inLanguage(row, "ja"));
  const listed = rows.slice(0, -1).map(row => [Number(row.match(/class="rank">(\d+)位/)[1]), row.match(/href="\.\/(\d{8})\//)?.[1] ?? plain(row.match(/<\/span><b>(.*?)<\/b> <small>/)[1]), Number(row.match(/<b>(\d+)本/)[1]), row.match(/href="\.\.\/papers\//g).length]);
  assert.deepEqual(new Map(listed.map(([, key, n]) => [key, n])), new Map([...counts].filter(([, n]) => n > 1)));
  for (const [rank, key, n, links] of listed) {
    assert.equal(rank, 1 + [...counts.values()].filter(other => other > n).length, key);
    assert.equal(links, n, key);
  }
  assert.ok(rows.at(-1).includes(`>${listed.length + 1}位</span>ほかの${counts.size - listed.length}人 `) && rows.at(-1).includes("<b>1本</b>"));
  // Two people print their name as Kazuhiro Tanaka. Each is on one paper.
  assert.equal(Object.values(people.authors).flat().filter(entry => entry[0] === "Kazuhiro Tanaka").length, 2);
  assert.doesNotMatch(rows.join(""), /Kazuhiro Tanaka/);
  // The home page links to the ranking and leaves the names out.
  const home = await read("index.html");
  assert.ok(inLanguage(home, "ja").includes(`著者${counts.size}人のうち、2本以上に名前が載っているのは${listed.length}人です。 <a href="authors/#listed">`));
  assert.doesNotMatch(home, /Nakauchi|中内/);

  const papers = prepareReviews([paper, imported]);
  const names = { "10.0000/test.1": ["Wei Li-Wang", "Someone Else"], "10.0000/imported": ["Wei LiWang"] };
  const papersOf = samePerson => prepareAuthors({ authors: names, samePerson }, papers).everyone.map(({ papers }) => papers.length);
  assert.deepEqual(papersOf({ "Wei Li-Wang": ["A University", "A大学"] }), [2, 1]);
  assert.deepEqual(papersOf({ "Wei Li-Wang": false }), [1, 1, 1]);
  assert.throws(() => papersOf({}), /Check whether it is one person/);
  assert.throws(() => papersOf({ "Wei Li-Wang": false, "Someone Else": ["A University", "A大学"] }), /not in several papers/);
});

test("the total counts what each year brought, and says what it leaves out", async t => {
  const grant = changes => ({ id: "PROJECT-1", title: "課題", type: "基盤研究(B)", years: [2020, 2022], paid: { 2020: 100, 2021: 200, 2022: 300 }, ...changes });
  const person = (grants, more) => ({ en: "Taro Test", ja: "試験 太郎", place: "東京大学", post: "教授", year: 2026, joined: 2, grants, ...more });
  const input = grants => ({ authors: { [imported.doi]: ["Hanako <Other>", ["Taro Test", "12345678"]] }, researchers: { 12345678: person(grants) }, institutions: people.institutions, grantTypes: people.grantTypes, checked: "2026-12-30" });
  const dir = await site(t, [imported], { people: input([
    grant(), grant({ id: "PROJECT-2", years: [2025, 2029], paid: { 2025: 1000, 2026: 1000, 2027: 1000 }, later: 2000 }), grant({ id: "PROJECT-3", years: [1990, 1991], paid: undefined, total: 5000 }),
    grant({ id: "PROJECT-4", paid: { 2020: 100 }, ended: 2020 }), grant({ id: "PROJECT-5", paid: undefined, declined: 2020 }), grant({ id: "PROJECT-6", paid: undefined }), grant({ id: "PROJECT-7", paid: undefined, selected: 2020 })
  ]) });
  const html = await readFile(join(dir, "authors/12345678/index.html"), "utf8");
  const [en, ja] = ["en", "ja"].map(lang => inLanguage(html, lang));
  // 600 + 5,000 + 5,000 + 100 thousand yen
  assert.match(ja, /<p class="sum">1,070万円<\/p>/);
  assert.match(ja, /研究代表者としての4課題 · 1990〜2029年度 · うち300万円は2027年度以降の予定額/);
  assert.match(en, /Not drawn: ¥7 million that KAKEN does not split by year/);
  assert.match(ja, /2020年度で終了.*2020年度に辞退.*合計に含めず.*KAKEN に記載なし.*2020年度に採択、交付の記載なし.*合計に含めず/s);
  assert.match(en, /Another 2 projects they joined but did not lead are left out/);
  assert.match(await readFile(join(dir, "papers/10.0000-imported/index.html"), "utf8"), /Hanako &lt;Other&gt;/);
});

test("authors who have not been looked up in KAKEN are not called unidentified", async t => {
  const authors = { [imported.doi]: ["Hanako Other"] };
  const input = pending => ({ authors, pending, institutions: people.institutions, grantTypes: people.grantTypes, checked: "2026-12-30" });
  const read = async (pending, name) => inLanguage(await readFile(join(await site(t, [imported], { people: input(pending) }), name), "utf8"), "ja");
  const page = "papers/10.0000-imported/index.html";
  assert.match(await read([imported.doi], page), /科研費の累計はまだ調べていません：<\/b> Hanako Other/);
  assert.match(await read([], page), /KAKEN で特定できた人はいません：<\/b> Hanako Other/);
  // The list of authors says how many papers that concerns.
  const list = { ...input([imported.doi]), authors: { [imported.doi]: ["Hanako Other", ["Taro Test", "12345678"]] }, researchers: { 12345678: { en: "Taro Test", ja: "試験 太郎", place: "東京大学", year: 2026, joined: 0, grants: [] } } };
  assert.match(inLanguage(await readFile(join(await site(t, [imported], { people: list }), "authors/index.html"), "utf8"), "ja"), /KAKEN での照合がまだの1本の著者/);
});

test("fail the build on broken author data", () => {
  const papers = prepareReviews([paper, imported]);
  const grant = { id: "PROJECT-1", title: "課題", type: "基盤研究(B)", years: [2020, 2022], paid: { 2020: 100 } };
  const person = { en: "Taro Test", ja: "試験 太郎", place: "東京大学", year: 2026, joined: 0, grants: [grant] };
  const names = { institutions: people.institutions, grantTypes: people.grantTypes };
  const good = { ...names, authors: { "10.0000/Imported": ["A B", ["Taro Test", "12345678"]] }, researchers: { 12345678: person }, places: { "10.0000/imported": ["東京大学"] } };
  const { lists, placesOf, researchers } = prepareAuthors(good, papers);
  assert.equal(researchers[0].total, 100);
  assert.deepEqual(placesOf(papers[1]), ["東京大学"]);
  assert.deepEqual(placesOf(papers[0]), []);
  assert.equal(lists.get(papers[1])[1].person, researchers[0]);
  const withPerson = changes => ({ ...good, researchers: { 12345678: { ...person, ...changes } } });
  const withGrant = changes => withPerson({ grants: [{ ...grant, ...changes }] });
  for (const [input, message] of [
    [{ ...good, authors: { "10.0000/other": ["A B"] } }, /No review for the authors/],
    [{ ...good, authors: { "10.0000/imported": [["Taro Test", "87654321"]] } }, /Unknown researcher/],
    [{ ...good, authors: { "10.0000/imported": [["Taro Test", "12345678"], ["T. Test", "12345678"]] } }, /listed twice/],
    [{ ...good, authors: { "10.0000/imported": ["A B"] } }, /wrote none of the papers/],
    [{ ...good, pending: ["10.0000/test.1"] }, /No authors for the pending paper/],
    [{ ...good, places: { "10.0000/imported": ["東京大学", "東京大学"] } }, /Duplicate institution/],
    [{ ...good, places: { "10.0000/imported": ["どこか大学"] } }, /Unknown label/],
    [{ ...good, researchers: { 123: person } }, /Invalid researcher number/],
    [withPerson({ place: "どこか大学" }), /Unknown label/],
    [withPerson({ grants: [grant, grant] }), /duplicate grant/],
    [withGrant({ type: "未知" }), /Unknown label/],
    [withGrant({ paid: { 2020: 0 } }), /Invalid amount/],
    [withGrant({ paid: { 2020: 1.5 } }), /Invalid amount/],
    [withGrant({ paid: { 2023: 100 } }), /Year outside the grant/]
  ]) assert.throws(() => prepareAuthors(input, papers), message);
});

test("fail the build on incomplete or duplicate funding rows", () => {
  const papers = prepareReviews([paper, imported]);
  const row = { doi: "10.0000/Imported", evidence: "paper", funders: [{ name: "KAKENHI", items: [{ text: "1" }] }] };
  const item = changes => ({...row, funders: [{ name: "KAKENHI", items: [{ text: "1", ...changes }] }]});
  const year = amount => ({ amount, url: "https://rssystem.go.jp/project/1" });
  assert.equal(prepareFunding([row], papers)[0].paper, papers[1]);
  for (const [rows, message] of [
    [[row, {...row, doi: "10.0000/IMPORTED"}], /Duplicate DOI/],
    [[{...row, doi: "10.0000/other"}], /No review/],
    [[{...row, evidence: "guess"}], /evidence/],
    [[{...row, funders: []}], /funders/],
    [[{...row, funders: [{ name: "Unknown", items: [{ text: "1" }] }]}], /funder/],
    [[item({ url: "https://example.com/" })], /Unexpected link/],
    [[item({ ja_url: "https://example.com/" })], /Unexpected link/],
    [[item({ amount: -5 })], /amount/],
    [[item({ amount: 3, years: [2020, 2021], payee: ["A", "A"], paid: { 2020: year(1), 2021: year(1) } })], /do not add up/],
    [[item({ amount: 3, years: [2020, 2021], payee: ["A", "A"], paid: { 2021: year(3) } })], /do not add up/],
    [[item({ amount: 3, years: [2020, 2020], payee: ["A"], paid: { 2020: year(3) } })], /payee/],
    [[item({ amount: 3, years: [2020, 2020], payee: ["A", "A"], paid: { 2020: { amount: 3 } } })], /paid\.url/],
    [[item({ amount: 3, years: [2020, 2020], payee: ["A", "A"], paid: { 2020: { amount: 3, url: "https://example.com/" } } })], /Unexpected link/]
  ]) assert.throws(() => prepareFunding(rows, papers), message);
});
