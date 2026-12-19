// Plantel: tarjetas de jugador con media y atributos calculados por votos de compañeros.
import { esc, icon, store } from "../util.js";
import { tierOf, DEFAULT_CFG } from "../rating.js";

export const POS = { POR: "Portero", LAT: "Lateral", DFC: "Defensa central", MCD: "Medio defensivo", MCO: "Medio ofensivo", EXT: "Extremo", MC: "Medio centro", MI: "Medio izquierdo", MD: "Medio derecho", DC: "Delantero centro" };
export const ATTRS = [["vel", "VEL", "Velocidad"], ["tir", "TIR", "Tiro"], ["pas", "PAS", "Pase"], ["reg", "REG", "Regate"], ["def", "DEF", "Defensa"], ["fis", "FÍS", "Físico"]];
const LINES = [["todos", "Todos"], ["por", "Porteros"], ["def", "Defensas"], ["med", "Medios"], ["del", "Delanteros"]];
const LINE_OF = { POR: "por", LAT: "def", DFC: "def", MCD: "med", MCO: "med", EXT: "del", MC: "med", MI: "med", MD: "med", DC: "del" };

export function card(p, r, ctx, opts = {}) {
  const R = ctx.ratings[p.id] || {};
  const o = R.media;
  const pos = (p.positions || [])[0] || "";
  const photo = p.photo ? `<img class="fc-ph" src="${esc(ctx.asset(p.photo))}" alt="">` : `<img class="fc-ph ghost" src="${esc(ctx.watermark)}" alt="">`;
  const at = ATTRS.map(([k, l]) => `<i><b>${R.attrs ? R.attrs[k] : "–"}</b>${l}</i>`).join("");
  const tag = opts.tag || "button";
  const trend = R.trend > 0 ? '<span class="fc-tr up" title="En forma">▲</span>' : R.trend < 0 ? '<span class="fc-tr down" title="A la baja">▼</span>' : "";
  return `<${tag} class="fc ${tierOf(o)}${r && r.status === "congelado" ? " off" : ""}"${tag === "button" ? ` type="button" data-p="${esc(p.id)}" aria-label="Ver ficha de ${esc(p.name)}"` : ""}>
    <span class="fc-sh"></span><span class="fc-in">
      <span class="fc-ovr">${o == null ? "–" : o}</span><span class="fc-pos">${esc(pos)}</span>${trend}
      <img class="fc-cr" src="${esc(ctx.crest)}" alt="">${photo}
      ${r && r.number ? `<span class="fc-no">${esc(r.number)}</span>` : ""}
      ${R.mvps ? `<span class="fc-mvp" title="Mejor del partido">★ ${R.mvps}</span>` : ""}
      <span class="fc-nm">${esc(p.name)}</span><span class="fc-at">${at}</span>
    </span></${tag}>`;
}

export function howHtml(ctx) {
  const w = { ...DEFAULT_CFG.weights, ...((ctx.club.rating || {}).weights || {}) };
  const pc = (x) => Math.round(x * 100) + "%";
  return `<details class="how"><summary>Cómo se califica a cada jugador<span class="ar" aria-hidden="true">▶</span></summary><div class="ans">
    <p>Las calificaciones las ponen los compañeros, no el administrador. Nadie se califica a sí mismo y los votos son anónimos.</p>
    <ol>
      <li><b>Atributos.</b> Al inicio y a mitad de temporada, cada jugador califica del 1 al 10 la velocidad, el tiro, el pase, el regate, la defensa y la físico de sus compañeros.</li>
      <li><b>Forma.</b> Al terminar cada partido, los que jugaron se califican entre sí del 1 al 10 y votan al mejor del partido. Cuentan los últimos 5 partidos.</li>
      <li><b>Compromiso.</b> El porcentaje de partidos que ha jugado.</li>
    </ol>
    <p>La media es <b>${pc(w.atributos)} atributos + ${pc(w.forma)} forma + ${pc(w.compromiso)} compromiso</b>, en escala de 40 a 99. Con 75 o más la tarjeta es de oro, de 65 a 74 de plata, y abajo de 65 de bronce.</p>
    <p>Para que sea justo: con menos de 3 votos no cuenta, y con 5 o más se quitan el voto más alto y el más bajo. La flecha ▲ o ▼ indica si en su último partido estuvo arriba o abajo de su media.</p>
  </div></details>`;
}

export function applyLocal(ctx) {
  if (ctx._localApplied) return;
  const local = store(ctx.key + ":localroster") || { added: [], removed: [] };
  ctx._localApplied = true;

  ctx.team.roster = ctx.team.roster.filter(r => !local.removed.includes(r.player));

  local.added.forEach(p => {
    ctx.playersById[p.id] = { id: p.id, name: p.name, positions: p.positions };
    ctx.team.roster.push({ player: p.id, number: p.number });
  });

  return local;
}

export function render(ctx) {
  applyLocal(ctx);
  const roster = ctx.team.roster.map((r) => ({ r, p: ctx.playersById[r.player] })).filter((x) => x.p);
  roster.sort((a, b) => (a.r.status === "congelado") - (b.r.status === "congelado") || (parseInt(a.r.number, 10) || 999) - (parseInt(b.r.number, 10) || 999) || a.p.name.localeCompare(b.p.name, "es"));
  const rated = roster.filter((x) => ctx.ratings[x.p.id] && ctx.ratings[x.p.id].media != null).length;
  const local = store(ctx.key + ":localroster") || { added: [], removed: [] };
  const msg = "Agregar o quitar jugadores se guarda solo en este celular. Deja picado un jugador para quitarlo.";

  return `<section class="s"><h2>Plantel <small>${roster.length} jugadores</small></h2>
    ${rated ? "" : "<p>Las tarjetas se llenan con los votos de los compañeros. Todavía no hay votaciones registradas.</p>"}
    <p class="hint">${msg}</p>
    <div class="row-acts"><button type="button" class="btn" data-addp="1">Agregar jugador</button>${local.removed.length ? `<button type="button" class="btn ghost" data-restore="1">Restaurar quitados (${local.removed.length})</button>` : ""}</div>
    <div class="seg-tabs" role="tablist">${LINES.map(([k, l], i) => `<button type="button" role="tab" data-line="${k}" aria-selected="${i === 0}">${l}</button>`).join("")}</div>
    <div class="cards">${roster.map(({ r, p }) => `<div class="cw" data-line="${LINE_OF[(p.positions || [])[0]] || "otros"}">${card(p, r, ctx)}</div>`).join("")}</div></section>`;
}

export function sheet(ctx, id) {
  const p = ctx.playersById[id];
  const r = ctx.team.roster.find((x) => x.player === id) || {};
  const R = ctx.ratings[id] || {};
  const pos = (p.positions || []).map((k) => `<span class="chip na">${esc(POS[k] || k)}</span>`).join(" ") || '<span class="hint">Sin posición registrada</span>';
  const bars = ATTRS.map(([k, , name]) => {
    const v = R.attrs ? R.attrs[k] : null;
    return `<li><span>${name}</span><span class="bar-v"><span class="bar-f" style="width:${v || 0}%"></span></span><b>${v == null ? "–" : v}</b></li>`;
  }).join("");
  const stat = (v, l) => `<div><b>${v == null ? "–" : v}</b><span>${l}</span></div>`;
  return `<div class="bd" data-close="1"></div><div class="sp" role="dialog" aria-modal="true" aria-label="Ficha de ${esc(p.name)}">
    <div class="sp-h"><div><h3>${esc(p.name)}</h3><p>${r.number ? "#" + esc(r.number) + " · " : ""}${esc(ctx.team.name)}${r.status === "congelado" ? " · Congelado" : ""}${r.note ? " · " + esc(r.note) : ""}</p></div>
    <button type="button" class="x" data-close="1" aria-label="Cerrar">${icon.close}</button></div>
    <div class="sp-card">${card(p, r, ctx, { tag: "div" })}</div>
    <div class="stats">${stat(R.played, "Partidos")}${stat(R.goals, "Goles")}${stat(R.assists, "Asistencias")}${stat(R.mvps, "Mejor del partido")}</div>
    <div class="stats three">${stat(R.forma, "Forma")}${stat(R.compromiso, "Compromiso")}${stat(R.media, "Media")}</div>
    <div class="blk"><span class="lbl">Posiciones</span><div class="chips">${pos}</div></div>
    <div class="blk"><span class="lbl">Atributos</span><ul class="attr">${bars}</ul>
    ${R.media == null ? '<p class="hint">Todavía no tiene votos suficientes para su media.</p>' : ""}</div></div>`;
}

export function openSheet(ctx, id) {
  const host = document.getElementById("sheet");
  host.innerHTML = sheet(ctx, id); host.hidden = false; host.querySelector(".x").focus();
  host.onclick = (e) => { if (e.target.closest("[data-close]")) { host.hidden = true; host.innerHTML = ""; } };
  document.onkeydown = (e) => { if (e.key === "Escape" && !host.hidden) { host.hidden = true; host.innerHTML = ""; } };
}

export function bind(root, ctx) {
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-line], [data-p], [data-addp], [data-restore]");
    if (!t) return;
    if (t.dataset.p) { openSheet(ctx, t.dataset.p); return; }
if (t.dataset.addp) {
      const host = document.getElementById("sheet");
      host.innerHTML = `
        <div class="bd" data-close="1"></div>
        <div class="sp" role="dialog" aria-modal="true" aria-label="Agregar jugador">
          <form class="sp-h"><div><h3>Agregar jugador</h3></div>
          <button type="button" class="x" data-close="1" aria-label="Cerrar">${icon.close}</button></form>
          <form class="sp-form">
            <label><span>Nombre *</span><input type="text" name="name" required></label>
            <label><span>Número</span><input type="number" name="number" min="1" max="99"></label>
            <label><span>Posición</span><select name="position">${Object.entries(POS).map(([k,v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
            <button type="submit" class="btn">Guardar</button>
          </form>
        </div>
      `;
      host.hidden = false;
      host.querySelector(".x").focus();
      host.onclick = (e) => { if (e.target.closest("[data-close]")) { host.hidden = true; host.innerHTML = ""; } };
      const form = host.querySelector(".sp-form");
      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const newPlayer = {
          id: "local-" + Date.now(),
          name: fd.get("name"),
          number: fd.get("number") ? parseInt(fd.get("number"), 10) : null,
          positions: [fd.get("position")]
        };
        let local = store(ctx.key + ":localroster") || { added: [], removed: [] };
        local.added.push(newPlayer);
        store(ctx.key + ":localroster", local);
        location.reload();
      };
    }
    if (t.dataset.restore) {
      let local = store(ctx.key + ":localroster") || { added: [], removed: [] };
      local.removed = [];
      store(ctx.key + ":localroster", local);
      location.reload();
    }
    if (t.dataset.line) {
      root.querySelectorAll(".seg-tabs button").forEach((b) => b.setAttribute("aria-selected", b === t));
      root.querySelectorAll(".cw").forEach((c) => { c.hidden = t.dataset.line !== "todos" && c.dataset.line !== t.dataset.line; });
    }
  });

  let longPressTimer = null;
  let startX = 0;
  let startY = 0;
  let longPressTarget = null;

  root.addEventListener("pointerdown", (e) => {
    const t = e.target.closest("[data-p]");
    if (!t) return;
    startX = e.clientX;
    startY = e.clientY;
    longPressTarget = t;
    longPressTimer = setTimeout(() => {
      const p = ctx.playersById[t.dataset.p];
      const host = document.getElementById("sheet");
      host.innerHTML = `
        <div class="bd" data-close="1"></div>
        <div class="sp" role="dialog" aria-modal="true" aria-label="Quitar jugador">
          <div class="sp-h"><div><h3>¿Quitar a ${esc(p.name)} de tu plantel en este celular?</h3></div>
          <button type="button" class="x" data-close="1" aria-label="Cerrar">${icon.close}</button></div>
          <div class="sp-form">
            <button type="button" class="btn danger" data-confirm-remove="1">Sí, quitar</button>
            <button type="button" class="btn ghost" data-close="1">Cancelar</button>
          </div>
        </div>
      `;
      host.hidden = false;
      host.querySelector(".x").focus();
      host.onclick = (e) => {
        const closeBtn = e.target.closest("[data-close]");
        const confirmBtn = e.target.closest("[data-confirm-remove]");
        if (closeBtn) {
          host.hidden = true;
          host.innerHTML = "";
        }
        if (confirmBtn) {
          let local = store(ctx.key + ":localroster") || { added: [], removed: [] };
          if (t.dataset.p.startsWith("local-")) {
            local.added = local.added.filter(p => p.id !== t.dataset.p);
          } else {
            local.removed.push(t.dataset.p);
          }
          store(ctx.key + ":localroster", local);
          location.reload();
        }
      };
    }, 600);
  });

  root.addEventListener("pointermove", (e) => {
    if (longPressTimer && longPressTarget) {
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (dx > 10 || dy > 10) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
        longPressTarget = null;
      }
    }
  });

  root.addEventListener("pointerup", () => {
    clearTimeout(longPressTimer);
    longPressTimer = null;
    longPressTarget = null;
  });

  root.addEventListener("pointercancel", () => {
    clearTimeout(longPressTimer);
    longPressTimer = null;
    longPressTarget = null;
  });
}
