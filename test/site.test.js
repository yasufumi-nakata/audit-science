import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildSite, prepareReviews } from "../scripts/build.js";

const paper = {
  title: 'Test <title> & "quotes"', journal: "Test journal", year: 2025,
  doi: "https://doi.org/10.0000/Test.1", reviewer: "Example AI <model>",
  reviewed: "2026-12-29", findings: []
};

async function site(t, items) {
  const dir = await mkdtemp(join(tmpdir(), "paper-audit-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildSite(items, dir);
  return dir;
}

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
  assert.match(multi, /href="\.\.\/\.\.\/paper.css"/);
  assert.equal(multi.match(/<article /g).length, 2);
  assert.match(multi, /<article id="finding-2">/);
  assert.match(multi, /A &lt; B/);
  assert.match(multi, /B &amp; C/);
  assert.doesNotMatch(multi, /<script/);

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
  assert.throws(() => prepareReviews([{...paper, reviewed: "2026-02-30"}]), /Invalid review date/);
  assert.throws(() => prepareReviews([{...paper, reviewed: "29/12/2026"}]), /Invalid review date/);
});

test("every page says who reviewed, what a person checked and what a finding is not", async t => {
  const checkedPaper = {...paper, id: "000003", doi: "10.0000/test-3", checked: "The editor compared finding 1 with Figure 2.",
    findings: [{title: "One", summary: "Text"}]};
  const dir = await site(t, [paper, checkedPaper]);
  const read = name => readFile(join(dir, name), "utf8");
  for (const name of ["papers/10.0000-test.1/index.html", "papers/000003/index.html"]) {
    const html = await read(name);
    assert.match(html, /How this review was made/);
    assert.match(html, /Written by<\/dt><dd>Example AI &lt;model&gt;<\/dd>/);
    assert.match(html, /<time datetime="2026-12-29">2026-12-29<\/time>/);
    assert.match(html, /not allegations of misconduct, fraud or intent/);
    assert.match(html, /Not affiliated with Audit Science/);
    assert.match(html, /href="\.\.\/\.\.\/#methodology"/);
  }
  const unchecked = await read("papers/10.0000-test.1/index.html");
  assert.match(unchecked, /Checked by the editor<\/dt><dd>Not checked\. Published as the AI wrote it\.<\/dd>/);
  assert.match(unchecked, /The editor has not checked them\./);
  const checkedPage = await read("papers/000003/index.html");
  assert.match(checkedPage, /Checked by the editor<\/dt><dd>The editor compared finding 1 with Figure 2\.<\/dd>/);
  assert.doesNotMatch(checkedPage, /The editor has not checked them/);
  assert.match(checkedPage, /issues\/new\?title=Correction%3A%2010\.0000%2Ftest-3/);
  const archive = await read("papers/index.html");
  assert.match(archive, /Findings are not allegations of misconduct/);
  const home = await read("index.html");
  assert.match(home, /the editor has not checked every one/);
  assert.match(home, /does not check every one/);
  assert.match(home, /not affiliated with or endorsed by Audit Science/);
  assert.match(home, /does not import, copy or republish any Audit Science data/);
  assert.match(home, /Who reviews the papers/);
  assert.match(home, /issues\/new/);
  assert.match(await read("reviews.js"), /"checked":null/);
  assert.deepEqual(prepareReviews([{...paper, checked: false}])[0].checked, null);
});
