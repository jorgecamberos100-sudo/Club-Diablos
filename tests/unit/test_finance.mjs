// Cuota propia por cuenta: los que entraron con el torneo avanzado pagan $200,
// los demás la cuota general; la multa se suma igual para quien la debe.
import { calc, reparto } from "../../app/finance.js";
import fs from "node:fs";
let ok = 0, bad = 0; const t = (n, c, i) => (c ? (ok++, console.log("  ok  ", n)) : (bad++, console.log("  FALLA", n, i ?? "")));

const cubre = [{ k: "inscripcion", label: "Inscripción", costo: 2000 }, { k: "balones", label: "Balones", costo: 750 }];
const fin = {
  cuota: 369,
  multa: { total: 1450, original: 3000, porJugador: 162 },
  liga: [{ k: "inscripcion", label: "Inscripción", costo: 2000, pagado: 700 }],
  gastos: [{ k: "balones", label: "Balones", costo: 750, pagado: 750 }],
  ingresos: [],
  cuentas: [
    { player: "a", aportado: 0, multa: true },
    { player: "b", aportado: 250, multa: false },
    { player: "c", aportado: 0, cuota: 200, multa: false },
    { player: "d", aportado: 0, cuota: 200, multa: true },
  ],
};
const C = calc(fin, {});
const by = Object.fromEntries(C.cuentas.map((c) => [c.player, c]));
t("cuota general + multa", by.a.toca === 531 && by.a.saldo === -531, JSON.stringify(by.a));
t("cuota general sin multa", by.b.toca === 369 && by.b.saldo === -119, JSON.stringify(by.b));
t("cuota propia $200 sin multa", by.c.cuota === 200 && by.c.toca === 200 && by.c.saldo === -200, JSON.stringify(by.c));
t("cuota propia $200 con multa suma la multa", by.d.toca === 362 && by.d.saldo === -362, JSON.stringify(by.d));
t("desglose propio suma su cuota", by.c.parte.reduce((s, x) => s + x.monto, 0) === 200 && by.a.parte.reduce((s, x) => s + x.monto, 0) === 369, JSON.stringify(by.c.parte));
t("reparto(200) no es el de la cuota general", JSON.stringify(reparto(200, cubre)) !== JSON.stringify(reparto(369, cubre)));
t("sin cuota propia se usa la general", calc({ ...fin, cuentas: [{ player: "x", aportado: 0 }] }, {}).cuentas[0].toca === 369);

// Cifras reales de Domingos (data/clubs/diablos/teams/domingos.json).
const team = JSON.parse(fs.readFileSync(new URL("../../data/clubs/diablos/teams/domingos.json", import.meta.url), "utf8"));
const D = calc(team.finance, {});
const falta = Object.fromEntries(D.cuentas.map((c) => [c.player, Math.max(0, -c.saldo)]));
t("Domingos: cuota general 369 y los 4 con 200", team.finance.cuota === 369 && ["isaias", "jose", "angel", "jordy"].every((p) => team.finance.cuentas.find((c) => c.player === p).cuota === 200));
t("Domingos: falta por jugador", falta.carrillo === 531 && falta.lalo === 531 && falta.kael === 369 && falta.chepo === 0 && falta.alexis === 162 && falta.juan === 0 && falta.gelo === 119 && falta.dani === 119 && falta.irving === 119 && falta.ismael === 119 && falta.roman === 119 && falta.corona === 0 && falta.arturo === 0 && falta.mares === 69 && falta.isaias === 0 && falta.jose === 200 && falta.angel === 0 && falta.jordy === 0 && falta.metra === 0, JSON.stringify(falta));
t("Domingos: Jorge G $209 a favor", D.cuentas.find((c) => c.player === "jorge").saldo === 209);
t("Domingos: Isaías pagó sus $200 y queda al corriente", D.cuentas.find((c) => c.player === "isaias").saldo === 0);
t("Domingos: Corona pagó sus $531 y queda al corriente", D.cuentas.find((c) => c.player === "corona").saldo === 0);
t("Domingos: Chepo liquidó sus $531 y queda al corriente", D.cuentas.find((c) => c.player === "chepo").saldo === 0);
t("Domingos: Ángel pagó sus $200 y queda al corriente", D.cuentas.find((c) => c.player === "angel").saldo === 0);
t("Domingos: el préstamo de Metra ya se cobró de la caja y no se debe nada", D.ingresos === 0 && team.finance.ingresos.length === 0);
t("Domingos: Arturo pagó sus $86 y queda al corriente", D.cuentas.find((c) => c.player === "arturo").saldo === 0);
t("Domingos: Juan liquidó sus $201 y queda al corriente", D.cuentas.find((c) => c.player === "juan").saldo === 0);
t("Domingos: Jordy pagó sus $200 y queda al corriente", D.cuentas.find((c) => c.player === "jordy").saldo === 0);
t("Domingos: falta total $2,457 y caja $1,524", D.falta === 2457 && D.caja === 1524, `falta=${D.falta} caja=${D.caja}`);
t("Domingos: a la liga $3,750 y uniforme del portero pagado ($0 por pagar)", D.ligaFalta === 3750 && D.gastosFalta === 0);
t("Domingos: cuadre sobran $22 del redondeo", (D.caja + D.falta) - (D.ligaFalta + D.gastosFalta + D.favor + D.ingresos) === 22);
console.log(`\n${ok} pruebas pasaron, ${bad} fallaron`); process.exit(bad ? 1 : 0);
