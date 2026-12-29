#!/usr/bin/env python3
"""Read-only multi-format parameter extractor and cross-document occurrence scanner.
Supports .docx, .pdf, .pptx (slides, tables, speaker notes, comments), .html, .xlsx, .csv/.tsv, .md/.txt.
Exit codes: 0 = ok / all checks match, 1 = mismatch or missing required occurrence, 2 = invalid input.
"""
from __future__ import annotations
import argparse, csv, io, json, math, os, re, sys, zipfile
from html.parser import HTMLParser
from pathlib import Path
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

BASE64_URI_RE = re.compile(r"data:[a-zA-Z0-9/+.\-]+;base64,[A-Za-z0-9+/=\s]+")
BASE64_STR_RE = re.compile(r'(["\'])[A-Za-z0-9+/=]{100,}\1')
NUM_UNIT_RE = re.compile(
    r"(?<![A-Za-z0-9_.+\-−])(?<![0-9],)([+\-−]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE][+\-−]?\d+)?)\s*(kN·m|kN\*m|N·m|Nm|kN|N|MPa|kPa|Pa|mm|cm|m|kg|g|°|deg|%)(?![A-Za-z0-9_])"
)


def fail_input(msg: str) -> None:
    sys.stderr.write(f"Invalid input: {msg}\n")
    sys.exit(2)


def need(ok: bool, msg: str) -> None:
    if not ok:
        fail_input(msg)


def safe_file(root: Path, relative: str) -> Path | None:
    need(isinstance(relative, str) and len(relative.strip()) > 0, "relative path required")
    need(not os.path.isabs(relative) and not re.match(r"^[A-Za-z]:", relative), "relative path required")
    parts = relative.replace("\\", "/").split("/")
    need(all(p and p not in (".", "..") and ":" not in p and not p.startswith(".") and not p.endswith((".", " ")) for p in parts), f"invalid relative path: {relative}")
    need(not root.is_symlink(), "linked root forbidden")
    cur = root.resolve(strict=True)
    need(cur.is_dir(), "root must be a directory")
    for idx, part in enumerate(parts):
        cur = cur / part
        if not cur.exists() and not cur.is_symlink():
            return None
        need(not cur.is_symlink(), f"symlinks not allowed: {relative}")
        if idx == len(parts) - 1:
            need(cur.is_file() and cur.stat().st_nlink == 1, f"not an unlinked regular file: {relative}")
            need(cur.stat().st_size <= 64 * 1024 * 1024, "file exceeds 64 MiB")
        else:
            need(cur.is_dir(), f"not a directory: {relative}")
    resolved = cur.resolve(strict=True)
    try:
        resolved.relative_to(root.resolve(strict=True))
    except ValueError:
        fail_input(f"path escapes root: {relative}")
    return resolved


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def norm_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def parse_xml_bytes(raw: bytes) -> ET.Element:
    need(len(raw)<=16*1024*1024 and b"\x00" not in raw and b"<!DOCTYPE" not in raw.upper() and b"<!ENTITY" not in raw.upper(), "XML DTD/entities prohibited")
    return ET.fromstring(raw)



def bounded_zip(path: Path):
    zf=zipfile.ZipFile(path, "r")
    infos=zf.infolist()
    if len(infos)>4096 or len({i.filename for i in infos})!=len(infos) or sum(i.file_size for i in infos)>256*1024*1024 or any(i.file_size>64*1024*1024 for i in infos):
        zf.close()
        fail_input("archive size, entries or duplicate member limit exceeded")
    return zf

def extract_docx(path: Path, rel: str) -> list[dict]:
    segs: list[dict] = []
    w_ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    with bounded_zip(path) as zf:
        names = set(zf.namelist())
        need("word/document.xml" in names, f"invalid DOCX: {rel}")
        root = parse_xml_bytes(zf.read("word/document.xml"))
        body = root.find(f"{w_ns}body")
        p_idx = 0
        t_idx = 0
        if body is not None:
            for child in body:
                ln = local_name(child.tag)
                if ln == "p":
                    p_idx += 1
                    txt = norm_ws("".join(t.text or "" for t in child.iter(f"{w_ns}t")))
                    if txt:
                        segs.append({"file": rel, "format": "docx", "locator": f"p{p_idx}", "text": txt})
                elif ln == "tbl":
                    t_idx += 1
                    for r_idx, row in enumerate(child.findall(f"{w_ns}tr"), 1):
                        for c_idx, cell in enumerate(row.findall(f"{w_ns}tc"), 1):
                            tc_pr = cell.find(f"{w_ns}tcPr")
                            if tc_pr is not None:
                                vm = tc_pr.find(f"{w_ns}vMerge")
                                if vm is not None and vm.attrib.get(f"{w_ns}val", "continue") == "continue":
                                    continue
                            txt = norm_ws(" ".join(
                                "".join(t.text or "" for t in p.iter(f"{w_ns}t"))
                                for p in cell.findall(f".//{w_ns}p")
                            ))
                            if txt:
                                segs.append({
                                    "file": rel,
                                    "format": "docx",
                                    "locator": f"table{t_idx}.r{r_idx}c{c_idx}",
                                    "text": txt,
                                })
        if "word/comments.xml" in names:
            croot = parse_xml_bytes(zf.read("word/comments.xml"))
            for c_idx, cm in enumerate(croot.findall(f"{w_ns}comment"), 1):
                cid = cm.attrib.get(f"{w_ns}id", str(c_idx))
                txt = norm_ws("".join(t.text or "" for t in cm.iter(f"{w_ns}t")))
                if txt:
                    segs.append({"file": rel, "format": "docx", "locator": f"comment{cid}", "text": txt})
    return segs


def resolve_zip_rel(base_entry: str, target: str) -> str:
    if target.startswith("/"):
        return target.lstrip("/")
    base_dir = base_entry.rsplit("/", 1)[0] if "/" in base_entry else ""
    parts = (base_dir + "/" + target).split("/")
    out: list[str] = []
    for p in parts:
        if not p or p == ".":
            continue
        if p == "..":
            if out:
                out.pop()
        else:
            out.append(p)
    return "/".join(out)


def extract_pptx(path: Path, rel: str) -> list[dict]:
    segs: list[dict] = []
    a_ns = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
    p_ns = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
    with bounded_zip(path) as zf:
        names = set(zf.namelist())
        slide_entries = []
        for n in names:
            m = re.match(r"^ppt/slides/slide(\d+)\.xml$", n)
            if m:
                slide_entries.append((int(m.group(1)), n))
        slide_entries.sort()
        for s_num, entry in slide_entries:
            sroot = parse_xml_bytes(zf.read(entry))
            sh_idx = 0
            tbl_idx = 0
            for elem in sroot.iter():
                ln = local_name(elem.tag)
                if ln == "sp":
                    sh_idx += 1
                    paras = []
                    for p in elem.findall(f".//{a_ns}p"):
                        pt = norm_ws("".join(t.text or "" for t in p.iter(f"{a_ns}t")))
                        if pt:
                            paras.append(pt)
                    txt = norm_ws(" ".join(paras))
                    if txt:
                        segs.append({
                            "file": rel,
                            "format": "pptx",
                            "locator": f"slide{s_num}#shape{sh_idx}",
                            "text": txt,
                        })
                elif ln == "tbl":
                    tbl_idx += 1
                    for r_idx, row in enumerate(elem.findall(f"{a_ns}tr"), 1):
                        for c_idx, cell in enumerate(row.findall(f"{a_ns}tc"), 1):
                            if cell.attrib.get("hMerge") == "1" or cell.attrib.get("vMerge") == "1":
                                continue
                            txt = norm_ws(" ".join(
                                "".join(t.text or "" for t in p.iter(f"{a_ns}t"))
                                for p in cell.findall(f".//{a_ns}p")
                            ))
                            if txt:
                                segs.append({
                                    "file": rel,
                                    "format": "pptx",
                                    "locator": f"slide{s_num}#table{tbl_idx}.r{r_idx}c{c_idx}",
                                    "text": txt,
                                })
            rels_entry = f"ppt/slides/_rels/slide{s_num}.xml.rels"
            if rels_entry in names:
                rroot = parse_xml_bytes(zf.read(rels_entry))
                for rel_el in rroot:
                    if local_name(rel_el.tag) != "Relationship":
                        continue
                    rtype = rel_el.attrib.get("Type", "")
                    target = rel_el.attrib.get("Target", "")
                    if not target or rel_el.attrib.get("TargetMode") == "External":
                        continue
                    resolved = resolve_zip_rel(f"ppt/slides/slide{s_num}.xml", target)
                    if rtype.endswith("/notesSlide") and resolved in names:
                        nroot = parse_xml_bytes(zf.read(resolved))
                        note_parts = []
                        for sp in nroot.findall(f".//{p_ns}sp"):
                            ph = sp.find(f".//{p_ns}ph")
                            if ph is not None and ph.attrib.get("type") in ("sldNum", "SLDNUM", "sldImg"):
                                continue
                            pt = norm_ws(" ".join(
                                "".join(t.text or "" for t in p.iter(f"{a_ns}t"))
                                for p in sp.findall(f".//{a_ns}p")
                            ))
                            if pt:
                                note_parts.append(pt)
                        ntxt = norm_ws(" ".join(note_parts))
                        if ntxt:
                            segs.append({
                                "file": rel,
                                "format": "pptx",
                                "locator": f"slide{s_num}#notes",
                                "text": ntxt,
                            })
                    elif rtype.endswith("/comments") and resolved in names:
                        croot = parse_xml_bytes(zf.read(resolved))
                        for c_idx, cm in enumerate(croot.iter(), 1):
                            if local_name(cm.tag) == "cm":
                                ctxt = norm_ws("".join(cm.itertext()))
                                if ctxt:
                                    segs.append({
                                        "file": rel,
                                        "format": "pptx",
                                        "locator": f"slide{s_num}#comment{c_idx}",
                                        "text": ctxt,
                                    })
    return segs


def extract_pdf(path: Path, rel: str) -> list[dict]:
    segs: list[dict] = []
    pages_text: list[str] = []
    try:
        import pypdf
        reader = pypdf.PdfReader(str(path))
        for page in reader.pages:
            pages_text.append(page.extract_text() or "")
    except ImportError:
        try:
            import pdfplumber
            with pdfplumber.open(str(path)) as pdf:
                for page in pdf.pages:
                    pages_text.append(page.extract_text() or "")
        except ImportError:
            fail_input("PDF extraction requires pypdf or pdfplumber")
    for p_num, raw_page in enumerate(pages_text, 1):
        lines = [norm_ws(ln) for ln in raw_page.splitlines() if norm_ws(ln)]
        if not lines:
            continue
        # Join soft-wrapped PDF lines into paragraph blocks while keeping starting line index
        blocks: list[tuple[int, int, str]] = []
        cur_start = 1
        cur_parts: list[str] = []
        for l_idx, ln in enumerate(lines, 1):
            if not cur_parts:
                cur_start = l_idx
                cur_parts.append(ln)
            else:
                prev = cur_parts[-1]
                # Join across soft wrap if previous line didn't end with sentence punctuation
                if not re.search(r"[。！？；.!?;]$", prev):
                    sep = "" if (re.search(r"[\u4e00-\u9fff]$", prev) and re.match(r"^[\u4e00-\u9fff]", ln)) else " "
                    cur_parts.append(sep + ln)
                else:
                    blocks.append((cur_start, l_idx - 1, norm_ws("".join(cur_parts))))
                    cur_start = l_idx
                    cur_parts = [ln]
        if cur_parts:
            blocks.append((cur_start, len(lines), norm_ws("".join(cur_parts))))
        for b_start, b_end, b_txt in blocks:
            loc = f"page{p_num}#line{b_start}" if b_start == b_end else f"page{p_num}#line{b_start}-{b_end}"
            segs.append({"file": rel, "format": "pdf", "locator": loc, "text": b_txt})
    return segs


class _HtmlExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_style = False
        self.in_script = False
        self.script_chunks: list[tuple[int, str]] = []
        self.in_table = 0
        self.table_id = 0
        self.row_id = 0
        self.col_id = 0
        self.in_cell = False
        self.cell_buf: list[str] = []
        self.text_buf: list[str] = []
        self.text_line = 1
        self.segs: list[tuple[str, str]] = []

    def _flush_text(self) -> None:
        txt = norm_ws(" ".join(self.text_buf))
        if txt:
            self.segs.append((f"html#line{self.text_line}", txt))
        self.text_buf.clear()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t == "style":
            self._flush_text()
            self.in_style = True
        elif t == "script":
            self._flush_text()
            self.in_script = True
        elif t == "table":
            self._flush_text()
            self.in_table += 1
            if self.in_table == 1:
                self.table_id += 1
                self.row_id = 0
        elif t == "tr" and self.in_table == 1:
            self.row_id += 1
            self.col_id = 0
        elif t in ("td", "th") and self.in_table == 1:
            self.col_id += 1
            self.in_cell = True
            self.cell_buf.clear()
        elif t in ("p", "div", "section", "article", "li", "h1", "h2", "h3", "h4", "h5", "h6", "dt", "dd", "figcaption", "caption"):
            if not self.in_cell:
                self._flush_text()
                self.text_line = self.getpos()[0]

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "style":
            self.in_style = False
        elif t == "script":
            self.in_script = False
        elif t in ("td", "th") and self.in_table == 1 and self.in_cell:
            txt = norm_ws(" ".join(self.cell_buf))
            if txt:
                self.segs.append((f"table{self.table_id}.r{self.row_id}c{self.col_id}", txt))
            self.cell_buf.clear()
            self.in_cell = False
        elif t == "table" and self.in_table > 0:
            self.in_table -= 1
        elif t in ("p", "div", "section", "article", "li", "h1", "h2", "h3", "h4", "h5", "h6", "dt", "dd", "figcaption", "caption"):
            if not self.in_cell:
                self._flush_text()

    def handle_data(self, data: str) -> None:
        if self.in_style:
            return
        if self.in_script:
            self.script_chunks.append((self.getpos()[0], data))
            return
        if self.in_cell:
            self.cell_buf.append(data)
        else:
            if not self.text_buf:
                self.text_line = self.getpos()[0]
            self.text_buf.append(data)


def extract_html(path: Path, rel: str) -> list[dict]:
    raw = path.read_text(encoding="utf-8-sig")
    cleaned = BASE64_URI_RE.sub("<DATA_URI>", raw)
    cleaned = BASE64_STR_RE.sub('"<BASE64_BLOB>"', cleaned)
    parser = _HtmlExtractor()
    parser.feed(cleaned)
    parser._flush_text()
    segs = [{"file": rel, "format": "html", "locator": loc, "text": txt} for loc, txt in parser.segs]
    # Extract readable string literals & named parameter assignments inside <script>
    str_lit_re = re.compile(r'"([^"\\\n]{2,400})"|\'([^\'\\\n]{2,400})\'')
    for start_line, chunk in parser.script_chunks:
        for offset, line in enumerate(chunk.splitlines()):
            lno = start_line + offset
            s_line = line.strip()
            if not s_line or "<BASE64_BLOB>" in s_line and len(s_line) < 30:
                continue
            lits = []
            for m in str_lit_re.finditer(line):
                val = (m.group(1) or m.group(2) or "").strip()
                if val and val != "<BASE64_BLOB>" and (re.search(r"[\u4e00-\u9fff]", val) or NUM_UNIT_RE.search(val)):
                    lits.append(val)
            if lits:
                segs.append({
                    "file": rel,
                    "format": "html",
                    "locator": f"script#line{lno}",
                    "text": " | ".join(lits),
                })
            elif re.match(r"^(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=", s_line) and len(s_line) <= 240:
                segs.append({
                    "file": rel,
                    "format": "html",
                    "locator": f"script#line{lno}",
                    "text": s_line,
                })
    return segs


def extract_xlsx(path: Path, rel: str) -> list[dict]:
    segs: list[dict] = []
    main_ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    r_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
    with bounded_zip(path) as zf:
        names = set(zf.namelist())
        shared: list[str] = []
        if "xl/sharedStrings.xml" in names:
            sroot = parse_xml_bytes(zf.read("xl/sharedStrings.xml"))
            for si in sroot.findall(f"{main_ns}si"):
                shared.append("".join(t.text or "" for t in si.iter(f"{main_ns}t")))
        rels_map: dict[str, str] = {}
        if "xl/_rels/workbook.xml.rels" in names:
            rroot = parse_xml_bytes(zf.read("xl/_rels/workbook.xml.rels"))
            for rel_el in rroot:
                if local_name(rel_el.tag) == "Relationship":
                    rels_map[rel_el.attrib.get("Id", "")] = resolve_zip_rel("xl/workbook.xml", rel_el.attrib.get("Target", ""))
        wb = parse_xml_bytes(zf.read("xl/workbook.xml"))
        for sh in wb.findall(f".//{main_ns}sheet"):
            sh_name = sh.attrib.get("name", "Sheet")
            rid = sh.attrib.get(f"{r_ns}id", "")
            target = rels_map.get(rid, "")
            if target not in names:
                continue
            wroot = parse_xml_bytes(zf.read(target))
            headers: dict[str, str] = {}
            for r_idx, row in enumerate(wroot.findall(f".//{main_ns}row"), 1):
                rnum = int(row.attrib.get("r", str(r_idx)))
                row_pairs = []
                for c in row.findall(f"{main_ns}c"):
                    ref = c.attrib.get("r", f"R{rnum}")
                    col_letters = re.sub(r"\d+", "", ref)
                    ctype = c.attrib.get("t", "")
                    v_el = c.find(f"{main_ns}v")
                    is_el = c.find(f"{main_ns}is")
                    val = ""
                    if ctype == "s" and v_el is not None and (v_el.text or "").isdigit():
                        idx = int(v_el.text)
                        val = shared[idx] if 0 <= idx < len(shared) else ""
                    elif ctype == "inlineStr" and is_el is not None:
                        val = "".join(t.text or "" for t in is_el.iter(f"{main_ns}t"))
                    elif v_el is not None and v_el.text is not None:
                        val = v_el.text
                    val = norm_ws(val)
                    if rnum == 1 and val:
                        headers[col_letters] = val
                    if val:
                        label = headers.get(col_letters, col_letters)
                        row_pairs.append(f"{label}={val}" if rnum > 1 and col_letters in headers else val)
                        segs.append({
                            "file": rel,
                            "format": "xlsx",
                            "locator": f"sheet({sh_name})!{ref}",
                            "text": f"{label}: {val}" if rnum > 1 and col_letters in headers else val,
                        })
                if row_pairs:
                    segs.append({
                        "file": rel,
                        "format": "xlsx",
                        "locator": f"sheet({sh_name})!row{rnum}",
                        "text": " ; ".join(row_pairs),
                    })
    return segs


def extract_csv(path: Path, rel: str, delim: str = ",") -> list[dict]:
    segs: list[dict] = []
    raw = path.read_text(encoding="utf-8-sig")
    rows = list(csv.reader(io.StringIO(raw), delimiter=delim))
    if not rows:
        return segs
    headers = [norm_ws(h) for h in rows[0]]
    segs.append({"file": rel, "format": "csv", "locator": "row1(header)", "text": ", ".join(headers)})
    for r_idx, row in enumerate(rows[1:], 2):
        pairs = []
        for c_idx, cell in enumerate(row):
            val = norm_ws(cell)
            if not val:
                continue
            col = headers[c_idx] if c_idx < len(headers) and headers[c_idx] else f"col{c_idx + 1}"
            pairs.append(f"{col}={val}")
        if pairs:
            segs.append({"file": rel, "format": "csv", "locator": f"row{r_idx}", "text": " ; ".join(pairs)})
    return segs


def extract_text(path: Path, rel: str) -> list[dict]:
    segs: list[dict] = []
    for lno, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        txt = norm_ws(line)
        if txt:
            segs.append({"file": rel, "format": path.suffix.lstrip(".").lower() or "txt", "locator": f"line{lno}", "text": txt})
    return segs


def extract_segments(path: Path, rel: str) -> list[dict]:
    ext = path.suffix.lower()
    if ext == ".docx":
        return extract_docx(path, rel)
    if ext == ".pptx":
        return extract_pptx(path, rel)
    if ext == ".pdf":
        return extract_pdf(path, rel)
    if ext in (".html", ".htm"):
        return extract_html(path, rel)
    if ext == ".xlsx":
        return extract_xlsx(path, rel)
    if ext == ".csv":
        return extract_csv(path, rel, ",")
    if ext == ".tsv":
        return extract_csv(path, rel, "\t")
    if ext in (".md", ".txt"):
        return extract_text(path, rel)
    fail_input("unsupported format: " + ext)


def parse_numbers(text: str) -> list[dict]:
    out = []
    for m in NUM_UNIT_RE.finditer(text):
        val = float(m.group(1).replace(",", "").replace("−", "-"))
        need(math.isfinite(val), "numeric overflow in extracted value")
        out.append({"value": val, "unit": m.group(2), "raw": m.group(0), "pos": m.start()})
    return out


def cmd_scan(root: Path, query: str, files: list[str]) -> None:
    need(0 < len(files) <= 128 and len(set(files))==len(files), "1–128 distinct relative file paths required")
    need(len(query)<=512, "query too long")
    try:
        rx = re.compile(query, re.IGNORECASE)
    except re.error as exc:
        fail_input(f"invalid regex query: {exc}")
    matches = []
    files_without_match = []
    missing_files = []
    total_segs = 0
    for rel_raw in files:
        rel = rel_raw.replace("\\", "/")
        p = safe_file(root, rel)
        if p is None:
            missing_files.append(rel)
            continue
        segs = extract_segments(p, rel)
        total_segs += len(segs)
        hit = False
        for seg in segs:
            if rx.search(seg["text"]):
                hit = True
                matches.append({
                    "file": seg["file"],
                    "format": seg["format"],
                    "locator": seg["locator"],
                    "text": seg["text"],
                    "numbers": [{k: v for k, v in n.items() if k != "pos"} for n in parse_numbers(seg["text"])],
                })
        if not hit:
            files_without_match.append(rel)
    res = {
        "query": query,
        "filesRequested": len(files),
        "segmentsScanned": total_segs,
        "matches": matches,
        "filesWithoutMatch": files_without_match,
        "missingFiles": missing_files,
    }
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(1 if missing_files or not matches else 0)


def cmd_audit(root: Path, spec_path: Path) -> None:
    try:
        spec = json.loads(spec_path.read_text(encoding="utf-8-sig"))
    except Exception as exc:
        fail_input(f"cannot read JSON spec: {exc}")
    need(isinstance(spec, dict), "spec must be a JSON object")
    files = spec.get("files")
    params = spec.get("parameters")
    need(isinstance(files, list) and 0 < len(files) <= 128 and all(isinstance(x, str) and x.strip() for x in files), "files array required")
    need(isinstance(params, list) and 0 < len(params) <= 128, "1–128 parameters required")

    conversions: dict[tuple[str, str], tuple[float, float]] = {}
    for c in spec.get("conversions", []):
        need(
            isinstance(c, dict)
            and isinstance(c.get("from"), str)
            and isinstance(c.get("to"), str)
            and isinstance(c.get("scale"), (int, float))
            and math.isfinite(c["scale"]) and c["scale"] > 0 and math.isfinite(c.get("offset",0)),
            "invalid conversion entry",
        )
        need((c["from"], c["to"]) not in conversions, "duplicate conversion")
        conversions[(c["from"], c["to"])] = (float(c["scale"]), float(c.get("offset", 0.0)))

    file_segments: dict[str, list[dict]] = {}
    missing_files: list[str] = []
    norm_files: list[str] = []
    seen_files: set[str] = set()
    for f in files:
        rel = f.replace("\\", "/")
        key_f = rel.lower() if os.name == "nt" else rel
        need(key_f not in seen_files, f"duplicate file in spec: {rel}")
        seen_files.add(key_f)
        norm_files.append(rel)
        p = safe_file(root, rel)
        if p is None:
            missing_files.append(rel)
        else:
            file_segments[rel] = extract_segments(p, rel)

    occurrences: list[dict] = []
    mismatches: list[dict] = []
    not_found: list[dict] = []
    compare_observed: list[dict] = []
    compare_baseline: list[dict] = []

    for param in params:
        need(isinstance(param, dict) and isinstance(param.get("id"), str), "parameter id required")
        pid = param["id"]
        subj_rx = re.compile(param["subjectPattern"]) if param.get("subjectPattern") else None
        excl_rx = re.compile(param["excludeClausePattern"]) if param.get("excludeClausePattern") else None
        allowed_units = set(param["units"]) if isinstance(param.get("units"), list) else None
        datums = param.get("datums")
        need(isinstance(datums, list) and len(datums) > 0, f"datums required for {pid}")
        compiled_datums = []
        for d in datums:
            need(
                isinstance(d, dict)
                and isinstance(d.get("datum"), str)
                and isinstance(d.get("key"), str)
                and isinstance(d.get("pattern"), str)
                and isinstance(d.get("expected"), (int, float)) and not isinstance(d["expected"], bool) and math.isfinite(d["expected"])
                and isinstance(d.get("unit"), str),
                f"invalid datum in {pid}",
            )
            need(all(isinstance(d.get(t,0),(int,float)) and math.isfinite(d.get(t,0)) and d.get(t,0)>=0 for t in ("abs_tol","rel_tol")), "invalid tolerance")
            compiled_datums.append({
                **d,
                "_rx": re.compile(d["pattern"]),
                "abs_tol": float(d.get("abs_tol", 0.0)),
                "rel_tol": float(d.get("rel_tol", 0.0)),
            })

        req_files = [x.replace("\\", "/") for x in param.get("requiredIn", norm_files if param.get("requireAllFiles", False) else [])]
        found_by_file_key: set[tuple[str, str]] = set()

        for rel, segs in file_segments.items():
            for seg in segs:
                # Split into sentences; track subject and datum clause-by-clause in reading order
                sentences = [s.strip() for s in re.split(r"[。！？!?\n]+", seg["text"]) if s.strip()]
                carry_subject = False
                carry_datum = None
                reset_kws = param.get("resetSubjectKeywords", [])
                for sent in sentences:
                    subclauses = [sc.strip() for sc in re.split(r"[，；;]+|(?<!\d),|,(?!\d{3}(?:[,.eE]|\s|$))", sent) if sc.strip()]
                    is_elliptical_adopt = bool(re.match(r"^(?:试验|实际|本次|设计|模型|计算)?(?:取|采用)", sent))
                    active_subj = carry_subject and is_elliptical_adopt and (subj_rx is None or not bool(subj_rx.search(sent)))
                    local_datum = carry_datum if active_subj else None
                    for sc in subclauses:
                        sc_has_subj = True if subj_rx is None else bool(subj_rx.search(sc))
                        if sc_has_subj:
                            active_subj = True
                        elif any(kw in sc for kw in reset_kws):
                            active_subj = False
                            local_datum = None
                        # Update datum if a datum pattern matches in this subclause
                        sc_datum = None
                        best_pos = -1
                        for cd in compiled_datums:
                            for dm in cd["_rx"].finditer(sc):
                                if dm.start() >= best_pos:
                                    best_pos = dm.start()
                                    sc_datum = cd
                        if sc_datum is not None and active_subj:
                            local_datum = sc_datum
                        if not active_subj or local_datum is None:
                            continue
                        if excl_rx and excl_rx.search(sc):
                            continue
                        nums = parse_numbers(sc)
                        for n in nums:
                            if allowed_units is not None and n["unit"] not in allowed_units:
                                continue
                            actual_val = n["value"]
                            exp_unit = local_datum["unit"]
                            unit_ok = True
                            if n["unit"] != exp_unit:
                                conv = conversions.get((n["unit"], exp_unit))
                                if conv is None:
                                    unit_ok = False
                                else:
                                    actual_val = actual_val * conv[0] + conv[1]
                            exp_val = float(local_datum["expected"])
                            tol = max(local_datum["abs_tol"], abs(exp_val) * local_datum["rel_tol"])
                            diff = (actual_val - exp_val) if unit_ok else None
                            status = "incompatible-unit" if not unit_ok else ("match" if abs(diff) <= tol else "mismatch")
                            occ_id = f"{local_datum['key']}@{rel}#{seg['locator']}#{len(occurrences)+1}"
                            occ = {
                                "parameter": pid,
                                "key": local_datum["key"],
                                "datum": local_datum["datum"],
                                "file": rel,
                                "locator": f"{rel}#{seg['locator']}",
                                "observedRaw": n["raw"],
                                "observedValue": n["value"],
                                "observedUnit": n["unit"],
                                "convertedValue": actual_val if unit_ok else None,
                                "expectedValue": exp_val,
                                "expectedUnit": exp_unit,
                                "difference": diff,
                                "tolerance": tol,
                                "status": status,
                                "excerpt": sc,
                            }
                            occurrences.append(occ)
                            found_by_file_key.add((rel, local_datum["key"]))
                            if status != "match":
                                mismatches.append(occ)
                            compare_baseline.append({
                                "key": occ_id,
                                "value": exp_val,
                                "unit": exp_unit,
                                "locator": f"spec:{pid}:{local_datum['datum']}",
                                "abs_tol": local_datum["abs_tol"],
                                "rel_tol": local_datum["rel_tol"],
                            })
                            compare_observed.append({
                                "key": occ_id,
                                "value": n["value"],
                                "unit": n["unit"],
                                "locator": f"{rel}#{seg['locator']}",
                            })
                    carry_subject = active_subj
                    carry_datum = local_datum if active_subj else None

        for rf in req_files:
            if rf in missing_files:
                continue
            for cd in compiled_datums:
                if (rf, cd["key"]) not in found_by_file_key:
                    not_found.append({
                        "parameter": pid,
                        "key": cd["key"],
                        "datum": cd["datum"],
                        "file": rf,
                    })

    ok = len(missing_files) == 0 and len(mismatches) == 0 and (
        not spec.get("failOnNotFound", True) or len(not_found) == 0
    ) and len(occurrences) > 0
    out = {
        "valid": ok,
        "filesScanned": len(file_segments),
        "missingFiles": missing_files,
        "occurrencesCount": len(occurrences),
        "mismatchesCount": len(mismatches),
        "notFoundCount": len(not_found),
        "occurrences": occurrences,
        "mismatches": mismatches,
        "notFound": not_found,
        "compareBundle": {
            "baseline": compare_baseline,
            "observed": compare_observed,
            "conversions": spec.get("conversions", []),
        },
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))
    sys.exit(0 if ok else 1)


def main() -> None:
    parser = argparse.ArgumentParser(description="Multi-format read-only parameter extractor")
    sub = parser.add_subparsers(dest="cmd")
    p_scan = sub.add_parser("scan", help="Scan files for regex matches and extract numbers with locators")
    p_scan.add_argument("root", help="Approved root directory")
    p_scan.add_argument("query", help="Regex pattern to search")
    p_scan.add_argument("files", nargs="+", help="Explicit relative file paths under root")

    p_audit = sub.add_parser("audit", help="Extract and check datum-qualified parameters across documents")
    p_audit.add_argument("root", help="Approved root directory")
    p_audit.add_argument("spec", help="JSON parameter extraction & check specification")

    args = parser.parse_args()
    if args.cmd not in ("scan", "audit"):
        fail_input("usage: extract.py scan ROOT REGEX FILE... | extract.py audit ROOT SPEC.json")
    root = Path(args.root)
    need(root.exists() and root.is_dir(), f"root directory not found: {args.root}")
    if args.cmd == "scan":
        cmd_scan(root, args.query, args.files)
    else:
        spec_p = Path(args.spec)
        if spec_p.is_absolute():
            need(spec_p.is_relative_to(root.absolute()), "spec must be under root")
            spec_p = spec_p.relative_to(root.absolute())
        spec_p = safe_file(root, spec_p.as_posix())
        need(spec_p is not None and spec_p.suffix.lower()==".json", "readable JSON spec required")
        cmd_audit(root, spec_p)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, re.error, zipfile.BadZipFile, ET.ParseError) as exc:
        fail_input("invalid or unsupported document or specification: "+type(exc).__name__)
