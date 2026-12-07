// CayuOS · moteur · tableur : valeurs, formules, conversion OpenFormula (.ods)

export const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const ROWS = 100;
const REF = /\b([A-Z])(\d{1,3})\b/g;
const FN_FR = { SOMME: 'SUM', MOYENNE: 'AVERAGE', NB: 'COUNT', MIN: 'MIN', MAX: 'MAX', SUM: 'SUM', AVERAGE: 'AVERAGE', COUNT: 'COUNT' };
const FN_EN = { SUM: 'SOMME', AVERAGE: 'MOYENNE', COUNT: 'NB', MIN: 'MIN', MAX: 'MAX' };
const FNS = {
  SUM: a => a.reduce((x, y) => x + y, 0),
  AVERAGE: a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0),
  MIN: a => (a.length ? Math.min(...a) : 0),
  MAX: a => (a.length ? Math.max(...a) : 0),
  COUNT: a => a.length,
};

export const num = v => (typeof v === 'number' ? v : 0);

export function parseVal(s) {
  const t = String(s).trim();
  if (/^-?\d+([.,]\d+)?$/.test(t)) return parseFloat(t.replace(',', '.'));
  return t;
}

/** Arithmétique sûre : + - * / parenthèses, sans eval. Lève 0 (syntaxe) ou 1 (division par zéro). */
export function arith(e) {
  let i = 0;
  const sp = () => { while (e[i] === ' ') i++; };
  const fac = () => {
    sp();
    if (e[i] === '(') { i++; const v = add(); sp(); if (e[i] !== ')') throw 0; i++; return v; }
    if (e[i] === '-') { i++; return -fac(); }
    if (e[i] === '+') { i++; return fac(); }
    const m = /^\d+(\.\d+)?(e[+-]?\d+)?/i.exec(e.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const mul = () => { let v = fac(); for (;;) { sp(); if (e[i] === '*') { i++; v *= fac(); } else if (e[i] === '/') { i++; const d = fac(); if (d === 0) throw 1; v /= d; } else return v; } };
  const add = () => { let v = mul(); for (;;) { sp(); if (e[i] === '+') { i++; v += mul(); } else if (e[i] === '-') { i++; v -= mul(); } else return v; } };
  const v = add(); sp();
  if (i < e.length) throw 0;
  return v;
}

export function refs(a, b) {
  const c1 = COLS.indexOf(a[0]), c2 = COLS.indexOf(b[0]), r1 = +a.slice(1), r2 = +b.slice(1);
  const out = [];
  for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++)
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) if (c >= 0) out.push(COLS[c] + r);
  return out;
}

/** Valeur calculée d'une cellule : nombre, texte, '' ou code d'erreur (#ERREUR, #DIV/0, #REF, #CYCLE). */
export function ev(C, ref, seen = new Set()) {
  const raw = C[ref];
  if (raw == null || raw === '') return '';
  const s = String(raw);
  if (s[0] !== '=') return parseVal(s);
  if (seen.has(ref)) return '#CYCLE';
  const nx = new Set(seen); nx.add(ref);
  const val = r => { const v = ev(C, r, nx); if (typeof v === 'string' && v[0] === '#') throw 2; return v; };
  try {
    let e = s.slice(1).toUpperCase();
    const fnRe = /(SOMME|SUM|MOYENNE|AVERAGE|MIN|MAX|NB|COUNT)\(([^()]*)\)/;
    let guard = 0;
    while (fnRe.test(e) && guard++ < 50) {
      e = e.replace(fnRe, (m, f, args) => {
        const vals = [];
        args.split(';').forEach(a => {
          a = a.trim();
          if (!a) return;
          const r = a.match(/^([A-Z]\d+):([A-Z]\d+)$/);
          if (r) refs(r[1], r[2]).forEach(x => { const v = val(x); if (typeof v === 'number') vals.push(v); });
          else if (/^[A-Z]\d+$/.test(a)) { const v = val(a); if (typeof v === 'number') vals.push(v); }
          else vals.push(arith(a.replace(/,/g, '.').replace(REF, x => String(num(val(x))))));
        });
        const v = FNS[FN_FR[f]](vals);
        return v < 0 ? `(${v})` : String(v);
      });
    }
    e = e.replace(REF, x => { const n = num(val(x)); return n < 0 ? `(${n})` : String(n); }).replace(/,/g, '.');
    const v = arith(e);
    return Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : '#ERREUR';
  } catch (x) {
    return x === 1 ? '#DIV/0' : x === 2 ? '#REF' : '#ERREUR';
  }
}

export const fmt = v => (typeof v === 'number' ? v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : String(v));

/** Décale les références d'une formule (copier-coller). */
export function shiftFormula(f, dc, dr) {
  if (!String(f).startsWith('=')) return f;
  return String(f).replace(REF, (m, c, r) => {
    const ci = Math.max(0, Math.min(COLS.length - 1, COLS.indexOf(c) + dc));
    const ri = Math.max(1, Math.min(ROWS, +r + dr));
    return COLS[ci] + ri;
  });
}

/** "=SOMME(B2:B6)*2" → "of:=SUM([.B2:.B6])*2" */
export function toOpenFormula(f) {
  let e = String(f).slice(1).toUpperCase();
  e = e.replace(/\b(SOMME|MOYENNE|NB)\(/g, (m, n) => FN_FR[n] + '(');
  e = e.replace(/\b([A-Z]\d+):([A-Z]\d+)\b/g, '[.$1:.$2]');
  e = e.replace(/(^|[^.A-Z])([A-Z]\d{1,3})\b/g, '$1[.$2]');
  return 'of:=' + e;
}

/** "of:=SUM([.B2:.B6])" ou "of:=SUM([Feuille1.B2:.B6])" → "=SOMME(B2:B6)" */
export function fromOpenFormula(f) {
  let e = String(f).replace(/^[a-z]+:/i, '');
  if (!e.startsWith('=')) e = '=' + e;
  e = e.replace(/\[\$?[^.\]]*\.\$?([A-Z]+)\$?(\d+)(?::\$?[^.\]]*\.\$?([A-Z]+)\$?(\d+))?\]/g, (m, c1, r1, c2, r2) => (c2 ? `${c1}${r1}:${c2}${r2}` : `${c1}${r1}`));
  e = e.replace(/\b(SUM|AVERAGE|COUNT)\(/g, (m, n) => FN_EN[n] + '(');
  return e;
}
