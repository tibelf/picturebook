const $ = (id) => document.getElementById(id);
const pad = (value) => String(value).padStart(2, "0");
const icon = (id) =>
  '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';
const readHash = () =>
  Math.min(
    scenes.length - 1,
    Math.max(0, (Number.parseInt(location.hash.slice(1), 10) || 1) - 1),
  );
let index = readHash(),
  busy = false,
  gesture = null,
  audioContext,
  soundOn = false;
const layer = document.querySelector(".turn-layer");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function paperSound() {
  if (!soundOn || !audioContext) return;
  const ctx = audioContext,
    length = Math.floor(ctx.sampleRate * 0.24),
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    samples[i] =
      (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / length) ** 2;
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  filter.type = "bandpass";
  filter.frequency.value = 1600;
  filter.Q.value = 0.65;
  gain.gain.value = 0.14;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}
function render(n) {
  index = n;
  window.popBook?.show(n);
  const s = scenes[n],
    chapter = Math.floor(n / 4);
  $("chapterName").textContent = chapters[chapter];
  $("chapterNo").textContent = chapter ? "CHAPTER II" : "CHAPTER I";
  $("title").textContent = s.title;
  $("paragraphs").replaceChildren(
    ...s.text.map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    }),
  );
  $("quote").textContent = s.quote;
  $("folioL").textContent = pad(2 * n + 1);
  $("folioR").textContent = pad(2 * n + 2);
  $("place").textContent = s.place;
  $("scenery").className =
    "scenery " + s.art + (s.art === "arrival" ? "" : " nonmagic");
  $("sceneImg").style.backgroundImage = 'url("assets/' + s.set + '.webp")';
  $("cast").replaceChildren(
    ...s.figures.map(([name, x, b, height, z, width]) => {
      const humanHeight = {
        Drake: 27.5,
        Rori: 27.5,
        Jean: 27.5,
        Darma: 27.5,
        Griffith: 56,
        Hulda: 54,
        Maldred: 56,
      }[name];
      if (humanHeight) {
        height = humanHeight;
        width = 0;
      }
      const img = new Image();
      img.src = "assets/" + name + ".webp";
      img.alt =
        {
          worm: "Worm, the Earth Dragon",
          "worm-coil": "Worm, the Earth Dragon",
          map: "Map of the Dragon Islands",
          silver: "Silver Key",
          gold: "Gold Key",
        }[name] || name;
      img.draggable = false;
      img.className = "figure";
      img.dataset.name = name;
      Object.assign(img.style, {
        left: x + "%",
        bottom: b + "%",
        height: height ? height + "%" : "auto",
        width: width ? width + "%" : "auto",
      });
      img.style.setProperty("--depth", z + "px");
      return img;
    }),
  );
  const pin = document.createElement("button");
  pin.className = "hotspot";
  pin.textContent = "+";
  pin.title = "Explore: " + s.note;
  pin.setAttribute("aria-label", pin.title);
  pin.addEventListener("click", () => openPanel("detail"));
  $("cast").append(pin);
  $("spreadNo").textContent = pad(n + 1);
  $("prev").disabled = n === 0;
  $("next").disabled = n === scenes.length - 1;
  [...$("dots").children].forEach((d, i) => {
    d.classList.toggle("active", i === n);
    if (i === n) d.setAttribute("aria-current", "page");
    else d.removeAttribute("aria-current");
  });
}
function commit(n) {
  render(n);
  history.replaceState(null, "", "#" + (n + 1));
  $("status").textContent = "Spread " + (n + 1) + ": " + scenes[n].title;
}
function dragVisual(dir, progress, target = index + dir) {
  if (window.popBook) {
    window.popBook.turn(target, progress);
    return;
  }
  layer.style.transform =
    "translateZ(5px) rotateY(" +
    -dir * Math.min(0.999, progress) * 180 +
    "deg)";
  layer.style.filter =
    "brightness(" + (1 - 0.21 * Math.sin(progress * Math.PI)) + ")";
}
function prepare(dir) {
  if (window.popBook) {
    dragVisual(dir, 0);
    return;
  }
  layer.replaceChildren();
  const narrow = matchMedia("(max-width:700px)").matches;
  const cls = dir === 1 ? ".page-right" : ".page-left";
  const face = document.querySelector(".book > " + cls).cloneNode(true);
  face.querySelectorAll("[id]").forEach((el) => {
    el.dataset.original = el.id;
    el.removeAttribute("id");
  });
  face.classList.add("fold-face");
  face.inert = true;
  if (!narrow) layer.append(face);
  layer.style.left = narrow ? "0" : dir === 1 ? "50%" : "0";
  layer.style.right = narrow ? "0" : dir === 1 ? "0" : "50%";
  layer.style.transformOrigin = dir === 1 ? "left center" : "right center";
  layer.style.transition = "none";
  dragVisual(dir, 0);
  $("book").classList.add("turning");
}
function finishTurn(
  target,
  dir,
  from = 0,
  alreadyPrepared = false,
  accept = true,
) {
  if (busy) return;
  busy = true;
  if (reduced.matches) {
    if (accept) commit(target);
    reset();
    return;
  }
  if (!alreadyPrepared) prepare(dir);
  const dest = accept ? 1 : 0,
    duration = Math.max(
      100,
      Math.round((window.popBook ? 950 : 530) * Math.abs(dest - from)),
    );
  if (accept) paperSound();
  const start = performance.now();
  let changed = false;
  function tick(now) {
    const t = Math.min(1, (now - start) / duration),
      eased = t * t * (3 - 2 * t),
      p = from + (dest - from) * eased;
    dragVisual(dir, p, target);
    if (!window.popBook && accept && !changed && p >= 0.48) {
      commit(target);
      changed = true;
    }
    if (t < 1) requestAnimationFrame(tick);
    else {
      if (accept && !changed) commit(target);
      reset();
    }
  }
  requestAnimationFrame(tick);
}
function reset() {
  window.popBook?.reset();
  busy = false;
  gesture = null;
  $("book").classList.remove("turning");
  layer.replaceChildren();
  layer.style.transform = "";
  $("book").style.setProperty("--tilt", "0deg");
}
function go(n) {
  if (busy || gesture || n === index || n < 0 || n >= scenes.length) return;
  finishTurn(n, Math.sign(n - index));
}
for (let i = 0; i < scenes.length; i++) {
  const b = document.createElement("button");
  b.title = "Spread " + (i + 1) + " · " + scenes[i].title;
  b.setAttribute("aria-label", b.title);
  b.addEventListener("click", () => go(i));
  $("dots").append(b);
}
for (let i = 0; i < 36; i++) {
  const star = document.createElement("i");
  star.style.left = 7 + ((i * 39.13) % 85) + "%";
  star.style.top = 19 + ((i * 21.7) % 75) + "%";
  star.style.animationDelay = -(i % 5) + "s";
  star.style.opacity = 0.25 + (i % 5) * 0.16;
  $("stars").append(star);
}
$("prev").onclick = () => go(index - 1);
$("next").onclick = () => go(index + 1);
function openPanel(which) {
  if (busy || gesture) return;
  const s = scenes[index],
    body = $("modalBody"),
    d = $("dialog");
  body.replaceChildren();
  document.querySelector(".modal-label").textContent = {
    toc: "CONTENTS",
    original: "ORIGINAL MANUSCRIPT",
    detail: "FIELD NOTES",
  }[which];
  $("modalTitle").textContent = {
    toc: "Contents",
    original: s.title,
    detail: s.note,
  }[which];
  body.className = which;
  body.lang = "en";
  if (which === "toc")
    scenes.forEach((s, i) => {
      if (i % 4 === 0) {
        const h = document.createElement("h3");
        h.className = "toc-heading";
        h.textContent =
          ["Chapter I", "Chapter II"][i / 4] + " · " + chapters[i / 4];
        body.append(h);
      }
      const b = document.createElement("button");
      b.className = "toc-row" + (i === index ? " current" : "");
      const number = document.createElement("b");
      number.textContent = pad(i + 1);
      b.append(number, document.createTextNode(s.title));
      const end = document.createElement("span");
      end.textContent = i === index ? "Current" : "›";
      b.append(end);
      b.onclick = () => {
        d.close();
        go(i);
      };
      body.append(b);
    });
  if (which === "original")
    manuscript[index].split(/\n\s*\n/).forEach((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      body.append(p);
    });
  if (which === "detail") {
    const notes = [
      "pendant",
      "Vulcan",
      "gold",
      "binding-spell",
      "Rori",
      "map",
      "book",
      "map",
    ];
    const pic = new Image();
    pic.alt = s.note;
    pic.src = "assets/" + notes[index] + ".webp";
    body.append(pic);
    const p = document.createElement("p");
    p.textContent = s.detail;
    body.append(p);
  }
  d.showModal();
  d.scrollTop = 0;
}
$("fieldNote").onclick = () => openPanel("detail");
$("indexBtn").onclick = () => openPanel("toc");
$("readBtn").onclick = () => openPanel("original");
document.querySelector(".close").onclick = () => $("dialog").close();
$("dialog").onclick = (e) => {
  if (e.target === $("dialog")) {
    const b = $("dialog").getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      $("dialog").close();
  }
};
$("sound").onclick = async () => {
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    soundOn = !soundOn;
    $("sound").innerHTML = icon(soundOn ? "sound" : "mute");
    $("sound").setAttribute("aria-pressed", soundOn);
    $("sound").title = soundOn ? "Turn page sounds off" : "Turn page sounds on";
    $("sound").setAttribute("aria-label", $("sound").title);
    paperSound();
  } catch {
    $("status").textContent = "Audio is unavailable in this browser.";
  }
};
const fullscreen = document.documentElement.requestFullscreen;
if (!fullscreen) $("full").hidden = true;
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("status").textContent = "Full screen is unavailable in this window.";
  }
};
document.addEventListener("fullscreenchange", () => {
  $("full").title = document.fullscreenElement
    ? "Exit full screen"
    : "Enter full screen";
  $("full").setAttribute("aria-label", $("full").title);
});
document.addEventListener("keydown", (e) => {
  if ($("dialog").open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    if (e.key === "Home") go(0);
    else if (e.key === "End") go(7);
    else go(index + (e.key === "ArrowRight" ? 1 : -1));
  }
});
const space = $("bookSpace");
space.onpointerdown = (e) => {
  if (
    window.popBook?.exploring ||
    busy ||
    gesture ||
    e.button !== 0 ||
    e.target.closest("button")
  )
    return;
  gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, dir: 0, p: 0 };
  space.setPointerCapture(e.pointerId);
};
space.onpointermove = (e) => {
  if (!gesture) {
    if (!busy && e.pointerType === "mouse" && !reduced.matches) {
      const b = space.getBoundingClientRect();
      $("book").style.setProperty(
        "--tilt",
        ((e.clientX - b.left) / b.width) * 7 - 3.5 + "deg",
      );
    }
    return;
  }
  if (e.pointerId !== gesture.id) return;
  const dx = e.clientX - gesture.x,
    dy = e.clientY - gesture.y;
  if (!gesture.dir) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
    const dir = dx < 0 ? 1 : -1;
    if (!scenes[index + dir]) return;
    gesture.dir = dir;
    if (!reduced.matches) prepare(dir);
  }
  gesture.p = Math.min(
    window.popBook ? 0.998 : 0.48,
    Math.max(
      0,
      (-dx * gesture.dir) / (space.clientWidth * (window.popBook ? 0.55 : 0.8)),
    ),
  );
  if (!reduced.matches) dragVisual(gesture.dir, gesture.p);
};
function release(e, cancel) {
  if (!gesture || gesture.id !== e.pointerId) return;
  const { dir, p } = gesture;
  gesture = null;
  if (dir) finishTurn(index + dir, dir, p, true, !cancel && p > 0.075);
}
space.onpointerup = (e) => release(e, false);
space.onpointercancel = (e) => release(e, true);
space.onpointerleave = () => {
  if (!gesture) $("book").style.setProperty("--tilt", "0deg");
};
window.addEventListener("hashchange", () => {
  if (!busy) {
    reset();
    render(readHash());
  }
});
document.querySelector(".brand").onclick = (e) => {
  e.preventDefault();
  go(0);
};
render(index);
