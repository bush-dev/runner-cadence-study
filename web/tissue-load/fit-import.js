/**
 * Client-side .fit import UI. Files are decoded in a Web Worker (Garmin FIT SDK)
 * and never uploaded. State is kept as compact numbers only (no file names, no GPS).
 */
import {
  MAX_FIT_FILES,
  JUMP_TIP_MAX_AGE_DAYS,
  easyBaseline,
  evaluateJump,
  fromStoredRun,
  jumpFromTarget,
  mergeCloseSessions,
  selectModelRuns,
  toModelRun,
  toStoredRun,
} from "./fit-analysis.js?v=20261126a";
import { renderCiteLinks } from "./citations.js?v=20261126a";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const $ = (id) => document.getElementById(id);

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const plBiegi = (n) => (n === 1 ? "bieg" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "biegi" : "biegów");
const fmtKm = (m) => (m / 1000).toFixed(1).replace(".", ",");

function fmtPace(min) {
  let m = Math.floor(min);
  let s = Math.round((min - m) * 60);
  if (s === 60) {
    m += 1;
    s = 0;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function fmtDuration(sec) {
  const total = Math.round(sec / 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

function fmtDate(ms) {
  if (ms == null) return "bez daty";
  return new Date(ms).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

/** Worker client with a main-thread fallback when module workers are unavailable. */
function createDecoder() {
  let worker = null;
  let failed = false;
  const pending = new Map();
  let seq = 0;

  const start = () => {
    if (worker || failed) return;
    try {
      worker = new Worker(new URL("./fit-worker.js?v=20261126a", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (ev) => {
        const { id, ...rest } = ev.data;
        pending.get(id)?.resolve(rest);
        pending.delete(id);
      };
      worker.onerror = () => {
        failed = true;
        worker = null;
        for (const [, p] of pending) p.reject(new Error("worker"));
        pending.clear();
      };
    } catch {
      failed = true;
      worker = null;
    }
  };

  const viaMainThread = async (buffer, name) => {
    const mod = await import("./fit-worker.js?v=20261126a");
    return mod.decodeFitBuffer(buffer, name);
  };

  return {
    async decode(buffer, name) {
      start();
      if (worker) {
        const id = ++seq;
        try {
          return await new Promise((resolve, reject) => {
            pending.set(id, { resolve, reject });
            worker.postMessage({ id, name, buffer }, [buffer]);
          });
        } catch {
          /* fall through to main thread */
        }
      }
      return viaMainThread(buffer, name);
    },
  };
}

async function readFileBuffer(file) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".gz")) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("Ta przeglądarka nie rozpakuje .gz. Rozpakuj plik i wrzuć .fit.");
    }
    const stream = file.stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).arrayBuffer();
  }
  return file.arrayBuffer();
}

/**
 * @param {{
 *   getPrefCad: () => number,
 *   onApply: (payload: { easyPace: number|null, prefCad: number|null, runs: object[] }) => void,
 *   onChange: () => void,
 * }} hooks
 */
export function initFitImport(hooks) {
  const root = $("fitImport");
  if (!root) return null;
  const decoder = createDecoder();
  const input = $("fitInput");
  const drop = $("fitDrop");
  const result = $("fitResult");

  /** @type {{ runs: object[], baseline: object|null, modelRuns: object[], skipped: object[], note: string }|null} */
  let state = null;
  /** Jump decoded from a shared #tl= link (no runs available). */
  let linkJump = null;

  const analyze = (rawRuns) => {
    const runs = mergeCloseSessions(rawRuns);
    return { runs, baseline: easyBaseline(runs) };
  };

  const currentJumpEval = () => (state ? evaluateJump(state.runs, Date.now()) : null);

  const api = {
    getJump() {
      const ev = currentJumpEval();
      if (ev) return jumpFromTarget(ev.tipTarget);
      return linkJump;
    },
    getStored() {
      return state ? state.runs.map(toStoredRun) : null;
    },
    setLinkJump(jump) {
      linkJump = jump || null;
      if (jump) {
        state = null;
        render();
      }
    },
    restore(stored) {
      const rawRuns = (Array.isArray(stored) ? stored : [])
        .slice(0, MAX_FIT_FILES)
        .map(fromStoredRun)
        .filter(Boolean);
      if (!rawRuns.length) {
        state = null;
        render();
        return;
      }
      linkJump = null;
      const a = analyze(rawRuns);
      state = { ...a, modelRuns: selectModelRuns(a.runs), skipped: [], note: "restored" };
      render();
    },
    clear() {
      state = null;
      linkJump = null;
      render();
    },
  };

  async function handleFiles(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    const skipped = [];
    const accepted = files.slice(0, MAX_FIT_FILES);
    if (files.length > MAX_FIT_FILES) {
      skipped.push({ name: `${files.length - MAX_FIT_FILES} plików ponad limit`, reason: `Maksymalnie ${MAX_FIT_FILES} plików naraz.` });
    }
    setBusy(true, accepted.length);
    const ok = [];
    for (const file of accepted) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".zip")) {
        skipped.push({ name: file.name, reason: "To archiwum ZIP: rozpakuj je i wrzuć plik .fit." });
        continue;
      }
      if (!lower.endsWith(".fit") && !lower.endsWith(".fit.gz")) {
        skipped.push({ name: file.name, reason: "Obsługujemy tylko pliki .fit." });
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        skipped.push({ name: file.name, reason: "Plik jest za duży (ponad 25 MB)." });
        continue;
      }
      try {
        const buffer = await readFileBuffer(file);
        const res = await decoder.decode(buffer, file.name);
        if (res.ok) ok.push(res.run);
        else skipped.push({ name: file.name, reason: res.reason });
      } catch (err) {
        skipped.push({ name: file.name, reason: err?.message || "Nie udało się odczytać pliku." });
      }
    }
    setBusy(false);

    if (!ok.length) {
      state = state ? { ...state, skipped } : null;
      renderResult({ onlySkipped: skipped });
      return;
    }

    linkJump = null;
    const a = analyze(ok);
    const modelRuns = selectModelRuns(a.runs);
    const prefCadRaw = a.baseline?.cadSpm ?? null;
    const prefCad = prefCadRaw != null ? Math.round(Math.min(190, Math.max(150, prefCadRaw))) : null;
    const easyPace =
      a.baseline?.paceMinKm != null
        ? Math.round(Math.min(7, Math.max(4, a.baseline.paceMinKm)) * 20) / 20
        : null;
    const cadRef = prefCad ?? hooks.getPrefCad();
    const cards = modelRuns.map((r) => {
      const m = toModelRun(r, { prefCad: cadRef });
      const title =
        r.startMs != null ? `${fmtDate(r.startMs)} · ${fmtKm(r.distM)} km` : `${fmtKm(r.distM)} km`;
      return { ...m, title: title.slice(0, 48), source: r };
    });
    state = { ...a, modelRuns, skipped, note: "imported" };
    hooks.onApply({ easyPace, prefCad, runs: cards });
    render();
    hooks.onChange();
  }

  function setBusy(busy, n = 0) {
    drop?.classList.toggle("is-busy", busy);
    if (busy && result) {
      result.hidden = false;
      result.innerHTML = `<p class="fit-status">Czytam ${n} ${n === 1 ? "plik" : "pliki"} lokalnie w przeglądarce…</p>`;
    }
  }

  function renderResult({ onlySkipped } = {}) {
    if (!result) return;
    if (!state && !linkJump && !onlySkipped?.length) {
      result.hidden = true;
      result.innerHTML = "";
      return;
    }
    if (!state && onlySkipped?.length) {
      result.hidden = false;
      result.innerHTML = `<p class="fit-status fit-warn">Nie udało się wczytać żadnego biegu.</p>${skippedHtml(onlySkipped)}`;
      return;
    }
    if (!state && linkJump) {
      result.hidden = false;
      result.innerHTML = `<p class="fit-status">Ten link niesie wynik reguły skoku z pliku .fit: ${esc(
        String(linkJump.pct)
      )}% dłuższy bieg niż najdłuższy z poprzednich 30 dni. Wrzuć własne pliki, żeby policzyć to dla siebie.</p>`;
      return;
    }

    const ev = currentJumpEval();
    const map = new Map(ev.assessed.map((a) => [a.run, a]));
    const modelSet = new Set(state.modelRuns);
    const rows = [...state.runs]
      .sort((a, b) => (b.startMs ?? -Infinity) - (a.startMs ?? -Infinity))
      .map((r) => {
        const a = map.get(r);
        let jump = '<span class="fit-muted">brak odniesienia</span>';
        if (a?.flagged) jump = `<strong class="fit-jump-flag">+${a.pct}%</strong>`;
        else if (a?.basis !== "none" && a?.ratio != null) jump = '<span class="fit-ok">w normie</span>';
        return `<tr class="${modelSet.has(r) ? "in-model" : ""}">
          <td>${esc(fmtDate(r.startMs))}</td>
          <td>${fmtKm(r.distM)} km</td>
          <td>${esc(fmtDuration(r.timerSec))}</td>
          <td>${fmtPace(r.paceMinKm)} /km</td>
          <td>${r.ascentM != null ? `${Math.round(r.ascentM)} m` : "–"}</td>
          <td>${r.cadSpm != null ? Math.round(r.cadSpm) : "–"}</td>
          <td>${jump}</td>
        </tr>`;
      })
      .join("");

    const b = state.baseline;
    const baselineLine = b
      ? `Spokojne tempo ustawione na <strong>${fmtPace(b.paceMinKm)} /km</strong> (mediana wolniejszej połowy z ${b.total} ${plBiegi(b.total)}${
          b.cadSpm != null ? `, zwykła kadencja ok. ${Math.round(b.cadSpm)} kroków/min` : ""
        }). Możesz to poprawić suwakiem wyżej.`
      : "Jeden bieg to za mało, żeby wyznaczyć spokojne tempo. Ustaw je ręcznie w kroku 2.";

    const modelLine =
      state.modelRuns.length < state.runs.length
        ? `Do wyniku wzięliśmy ${state.modelRuns.length} ${plBiegi(state.modelRuns.length)} (najdłuższy, ostatni i najszybszy). Pozostałe liczą się w regule skoku.`
        : `Do wyniku wzięliśmy ${state.modelRuns.length} ${plBiegi(state.modelRuns.length)}.`;

    let verdict;
    if (ev.tipTarget) {
      const t = ev.tipTarget;
      verdict = `<div class="fit-verdict is-flag"><strong>Skok długości biegu: +${t.pct}%</strong>
        <p>Bieg z ${esc(fmtDate(t.run.startMs))} (${fmtKm(t.run.distM)} km) jest dłuższy o ${t.pct}% niż najdłuższy ${
          t.basis === "30d" ? "z poprzednich 30 dni" : "z pozostałych biegów w zestawie"
        } (${fmtKm(t.refM)} km). W badaniu Frandsen 2025 takie pojedyncze sesje częściej poprzedzały uraz przeciążeniowy. Dodaliśmy to do wskazówek niżej.</p></div>`;
    } else if (ev.flagged.length) {
      verdict = `<div class="fit-verdict"><strong>Skok był, ale dawno</strong>
        <p>Dłuższy o ponad 10% bieg jest starszy niż ${JUMP_TIP_MAX_AGE_DAYS} dni, więc nie dodajemy go do wskazówek na jutro.</p></div>`;
    } else if (ev.assessable > 0) {
      verdict = `<div class="fit-verdict is-ok"><strong>Bez skoku</strong>
        <p>Żaden bieg nie przekracza o więcej niż 10% najdłuższego biegu z poprzednich 30 dni w tym zestawie.</p></div>`;
    } else {
      verdict = `<div class="fit-verdict"><strong>Za mało do porównania</strong>
        <p>Do reguły skoku potrzebne są co najmniej 2 biegi z datą, w odstępie do 30 dni.</p></div>`;
    }

    result.hidden = false;
    result.innerHTML = `
      <p class="fit-status">Wczytano ${state.runs.length} ${plBiegi(state.runs.length)}. Pliki zostały w Twojej przeglądarce.</p>
      <div class="fit-table-wrap">
        <table class="fit-table">
          <thead><tr><th>Data</th><th>Dystans</th><th>Czas</th><th>Tempo</th><th>Przewyż.</th><th>Kroki/min</th><th>Skok</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="fit-note">${baselineLine}</p>
      <p class="fit-note">${modelLine} Nachylenie to średni spadek lub wzrost od startu do mety, więc pętla liczy się jako płaska.</p>
      ${verdict}
      <p class="fit-rule"><strong>Jak liczymy skok:</strong> porównujemy dystans każdego biegu z najdłuższym biegiem z poprzednich 30 dni w wrzuconym zestawie. Powyżej +10% to skok. Gdy plik nie ma daty, porównujemy z najdłuższym z pozostałych biegów. Przerwy krótsze niż 15 min liczymy jako jeden bieg. Widzimy tylko biegi, które wrzuciłeś. To sygnał z jednego badania obserwacyjnego, nie diagnoza. Źródło: ${renderCiteLinks(["frandsen2025"])}</p>
      ${state.skipped.length ? skippedHtml(state.skipped) : ""}
      <button type="button" class="recipe-btn recipe-btn-ghost" id="fitClear">Wyczyść import</button>`;
    $("fitClear")?.addEventListener("click", () => {
      api.clear();
      hooks.onChange();
    });
  }

  function skippedHtml(list) {
    return `<ul class="fit-skipped">${list
      .map((s) => `<li><strong>${esc(s.name)}</strong>: ${esc(s.reason)}</li>`)
      .join("")}</ul>`;
  }

  function render() {
    renderResult();
  }

  input?.addEventListener("change", () => {
    handleFiles(input.files);
    input.value = "";
  });
  drop?.addEventListener("click", (ev) => {
    if (ev.target.closest("a, button")) return;
    input?.click();
  });
  drop?.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      input?.click();
    }
  });
  for (const type of ["dragenter", "dragover"]) {
    drop?.addEventListener(type, (ev) => {
      ev.preventDefault();
      drop.classList.add("is-over");
    });
  }
  for (const type of ["dragleave", "drop"]) {
    drop?.addEventListener(type, (ev) => {
      ev.preventDefault();
      drop.classList.remove("is-over");
    });
  }
  drop?.addEventListener("drop", (ev) => {
    handleFiles(ev.dataTransfer?.files || []);
  });

  return api;
}
