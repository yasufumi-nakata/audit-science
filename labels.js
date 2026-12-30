// Labels in English with their Japanese. The build and the home page both use them.
// issueNames and effectNames are Audit Science's categories in this site's words. The last ones of each are for findings
// that Paper Audit made itself.
export const issueNames = {
  "Data duplication": "データの重複", "Image duplication": "画像の重複", "Synthetic or generated data": "人工的に作られたようなデータ",
  "Image reused across papers": "他の論文との画像の使い回し", Other: "その他",
  "Numbers that do not fit": "数値の食い違い", "Statistical method": "統計の扱い", "Reversed reading": "解釈の向きが逆"
};
export const effectNames = {
  "Changes outcome": "結論に影響", "Undermines a key figure": "主要な図に影響", "Methodological concern": "方法上の懸念",
  "Undermines a key result": "主要な結果に影響"
};
export const noticeNames = { "Expression of concern published": "懸念表明あり", "Correction published": "訂正あり" };
export const funderNames = {
  KAKENHI: "科研費", AMED: "AMED", JST: "JST", MEXT: "文科省の他事業", JSPS: "JSPS の他事業", "Other public": "その他の公的資金",
  Foundations: "民間財団", "University funds": "大学の資金", Overseas: "海外の資金"
};

// Findings have a number from Audit Science ("audit") or from Paper Audit ("own"). figures.js files them as 12 and "own-1".
export const figureKey = ({ audit, own }) => audit ?? (own && `own-${own}`);
