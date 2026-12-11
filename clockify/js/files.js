/*
 * Clockify mock-up: real generated files (CSV, XLSX, PDF) with proper headers.
 * No dependencies: a tiny stored-zip writer for .xlsx and a hand-rolled text PDF writer.
 */
(function () {
  "use strict";
  var F = (CK.file = {});

  var crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  function utf8(str) {
    return new TextEncoder().encode(str);
  }
  function u16(n) {
    return [n & 255, (n >>> 8) & 255];
  }
  function u32(n) {
    return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  }
  /** files: [{name, data: string}] -> Uint8Array zip (no compression). */
  function zip(files) {
    var parts = [];
    var central = [];
    var offset = 0;
    files.forEach(function (f) {
      var name = utf8(f.name);
      var data = utf8(f.data);
      var crc = crc32(data);
      var header = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(header), name, data);
      central.push({ name: name, crc: crc, size: data.length, offset: offset });
      offset += header.length + name.length + data.length;
    });
    var cdStart = offset;
    central.forEach(function (c) {
      var h = [].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c.crc), u32(c.size), u32(c.size), u16(c.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset));
      parts.push(new Uint8Array(h), c.name);
      offset += h.length + c.name.length;
    });
    var end = [].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(central.length), u16(central.length), u32(offset - cdStart), u32(cdStart), u16(0));
    parts.push(new Uint8Array(end));
    var total = 0;
    parts.forEach(function (p) {
      total += p.length;
    });
    var out = new Uint8Array(total);
    var pos = 0;
    parts.forEach(function (p) {
      out.set(p, pos);
      pos += p.length;
    });
    return out;
  }
  function colName(i) {
    var s = "";
    i += 1;
    while (i > 0) {
      var m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = Math.floor((i - 1) / 26);
    }
    return s;
  }
  function xmlEsc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  }
  F.xlsxBytes = function (headers, rows, sheet) {
    var all = [headers].concat(rows);
    var sheetXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      all
        .map(function (r, ri) {
          return (
            '<row r="' + (ri + 1) + '">' +
            r
              .map(function (v, ci) {
                var ref = colName(ci) + (ri + 1);
                if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '"><v>' + v + "</v></c>";
                return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(v) + "</t></is></c>";
              })
              .join("") +
            "</row>"
          );
        })
        .join("") +
      "</sheetData></worksheet>";
    return zip([
      { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>' },
      { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: "xl/workbook.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xmlEsc((sheet || "Report").slice(0, 31)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>' },
      { name: "xl/worksheets/sheet1.xml", data: sheetXml },
    ]);
  };

  /* ---------- PDF ---------- */
  function latin(s) {
    return String(s == null ? "" : s)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/[^\x20-\x7e]/g, "?");
  }
  function pdfEsc(s) {
    return latin(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }
  /**
   * lines: array of strings (monospaced). opts.title, opts.footer, opts.landscape
   * Returns Uint8Array.
   */
  F.pdfBytes = function (lines, opts) {
    var o = opts || {};
    var W = o.landscape ? 792 : 612;
    var H = o.landscape ? 612 : 792;
    var perPage = Math.floor((H - 100) / 10);
    var pages = [];
    for (var i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
    if (!pages.length) pages.push([""]);
    var objs = [];
    function add(s) {
      objs.push(s);
      return objs.length;
    }
    add("<< /Type /Catalog /Pages 2 0 R >>");
    add("PAGES");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    var kids = [];
    pages.forEach(function (pl, pi) {
      var content = "BT /F2 14 Tf 36 " + (H - 40) + " Td (" + pdfEsc(o.title || "Report") + ") Tj ET\n";
      content += "BT /F1 7 Tf 10 TL 36 " + (H - 62) + " Td\n";
      pl.forEach(function (ln) {
        content += "(" + pdfEsc(ln) + ") Tj T*\n";
      });
      content += "ET\nBT /F1 7 Tf 36 24 Td (" + pdfEsc((o.footer || "") + "   Page " + (pi + 1) + " of " + pages.length) + ") Tj ET\n";
      var cid = add("<< /Length " + content.length + " >>\nstream\n" + content + "endstream");
      var pid = add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + cid + " 0 R >>");
      kids.push(pid + " 0 R");
    });
    objs[1] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + kids.length + " >>";
    var out = "%PDF-1.4\n";
    var offsets = [];
    objs.forEach(function (b, idx) {
      offsets.push(out.length);
      out += idx + 1 + " 0 obj\n" + b + "\nendobj\n";
    });
    var xref = out.length;
    out += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n";
    offsets.forEach(function (of) {
      out += ("0000000000" + of).slice(-10) + " 00000 n \n";
    });
    out += "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    var bytes = new Uint8Array(out.length);
    for (var k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;
    return bytes;
  };
  /** Fixed-width table text lines for the PDF writer and for the PDF preview. */
  F.tableLines = function (headers, rows, maxW) {
    var widths = headers.map(function (h, i) {
      var w = String(h).length;
      rows.forEach(function (r) {
        w = Math.max(w, String(r[i] == null ? "" : r[i]).length);
      });
      return Math.min(w, 28);
    });
    function line(r) {
      return r
        .map(function (c, i) {
          var s = String(c == null ? "" : c);
          if (s.length > widths[i]) s = s.slice(0, widths[i] - 1) + "~";
          return s + new Array(widths[i] - s.length + 1).join(" ");
        })
        .join("  ");
    }
    var lines = [line(headers), new Array(Math.min(line(headers).length, maxW || 200) + 1).join("-")];
    rows.forEach(function (r) {
      lines.push(line(r));
    });
    return lines;
  };

  /* ---------- public API ---------- */
  function remember(kind, name, headers, rows) {
    CK.runtime.lastFile = { kind: kind, name: name, headers: headers, rows: rows };
  }
  F.csv = function (name, headers, rows) {
    remember("csv", name, headers, rows);
    TS.download(name, TS.csv(rows, headers), "text/csv;charset=utf-8");
  };
  F.xlsx = function (name, headers, rows, sheet) {
    remember("xlsx", name, headers, rows);
    TS.download(name, F.xlsxBytes(headers, rows, sheet), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  };
  F.pdf = function (name, title, headers, rows, opts) {
    var lines = ((opts && opts.pre) || []).concat(F.tableLines(headers, rows, 170));
    var width = lines.reduce(function (m, l) {
      return Math.max(m, l.length);
    }, 0);
    remember("pdf", name, headers, rows);
    TS.download(name, F.pdfBytes(lines.concat((opts && opts.post) || []), { title: title, landscape: width > 95, footer: (opts && opts.footer) || "Generated by Clockify (mock-up)" }), "application/pdf");
  };
  F.text = function (name, text, mime) {
    remember("text", name, [], []);
    TS.download(name, text, mime || "text/plain;charset=utf-8");
  };
  F.json = function (name, obj) {
    remember("json", name, [], []);
    TS.download(name, JSON.stringify(obj, null, 2), "application/json");
  };
})();
