// Sentence boundaries measured from the local narration master, in seconds.
const firstReading = (() => {
  const starts = [0, .96, 5.58, 9.12, 11.4, 13.82, 16.24, 19.04, 21.36, 23.24, 27.70, 34.50, 36.48, 39.38];
  const dialogue = [
    { from: 27.70, to: 29.58, speaker: "Drake", words: "“Thank you, Worm,”" },
    { from: 42.45, to: Infinity, speaker: "Worm · In Drake’s mind", words: "You are welcome." },
  ];
  const sentences = manuscript[0].replace(/\s+/g, " ").split(/(?<=[.!?])\s+/);
  const player = document.getElementById("openingAudio");
  const button = document.getElementById("listen");
  const label = document.getElementById("listenLabel");
  const clock = document.getElementById("listenTime");
  let active = false, lastCue = -1;
  function sync() {
    if (!active) return;
    const t = player.currentTime;
    const cue = starts.findLastIndex(s => s <= t);
    const line = dialogue.find(role => t >= role.from && t < role.to);
    const label = line?.speaker ?? "Narrator";
    const key = cue + label;
    if (key !== lastCue) {
      document.getElementById("locationName").textContent = label;
      document.getElementById("narration").textContent = line?.words ?? sentences[cue]
        .replace(/^“Thank you, Worm,” /, "").replace(/: You are welcome\.$/, ":");
      lastCue = key;
    }
    clock.textContent = "0:" + String(Math.floor(t)).padStart(2, "0");
    button.style.setProperty("--read", (100 * t / (player.duration || 42)) + "%");
  }
  function display() {
    label.textContent = !active ? "Listen to the story" : player.paused ? "Resume story" : "Pause story";
    button.dataset.playing = String(!player.paused);
  }
  function reset() {
    if (active) document.getElementById("locationName").textContent = scenes[0].place;
    active = false;
    player.pause();
    if (player.readyState) player.currentTime = 0;
    lastCue = -1;
    clock.textContent = "";
    button.style.setProperty("--read", "0%");
    display();
  }
  async function toggle() {
    if (!player.paused) { player.pause(); return; }
    if (!active) {
      player.muted = false;
      window.popBook?.show(0);
    }
    active = true;
    sync();
    try { await player.play(); }
    catch (error) {
      if (error.name === "AbortError") return;
      reset();
      document.getElementById("status").textContent = "Narration could not play. Tap Listen to try again.";
    }
  }
  player.addEventListener("timeupdate", sync);
  player.addEventListener("seeked", sync);
  player.addEventListener("pause", display);
  player.addEventListener("play", display);
  player.addEventListener("ended", () => { reset(); if (index === 0) go(1); });
  button.onclick = toggle;
  return { toggle, reset, pause() { player.pause(); }, get time() { return active ? player.currentTime : null; } };
})();
