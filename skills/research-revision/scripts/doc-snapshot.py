#!/usr/bin/env python3
"""Read-only OOXML object snapshot for .pptx and .docx files.
Inventories text, numbers, table cells, formulas, embedded image hashes, speaker notes and comments
by stable page/slide and object identifiers so unauthorized edits outside scope are pinpointed accurately.
"""
from __future__ import annotations
import argparse, hashlib, json, re, sys, zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

NUM_RE = re.compile(
    r"(?<![A-Za-z0-9_.+\-−])(?<![0-9],)([+\-−]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE][+\-−]?\d+)?)(?:\s*(kN·m|kN\*m|N·m|Nm|kN|N|MPa|kPa|Pa|mm|cm|m|kg|g|°|deg|%))?(?![A-Za-z0-9_])"
)


def fail(msg: str) -> None:
    sys.stderr.write(f"Invalid input: {msg}\n")
    sys.exit(2)


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def norm_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def parse_xml(raw: bytes) -> ET.Element:
    if len(raw)>16*1024*1024 or b"\x00" in raw or b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        fail("XML DTD/entities prohibited")
    return ET.fromstring(raw)


def resolve_zip_rel(base_entry: str, target: str) -> str:
    if target.startswith("/"):
        return target.lstrip("/")
    base_dir = base_entry.rsplit("/", 1)[0] if "/" in base_entry else ""
    out: list[str] = []
    for p in (base_dir + "/" + target).split("/"):
        if not p or p == ".":
            continue
        if p == "..":
            if out:
                out.pop()
        else:
            out.append(p)
    return "/".join(out)


def extract_numbers(text: str) -> list[str]:
    tokens = []
    for m in NUM_RE.finditer(text):
        num = m.group(1)
        unit = m.group(2) or ""
        tokens.append(f"{num} {unit}".strip())
    return tokens


def add_item(items: list[dict], seen_ids: set[str], page: str, obj_name: str, kind: str, value) -> None:
    base_id = f"{page}#{obj_name}"
    item_id = base_id
    suffix = 2
    while item_id in seen_ids:
        item_id = f"{base_id}_{suffix}"
        suffix += 1
    seen_ids.add(item_id)
    items.append({
        "id": item_id,
        "page": page,
        "object": obj_name,
        "kind": kind,
        "value": value,
    })



def bounded_zip(path: Path):
    zf=zipfile.ZipFile(path, "r")
    infos=zf.infolist()
    if len(infos)>4096 or len({i.filename for i in infos})!=len(infos) or sum(i.file_size for i in infos)>256*1024*1024 or any(i.file_size>64*1024*1024 for i in infos):
        zf.close()
        fail("archive size, entries or duplicate member limit exceeded")
    return zf

def snapshot_pptx(path: Path) -> list[dict]:
    items: list[dict] = []
    seen_ids: set[str] = set()
    a_ns = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
    p_ns = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
    r_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
    m_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"

    with bounded_zip(path) as zf:
        names = set(zf.namelist())
        media_hashes: dict[str, str] = {}

        def media_sha(entry_name: str) -> str:
            if entry_name not in media_hashes:
                media_hashes[entry_name] = hashlib.sha256(zf.read(entry_name)).hexdigest() if entry_name in names else "missing"
            return media_hashes[entry_name]

        # Resolve presentation slide order from ppt/presentation.xml when present
        slide_entries: list[tuple[int, str]] = []
        if "ppt/presentation.xml" in names and "ppt/_rels/presentation.xml.rels" in names:
            rroot = parse_xml(zf.read("ppt/_rels/presentation.xml.rels"))
            rmap = {
                el.attrib.get("Id", ""): resolve_zip_rel("ppt/presentation.xml", el.attrib.get("Target", ""))
                for el in rroot if local_name(el.tag) == "Relationship"
            }
            proot = parse_xml(zf.read("ppt/presentation.xml"))
            sld_ids = proot.findall(f".//{p_ns}sldId")
            for idx, s_el in enumerate(sld_ids, 1):
                target = rmap.get(s_el.attrib.get(f"{r_ns}id", ""), "")
                if target in names:
                    slide_entries.append((idx, target))
        if not slide_entries:
            for n in sorted(names):
                m = re.match(r"^ppt/slides/slide(\d+)\.xml$", n)
                if m:
                    slide_entries.append((int(m.group(1)), n))
            slide_entries.sort()

        for s_num, entry in slide_entries:
            page = f"slide{s_num}"
            sroot = parse_xml(zf.read(entry))
            rels_name = entry.rsplit("/", 1)[0] + "/_rels/" + entry.rsplit("/", 1)[-1] + ".rels"
            rels_map: dict[str, tuple[str, str]] = {}
            if rels_name in names:
                rroot = parse_xml(zf.read(rels_name))
                for rel_el in rroot:
                    if local_name(rel_el.tag) == "Relationship":
                        rid = rel_el.attrib.get("Id", "")
                        rtype = rel_el.attrib.get("Type", "")
                        tgt = rel_el.attrib.get("Target", "")
                        if rel_el.attrib.get("TargetMode") != "External":
                            tgt = resolve_zip_rel(entry, tgt)
                        rels_map[rid] = (rtype, tgt)

            sp_seq = 0
            pic_seq = 0
            gf_seq = 0
            math_seq = 0
            for elem in sroot.iter():
                ln = local_name(elem.tag)
                if ln == "sp":
                    sp_seq += 1
                    cnv = elem.find(f".//{p_ns}cNvPr")
                    cid = cnv.attrib.get("id", str(sp_seq)) if cnv is not None else str(sp_seq)
                    paras = []
                    for p in elem.findall(f".//{a_ns}p"):
                        pt = norm_ws("".join(t.text or "" for t in p.iter(f"{a_ns}t")))
                        if pt:
                            paras.append(pt)
                    txt = "\n".join(paras)
                    if txt:
                        add_item(items, seen_ids, page, f"shape(id{cid}).text", "text", txt)
                        nums = extract_numbers(txt)
                        if nums:
                            add_item(items, seen_ids, page, f"shape(id{cid}).numbers", "number", nums)
                elif ln == "graphicFrame":
                    gf_seq += 1
                    cnv = elem.find(f".//{p_ns}cNvPr")
                    cid = cnv.attrib.get("id", str(gf_seq)) if cnv is not None else str(gf_seq)
                    tbl = elem.find(f".//{a_ns}tbl")
                    if tbl is not None:
                        for r_idx, row in enumerate(tbl.findall(f"{a_ns}tr"), 1):
                            for c_idx, cell in enumerate(row.findall(f"{a_ns}tc"), 1):
                                if cell.attrib.get("hMerge") == "1" or cell.attrib.get("vMerge") == "1":
                                    continue
                                ctxt = norm_ws(" ".join(
                                    "".join(t.text or "" for t in p.iter(f"{a_ns}t"))
                                    for p in cell.findall(f".//{a_ns}p")
                                ))
                                add_item(items, seen_ids, page, f"table(id{cid}).r{r_idx}c{c_idx}.text", "table-cell", ctxt)
                                nums = extract_numbers(ctxt)
                                if nums:
                                    add_item(items, seen_ids, page, f"table(id{cid}).r{r_idx}c{c_idx}.numbers", "number", nums)
                elif ln == "pic":
                    pic_seq += 1
                    cnv = elem.find(f".//{p_ns}cNvPr")
                    cid = cnv.attrib.get("id", str(pic_seq)) if cnv is not None else str(pic_seq)
                    blip = elem.find(f".//{a_ns}blip")
                    rid = blip.attrib.get(f"{r_ns}embed", "") if blip is not None else ""
                    tgt = rels_map.get(rid, ("", ""))[1]
                    xfrm = elem.find(f".//{a_ns}xfrm")
                    off = xfrm.find(f"{a_ns}off") if xfrm is not None else None
                    ext = xfrm.find(f"{a_ns}ext") if xfrm is not None else None
                    geom = {
                        "target": tgt,
                        "sha256": media_sha(tgt) if tgt else "none",
                        "x": off.attrib.get("x") if off is not None else None,
                        "y": off.attrib.get("y") if off is not None else None,
                        "cx": ext.attrib.get("cx") if ext is not None else None,
                        "cy": ext.attrib.get("cy") if ext is not None else None,
                    }
                    add_item(items, seen_ids, page, f"image(id{cid})", "image", geom)
                elif elem.tag == f"{m_ns}oMath":
                    math_seq += 1
                    mtxt = norm_ws("".join(elem.itertext()))
                    add_item(items, seen_ids, page, f"formula{math_seq}", "formula", {
                        "text": mtxt,
                        "xmlSha256": hashlib.sha256(ET.tostring(elem, encoding="utf-8")).hexdigest(),
                    })

            # Speaker notes & slide comments via slide relationships
            for rid, (rtype, tgt) in sorted(rels_map.items()):
                if rtype.endswith("/notesSlide") and tgt in names:
                    nroot = parse_xml(zf.read(tgt))
                    nparts = []
                    for sp in nroot.findall(f".//{p_ns}sp"):
                        ph = sp.find(f".//{p_ns}ph")
                        if ph is not None and ph.attrib.get("type") in ("sldNum", "SLDNUM", "sldImg"):
                            continue
                        pt = norm_ws(" ".join(
                            "".join(t.text or "" for t in p.iter(f"{a_ns}t"))
                            for p in sp.findall(f".//{a_ns}p")
                        ))
                        if pt:
                            nparts.append(pt)
                    ntxt = "\n".join(nparts)
                    if ntxt:
                        add_item(items, seen_ids, page, "notes.text", "notes", ntxt)
                        nums = extract_numbers(ntxt)
                        if nums:
                            add_item(items, seen_ids, page, "notes.numbers", "number", nums)
                elif rtype.endswith("/comments") and tgt in names:
                    croot = parse_xml(zf.read(tgt))
                    c_seq = 0
                    for cm in croot.iter():
                        if local_name(cm.tag) == "cm":
                            c_seq += 1
                            cidx = cm.attrib.get("idx", str(c_seq))
                            ctxt = norm_ws("".join(cm.itertext()))
                            add_item(items, seen_ids, page, f"comment{cidx}", "comment", {
                                "authorId": cm.attrib.get("authorId", ""),
                                "idx": cidx,
                                "text": ctxt,
                            })
    return items


def snapshot_docx(path: Path) -> list[dict]:
    items: list[dict] = []
    seen_ids: set[str] = set()
    w_ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    m_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
    a_ns = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
    r_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"

    with bounded_zip(path) as zf:
        names = set(zf.namelist())
        if "word/document.xml" not in names:
            fail("Missing word/document.xml")
        rels_map: dict[str, str] = {}
        if "word/_rels/document.xml.rels" in names:
            rroot = parse_xml(zf.read("word/_rels/document.xml.rels"))
            for rel_el in rroot:
                if local_name(rel_el.tag) == "Relationship" and rel_el.attrib.get("TargetMode") != "External":
                    rels_map[rel_el.attrib.get("Id", "")] = resolve_zip_rel("word/document.xml", rel_el.attrib.get("Target", ""))

        root = parse_xml(zf.read("word/document.xml"))
        body = root.find(f"{w_ns}body")
        sec_idx = 1
        p_idx = 0
        t_idx = 0
        if body is not None:
            for child in body:
                ln = local_name(child.tag)
                page = f"section{sec_idx}"
                if ln == "p":
                    p_idx += 1
                    txt = norm_ws("".join(t.text or "" for t in child.iter(f"{w_ns}t")))
                    if txt:
                        add_item(items, seen_ids, page, f"p{p_idx}.text", "text", txt)
                        nums = extract_numbers(txt)
                        if nums:
                            add_item(items, seen_ids, page, f"p{p_idx}.numbers", "number", nums)
                    for f_idx, om in enumerate(child.findall(f".//{m_ns}oMath"), 1):
                        add_item(items, seen_ids, page, f"p{p_idx}.formula{f_idx}", "formula", {
                            "text": norm_ws("".join(om.itertext())),
                            "xmlSha256": hashlib.sha256(ET.tostring(om, encoding="utf-8")).hexdigest(),
                        })
                    for i_idx, blip in enumerate(child.findall(f".//{a_ns}blip"), 1):
                        rid = blip.attrib.get(f"{r_ns}embed", "")
                        tgt = rels_map.get(rid, "")
                        sha = hashlib.sha256(zf.read(tgt)).hexdigest() if tgt in names else "missing"
                        add_item(items, seen_ids, page, f"p{p_idx}.image{i_idx}", "image", {"target": tgt, "sha256": sha})
                    if child.find(f".//{w_ns}sectPr") is not None:
                        sec_idx += 1
                elif ln == "tbl":
                    t_idx += 1
                    for r_idx, row in enumerate(child.findall(f"{w_ns}tr"), 1):
                        for c_idx, cell in enumerate(row.findall(f"{w_ns}tc"), 1):
                            tc_pr = cell.find(f"{w_ns}tcPr")
                            if tc_pr is not None:
                                vm = tc_pr.find(f"{w_ns}vMerge")
                                if vm is not None and vm.attrib.get(f"{w_ns}val", "continue") == "continue":
                                    continue
                            ctxt = norm_ws(" ".join(
                                "".join(t.text or "" for t in p.iter(f"{w_ns}t"))
                                for p in cell.findall(f".//{w_ns}p")
                            ))
                            add_item(items, seen_ids, page, f"table{t_idx}.r{r_idx}c{c_idx}.text", "table-cell", ctxt)
                            nums = extract_numbers(ctxt)
                            if nums:
                                add_item(items, seen_ids, page, f"table{t_idx}.r{r_idx}c{c_idx}.numbers", "number", nums)

        if "word/comments.xml" in names:
            croot = parse_xml(zf.read("word/comments.xml"))
            for cm in croot.findall(f"{w_ns}comment"):
                cid = cm.attrib.get(f"{w_ns}id", "")
                ctxt = norm_ws("".join(t.text or "" for t in cm.iter(f"{w_ns}t")))
                add_item(items, seen_ids, "comments", f"comment{cid}", "comment", {
                    "id": cid,
                    "author": cm.attrib.get(f"{w_ns}author", ""),
                    "text": ctxt,
                })
    return items


def main() -> None:
    parser = argparse.ArgumentParser(description="Read-only PPTX/DOCX snapshot for protected revision checks")
    parser.add_argument("document", help="Path to .pptx or .docx file")
    args = parser.parse_args()
    p = Path(args.document)
    if not p.is_file() or p.is_symlink() or p.stat().st_nlink!=1 or p.stat().st_size>64*1024*1024:
        fail(f"file not found: {args.document}")
    ext = p.suffix.lower()
    if ext == ".pptx":
        items = snapshot_pptx(p)
    elif ext == ".docx":
        items = snapshot_docx(p)
    else:
        fail("expected .pptx or .docx file")
    print(json.dumps(items, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, zipfile.BadZipFile, ET.ParseError) as exc:
        fail("invalid or unsupported document: "+type(exc).__name__)
