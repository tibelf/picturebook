export function svg(width, height, shapes) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shapes}</svg>`;
}

export function ground() {
  const water = Array.from({length: 55}, (_, i) => {
    const x = (i * 73) % 505, y = (i * 41) % 280;
    return `<path d="M${x} ${y}q10 -3 20 0t15 0" />`;
  }).join('');
  return svg(1000, 300, `<defs><clipPath id="sea"><path d="M0 0h456q-89 48-173 50t-96 41q-6 26-106 44t-81 56Z"/></clipPath>
  <pattern id="grass" width="38" height="27" patternUnits="userSpaceOnUse"><path d="M4 14l-1-4m3 4 2-5m14 14 2-3" fill="none" stroke="#809370" opacity=".55" stroke-width="1.3"/></pattern></defs>
  <rect width="1000" height="300" fill="#a9ad82"/><rect width="1000" height="300" fill="url(#grass)"/>
  <g clip-path="url(#sea)"><rect width="520" height="280" fill="#729e98"/><g fill="none" stroke="#c5d8c0" stroke-width="1.8">${water}</g></g>
  <path d="M0 196q16-39 93-52t105-51q9-24 93-34t167-56" fill="none" stroke="#d7c9a2" stroke-width="10"/>
  <path d="M99 75q69-23 121 13t115 42q54 0 85-12 66-19 130 13t106 30q88-1 151-50l23 30q-87 67-171 69-62 1-129-34t-107-35q-108 30-180-10T99 83Z" fill="#dcca9c" stroke="#ae9972" stroke-width="1.3"/>
  <path d="M10 269q133-60 240-31t216 8m87-13q106 21 161 1t162-26" fill="none" stroke="#899977" stroke-width="1.6"/>
  <g fill="none" stroke="#eee2bc"><rect x="6" y="5" width="988" height="290" rx="3"/><path d="M0 282h1000"/></g>`);
}

function pine(x, y, scale, color, accent) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-2 0v-18h4V0z" fill="#625f47"/><path d="M0-89l-9 23 6-2-13 22 8-2-16 23 10-3-15 18q17 3 29-3 17 6 30 2L15-28l10 3L10-49l7 3L5-68l6 2Z" fill="${color}"/><path d="M0-78l-2 17-6 5m9 0 6 10m-7 1-10 12m12 4 10 10" fill="none" stroke="${accent}" stroke-width="1.5"/></g>`;
}

export function grove(width, heights, dark = false) {
  const height = Math.max(...heights) + 12;
  const palette = dark ? ['#315c51','#486c57','#466553'] : ['#709077','#81977a','#5c826f'];
  const trees = heights.map((h, i) => pine(18+i*(width-36)/(heights.length-1), height-3, h/90, palette[i%3], dark?'#829573':'#a2af8d')).join('');
  return svg(width, height, trees);
}

export function flowers(width, height) {
  const sprigs = Array.from({length: 14}, (_,i) => {
    const x=9+i*(width-18)/13, h=10+(i*17)%(height-10), bend=i%2?4:-5;
    return `<g transform="translate(${x} ${height})"><path d="M0 0q${bend*2} -${h/2} ${bend} -${h}" fill="none" stroke="#567259" stroke-width="2"/><path d="M${bend} -${h*.45}q-10-8-9-14 10 4 9 14m0-2q7-12 11-12-2 8-11 12" fill="#71906b"/><g transform="translate(${bend} -${h})" fill="${i%3?'#ddb566':'#d28f62'}"><ellipse rx="2.2" ry="4"/><ellipse rx="4.5" ry="1.8"/><circle r="1.2" fill="#7e6845"/></g></g>`;
  }).join('');
  return svg(width,height,sprigs);
}

export const cottage = svg(104,89, `<path d="M12 49l26-29 52 15v49l-45 4-33-8Z" fill="#ebcea1"/><path d="M43 44l47-9v49l-45 4Z" fill="#c4b188"/><path d="M69 20v-18h9v21" fill="#a07b60"/><path d="M4 49L32 13l49 5 21 21-58 9-12-22-20 27Z" fill="#9a694d"/><path d="M37 18l46 4m-41 4 47 3m-44 3 48 2" fill="none" stroke="#c29770" stroke-width="2"/><path d="M20 80V60q7-10 13 0v23Z" fill="#647465"/><g fill="#53695b" stroke="#e9d3a4" stroke-width="2"><path d="M53 55l12-2v16l-12 2zm19-3 11-2v16l-11 2z"/></g>`);
export const wall = svg(240,29,`<path d="M1 8l34-4 21 2 26-3 37 3 22-5 30 3 25-2 42 4v23H0Z" fill="#92947b"/><path d="M2 7l32-4 26 1 26-2 32 2 24-4 27 2 29-1 40 4v4l-39-3-28 2-28-2-26 4-32-3-24 2-27-2-32 3Z" fill="#c1c3a2"/><path d="M1 18l58-3 42 2 43-5 43 3 50-3m-207-5 3 9m45-9 4 9m41 0-1 13m40-23 5 8m41 0-2 15m-148-12-3 13" stroke="#666f5e" stroke-width="1.2" fill="none"/>`);
export const satchel = svg(33,28,`<path d="M7 13Q3-4 17 2q10 3 11 13" fill="none" stroke="#805c3d" stroke-width="2.8"/><path d="M2 12l26-2 3 16-28 2Z" fill="#a96840" stroke="#654e35"/><path d="M2 12l26-2-4 9-16 1Z" fill="#cf9860"/><path d="M13 16h5v6h-5z" fill="#ebc77a"/>`);
export const brass = svg(36,44,`<defs><linearGradient id="brass"><stop stop-color="#a47232"/><stop offset=".38" stop-color="#f6ce79"/><stop offset=".58" stop-color="#ecc16c"/><stop offset="1" stop-color="#b3833c"/></linearGradient></defs><path d="M16 4q2-5 4 0v8h-4Z" fill="#d3ad69" stroke="#755535" stroke-width="2"/><circle cx="18" cy="38" r="4.3" fill="#795a36"/><path d="M3 34q7-5 7-15 1-8 8-8t8 8q0 10 7 15l1 3H2Z" fill="url(#brass)" stroke="#785a36" stroke-width="1.5"/><path d="M6 33q12 2 24 0m-16-8q0-7 3-9" fill="none" stroke="#fff0b4" stroke-width="1.7"/>`);
