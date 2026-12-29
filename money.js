// Amounts are stored in thousands of yen, as KAKEN and AMEDfind publish them.
export function yen(thousands, lang) {
  if (lang === "ja") {
    const man = Math.round(thousands / 10);
    const oku = Math.floor(man / 10000);
    const rest = man % 10000;
    return (oku ? oku.toLocaleString("en-US") + "億" : "") + (rest || !oku ? rest.toLocaleString("en-US") + "万" : "") + "円";
  }
  const million = thousands / 1000;
  if (million >= 1000) return "¥" + (million / 1000).toFixed(2) + " billion";
  return "¥" + (million >= 100 ? Math.round(million) : Number(million.toFixed(1))) + " million";
}

// Whether an amount is in a filter's range, written "from..to". The end is left out when there is none.
export function within(amount, range) {
  const [from, to] = range.split("..");
  return amount >= Number(from) && (!to || amount < Number(to));
}
