# Paper Audit

[Paper Audit](https://www.yasufumi.net/audit-science/) is an independent, dark-mode parody of [Audit Science](https://audit.science/). It publishes completed reviews supplied by the editor. The build does not audit papers or import results from another service.

## Publish a review

Add one object per paper to the `reviews` array in [reviews.js](reviews.js) and push to `main`. GitHub Actions runs the tests, generates static HTML, and deploys only `dist/` to GitHub Pages. The [paper index](https://www.yasufumi.net/audit-science/papers/) includes every review. The findings list links to specific findings within each paper.

| Field | Value |
| --- | --- |
| `title` | Paper title |
| `journal` | Publication name |
| `year` | Four-digit publication year |
| `doi` | DOI or DOI URL |
| `findings` | Array of objects with `title` and `summary` as plain text. Use `[]` for an audited paper with no findings. |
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
