/* Attendance Bunker — vanilla JS, no dependencies, no network calls. */
(() => {
  "use strict";

  const KEY = "attendance-bunker-v1";
  const $ = (id) => document.getElementById(id);

  let state = load();

  /* ---------------- storage ---------------- */

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { target: 75, subjects: [] };
      const data = JSON.parse(raw);
      return {
        target: clampTarget(Number(data.target) || 75),
        subjects: Array.isArray(data.subjects)
          ? data.subjects.map(normalise).filter(Boolean)
          : [],
      };
    } catch {
      return { target: 75, subjects: [] };
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* private mode or quota: the app still works for this session */
    }
  }

  function normalise(s) {
    if (!s || typeof s !== "object") return null;
    const held = Math.max(0, Math.floor(Number(s.held) || 0));
    const attended = Math.min(held, Math.max(0, Math.floor(Number(s.attended) || 0)));
    return {
      id: String(s.id || uid()),
      name: String(s.name || "Untitled subject").slice(0, 40),
      held,
      attended,
      history: Array.isArray(s.history) ? s.history.slice(-25) : [],
    };
  }

  function uid() {
    return Math.random().toString(36).slice(2, 9);
  }

  function clampTarget(n) {
    if (!Number.isFinite(n)) return 75;
    return Math.min(100, Math.max(1, Math.round(n)));
  }

  /* ---------------- the maths ---------------- */

  // t is a fraction (0.75), a = attended, h = held
  function analyse(a, h, t) {
    const pct = h > 0 ? a / h : null;
    let skips = 0;
    if (t > 0) skips = Math.max(0, Math.floor(a / t - h + 1e-9));
    let recovery = 0;
    if (t < 1) recovery = Math.max(0, Math.ceil((t * h - a) / (1 - t) - 1e-9));
    else if (pct !== null && pct < 1) recovery = 0; // 100% target: no finite fix
    let status = "none";
    if (pct !== null) {
      if (pct >= t + 0.05) status = "safe";
      else if (pct >= t) status = "edge";
      else status = "risk";
    }
    return { pct, skips, recovery, status };
  }

  const pctText = (p) => (p === null ? "—" : (p * 100).toFixed(1) + "%");

  /* ---------------- rendering ---------------- */

  function render() {
    const t = state.target / 100;
    const list = $("list");
    list.textContent = "";

    state.subjects.forEach((s) => {
      list.appendChild(card(s, t));
    });

    $("empty").classList.toggle("show", state.subjects.length === 0);
    renderSummary(t);
    $("target").value = state.target;
    save();
  }

  function renderSummary(t) {
    const totalHeld = state.subjects.reduce((n, s) => n + s.held, 0);
    const totalAtt = state.subjects.reduce((n, s) => n + s.attended, 0);
    const overall = totalHeld > 0 ? totalAtt / totalHeld : null;

    const skips = state.subjects.reduce((n, s) => {
      const a = analyse(s.attended, s.held, t);
      return n + (a.status === "risk" ? 0 : a.skips);
    }, 0);

    const risk = state.subjects.filter(
      (s) => analyse(s.attended, s.held, t).status === "risk"
    ).length;

    $("sum-overall").textContent = pctText(overall);
    $("sum-held").textContent = String(totalHeld);
    $("sum-skips").textContent = String(skips);
    $("sum-risk").textContent = String(risk);
    $("sum-overall").classList.toggle("is-risk", overall !== null && overall < t);
    $("sum-risk").classList.toggle("is-risk", risk > 0);
  }

  function card(s, t) {
    const a = analyse(s.attended, s.held, t);
    const el = document.createElement("article");
    el.className =
      "card" +
      (a.status === "risk" ? " card--risk" : a.status === "safe" ? " card--safe" : "");

    // top row
    const top = document.createElement("div");
    top.className = "card__top";

    const h3 = document.createElement("h3");
    const nameInput = document.createElement("input");
    nameInput.value = s.name;
    nameInput.maxLength = 40;
    nameInput.setAttribute("aria-label", "Subject name");
    nameInput.addEventListener("change", () => {
      s.name = nameInput.value.trim().slice(0, 40) || "Untitled subject";
      nameInput.value = s.name;
      render();
    });
    h3.appendChild(nameInput);

    const pct = document.createElement("div");
    pct.className = "card__pct";
    pct.textContent = pctText(a.pct);
    top.append(h3, pct);

    // bar
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.setAttribute("role", "img");
    bar.setAttribute(
      "aria-label",
      `${s.name}: ${pctText(a.pct)} attendance, target ${state.target}%`
    );
    const fill = document.createElement("div");
    fill.className = "bar__fill";
    fill.style.width = Math.min(100, Math.max(0, (a.pct ?? 0) * 100)) + "%";
    const markEl = document.createElement("div");
    markEl.className = "bar__mark";
    markEl.style.left = `calc(${state.target}% - 1.5px)`;
    markEl.dataset.label = state.target + "%";
    bar.append(fill, markEl);

    // meta
    const meta = document.createElement("div");
    meta.className = "card__meta";
    meta.append(
      span("held", s.held),
      span("attended", s.attended),
      span("missed", Math.max(0, s.held - s.attended))
    );

    // verdict
    const verdict = document.createElement("p");
    verdict.className = "verdict";
    if (a.status === "none") {
      verdict.append("No classes logged yet. Mark a class present or absent to start.");
    } else if (a.status === "risk") {
      const b = document.createElement("b");
      b.textContent = a.recovery === 1 ? "1 class" : `${a.recovery} classes`;
      verdict.append("Below target. Attend ", b, " back to back to get back to " + state.target + "%.");
    } else if (a.skips === 0) {
      verdict.append("On the line. The next absence drops you under ", state.target, "%.");
    } else {
      const b = document.createElement("b");
      b.textContent = a.skips === 1 ? "1 class" : `${a.skips} classes`;
      verdict.append("Bunker holds. You can still skip ", b, " and stay at or above " + state.target + "%.");
    }

    // actions
    const acts = document.createElement("div");
    acts.className = "card__acts";
    acts.append(
      button("Present +1", () => mark(s, true)),
      button("Absent +1", () => mark(s, false)),
      button("Undo", () => undo(s), "ghost", s.history.length === 0),
      spacer(),
      button("Delete", () => remove(s), "del")
    );

    el.append(top, bar, meta, verdict, acts);
    return el;
  }

  function span(label, value) {
    const s = document.createElement("span");
    s.append(label + " ");
    const b = document.createElement("b");
    b.textContent = String(value);
    s.appendChild(b);
    return s;
  }

  function spacer() {
    const d = document.createElement("div");
    d.className = "spacer";
    return d;
  }

  function button(label, onClick, cls, disabled) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    if (cls) b.className = cls;
    if (disabled) b.disabled = true;
    b.addEventListener("click", onClick);
    return b;
  }

  /* ---------------- mutations ---------------- */

  function mark(s, present) {
    s.history.push({ held: s.held, attended: s.attended });
    if (s.history.length > 25) s.history.shift();
    s.held += 1;
    if (present) s.attended += 1;
    render();
  }

  function undo(s) {
    const prev = s.history.pop();
    if (!prev) return;
    s.held = prev.held;
    s.attended = prev.attended;
    render();
  }

  function remove(s) {
    if (!confirm(`Delete ${s.name}? This cannot be undone.`)) return;
    state.subjects = state.subjects.filter((x) => x.id !== s.id);
    render();
  }

  /* ---------------- wiring ---------------- */

  $("add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("new-name").value.trim();
    if (!name) return;
    const heldRaw = $("new-held").value;
    const attRaw = $("new-attended").value;
    const held = heldRaw === "" ? 0 : Math.max(0, Math.floor(Number(heldRaw)));
    const attended = Math.min(
      held,
      attRaw === "" ? held : Math.max(0, Math.floor(Number(attRaw)))
    );
    state.subjects.push({
      id: uid(),
      name: name.slice(0, 40),
      held,
      attended,
      history: [],
    });
    $("new-name").value = "";
    $("new-held").value = "";
    $("new-attended").value = "";
    $("new-name").focus();
    render();
  });

  $("target").addEventListener("change", () => {
    state.target = clampTarget(Number($("target").value));
    render();
  });

  $("btn-reset").addEventListener("click", () => {
    if (!confirm("Delete every subject and start over?")) return;
    state = { target: 75, subjects: [] };
    render();
  });

  $("btn-demo").addEventListener("click", () => {
    state = { target: state.target, subjects: demo() };
    render();
  });

  $("btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "attendance-bunker.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $("btn-import").addEventListener("click", () => $("file-input").click());

  $("file-input").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const subjects = Array.isArray(data.subjects)
        ? data.subjects.map(normalise).filter(Boolean)
        : [];
      if (!subjects.length) throw new Error("no subjects");
      state = { target: clampTarget(Number(data.target) || 75), subjects };
      render();
    } catch {
      alert("That file did not look like an Attendance Bunker export.");
    } finally {
      e.target.value = "";
    }
  });

  function demo() {
    const rows = [
      ["Discrete Mathematics", 30, 26],
      ["Data Structures", 28, 19],
      ["Linear Algebra", 24, 18],
      ["Object Oriented Programming", 32, 25],
      ["Technical Writing", 16, 9],
    ];
    return rows.map(([name, held, attended]) => ({
      id: uid(),
      name,
      held,
      attended,
      history: [],
    }));
  }

  render();
})();
