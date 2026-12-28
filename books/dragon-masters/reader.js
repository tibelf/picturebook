const illustration = (name) =>
  window.embeddedArt?.[name] ?? "assets/" + name + ".webp";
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
  firstReading.reset();
  $("listen").hidden = n !== 0;
  index = n;
  window.popBook?.show(n);
  const s = scenes[n],
    chapter = Math.floor(n / 4);
  const [caption, cue] = readings[n];
  $("chapterLabel").textContent =
    (chapter ? "Chapter II" : "Chapter I") + "  /  " + chapters[chapter];
  $("sceneTitle").textContent = s.title;
  $("locationName").textContent = s.place;
  $("narration").textContent = caption;
  $("playScene").textContent = cue;
  $("scrub").value = n;
  $("scrub").setAttribute(
    "aria-valuetext",
    "Spread " + (n + 1) + " of " + scenes.length,
  );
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
  $("sceneImg").style.backgroundImage = 'url("' + illustration(s.set) + '")';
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
      img.src = illustration(name);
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
  if (progress > 0 && index === 0) firstReading.pause();
  if (window.popBook) {
    document.body.classList.toggle("in-turn", progress > 0);
    $("turnLabel").textContent =
      pad(index + 1) +
      " → " +
      pad(target + 1) +
      " · " +
      Math.round(progress * 100) +
      "%";
    $("scrub").value = index + (target - index) * progress;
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
  firstReading.pause();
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
  document.body.classList.remove("in-turn");
  $("turnLabel").textContent = "Turn paper · Rotate table";
  $("scrub").value = index;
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
  firstReading.pause();
  const s = scenes[index],
    body = $("modalBody"),
    d = $("dialog");
  body.replaceChildren();
  document.querySelector(".modal-label").textContent = {
    eye: "THE DRAGON ISLANDS",
    toc: "CONTENTS",
    original: "ORIGINAL MANUSCRIPT",
    passage: chapters[Math.floor(index / 4)],
    detail: "FIELD NOTES",
  }[which];
  $("modalTitle").textContent = {
    eye: "Can you find the dragon’s eye?",
    toc: "Contents",
    original: s.title,
    passage: s.title,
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
  if (which === "eye") {
    const template = $("islands");
    body.append(template.content.cloneNode(true));
    const reveal = () => {
      d.close();
      window.popBook?.revealEye();
    };
    $("eyeTarget").onclick = reveal;
    $("helpJean").onclick = reveal;
    $("inkMap").onclick = (e) => {
      if (e.target === $("eyeTarget")) return;
      $("eyeHint").textContent =
        "Look for a pale dot on the island shaped like a head.";
      $("inkMap").classList.add("hint");
    };
  }
  if (which === "passage") {
    body.className = "original";
    for (const line of [...s.text, s.quote]) {
      const p = document.createElement("p");
      p.textContent = line;
      body.append(p);
    }
    const original = document.createElement("button");
    original.className = "originalLink";
    original.textContent = "Read original manuscript →";
    original.onclick = () => openPanel("original");
    body.append(original);
  }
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
      "Jean",
      "binding-spell",
      "Rori",
      "map",
      "book",
      "map",
    ];
    const pic = new Image();
    pic.alt = s.note;
    pic.src = illustration(notes[index]);
    body.append(pic);
    const p = document.createElement("p");
    p.textContent = s.detail;
    body.append(p);
    if (index === 7 && window.popBook) {
      const button = document.createElement("button");
      button.className = "originalLink";
      button.textContent = "Study the map →";
      button.onclick = () => openPanel("eye");
      body.append(button);
    }
  }
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
$("passageBtn").onclick = () => openPanel("passage");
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
function bookIsAudible() {
  const voice = $("openingAudio");
  return soundOn || (!voice.paused && !voice.muted);
}
function soundControl() {
  const on = bookIsAudible();
  $("sound").innerHTML = icon(on ? "sound" : "mute");
  $("sound").setAttribute("aria-pressed", String(on));
  $("sound").title = on ? "Mute the book" : "Enable book sound";
  $("sound").setAttribute("aria-label", $("sound").title);
}
for (const event of ["play", "pause", "volumechange", "ended"])
  $("openingAudio").addEventListener(event, soundControl);
$("sound").onclick = async () => {
  soundOn = !bookIsAudible();
  $("openingAudio").muted = !soundOn;
  soundControl();
  if (soundOn) {
    try {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      await audioContext.resume();
      paperSound();
    } catch {
      $("status").textContent = "Page-turn sound is unavailable in this browser.";
    }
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
  if (
    e.target === $("scrub") ||
    $("dialog").open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey
  )
    return;
  if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    if (e.key === "Home") go(0);
    else if (e.key === "End") go(7);
    else go(index + (e.key === "ArrowRight" ? 1 : -1));
  }
});
const space = $("bookSpace");
// The first contact selects the table, the paper, or the moving part.
// Capture it until release so crossing a character never changes the gesture.
const fingers = new Map();
const gap = () => {
  const [a, b] = fingers.values();
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
};
space.onpointerdown = (e) => {
  if (busy || gesture?.rail || e.button !== 0 || e.target.closest("button"))
    return;
  const book = window.popBook;
  if (gesture && (!book || e.pointerType !== "touch" || fingers.size !== 1))
    return;
  space.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture) {
    if (gesture.dir) reset();
    else if (gesture.dragged) book.pull(gesture.hit, 0, "cancel");
    gesture = { pinch: gap() };
    return;
  }
  const hit =
    book && e.shiftKey
      ? { kind: "table" }
      : (book?.hit(e) ?? { kind: "paper" });
  gesture = {
    hit,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    time: e.timeStamp,
    dir: 0,
    p: 0,
  };
  if (book) $("world").style.cursor = "grabbing";
};
space.onpointermove = (e) => {
  const book = window.popBook;
  if (!gesture) {
    if (busy || e.pointerType !== "mouse") return;
    if (book) {
      const hit = book.hit(e);
      $("world").style.cursor =
        hit.kind === "table"
          ? "all-scroll"
          : hit.drag
            ? "grab"
            : hit.actor
              ? "pointer"
              : "ew-resize";
      book.attend(hit.actor, e);
    } else if (!reduced.matches) {
      const b = space.getBoundingClientRect();
      $("book").style.setProperty(
        "--tilt",
        ((e.clientX - b.left) / b.width) * 7 - 3.5 + "deg",
      );
    }
    return;
  }
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture.pinch) {
    if (fingers.size === 2) {
      const dist = gap();
      book?.orient(0, 0, gesture.pinch / dist);
      gesture.pinch = dist;
    }
    return;
  }
  if (gesture.id !== e.pointerId) return;
  const dx = e.clientX - gesture.x,
    dy = e.clientY - gesture.y;
  if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
  gesture.moved = true;
  const hit = gesture.hit;
  if (hit.kind === "table") {
    book?.orient(e.clientX - gesture.lastX, e.clientY - gesture.lastY);
    gesture.lastX = e.clientX;
    gesture.lastY = e.clientY;
    return;
  }
  if (hit.drag) {
    book?.pull(
      hit,
      { dx, dy, x: e.clientX, y: e.clientY },
      gesture.dragged ? "move" : "start",
    );
    gesture.dragged = true;
    return;
  }
  if (!gesture.dir) {
    if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
    const dir = dx < 0 ? 1 : -1;
    if (!scenes[index + dir]) return;
    gesture.dir = dir;
    if (!reduced.matches) prepare(dir);
  }
  gesture.p = Math.min(
    book ? 0.998 : 0.48,
    Math.max(
      0,
      (-dx * gesture.dir) / (space.clientWidth * (book ? 0.55 : 0.8)),
    ),
  );
  if (!reduced.matches) dragVisual(gesture.dir, gesture.p);
};
function release(e, cancel) {
  fingers.delete(e.pointerId);
  if (!gesture || gesture.rail) return;
  if (gesture.pinch) {
    if (!fingers.size) gesture = null;
    return;
  }
  if (gesture.id !== e.pointerId) return;
  const { hit, dir, p, time, dragged, moved } = gesture;
  gesture = null;
  $("world").style.cursor = "grab";
  if (dragged) window.popBook?.pull(hit, 0, cancel ? "cancel" : "finish");
  else if (dir)
    finishTurn(
      index + dir,
      dir,
      p,
      true,
      !cancel && (p > 0.32 || (e.timeStamp - time < 270 && p > 0.09)),
    );
  else if (!moved && !cancel && hit.actor) window.popBook?.tap(hit.actor, hit);
}
space.onpointerup = (e) => release(e, false);
space.onpointercancel = (e) => release(e, true);
space.onlostpointercapture = (e) => {
  if (fingers.has(e.pointerId)) release(e, true);
};
space.onpointerleave = () => {
  if (!gesture) {
    $("book").style.setProperty("--tilt", "0deg");
    window.popBook?.attend(null);
  }
};
window.addEventListener("hashchange", () => {
  if (!busy) {
    $("dialog").close();
    reset();
    render(readHash());
  }
});
document.querySelector(".brand").onclick = (e) => {
  e.preventDefault();
  go(0);
};
render(index);

// The continuous rail uses the same two-sided leaf rig as a direct drag.
const rail = $("scrub");
rail.oninput = () => {
  if (busy || (gesture && !gesture.rail)) {
    rail.value = index;
    return;
  }
  const value = Number(rail.value);
  const from = Math.floor(value),
    p = value - from;
  gesture = { rail: true, p };
  if (index !== from) render(from);
  if (!reduced.matches && p) dragVisual(1, p);
  else {
    window.popBook?.show(from);
    rail.value = value;
    document.body.classList.remove("in-turn");
  }
};
rail.onchange = () => {
  if (!gesture?.rail) return;
  const { p } = gesture;
  gesture = null;
  if (!p || reduced.matches) {
    commit(index + Math.round(p));
    reset();
  } else {
    if (p < 0.5) commit(index);
    finishTurn(index + 1, 1, p, true, p >= 0.5);
  }
};
rail.onkeydown = (event) => {
  const target = {
    ArrowLeft: index - 1,
    ArrowDown: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index + 1,
    Home: 0,
    End: scenes.length - 1,
  }[event.key];
  if (target !== undefined) {
    event.preventDefault();
    go(target);
  }
};
setTimeout(() => document.body.classList.remove("preparing"), 8000);
