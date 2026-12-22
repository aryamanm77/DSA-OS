const icons = {
  files: "Finder",
  launch: "Launchpad",
  edit: "TextEdit",
  term: "Terminal",
  inspector: "DSA Inspector",
  print: "Print Center",
  history: "Undo & Redo",
  settings: "System Settings",
  bin: "Trash",
};
const icon = (name, size = 17) =>
  `<svg class="ico" width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;
const logo = '<img width="15" src="assets/logo.svg" alt="Apple">';
// One set of vector masters serves the Dock, Launchpad, search and notifications.
function art(app, size = 54) {
  const key = app === "bin" && data?.bin.length ? "bin-full" : app;
  return `<svg class="art ${app}" width="${size}" height="${size}" viewBox="0 0 108 108" aria-hidden="true"><use href="#mac-${key}"/></svg>`;
}

(() => {
  const repeat = (count, make) =>
    Array.from({ length: count }, (_, i) => make(i)).join("");
  const ramp = (name, stops, direction = 'x2="0" y2="1"') =>
    `<linearGradient id="${name}" ${direction}>${stops
      .map((s, i) => {
        const [color, opacity = 1, offset = i / (stops.length - 1)] =
          s.split(" ");
        return `<stop offset="${offset}" stop-color="#${color}" stop-opacity="${opacity}"/>`;
      })
      .join("")}</linearGradient>`;

  // The corners ease continuously into the straight sections.
  const shape =
    "M38 4H70C81 4 86 4.7 91.3 7.6Q97.2 10.8 100.4 16.7C103.3 22 104 27 104 38V70C104 81 103.3 86 100.4 91.3Q97.2 97.2 91.3 100.4C86 103.3 81 104 70 104H38C27 104 22 103.3 16.7 100.4Q10.8 97.2 7.6 91.3C4.7 86 4 81 4 70V38C4 27 4.7 22 7.6 16.7Q10.8 10.8 16.7 7.6C22 4.7 27 4 38 4Z";
  const tile = (id, color, layers, rim = "rim") => `<g id="mac-${id}">
    <use href="#squircle" fill="url(#${color})"/>
    ${layers}
    <use href="#squircle" fill="none" stroke="url(#${rim})" stroke-width="1.45"/>
  </g>`;

  const gradients = {
    blue: ["89ddff", "4fc0fa", "36a5ee"],
    paper: ["ffffff", "edf1f6"],
    snow: ["ffffff", "ffffff 1 .15", "e9e9ea"],
    rim: ["ffffff .86", "ffffff .27 .47", "ffffff .95"],
    edge: ["ffffff .48", "ffffff .04 .53", "ffffff .22"],
    ocean: ["00cafa", "00b5fe 1 .39", "479bfa"],
    porcelain: ["ffffff", "f5fbff", "ceeeff"],
    ink: ["363638", "101012"],
    silver: ["b5b5b9", "88888e", "5e5e62"],
    macSearchMetal: ["989899", "c4c4c6"],
    keytop: ["ffffff .6", "ffffff 0 .42", "ffffff .27"],
    snowglass: ["ffffff", "f7f7f8", "ceced2"],
    turquoise: ["64d4c7", "43b6ac", "5dc2b8"],
    clockhand: ["ffffff", "eaffff", "a3ede7"],
    shadowmetal: ["79797a", "474748", "333335"],
    chrome: ["dadada", "a2a2a3"],
    page: ["fff", "dedede"],
    oceanDeep: ["008dda", "004189 1 .47", "20205d"],
    podium: ["00beff .95", "0482cd .78", "1766b7 .55"],
    podiumEdge: ["d8ffff", "7ae3ff .4", "a3e4ff .12"],
    graphBack: ["bbb9b1", "cbced0"],
    ice: ["ffffff .48", "ffffff .16 .21", "f3f6ff .23 .45", "ffffff .77"],
    shade: ["191829 .35", "2d2941 .19 .46", "625f69 0"],
  };
  const defs = `
    <path id="squircle" d="${shape}"/>
    <clipPath id="squircleMask"><use href="#squircle"/></clipPath>
    <filter id="macDepth" x="-45%" y="-45%" width="190%" height="205%">
      <feDropShadow dx="1.5" dy="2.8" stdDeviation="2.4" flood-color="#252538" flood-opacity=".20"/>
    </filter>
    <filter id="macRelief" x="-60%" y="-65%" width="220%" height="250%">
      <feDropShadow dx=".7" dy="1.5" stdDeviation="1.35" flood-color="#1b1c31" flood-opacity=".29"/>
    </filter>
    <filter id="mist" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="frost"><feGaussianBlur stdDeviation="3.4"/></filter>
    ${Object.entries(gradients)
      .map(([id, colors]) => ramp(id, colors))
      .join("")}
    ${ramp("glassSides", ["ffffff .52", "ffffff .04 .1", "ffffff 0 .55", "ffffff .04 .89", "ffffff .53"], 'x2="1"')}
    ${ramp("stand", ["6cc8ff", "a5e5ff", "518eee", "204ca3"], 'x2="1"')}
    ${ramp("prism", ["ff4507", "ff8825 1 .16", "e3cf45 1 .3", "abbe2a 1 .49", "46b251 1 .62", "239cdf 1 .77", "3728f7"], 'gradientUnits="userSpaceOnUse" x1="32" y1="24" x2="76" y2="83"')}
  `;

  const finder = tile(
    "files",
    "ocean",
    `
    <path d="M65 12C68 11 74 11 78 11.5C89 12.2 95.8 18.3 96 30V76C96 89 90 95.7 77 96H65Q59 96 58 90L54 60H46C43.8 60 42.7 58.2 43.2 55.6L50.9 23Q53.8 12.1 65 12Z"
      fill="url(#porcelain)" stroke="url(#rim)" stroke-width="1.3" filter="url(#macDepth)"/>
    <g stroke-linecap="round" fill="none" filter="url(#macRelief)" stroke-width="3.8">
      <path d="M31.5 36V42" stroke="#003958"/>
      <path d="M72 36V42" stroke="#121921"/>
      <path d="M26 71C39 83.3 65 83.3 78 71" stroke="#071a2a"/>
    </g>`,
    "edge",
  );

  const squares = ["168eff", "55bf2e", "fa3b48", "ff900e", "a547e1", "a3a3a5"];
  const apps = tile(
    "launch",
    "snow",
    `
    <g filter="url(#macDepth)">
      <rect x="19" y="22" width="70" height="18.5" rx="9.25" fill="url(#macSearchMetal)" stroke="url(#rim)"/>
      <path d="M32 30a4 4 0 1 1-8 0a4 4 0 1 1 8 0M31 33l3.2 3.2" stroke="white" stroke-width="1.55" stroke-linecap="round" fill="none"/>
      ${squares
        .map(
          (
            color,
            i,
          ) => `<g transform="translate(${22 + (i % 3) * 24} ${47 + Math.floor(i / 3) * 22})">
        <rect width="16" height="16" rx="4.25" fill="#${color}"/>
        <rect width="16" height="16" rx="4.25" fill="url(#keytop)" stroke="url(#rim)" stroke-width=".85"/>
      </g>`,
        )
        .join("")}
    </g>`,
  );

  const textEdit = tile(
    "edit",
    "snow",
    `
    <g clip-path="url(#squircleMask)">
      <path d="M4 29H104M4 54H104M4 79H104" stroke="#bcbcbc" stroke-width="1.7"/>
      <path d="M29 4V104" stroke="#ff6c76" stroke-width="1.68"/>
    </g>`,
  );

  const terminal = tile(
    "term",
    "ink",
    `
    <g filter="url(#macDepth)">
      <path d="M23 24.4Q23 23.8 24 24.3L40.5 33.5V37L24 46.3Q23 46.7 23 46V42.5L36.4 35.2L23 28Z" fill="url(#snowglass)"/>
      <rect x="44" y="52.4" width="21.5" height="3.5" rx="1.2" fill="url(#macSearchMetal)" opacity=".7"/>
    </g>`,
    "edge",
  );

  // Draw the three intersecting grid planes behind the Grapher surface.
  const mesh = repeat(7, (i) => {
    const x = 54 - i * 8.65,
      y = 50 + 4.94 * i,
      h = 50 - i * 9.9;
    return `<path d="M${x} -12V${y}l90 51.4 M${108 - x} -12V${y}l-90 51.4 M-2 ${h + 32}L54 ${h}L110 ${h + 32}"/>`;
  });
  const graph = tile(
    "grapher",
    "graphBack",
    `
    <g clip-path="url(#squircleMask)">
      <path d="M0 0H54V50L0 81Z" fill="#dfdedd"/>
      <path d="M0 81L54 50L108 81V108H0Z" fill="#d3d1cf"/>
      <path d="M23 38L49 20Q71 41 76 67L48 88Z" fill="#d9dc56" filter="url(#mist)" opacity=".66"/>
      <g fill="none" stroke="#696662" stroke-width=".6" opacity=".46">${mesh}</g>
      <path d="M21 33L46 18C77 35 58 64 87 81L62 96C32 78 51 50 21 33Z" fill="url(#prism)" filter="url(#macDepth)"/>
      <path d="M22 33L46 19C76 35 58 64 87 81M23 34C51 51 32 77 62 95" fill="none" stroke="url(#edge)" stroke-width="1.7"/>
      <path d="M37 50L61 36M48 79L73 65" opacity=".21" stroke="#fff" stroke-width="4" filter="url(#frost)"/>
    </g>`,
    "edge",
  );

  const keynote = tile(
    "keynote",
    "oceanDeep",
    `
    <g filter="url(#macDepth)">
      <path d="M51 53H57V78Q57 89 47 89H40Q37 89 37 86Q37 83 40 83H46Q51 83 51 78Z" fill="url(#stand)" stroke="url(#edge)" stroke-width=".75"/>
      <path d="M55 83H67Q69 83 71 86Q73 89 70 89H49Q53 88 55 83Z" fill="url(#stand)"/>
      <path d="M29 24Q29.8 20 34 20H74Q78.2 20 79 24L85 50Q86 55 80 55H28Q22 55 23 50Z" fill="url(#podium)" stroke="url(#podiumEdge)" stroke-width="1.2"/>
      <g filter="url(#macDepth)" stroke="url(#rim)" stroke-width=".8">
        <path d="M53.8 26.7A12.3 10.8 0 1 0 63 44.8L53.8 37.5Z" fill="#91e0ff" fill-opacity=".6"/>
        <path d="M55 26.7A12.3 10.8 0 0 1 64 43.9L55 37Z" fill="#409aed"/>
      </g>
    </g>`,
    "edge",
  );

  const inspector = tile(
    "inspector",
    "oceanDeep",
    `
    <g transform="rotate(-4 54 54)" filter="url(#macDepth)">
    <rect x="14" y="20" width="80" height="64" rx="12" fill="#022446" stroke="#bce6ff" stroke-width="2"/>
    <path stroke="#6dcefd" stroke-width=".8" opacity=".28" d="${repeat(6, (i) => "M" + (24 + i * 12) + " 21v62 M15 " + (26 + i * 10) + "h78")}"/>
    <path stroke="#eefaff" stroke-width="3" fill="none" d="M54 40V51H32V66M54 51H76V66M54 51V66"/>
    <rect x="42" y="27" width="24" height="14" rx="4" fill="url(#snowglass)"/>
    ${repeat(3, (i) => `<rect x="${23 + i * 22}" y="61" width="18" height="14" rx="4" fill="${["#81e6ff", "#4ce7bf", "#ffc14d"][i]}" stroke="#fff9"/>`)}
    </g>`,
    "edge",
  );
  const printer = tile(
    "print",
    "chrome",
    `
    <g filter="url(#macDepth)">
      <rect x="31" y="19" width="46" height="23" rx="7.8" fill="url(#shadowmetal)" stroke="url(#edge)"/>
      <rect x="35" y="26" width="38" height="13" rx="4" fill="url(#page)"/>
      <rect x="16.5" y="32" width="75" height="46" rx="9" fill="url(#shadowmetal)" stroke="url(#rim)" stroke-width=".9"/>
      <circle cx="82" cy="41.8" r="3.1" stroke="#1f6331" fill="#18ff56"/>
      <circle cx="81.7" cy="41" r="1.5" opacity=".47" fill="#b1ffcb"/>
      <path d="M34 53H74" stroke="#8a8a8c" stroke-linecap="round" stroke-width="9"/>
      <path d="M34 52.5H74" stroke="#080808" stroke-linecap="round" stroke-width="7.9"/>
      <path d="M34 52H74V80Q74 85.3 69 85.3H39Q34 85.3 34 80Z" fill="url(#page)" stroke="url(#rim)" stroke-width=".75"/>
      <path d="M34 52H74V57H34Z" fill="url(#shade)"/>
      <path d="M41 63H67M41 74H67" stroke="#999" opacity=".43" stroke-width="2.6" stroke-linecap="round"/>
    </g>`,
    "edge",
  );

  const history = tile(
    "history",
    "snow",
    `
    <circle cx="54" cy="54" r="40.5" fill="url(#turquoise)" stroke="url(#rim)" stroke-width="1" filter="url(#macDepth)"/>
    <g filter="url(#macRelief)" stroke="url(#clockhand)" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="3.1">
      <path d="M28.5 54A25.5 25.5 0 1 1 33.6 69.4 M54 40.6V54.8L60 63"/>
      <path d="M25 52.3L28.5 57.7L32 52.3Z" fill="#fff" stroke="#f9fffe"/>
    </g>`,
  );

  // Rounded teeth and the three openings are cut into the same metal wheel.
  const wheel = (count, base, tip) => {
    const polar = (t, r) => {
      const a = (t * 2 * Math.PI) / count;
      return [54 + r * Math.sin(a), 54 - r * Math.cos(a)]
        .map((x) => x.toFixed(2))
        .join(" ");
    };
    return (
      "M" +
      polar(-0.5, base) +
      repeat(
        count,
        (i) =>
          `C${polar(i - 0.13, base)} ${polar(i - 0.31, tip)} ${polar(i, tip)}
      C${polar(i + 0.31, tip)} ${polar(i + 0.13, base)} ${polar(i + 0.5, base)}`,
      ) +
      "Z"
    );
  };
  const gaps = repeat(
    3,
    (i) =>
      `<path transform="rotate(${i * 120} 54 54)" d="M66 51.4Q59 51.4 55 44.5L47.2 30.8Q43.5 24.2 51 23.6A30.6 30.6 0 0 1 83.6 44.5Q85.5 51.4 78.6 51.4Z"/>`,
  );
  const gear = tile(
    "settings",
    "silver",
    `
    <mask id="gearMask" maskUnits="userSpaceOnUse" x="0" y="0" width="108" height="108">
      <rect width="108" height="108" fill="white"/>
      <g fill="black">${gaps}<circle cx="54" cy="54" r="3.2"/></g>
    </mask>
    <g filter="url(#macDepth)">
      <path d="${wheel(24, 22.7, 26.8)} M36 54a18 18 0 1 1 36 0a18 18 0 1 1-36 0Z" fill-rule="evenodd" fill="#f7f7fa" fill-opacity=".37" stroke="#fff" stroke-opacity=".42" stroke-width=".62"/>
      <path d="${wheel(36, 35, 40.5)}" fill="url(#snowglass)" stroke="#fff" stroke-width=".28" mask="url(#gearMask)"/>
      <g stroke="#fff" fill="none" opacity=".62" stroke-width=".72">${gaps}<circle cx="54" cy="54" r="3.2"/></g>
    </g>`,
    "edge",
  );

  // The same translucent cup shows either the desktop or discarded sheets.
  const scrap = `
    <path d="M13 18L21 9L34 12L47 2L60 11L68 6L78 11L86 9L94 18L77 62L28 65Z" fill="url(#paper)"/>
    <path d="M18 18L34 12L32 22L54 15L47 2L38 14L44 24L62 19L68 6L72 14L86 9L82 20L75 16L69 33L32 39Z" fill="#bdc1c6"/>
    <path d="M31 16L42 8L36 16L45 22L33 29Z" fill="#717780"/>
    <path d="M60 12L68 8L78 14L66 20Z" fill="#4a9afe"/>
    <path d="M39 12L41 9L48 9L50 14Z" fill="#fc5537"/>
    <path d="M58 22L61 17L69 23L60 33Z" fill="#ffc440"/>
    <path d="M23 13L24 21L32 24L29 15ZM47 19L60 10L64 16L55 24L70 27L81 17L74 38L48 40Z" fill="#fcfcfc"/>`;
  const cup = "M9 17L20 93C21 100 26 102 33 102H75C82 102 87 100 88 93L99 17Z";
  const lip =
    "M25 10H83C95 10 99 13.6 99 17S95 24 83 24H25C13 24 9 20.5 9 17S13 10 25 10Z";
  const trash = (full) => `<g id="mac-bin${full ? "-full" : ""}">
    <path d="${cup}" fill="url(#shade)"/>
    <path d="${lip}" stroke="white" stroke-opacity=".65" stroke-width="1.35" fill="#8d8fa4" fill-opacity=".48"/>
    ${full ? `<g clip-path="url(#wasteMask)" filter="url(#frost)">${scrap}<path d="M19 43L48 32L75 51L92 30L82 100H31Z" fill="#c9c9ce" fill-opacity=".59"/><path d="M17 34L49 57L62 36L97 45L78 78L52 70L27 91Z" fill="#f3f3f3" fill-opacity=".69"/></g><g clip-path="url(#lipMask)">${scrap}</g>` : ""}
    <path d="${cup}" fill="url(#ice)" stroke="url(#rim)" stroke-opacity=".69" stroke-width="1.35"/>
    <path d="${cup}" fill="url(#glassSides)"/>
    <path d="M9 17C9 20.5 13 24 25 24H83C95 24 99 20.5 99 17" fill="none" stroke="#fff" stroke-width="1.6" opacity=".91"/>
  </g>`;

  document.body.insertAdjacentHTML(
    "beforeend",
    `
    <svg aria-hidden="true" width="0" height="0" style="position:absolute">
      <defs>
        ${defs}
        <clipPath id="wasteMask"><path d="${cup}"/></clipPath>
        <clipPath id="lipMask"><path d="M9 0H99V17C99 20.5 95 24 83 24H25C13 24 9 20.5 9 17Z"/></clipPath>
        ${finder}${apps}${textEdit}${terminal}${graph}${keynote}${inspector}
        ${printer}${history}${gear}${trash(false)}${trash(true)}
      </defs>
    </svg>`,
  );
})();

const fileArt = (n, w = 64) =>
  n.dir && folderBadge(n)
    ? art(folderBadge(n), w)
    : n.dir
      ? `<svg width="${w}" height="${w}" viewBox="0 0 72 72" class="fileart"><path fill="#1086df" d="M3 16Q3 10 9 10H26Q29 10 34 16H63Q69 16 69 22V53H3Z"/><rect x="5" y="19" width="62" height="31" rx="4" fill="#ddf5ff"/><rect x="2" y="22" width="68" height="41" rx="6" fill="url(#blue)" stroke="#98e0ff"/>${{ 4: "monitor", 5: "file-text", 6: "arrow-down-circle", 7: "image", 8: "music", 9: "code-xml" }[n.id] ? `<g transform="translate(25,31)" color="#046eb8" opacity=".6">${icon({ 4: "monitor", 5: "file-text", 6: "arrow-down-circle", 7: "image", 8: "music", 9: "code-xml" }[n.id], 22)}</g>` : ""}</svg>`
      : `<svg width="${w}" height="${w}" viewBox="0 0 72 72" class="fileart"><path d="M17 4H46L60 18V62Q60 68 54 68H17Q12 68 12 63V10Q12 4 17 4Z" fill="url(#paper)" stroke="#c9ced9"/><path d="M46 4V18H60" fill="#cdd5e0"/><path d="M21 25H51M21 31H51M21 37H51M21 43H51M21 49H40" stroke="#9ca6b1" stroke-width="2"/></svg>`;
