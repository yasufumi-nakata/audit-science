# Paper Audit

[Paper Audit](https://www.yasufumi.net/audit-science/) is an independent, dark-mode parody of [Audit Science](https://audit.science/). It is not affiliated with or endorsed by Audit Science.

## Where the findings come from

Most findings on the site were made by Audit Science's AI, not by Paper Audit. They are those it rates critical, on papers with authors in Japan or Japanese funding. An AI system wrote a short summary of each and drew a figure, in English and Japanese, from Audit Science's description and numbers. It did not check them against the paper. The text and pictures of Audit Science are not copied, and every finding links to the original.

The findings marked "Paper Audit's own" come from the editor's own AI audit of papers that KAKEN lists as the output of a project. They have `own` in place of `audit`, and the site never credits them to Audit Science. One is listed only if it meets three conditions:

- The numbers printed in the paper contradict each other or its conclusion.
- The contradiction touches a main result in the abstract or the conclusion.
- The claim changes or can no longer be supported once the numbers agree.

The AI system named on the paper's page compares the numbers with the paper and works them out again before it writes the summary. The audit's working sheet is private. Keep its IDs, file paths and notes out of this repository.

The other findings come from sites where people post audits made with AI, from universities that investigated a paper, and from readers who commented in public. They have `outside` in place of `audit`, and say who made them (`source`), how far they are confirmed (`status`), when they were published (`dated`) and where (`url`). One is listed only if it meets four conditions:

- The paper has authors in Japan or Japanese funding.
- The source names the paper, or public documents identify it, and says what is wrong.
- The editor's survey of such sources rated the finding critical.
- The paper has not been retracted, and no institution has cleared it.

The AI system named on the paper's page compares the finding with its source, the paper and the journal's notices before it writes the summary. Report an institution's finding as that institution's, never as this site's view, and leave out who was held responsible. The statuses are:

| `status` | When to use it |
| --- | --- |
| `Found by AI, not confirmed` | An AI read the paper or its data. No journal or institution is known to have confirmed the finding. |
| `Public comment, not confirmed` | A reader pointed it out in public. No journal or institution is known to have confirmed it. |
| `Public comment, confirmed by a correction` | A published correction later confirmed the comment. Give the correction in `notice`. |
| `Institutional finding` | An institution investigated the paper and published its conclusion. A preliminary inquiry, or a case whose document does not identify the paper, is not enough. |

The editor, Yasufumi Nakata, publishes the summaries and figures but does not check every one. The build does not audit papers. Every paper page states who made the findings, which AI system wrote the text and when, and whether the editor checked it. The build fails if the AI system or the date is missing. A review without a `checked` note is shown as not checked.

`audited` in [reviews.js](reviews.js) is the day the findings were last read on Audit Science. Before publishing, read them again, remove or correct any that Audit Science has changed or withdrawn, and update the date. `outsideRead` is the same for the other sources and for the journals' notices on those papers.

## Figures

Every finding has a figure in [figures.js](figures.js), under its Audit Science number, or under `own-` or `outside-` and its number. The top of that file describes the types and their fields. [scripts/figure.js](scripts/figure.js) checks the data and draws it as HTML and SVG, in both languages. The build puts the figure on the paper's page and in the list on the home page.

- Take the numbers from the evidence that Audit Science publishes with the finding, from the paper for Paper Audit's own, or from the source, the paper and its corrections for the others, and compare each one with it. If anything is worked out or approximate, say so in `note`.
- Do not copy pictures from the papers or from Audit Science. The `image` type draws made-up shapes that show how two pictures line up, and says that it is a drawing. `see` says where the pictures are when that is not the original finding.
- Leave nothing blank. A missing number, a wrong count or a figure without its finding fails the build, and the tests fail when a finding has no figure.

The build adds a line on the paper's funding to the foot of each figure.

## Funding page

The [Funding page](https://www.yasufumi.net/audit-science/funding/) lists the papers with Japanese public funding. The home page links to it from the menu and the count at the top, and each of these papers shows its funding on its own page.

The data is in [funding.js](funding.js), one row per paper, joined to `reviews.js` by DOI. A row without a review fails the build. `evidence` records where the funding was found: `paper` when the paper or its preprint names the funder, `index` when only OpenAlex does, and `kaken` when only a KAKEN project report lists the paper. A `paper` row lists only the projects that the paper names, and leaves out others whose KAKEN reports list the paper. Author names belong in `authors.js`. Update the date in `checked` when the funding is read again.

`amount` is the whole project's budget in thousands of yen, direct and indirect costs, as published by KAKEN or AMEDfind. It is not the amount spent on the paper. Leave it out when no budget is published. AMEDfind's terms forbid automated searching, so look its projects up by hand. JST's project database gives none. Set `shared: true` on platforms and hubs that many groups use, so that their budgets stay out of every total. Set `kaken: true` on a project when the paper names the funder but only KAKEN gives the number. Where a public document says how much was spent on the paper, give that in `note`, in English and Japanese.

No database gives project budgets for MEXT's other programmes, but the ministry's yearly [programme reviews](https://www.mext.go.jp/a_menu/kouritsu/detail/1334066.htm) (行政事業レビュー) list whom it paid and how much. For a project with a grant number, `paid` holds what each fiscal year brought `payee`, the lead institution, with the `url` of the review that says so, and the project's `amount` is the sum. The build fails when they differ, or when a year or its link is missing. Leave out money that a review lists apart, such as PRISM. The payments of a fiscal year appear in the next year's review, under 支出先 in the government's [RS system](https://rssystem.go.jp/), so add a year when the funding is read again.

The same totals appear under every figure, in the paper index and in the Scorecard, which adds them up by effect and by journal. Several papers can name one project. Give it the same `url` and `amount` in each row. Every paper then shows it, and every sum over several papers counts it once. The build fails when the amounts differ.

## Authors

Each paper page lists the paper's authors under its title. Those identified in KAKEN, Japan's grant database, have a [page](https://www.yasufumi.net/audit-science/authors/) with the KAKENHI grants they have led, the total, and links to KAKEN and [research-er.jp](https://research-er.jp/). The data is in [authors.js](authors.js), whose comments describe the fields.

- Identify a person by a grant that the paper names, by co-investigators, or by name and institution, and check the field and the years. The tests fail when a paper has no entry. When in doubt, leave the researcher number out. The page then shows the name without an amount. `pending` lists the papers whose authors have not been looked up yet, and their pages say so. Take a paper off that list once it is done.
- A total adds up the grants a person led, for whole projects. A finished grant counts what each year brought. One that ended early or was declined counts only the years before that. One that is on hold, that KAKEN shows as selected (採択) but never awarded (交付), that has no amount in KAKEN, or that the person only joined is not counted.
- The Authors page also ranks everyone by how many of the papers name them. Authors without a researcher number count as one person only when `samePerson` in `authors.js` says so, because different people share names. The build stops when such a name turns up in a second paper, so that somebody checks it. The Scorecard links to the ranking and leaves the names out, because search engines may list the home page.
- Do not suggest that an author is responsible for a finding. Author pages say that the person may not have worked on the part in question, and they ask search engines not to list them.
- research-er.jp turns automated readers away. Do not fetch its pages or copy its amounts. `page` holds a person's number there when a web search has shown it. For the others the link opens a web search of that site for the name and institution.

`places` lists the Japanese institutions that each paper names, for the filters. The institution next to a person is the latest one in KAKEN and can differ from it.

## Filters

The lists of findings, papers, funding and authors can be filtered by institution and amount, and sorted. The findings and the papers can also be sorted by who made the finding, and filtered by the source and the status. The home page does this in [paper.js](paper.js). All other pages use [list.js](list.js), which reads the values from data attributes that the build writes on each row. The choices are kept in the page address there, so a filtered list can be linked. Without JavaScript those pages show the full list.

## Languages

Every page is in English and Japanese, and the button in the header switches between them. English is the default. The choice is saved in the browser, and `?lang=ja` or `?lang=en` in a link selects a language. Paper titles stay in English. A finding without `title_ja` and `summary_ja` also shows in English.

Both versions of the interface text are in the HTML, as `<span lang="en">` and `<span lang="ja">` pairs. [paper.css](paper.css) hides the one that is not in use. Text that cannot hold both, such as options, placeholders and page titles, has its Japanese in `data-ja` attributes, which [lang.js](lang.js) applies. When changing text, change both languages. The labels for sources, statuses, types, effects, notices and funders are in [labels.js](labels.js).

## What a finding means

A finding describes a possible discrepancy in a published paper and its possible effect on the results. Most are an AI's reading of the paper, not a verdict, and have not been through journal peer review. An institutional finding is the decision of that institution, which the site reports and links to. The site itself makes no allegation of misconduct, fraud or intent by any author, and being an author does not mean having been involved. The home page, the methodology section, the paper index and every paper page say so.

## Corrections

To report a wrong or unfair finding, [open an issue](https://github.com/yasufumi-nakata/audit-science/issues/new) with the paper's DOI and the title of the finding. Each paper page links to a prefilled issue. Findings shown to be wrong are corrected or removed.

## Notices after publication

Every Monday, [notices.yml](.github/workflows/notices.yml) compares the papers with the retractions, corrections and expressions of concern that Crossref and Retraction Watch list. When `reviews.js` lacks one, it opens an issue in Japanese, and it updates that issue when the list changes. It never changes the site, because someone has to read the notice first. It also runs when `reviews.js` changes, and closes the issue once nothing is missing. An issue closed by hand stays closed until the list changes.

Neither source has every correction, and neither has the conclusions of institutions, so look for those by hand. GitHub stops the weekly run when the repository has had no activity for 60 days.

## Publish a review

Add one object per paper to the `reviews` array in [reviews.js](reviews.js) and push to `main`. GitHub Actions runs the tests, generates static HTML, and deploys only `dist/` to GitHub Pages. The [paper index](https://www.yasufumi.net/audit-science/papers/) includes every review. The findings list links to specific findings within each paper.

| Field | Value |
| --- | --- |
| `title` | Paper title |
| `journal` | Publication name |
| `year` | Four-digit publication year |
| `doi` | DOI or DOI URL |
| `reviewer` | The AI system, with its version, that wrote the review or the summaries |
| `reviewed` | The date it was written, as `YYYY-MM-DD` |
| `findings` | Array of objects with `title` and `summary` as plain text. Use `[]` for an audited paper with no findings. |
| `checked` | Optional. What the editor checked before publication, as plain text. Leave it out when the editor did not check the review, and the page says "Not checked". |
| `notice` | Optional. A published correction or expression of concern, as `{ type, doi }`, or an array of them in the order of publication. The types are in `labels.js`. |
| `id` | Optional permanent URL identifier, such as `"000001"`. Use lowercase letters, digits, periods and hyphens. |

Each finding can also have these fields.

| Field | Value |
| --- | --- |
| `title_ja`, `summary_ja` | The Japanese title and summary. Give both or neither. |
| `issue`, `effect` | The type of the finding and its effect on the paper, from `labels.js` |
| `audit` | The number of the Audit Science finding that this one summarises. The page then credits Audit Science and links to it, and `figures.js` uses the same number. Never leave it out for a finding that came from there. |
| `own` | In place of `audit`, the number of a finding from Paper Audit's own AI audit: 1, 2, 3 and so on. Never use a number again. `figures.js` files the figure as `own-1`. |
| `outside` | In place of `audit`, the number of a finding from any other source: 1, 2, 3 and so on. Never use a number again. `figures.js` files the figure as `outside-1`. The five fields below go with it. |
| `source`, `status` | Who made the finding and how far it is confirmed, from `labels.js` |
| `dated`, `url` | The day the source published it, or the day printed there, as `YYYY-MM-DD`, and the page or document that says so |
| `by` | Optional. The account and the AI that made the finding, or a remark as `[English, Japanese]` |

By default the DOI determines the path. For example, DOI `10.0000/Example.1` maps to `/audit-science/papers/10.0000-example.1/`. Supplying `id: "000001"` gives `/audit-science/papers/000001/`. Keep the identifier stable after publication. A title change or reordering does not affect the URL.

Add further findings to the original paper's array. Append to preserve numbered links like `#finding-2`. A duplicate DOI or path fails the build before deployment. Removing a review removes its generated page at the next successful deployment.

## Preview locally

Use Node.js 24.2 or later. No package installation is needed.

```sh
npm test
npm run build
python3 -m http.server 8000 --directory dist
```

Open [the local website](http://localhost:8000/) and rebuild after changing the data. Test fixtures are written to temporary directories and never included in the site.
