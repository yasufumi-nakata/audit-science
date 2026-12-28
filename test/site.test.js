import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildSite, prepareReviews } from "../scripts/build.js";

const paper = {
  title: 'Test <title> & "quotes"', journal: "Test journal", year: 2025,
  doi: "https://doi.org/10.0000/Test.1", findings: []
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
});
