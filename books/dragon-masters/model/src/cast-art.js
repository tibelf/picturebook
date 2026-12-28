// Paper patterns in illustration coordinates. Heads and coats use a common
// centre line (x=0) and ground line (y=200). Limbs start at their own pivot.
const paper = "#ffe4aa",
  ink = "#35252a",
  jade = "#146155",
  gold = "#efad3f";
const p = (fill, d, edge = 0) =>
  `<path fill="${fill}" d="${d}" ${edge ? 'stroke="' + paper + '" stroke-width="' + edge + '" stroke-linejoin="round" paint-order="stroke"' : ""}/>`;
const line = (color, width, d) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const dot = (color, x, y, r) =>
  `<circle fill="${color}" cx="${x}" cy="${y}" r="${r}"/>`;
const pair = (svg) => svg + `<g transform="scale(-1 1)">${svg}</g>`;
const star = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${p("#ffe08c", "M0 -9L2 -2 7 0 2 2 0 9 -2 2 -7 0 -2 -2Z")}</g>`;
const gem =
  line("#874617", 2.6, "M-20 101L0 126 20 101") +
  p(jade, "M-14 125L-7 119H7L14 125 6 132H-7Z", 3) +
  p("#4fb79a", "M-14 125L-7 119H7L2 125Z") +
  p("#a0e4bb", "M-7 119L2 119 -3 125Z");
const curl =
  "M-49 72L-59 60 -56 45 -65 36 -56 20 -41 17 -35 6 -21 8 -11 1 4 6 17 2 25 11 42 9 48 19 61 24 58 38 65 49 60 62 49 71Z";
const kids = {
  Drake: {
    hair: "#633322",
    skin: "#ffbf78",
    coat: "#e89b31",
    shade: "#ae5021",
    crown: p(
      "#633322",
      "M-54 70L-64 56 -57 49 -65 39 -57 36 -60 27 -43 22 -55 13 -31 15 -18 3 -14 12 17 1 11 10 46 7 36 16 61 23 52 31 65 42 57 48 62 59 51 73Z",
      9,
    ),
    fringe:
      p(
        "#623020",
        "M-51 63L-56 37 -30 21 11 15 44 22 54 43 49 64 39 42 16 33 25 45 -8 33 -1 47 -28 32 -41 42Z",
      ) +
      p(
        "#9c4d29",
        "M-54 33L-23 20 -43 18 -25 16 -18 10 -18 19 18 6 -3 21 32 13 14 24 43 25 55 38 21 29 -4 26 11 36 -18 26 -8 40 -29 27 -49 49Z",
      ) +
      p("#ce7537", "M-49 28L-20 19 -33 28ZM-16 21L9 10 -3 20Z"),
    dress:
      p(
        "#e89b31",
        "M-29 105L-13 95H15L29 105 26 138 36 165 3 168 0 159 -4 168 -37 165 -26 138Z",
        6,
      ) +
      p(
        "#bc5926",
        "M-29 105L-16 111 -20 137 -8 167 -37 165 -26 138ZM0 124L-14 101 13 100Z",
      ) +
      p("#ffc14c", "M8 114L26 105 20 135 8 138Z") +
      line("#814224", 6, "M-27 139L0 142 27 139") +
      line("#ffd077", 1.8, "M-27 137L0 140 27 137") +
      line("#914029", 5, "M-18 151L-6 141 3 157") +
      dot("#67361e", -6, 141, 4),
  },
  Rori: {
    hair: "#a13821",
    skin: "#ffd399",
    coat: "#ffe8b4",
    shade: "#e29454",
    crown: p(
      "#972e1e",
      "M-55 82L-57 42 -49 22 -24 7 0 9 14 5 39 13 55 35 55 70 43 89Z",
      9,
    ),
    fringe:
      p(
        "#a1371b",
        "M-48 72L-55 45 -42 22 -12 15 15 15 42 24 53 45 46 70 40 49 21 40 1 21 6 43 -5 32 -6 23 -25 41 -43 48Z",
      ) + p("#db5521", "M-50 42L-34 18 -7 12 -32 30ZM4 13L32 19 47 40 24 26Z"),
    braid:
      p(
        "#852d22",
        "M-42 70L-30 83 -32 94 -27 103 -33 113 -30 123 -40 135 -49 126 -46 115 -51 106 -46 98 -53 87Z",
        4,
      ) +
      p(
        "#d75021",
        "M-43 81L-33 90 -44 95 -36 106 -47 107 -38 117 -46 125 -43 114 -50 103 -42 97 -50 88Z",
      ) +
      line(gold, 5, "M-46 120L-34 118"),
    dress:
      p(
        "#778334",
        "M-24 106L23 106 23 137 44 177 12 183 -14 183 -45 177 -24 137Z",
        6,
      ) +
      p("#425832", "M-23 137L-9 140 -17 182 -45 177ZM11 144L33 178 17 181Z") +
      line("#ffcd64", 3, "M-40 172L-4 177 39 172") +
      p(
        "#a53829",
        "M-33 103L-14 98 0 116 13 98 32 103 24 131 29 150 0 141 -29 150 -24 131Z",
      ) +
      line("#f8af45", 3, "M-25 137H25") +
      p("#fff2ce", "M-16 99L0 115 16 99 8 99 0 102Z"),
  },
  Jean: {
    hair: "#703025",
    skin: "#ffc084",
    coat: "#e9a037",
    shade: "#ad5225",
    crown: p("#703025", curl, 9),
    fringe:
      p(
        "#763025",
        "M-52 69L-58 40 -45 23 -18 15 14 15 43 24 55 40 48 65 38 49 38 39 27 43 10 31 -2 41 -17 35 -29 45 -41 42Z",
      ) +
      p(
        "#aa4926",
        "M-56 34L-49 24 -38 26 -32 18 -18 24 -17 32 -35 31 -40 38ZM-12 22L-4 11 9 13 14 21 7 29 -1 26 0 20ZM20 21L34 16 42 25 51 27 53 36 41 32 30 34Z",
      ) +
      p("#d47536", "M-36 19L-32 13 -17 16 -24 21ZM14 16L24 11 27 17Z"),
    dress:
      p("#e4a13d", "M-27 99L25 100 26 136 36 167H-36L-25 130Z", 6) +
      p(
        "#78939f",
        "M-32 102L-13 97 0 108 14 97 32 102 24 131 35 158 -34 158 -24 131Z",
      ) +
      p(
        "#cbd5c9",
        "M-32 102L-13 98 0 111 0 135 -24 131ZM0 139L25 137 32 154 0 155Z",
      ) +
      line("#53647a", 3, "M-30 148L2 150 29 147") +
      line("#774126", 7, "M-26 136L24 135") +
      p(gold, "M-6 130H6V141H-6Z") +
      p("#56343a", "M26 127L35 124 48 173 45 180 39 175Z", 3) +
      line(gold, 5, "M21 132L40 126"),
  },
  Darma: {
    hair: "#252337",
    skin: "#c97847",
    coat: "#fff0bf",
    shade: "#d69248",
    crown: p(
      "#272637",
      "M-52 69L-62 44 -52 45 -60 29 -40 28 -46 14 -25 18 -16 10 23 9 46 15 38 23 62 26 54 36 65 43 53 56 52 69Z",
      8,
    ),
    fringe:
      p(
        "#252337",
        "M-48 68L-56 37 0 13 51 31 49 65 38 49 15 34 22 46 -8 34 -24 42 -18 32 -39 44Z",
      ) +
      p(
        "#17658d",
        "M-58 45L-56 28 -14 14 -27 2 -22 -6 -6 -2 1 9 12 -7 25 -6 22 4 10 14 55 25 58 40 2 26Z",
        5,
      ) +
      p("#49b2bc", "M-57 37L-10 15 -18 5 0 16 16 1 7 19 50 27 -5 23Z"),
    dress:
      p(
        "#ffefd2",
        "M-31 105L-12 96H14L31 106 28 139 36 170 5 181 -35 174 -29 138Z",
        6,
      ) +
      p("#e4a350", "M-31 105L-14 107 -17 134 17 138 -29 146Z") +
      p("#dc5c26", "M-29 137L26 136 36 170 4 181 -35 174Z") +
      p("#ff9b27", "M28 142L36 170 4 181 -16 177Z") +
      p("#bc2956", "M-28 133L0 139 30 130 -21 171 -34 162Z") +
      line("#194d67", 6, "M-29 152L-16 158 29 132") +
      line("#d96a28", 4, "M-16 101L0 117 15 100"),
  },
};
export const dragonNames = ["worm", "worm-coil", "Vulcan", "Argent", "Hema"];
export const isDragon = (k) => dragonNames.includes(k);
const masters = {
  Griffith: ["#225052", "#16353b", "#ffe7b2", "#f2b574"],
  Maldred: ["#9d2330", "#431d35", "#241d33", "#dc8951"],
  Hulda: ["#8273b4", "#443f78", "#ffefcf", "#ffcb8c"],
  NorthAdept: ["#464475", "#26264f", "#c4adc9", "#db9356"],
  FurAdept: ["#773f4b", "#442b41", "#e69b60", "#bd7049"],
};
export const characters = [...Object.keys(kids), ...Object.keys(masters)];
export const isChild = (k) => Object.hasOwn(kids, k);
function eyes(gap, r) {
  return pair(dot(ink, gap, 0, r) + dot("#fff7d9", gap - 1.6, -2, r * 0.32));
}
function young(k) {
  const c = kids[k],
    stern = k === "Rori";
  const face =
    p(
      c.skin,
      "M-44 32L-9 18 38 27 47 54 54 53 55 67 47 74 38 88 14 101 -9 103 -36 91 -46 75 -55 70 -55 56 -46 55Z",
      6,
    ) +
    p(
      k === "Darma" ? "#99442a" : "#e28b54",
      "M-46 54L-37 41 -34 72 -20 92 6 102 -10 102 -36 91 -46 75 -55 70 -55 56Z",
    ) +
    pair(
      p(k === "Darma" ? "#ad4b31" : "#ec8055", "M24 72L37 70 36 77 25 78Z"),
    ) +
    p(k === "Darma" ? "#964325" : "#d97644", "M-3 71L0 66 5 73 -1 74Z") +
    line(ink, 2.5, stern ? "M-7 85Q0 81 7 85" : "M-9 82Q0 90 9 81") +
    pair(line(c.hair, 3.6, stern ? "M-28 46L-12 51" : "M-28 48L-15 45"));
  return {
    ...c,
    head: c.crown + face + c.fringe + (c.braid ? pair(c.braid) : ""),
    eyes: eyes(20, 7.1),
    eyeY: 61,
    body: c.dress + gem,
    backBody: c.dress,
    backHead:
      c.crown +
      p(
        c.hair,
        "M-45 31L-9 18 38 27 47 54 54 53 55 67 47 74 38 88 14 101 -9 103 -36 91 -46 75 -55 70 -55 56 -46 55Z",
        6,
      ) +
      c.fringe +
      p(
        k === "Darma" ? "#191c36" : "#532635",
        "M-44 55L-28 74 -31 62 2 85 23 68 21 80 44 56 36 85 11 99 -8 101 -34 89Z",
      ) +
      (c.braid ? pair(c.braid) : ""),
    shoulder: 27,
    armY: 112,
    elbow: 25,
    wrist: 24,
  };
}
function adult(k) {
  const [coat, shade, hair, skin] = masters[k],
    evil = k === "Maldred",
    lady = k === "Hulda",
    hood = k.endsWith("Adept");
  const border = lady || hood ? hair : gold;
  let head,
    eyeY = 74;
  if (hood) {
    head =
      p(
        coat,
        "M-41 93L-42 57 -22 27 18 20 45 8 36 39 43 91 22 112 -23 112Z",
        6,
      ) +
      p(shade, "M-33 84L-29 58 -10 43 15 47 31 66 24 94 -7 102Z") +
      p(skin, "M-26 67L6 58 25 67 21 86 0 96 -22 89Z") +
      p(hair, "M-24 81L0 88 23 81 14 99 -3 115 -17 98Z") +
      line(border, 5, "M-40 80L-28 55 -9 43 17 47 35 70");
  } else if (lady) {
    head =
      p(
        "#c6bac2",
        "M-36 86L-42 58 -31 36 -19 32 -22 15 -9 5 10 4 24 14 22 33 37 42 43 67 31 92Z",
        7,
      ) +
      p(skin, "M-30 54L0 41 31 54 35 81 19 96 0 103 -18 97 -33 81Z", 4) +
      p(hair, "M-35 70L-36 50 -25 37 2 31 27 40 38 65 18 53 5 44 -9 61Z") +
      p("#fff8e3", "M-21 19L-10 8 10 6 20 17 8 11 -8 16 -17 29Z") +
      pair(
        line("#71516a", 2.5, "M-24 64L-10 60") +
          dot(gold, -34, 84, 4) +
          p("#ef9162", "M-28 78H-16V82H-28Z"),
      ) +
      line("#803b38", 2, "M-7 88Q0 93 7 87");
  } else {
    head =
      p(hair, "M-30 55L34 56 47 105 24 97 22 117 -34 111 -47 96Z", 6) +
      p(skin, "M-31 51L30 54 32 79 10 101 -22 92Z") +
      p(
        hair,
        "M-34 77L-19 84 0 80 21 85 34 76 30 112 21 106 23 122 -5 149 -2 131 -13 141 -29 108Z",
        4,
      ) +
      p(evil ? "#ac9bb3" : "#cfad80", "M5 93L18 92 12 117 -3 140 4 120Z") +
      p(
        evil ? "#4a2a3d" : "#fff7d6",
        "M0 82L-13 91 -29 95 -15 83ZM0 82L16 83 30 94 13 90Z",
      ) +
      p("#c86236", "M0 69L8 82 -5 82Z") +
      pair(line(hair, 4, evil ? "M-24 64L-8 70" : "M-23 65L-9 62")) +
      p(
        coat,
        evil
          ? "M-48 53L-30 43 -9 9 10 2 28 10 25 25 13 14 33 46 51 58 14 63 -37 61Z"
          : "M-52 54L-31 45 -7 9 27 1 13 21 30 47 49 53 45 60 -37 62Z",
        7,
      ) +
      p(shade, "M-28 45L-4 10 3 11 -10 42 26 44 46 54 -44 55Z") +
      line(gold, 4, "M-28 44L27 43") +
      star(-6, 33, 0.72);
    if (evil)
      head +=
        line(ink, 4, "M-7 82L30 58") + p(ink, "M5 68L22 65 24 78 17 83 7 81Z");
  }
  const body =
    p(coat, "M-32 92L0 82 33 94 27 130 50 193 6 200 -49 195 -28 132Z", 6) +
    p(
      shade,
      "M-33 93L-19 103 -13 139 -21 192 0 198 -48 193 -27 130ZM15 138L24 132 43 186 26 179Z",
    ) +
    p(
      border,
      "M-36 90L0 106 36 90 29 107 3 122 10 195 -7 193 -3 122 -31 108Z",
    ) +
    line(border, lady ? 8 : 3, "M-46 188L4 193 46 187") +
    line(shade, 7, "M-28 135L0 138 28 134") +
    star(0, 138, 1.05) +
    pair(star(20, 161, 0.75));
  return {
    coat,
    shade,
    skin,
    body,
    head,
    backHead:
      head +
      p(
        hood ? coat : hair,
        hood
          ? "M-34 58L-10 36 27 49 37 77 20 104 -4 115 -29 96Z"
          : lady
            ? "M-32 55L-9 34 29 52 35 80 17 97 0 102 -18 96 -34 80Z"
            : "M-32 62H32L36 88 22 101 -22 106 -35 83Z",
      ) +
      p(
        hood ? shade : evil ? "#513143" : "#cfac83",
        "M-28 66L-13 85 -15 72 6 93 24 73 15 95 0 100 -22 88Z",
      ),
    eyeY,
    eyes: evil
      ? dot(ink, -14, 0, 4.4) + dot("#fff2bb", -15, -1, 1)
      : eyes(14, 5.2),
    shoulder: 26,
    armY: 103,
    elbow: 29,
    wrist: 30,
  };
}
export function pattern(k) {
  const child = isChild(k),
    c = child ? young(k) : adult(k),
    { coat, shade, skin } = c;
  const boot = k === "Jean" ? "#77606a" : k === "Darma" ? "#a44320" : "#6d3526";
  const leg =
    p(k === "Darma" ? skin : "#583339", "M-11 -7L10 -7 10 31 -10 31Z", 5) +
    p(boot, "M-13 20H11L12 31 24 36 25 43 -11 43Z", 6) +
    p("#372430", "M-11 38H25V44H-11Z") +
    line("#e69a4d", 3, "M-11 24L10 26");
  const upper =
    p(coat, "M-11 2L-6 -8 7 -8 13 2 12 29 0 34 -12 29Z", 5) +
    p(shade, "M-11 1L-4 19 -2 31 -12 29Z") +
    (k === "Jean"
      ? p("#8b99a7", "M-14 10L-11 -7 0 -12 12 -7 15 10Z", 4) +
        p("#d5dfd3", "M-11 -5L5 -10 -2 7 -12 7Z") +
        line(gold, 3, "M-12 10H14")
      : "");
  const hand = p(skin, "M-7 12L7 12 11 28 5 34 -8 32 -13 23 -11 19 -7 20Z", 4);
  // The sleeve shares a fill across the elbow. Only the outer cuff has a paper edge.
  const edge = line(
    paper,
    4,
    child ? "M-11 1L-13 16 0 19 14 16 11 1" : "M-13 -1L-21 21 1 24 22 21 13 -1",
  );
  const lower =
    hand +
    edge +
    p(
      coat,
      child
        ? "M-11 -4L0 -9 11 -4 14 16 0 19 -13 16Z"
        : "M-12 -8L10 -8 22 21 1 24 -21 21Z",
    ) +
    p(
      shade,
      child
        ? "M-11 -4L-4 11 13 12 14 16 0 19 -13 16Z"
        : "M-12 -8L-4 15 18 14 22 21 1 24 -21 21Z",
    ) +
    (child ? "" : line(gold, 3, "M-17 18L1 20 18 17"));
  return { ...c, upper, lower, leg: child ? leg : null };
}
