export const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

// Interface text in both languages. paper.css shows the one that <html lang> names.
export const both = (en, ja) => `<span lang="en">${en}</span><span lang="ja">${ja}</span>`;
