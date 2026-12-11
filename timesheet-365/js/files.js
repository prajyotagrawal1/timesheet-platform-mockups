/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: real file formats generated offline: .xlsx (zip, stored) reader and writer,
 * minimal PDF writer (Helvetica), and a table reader that accepts .csv or .xlsx uploads.
 */
(function () {
  "use strict";
  const T = window.T365;

  /* ---------- zip (store) ---------- */
  const CRC = (() => {
    const t = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const enc = new TextEncoder();
  function zip(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    const u16 = (n) => [n & 255, (n >> 8) & 255];
    const u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(Uint8Array.from(head), name, data);
      central.push({ name, crc, size: data.length, offset });
      offset += head.length + name.length + data.length;
    });
    const cdStart = offset;
    central.forEach((c) => {
      const rec = [].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c.crc), u32(c.size), u32(c.size), u16(c.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset));
      parts.push(Uint8Array.from(rec), c.name);
      offset += rec.length + c.name.length;
    });
    const eocd = [].concat(u32(0x06054b50), u16(0), u16(0), u16(central.length), u16(central.length), u32(offset - cdStart), u32(cdStart), u16(0));
    parts.push(Uint8Array.from(eocd));
    let total = 0;
    parts.forEach((p) => (total += p.length));
    const out = new Uint8Array(total);
    let o = 0;
    parts.forEach((p) => {
      out.set(p, o);
      o += p.length;
    });
    return out;
  }
  const xesc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  function colName(i) {
    let s = "";
    for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  }

  const X = (T.xlsx = {});
  /** sheets: [{name, rows:[[cell,...]]}], first row is the bold header. */
  X.build = (sheets) => {
    const files = [];
    files.push({ name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("") + "</Types>" });
    files.push({ name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.push({ name: "xl/workbook.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => '<sheet name="' + xesc(String(s.name).slice(0, 31).replace(/[\\/?*[\]:]/g, " ")) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join("") + "</sheets></workbook>" });
    files.push({ name: "xl/_rels/workbook.xml.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join("") + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    files.push({ name: "xl/styles.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFBFDDF4"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' });
    sheets.forEach((s, si) => {
      let xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
      s.rows.forEach((row, ri) => {
        xml += '<row r="' + (ri + 1) + '">';
        row.forEach((v, ci) => {
          const ref = colName(ci) + (ri + 1);
          const style = ri === 0 ? ' s="1"' : "";
          if (v == null || v === "") xml += '<c r="' + ref + '"' + style + "/>";
          else if (typeof v === "number" && isFinite(v)) xml += '<c r="' + ref + '"' + style + "><v>" + v + "</v></c>";
          else xml += '<c r="' + ref + '"' + style + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + "</t></is></c>";
        });
        xml += "</row>";
      });
      files.push({ name: "xl/worksheets/sheet" + (si + 1) + ".xml", data: xml + "</sheetData></worksheet>" });
    });
    return zip(files);
  };

  async function inflateRaw(bytes) {
    const ds = new DecompressionStream("deflate-raw");
    const w = ds.writable.getWriter();
    w.write(bytes);
    w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  /** Read the first (or named) sheet of an .xlsx into [[cell]]; numbers stay numbers. */
  X.read = async (buf) => {
    const b = new Uint8Array(buf);
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let e = b.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("Not a valid .xlsx file");
    const count = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const entries = {};
    for (let i = 0; i < count; i++) {
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true);
      const elen = dv.getUint16(p + 30, true);
      const clen = dv.getUint16(p + 32, true);
      const loff = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nlen));
      entries[name] = { method, csize, loff };
      p += 46 + nlen + elen + clen;
    }
    async function get(name) {
      const en = entries[name];
      if (!en) return null;
      const nlen = dv.getUint16(en.loff + 26, true);
      const elen = dv.getUint16(en.loff + 28, true);
      const start = en.loff + 30 + nlen + elen;
      const raw = b.subarray(start, start + en.csize);
      const data = en.method === 0 ? raw : await inflateRaw(raw);
      return new TextDecoder().decode(data);
    }
    const dom = (s) => new DOMParser().parseFromString(s, "application/xml");
    const shared = [];
    const sst = await get("xl/sharedStrings.xml");
    if (sst) dom(sst).querySelectorAll("si").forEach((si) => shared.push(Array.prototype.map.call(si.querySelectorAll("t"), (t) => t.textContent).join("")));
    const wbx = await get("xl/workbook.xml");
    const rels = await get("xl/_rels/workbook.xml.rels");
    let target = "xl/worksheets/sheet1.xml";
    if (wbx && rels) {
      const first = dom(wbx).querySelector("sheet");
      const rid = first && (first.getAttribute("r:id") || first.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"));
      const rel = Array.prototype.find.call(dom(rels).querySelectorAll("Relationship"), (r) => r.getAttribute("Id") === rid);
      if (rel) target = "xl/" + rel.getAttribute("Target").replace(/^\/?(xl\/)?/, "");
    }
    const sx = await get(target);
    if (!sx) throw new Error("Worksheet not found");
    const rows = [];
    dom(sx).querySelectorAll("row").forEach((row) => {
      const out = [];
      row.querySelectorAll("c").forEach((c) => {
        const ref = c.getAttribute("r") || "";
        const letters = /^[A-Z]+/.exec(ref);
        let ci = 0;
        if (letters) for (const ch of letters[0]) ci = ci * 26 + (ch.charCodeAt(0) - 64);
        ci -= 1;
        const t = c.getAttribute("t");
        const v = c.querySelector("v");
        let val = "";
        if (t === "s" && v) val = shared[+v.textContent] || "";
        else if (t === "inlineStr") val = Array.prototype.map.call(c.querySelectorAll("t"), (x) => x.textContent).join("");
        else if (v) val = t === "str" || t === "b" ? v.textContent : isNaN(+v.textContent) ? v.textContent : +v.textContent;
        out[ci < 0 ? out.length : ci] = val;
      });
      for (let i = 0; i < out.length; i++) if (out[i] === undefined) out[i] = "";
      rows.push(out);
    });
    return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
  };

  /** Read an uploaded .csv/.xlsx into [[cell]]. Rejects with a readable message. */
  T.readTable = async (file) => {
    const n = (file.name || "").toLowerCase();
    if (n.endsWith(".xlsx")) {
      try {
        return await X.read(await T.readBuf(file));
      } catch (e) {
        throw new Error("The workbook could not be read: " + e.message);
      }
    }
    if (n.endsWith(".xls")) throw new Error("Legacy .xls files cannot be read here. Save the workbook as .xlsx or .csv and upload it again.");
    if (n.endsWith(".csv") || n.endsWith(".txt")) return T.parseCsv(await T.readText(file));
    throw new Error("Unsupported file type. Upload .xlsx or .csv.");
  };

  /* ---------- downloads ---------- */
  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  T.dlXlsx = (filename, rows, sheetName) => TS.download(filename, X.build([{ name: sheetName || "Sheet1", rows }]), XLSX_MIME);
  T.dlCsv = (filename, rows) => TS.download(filename, "\uFEFF" + TS.csv(rows.slice(1), rows[0]), "text/csv;charset=utf-8");
  T.dlText = (filename, text, mime) => TS.download(filename, text, mime || "text/plain;charset=utf-8");

  /* ---------- PDF ---------- */
  const P = (T.pdf = {});
  const CW = {};
  "i j l ' | . , : ; ! I".split(" ").forEach((c) => (CW[c] = 0.28));
  "m w M W".split(" ").forEach((c) => (CW[c] = 0.8));
  P.width = (s, size, bold) => {
    let w = 0;
    for (const ch of String(s)) w += (CW[ch] || (ch >= "A" && ch <= "Z" ? 0.64 : ch === " " ? 0.28 : 0.52)) * (bold ? 1.06 : 1);
    return w * size;
  };
  function fit(s, w, size, bold) {
    s = String(s == null ? "" : s);
    if (P.width(s, size, bold) <= w) return s;
    while (s.length > 1 && P.width(s + "\u2026", size, bold) > w) s = s.slice(0, -1);
    return s + "...";
  }
  function pdfStr(s) {
    return String(s)
      .replace(/\u20ac/g, "\u0080")
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\u2026/g, "...")
      .replace(/[^\u0000-\u00ff]/g, "?")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }
  P.doc = (o) => {
    const landscape = !!(o && o.landscape);
    const W = landscape ? 842 : 595;
    const H = landscape ? 595 : 842;
    const pages = [];
    const doc = {
      W,
      H,
      cur: null,
      page() {
        doc.cur = [];
        pages.push(doc.cur);
        return doc;
      },
      text(x, y, s, f) {
        f = f || {};
        let tx = x;
        const sz = f.size || 9;
        if (f.align === "right") tx = x - P.width(s, sz, f.bold);
        else if (f.align === "center") tx = x - P.width(s, sz, f.bold) / 2;
        const c = f.color || [0.1, 0.1, 0.1];
        doc.cur.push("BT " + c.join(" ") + " rg /" + (f.bold ? "F2" : "F1") + " " + sz + " Tf " + tx.toFixed(1) + " " + (H - y).toFixed(1) + " Td (" + pdfStr(s) + ") Tj ET");
        return doc;
      },
      rect(x, y, w, h, fill, stroke) {
        if (fill) doc.cur.push(fill.join(" ") + " rg " + x.toFixed(1) + " " + (H - y - h).toFixed(1) + " " + w.toFixed(1) + " " + h.toFixed(1) + " re f");
        if (stroke) doc.cur.push(stroke.join(" ") + " RG 0.5 w " + x.toFixed(1) + " " + (H - y - h).toFixed(1) + " " + w.toFixed(1) + " " + h.toFixed(1) + " re S");
        return doc;
      },
      line(x1, y1, x2, y2, c) {
        doc.cur.push((c || [0.8, 0.8, 0.8]).join(" ") + " RG 0.5 w " + x1.toFixed(1) + " " + (H - y1).toFixed(1) + " m " + x2.toFixed(1) + " " + (H - y2).toFixed(1) + " l S");
        return doc;
      },
      build() {
        const objs = [];
        const add = (s) => objs.push(s) && objs.length;
        add("<< /Type /Catalog /Pages 2 0 R >>");
        add("PAGES");
        add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
        add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
        const kids = [];
        pages.forEach((p, i) => {
          const stream = p.join("\n") + "\n0.5 0.5 0.5 rg BT /F1 7 Tf " + (W / 2 - 20) + " 18 Td (Page " + (i + 1) + " of " + pages.length + ") Tj ET";
          const cid = add("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
          const pid = add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + cid + " 0 R >>");
          kids.push(pid + " 0 R");
        });
        objs[1] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + kids.length + " >>";
        let out = "%PDF-1.4\n";
        const offs = [];
        objs.forEach((o, i) => {
          offs.push(out.length);
          out += i + 1 + " 0 obj\n" + o + "\nendobj\n";
        });
        const xref = out.length;
        out += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + offs.map((o) => ("0000000000" + o).slice(-10) + " 00000 n \n").join("");
        out += "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
        const bytes = new Uint8Array(out.length);
        for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
        return bytes;
      },
    };
    doc.page();
    return doc;
  };
  /** Paginated table PDF: {title, subtitle, columns:[{label,w(rel),align}], rows:[[...]], footer:[...], landscape, brand} */
  P.table = (o) => {
    const doc = P.doc({ landscape: o.landscape !== false });
    const m = 36;
    const tw = doc.W - m * 2;
    const rel = o.columns.reduce((a, c) => a + (c.w || 1), 0);
    const cols = o.columns.map((c) => ({ label: c.label, w: ((c.w || 1) / rel) * tw, align: c.align }));
    const BLUE = [0, 0.353, 0.62];
    let y;
    const head = () => {
      doc.rect(0, 0, doc.W, 54, BLUE);
      doc.text(m, 26, o.title, { size: 15, bold: true, color: [1, 1, 1] });
      doc.text(m, 42, o.subtitle || "", { size: 8.5, color: [0.85, 0.92, 1] });
      doc.text(doc.W - m, 26, o.brand || "Timesheet 365", { size: 9, bold: true, color: [1, 1, 1], align: "right" });
      y = 74;
      let x = m;
      doc.rect(m, y - 11, tw, 17, [0.75, 0.867, 0.957]);
      cols.forEach((c) => {
        doc.text(c.align === "right" ? x + c.w - 4 : x + 4, y, fit(c.label, c.w - 8, 8, true), { size: 8, bold: true, color: BLUE, align: c.align === "right" ? "right" : "left" });
        x += c.w;
      });
      y += 17;
    };
    head();
    const row = (r, bold) => {
      if (y > doc.H - 40) {
        doc.page();
        head();
      }
      let x = m;
      cols.forEach((c, i) => {
        doc.text(c.align === "right" ? x + c.w - 4 : x + 4, y, fit(r[i], c.w - 8, 8, bold), { size: 8, bold, align: c.align === "right" ? "right" : "left" });
        x += c.w;
      });
      doc.line(m, y + 4, m + tw, y + 4, [0.9, 0.9, 0.9]);
      y += 14;
    };
    o.rows.forEach((r) => row(r, false));
    if (o.footer) {
      doc.rect(m, y - 9, tw, 15, [0.95, 0.95, 0.95]);
      row(o.footer, true);
    }
    return doc.build();
  };
})();
