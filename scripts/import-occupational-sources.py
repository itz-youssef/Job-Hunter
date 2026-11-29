#!/usr/bin/env python3
"""Versioned public occupational data import. No AI, database or credentials.
Only occupation/title files are fetched; ESCO CSV/ZIP must be obtained from
the official download flow (privacy statement and emailed download link).
"""
import argparse, csv, hashlib, io, json, pathlib, tempfile, urllib.request, zipfile

ONET = "https://www.onetcenter.org/dl_files/database/db_31_0_csv/"
MAX_BYTES = 80 * 1024 * 1024

def download(name):
    req = urllib.request.Request(ONET + name, headers={"User-Agent": "SecretJ-Occupational-Import/1.0"})
    with urllib.request.urlopen(req, timeout=45) as response:
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("source too large")
    return data

def rows(data):
    text = data.decode("utf-8-sig")
    return list(csv.DictReader(io.StringIO(text)))

def field(row, *names):
    for n in names:
        if n in row:
            return (row[n] or "").strip()
    raise ValueError("Missing required source column: " + "/".join(names))

def onet(occupations, titles):
    out = {}
    for row in rows(occupations):
        code = field(row, "O*NET-SOC Code", "onetsoc_code")
        title = field(row, "Title", "title")
        if not code or not title or code in out:
            raise ValueError("Invalid or duplicate occupation")
        out[code] = {"source":"onet","version":"31.0","id":code,"title":title,"aliases":[]}
    for row in rows(titles):
        code = field(row, "O*NET-SOC Code", "onetsoc_code")
        if code not in out:
            raise ValueError("Unknown O*NET occupation code")
        alias = field(row, "Job Title", "Alternate Title", "job_title", "alternate_title")
        if alias:
            out[code]["aliases"].append(alias)
        short = row.get("Short Title") or row.get("short_title")
        if short and short.strip():
            out[code]["aliases"].append(short.strip())
    if len(out) < 1000 or sum(len(r["aliases"]) for r in out.values()) < 50000:
        raise ValueError("Incomplete O*NET dataset")
    return list(out.values())

def esco(data):
    if data[:2] == b"PK":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            candidates = [n for n in archive.namelist() if pathlib.PurePosixPath(n).name == "occupations_en.csv"]
            if len(candidates) != 1:
                raise ValueError("Expected one occupations_en.csv")
            member = archive.getinfo(candidates[0])
            if member.file_size > MAX_BYTES:
                raise ValueError("ESCO CSV too large")
            data = archive.read(member)
    out = {}
    for row in rows(data):
        uri = field(row, "conceptUri")
        title = field(row, "preferredLabel")
        labels = field(row, "altLabels")
        if not uri.startswith("http://data.europa.eu/esco/occupation/") and not uri.startswith("https://data.europa.eu/esco/occupation/"):
            raise ValueError("Invalid ESCO occupation URI")
        if uri in out or not title:
            raise ValueError("Duplicate or empty ESCO occupation")
        out[uri] = {"source":"esco","version":"1.2.1","id":uri,"title":title,"aliases":[x.strip() for x in labels.splitlines() if x.strip()]}
    if len(out) < 2900:
        raise ValueError("Incomplete ESCO dataset")
    return list(out.values())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", required=True)
    p.add_argument("--esco-file", type=pathlib.Path)
    p.add_argument("--onet-dir", type=pathlib.Path, help="Offline official CSV files")
    args = p.parse_args()
    inputs = {n: (args.onet_dir / n).read_bytes() if args.onet_dir else download(n) for n in ("occupation_data.csv","job_titles.csv")}
    result = onet(inputs["occupation_data.csv"], inputs["job_titles.csv"])
    sources = {"onet":{"version":"31.0","url":ONET,"files":{n:hashlib.sha256(v).hexdigest() for n,v in inputs.items()}}}
    if args.esco_file:
        data = args.esco_file.read_bytes()
        if len(data) > MAX_BYTES:
            raise ValueError("ESCO source too large")
        result += esco(data)
        sources["esco"] = {"version":"1.2.1","url":"https://esco.ec.europa.eu/en/use-esco/download","sha256":hashlib.sha256(data).hexdigest(),"version_note":"Provided archive must be independently verified as 1.2.1 before publication"}
    result.sort(key=lambda r:(r["source"],r["id"]))
    for r in result:
        r["aliases"] = sorted(set(r["aliases"]))
    target = pathlib.Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({"sources":sources,"occupations":result},ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(json.dumps({"occupations":len(result),"aliases":sum(len(r["aliases"]) for r in result),"sources":list(sources),"bytes":target.stat().st_size}))

if __name__ == "__main__":
    main()
