# Paper Audit

[Paper Audit](https://www.yasufumi.net/audit-science/) is an independent, dark-mode parody of [Audit Science](https://audit.science/). It is not affiliated with or endorsed by Audit Science.

## How reviews are made

AI systems write the reviews in place of peer reviewers. The editor, Yasufumi Nakata, publishes them but does not check every one. Some reviews are published exactly as the AI wrote them. The build does not audit papers, and it does not import, copy or republish data or findings from Audit Science or any other service.

Every paper page states which AI system wrote the review, the review date, and whether the editor checked it. The build fails if the AI system or the date is missing. A review without a `checked` note is shown as not checked.

## What a finding means

A finding describes a possible discrepancy in a published paper and its possible effect on the results, as read by an AI system. It is not an allegation of misconduct, fraud or intent by any author, and it has not been through journal peer review. The home page, the methodology section, the paper index and every paper page say so.

## Corrections

To report a wrong or unfair finding, [open an issue](https://github.com/yasufumi-nakata/audit-science/issues/new) with the paper's DOI and the finding number. Each paper page links to a prefilled issue. Findings shown to be wrong are corrected or removed.

## Publish a review

Add one object per paper to the `reviews` array in [reviews.js](reviews.js) and push to `main`. GitHub Actions runs the tests, generates static HTML, and deploys only `dist/` to GitHub Pages. The [paper index](https://www.yasufumi.net/audit-science/papers/) includes every review. The findings list links to specific findings within each paper.

| Field | Value |
| --- | --- |
| `title` | Paper title |
| `journal` | Publication name |
| `year` | Four-digit publication year |
| `doi` | DOI or DOI URL |
| `reviewer` | The AI system, with its version, that wrote the review |
| `reviewed` | Review date as `YYYY-MM-DD` |
| `findings` | Array of objects with `title` and `summary` as plain text. Use `[]` for an audited paper with no findings. |
| `checked` | Optional. What the editor checked before publication, as plain text. Leave it out when the editor did not check the review, and the page says "Not checked". |
| `id` | Optional permanent URL identifier, such as `"000001"`. Use lowercase letters, digits, periods and hyphens. |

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
