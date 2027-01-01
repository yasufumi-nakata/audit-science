// The figure of each finding, by its Audit Science number, by "own-" and its number for Paper Audit's own, or by "outside-" and its
// number for another source. scripts/figure.js draws them.
// Numbers come from the evidence that Audit Science published with the finding, or from the figures and data files of the paper.
// For Paper Audit's own findings they always come from the paper, and for those of other sources from the source, the paper and its
// corrections. Nothing is estimated unless "note" says so.
// A text is a string that reads the same in both languages, or [English, Japanese].
//
// Every figure has "type" and "title". Optional: "count" ({ n, of, text }) and "note" (limits of the figure).
//   pairs   Values that share digits. rows: [name, A, B], or [name, A, B, true] to show the sum in place of the step.
//           "all" lists every step.
//   image   A drawing of how picture B lies on picture A, in place of the pictures. size: [width, height] in pixels.
//           "matrix" takes B's pixels to A's. "crop" is a box [x, y, width, height]. scene: cells, fibres, vessels, dish, bands or blot.
//           "see" says where the pictures are, if not in the original finding.
//   curves  Records drawn next to each other and on top of each other. Heights run from 0 to 100, evenly spaced over "x" (0 to 100),
//           or are [x, height]. "fit" is [scale, right, up], which lays B on A. B is drawn from A unless "b" gives its own heights.
//           "points: true" draws dots, for values without an order.
//   dots    A chart with axes. "lines" are guides or steps.
//   middle  A value halfway between two others.
//   runs    Stretches of one record that appear again. links: [from, to, from, to, label] on the top and the bottom track.
//   rule    One calculation that turns the first value into the second.
//   bars    Parts of a whole. "keys" shows values on a row of number keys.
//   grid    A table. Cells with "key" follow a rule. "phrases: true" is for cells that hold phrases.
export const figures = {
  35: {
    type: "pairs",
    title: ["Table 1: average S-warfarin in blood (µg/mL)", "表1：血中の S-ワルファリンの平均（µg/mL）"],
    groups: [{ heads: [["Control", "対照"], ["Usual dose", "通常量"]], rows: [[["0.5 h", "0.5時間"], "6.17", "6.37"], [["1 h", "1時間"], "5.24", "5.44"], [["2 h", "2時間"], "4.44", "4.64"], [["4 h", "4時間"], "4.06", "4.26"]] }],
    count: { n: 11, of: 11, text: ["blood draws have this gap of 0.20", "差が0.20の採血"] },
    note: ["The spread among rats also differs by 0.10 at all 11, for both S- and R-warfarin.", "ラットごとのばらつきも、S 型と R 型の両方で、11回すべて0.10の差です。"]
  },
  260: {
    type: "image",
    title: ["An invasion image in two papers", "2つの論文の、浸潤の画像"],
    a: { name: ["2020 paper: human HCT-15", "2020年の論文：ヒト HCT-15"], size: [197, 154] },
    b: { name: ["This paper: mouse lens tumour", "この論文：マウスの水晶体腫瘍"], size: [235, 186] },
    together: ["B on A, at 0.84 times its width and 0.80 times its height", "B を横0.84倍、縦0.80倍にして A に重ねる"],
    matrix: [0.8424, 0, 0, 0.8001, -0.6, 4.8]
  },
  575: {
    type: "image",
    title: ["Migrated SAS cells in Fig. 2d", "図2d の、遊走した SAS 細胞"],
    a: { name: "miR-199a-5p", size: [153, 153] },
    b: { name: "miR-199a/b-3p", size: [153, 153] },
    together: ["B on A, without any change", "B をそのまま A に重ねる"],
    matrix: [1.0001, 0.0015, -0.0015, 1.0001, 0.02, -0.07]
  },
  576: {
    type: "image",
    title: ["Migrated SAS cells in Fig. 2d", "図2d の、遊走した SAS 細胞"],
    a: { name: "miR-199b-5p", size: [156, 159] },
    b: { name: "miR-199a/b-3p", size: [156, 158] },
    together: ["B on A, mirrored and turned by about 144°", "B を左右反転し、約144度回して A に重ねる"],
    matrix: [0.8093, -0.5938, -0.5938, -0.8093, 106.4, 221.9],
    note: ["The two share about 60% of the view, measured on the published figure.", "共通するのは視野の約60%です（掲載された図で測った値）。"]
  },
  694: {
    type: "image",
    title: ["Ki-67 staining in two papers", "2つの論文の、Ki-67 の染色"],
    a: { name: ["Other paper: mice lacking PTEN", "別の論文：PTEN 欠損マウス"], size: [454, 332] },
    b: { name: ["This paper: T antigen mice", "この論文：T抗原のマウス"], size: [334, 274] },
    together: ["B on A, at 1.37 times its width and 1.24 times its height", "B を横1.37倍、縦1.24倍にして A に重ねる"],
    matrix: [1.3675, 0, 0, 1.2399, 101.8, -1.2],
    note: ["This is one of five matching pairs of stains. The two share about three quarters of the view, measured on the published figures.", "一致した5組の染色のうちの1組です。共通するのは視野の約4分の3です（掲載された図で測った値）。"]
  },
  776: {
    type: "middle",
    title: ["Fig. 3D: MCF-7 cells in the G2/M phase (%)", "図3D：G2/M 期の MCF-7 細胞の割合（%）"],
    rows: [{ name: ["One of the 18 groups", "18群のうちの1つ"], points: [[["Replicate 2", "反復2"], "17.5"], [["Replicate 3", "反復3"], "24.05"], [["Replicate 1", "反復1"], "30.6"]], gap: "6.55" }],
    count: { n: 18, of: 18, text: ["groups have replicate 3 halfway between the other two, within rounding", "反復3が残り2つの中間にある群（四捨五入の範囲）"] }
  },
  809: {
    type: "curves",
    title: ["Fig. 3e: connectivity at 40 sites", "図3e：40か所の結合の値"],
    a: ["Baseline", "平常時"],
    b: ["Seizure", "発作中"],
    together: ["B on A", "B を A に重ねる"],
    points: true,
    parts: [{ y: [26.9, 42.6, 48.5, 66.1, 61, 57.4, 64, 44, 100, 40.3, 0, 33.3, 33.5, 5.3, 35, 49.1, 57.8, 54, 50.5, 71.7, 7.9, 85.2, 10.6, 50.8, 24, 18.1, 8.3, 77.4, 29.2, 22.4, 32.8, 27, 27, 34.3, 68.4, 57.3, 87.2, 52.8, 71.5, 84.2] }],
    count: { n: 40, of: 40, text: ["sites have the same value in both states", "2つの状態で値が同じ場所"] },
    note: ["The paper’s text gives a rise from 0.13 to 0.21.", "論文の本文では、0.13から0.21に上がったとしています。"]
  },
  810: {
    type: "curves",
    title: ["Fig. 2b: connections of 14 people to three brain regions", "図2b：14人の、脳の3つの領域との結合"],
    a: "ANT",
    b: "VIM/VOP",
    together: ["B on A", "B を A に重ねる"],
    parts: [{ x: [0, 30], y: [78.1, 77.2, 100, 26.8, 21, 15.8, 0, 100, 63.3, 93.9, 56.6, 51.8, 78.9, 13.9] }, { x: [35, 65], y: [0, 31.1, 0, 100, 46.4, 18.2, 79.9, 0, 50.1, 8.3, 59.4, 19.6, 28.9, 0] }, { x: [70, 100], y: [22.9, 0, 0, 0, 59.3, 24.8, 100, 0, 0, 0, 0, 54.4, 0, 28.2] }],
    count: { n: 70, of: 70, text: ["values are the same for both targets", "2つの標的で同じ値"] },
    note: ["From left: frontal, temporal and occipital. The count also covers two other regions.", "左から、前頭葉、側頭葉、後頭葉です。件数には、ほかの2つの領域も含みます。"]
  },
  3382: {
    type: "image",
    title: ["Brain vessels in Fig. 2c and Fig. 3a", "図2c と図3a の、脳の血管"],
    a: { name: ["Fig. 2c: 1,300 nm, 20 ms", "図2c：1,300 nm、20ミリ秒"], size: [529, 491] },
    b: { name: ["Fig. 3a: 1,200 nm, 5 ms", "図3a：1,200 nm、5ミリ秒"], size: [408, 355] },
    together: ["B on A, enlarged 1.35 times", "B を1.35倍にして A に重ねる"],
    matrix: [1.3445, 0.0021, -0.0021, 1.3445, -30.9, 27.1],
    scene: "vessels"
  },
  3778: {
    type: "image",
    title: ["HIF-2α staining in Fig. 3f and Fig. 4f", "図3f と図4f の HIF-2α の染色"],
    a: { name: ["Fig. 3f: antibody study", "図3f：抗体の実験"], size: [210, 223] },
    b: { name: ["Fig. 4f: ageing study", "図4f：加齢の実験"], size: [216, 226] },
    together: ["B on A, at 0.97 times its size", "B を0.97倍にして A に重ねる"],
    matrix: [0.9742, -0.0001, 0.0001, 0.9742, 0.29, 0.62],
    note: ["A second pair in the same figures also matches.", "同じ2つの図の、もう1組の画像も一致します。"]
  },
  4627: {
    type: "dots",
    title: ["Standard deviations in the two dose tables, against random numbers", "2つの用量の表の標準偏差と、乱数の関係"],
    x: { name: ["NumPy random number (seed 1)", "NumPy の乱数（シード1）"], range: [-2.6, 2.1], ticks: [[-2, "−2"], [-1, "−1"], [0, "0"], [1, "1"], [2, "2"]] },
    y: { name: ["Standard deviation in the table", "表の標準偏差"], range: [1.5, 6.5], ticks: [[2, "2"], [4, "4"], [6, "6"]] },
    lines: [{ kind: "guide", points: [[-2.6, 1.7], [2.1, 4.05]] }, { kind: "guide", points: [[-2.6, 2.4], [1.5, 6.5]] }],
    series: [{ kind: "a", name: ["Mouse table", "マウスの表"], points: [[1.6243, 3.8122], [-0.6118, 2.6941], [-0.5282, 2.7359], [-1.073, 2.4635], [0.8654, 3.4327], [-2.3015, 1.8492], [1.7448, 3.8724], [-0.7612, 2.6194], [0.319, 3.1595], [-0.2494, 2.8753], [1.4621, 3.7311], [-2.0601, 1.9699]] }, { kind: "b", name: ["Human table", "ヒトの表"], points: [[-0.3224, 4.6776], [-0.3841, 4.6159], [1.1338, 6.1338], [-1.0999, 3.9001], [-0.1724, 4.8276], [-0.8779, 4.1221], [0.0422, 5.0422], [0.5828, 5.5828], [-1.1006, 3.8994], [1.1447, 6.1447], [0.9016, 5.9016], [0.5025, 5.5025]] }],
    count: { n: 24, of: 24, text: ["standard deviations equal 3 + 0.5 × or 5 + a random number", "「3＋0.5×乱数」か「5＋乱数」と一致する標準偏差"] }
  },
  4844: {
    type: "rule",
    title: ["From the control values to the values after p97 inhibition", "対照の値から、p97 を阻害した群の値へ"],
    from: ["Fig. 5f: control", "図5f：対照"],
    to: ["Fig. 5l: p97 inhibited", "図5l：p97 を阻害"],
    rows: [[["Example 1", "例1"], "1.105753", ["− 0.1", "÷ 0.403147"], "2.494755"], [["Example 2", "例2"], "0.963710", ["− 0.1", "÷ 0.403147"], "2.142420"], [["Example 3", "例3"], "1.165354", ["− 0.1", "÷ 0.403147"], "2.642595"]],
    count: { n: 50, of: 50, text: ["values after p97 inhibition in Fig. 5l equal this calculation", "この計算と一致する値（図5l の p97 を阻害した群）"] }
  },
  4903: {
    type: "image",
    title: ["EPO-stained cells in Fig. 3C and Fig. 4D", "図3C と図4D の、EPO で染色した細胞"],
    a: { name: ["Fig. 3C: GATA-2", "図3C：GATA-2"], size: [91, 68] },
    b: { name: ["Fig. 4D: wild-type GATA-1", "図4D：野生型 GATA-1"], size: [142, 99] },
    together: ["B on A after a quarter turn, at 0.68 times its size", "B を90度回し、0.68倍にして A に重ねる"],
    matrix: [-0.0036, -0.6815, 0.6815, -0.0036, 7.3073, 95.0248]
  },
  5162: {
    type: "pairs",
    title: ["Gas uptake in Fig. 2a and Supplementary Fig. 15 (mL/g)", "図2a と補足図15 のガス吸着量（mL/g）"],
    groups: [{ heads: [["Fig. 2a", "図2a"], ["100-second test", "100秒の測定"]], rows: [[["CO2, 200 K", "CO2、200 K"], "24.8075", "5.8075"]], all: [["All gaps, 200 to 370 K", "200〜370 K の差"], ["19", "22", "22", "18", "13", "9", "6", "2", "1", "1", "2", "3", "2", "2", "1", "1", "1", "1"]] }, { heads: [["Fig. 2a", "図2a"], ["100-second test", "100秒の測定"]], rows: [[["Acetylene, 200 K", "アセチレン、200 K"], "11.5514", "4.5514"]], all: [["All gaps, 200 to 370 K", "200〜370 K の差"], ["7", "7.3", "7.5", "8.3", "8", "8.5", "8.5", "9", "8.5", "9", "10", "11", "13.1", "9.5", "6", "5", "3", "1"]] }],
    count: { n: 36, of: 36, text: ["gaps are whole numbers (CO2) or multiples of 0.1 (acetylene)", "差が整数（CO2）か0.1の倍数（アセチレン）の組"] }
  },
  7604: {
    type: "dots",
    title: ["Extended Data Fig. 1a: load of one curve minus the other", "拡張データ図1a：2本の曲線の荷重の差"],
    x: { name: ["Row of the sheet", "表の行"], range: [4, 341], ticks: [[4, "4"], [100, "100"], [200, "200"], [300, "300"]] },
    y: { name: ["Gap in load (N)", "荷重の差（N）"], range: [-3, 5], ticks: [[-2, "−2"], [0, "0"], [2, "2"], [4, "4"]] },
    lines: [{ kind: "line-b", points: [[4, -0.07], [33, -0.07], [33, 0.2], [76, 0.2], [76, 3.7], [98, 3.7], [98, 3.77], [337, 3.77], [337, 2.77], [339, 2.77], [339, -1.73], [340, -1.73]] }],
    series: [{ kind: "b", name: ["Gap", "差"] }],
    count: { n: 330, of: 336, text: ["steps from row to row leave the gap unchanged", "次の行に移っても差が変わらない回数"] },
    note: ["In the last row the gap is −60.16 N, off this chart.", "最後の行の差は −60.16 N で、図の範囲の外です。"]
  },
  7680: {
    type: "runs",
    title: ["Where a stretch of a curve appears again, by angle", "曲線の同じ並びが、もう一度現れる角度"],
    rows: [{ name: ["Fig. 2b, FPB", "図2b、FPB"], top: ["24.50–25.00°", "24.50〜25.00°"], bottom: ["25.50–26.00°", "25.50〜26.00°"], range: [24.2, 26.3], ends: ["24.2°", "26.3°"], links: [[24.5, 25, 25.5, 26, ["51 readings", "51個"]]] }, { name: ["Fig. 2b, MoSe2/FPBI", "図2b、MoSe2/FPBI"], top: ["37.83–38.14° and 38.07–38.23°", "37.83〜38.14° と38.07〜38.23°"], bottom: ["38.28–38.59° and 39.22–39.38°", "38.28〜38.59° と39.22〜39.38°"], range: [37.6, 39.6], ends: ["37.6°", "39.6°"], links: [[37.83, 38.14, 38.28, 38.59, "32"], [38.07, 38.23, 39.22, 39.38, "17"]] }, { name: ["Supplementary Fig. 8, after 20 test cycles", "補足図8、光触媒の試験を20回した後"], top: ["25.35–26.15°", "25.35〜26.15°"], bottom: ["26.60–27.40°", "26.60〜27.40°"], range: [25.1, 27.7], ends: ["25.1°", "27.7°"], links: [[25.35, 26.15, 26.6, 27.4, ["81 readings", "81個"]]] }]
  },
  8524: {
    type: "middle",
    title: ["Responses of the example neurons at 0°", "例の神経細胞の、0度での反応"],
    rows: [{ name: ["Fig. 5d, control", "図5d、対照"], points: [[["Trial 1", "1回目"], "0.024714"], [["Trial 3", "3回目"], "0.049085"], [["Trial 2", "2回目"], "0.073456"]], gap: "0.024371" }, { name: ["Fig. 5d, SeeDB-Live", "図5d、SeeDB-Live"], points: [[["Trial 1", "1回目"], "0.017159"], [["Trial 3", "3回目"], "0.039245"], [["Trial 2", "2回目"], "0.061331"]], gap: "0.022086" }, { name: ["Extended Data Fig. 8d, control", "拡張データ図8d、対照"], points: [[["Trial 1", "1回目"], "0.421539"], [["Trial 3", "3回目"], "0.494197"], [["Trial 2", "2回目"], "0.566855"]], gap: "0.072658" }, { name: ["Extended Data Fig. 8d, SeeDB-Live", "拡張データ図8d、SeeDB-Live"], points: [[["Trial 1", "1回目"], "0.524568"], [["Trial 3", "3回目"], "0.597477"], [["Trial 2", "2回目"], "0.670386"]], gap: "0.072909" }],
    count: { n: 32, of: 32, text: ["sets of trials (four data sets, eight angles) have trial 3 halfway", "3回目が1回目と2回目の中間にある組（4つのデータ × 8つの角度）"] }
  },
  8528: {
    type: "middle",
    title: ["Supplementary Fig. S57: three simulation runs", "補足図S57：3回のシミュレーション"],
    rows: [{ name: ["One time point of the first panel", "最初の図の、ある時点"], points: [[["Run 2", "2回目"], "1.2558"], [["Run 3", "3回目"], "1.27525"], [["Run 1", "1回目"], "1.2947"]], gap: "0.01945" }],
    count: { n: 7068, of: 7068, text: ["points in Fig. S57 and S58 have run 3 halfway between runs 1 and 2", "3回目が1回目と2回目の中間にある点（補足図S57 と S58）"] }
  },
  8533: {
    type: "pairs",
    title: ["Fig. 7D: mouse 1 and the average of the other five", "図7D：1匹目の値と、残り5匹の平均"],
    groups: [{ heads: [["Mouse 1", "1匹目"], ["Average of mice 2–6", "2〜6匹目の平均"]], rows: [["Cebpa", "0.234134", "0.234134"], ["Spp1", "12.100611", "12.100611"], ["Timp1", "4.771618", "4.771618"], ["Il1b", "5.098422", "5.098422"], ["Ccl2", "11.149685", "11.149685"]] }],
    count: { n: 14, of: 14, text: ["genes have the average as the value of mouse 1", "1匹目の値が、残り5匹の平均と同じ遺伝子"] },
    note: ["Col1a1 is rounded in the sheet (3.1, average 3.09).", "Col1a1 は表で丸められています（3.1、平均は3.09）。"]
  },
  8746: {
    type: "grid",
    title: ["Fig. 3E: the four samples of each group", "図3E：各群の4つの試料"],
    head: ["Group", "群"],
    columns: ["1", "2", "3", "4"],
    rows: [["I-PpoI −, Eto +", ["values", "数値"], ["values", "数値"], { key: "(1 + 2) ÷ 2" }, { key: "(2 + 3) ÷ 2" }], ["I-PpoI −, Eto −", ["values", "数値"], ["values", "数値"], ["values", "数値"], { key: "(1 + 2 + 3) ÷ 3" }], ["I-PpoI +, Eto +", ["values", "数値"], ["values", "数値"], { key: "(1 + 2) ÷ 2" }, { key: ["same as 3", "3と同じ"] }], ["I-PpoI +, Eto −", ["values", "数値"], ["values", "数値"], ["values", "数値"], { key: "(1 + 2 + 3) ÷ 3 − 40" }]],
    count: { n: 6, of: 16, text: ["columns can be computed from other columns", "他の列から計算できる列"] },
    note: ["In the last group, this holds at 13 of the 16 time points.", "最後の群では、16時点のうち13時点で成り立ちます。"]
  },
  8898: {
    type: "dots",
    title: ["Fig. 2c: distance divided by spot diameter", "図2c：距離を輝点の直径で割った値"],
    x: { name: ["Spots, in the order of the sheet", "輝点（表の順）"], range: [0, 62], ticks: [[1, "1"], [30, "30"], [61, "61"]] },
    y: { name: ["Distance ÷ diameter", "距離 ÷ 直径"], range: [0.85, 1], ticks: [[0.85, "0.85"], [0.9, "0.90"], [0.95, "0.95"], [1, "1.00"]] },
    series: [{ kind: "a", name: "6myc-VEX2-GFP", points: [[1, 0.9], [2, 0.9], [3, 0.9], [4, 0.9], [5, 0.9], [6, 0.9], [7, 0.9], [8, 0.9], [9, 0.9], [10, 0.9], [11, 0.9], [12, 0.9], [13, 0.9], [14, 0.9], [15, 0.9], [16, 0.95], [17, 0.95], [18, 0.95], [19, 0.95], [20, 0.95], [21, 0.95], [22, 0.95], [23, 0.95], [24, 0.95], [25, 0.95], [26, 0.95], [27, 0.95], [28, 0.95], [29, 0.95]] }, { kind: "b", name: "GFP-VEX2-12myc", points: [[30, 0.9], [31, 0.9], [32, 0.9], [33, 0.9], [34, 0.9], [35, 0.9], [36, 0.9], [37, 0.9], [38, 0.9], [39, 0.9], [40, 0.9], [41, 0.9], [42, 0.9], [43, 0.9], [44, 0.9], [45, 0.9], [46, 0.9], [47, 0.95], [48, 0.95], [49, 0.95], [50, 0.95], [51, 0.95], [52, 0.95], [53, 0.95], [54, 0.95], [55, 0.95], [56, 0.95], [57, 0.95], [58, 0.95], [59, 0.95], [60, 0.95], [61, 0.95]] }],
    count: { n: 61, of: 61, text: ["distances are exactly 0.90 or 0.95 times the diameter", "直径のちょうど0.90倍か0.95倍の距離"] }
  },
  9038: {
    type: "image",
    title: ["Sox2 staining of the brain in Fig. 3a", "図3a の、脳の Sox2 の染色"],
    a: { name: "FblΔ/+", size: [411, 411] },
    b: { name: ["DKO (double knockout)", "DKO（二重欠損）"], size: [411, 411] },
    together: ["B on A, mirrored", "B を左右反転して A に重ねる"],
    matrix: [-0.9995, 0.0001, 0.0001, 0.9995, 409.94, -1.7]
  },
  9143: {
    type: "image",
    title: ["Tumour sections in Fig. 2E and Fig. 3D", "図2E と図3D の、腫瘍の切片"],
    a: { name: ["Fig. 2E: DMSO, day 24", "図2E：DMSO、24日目"], size: [378, 283] },
    b: { name: ["Fig. 3D: wild type, day 20", "図3D：野生型、20日目"], size: [518, 390] },
    together: ["B on A, at 0.73 times its size", "B を0.73倍にして A に重ねる"],
    matrix: [0.7293, 0.0001, -0.0001, 0.7293, -0.45, -1.28],
    note: ["A second pair (Fig. 3D and 4D) matches after an upside-down flip.", "別の1組（図3D と図4D）も、上下を反転すると一致します。"]
  },
  9280: {
    type: "image",
    title: ["Muscle sections in Fig. 2a and Fig. 8f", "図2a と図8f の、筋肉の切片"],
    a: { name: ["Fig. 2a: healthy diaphragm", "図2a：健康な横隔膜"], size: [398, 299] },
    b: { name: ["Fig. 8f: treated quadriceps", "図8f：治療後の大腿四頭筋"], size: [481, 361] },
    together: ["B on A, at 0.41 times its size", "B を0.41倍に縮めて A に重ねる"],
    matrix: [0.4149, 0.0053, -0.0053, 0.4149, 216.9, 163.6]
  },
  9290: {
    type: "pairs",
    title: ["Single-cell readings of two proteins on different days", "違う日に測った2つのタンパク質の、細胞ごとの値"],
    groups: [{ heads: [["Fig. 1b: p-PI3K, day 7", "図1b：p-PI3K、7日目"], ["Fig. 1a (Extended): p-JAK2, day 2", "拡張図1a：p-JAK2、2日目"]], rows: [[["Row 4", "4行目"], "61.8490566", "161.8490566"], [["Row 5", "5行目"], "55.53571429", "525.53571429"], [["Row 13", "13行目"], "73.29746835", "713.29746835"], [["Row 16", "16行目"], "47.4591195", "47.4591195"]] }],
    count: { n: 26, of: 30, text: ["pairs share their decimals: 16 are equal and 10 differ by a multiple of 10", "小数部分が同じ組（16組は同じ値、10組は差が10の倍数）"] },
    note: ["This is one of several pairs of proteins and days with shared decimals.", "小数部分が同じになるタンパク質と日の組は、ほかにもあります。"]
  },
  9383: {
    type: "pairs",
    title: ["TJP2 readings in Fig. 3B and Fig. 4B", "図3B と図4B の TJP2 の値"],
    groups: [{ heads: [["Fig. 3B", "図3B"], ["Fig. 4B", "図4B"]], rows: [[["Example 1", "例1"], "24.7286434173584", "24.7286434173584"], [["Example 2", "例2"], "23.4448833465576", "23.9448833465576"], [["Example 3", "例3"], "24.7323265075684", "22.7323265075684"], [["Example 4", "例4"], "23.0412540435791", "26.5412540435791"]] }],
    count: { n: 12, of: 12, text: ["readings in Fig. 4B keep the decimals of Fig. 3B", "小数の末尾が図3B と同じ値（図4B の TJP2）"] },
    note: ["The three identical values are from the PBS group in both figures. For the other nine the treatment differs: 12-HHT in Fig. 3B, and TNFα with or without 12-HHT in Fig. 4B.", "同じ値の3個は、どちらの図でも PBS の群です。残りの9個は条件が違い、図3B は 12-HHT、図4B は TNFα（12-HHT の有無は両方）です。"]
  },
  9385: {
    type: "middle",
    title: ["Fig. 3A: three replicates of each sample", "図3A：各試料の3つの反復"],
    rows: [{ name: ["Winter", "冬"], points: [[["Replicate 1", "反復1"], "0.088363"], [["Replicate 2", "反復2"], "0.200001"], [["Replicate 3", "反復3"], "0.311639"]], gap: "0.111638" }, { name: ["Winter, then 14 days at 23 °C", "冬の後、23℃で14日"], points: [[["Replicate 1", "反復1"], "0.127403"], [["Replicate 2", "反復2"], "0.149840"], [["Replicate 3", "反復3"], "0.172277"]], gap: "0.022437" }, { name: ["Spring", "春"], points: [[["Replicate 1", "反復1"], "0.025207"], [["Replicate 2", "反復2"], "0.063602"], [["Replicate 3", "反復3"], "0.101997"]], gap: "0.038395" }, { name: ["Spring, then 28 days at 23 °C", "春の後、23℃で28日"], points: [[["Replicate 1", "反復1"], "0.601945"], [["Replicate 2", "反復2"], "0.605445"], [["Replicate 3", "反復3"], "0.608945"]], gap: "0.003500" }],
    count: { n: 10, of: 10, text: ["samples have replicate 2 halfway between the other two", "反復2が残り2つの中間にある試料"] }
  },
  9476: {
    type: "image",
    title: ["Patient tumour GBM2 in Fig. 8A", "図8A の、患者の腫瘍 GBM2"],
    a: { name: ["MST4 stain", "MST4 の染色"], size: [374, 280] },
    b: { name: ["LC3B stain", "LC3B の染色"], size: [375, 280] },
    together: ["B on A, turned by about 44°", "B を約44度回して A に重ねる"],
    matrix: [0.7249, 0.6882, -0.6882, 0.7249, 156.22, -66.16]
  },
  9542: {
    type: "image",
    title: ["Stained stem cells in Fig. 1a and Fig. 2a", "図1a と図2a の、染色した幹細胞"],
    a: { name: ["Fig. 1a: 50 g/L", "図1a：50 g/L"], size: [560, 405] },
    b: { name: ["Fig. 2a: 10 g/L, no NAD+", "図2a：10 g/L、NAD+ なし"], size: [589, 426] },
    together: ["B on A, at 0.95 times its size", "B を0.95倍にして A に重ねる"],
    matrix: [0.9511, -0.0001, 0.0001, 0.9511, -1.4, -0.28]
  },
  9856: {
    type: "pairs",
    title: ["Signal at four masses in Fig. 4b(i) and 4c(i)", "図4b(i) と図4c(i) の、4つの質量での信号"],
    groups: [{ heads: [["Without LctA_AT1", "LctA_AT1 なし"], ["With acetyl-CoA", "アセチル CoA あり"]], rows: [["m/z 12777.5", "1.12557", "5.12557"], ["m/z 12778.5", "3.40389", "2.40389"], ["m/z 12779.5", "5.93527", "2.93527"], ["m/z 12857.5", "1.68885", "9.68885"]] }],
    count: { n: 1270, of: 1350, text: ["points have the same value in both spectra", "2本のスペクトルで同じ値の点"] },
    note: ["Of the other 80, 22 differ by a whole number and 30 by a factor of 4, 10 or 20.", "残り80点のうち、22点は整数の差、30点は4倍・10倍・20倍です。"]
  },
  10106: {
    type: "image",
    title: ["Cell nuclei in Fig. 8C and Fig. 8E", "図8C と図8E の細胞核"],
    a: { name: ["Fig. 8C: transplanted mouse", "図8C：移植を受けたマウス"], size: [588, 534] },
    b: { name: ["Fig. 8E: female control", "図8E：メスの対照"], size: [594, 549] },
    together: ["B on A, turned by about 92° and stretched", "B を約92度回し、縦に伸ばして A に重ねる"],
    matrix: [-0.0252, -1.2236, 0.8696, -0.0395, 7.73, 595.29],
    note: ["The match is clear only in blue, the colour that marks the nuclei.", "一致がはっきり分かるのは、細胞核を示す青の成分だけです。"]
  },
  10122: {
    type: "image",
    title: ["Nerve-injury panels in Fig. 4A", "図4A の、神経損傷の画像"],
    a: { name: ["Without CGRP", "CGRP なし"], size: [324, 321] },
    b: { name: ["With CGRP", "CGRP あり"], size: [322, 319] },
    together: ["B on A after a half turn", "B を約180度回して A に重ねる"],
    matrix: [-0.9986, -0.0318, 0.0318, -0.9986, 378.7, 367.8],
    note: ["The angle (178°) and the shared part (69%) come from the source. The position was measured on the published figure.", "角度（178度）と重なる割合（69%）は元の指摘の値で、重なる位置は掲載された図で測りました。"]
  },
  10127: {
    type: "image",
    title: ["Bone marrow in Fig. 5B", "図5B の骨髄"],
    a: { name: "Ara-C", size: [371, 291] },
    b: { name: ["Ara-C and Plerixafor", "Ara-C と Plerixafor"], size: [371, 291] },
    together: ["B on A, mirrored, at 0.95 times its size", "B を左右反転し、0.95倍にして A に重ねる"],
    matrix: [-0.9525, 0.0002, 0.0002, 0.9525, 360.05, -17.82]
  },
  10138: {
    type: "image",
    title: ["Elastic-fibre staining of the aorta in Fig. 3A", "図3A の、大動脈の弾性線維の染色"],
    a: { name: ["Without the transgene", "遺伝子導入なし"], size: [244, 180] },
    b: { name: ["With the transgene", "遺伝子導入あり"], size: [224, 181] },
    together: ["B on A, turned by about 33°, at 0.87 times its size", "B を約33度回し、0.87倍にして A に重ねる"],
    matrix: [0.7132, -0.458, 0.5109, 0.7215, 113.15, 14.84],
    scene: "fibres"
  },
  10141: {
    type: "image",
    title: ["TNFα-treated dishes in Fig. 2B", "図2B の、TNFα で処理した培養皿"],
    a: { name: ["Donor 4", "ドナー4"], size: [414, 413] },
    b: { name: ["Donor 5", "ドナー5"], size: [414, 414] },
    together: ["B on A after a quarter turn", "B を90度回して A に重ねる"],
    matrix: [0, 0.9822, -0.9822, 0, 404.83, 4.44],
    scene: "dish"
  },
  10158: {
    type: "image",
    title: ["Small intestine in Fig. 1D", "図1D の小腸"],
    a: { name: "Part 1", size: [580, 590] },
    b: { name: "Part 2", size: [590, 590] },
    together: ["B on A, turned by about 48°", "B を約48度回して A に重ねる"],
    matrix: [0.6676, -0.7443, 0.7443, 0.6676, -216.8157, 152.543]
  },
  10249: {
    type: "image",
    title: ["Cortex sections in Fig. 2", "図2 の、大脳皮質の切片"],
    a: { name: ["Area 9m", "9m 野"], size: [917, 1735] },
    b: { name: ["Area 8Bm", "8Bm 野"], size: [919, 1735] },
    together: ["B on A, slightly tilted and shortened", "B を少し傾け、縦に縮めて A に重ねる"],
    matrix: [0.999, 0.037, -0.04, 0.9243, 145.65, -22.12]
  },
  10251: {
    type: "image",
    title: ["Close-ups of microglia in Fig. 7C", "図7C の、ミクログリアの拡大画像"],
    a: { name: ["No S100B, saline", "S100B 欠損、生理食塩水"], size: [70, 64] },
    b: { name: ["Normal mice, MPTP", "通常のマウス、MPTP"], size: [64, 59] },
    together: ["B on A, enlarged about 1.4 times", "B を約1.4倍にして A に重ねる"],
    matrix: [1.4073, -0.0041, -0.0047, 1.4617, -24.29, -8.31]
  },
  10419: {
    type: "curves",
    title: ["Extended Data Fig. 1: height profiles after 7 and 8 minutes", "拡張データ図1：成長7分と8分の、高さの曲線"],
    a: ["7 minutes", "7分"],
    b: ["8 minutes", "8分"],
    together: ["B on A, moved 1.8 µm right and 0.3 nm up", "B を右に1.8 µm、上に0.3 nm 動かして A に重ねる"],
    parts: [{ x: [15.222, 100], y: [100, 96.9, 94.8, 94.4, 94.9, 94, 94, 93.2, 70.1, 33.2, 21.5, 20.6, 17.4, 32.6, 67.3, 84.8, 85.8, 85.7, 84.5, 82, 78.7, 77.8, 78.3, 78.6, 80.9, 81.7, 80.3, 81.6, 82.9, 82.7, 84.4, 83.4, 82.7, 81.8, 84.5, 81.7, 46.5, 19.4, 13.1, 15.4, 13.5, 39.6, 73.9, 82.2, 82.6, 79, 79.2, 81.8, 81.1, 78.7, 79.4, 79.8, 80.5, 79.8, 81.5, 82, 82.6, 83.9, 85.7, 88.3, 90.8, 92.6, 92.5, 74.9, 34.8, 21.9, 21.4, 20.3, 29.7, 71.1, 87.2, 87.2, 88.1, 87, 86.3, 87.6, 85.8, 84.9, 85.8, 84.6, 84, 81.2, 81.3, 79.4, 81.9, 83.9, 85.8, 86.6, 86.3, 82.9, 80.3, 47.9, 18.9, 17.8, 19.8, 19.1, 49.4, 88.9, 94, 93, 96.9, 98, 96.4, 93.3, 94.7, 94.1, 95.2, 93.4, 95.4, 92.8, 91.8, 89.5, 89.9, 91.6, 91.6, 91.7, 92, 90.1, 77.7, 36.2, 20.8, 24.3, 24.6, 27, 62.1, 87.4, 87.1, 86, 85.5, 88.4, 87.9, 87.3, 88.7, 88.5, 86, 84, 82.7, 80.6, 78.3, 77.9, 76.5, 75.4, 77.1, 77.2, 75, 71.9, 52.5, 16.5, 10, 10.1, 8.7, 25.1, 64.3, 78.4, 79.6, 79.5, 76.3, 77, 78.1, 78.3, 78.1, 79.7, 79, 76.6, 75.9, 77.6, 80.9, 81.8, 82.9, 85.2, 86.6, 87.5, 87.8, 80.2, 52.1, 26.7, 25.2, 26.1, 32.1, 59.6, 91, 96.2, 95.9, 95.1, 95.7, 95.8, 96.4, 97.2], fit: [1, 15.222, 8.686] }],
    count: { n: 188, of: 188, text: ["points match after this shift", "ずらすと一致する点"] }
  },
  10587: {
    type: "pairs",
    title: ["Fig. 4j: replicates 1 and 3 of a mutant group", "図4j：変異マウスの群の反復1と反復3"],
    groups: [{ heads: [["Replicate 1", "反復1"], ["Replicate 3", "反復3"]], rows: [[["0 min", "0分"], "4.4", "4.8"], [["5 min", "5分"], "13.1", "13.5"], [["30 min", "30分"], "17.6", "18.0"], [["120 min", "120分"], "7.4", "7.8"]] }],
    count: { n: 11, of: 12, text: ["time points in the two mutant groups have this gap of 0.4", "差が0.4の時点（変異マウス2群の計）"] },
    note: ["Replicate 4 is replicate 2 plus 0.7 at 9 of 12 time points.", "反復4は、12時点中9時点で反復2に0.7を足した値です。"]
  },
  10743: {
    type: "rule",
    title: ["Fig. 7C: weights in the spreadsheet (g)", "図7C：表計算ファイルの体重（g）"],
    from: ["Another mouse", "別のマウス"],
    to: ["This mouse", "このマウス"],
    rows: [[["Week 10", "10週"], "26.6", ["− 0.9"], "25.7"], [["Week 12", "12週"], "26.9", ["− 0.9"], "26.0"], [["Week 16", "16週"], "27.1", ["− 0.9"], "26.2"]],
    count: { n: 4, of: 4, text: ["weights of this mouse from week 10 to 16 are formulas", "計算式で入力された体重（この1匹の10〜16週）"] },
    note: ["The sheet holds formulas such as =X5-0.9. Column X holds the other mouse’s weights.", "表には =X5-0.9 のような計算式が入っています。X列が「別のマウス」の体重です。"]
  },
  10744: {
    type: "pairs",
    title: ["Fig. 1R: readings for two genes", "図1R：2つの遺伝子の測定値"],
    groups: [{ heads: ["IL-1β", "p16"], rows: [[["Example 1", "例1"], "0.75712581", "1.45712581"], [["Example 2", "例2"], "1.10694011", "1.00694011"], [["Example 3", "例3"], "2.92435946", "2.32435946"]] }],
    count: { n: 20, of: 22, text: ["pairs are the same from the third decimal place on (12 pairs in Fig. 1R, 10 in Supplementary Fig. 1)", "小数第3位から下が同じ組（図1R の12組と、補足図1 の10組のうち）"] },
    note: ["Audit Science counts all 22. In the other two, the digits nearly match.", "Audit Science は22組すべてと数えています。残りの2組は、数字の並びがほぼ同じです。"]
  },
  10774: {
    type: "pairs",
    title: ["Source data for two figures", "2つの図の元データ"],
    groups: [{ heads: [["Fig. 7b: SQSTM1", "図7b：SQSTM1"], ["Fig. 7d: BAG3-EGFP", "図7d：BAG3-EGFP"]], rows: [[["Example 1", "例1"], "20.59", "20.59"], [["Example 2", "例2"], "323.64", "323.64"]] }, { heads: [["Fig. S2a: control, week 2", "補足図2a：対照、2週目"], ["Mutant, week 3", "変異、3週目"]], rows: [[["Mouse 1 (g)", "1匹目（g）"], "7.79", "7.79"], [["Mouse 2 (g)", "2匹目（g）"], "6.58", "6.58"]] }],
    count: { n: 127, of: 127, text: ["values are the same (106 fluorescence, 21 weight)", "同じ値（蛍光106個、体重21個）"] }
  },
  10806: {
    type: "pairs",
    title: ["Fig. 1t: the eight values of one group, cut in half", "図1t：1つの群の8個の値を、半分に分けたもの"],
    groups: [{ heads: [["First four", "前半4個"], ["Last four", "後半4個"]], rows: [[["1st", "1番目"], "24.6093", "26.6093"], [["2nd", "2番目"], "21.5149", "27.5149"], [["3rd", "3番目"], "18.8093", "18.8093"], [["4th", "4番目"], "14.1745", "15.1745"]] }],
    count: { n: 4, of: 4, text: ["values in the second half keep the decimals of the first half", "前半と小数部分が同じ値（後半4個のうち）"] }
  },
  10810: {
    type: "runs",
    title: ["Three of the repeated runs, by row of the sheet", "一致した並びのうち3か所（表の行の順）"],
    rows: [{ name: ["Investigation time", "探索時間"], top: ["Column B, rows 5–17", "B列の5〜17行目"], bottom: ["Column F, rows 20–32", "F列の20〜32行目"], range: [5, 41], links: [[5, 18, 20, 33, ["13 mice", "13匹"]]] }, { name: ["Investigation time, within one column", "探索時間、同じ列の中"], top: ["Column C, rows 8–18", "C列の8〜18行目"], bottom: ["Column C, rows 30–40", "C列の30〜40行目"], range: [5, 41], links: [[8, 19, 30, 41, ["11 mice", "11匹"]]] }, { name: ["Distance travelled", "移動距離"], top: ["Column M, rows 7–20", "M列の7〜20行目"], bottom: ["Column Q, rows 18–31", "Q列の18〜31行目"], range: [5, 41], links: [[7, 21, 18, 32, ["14 mice", "14匹"]]] }]
  },
  10811: {
    type: "bars",
    title: ["Fig. 1d: two shares of one mouse’s time", "図1d：1匹の時間の、2つの割合"],
    names: [["a", ["With the other mouse", "相手のマウス"]], ["b", ["With the object", "物体"]]],
    max: 110,
    line: 100,
    rows: [{ name: ["Vehicle, PBS", "溶媒、PBS"], parts: [["a", 62.37515], ["b", 37.62485]], total: "100%" }, { name: ["Vancomycin, PBS", "バンコマイシン、PBS"], parts: [["a", 64.37515], ["b", 37.62485]], total: "102%" }, { name: ["Vancomycin, poly(I:C)", "バンコマイシン、poly(I:C)"], parts: [["a", 76.18292], ["b", 23.81708]], total: "100%" }, { name: ["Vancomycin, PBS", "バンコマイシン、PBS"], parts: [["a", 76.18292], ["b", 29.81708]], total: "106%" }, { name: ["Vehicle, poly(I:C)", "溶媒、poly(I:C)"], parts: [["a", 35.33552], ["b", 71.66447]], total: "107%" }],
    count: { n: 4, of: 56, text: ["mice have shares that do not add up to 100%", "2つの割合の合計が100%にならないマウス"] },
    note: ["The fourth adds up to 99.1%.", "残りの1匹は合計99.1%です。"]
  },
  10888: {
    type: "pairs",
    title: ["Fig. 2a: temperatures of the two curves (K)", "図2a：2本の曲線の温度（K）"],
    groups: [{ heads: [["Wire", "細線"], ["Flake", "薄片"]], rows: [[["Row 3", "3行目"], "200.0736", "210.0736"], [["Row 1503", "1503行目"], "133.6442", "143.6442"], [["Row 2903", "2903行目"], "73.04009", "83.04009"], [["Row 3003", "3003行目"], "68.32988", "78.32988"]] }],
    count: { n: 4528, of: 4528, text: ["temperatures differ by exactly 10 K", "温度の差がちょうど10 K の点"] },
    note: ["For the first 3,082 points, the wire’s resistance is also 130 times the flake’s.", "最初の3,082点では、細線の抵抗も薄片の130倍です。"]
  },
  11082: {
    type: "runs",
    title: ["Fig. 4: where two recordings have the same readings", "図4：2本の記録で、同じ値がある場所"],
    rows: [{ top: ["One recording, 61 readings", "1本目の記録（61点）"], bottom: ["The other recording", "2本目の記録"], range: [2, 63], ends: [["First reading", "最初"], ["Last", "最後"]], links: [[2, 8, 2, 8, "6"], [8, 32, 20, 44, "24"], [39, 44, 9, 14, "5"], [50, 57, 51, 58, "7"]] }],
    count: { n: 42, of: 61, text: ["readings of the first recording appear in the second, in four stretches", "2本目にも同じ順で出てくる、1本目の値（4つの区間の合計）"] }
  },
  11265: {
    type: "runs",
    title: ["Fig. 4C: where the first 99 readings appear again", "図4C：最初の99個の値が、もう一度現れる場所"],
    rows: [{ top: ["Meucin-18, the control: 1–99 s and 100–198 s", "対照の Meucin-18：1〜99秒と100〜198秒"], bottom: ["AMSIN: 199–297 s and 362–460 s", "AMSIN：199〜297秒と362〜460秒"], range: [1, 481], ends: [["1 s", "1秒"], ["480 s of 800", "480秒（全800秒）"]], links: [[1, 100, 199, 298], [1, 100, 362, 461]], also: [[100, 199]] }],
    shape: [34.4, 48.5, 32.6, 38, 31.3, 0, 35.9, 37.4, 16.4, 11.8, 39.5, 79.2, 65.4, 43.3, 28.5, 80.8, 62.8, 55.4, 67.4, 51.3, 39.5, 18.5, 26.9, 44.4, 47.4, 29.2, 27.7, 44.6, 63.3, 46.9, 26.4, 52.3, 50, 51.5, 48.7, 64.4, 61, 36.1, 32.8, 58.5, 36.7, 36.7, 43.3, 41, 49.2, 44.1, 52, 46.9, 59, 34.4, 67.4, 70.8, 54.9, 31.8, 57.7, 71.3, 58.5, 75.6, 75.6, 56.7, 46.2, 54.6, 32.8, 27.2, 35.6, 66.4, 92, 96.9, 70.5, 55.6, 50, 39.5, 38.2, 72, 73.3, 34.6, 28.2, 81.8, 100, 76.7, 89.7, 83.9, 62.8, 69.2, 36.1, 34.6, 45.9, 55.9, 64.4, 52.3, 81.5, 60.3, 4.6, 8.5, 48.7, 68.2, 35.6, 29.5, 48.7],
    count: { n: 99, of: 99, text: ["readings are the same in all four places", "4か所すべてで同じ値"] }
  },
  11359: {
    type: "curves",
    title: ["Fig. 2E: DNA copying speeds, rows 75 to 94 of the sheet", "図2E：DNA 複製の速度（表の75〜94行目）"],
    a: ["Cells lacking POLH", "POLH 欠損細胞"],
    b: ["Cells lacking POLK", "POLK 欠損細胞"],
    together: ["B on A", "B を A に重ねる"],
    parts: [{ y: [83.4, 12.1, 80.1, 79.5, 41, 97.1, 100, 49.2, 7.8, 69.8, 68.3, 75.1, 74.4, 84.7, 71.4, 93.5, 0, 54, 73.1, 68.9] }],
    count: { n: 46, of: 50, text: ["of the last 50 values are the same in both lists", "2つの一覧で同じ値（最後の50個のうち）"] }
  },
  11460: {
    type: "dots",
    title: ["Cell volumes at 250 mM trehalose, against random numbers", "トレハロース 250 mM の細胞の体積と、乱数の関係"],
    x: { name: ["NumPy random number (seed 42)", "NumPy の乱数（シード42）"], range: [0, 1], ticks: [[0, "0"], [0.5, "0.5"], [1, "1"]] },
    y: { name: ["Cell volume (µm³)", "細胞の体積（µm³）"], range: [250, 800], ticks: [[300, "300"], [500, "500"], [700, "700"]] },
    lines: [{ kind: "guide", points: [[0, 288.7226], [1, 751.2645]] }],
    series: [{ kind: "b", name: ["Volumes", "体積"], points: [[0.3745, 461.96], [0.9507, 728.47], [0.732, 627.3], [0.5987, 565.63], [0.156, 360.89], [0.156, 360.88], [0.0581, 315.59], [0.8662, 689.37], [0.6011, 566.76], [0.7081, 616.24], [0.0206, 298.24], [0.9699, 737.35], [0.8324, 673.76], [0.2123, 386.94], [0.1818, 372.82], [0.1834, 373.55], [0.3042, 429.45], [0.5248, 531.44], [0.4319, 488.52], [0.2912, 423.43], [0.6119, 571.73]] }],
    count: { n: 21, of: 60, text: ["volumes (the last 21) lie on one line", "1本の直線に乗る体積（最後の21個）"] },
    note: ["Points are computed from the random numbers. The published volumes differ by less than 0.002 µm³.", "点は乱数から計算した値です。公開された体積との差は0.002 µm³ 未満です。"]
  },
  11712: {
    type: "runs",
    title: ["Patients with the same CT values", "CT の値が同じ患者"],
    rows: [{ top: ["Patients whose values repeat an earlier patient’s", "先に出てくる患者と値が同じ患者"], bottom: ["The earlier patients", "先に出てくる患者"], range: [1, 91], ends: [["Patient 1", "患者1"], ["Patient 90", "患者90"]], links: [[23, 31, 1, 9, "8"], [41, 50, 14, 23, "9"], [50, 55, 31, 36, "5"], [55, 61, 5, 11, "6"], [79, 88, 63, 72, "9"], [88, 91, 76, 79, "3"]] }],
    count: { n: 45, of: 90, text: ["patients have the values of a patient listed earlier", "先に出てくる患者と値が同じ患者"] },
    note: ["The ribbons show the six longest blocks, 40 of the 45 patients.", "帯は、長い6つの並び（45人のうち40人）を示します。"]
  },
  11744: {
    type: "bars",
    title: ["Population density in the 742 grid cells", "742区画の人口密度"],
    names: [["a", ["Follows another column", "別の列に比例"]], ["b", ["Under 5", "5未満"]], ["c", ["Zero", "0"]]],
    max: 742,
    rows: [{ name: ["Cells", "区画"], parts: [["a", 411], ["b", 321], ["c", 10]], total: "742" }],
    keys: ["1.2345678", "0.1234567", "0.7654321", "4.7654321", "2.1098765"],
    count: { n: 30, of: 321, text: ["of the values under 5 have six or more digits in keyboard order", "キーボードの順に並ぶ数字が6桁以上ある値（5未満の値のうち）"] }
  },
  11925: {
    type: "pairs",
    title: ["Cell readings in Fig. 3b and Extended Data Fig. 9d", "図3b と拡張データ図9d の細胞の測定値"],
    groups: [{ heads: [["Fig. 3b: drug ABT263", "図3b：薬 ABT263"], ["Extended Data Fig. 9d: Polg knockdown", "拡張データ図9d：Polg の抑制"]], rows: [[["Example 1", "例1"], "3.622", "3.622"], [["Example 2", "例2"], "4.706", "4.706"], [["Example 3", "例3"], "18.201", "18.201"], [["Example 4", "例4"], "10.641", "10.641"]] }],
    count: { n: 153, of: 153, text: ["readings of three groups in Extended Data Fig. 9d equal Fig. 3b, in order", "図3b と順番まで同じ値（拡張データ図9d の3群）"] }
  },
  12091: {
    type: "pairs",
    title: ["Fig. 1d: two proteins in the same untreated cells", "図1d：処理前の同じ細胞での、2つのタンパク質の値"],
    groups: [{ heads: ["BMAL1", "CLOCK"], rows: [[["Example 1", "例1"], "1.387903", "1.387903"], [["Example 2", "例2"], "1.628421", "1.628421"], [["Example 3", "例3"], "1.518788", "1.518788"], [["Example 4", "例4"], "1.394094", "1.394094"]] }],
    count: { n: 30, of: 104, text: ["cells have the same value for both proteins", "2つのタンパク質の値が同じ細胞"] }
  },
  12098: {
    type: "pairs",
    title: ["Animal sizes recorded at two depths (µm)", "2つの深さで記録された個体の大きさ（µm）"],
    groups: [{ heads: [["200–300 m", "200〜300 m"], ["300–500 m", "300〜500 m"]], rows: [[["Example 1", "例1"], "1898.51655277587", "1898.51655277587"], [["Example 2", "例2"], "736.639033823305", "736.639033823305"], [["Example 3", "例3"], "1638.14594035093", "1638.14594035093"], [["Example 4", "例4"], "1760.90988078268", "1760.90988078268"]] }],
    count: { n: 121, of: 124, text: ["records from 200–300 m also appear at 300–500 m", "300〜500 m にもある記録（200〜300 m の記録のうち）"] }
  },
  12325: {
    type: "curves",
    title: ["Resistance of the sensor over 50 cycles, two stretches", "センサーの抵抗の記録（50サイクル）のうち、2つの区間"],
    a: ["4,983 to 5,276 s", "4,983〜5,276秒"],
    b: ["5,278 to 5,572 s", "5,278〜5,572秒"],
    together: ["B on A", "B を A に重ねる"],
    parts: [{ y: [1.6, 6.6, 8.5, 11.1, 9.8, 12.8, 12.8, 14.5, 17.2, 17.8, 20.6, 19.8, 21.1, 24.7, 24.4, 26.2, 27.2, 26.8, 28.9, 30.7, 30.8, 32.9, 36.3, 35, 36.4, 40.2, 41.9, 43.5, 42.5, 44.6, 45.2, 46, 48.8, 50, 50.2, 51, 53, 53.9, 55.9, 56, 60.4, 61.8, 59.7, 61.3, 61.3, 63.4, 65.8, 65.1, 66.2, 64.7, 68.3, 66.1, 69, 66.7, 71, 71.2, 69.7, 72.3, 72.7, 74.6, 74.4, 75.2, 77.5, 77.4, 80.8, 80.3, 80.5, 79.8, 80.9, 81.7, 79.7, 82.8, 82.9, 82.5, 84.7, 83.4, 85.6, 84, 87.3, 86.2, 87.8, 88.9, 88.1, 89.5, 88.4, 90, 93.1, 92.3, 94.1, 96.5, 98.6, 100, 99.1, 96.2, 95, 95.3, 91.7, 89.3, 86.7, 82.9, 83.3, 82.7, 79.1, 76.7, 75.8, 75.3, 71.6, 70.2, 65.7, 64.1, 62.5, 60.9, 59.6, 57.9, 54.3, 52.1, 50.6, 48.6, 48.9, 45.8, 46.2, 42.1, 40.5, 39.3, 36.4, 36.6, 34.9, 34.3, 30.5, 26.9, 26.1, 23.1, 21.6, 20.2, 20.3, 18.8, 16.2, 15.9, 14.9, 11, 11.1, 7.1, 6.6, 5.1, 2.2, 0] }],
    count: { n: 146, of: 146, text: ["readings are the same in both stretches", "2つの区間で同じ値"] }
  },
  12360: {
    type: "pairs",
    title: ["Fig. 2i and Fig. 3f, from the first row", "図2i と図3f の、先頭からの値"],
    groups: [{ heads: [["Fig. 2i: less Rab8A", "図2i：Rab8A を減少"], ["Fig. 3f: HS1", "図3f：HS1"]], rows: [[["1st", "1番目"], "0.368", "0.368"], [["2nd", "2番目"], "0.059", "0.059"], [["3rd", "3番目"], "0.269", "0.269"], [["4th", "4番目"], "0.274", "0.274"]] }],
    count: { n: 28, of: 30, text: ["values for less Rab8A equal the HS1 value in the same row", "同じ行の HS1 と同じ値（Rab8A を減らした細胞）"] }
  },
  12506: {
    type: "curves",
    title: ["Fig. 4d and 4c: 24 pulses of the CS+IL gel", "図4d と図4c：CS+IL ゲルの24回の脈動"],
    a: ["Fig. 4d: wireless signal", "図4d：無線の信号"],
    b: ["Fig. 4c: capacitance", "図4c：静電容量"],
    together: ["B × 0.7916, on A", "B を0.7916倍にして A に重ねる"],
    parts: [{ y: [[0, 1.2], [0.2, 69], [0.5, 79.4], [0.8, 50.6], [1.6, 19.1], [2.1, 10.2], [2.7, 4.6], [3.4, 0.2], [3.6, 68.8], [3.8, 78.6], [4.2, 47], [4.9, 20], [5.5, 10], [6.1, 4.8], [6.7, 1.9], [6.8, 62.6], [7.1, 77.5], [7.5, 47.4], [8.3, 20.8], [8.9, 10.2], [9.8, 3], [10, 66.8], [10.3, 77.9], [10.7, 47.5], [11.6, 20], [12.2, 10.2], [13.1, 4.2], [13.3, 68.7], [13.6, 78.6], [14.1, 47.8], [15.1, 19.6], [15.8, 10.4], [16.4, 6], [16.9, 3.9], [17.1, 65.3], [17.5, 77.9], [17.8, 48.3], [18.6, 22.3], [19.2, 12.8], [20.4, 4.8], [20.5, 60], [20.8, 76.5], [20.9, 76.9], [21.2, 50], [22, 25.6], [22.7, 12.9], [23.7, 6.4], [23.8, 61.3], [24.2, 77.1], [24.2, 77.8], [24.6, 48.1], [25.4, 25.8], [26.2, 13.3], [26.6, 10], [27.1, 7.7], [27.3, 62.5], [27.4, 72.7], [27.7, 78.4], [28.1, 48.3], [29.1, 22.6], [29.7, 13.1], [31.1, 4.4], [31.3, 66.2], [31.7, 77.5], [32.1, 48.7], [33.1, 20.2], [33.9, 10.9], [35.3, 3.5], [35.4, 63.8], [35.8, 77.4], [36.2, 48.3], [37.3, 19.4], [38, 11], [38.8, 5.8], [39.3, 4.5], [39.5, 67.3], [39.8, 76.1], [39.9, 77.7], [40.3, 47.7], [41.5, 20.2], [42.3, 11.7], [43.7, 5.4], [43.9, 67.4], [44.3, 78.9], [44.7, 49.5], [45.7, 24.1], [46, 19.1], [46.7, 11.4], [47.8, 6.1], [48, 65.6], [48.4, 78], [48.9, 43.2], [49.9, 20.5], [50.7, 11.4], [51.8, 7], [52.1, 68.4], [52.4, 77.7], [52.7, 50.7], [53.8, 23.9], [54.9, 11.6], [56.4, 5.7], [56.5, 63.6], [56.7, 72.3], [56.9, 76.8], [57, 77], [57.5, 42.9], [58.6, 20], [59.5, 10.8], [60.4, 7.1], [60.6, 64.9], [61, 77.5], [61.4, 49.3], [62.3, 25.9], [62.6, 19.8], [63.5, 11.1], [64.3, 7.7], [64.5, 66.6], [64.9, 78.3], [65.3, 47], [66.5, 21.9], [67.5, 12.2], [68.8, 8], [69, 69], [69.4, 79.4], [69.9, 46.7], [71.2, 21.1], [72.3, 11.8], [74.1, 6.2], [74.3, 65.6], [74.7, 78.2], [75, 52.2], [75.4, 41.1], [76.6, 20.1], [77.6, 12.2], [78.1, 10.4], [79.1, 7.9], [79.3, 65.3], [79.6, 76.6], [80.1, 45.6], [81, 26.6], [81.4, 19.9], [82.2, 13.7], [82.7, 11.2], [84, 8.1], [84.2, 67.4], [84.6, 77.4], [85, 45.6], [86.2, 22.6], [86.5, 18.7], [87.3, 12.5], [87.8, 10.5], [88.9, 7.8], [89.1, 66.1], [89.3, 74.4], [89.5, 77.9], [90, 45.8], [91.3, 21.5], [92.3, 12.7], [92.8, 10.3], [94.4, 6.6], [94.6, 66.7], [95, 78.4], [95.5, 46.8], [96.4, 27.1], [96.9, 19.7], [97.8, 12.4], [98.4, 10.1], [99.1, 8.8]], b: { y: [[0.9, 1.2], [1.1, 86.9], [1.4, 100], [1.7, 63.6], [2.5, 23.8], [3, 12.5], [3.6, 5.6], [4.3, 0], [4.5, 86.6], [4.7, 98.9], [5.1, 59.1], [5.9, 25], [6.4, 12.3], [7, 5.7], [7.6, 2.1], [7.8, 78.8], [8.1, 97.5], [8.4, 59.6], [9.2, 25.9], [9.8, 12.5], [10.8, 3.5], [11, 84.1], [11.3, 98.1], [11.7, 59.7], [12.5, 24.9], [13.1, 12.5], [14, 5], [14.2, 86.5], [14.6, 99], [15.1, 60.1], [16, 24.4], [16.7, 12.9], [17.3, 7.2], [17.8, 4.7], [18, 82.2], [18.4, 98.1], [18.7, 60.7], [19.6, 27.8], [20.1, 15.9], [21.3, 5.8], [21.4, 75.5], [21.7, 96.3], [21.8, 96.9], [22.1, 62.8], [22.9, 32.1], [23.7, 16], [24.6, 7.7], [24.8, 77.1], [25.1, 97.1], [25.1, 98], [25.5, 60.4], [26.3, 32.3], [27.1, 16.5], [27.5, 12.4], [28, 9.4], [28.2, 78.7], [28.4, 91.5], [28.6, 98.7], [29.1, 60.7], [30, 28.2], [30.6, 16.3], [32, 5.2], [32.2, 83.3], [32.6, 97.6], [33, 61.2], [34, 25.2], [34.8, 13.4], [36.2, 4.2], [36.4, 80.3], [36.8, 97.4], [37.1, 60.7], [38.2, 24.2], [38.9, 13.5], [39.8, 7], [40.2, 5.4], [40.4, 84.8], [40.7, 95.8], [40.9, 97.9], [41.3, 60], [42.4, 25.2], [43.2, 14.5], [44.6, 6.6], [44.8, 84.9], [45.3, 99.3], [45.6, 62.3], [46.6, 30.2], [46.9, 23.8], [47.6, 14.1], [48.8, 7.3], [49, 82.6], [49.3, 98.2], [49.8, 54.3], [50.8, 25.6], [51.7, 14], [52.8, 8.5], [53, 86.1], [53.4, 97.9], [53.7, 63.7], [54.7, 29.9], [55.8, 14.4], [57.3, 6.9], [57.5, 80], [57.6, 91], [57.9, 96.7], [57.9, 97], [58.4, 53.8], [59.5, 24.9], [60.4, 13.3], [61.4, 8.7], [61.6, 81.6], [62, 97.6], [62.3, 62], [63.2, 32.4], [63.5, 24.7], [64.4, 13.7], [65.2, 9.4], [65.4, 83.8], [65.8, 98.6], [66.3, 59.1], [67.4, 27.4], [68.5, 15.1], [69.7, 9.8], [70, 86.9], [70.4, 100], [70.8, 58.7], [72.1, 26.4], [73.2, 14.6], [75, 7.5], [75.2, 82.6], [75.6, 98.5], [75.9, 65.6], [76.3, 51.6], [77.6, 25.1], [78.6, 15.1], [79, 12.8], [80, 9.6], [80.2, 82.2], [80.5, 96.5], [81, 57.3], [81.9, 33.3], [82.4, 24.9], [83.2, 17], [83.6, 13.8], [84.9, 9.9], [85.1, 84.9], [85.5, 97.5], [86, 57.3], [87.1, 28.2], [87.4, 23.3], [88.2, 15.4], [88.7, 13], [89.8, 9.5], [90, 83.2], [90.2, 93.6], [90.5, 98.1], [90.9, 57.6], [92.2, 26.8], [93.2, 15.7], [93.8, 12.8], [95.3, 8], [95.5, 83.9], [95.9, 98.7], [96.4, 58.8], [97.3, 33.9], [97.8, 24.5], [98.7, 15.4], [99.4, 12.4], [100, 10.8]] }, fit: [0.7916, -0.927, 0.24] }],
    count: { n: 2006, of: 2006, text: ["points match after this scaling and a shift of 0.19 s", "この倍率と0.19秒のずれで一致する点"] },
    note: ["Drawn from about 170 of the points.", "約170点を抜き出して描いています。"]
  },
  12648: {
    type: "pairs",
    title: ["Urine test: two readings from four people", "尿検査：4人の2回の値"],
    groups: [{ heads: [["Earlier visit", "前の来院"], ["Before exercise", "運動の前"]], rows: [[["Example 1", "例1"], "4.2739734681", "1.3739734681"], [["Example 2", "例2"], "2.9256848386", "1.9256848386"], [["Example 3", "例3"], "2.0920435755", "2.2079564245", true], [["Example 4", "例4"], "2.3397224631", "0.5602775369", true]] }],
    count: { n: 25, of: 25, text: ["people have a difference (19) or a sum (6) that is a multiple of 0.1", "2回の差（19人）か和（6人）が、0.1の倍数の人"] },
    note: ["Values are rounded to 10 decimals.", "値は小数10桁に丸めています。"]
  },
  12696: {
    type: "rule",
    title: ["Fig. 2e: from scan 21 to scan 22", "図2e：21番の測定から22番の測定へ"],
    from: ["Scan 21", "21番"],
    to: ["Scan 22", "22番"],
    rows: [[["Example 1", "例1"], "5.04", ["× 45%"], "2.268"], [["Example 2", "例2"], "3412.66", ["× 45%"], "1535.697"], [["Example 3", "例3"], "8195.67", ["× 44%"], "3606.0948"], [["Peak", "頂点"], "27217.77", ["× 46%"], "12520.1742"]],
    count: { n: 21, of: 29, text: ["positions of scan 22 are exactly 45% of scan 21", "22番が21番のちょうど45%の位置"] },
    note: ["The other eight are whole percentages too.", "残りの8か所も、整数の割合です。"]
  },
  12698: {
    type: "pairs",
    title: ["Table S4: weights of eight fish (g)", "表S4：8匹の体重（g）"],
    groups: [{ heads: [["Fish 740 to 743", "魚 740〜743"], ["Fish 931 to 934", "魚 931〜934"]], rows: [["740 / 931", "9.00", "9.00"], ["741 / 932", "6.76", "6.76"], ["742 / 933", "5.87", "5.87"], ["743 / 934", "4.12", "4.12"]] }],
    count: { n: 182, of: 1022, text: ["rows repeat another fish, with a number exactly 191 higher", "番号がちょうど191小さい魚と、内容が同じ行"] }
  },
  12739: {
    type: "image",
    title: ["Control fly eyes in Supplementary Fig. S1", "補足図S1 の、対照のハエの眼"],
    a: { name: ["1 day at 25 °C", "25℃で1日"], size: [208, 188] },
    b: { name: ["6 days at 28 °C", "28℃で6日"], size: [208, 188] },
    together: ["B on A, at 0.91 times its size", "B を0.91倍にして A に重ねる"],
    matrix: [0.9125, -0.0017, 0.0017, 0.9125, 6.1, 16]
  },
  12805: {
    type: "image",
    title: ["Electrode images in Supplementary Fig. S8", "補足図S8 の電極の画像"],
    a: { name: ["S8b: with TTF", "S8b：TTF あり"], size: [317, 282] },
    b: { name: ["S8d: without TTF", "S8d：TTF なし"], size: [324, 281] },
    together: ["B on A after a half turn, slightly stretched", "B を180度回し、少し伸ばして A に重ねる"],
    matrix: [-1.0213, 0, 0, -1.0497, 324.1, 328.8]
  },
  12868: {
    type: "image",
    title: ["Source photos of the two rows in Fig. 5A", "図5A の2つの段の、元の写真"],
    a: { name: ["p-Src photo", "p-Src の写真"], size: [1200, 300], crop: [75, 55, 585, 190] },
    b: { name: ["p-FAK photo", "p-FAK の写真"], size: [1200, 300], crop: [75, 55, 585, 190] },
    together: ["B on A, mirrored: the same nine bands", "B を左右反転して A に重ねる：同じ9本のバンド"],
    matrix: [-1, 0, 0, 1, 1200, 0],
    scene: "bands",
    note: ["Dashed boxes mark the five bands that Fig. 5A uses from each photo. Both sets include the band in the middle.", "点線は、図5A がそれぞれの写真から使った5本です。中央の1本がどちらにも入ります。"]
  },
  12935: {
    type: "image",
    title: ["Glass discs in Supplementary Fig. 2", "補足図2 の、ガラスの円板"],
    a: { name: ["Panel e: 700 °C, 92 h", "e：700℃、92時間"], size: [130, 122] },
    b: { name: ["Panel f: 740 °C, 13 h", "f：740℃、13時間"], size: [131, 122] },
    together: ["B on A after a half turn, at 1.06 times its size", "B を180度回し、1.06倍にして A に重ねる"],
    matrix: [-1.0596, 0.0009, -0.0009, -1.0596, 135.3948, 134.0155],
    scene: "dish",
    note: ["Panel d (700 °C, 24 h) shows the same disc.", "d（700℃、24時間）も同じ円板です。"]
  },
  12980: {
    type: "curves",
    title: ["Particle sizes, in the order of the lists", "粒子の大きさ（一覧の順）"],
    a: ["No ultrasound, 4 h", "超音波なし、4時間"],
    b: ["Ultrasound, 2 h", "超音波あり、2時間"],
    together: ["B on A", "B を A に重ねる"],
    parts: [{ x: [0, 48], y: [57.4, 30.8, 67.9, 41.4, 29.8, 0, 17.7, 40.2, 8, 61, 100, 43.1, 61.5] }, { x: [53, 100], y: [45, 100, 54.4, 77, 51.4, 19.2, 54.5, 32.4, 0, 62.2, 33.4, 43.7] }],
    count: { n: 25, of: 46, text: ["sizes in the ultrasound list match the other list (runs of 13 and 12)", "もう一方と同じ値（超音波ありの一覧のうち、13個と12個の並び）"] }
  },
  13002: {
    type: "curves",
    title: ["Fig. 3a: light spectrum after 1,000 and 900 stretches", "図3a：1,000回と900回伸縮させた後の発光スペクトル"],
    a: ["1,000 stretches", "1,000回"],
    b: ["900 stretches", "900回"],
    together: ["B × 0.8505 (left) and × 0.9 (right), on A", "B を0.8505倍（左）、0.9倍（右）にして A に重ねる"],
    parts: [{ y: [[0, 0], [14.7, 0.1], [16, 0.8], [16.6, 1.8], [16.7, 1.6], [17, 2], [17.3, 2.9], [17.9, 3.4], [18.1, 4.1], [18.5, 4.3], [19, 5.4], [19.1, 5.2], [19.3, 5.6], [19.3, 5.5], [19.7, 6.6], [19.9, 6.9], [20.1, 7.7], [20.2, 7.7], [20.3, 8.3], [20.4, 8.2], [20.5, 9.1], [20.7, 9.3], [20.9, 11.1], [21, 11.4], [21.1, 11.3], [21.4, 13.5], [22.1, 21.3], [22.6, 29.1], [23.5, 48.6], [23.6, 52], [23.7, 52.2], [24, 58.4], [24.1, 62], [24.3, 65.1], [24.3, 65.1], [24.5, 66.7], [24.6, 71.1], [24.7, 70.7], [25.1, 75.1], [25.1, 77.3], [25.2, 77.1], [25.2, 77.7], [25.3, 77.4], [25.3, 77.7], [25.4, 79.7], [25.5, 80.3], [25.5, 80], [25.6, 80.2], [25.6, 80.7], [25.6, 80.3], [25.7, 81], [25.8, 81], [25.8, 80.7], [25.8, 81.4], [25.9, 80.9], [25.9, 82], [26, 80.2], [26.1, 80.9], [26.2, 80.3], [26.3, 80.3], [26.3, 79.8], [26.3, 80.4], [26.4, 80.3], [26.6, 78.5], [26.6, 79.1], [26.7, 77.3], [26.7, 77.1], [26.8, 77.4], [26.8, 76.7], [26.8, 77], [26.9, 76.1], [27, 75.5], [27.1, 73.7], [27.2, 73.2], [27.2, 72.2], [27.3, 72.6], [27.4, 69.7], [27.5, 69], [27.6, 67.7], [27.9, 65.3], [28.3, 59.3], [28.4, 58.9], [28.4, 57.7], [28.5, 57], [28.6, 56], [28.7, 55.9], [28.8, 54], [28.9, 53], [29.3, 45.7], [29.5, 44.8], [29.6, 44.3], [29.7, 43.3], [29.7, 43.3], [29.9, 41.5], [30, 41.6], [30.3, 36.7], [30.4, 36.7], [30.5, 35.7], [30.6, 35.3], [30.6, 35.3], [30.7, 34.5], [30.8, 33.4], [30.8, 33.6], [30.8, 32.8], [31, 31.9], [31.1, 31.4], [31.2, 30.9], [31.3, 30.8], [31.4, 29.6], [31.4, 29.8], [31.5, 29], [31.6, 29.3], [31.8, 26.9], [32.1, 24.8], [32.5, 22], [32.7, 21.4], [32.7, 21.5], [32.8, 20.3], [33, 19.8], [33.3, 17.4], [33.4, 17.4], [33.6, 16.6], [33.7, 16.7], [33.7, 17], [33.8, 16.6], [33.8, 17], [34.2, 15.2], [34.2, 15.2], [34.3, 14.7], [34.4, 14.8], [34.6, 13.4], [34.8, 13.3], [34.9, 12.8], [35, 13.2], [35.2, 12.3], [35.3, 12.8], [35.4, 12.2], [35.5, 12.1], [35.5, 12.4], [36, 10.5], [36.4, 10.1], [36.7, 8.9], [36.9, 9.3], [37.3, 8.2], [37.4, 8.3], [37.5, 8], [37.7, 8.1], [37.9, 7.5], [38.2, 7.1], [38.3, 7.3], [38.6, 7], [38.8, 6.6], [39, 6.5], [39.1, 6.1], [39.2, 6.1], [39.3, 6.5], [39.7, 5.5], [39.7, 5.7], [39.9, 5.7], [40, 5.4], [40.2, 5.6], [40.4, 5.4], [40.5, 4.9], [40.6, 5], [40.6, 4.7], [40.8, 5], [41.1, 4.8], [41.2, 5.1], [41.3, 5], [41.5, 4.4], [41.6, 4.6], [41.8, 4.1], [42, 4.6], [42.2, 4.7], [42.3, 4.5], [42.5, 4.6], [42.6, 4.3], [42.7, 4.6], [42.8, 4.4], [42.9, 4.6], [43.1, 4.3], [43.3, 4.7], [43.9, 3.5], [43.9, 3.7], [44.1, 3.3], [44.3, 3.5], [44.4, 3.2], [44.7, 3.2], [44.8, 3.5], [44.9, 3.1], [45.3, 3], [45.7, 3.4], [45.9, 2.9], [46, 3.1], [46.3, 2.9], [46.4, 3.2], [46.9, 2.5], [47, 2.7]], b: { y: [[0, 0], [14.7, 0.1], [16, 1], [16.6, 2.1], [17, 2.4], [18.1, 4.8], [18.5, 5], [19, 6.3], [19.3, 6.4], [20.1, 9.1], [20.2, 9.1], [20.3, 9.8], [20.4, 9.6], [20.5, 10.7], [20.7, 10.9], [21.4, 15.8], [22.1, 25], [22.6, 34.2], [24.1, 72.8], [24.3, 76.6], [24.3, 76.5], [24.5, 78.5], [24.6, 83.6], [24.7, 83.1], [25.1, 88.3], [25.1, 90.9], [25.2, 90.7], [25.3, 91.3], [25.4, 93.7], [25.6, 94.9], [25.6, 94.5], [25.7, 95.3], [25.8, 94.9], [25.8, 95.7], [25.9, 95.2], [25.9, 96.4], [26, 94.3], [26.1, 95.2], [26.3, 93.8], [26.4, 94.4], [26.6, 92.3], [26.6, 93], [26.7, 90.9], [27, 88.8], [27.4, 82], [27.9, 76.8], [28.3, 69.7], [28.9, 62.3], [29.3, 53.7], [29.7, 50.9], [29.7, 50.9], [29.9, 48.8], [30, 48.9], [30.3, 43.1], [30.5, 41.9], [30.6, 41.5], [31, 37.5], [31.3, 36.2], [31.4, 34.8], [31.4, 35.1], [31.5, 34.1], [31.6, 34.4], [31.8, 31.7], [32.5, 25.9], [32.7, 25.1], [32.7, 25.3], [32.8, 23.8], [33, 23.3], [33.3, 20.4], [33.6, 19.5], [33.7, 20], [33.8, 19.6], [33.8, 20], [34.2, 17.8], [34.4, 17.4], [34.6, 15.8], [34.8, 15.7], [34.9, 15.1], [35, 15.5], [35.2, 14.5], [35.3, 15], [35.4, 14.4], [35.5, 14.5], [36, 12.3], [36.4, 11.9], [36.7, 10.5], [36.9, 10.9], [37.3, 9.6], [37.7, 9.6], [37.9, 8.8], [38.6, 8.2], [39, 7.6], [39.1, 7.2], [39.3, 7.6], [39.7, 6.4], [40.2, 6.6], [40.4, 6.4], [40.6, 5.6], [40.8, 5.9], [41.1, 5.6], [41.2, 6], [41.5, 5.1], [41.6, 5.4], [41.8, 4.9], [42.2, 5.5], [42.6, 5.1], [42.7, 5.4], [42.8, 5.2], [42.9, 5.4], [43.1, 5], [43.3, 5.5], [43.9, 4.1], [44.1, 3.9], [44.7, 3.8], [44.8, 4.1], [44.9, 3.7], [45.3, 3.6], [45.7, 4], [45.9, 3.4], [46.4, 3.7], [46.9, 2.9], [47, 3.1]] }, fit: [0.8505, 0, 0] }, { y: [[53, 5.7], [53.1, 6.1], [53.2, 6.2], [53.3, 5.9], [53.5, 5], [53.7, 4.8], [53.9, 5.8], [54, 7.1], [54.2, 10.9], [54.5, 17.1], [55, 38.1], [55.1, 41.8], [55.4, 47.6], [55.5, 48.8], [55.6, 49.6], [55.7, 50], [55.8, 50.1], [55.8, 50.1], [56, 48.9], [56.2, 47.2], [56.3, 44.9], [56.4, 43.1], [56.5, 42.1], [56.8, 34.2], [57.4, 17.4], [57.6, 13.6], [57.8, 10.3], [58, 8.6], [58.1, 7.6], [58.3, 6.9], [58.4, 6.7], [58.6, 7.5], [58.6, 7.8], [58.7, 8.1], [58.9, 9.5], [59, 11.8], [59.2, 15.8], [59.3, 24.4], [59.5, 38.9], [59.8, 73.6], [60, 83.9], [60.1, 86.4], [60.2, 86.8], [60.4, 81.9], [60.6, 78.3], [60.9, 72.7], [61.1, 68.8], [61.2, 67.7], [61.3, 65.6], [61.4, 64.7], [61.4, 64.4], [61.5, 61.9], [61.6, 61.5], [61.6, 61.5], [61.7, 60], [61.8, 58.9], [62, 54.4], [62.4, 45.8], [62.7, 36.8], [63.4, 18.6], [63.7, 12.4], [63.9, 9.5], [64.3, 5.8], [64.4, 5], [64.7, 3.9], [65.1, 2.6], [65.6, 1.8], [66.1, 1.3], [66.3, 1.2], [66.6, 1.3], [66.9, 1.2], [67.1, 1.2], [67.4, 1.5], [67.8, 2.3], [68, 2.8], [68.4, 4.3], [68.5, 4.6], [68.6, 4.7], [68.7, 5.1], [68.9, 5.3], [68.9, 5.2], [69, 5], [69.3, 5.1], [69.4, 4.7], [69.5, 4.7], [69.7, 4], [69.9, 3.5], [70.3, 2.3], [70.6, 1.7], [71, 1.3], [71.2, 1.3], [71.3, 1.1], [71.7, 0.8], [72.2, 0.7], [72.4, 0.6], [72.8, 0.6], [72.9, 0.5], [73.5, 0.5], [73.7, 0.4], [74.2, 0.5], [74.9, 0.6], [75.3, 0.9], [75.4, 1.2], [75.7, 1.5], [76, 2.1], [76.5, 2.4], [76.5, 2.3], [76.8, 2.7], [77, 2.7], [77.1, 2.8], [77.3, 2.9], [77.6, 2.8], [77.7, 2.9], [77.8, 2.7], [77.9, 2.8], [78, 2.9], [78.1, 3.1], [78.2, 3.1], [78.4, 3.5], [78.6, 4.4], [78.8, 5], [79.1, 6.5], [79.1, 6.8], [79.4, 8.3], [79.5, 8.7], [79.6, 9.2], [79.7, 9.2], [79.7, 9.5], [79.8, 9.6], [79.9, 9.5], [80, 9.8], [80, 9.8], [80.2, 9.5], [80.4, 8.3], [80.6, 7.4], [80.9, 4.1], [81.1, 2.6], [81.2, 1.9], [81.5, 1], [82, 0.5], [83, 0.2], [84.1, 0.1], [88.3, 0.2], [96.7, 0], [100, 0.1]], b: { y: [[53, 6.3], [53.1, 6.8], [53.2, 6.9], [53.3, 6.5], [53.5, 5.5], [53.6, 5.4], [53.7, 5.4], [53.9, 6.4], [54, 7.9], [54.2, 12.1], [54.5, 19], [55, 42.4], [55.1, 46.4], [55.4, 52.9], [55.5, 54.2], [55.6, 54.8], [55.7, 55.6], [55.8, 55.7], [55.8, 55.7], [56, 54.4], [56.2, 52.5], [56.3, 49.8], [56.4, 47.9], [56.5, 46.8], [56.8, 37.9], [57.4, 19.3], [57.6, 15.1], [57.8, 11.4], [58, 9.5], [58.1, 8.4], [58.3, 7.6], [58.4, 7.5], [58.6, 8.3], [58.6, 8.7], [58.7, 9], [58.9, 10.5], [59, 13.1], [59.2, 17.5], [59.3, 27.1], [59.5, 43.2], [59.8, 81.8], [60, 93.2], [60.1, 96], [60.2, 96.4], [60.4, 91], [60.6, 87], [60.9, 80.8], [61.1, 76.4], [61.2, 75.2], [61.3, 72.9], [61.4, 71.9], [61.4, 71.5], [61.5, 68.8], [61.6, 68.4], [61.6, 68.3], [61.7, 66.7], [61.8, 65.5], [62, 60.5], [62.4, 50.9], [62.7, 40.9], [63.4, 20.7], [63.7, 13.8], [63.9, 10.5], [64.3, 6.5], [64.4, 5.6], [64.7, 4.3], [65.1, 2.9], [65.6, 2], [66, 1.6], [66.1, 1.5], [66.3, 1.4], [66.6, 1.5], [66.9, 1.3], [67.1, 1.4], [67.4, 1.7], [67.6, 2.1], [67.8, 2.5], [68, 3.1], [68.4, 4.7], [68.5, 5.1], [68.6, 5.2], [68.7, 5.7], [68.9, 5.9], [68.9, 5.8], [69, 5.5], [69.1, 5.6], [69.3, 5.6], [69.3, 5.7], [69.4, 5.3], [69.5, 5.2], [69.7, 4.5], [69.9, 3.9], [70.1, 3], [70.3, 2.5], [70.6, 1.9], [71, 1.5], [71.2, 1.4], [71.3, 1.2], [71.7, 0.9], [72.2, 0.8], [72.4, 0.7], [72.8, 0.6], [72.9, 0.5], [73.5, 0.5], [73.7, 0.4], [74.2, 0.6], [74.9, 0.6], [75.3, 1], [75.4, 1.3], [75.7, 1.6], [76, 2.2], [76, 2.4], [76.5, 2.6], [76.5, 2.6], [76.8, 3], [77, 3], [77.1, 3.2], [77.3, 3.2], [77.6, 3.1], [77.7, 3.2], [77.8, 3], [77.9, 3.2], [78, 3.2], [78.1, 3.4], [78.2, 3.4], [78.4, 3.9], [78.6, 4.9], [78.8, 5.5], [78.8, 5.9], [78.9, 6], [79.1, 7.2], [79.1, 7.6], [79.4, 9.2], [79.5, 9.7], [79.6, 10.3], [79.7, 10.2], [79.7, 10.6], [79.8, 10.7], [79.9, 10.5], [80, 10.9], [80, 10.9], [80.2, 10.6], [80.4, 9.3], [80.6, 8.2], [80.9, 4.6], [81.1, 2.9], [81.2, 2.1], [81.5, 1.1], [82, 0.5], [83, 0.2], [84.1, 0.1], [85.2, 0.2], [86.1, 0.2], [88.3, 0.2], [96.7, 0], [100, 0.1]] }, fit: [0.9, 0, 0] }],
    count: { n: 2508, of: 2601, text: ["readings match after this scaling", "この倍率で一致する点"] },
    note: ["Left: 280 to 561.2 nm. Right: 580 to 800 nm. Each side has its own scale.", "左は280〜561.2 nm、右は580〜800 nm です。縮尺は左右で違います。"]
  },
  13034: {
    type: "curves",
    title: ["Fig. 5b: noise on both sides of the peak", "図5b：ピークの両側のノイズ"],
    a: "60 °C",
    b: "100 °C",
    together: ["B on A, moved by 12 rows", "B を12行ずらして A に重ねる"],
    parts: [{ x: [0, 47], y: [56.2, 43.8, 31.2, 12.5, 68.8, 93.8, 43.8, 43.8, 18.8, 75, 43.8, 0, 37.5, 31.2, 25, 25, 37.5, 43.8, 12.5, 50, 18.8, 0, 81.2, 43.8, 31.2, 31.2, 56.2, 25, 12.5, 25, 31.2, 43.8, 18.8, 62.5, 37.5, 43.8, 81.2, 62.5, 100] }, { x: [53, 100], y: [53.8, 92.3, 84.6, 53.8, 76.9, 69.2, 69.2, 100, 30.8, 7.7, 53.8, 23.1, 38.5, 76.9, 61.5, 38.5, 46.2, 61.5, 53.8, 76.9, 38.5, 0, 23.1, 69.2, 38.5, 7.7, 53.8, 38.5, 61.5, 53.8, 61.5, 61.5, 38.5, 61.5, 7.7, 7.7, 7.7, 53.8, 7.7] }],
    count: { n: 1324, of: 1328, text: ["readings match after moving one list by 12 rows", "一方を12行ずらすと同じ値になる点"] }
  },
  13158: {
    type: "pairs",
    title: ["Two of the matching pairs of soldiers, by colony (mm)", "値が一致した兵隊の組のうち2組、コロニー別（mm）"],
    groups: [{ heads: [["July: A16", "7月：A16"], ["September: A42", "9月：A42"]], rows: [[["Horn", "角"], "0.1670", "0.1670"], [["Foreleg", "前脚"], "0.9255", "0.9255"]] }, { heads: [["July: B18", "7月：B18"], ["September: A50", "9月：A50"]], rows: [[["Horn", "角"], "0.1715", "0.1715"], [["Foreleg", "前脚"], "0.8525", "0.8525"]] }],
    count: { n: 97, of: 97, text: ["July soldiers have both lengths of a September soldier, in the same order", "2つの長さが9月の兵隊と同じ、7月の兵隊（順番も同じ）"] },
    note: ["The colony number and body length differ for all 97. For 32, the population also changes from B to A.", "97匹とも、コロニーの番号と体長は違います。32匹では、集団も B から A に変わっています。"]
  },
  13364: {
    type: "image",
    title: ["Untreated cells in Fig. 4A and Fig. 4B", "図4A と図4B の、未処理の細胞"],
    a: { name: ["Fig. 4A: around the tendon", "図4A：腱の周りの組織"], size: [344, 258] },
    b: { name: ["Fig. 4B: the tendon itself", "図4B：腱の本体"], size: [344, 258] },
    together: ["B on A, moved left and down", "B を左下にずらして A に重ねる"],
    matrix: [0.9975, 0.0069, -0.0069, 0.9975, -53.62, 19.1]
  },
  "own-1": {
    type: "grid",
    title: ["Printed accuracy, and the one that sensitivity and specificity give (%)", "掲載の正解率と、感度・特異度から出る正解率（%）"],
    head: ["Model", "モデル"],
    columns: [["Sensitivity", "感度"], ["Specificity", "特異度"], ["Printed", "掲載値"], ["Worked out", "計算値"]],
    rows: [
      [["LASSO + SVM", "LASSO＋SVM"], "93.3", "90.2", "94.2", { key: "91.7" }],
      [["LASSO + MLP", "LASSO＋MLP"], "91.7", "90.2", "93.4", { key: "90.9" }],
      [["LASSO + k-NN", "LASSO＋k-NN"], "66.7", "85.2", "77.7", { key: "76.0" }],
      [["LASSO + LR", "LASSO＋LR"], "80.0", "83.6", "81.8", "81.8"],
      [["t-test + SVM", "t検定＋SVM"], "86.7", "72.1", "82.6", { key: "79.3" }],
      [["t-test + MLP", "t検定＋MLP"], "83.3", "83.6", "85.9", { key: "83.5" }],
      [["t-test + k-NN", "t検定＋k-NN"], "75.0", "85.2", "79.4", { key: "80.2" }],
      [["t-test + LR", "t検定＋LR"], "56.7", "50.5", "80.2", { key: "53.6" }]
    ],
    count: { n: 7, of: 8, text: ["models whose accuracy does not fit", "正解率が合わないモデル"] },
    note: ["Worked out for 60 children in the group behind sensitivity and 61 in the other, the only way round that fits the printed rates.", "感度の側を60人、特異度の側を61人として計算しました。掲載の割合に合うのは、この割り当てだけです。"]
  },
  "own-2": {
    type: "grid",
    title: ["The same differences, tested on generated points and on people", "同じ大きさの差を、生成した点と人数で検定した場合"],
    head: ["Brain wave", "脳波"],
    columns: [["Paper: 2,000 generated points", "論文：生成した2,000点"], ["Worked out: 52 people", "計算：52人"]],
    rows: [
      [["F3 alpha: t", "F3 のα波：t"], "−3.54", "−0.57"],
      [["F3 alpha: p", "F3 のα波：p"], "< .001", { key: "≈ .57" }],
      [["P4 beta: t", "P4 のβ波：t"], "13.88", "2.23"],
      [["P4 beta: p", "P4 のβ波：p"], "< .001", { key: "≈ .03" }]
    ],
    note: ["Worked out from the effect sizes behind the printed t values (Cohen’s d of 0.16 and 0.62), for 28 people with IBS and 24 without.", "掲載の t 値から求めた効果の大きさ（Cohen の d で0.16と0.62）を、IBS の28人と、そうでない24人に当てはめた計算です。"]
  },
  "own-3": {
    type: "bars",
    title: ["Shown size that looked the same as the remembered real one", "覚えている実物と同じに見えたときの、見せた大きさ"],
    names: [["a", ["Size shown, as a multiple of true size", "見せた大きさ（実寸の何倍か）"]]],
    rows: [
      { name: ["Virtual hand", "仮想の手"], parts: [["a", 0.94]], total: "0.94" },
      { name: ["Virtual object", "仮想の物"], parts: [["a", 0.95]], total: "0.95" }
    ],
    max: 1.17, line: 1,
    note: ["The line is true size. An item shown there looks larger than the one that matched. Sizes from 0.75 to 1.17 were tested.", "線が実寸です。実寸で見せた物は、同じに見えた物より大きく見えます。実験では0.75〜1.17倍を見せています。"]
  },
  "own-4": {
    type: "bars",
    title: ["Bangkok: eigenvalues worked out from Table 4", "バンコク：表4から計算した固有値"],
    names: [["a", ["Passes the cut-off", "基準を超える"]], ["b", ["Does not pass", "超えない"]]],
    rows: [
      { name: ["Factor 1", "第1因子"], parts: [["a", 4.97]], total: "4.97" },
      { name: ["Factor 2", "第2因子"], parts: [["b", 0.67]], total: "0.67" }
    ],
    max: 5.2, line: 1,
    note: ["The line is the paper’s cut-off of 1. Rounding of the printed loadings can lift factor 2 to 0.670 at most. Both add up to 80.56% of the variance, as in the paper.", "線は、論文の基準の1です。負荷量の四捨五入を見込んでも、第2因子は0.670までです。2つの合計は分散の80.56%で、論文と合います。"]
  },
  "own-5": {
    type: "grid",
    title: ["Table 4: printed accuracy, and the one that its parts give (%)", "表4：掲載の正解率と、感度・特異度から出る正解率（%）"],
    head: ["Method", "方法"],
    columns: [["Sensitivity", "感度"], ["Specificity", "特異度"], ["Printed", "掲載値"], ["Worked out", "計算値"]],
    rows: [
      ["Set 1", "91.55", "75.00", "88.40", { key: "80.00" }],
      ["Set 2", "90.63", "73.33", "87.20", { key: "78.55" }],
      ["Set 3", "93.93", "81.81", "90.10", { key: "85.47" }],
      ["Set 4", "94.28", "84.62", "93.50", { key: "87.54" }]
    ],
    note: ["Worked out with the 16 brain-dead patients as positive and the 37 comatose ones as negative. The other way round gives 86.55, 85.41, 90.27 and 91.36, which do not match either.", "脳死16人を陽性、昏睡37人を陰性として計算しました。逆にしても86.55、85.41、90.27、91.36で、合いません。"]
  },
  "outside-1": {
    type: "grid",
    title: ["What the university found, and what the correction changed", "大学の認定と、訂正で変わった点"],
    head: ["Panel", "図"],
    columns: [["University, 2017", "大学（2017年）"], ["Correction, 2018", "訂正（2018年）"], ["Signal (%)", "信号（%）"]],
    rows: [
      ["2e", { key: ["Image and graph from different strains", "写真とグラフで株が違う"] }, ["Graph replaced", "グラフを差し替え"], "51 → 42"],
      ["3d", { key: ["Image and graph from different strains", "写真とグラフで株が違う"] }, ["Graph replaced", "グラフを差し替え"], "56 → 53"],
      ["2f", ["Not in the public documents", "公表資料に記載なし"], ["Graph replaced, same reason", "同じ理由でグラフを差し替え"], "95 → 101"],
      ["4a", ["Not in the public documents", "公表資料に記載なし"], ["Blot replaced", "ブロットを差し替え"], "–"]
    ],
    phrases: true,
    note: ["Signal: the second strain as a percentage of the first, before and after the correction. The earlier values were read off the bars.", "信号は、1番目の株を100としたときの2番目の株の強さで、訂正前と訂正後の値です。訂正前の値は、棒の高さから読み取りました。"]
  },
  "outside-2": {
    type: "bars",
    title: ["The 12 graphs of Fig. 3A", "図3A の12のグラフ"],
    names: [["a", ["Experiment done", "実験あり"]], ["b", ["Shown without an experiment", "実験なしで結果を掲載"]]],
    rows: [
      { name: ["Graphs", "グラフ"], parts: [["a", 10], ["b", 2]], total: "2 / 12" }
    ],
    max: 12,
    note: ["The university also found control values that had never been entered or had been copied from other data.", "大学は、対照の値の一部が未入力だったことや、他のデータから写されていたことも認定しています。"]
  },
  "outside-3": {
    type: "grid",
    title: ["What the university found, and what the correction changed", "大学の認定と、訂正で変わった点"],
    head: ["Blot", "ブロット"],
    columns: [["University, 2017", "大学（2017年）"], ["Correction, 2018", "訂正（2018年）"]],
    rows: [
      [["3g: CAP-H", "3g：CAP-H"], { key: ["Contents erased, background coloured", "写っていたものを消去、背景を着色"] }, ["Faint bands now show in 3 lanes that looked empty", "空に見えた3レーンに、薄いバンドが現れた"]],
      [["3e: tubulin", "3e：チューブリン"], ["Not in the public documents", "公表資料に記載なし"], ["Faint bands now show in 3 lanes that looked empty", "空に見えた3レーンに、薄いバンドが現れた"]],
      [["5a: Cdc13", "5a：Cdc13"], ["Not in the public documents", "公表資料に記載なし"], ["Faint bands now show at 60 and 75 min", "60分と75分に、薄いバンドが現れた"]],
      [["Suppl. 16: H2A.Z, actin", "補足図16：H2A.Z、アクチン"], ["Not in the public documents", "公表資料に記載なし"], ["Wrong blots replaced", "別のブロットだったため差し替え"]]
    ],
    phrases: true,
    note: ["The lanes were counted for this site on the published and the corrected images, which the correction shows side by side.", "レーンの数は、訂正に並べて載っている訂正前後の画像を見て、このサイトで数えました。"]
  },
  "outside-4": {
    type: "grid",
    title: ["Two blots of PARP, caspase-9 and β-actin", "PARP、カスパーゼ9、βアクチンの2つのブロット"],
    head: ["Panel", "図"],
    columns: [["Notebook", "ノート"], ["Original", "元画像"]],
    rows: [
      [["1d: after 24 h with lidocaine", "1d：リドカイン24時間後"], { key: ["None", "なし"] }, { key: ["None", "なし"] }],
      [["3d: with and without N-acetyl cysteine", "3d：N-アセチルシステインの有無"], { key: ["None", "なし"] }, { key: ["None", "なし"] }]
    ],
    phrases: true
  },
  "outside-5": {
    type: "grid",
    title: ["Figures of this paper found in two investigations", "2回の調査で認定された、この論文の図"],
    head: ["Published", "公表"],
    columns: [["Figure", "図"], ["What the university found", "大学の認定"]],
    rows: [
      ["2022", ["Two figures, not named", "2点（番号は非公表）"], ["Fabrication or falsification", "捏造または改ざん"]],
      ["2026", "1C", { key: ["Falsification: part of the image deleted", "改ざん：画像の一部を削除"] }],
      ["2026", "5C", { key: ["Falsification: part of the image deleted, and a signal position that is not genuine", "改ざん：画像の一部を削除し、真正でないシグナル位置を適用"] }]
    ],
    phrases: true
  },
  "outside-6": {
    type: "grid",
    title: ["Three figures found in the investigation published in 2022", "2022年公表の調査で認定された図3点"],
    head: ["Figure", "図"],
    columns: [["What the university found", "大学の認定"]],
    rows: [
      ["2B", { key: ["Fabrication. The NdhK band of the crr6 plants is not in the original image. Another image was inserted.", "捏造。crr6 の NdhK のバンドは元の画像になく、別の画像が挿入されている"] }],
      [["Two more", "ほか2点"], ["Fabrication or falsification. The public documents do not name the figures.", "捏造または改ざん。図の番号は公表資料にない"]]
    ],
    phrases: true,
    note: ["The second investigation, published in 2026, lists no new finding for this paper.", "2026年公表の再調査では、この論文に新しい認定はありません。"]
  },
  "outside-7": {
    type: "grid",
    title: ["The two panels, and what was done about them", "2つの図と、その後の対応"],
    head: ["Panel", "図"],
    columns: [["University", "大学の認定"], ["What followed", "その後"]],
    rows: [
      [["2A: treatment of the mice", "2A：マウスの処置"], { key: ["Conditions not as reported", "条件が論文と違う"] }, ["Left as printed", "変更なし"]],
      [["2B: images of the colon", "2B：大腸の画像"], { key: ["Conditions not as reported", "条件が論文と違う"] }, ["Replaced in June 2025, after the experiment was repeated under the conditions of 2A", "2A の条件で実験をやり直し、2025年6月に差し替え"]]
    ],
    phrases: true,
    note: ["The university will advise the authors to request another correction, one that gives its finding as the reason. Its document does not say which condition was different.", "大学は、この認定を理由とする訂正を改めて申請するよう勧告するとしています。どの条件が違っていたかは、大学の資料に書かれていません。"]
  },
  "outside-8": {
    type: "image",
    title: ["Migrated 5637 cells in Fig. 2H", "図2H の、移動した 5637 細胞"],
    a: { name: ["JPH203, 10 µM", "JPH203 10 µM"], size: [118, 86] },
    b: { name: ["JPH203, 20 µM", "JPH203 20 µM"], size: [118, 86] },
    together: ["B on A, moved up and a little to the left", "B を上と、少し左にずらして A に重ねる"],
    matrix: [1, 0, 0, 1, -7, -21],
    see: ["See the paper for those.", "実際の画像は論文で見られます。"],
    note: ["The university did not say which photographs overlap. This position was measured for this site on the published figure: the two share about 70% of the view.", "どの写真が重なるかは、大学の資料に書かれていません。この位置は、掲載された図を使ってこのサイトで測ったもので、視野の約70%が共通です。"]
  },
  "outside-9": {
    type: "image",
    title: ["The 4F2hc blots of two cell lines in Fig. 1", "図1の、2つの細胞株の 4F2hc のブロット"],
    a: { name: ["Fig. 1C: C4-2 cells", "図1C：C4-2 細胞"], size: [192, 28] },
    b: { name: ["Fig. 1D: DU145 cells", "図1D：DU145 細胞"], size: [192, 28] },
    together: ["B on A, turned upside down", "B を上下逆にして A に重ねる"],
    matrix: [1, 0, 0, -1, 0, 28],
    scene: "blot",
    see: ["The authors’ correction shows the original panel.", "元の図は、著者の訂正に載っています。"]
  },
  "outside-10": {
    type: "runs",
    title: ["The ten lanes of Fig. 1a, and the two pairs that look the same", "図1a の10本のレーンと、同じに見える2組"],
    rows: [
      { top: ["Lanes 1 to 10", "レーン1〜10"], bottom: ["The same ten lanes", "同じ10本のレーン"], range: [0, 10], ends: [["Lane 1", "レーン1"], ["Lane 10", "レーン10"]], links: [[0, 1, 4, 5, ["1 and 5", "1と5"]], [5, 6, 9, 10, ["6 and 10", "6と10"]]] }
    ]
  },
  "outside-11": {
    type: "grid",
    title: ["Fusobacterium DNA in cancers and in adenomas (pg/ng)", "がんと腺腫の、フソバクテリウムの DNA 量（pg/ng）"],
    head: ["Samples", "検体"],
    columns: [["Cancer, mean", "がんの平均"], ["Adenoma, mean", "腺腫の平均"], ["P value", "P 値"]],
    rows: [
      [["All 336", "336検体すべて"], { key: "5.49" }, { key: "0.28" }, "0.97"],
      [["123 with the bacterium", "菌が出た123検体"], "15.32", "0.63", { key: "0.003" }]
    ],
    note: ["The marked cells are the values that the paper puts together. The others were worked out from its Supplementary Tables S1 and S2 with the same Mann–Whitney test.", "印のあるマスが、論文が一緒に示している値です。残りは、補足表1と2のデータに、論文と同じマン・ホイットニー検定を使って計算しました。"]
  },
  "outside-12": {
    type: "bars",
    title: ["Table 1: shape of the differentiated cancers, five patients in each group", "表1：分化型胃がんの形（各群5人）"],
    names: [["b", ["Depressed type", "陥凹型"]], ["a", ["Other types", "ほかの型"]]],
    rows: [
      { name: ["After eradication", "除菌後"], parts: [["b", 3], ["a", 2]], total: "3 / 5" },
      { name: ["H. pylori present", "ピロリ菌あり"], parts: [["b", 1], ["a", 4]], total: "1 / 5" }
    ],
    max: 5,
    note: ["The paper prints P = 0.027. Fisher’s exact test on these counts gives P = 0.52. No split of five against five gives 0.027.", "論文の値は P = 0.027 です。この人数でフィッシャーの正確検定をすると P = 0.52 になります。5人対5人では、どう分かれても0.027にはなりません。"]
  },
  "outside-13": {
    type: "grid",
    title: ["Table 4: average error of the predicted clearance", "表4：予測したクリアランスの平均誤差"],
    head: ["Number added", "足す数"],
    columns: [["Patients", "患者"], ["Average error", "平均誤差"]],
    rows: [
      [["25, usual formula", "25（従来）"], ["The 21 patients", "21人"], "14.3%"],
      [["15, new formula", "15（新）"], ["The same 21, used to choose 15", "同じ21人（15を選ぶのに使用）"], "−0.1%"],
      [["15, new formula", "15（新）"], ["Other patients", "別の患者"], { key: ["Not tested", "確かめていない"] }]
    ],
    phrases: true
  }
};
