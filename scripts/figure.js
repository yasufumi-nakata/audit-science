// Draws the figure that explains a finding. The build puts it on the paper's page and in the home page's list.
// Text is HTML, so it keeps its size on a phone and can hold both languages. The SVGs hold only shapes.
// Each function in "types" draws one "type" of figures.js, which describes their fields.
import { both, escape } from "./html.js";

// A string reads the same in both languages. Otherwise it is [English, Japanese].
function say(value) {
  const texts = [value].flat();
  if (texts.length < 1 || texts.length > 2 || texts.some(text => typeof text !== "string" || !text.trim())) {
    throw new Error("a text must be a string or [English, Japanese]");
  }
  return texts.length === 1 ? escape(texts[0]) : both(escape(texts[0]), escape(texts[1]));
}

// Arithmetic turns null into 0, so every number of figures.js passes through here first. A missing value must never be drawn as zero.
function number(value) {
  if (!Number.isFinite(value)) throw new Error("a number is missing");
  return value;
}

const round = (value, places = 2) => Number(number(value).toFixed(places));

function list(value, name, length) {
  if (!Array.isArray(value) || !value.length || (length && value.length !== length)) throw new Error(`"${name}" is missing or has the wrong length`);
  return value;
}

const numbers = (value, name, length) => list(value, name, length).map(number);

const path = points => "M" + points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L");
// Round line caps turn a line without length into a dot that keeps its shape when the drawing is stretched.
const spots = points => points.map(([x, y]) => `M${round(x)} ${round(y)}h0`).join("");
const legend = names => `<div class="legend">${names.map(([kind, name]) => `<span><i class="${kind}"></i>${say(name)}</span>`).join("")}</div>`;
const pane = (svg, kind, name) => `<div class="pane">${svg}<div>${kind ? `<i class="${kind}">${kind.toUpperCase()}</i>` : ""}${say(name)}</div></div>`;

// ---- pairs: two columns of published values, the digits they share and the step between them

const decimals = value => (value.split(".")[1] ?? "").length;

// Worked out on the digits, so the step is as exact as the values.
function step(a, b, sum) {
  const [x, y] = [a, b].map(value => value.replace("…", ""));
  if (![x, y].every(value => /^\d+(\.\d+)?$/.test(value))) throw new Error(`"${a}" or "${b}" is not a number`);
  const places = Math.max(decimals(x), decimals(y));
  const whole = value => BigInt(value.replace(".", "") + "0".repeat(places - decimals(value)));
  const total = sum ? whole(x) + whole(y) : whole(y) - whole(x);
  if (!total) return "=";
  const digits = String(total < 0n ? -total : total).padStart(places + 1, "0");
  const cut = digits.length - places;
  const size = digits.slice(0, cut) + (places ? "." + digits.slice(cut) : "");
  return (sum ? "" : total < 0n ? "−" : "+") + (places ? size.replace(/\.?0+$/, "") : size);
}

function sharedEnd(a, b) {
  if (a === b) return a.length;
  let n = 0;
  while (n < Math.min(decimals(a), decimals(b)) && a.at(-1 - n) === b.at(-1 - n)) n++;
  return n > 1 ? n : 0;
}

const digits = (value, shared) => `${escape(value.slice(0, value.length - shared))}${shared ? `<mark>${escape(value.slice(value.length - shared))}</mark>` : ""}`;

function pairs({ groups }) {
  return list(groups, "groups").map(({ heads, rows, all }) => `<table>
      <thead><tr><td></td><th scope="col">${say(list(heads, "heads", 2)[0])}</th><th scope="col">${both("Step", "差")}</th><th scope="col">${say(heads[1])}</th></tr></thead>
      <tbody>${list(rows, "rows").map(([name, a, b, sum]) => {
        const shared = sum ? 0 : sharedEnd(a, b);
        const size = step(a, b, sum);
        return `<tr><th scope="row">${say(name)}</th><td>${digits(a, shared)}</td><td><b${shared ? "" : ' class="key"'}>${sum ? both(`sum ${size}`, `和 ${size}`) : size}</b></td><td>${digits(b, shared)}</td></tr>`;
      }).join("")}</tbody>
    </table>${all ? `<div class="steps"><span>${say(all[0])}</span>${list(all[1], "all").map(value => `<b>${escape(value)}</b>`).join(" ")}</div>` : ""}`).join("");
}

// ---- curves: record A, record B, and B laid on A

// Heights run from 0 (bottom) to 100 (top). They are evenly spaced unless they come as [x, height] pairs.
function heights({ x = [0, 100], y }) {
  const [from, to] = numbers(x, "x", 2);
  return list(y, "y").map((value, i) => Array.isArray(value) ? [number(value[0]), 100 - number(value[1])] : [from + (to - from) * i / (y.length - 1), 100 - number(value)]);
}

function curves({ a, b, together, parts, points }) {
  // fit is what lays B on A: [height factor, shift right, shift up].
  const lines = list(parts, "parts").map(part => {
    const [scale, dx, dy] = numbers(part.fit ?? [1, 0, 0], "fit", 3);
    const first = heights(part);
    const second = part.b ? heights(part.b) : first.map(([x, y]) => [x - dx, 100 - (100 - y - dy) / scale]);
    return { first, second, matrix: [1, 0, 0, scale, dx, 100 - 100 * scale - dy].map(value => round(value, 5)) };
  });
  // A line joins values that have an order. "points" leaves the others apart.
  const [kind, shape] = points ? ["dot", spots] : ["line", path];
  const svg = shapes => `<svg viewBox="-1 -5 102 110" preserveAspectRatio="none" aria-hidden="true">${shapes}</svg>`;
  const draw = (name, key) => `<path class="${kind}-${name}" d="${lines.map(line => shape(line[key])).join("")}"/>`;
  const moved = lines.map(({ second, matrix }) => `<path class="${kind}-b move" d="${shape(second)}" transform="matrix(${matrix})" style="--from:translate(0px,34px)"/>`).join("");
  return `<div class="panes">${pane(svg(draw("a", "first")), "a", a)}${pane(svg(draw("b", "second")), "b", b)}${pane(svg(draw("a wide", "first") + moved), "", together)}</div>`;
}

// ---- image: a drawing of how picture B lies on picture A. It never shows the pictures themselves.

const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const corners = ([w, h]) => [[0, 0], [w, 0], [w, h], [0, h]];

function invert([a, b, c, d, e, f]) {
  const size = a * d - b * c;
  return [d, -b, -c, a, c * f - d * e, b * e - a * f].map(value => value / size);
}

function box(points) {
  const [xs, ys] = [0, 1].map(i => points.map(point => point[i]));
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

// The same number always gives the same drawing.
function randomFrom(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const ellipse = (x, y, rx, ry, turn) => {
  const dx = rx * Math.cos(turn), dy = rx * Math.sin(turn), angle = turn * 180 / Math.PI;
  const arc = (x2, y2) => `a${round(rx, 1)} ${round(ry, 1)} ${round(angle, 0)} 1 0 ${round(x2, 1)} ${round(y2, 1)}`;
  return `M${round(x - dx, 1)} ${round(y - dy, 1)}${arc(2 * dx, 2 * dy)}${arc(-2 * dx, -2 * dy)}`;
};

// Made-up scenes that fill the area both pictures cover. "unit" is the size of one detail.
const scenes = {
  cells([x0, y0, x1, y1], unit, random) {
    let d = "";
    for (let y = y0; y < y1; y += unit) {
      for (let x = x0; x < x1; x += unit) {
        if (random() < .18) continue;
        const rx = unit * (.2 + random() * .24);
        d += ellipse(x + unit * (.25 + random() * .5), y + unit * (.25 + random() * .5), rx, rx * (.5 + random() * .5), random() * Math.PI);
      }
    }
    return `<path d="${d}"/>`;
  },
  fibres([x0, y0, x1, y1], unit, random) {
    let d = "";
    for (let y = y0 - unit; y < y1 + unit; y += unit * .8) {
      d += `M${round(x0 - unit, 1)} ${round(y, 1)}`;
      for (let x = x0; x < x1 + unit; x += unit * 1.7) d += `T${round(x, 1)} ${round(y + unit * (random() - .5) * 1.3, 1)}`;
    }
    return `<path fill="none" d="${d}"/>`;
  },
  vessels([x0, y0, x1, y1], unit, random) {
    const w = x1 - x0, h = y1 - y0, middle = x0 + w * .52;
    let d = `M${round(middle, 1)} ${round(y0, 1)}Q${round(middle + w * .06, 1)} ${round(y0 + h * .5, 1)} ${round(middle - w * .02, 1)} ${round(y1, 1)}`;
    for (let i = 0; i < 9; i++) {
      const y = y0 + h * (.06 + i * .105), side = i % 2 ? 1 : -1, reach = w * (.3 + random() * .25);
      d += `M${round(middle + w * .02, 1)} ${round(y, 1)}q${round(side * reach * .4, 1)} ${round(h * (random() * .2 - .02), 1)} ${round(side * reach, 1)} ${round(h * (random() * .16 - .04), 1)}`;
    }
    for (let i = 0; i < 16; i++) d += ellipse(x0 + w * random(), y0 + h * random(), unit * .07, unit * .07, 0);
    return `<path fill="none" d="${d}"/>`;
  },
  dish([x0, y0, x1, y1], unit, random) {
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = Math.min(x1 - x0, y1 - y0) * .46;
    let d = "";
    for (let i = 0; i < 46; i++) {
      const turn = random() * Math.PI * 2, far = r * .88 * Math.sqrt(random()), size = unit * (.08 + random() * .26);
      d += ellipse(x + far * Math.cos(turn), y + far * Math.sin(turn), size, size * (.7 + random() * .3), turn);
    }
    return `<path d="${d}"/><path fill="none" stroke="#8e8898" d="${ellipse(x, y, r, r, 0)}"/>`;
  },
  // Nine bands in a row. The fifth is at the centre.
  bands([x0, y0, x1, y1], unit, random) {
    const w = x1 - x0, h = y1 - y0;
    return Array.from({ length: 9 }, (_, i) => {
      const wide = w * (.05 + random() * .025), high = h * (.14 + random() * .22);
      return `<rect x="${round(x0 + w * (.114 + i * .0965) - wide / 2, 1)}" y="${round(y0 + h * .5 - high / 2, 1)}" width="${round(wide, 1)}" height="${round(high, 1)}" rx="${round(high * .3, 1)}"/>`;
    }).join("");
  },
  // Three lanes with two bands each, fainter to the right. The upper and the lower bands differ, so a flip shows.
  blot([x0, y0, x1, y1]) {
    const w = x1 - x0, h = y1 - y0;
    return [[.17, .3, .3], [.5, .1, .22], [.83, .07, .05]].flatMap(([x, upper, lower]) => [[.3, upper], [.7, lower]].map(([y, high]) =>
      `<rect x="${round(x0 + w * (x - .12), 1)}" y="${round(y0 + h * (y - high / 2), 1)}" width="${round(w * .24, 1)}" height="${round(h * high, 1)}" rx="${round(h * high * .3, 1)}"/>`)).join("");
  }
};

// Where the real pictures are, unless a figure says so itself in "see".
const elsewhere = ["See the original finding for those.", "実際の画像は元の指摘で見られます。"];

function image({ a, b, together, matrix, scene = "cells", see = elsewhere }, number) {
  const [sizeA, sizeB] = [a, b].map(({ size }) => numbers(size, "size", 2));
  const where = list(see, "see", 2);
  const onA = numbers(matrix, "matrix", 6);
  const onB = invert(onA);
  const frameB = corners(sizeB).map(point => apply(onA, point));
  const area = box([...corners(sizeA), ...frameB]);
  const zoom = Math.sqrt(Math.abs(onA[0] * onA[3] - onA[1] * onA[2]));
  const smaller = Math.min(sizeA[0] * sizeA[1], sizeB[0] * sizeB[1] * zoom ** 2);
  const unit = Math.sqrt(smaller / 40);
  if (!Object.hasOwn(scenes, scene)) throw new Error(`unknown scene "${scene}"`);
  const id = `scene-${number}`;
  const lines = scene === "fibres" || scene === "vessels";
  // Both frames are drawn at one scale, so an enlarged picture looks enlarged.
  const [w, h] = [0, 1].map(i => Math.max(sizeA[i], sizeB[i]));
  const thin = width => 1.6 * width / 200;
  const useA = `<use href="#${id}" class="scene-a${lines ? " lines" : ""}" stroke-width="${round(unit * .16)}"/>`;
  const useB = width => `<g transform="matrix(${onB.map(value => round(value, 5))})"><use href="#${id}" class="scene-b" stroke-width="${round(thin(width) * zoom)}"/></g>`;
  const rect = ([width, height], kind) => `<rect class="${kind}" width="${width}" height="${height}"/>`;
  const frame = ({ size, crop }, kind) => `${rect(size, `frame ${kind}`)}${crop ? `<rect class="crop ${kind}" ${["x", "y", "width", "height"].map((name, i) => `${name}="${numbers(crop, "crop", 4)[i]}"`).join(" ")}/>` : ""}`;
  const nested = ([width, height], shapes, at = "") => `<svg ${at}width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${rect([width, height], "ground")}${shapes}</svg>`;
  const shared = points => `<polygon class="shared" points="${points.map(point => point.map(value => round(value, 1)).join(",")).join(" ")}"/>`;
  const single = (picture, shapes, kind) => {
    const { size } = picture;
    const [x, y] = [(w - size[0]) / 2, (h - size[1]) / 2].map(value => round(value));
    return `<svg viewBox="${-w * .02} ${-h * .02} ${w * 1.04} ${h * 1.04}" aria-hidden="true">${nested(size, shapes, `x="${x}" y="${y}" `)}<g transform="translate(${x} ${y})">${frame(picture, kind)}</g></svg>`;
  };
  const [x0, y0, x1, y1] = area;
  const wide = x1 - x0, high = y1 - y0;
  // B starts upright on the middle of A and turns, flips or shrinks into place as the page scrolls.
  const from = [1, 0, 0, 1, (sizeA[0] - sizeB[0]) / 2, (sizeA[1] - sizeB[1]) / 2];
  const overlay = `<svg viewBox="${[x0 - wide * .02, y0 - high * .02, wide * 1.04, high * 1.04].map(value => round(value))}" aria-hidden="true">
        ${nested(sizeA, useA)}${frame(a, "a")}
        <g class="move" transform="matrix(${onA})" style="--from:matrix(${from})"><svg width="${sizeB[0]}" height="${sizeB[1]}" viewBox="0 0 ${sizeB}">${useB(wide / zoom)}</svg>${frame(b, "b")}</g></svg>`;
  return `<div class="schematic">${say([`Drawing, not the actual images. ${where[0]}`, `模式図です。${where[1]}`])}</div>
    <svg class="symbols" aria-hidden="true"><g id="${id}">${scenes[scene](area, unit, randomFrom(number))}</g></svg>
    <div class="panes${w > h * 3 ? " strips" : ""}">${pane(single(a, shared(frameB) + useA, "a"), "a", a.name)}${pane(single(b, shared(corners(sizeA).map(point => apply(onB, point))) + useB(w), "b"), "b", b.name)}${pane(overlay, "", together)}</div>`;
}

// ---- middle: a value that lies exactly between two others

function middle({ rows }) {
  return list(rows, "rows").map(({ name, points, gap }) => `<div class="middle-row"><div>${say(name)}</div>
      <ol>${list(points, "points", 3).map(([label, value], i) => `${i ? `<li class="gap">${escape(gap)}</li>` : ""}<li${i === 1 ? ' class="key"' : ""}><b>${escape(value)}</b><span>${say(label)}</span></li>`).join("")}</ol></div>`).join("");
}

// ---- runs: where a stretch of one record appears again

function runs({ rows, shape }) {
  return list(rows, "rows").map(({ name, top, bottom, range: [from, to], ends, links, also = [] }) => {
    // Each reading takes up one unit, so a run of one reading still has a width.
    const at = value => round(100 * (number(value) - from) / (to - from));
    const wave = (first, last, y) => shape ? `<path class="wave" d="${path(shape.map((value, i) => [at(first) + (at(last) - at(first)) * i / (shape.length - 1), y + 23 - value * .2]))}"/>` : "";
    const block = (first, last, y) => `<path class="block" d="M${at(first)} ${y}H${at(last)}V${y + 26}H${at(first)}Z"/>${wave(first, last, y)}`;
    return `<div class="run">${name ? `<b>${say(name)}</b>` : ""}
      <div class="run-top">${links.map(([first, last, , , label]) => label ? `<span style="left:${round((at(first) + at(last)) / 2)}%">${say(label)}</span>` : "").join("")}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="track" d="M0 0H100V26H0ZM0 74H100V100H0Z"/>${
        list(links, "links").map(([a1, a2, b1, b2]) => `<path class="ribbon" d="M${at(a1)} 26H${at(a2)}L${at(b2)} 74H${at(b1)}Z"/>`).join("")}${
        links.map(([a1, a2, b1, b2]) => block(a1, a2, 0) + block(b1, b2, 74)).join("")}${also.map(([first, last]) => block(first, last, 0)).join("")}</svg>
      ${ends ? `<div class="run-ends"><span>${say(list(ends, "ends", 2)[0])}</span><span>${say(ends[1])}</span></div>` : ""}
      <dl><dt>${both("Top", "上")}</dt><dd>${say(top)}</dd><dt>${both("Bottom", "下")}</dt><dd>${say(bottom)}</dd></dl></div>`;
  }).join("");
}

// ---- dots: a chart with axes

function dots({ x, y, series, lines = [] }) {
  const place = (axis, value) => round(100 * (number(value) - axis.range[0]) / (axis.range[1] - axis.range[0]));
  const spot = ([px, py]) => [place(x, px), 100 - place(y, py)];
  const ticks = (axis, side) => list(axis.ticks, "ticks").map(([value, label]) => `<span style="${side}:${place(axis, value)}%">${say(label)}</span>`).join("");
  const grid = y.ticks.map(([value]) => `M0 ${100 - place(y, value)}H100`).join("");
  const fine = y.every ? Array.from({ length: Math.floor((y.range[1] - y.range[0]) / y.every) + 1 }, (_, i) => `M0 ${100 - place(y, y.range[0] + i * y.every)}H100`).join("") : "";
  return `${series.length > 1 ? legend(series.map(({ kind, name }) => [kind, name])) : ""}<div class="plot">
      <div class="axis-name">${say(y.name)}</div>
      <div class="axis-y">${ticks(y, "bottom")}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="grid fine" d="${fine}"/><path class="grid" d="${grid}"/>${
        lines.map(({ points, kind }) => `<path class="${kind}" d="${path(list(points, "points").map(spot))}"/>`).join("")}${
        series.map(({ kind, points }) => points ? `<path class="dot-${kind}" d="${spots(points.map(spot))}"/>` : "").join("")}</svg>
      <div class="axis-x">${ticks(x, "left")}</div>
      <div class="axis-name x">${say(x.name)}</div></div>`;
}

// ---- bars: parts of a whole

// The longest run in which every digit is one more, or one less, than the last. On a keyboard 9 and 0 are neighbours.
function keyRun(value) {
  let longest = "";
  for (const step of [1, 9]) {
    let run = "";
    for (const digit of value.replace(/^0?\.|\./, "")) {
      run = run && (Number(run.at(-1)) + step) % 10 === Number(digit) ? run + digit : digit;
      if (run.length > longest.length) longest = run;
    }
  }
  if (longest.length < 6) throw new Error(`"${value}" has no run of digits`);
  return longest;
}

function bars({ names, rows, max, line, keys = [] }) {
  return `${legend(list(names, "names"))}<div class="bars">${list(rows, "rows").map(({ name, parts, total }) => `<div>${say(name)}</div>
      <div class="bar"${line ? ` style="--line:${round(100 * line / max)}%"` : ""}>${list(parts, "parts").map(([kind, value]) => `<i class="${kind}" style="width:${round(100 * number(value) / max)}%"></i>`).join("")}</div><b>${say(total)}</b>`).join("")}</div>${
    keys.length ? `<div class="keys">${keys.map(value => {
      const run = keyRun(value);
      return `<div><b>${escape(value)}</b><span aria-hidden="true">${[..."1234567890"].map(key => `<kbd${run.includes(key) ? ' class="key"' : ""}>${key}</kbd>`).join("")}</span></div>`;
    }).join("")}</div>` : ""}`;
}

// ---- rule: one calculation, applied row by row

function rule({ from, to, rows }) {
  return `<table><thead><tr><td></td><th scope="col">${say(from)}</th><th scope="col">${both("Calculation", "計算")}</th><th scope="col">${say(to)}</th></tr></thead>
      <tbody>${list(rows, "rows").map(([name, value, steps, result]) => `<tr><th scope="row">${say(name)}</th><td>${escape(value)}</td><td>${steps.map(item => `<b class="key">${escape(item)}</b>`).join(" ")}</td><td>${escape(result)}</td></tr>`).join("")}</tbody></table>`;
}

// ---- grid: a table whose marked cells follow a rule

// "phrases" is for cells that hold phrases, not values. On a phone they break like text instead of pushing the table off the screen.
function grid({ head, columns, rows, phrases }) {
  return `<div class="grid-scroll"><table${phrases ? ' class="phrases"' : ""}><thead><tr><th scope="col">${say(head)}</th>${list(columns, "columns").map(name => `<th scope="col">${say(name)}</th>`).join("")}</tr></thead>
      <tbody>${list(rows, "rows").map(([name, ...cells]) => `<tr><th scope="row">${say(name)}</th>${list(cells, "cells", columns.length).map(cell => cell.key ? `<td class="key">${say(cell.key)}</td>` : `<td>${say(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

const types = { pairs, curves, image, middle, runs, dots, bars, rule, grid };

function counted({ n, of, text }) {
  if (!(Number.isInteger(n) && Number.isInteger(of) && n > 0 && n <= of)) throw new Error("the count is wrong");
  const show = value => value.toLocaleString("en-US");
  return `<div class="count"><b>${show(n)}<small> / ${show(of)}</small></b><span class="meter"><i style="width:${round(100 * n / of)}%"></i></span><span>${say(text)}</span></div>`;
}

// number is the key in figures.js. extra is HTML for the foot of the figure.
export function drawFigure(number, figure, extra = "") {
  if (!Object.hasOwn(types, figure?.type)) throw new Error(`Figure ${number}: unknown type`);
  try {
    return `<figure class="figure ${figure.type}">
    <figcaption>${say(figure.title)}</figcaption>
    ${types[figure.type](figure, number)}
    ${figure.count ? counted(figure.count) : ""}${figure.note ? `<div class="figure-note">${say(figure.note)}</div>` : ""}${extra}
  </figure>`;
  } catch (error) {
    throw new Error(`Figure ${number}: ${error.message}`);
  }
}
