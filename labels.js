// Labels in English with their Japanese. The build and the home page both use them.
// issueNames and effectNames are Audit Science's categories in this site's words. The last ones of each are for findings
// that Paper Audit made itself or took from another source.
export const issueNames = {
  "Data duplication": "データの重複", "Image duplication": "画像の重複", "Synthetic or generated data": "人工的に作られたようなデータ",
  "Image reused across papers": "他の論文との画像の使い回し", Other: "その他",
  "Numbers that do not fit": "数値の食い違い", "Statistical method": "統計の扱い", "Reversed reading": "解釈の向きが逆",
  "Altered image": "画像の加工", "Data not as described": "説明と異なるデータ", "Data without a source": "裏付けのないデータ"
};
export const effectNames = {
  "Changes outcome": "結論に影響", "Undermines a key figure": "主要な図に影響", "Methodological concern": "方法上の懸念",
  "Undermines a key result": "主要な結果に影響", "Affects a secondary result": "主な結果以外に影響",
  // What the institution or the published correction says, not this site's view.
  "Conclusions said to hold": "結論に影響なしとされる"
};
export const noticeNames = {
  "Expression of concern published": "懸念表明あり", "Correction published": "訂正あり", "Retraction published": "撤回"
};
export const funderNames = {
  KAKENHI: "科研費", AMED: "AMED", JST: "JST", MEXT: "文科省の他事業", JSPS: "JSPS の他事業", "Other public": "その他の公的資金",
  Foundations: "民間財団", "University funds": "大学の資金", Overseas: "海外の資金"
};
// Who made a finding. A finding from any but the first two gives its source in reviews.js.
export const sourceNames = {
  "Audit Science": "Audit Science", "Paper Audit’s own": "Paper Audit 自身", "Audit Academia": "Audit Academia",
  "The University of Tokyo": "東京大学", "Kyoto University": "京都大学", "Chiba University": "千葉大学", "Kansai Medical University": "関西医科大学",
  "Anonymous reader": "匿名の読者"
};
// How far a finding has been confirmed, and by whom.
export const statusNames = {
  "Found by AI, not confirmed": "自動検出（未確定）", "Public comment, not confirmed": "公開指摘（未確定）",
  "Public comment, confirmed by a correction": "公開指摘（訂正で確認）", "Institutional finding": "機関認定"
};
export const isOpen = status => status.endsWith("not confirmed");

// Findings have a number from Audit Science ("audit"), from Paper Audit ("own") or from this site's list of other sources ("outside").
// figures.js files them as 12, "own-1" and "outside-1".
export const figureKey = ({ audit, own, outside }) => audit ?? (own ? `own-${own}` : outside && `outside-${outside}`);

// The words of the link to a finding in another source, in English and Japanese.
export function sourceText({ source, by, dated }) {
  const [en, ja = en] = [by].flat();
  return [`Source: ${source}${by ? ` (${en})` : ""}, ${dated} ↗`, `出典：${sourceNames[source]}${by ? `（${ja}）` : ""}、${dated} ↗`];
}
