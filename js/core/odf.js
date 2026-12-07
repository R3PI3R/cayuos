// CayuOS · moteur · formats OpenDocument (LibreOffice) : .odt, .ods, .odp
// Écriture complète des fonctions de base ; lecture tolérante (mise en page complexe ignorée).

import { zip, unzip, text } from './zip.js';
import { COLS, ROWS, ev, toOpenFormula, fromOpenFormula } from './formulas.js';

export const MIME = {
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  odp: 'application/vnd.oasis.opendocument.presentation',
};
const NS = {
  office: 'urn:oasis:names:tc:opendocument:xmlns:office:1.0',
  style: 'urn:oasis:names:tc:opendocument:xmlns:style:1.0',
  text: 'urn:oasis:names:tc:opendocument:xmlns:text:1.0',
  table: 'urn:oasis:names:tc:opendocument:xmlns:table:1.0',
  draw: 'urn:oasis:names:tc:opendocument:xmlns:drawing:1.0',
  fo: 'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0',
  svg: 'urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0',
  presentation: 'urn:oasis:names:tc:opendocument:xmlns:presentation:1.0',
  of: 'urn:oasis:names:tc:opendocument:xmlns:of:1.2',
  meta: 'urn:oasis:names:tc:opendocument:xmlns:meta:1.0',
  dc: 'http://purl.org/dc/elements/1.1/',
  xlink: 'http://www.w3.org/1999/xlink',
};
const XMLNS = Object.entries(NS).map(([k, v]) => `xmlns:${k}="${v}"`).join(' ');
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
export const xesc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const hesc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function pack(kind, content, styles, title) {
  const meta = `${HEAD}<office:document-meta ${XMLNS} office:version="1.3"><office:meta><meta:generator>CayuOS/0.2</meta:generator>${title ? `<dc:title>${xesc(title)}</dc:title>` : ''}<dc:date>${new Date().toISOString().slice(0, 19)}</dc:date></office:meta></office:document-meta>`;
  const manifest = `${HEAD}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="${MIME[kind]}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/></manifest:manifest>`;
  return zip([
    { name: 'mimetype', data: MIME[kind] },
    { name: 'META-INF/manifest.xml', data: manifest },
    { name: 'content.xml', data: content },
    { name: 'styles.xml', data: styles },
    { name: 'meta.xml', data: meta },
  ]);
}

/* ===================== Texte (.odt) ===================== */

const ODT_STYLES = `${HEAD}<office:document-styles ${XMLNS} office:version="1.3"><office:font-face-decls/><office:styles>
<style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.21cm"/><style:text-properties fo:font-size="12pt" style:font-name="Liberation Serif" fo:language="fr" fo:country="FR"/></style:default-style>
<style:style style:name="Standard" style:family="paragraph" style:class="text"/>
<style:style style:name="Text_20_body" style:display-name="Text body" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.25cm" fo:line-height="115%"/></style:style>
<style:style style:name="Heading" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Text_20_body"><style:paragraph-properties fo:margin-top="0.42cm" fo:margin-bottom="0.21cm" fo:keep-with-next="always"/><style:text-properties fo:font-weight="bold"/></style:style>
<style:style style:name="Heading_20_1" style:display-name="Heading 1" style:family="paragraph" style:parent-style-name="Heading" style:default-outline-level="1"><style:text-properties fo:font-size="20pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Heading_20_2" style:display-name="Heading 2" style:family="paragraph" style:parent-style-name="Heading" style:default-outline-level="2"><style:text-properties fo:font-size="15pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Quotations" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-left="1cm" fo:margin-right="1cm" fo:margin-bottom="0.25cm"/><style:text-properties fo:font-style="italic"/></style:style>
</office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`;

/** HTML de l'éditeur → .odt. Nécessite DOMParser (navigateur). */
export function writeOdt(html, title = '') {
  const doc = new DOMParser().parseFromString(`<body>${html || ''}</body>`, 'text/html');
  const autoP = new Map();
  const pstyle = (base, align) => {
    if (!align || align === 'left' || align === 'start') return base;
    const a = { center: 'center', right: 'end', end: 'end', justify: 'justify' }[align];
    if (!a) return base;
    const key = base + '|' + a;
    if (!autoP.has(key)) autoP.set(key, { name: 'P' + (autoP.size + 1), base, a });
    return autoP.get(key).name;
  };
  const alignOf = el => (el.style && el.style.textAlign) || el.getAttribute?.('align') || '';
  const inline = (node, ctx = '') => {
    let out = '';
    for (const n of node.childNodes) {
      if (n.nodeType === 3) {
        out += xesc(n.nodeValue.replace(/\s+/g, ' ')).replace(/ {2,}/g, m => ` <text:s text:c="${m.length - 1}"/>`);
      } else if (n.nodeType === 1) {
        const t = n.tagName;
        if (t === 'BR') out += '<text:line-break/>';
        else if (t === 'B' || t === 'STRONG') out += `<text:span text:style-name="T_b">${inline(n)}</text:span>`;
        else if (t === 'I' || t === 'EM') out += `<text:span text:style-name="T_i">${inline(n)}</text:span>`;
        else if (t === 'U') out += `<text:span text:style-name="T_u">${inline(n)}</text:span>`;
        else if (t === 'UL' || t === 'OL') out += ''; // listes imbriquées traitées par block()
        else out += inline(n);
      }
    }
    return out;
  };
  const list = el => {
    const style = el.tagName === 'OL' ? 'L_num' : 'L_bul';
    let out = `<text:list text:style-name="${style}">`;
    for (const li of el.children) {
      if (li.tagName !== 'LI') continue;
      out += `<text:list-item><text:p text:style-name="Text_20_body">${inline(li)}</text:p>`;
      for (const sub of li.children) if (sub.tagName === 'UL' || sub.tagName === 'OL') out += list(sub);
      out += '</text:list-item>';
    }
    return out + '</text:list>';
  };
  const block = parent => {
    let out = '';
    let loose = '';
    const flush = () => { if (loose.trim()) out += `<text:p text:style-name="Text_20_body">${loose}</text:p>`; loose = ''; };
    for (const n of parent.childNodes) {
      if (n.nodeType === 3) { loose += xesc(n.nodeValue.replace(/\s+/g, ' ')); continue; }
      if (n.nodeType !== 1) continue;
      const t = n.tagName;
      if (t === 'H1' || t === 'H2' || t === 'H3') {
        flush();
        const lvl = t === 'H1' ? 1 : 2;
        out += `<text:h text:style-name="${pstyle('Heading_20_' + lvl, alignOf(n))}" text:outline-level="${lvl}">${inline(n)}</text:h>`;
      } else if (t === 'UL' || t === 'OL') { flush(); out += list(n); }
      else if (t === 'BLOCKQUOTE') {
        flush();
        const kids = [...n.children].filter(c => /^(P|DIV)$/.test(c.tagName));
        if (kids.length) kids.forEach(k => (out += `<text:p text:style-name="Quotations">${inline(k)}</text:p>`));
        else out += `<text:p text:style-name="Quotations">${inline(n)}</text:p>`;
      } else if (t === 'P' || t === 'DIV') {
        flush();
        if ([...n.children].some(c => /^(UL|OL|H1|H2|P|DIV|BLOCKQUOTE)$/.test(c.tagName))) out += block(n);
        else out += `<text:p text:style-name="${pstyle('Text_20_body', alignOf(n))}">${inline(n)}</text:p>`;
      } else if (t === 'BR') { loose += '<text:line-break/>'; }
      else { loose += inline({ childNodes: [n] }); }
    }
    flush();
    return out;
  };
  let body = block(doc.body);
  if (!body) body = '<text:p text:style-name="Text_20_body"/>';
  const autos = [...autoP.values()].map(s => `<style:style style:name="${s.name}" style:family="paragraph" style:parent-style-name="${s.base}"><style:paragraph-properties fo:text-align="${s.a}"/></style:style>`).join('');
  const content = `${HEAD}<office:document-content ${XMLNS} office:version="1.3"><office:automatic-styles>
<style:style style:name="T_b" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style>
<style:style style:name="T_i" style:family="text"><style:text-properties fo:font-style="italic"/></style:style>
<style:style style:name="T_u" style:family="text"><style:text-properties style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"/></style:style>
<text:list-style style:name="L_bul">${[1, 2, 3].map(l => `<text:list-level-style-bullet text:level="${l}" text:bullet-char="•"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="${0.6 * l + 0.4}cm" fo:text-indent="-0.5cm" fo:margin-left="${0.6 * l + 0.4}cm"/></style:list-level-properties></text:list-level-style-bullet>`).join('')}</text:list-style>
<text:list-style style:name="L_num">${[1, 2, 3].map(l => `<text:list-level-style-number text:level="${l}" style:num-suffix="." style:num-format="1"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="${0.6 * l + 0.4}cm" fo:text-indent="-0.5cm" fo:margin-left="${0.6 * l + 0.4}cm"/></style:list-level-properties></text:list-level-style-number>`).join('')}</text:list-style>
${autos}</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
  return pack('odt', content, ODT_STYLES, title);
}

const X = s => new DOMParser().parseFromString(s, 'application/xml');
const kids = (el, ns, local) => [...el.children].filter(c => c.namespaceURI === NS[ns] && c.localName === local);
const first = (root, ns, local) => root.getElementsByTagNameNS(NS[ns], local)[0];
const at = (el, ns, local) => el.getAttributeNS(NS[ns], local);

function styleMap(...docs) {
  const map = new Map();
  for (const d of docs) {
    if (!d) continue;
    for (const s of d.getElementsByTagNameNS(NS.style, 'style')) {
      const tp = first(s, 'style', 'text-properties');
      const pp = first(s, 'style', 'paragraph-properties');
      map.set(at(s, 'style', 'name'), {
        parent: at(s, 'style', 'parent-style-name'),
        b: tp && at(tp, 'fo', 'font-weight') === 'bold',
        i: tp && at(tp, 'fo', 'font-style') === 'italic',
        u: tp && (at(tp, 'style', 'text-underline-style') || 'none') !== 'none',
        align: pp && at(pp, 'fo', 'text-align'),
      });
    }
  }
  return map;
}
function resolve(map, name) {
  const out = { b: false, i: false, u: false, align: '', names: [] };
  let n = name, guard = 0;
  while (n && guard++ < 10) {
    out.names.push(n);
    const s = map.get(n);
    if (!s) break;
    out.b = out.b || s.b; out.i = out.i || s.i; out.u = out.u || s.u;
    if (!out.align && s.align) out.align = s.align;
    n = s.parent;
  }
  return out;
}

/** .odt → HTML simple et sûr (balises générées par CayuOS uniquement). */
export async function readOdt(bytes) {
  const files = await unzip(bytes);
  if (!files.has('content.xml')) throw new Error('Pas un document OpenDocument');
  const c = X(text(files.get('content.xml')));
  const st = files.has('styles.xml') ? X(text(files.get('styles.xml'))) : null;
  const map = styleMap(c, st);
  const numbered = new Set();
  for (const d of [c, st]) if (d) for (const ls of d.getElementsByTagNameNS(NS.text, 'list-style')) {
    const lvl1 = [...ls.children].find(x => at(x, 'text', 'level') === '1') || ls.children[0];
    if (lvl1 && lvl1.localName === 'list-level-style-number' && (at(lvl1, 'style', 'num-format') || '') !== '') numbered.add(at(ls, 'style', 'name'));
  }
  const wrap = (html, s) => { if (s.u) html = `<u>${html}</u>`; if (s.i) html = `<i>${html}</i>`; if (s.b) html = `<b>${html}</b>`; return html; };
  const inl = el => {
    let out = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { out += hesc(n.nodeValue); continue; }
      if (n.nodeType !== 1 || n.namespaceURI !== NS.text) { if (n.nodeType === 1 && n.namespaceURI !== NS.draw) out += inl(n); continue; }
      const l = n.localName;
      if (l === 's') out += ' '.repeat(+(at(n, 'text', 'c') || 1));
      else if (l === 'tab') out += '\t';
      else if (l === 'line-break') out += '<br>';
      else if (l === 'span') out += wrap(inl(n), resolve(map, at(n, 'text', 'style-name')));
      else if (l === 'note' || l === 'bookmark' || l === 'bookmark-start' || l === 'bookmark-end' || l === 'soft-page-break') continue;
      else out += inl(n);
    }
    return out;
  };
  const alignCss = a => (a === 'center' ? ' style="text-align:center"' : a === 'end' || a === 'right' ? ' style="text-align:right"' : a === 'justify' ? ' style="text-align:justify"' : '');
  const blocks = el => {
    let out = '';
    for (const n of el.children) {
      const l = n.localName;
      if (n.namespaceURI === NS.text && l === 'h') {
        const s = resolve(map, at(n, 'text', 'style-name'));
        const lvl = +(at(n, 'text', 'outline-level') || 1);
        const tag = lvl <= 1 ? 'h1' : 'h2';
        out += `<${tag}${alignCss(s.align)}>${inl(n)}</${tag}>`;
      } else if (n.namespaceURI === NS.text && l === 'p') {
        const s = resolve(map, at(n, 'text', 'style-name'));
        const body = wrap(inl(n), { b: s.b && !s.names.some(x => /Heading/i.test(x)), i: s.i && !s.names.some(x => /Quot/i.test(x)), u: s.u });
        if (s.names.some(x => /Quot/i.test(x))) out += `<blockquote><p>${body}</p></blockquote>`;
        else if (s.names.some(x => /^(Title|Heading)$/i.test(x) || /Heading_20_1|Title/i.test(x))) out += `<h1>${inl(n)}</h1>`;
        else out += `<p${alignCss(s.align)}>${body || '<br>'}</p>`;
      } else if (n.namespaceURI === NS.text && l === 'list') {
        out += list(n, numbered.has(at(n, 'text', 'style-name')));
      } else if (n.namespaceURI === NS.table && l === 'table') {
        for (const row of n.getElementsByTagNameNS(NS.table, 'table-row')) {
          const cells = kids(row, 'table', 'table-cell').map(c2 => hesc(c2.textContent.trim())).filter(Boolean);
          if (cells.length) out += `<p>${cells.join(' · ')}</p>`;
        }
      } else if (n.namespaceURI === NS.text && (l === 'section' || l === 'index-body' || l === 'table-of-content')) {
        out += blocks(n);
      }
    }
    return out;
  };
  const list = (el, num) => {
    const tag = num ? 'ol' : 'ul';
    let out = `<${tag}>`;
    for (const li of kids(el, 'text', 'list-item')) {
      let inner = '';
      for (const ch of li.children) {
        if (ch.localName === 'p' || ch.localName === 'h') inner += (inner ? '<br>' : '') + inl(ch);
        else if (ch.localName === 'list') inner += list(ch, numbered.has(at(ch, 'text', 'style-name')) || num);
      }
      out += `<li>${inner}</li>`;
    }
    return out + `</${tag}>`;
  };
  const officeText = first(c, 'office', 'text');
  return officeText ? blocks(officeText) : '';
}

/* ===================== Classeur (.ods) ===================== */

const ODS_STYLES = `${HEAD}<office:document-styles ${XMLNS} office:version="1.3"><office:styles><style:default-style style:family="table-cell"><style:text-properties fo:language="fr" fo:country="FR"/></style:default-style></office:styles></office:document-styles>`;

export function writeOds(cells, sheet = 'Feuille1') {
  let maxR = 1, maxC = 0;
  for (const k of Object.keys(cells || {})) {
    const m = /^([A-Z])(\d+)$/.exec(k);
    if (!m || cells[k] === '' || cells[k] == null) continue;
    maxC = Math.max(maxC, COLS.indexOf(m[1])); maxR = Math.max(maxR, +m[2]);
  }
  let rows = '';
  for (let r = 1; r <= maxR; r++) {
    rows += '<table:table-row>';
    for (let c = 0; c <= maxC; c++) {
      const ref = COLS[c] + r;
      const raw = cells[ref];
      if (raw == null || raw === '') { rows += '<table:table-cell/>'; continue; }
      const s = String(raw);
      const v = ev(cells, ref);
      if (s[0] === '=') {
        const f = xesc(toOpenFormula(s));
        rows += typeof v === 'number'
          ? `<table:table-cell table:formula="${f}" office:value-type="float" office:value="${v}"><text:p>${v}</text:p></table:table-cell>`
          : `<table:table-cell table:formula="${f}" office:value-type="string" office:string-value="${xesc(v)}"><text:p>${xesc(v)}</text:p></table:table-cell>`;
      } else if (typeof v === 'number') {
        rows += `<table:table-cell office:value-type="float" office:value="${v}"><text:p>${xesc(s)}</text:p></table:table-cell>`;
      } else {
        rows += `<table:table-cell office:value-type="string"><text:p>${xesc(s)}</text:p></table:table-cell>`;
      }
    }
    rows += '</table:table-row>';
  }
  const content = `${HEAD}<office:document-content ${XMLNS} office:version="1.3"><office:automatic-styles/><office:body><office:spreadsheet><table:table table:name="${xesc(sheet)}"><table:table-column table:number-columns-repeated="${maxC + 1}"/>${rows}</table:table></office:spreadsheet></office:body></office:document-content>`;
  return pack('ods', content, ODS_STYLES, sheet);
}

export async function readOds(bytes) {
  const files = await unzip(bytes);
  if (!files.has('content.xml')) throw new Error('Pas un classeur OpenDocument');
  const c = X(text(files.get('content.xml')));
  const tbl = first(c, 'table', 'table');
  const cells = {};
  if (!tbl) return cells;
  let r = 1;
  const rowsOf = el => {
    const out = [];
    for (const ch of el.children) {
      if (ch.namespaceURI !== NS.table) continue;
      if (ch.localName === 'table-row') out.push(ch);
      else if (/^table-(row-group|header-rows|rows)$/.test(ch.localName)) out.push(...rowsOf(ch));
    }
    return out;
  };
  for (const row of rowsOf(tbl)) {
    if (r > ROWS) break;
    const rep = Math.min(+(at(row, 'table', 'number-rows-repeated') || 1), ROWS - r + 1);
    const cellEls = [...row.children].filter(x => x.namespaceURI === NS.table && /^(table-cell|covered-table-cell)$/.test(x.localName));
    const hasContent = cellEls.some(x => x.attributes.length || x.textContent.trim());
    if (!hasContent) { r += rep; continue; }
    for (let k = 0; k < rep && r <= ROWS; k++, r++) {
      let c = 0;
      for (const cell of cellEls) {
        const crep = +(at(cell, 'table', 'number-columns-repeated') || 1);
        const f = at(cell, 'table', 'formula');
        const type = at(cell, 'office', 'value-type');
        let val = null;
        if (f) val = fromOpenFormula(f);
        else if (type === 'float' || type === 'percentage' || type === 'currency') val = String(at(cell, 'office', 'value')).replace('.', ',');
        else if (type === 'date') val = at(cell, 'office', 'date-value');
        else if (type === 'boolean') val = at(cell, 'office', 'boolean-value') === 'true' ? 'VRAI' : 'FAUX';
        else { const t = kids(cell, 'text', 'p').map(p => p.textContent).join('\n'); if (t) val = t; }
        for (let j = 0; j < crep && c < COLS.length; j++, c++) if (val != null && val !== '') cells[COLS[c] + r] = val;
        if (c >= COLS.length) break;
      }
    }
  }
  return cells;
}

/* ===================== Présentation (.odp) ===================== */

const ODP_STYLES = `${HEAD}<office:document-styles ${XMLNS} office:version="1.3"><office:styles>
<style:default-style style:family="graphic"><style:text-properties fo:font-size="18pt" style:font-name="Liberation Sans" fo:language="fr" fo:country="FR"/></style:default-style>
</office:styles><office:automatic-styles>
<style:page-layout style:name="PM1"><style:page-layout-properties fo:margin-top="0cm" fo:margin-bottom="0cm" fo:margin-left="0cm" fo:margin-right="0cm" fo:page-width="28cm" fo:page-height="15.75cm" style:print-orientation="landscape"/></style:page-layout>
<style:style style:name="Mdp1" style:family="drawing-page"><style:drawing-page-properties draw:background-size="full" draw:fill="solid" draw:fill-color="#ffffff"/></style:style>
</office:automatic-styles><office:master-styles><style:master-page style:name="Default" style:page-layout-name="PM1" draw:style-name="Mdp1"/></office:master-styles></office:document-styles>`;

/** slides: [{title, body}] (body = lignes séparées par \n) */
export function writeOdp(slides) {
  const list = slides && slides.length ? slides : [{ title: '', body: '' }];
  const pages = list.map((s, i) => {
    const lines = String(s.body || '').split('\n').filter(l => l.trim());
    return `<draw:page draw:name="page${i + 1}" draw:master-page-name="Default">
<draw:frame draw:style-name="gr1" presentation:class="title" svg:x="1.4cm" svg:y="0.9cm" svg:width="25.2cm" svg:height="2.8cm"><draw:text-box><text:p text:style-name="P_t">${xesc(s.title || '')}</text:p></draw:text-box></draw:frame>
<draw:frame draw:style-name="gr1" presentation:class="outline" svg:x="1.4cm" svg:y="4.2cm" svg:width="25.2cm" svg:height="10.4cm"><draw:text-box>${lines.length ? `<text:list text:style-name="L1">${lines.map(l => `<text:list-item><text:p>${xesc(l)}</text:p></text:list-item>`).join('')}</text:list>` : '<text:p/>'}</draw:text-box></draw:frame>
</draw:page>`;
  }).join('');
  const content = `${HEAD}<office:document-content ${XMLNS} office:version="1.3"><office:automatic-styles>
<style:style style:name="gr1" style:family="graphic"><style:graphic-properties draw:stroke="none" draw:fill="none" draw:auto-grow-height="false" fo:padding="0.2cm"/></style:style>
<style:style style:name="P_t" style:family="paragraph"><style:text-properties fo:font-size="34pt" fo:font-weight="bold"/></style:style>
<text:list-style style:name="L1"><text:list-level-style-bullet text:level="1" text:bullet-char="•"><style:list-level-properties text:space-before="0cm" text:min-label-width="0.7cm"/><style:text-properties fo:font-size="100%"/></text:list-level-style-bullet></text:list-style>
</office:automatic-styles><office:body><office:presentation>${pages}</office:presentation></office:body></office:document-content>`;
  return pack('odp', content, ODP_STYLES, list[0].title);
}

export async function readOdp(bytes) {
  const files = await unzip(bytes);
  if (!files.has('content.xml')) throw new Error('Pas une présentation OpenDocument');
  const c = X(text(files.get('content.xml')));
  const slides = [];
  for (const page of c.getElementsByTagNameNS(NS.draw, 'page')) {
    let title = null;
    const blocks = [];
    for (const fr of page.getElementsByTagNameNS(NS.draw, 'frame')) {
      if (fr.parentElement && fr.parentElement.localName === 'notes') continue;
      const cls = at(fr, 'presentation', 'class');
      const ps = [...fr.getElementsByTagNameNS(NS.text, 'p')].map(p => p.textContent.trim()).filter(Boolean);
      if (cls === 'title' && title == null) title = ps.join(' ');
      else if (!/^(notes|page-number|date-time|footer|header)$/.test(cls || '') && ps.length) blocks.push(ps);
    }
    if (title == null) title = blocks.length ? blocks.shift().join(' ') : '';
    slides.push({ title, body: blocks.flat().join('\n') });
  }
  return slides.length ? slides : [{ title: '', body: '' }];
}
