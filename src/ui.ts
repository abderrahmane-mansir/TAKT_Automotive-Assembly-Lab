import { operation } from "./production";
import { intervals, stageAt } from "./structurePlan";
import { windows } from "./flow";
import { Cycle } from "./simulation";
import { Director } from "./director";
import { colors } from "./vehicle";
export const $ = <E extends HTMLElement = HTMLElement>(q: string) =>
  document.querySelector<E>(q)!;
const paths = {
  settings: "M3 6h6m4 0h8M3 18h12m4 0h2M11 4v4m6 8v4M3 12h2m4 0h12M7 10v4",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  prev: "M6 5v14m13-14L9 12l10 7z",
  next: "M18 5v14M5 5l10 7-10 7z",
  tour: "M3 6h12v12H3zM15 10l6-4v12l-6-4",
  pause: "M9 5v14m6-14v14",
  play: "M6 4l13 8-13 8z",
};
function icon(id: string, path: string) {
  const b = $("#" + id);
  b.setAttribute("aria-label", b.title);
  b.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    path +
    '"/></svg>';
}
export function interfaceFor(c: Cycle, d: Director, canvas: HTMLCanvasElement) {
  for (const [id, path] of Object.entries(paths))
    if (id !== "pause") icon(id, path);
  const tools = $("#tools"),
    range = $<HTMLInputElement>("input"),
    main = $("main"),
    paint = $<HTMLSelectElement>("#paint"),
    quality = $<HTMLSelectElement>("#quality");
  const structural = c.structural;
  range.max = String(c.end);
  range.parentElement!.querySelectorAll("time")[1].textContent = structural
    ? "03:12"
    : "01:36";
  const selector = $<HTMLSelectElement>("#department");
  selector.value = structural ? "body" : "assembly";
  selector.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set("department", selector.value);
    location.assign(url);
  };
  const views = $<HTMLSelectElement>("#views");
  views.parentElement!.hidden = !structural;
  if (structural) {
    $("#follow").textContent = "Follow body (V)";
    $("#explore").title = "Equipped reference vehicle (E)";
    views.onchange = () => {
      const n = +views.value;
      d.focus([0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4][n]);
      d.preset = n === 10 ? 11 : n;
      c.loop = 0;
      c.seek(
        [
          59, 3, 7, 30, 43, 54, 57, 62, 75, 92, 23, 103, 127, 148, 160, 174,
          192,
        ][n],
      );
      views.value = "";
      tools.hidden = true;
    };
  }
  const names = structural
    ? ["Overview", "Press", "Frame", "Roof", "Fit"]
    : ["Overview", "Body Shop", "Doors", "Wheels", "Inspection"];
  const nav = names.map((name, i) => {
    const b = document.createElement("button");
    b.innerHTML = (i ? "<span>0" + i + "</span>" : "") + name;
    b.onclick = () => {
      c.loop = 0;
      if (structural && c.time > 96 && i) c.seek(intervals[i][0]);
      d.focus(i);
    };
    $("nav").append(b);
    return b;
  });
  const menu = (show = false) => {
    tools.hidden = !show;
    $("#settings").setAttribute("aria-expanded", String(show));
  };
  const toggle = () => {
    menu();
    main.hidden = !main.hidden;
  };
  $("#settings").onclick = () => menu(!!tools.hidden);
  $("#hide").onclick = toggle;
  canvas.addEventListener("dblclick", () => {
    if (main.hidden) toggle();
  });
  canvas.addEventListener("pointerdown", () => menu());
  $("#full").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };
  $("#reset").onclick = () => {
    d.focus(d.station);
    menu();
  };
  const rate = (v: number) => {
    c.speed = v;
    $("#speed").textContent = v + "\u00d7";
  };
  $("#follow").onclick = () => {
    c.loop = 0;
    d.preset = 0;
    d.mode = "Follow";
    rate(1);
    menu();
  };
  $("#loop").onclick = () => {
    if (c.phase !== "normal") return;
    c.loop = d.station || 1;
    d.focus(c.loop);
    c.seek((structural ? intervals : windows)[c.loop][0]);
    c.running = true;
    menu();
  };
  $("#tour").onclick = () => {
    c.loop = 0;
    rate(d.mode === "Tour" ? 1 : 2);
    if (d.mode === "Tour") d.focus(d.station);
    else {
      d.mode = "Tour";
      if (!c.locked) c.running = true;
    }
  };
  $("#prev").onclick = () => nav[(d.station + 4) % 5].click();
  $("#next").onclick = () => nav[(d.station + 1) % 5].click();
  $("#play").onclick = () => {
    if (structural && c.time >= c.end) c.time = 0;
    if (c.phase !== "held") c.running = !c.running;
  };
  $("#speed").onclick = () => {
    c.speed = c.speed === 4 ? 0.25 : c.speed * 2;
    $("#speed").textContent = c.speed + "×";
  };
  range.oninput = () => {
    c.loop = 0;
    c.seek(+range.value);
    if (structural && d.mode !== "Orbit") {
      d.preset = 0;
      d.mode = "Tour";
    }
  };
  $("#fault").onclick = () => {
    c.inject();
    d.focus(4);
    menu();
  };
  $("#repair").onclick = () => c.repair();
  $("#csv").onclick = () => {
    const a = document.createElement("a");
    a.download = "TAKT-simulation.csv";
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(c.csv());
    a.click();
  };
  quality.value = localStorage.getItem("quality") === "high" ? "high" : "low";
  quality.title = "Reloads the scene and clears session data";
  quality.onchange = () => {
    localStorage.setItem("quality", quality.value);
    location.reload();
  };
  window.addEventListener("keydown", (e) => {
    if (document.body.classList.contains("inspecting")) return;
    if (e.key === "Escape") {
      menu();
      main.hidden = false;
      return;
    }
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      (e.key === " " && e.target instanceof HTMLButtonElement)
    )
      return;
    const key = e.key.toLowerCase(),
      id = (
        {
          " ": "play",
          v: "follow",
          l: "loop",
          h: "hide",
          c: "tour",
          r: "reset",
          f: "full",
        } as Record<string, string>
      )[key];
    if (id) {
      e.preventDefault();
      $("#" + id).click();
    }
    if (/^[0-4]$/.test(key)) {
      c.loop = 0;
      d.focus(+key);
    }
  });
  let shownTime = -1,
    shownSecond = -1,
    shownStation = -1;
  let last = "",
    station = -1;
  return {
    color: () => colors[paint.value as keyof typeof colors],
    update() {
      if (shownTime !== c.time) {
        shownTime = c.time;
        range.value = String(c.time);
        range.style.setProperty("--t", (c.time / c.end) * 100 + "%");
        $("time").textContent =
          String(Math.floor(c.time / 60)).padStart(2, "0") +
          ":" +
          String(Math.floor(c.time % 60)).padStart(2, "0");
      }
      if (station !== d.station) {
        station = d.station;
        nav.forEach((b, i) => {
          b.classList.toggle("on", i === station);
          b.setAttribute("aria-pressed", String(i === station));
        });
        $("#tag").textContent = station
          ? "0" + station + " / 04"
          : "Plant 01 / Cutaway";
        $("h1").textContent = [
          "Factory overview",
          "Body shop",
          "Door handling",
          "Final assembly",
          "Quality control",
        ][station];
        $("#note").textContent = [
          "Automotive Assembly Intelligence.",
          "Equipped vehicle transfer",
          "Finish and hinge alignment",
          "Assisted wheel installation",
          "Panel gap and hood check",
        ][station];
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          $("section").animate([{ opacity: 0.4 }, { opacity: 1 }], {
            duration: 230,
          });
      }
      if (
        structural &&
        (shownSecond !== Math.floor(c.time) || shownStation !== station)
      ) {
        shownSecond = Math.floor(c.time);
        shownStation = station;
        $("h1").textContent = [
          "Body in white",
          "Stamping",
          "Body framing",
          "Roof joining",
          "Closure fit",
        ][station];
        if (c.time > 96) $("h1").textContent = operation(c.time);
        $("#note").textContent =
          c.time > 96 ? "TAKT-V00001" : stageAt(c.time).replaceAll("_", " ");
        $("#count").textContent = "Full production cycle";
      }
      const state = [c.phase, c.running, c.unit, c.loop, d.mode].join();
      if (last === state) return;
      last = state;
      $("#play").title = c.running ? "Pause (Space)" : "Play (Space)";
      icon("play", c.running ? paths.pause : paths.play);
      $("#mode").textContent = c.loop
        ? "Replay " + c.loop
        : d.mode === "Tour"
          ? "Cinematic"
          : d.mode;
      $("#tour").classList.toggle("on", d.mode === "Tour");
      $("#stats").textContent =
        c.phase === "held"
          ? "Hold"
          : !c.running
            ? "Paused"
            : c.phase === "repair"
              ? "Retesting"
              : c.phase === "armed"
                ? "Armed"
                : "Running";
      $("#stats").classList.toggle("warn", !c.running || c.phase === "armed");
      if (!structural)
        $("#count").textContent = c.unit - 1 + " released · session only";
      $("#hold").hidden = c.phase !== "held";
      if (c.phase === "held") main.hidden = false;
      $<HTMLButtonElement>("#play").disabled = c.phase === "held";
      $<HTMLButtonElement>("#fault").disabled = c.phase !== "normal";
      range.disabled = c.locked;
    },
  };
}
