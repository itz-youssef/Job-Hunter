#!/usr/bin/env python3
"""Versioned public occupational data import. No AI, database or credentials.
Only occupation/title files are fetched; ESCO CSV/ZIP must be obtained from
the official download flow (privacy statement and emailed download link).
"""
import argparse, csv, hashlib, io, json, pathlib, time, urllib.request, urllib.parse, zipfile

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
        out[code] = {"source":"onet","version":"31.0","id":code,"title":title,"aliases":[],"description":(row.get("Description") or row.get("description") or "").strip()}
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
    from collections import Counter
    records=rows(data)
    if not records:
        raise ValueError("Empty ESCO CSV")
    print("ESCO CSV columns: "+str(list(records[0])),flush=True)
    print("ESCO CSV status counts: "+str(Counter((r.get("status") or "").strip() for r in records)),flush=True)
    out={}
    stats=Counter()
    for row in records:
        uri=field(row,"conceptUri")
        title=field(row,"preferredLabel")
        labels=field(row,"altLabels")
        status=(row.get("status") or "").strip().lower().split("/")[-1]
        stats["rows"]+=1
        if status in ("obsolete","deprecated","withdrawn","deleted","retired"):
            stats["obsolete"]+=1
            continue
        if not uri and not title and not labels:
            stats["blank_rows"]+=1
            continue
        if not uri.startswith(("http://data.europa.eu/esco/occupation/","https://data.europa.eu/esco/occupation/")):
            raise ValueError("Invalid ESCO occupation URI")
        uri=uri.replace("https://data.europa.eu/","http://data.europa.eu/",1)
        if not title:
            stats["empty_labels"]+=1
            continue
        aliases=[x.strip() for x in labels.splitlines() if x.strip()]
        if uri in out:
            if out[uri]["title"].casefold()!=title.casefold():
                raise ValueError("Conflicting active preferred labels for "+uri+": "+out[uri]["title"]+" / "+title)
            out[uri]["aliases"].extend(aliases)
            stats["duplicates_merged"]+=1
        else:
            out[uri]={"source":"esco","version":"1.2.1","id":uri,"title":title,"aliases":aliases,"description":(row.get("description") or row.get("definition") or "").strip(),"isco_group":(row.get("iscoGroup") or "").strip()}
    print("ESCO CSV processing: "+json.dumps(dict(stats))+"; unique="+str(len(out)),flush=True)
    if len(out)!=3039 or sum(len(set(r["aliases"])) for r in out.values())<10000:
        raise ValueError("ESCO 1.2.1 active occupation/alias count mismatch: "+str(len(out)))
    return list(out.values())

ESCO_ARCHIVE = "https://ec.europa.eu/esco/download/"+urllib.parse.quote("ESCO dataset - v1.2.1 - classification - en - csv.zip")
ESCO_API = "https://ec.europa.eu/esco/api/resource/occupation"
ESCO_SCHEME = "http://data.europa.eu/esco/concept-scheme/occupations"

def esco_api():
    """One-time public bulk import. No user requests ever use this API.
    Pin the version; never silently downgrade to a provider default.
    """
    out = {}
    expected = None
    page_size = 100
    offset = 0
    offset_mode = None
    observed_statuses = set()
    active = {}
    for page in range(200):
        query = urllib.parse.urlencode({"isInScheme":ESCO_SCHEME,"language":"en","selectedVersion":"v1.2.1","limit":page_size,"offset":offset,"viewObsolete":"false"})
        req = urllib.request.Request(ESCO_API+"?"+query,headers={"Accept":"application/json","User-Agent":"SecretJ-Occupational-Import/1.0"})
        with urllib.request.urlopen(req,timeout=30) as res:
            raw=res.read(MAX_BYTES+1)
        if len(raw)>MAX_BYTES:
            raise ValueError("ESCO page exceeds size limit")
        data=json.loads(raw)
        if not isinstance(data,dict):
            raise ValueError("Unexpected ESCO response")
        declared=data.get("selectedVersion") or data.get("version")
        if declared and str(declared).lstrip("v")!="1.2.1":
            raise ValueError("ESCO API returned unexpected version: "+str(declared))
        total=data.get("total")
        if not isinstance(total,int) or total<2900 or total>4000:
            raise ValueError("Unexpected ESCO occupation count")
        if expected is None:
            expected=total
        if total!=expected:
            raise ValueError("ESCO source count changed during import")
        embedded=data.get("_embedded",{})
        if page==0:
            print("ESCO page metadata: "+json.dumps({k:v for k,v in data.items() if k not in ("_embedded","_links")})[:1200],flush=True)
        if not embedded and page==1 and offset>1:
            print("ESCO HAL next offset returned no rows; trying page-index offset 1",flush=True)
            offset=1
            offset_mode="page"
            continue
        if isinstance(embedded,dict) and embedded and all(k.startswith(("http://data.europa.eu/esco/occupation/","https://data.europa.eu/esco/occupation/")) and isinstance(v,dict) for k,v in embedded.items()):
            batch=[dict(v,uri=v.get("uri") or k) for k,v in embedded.items()]
        else:
            candidates=[v for v in embedded.values() if isinstance(v,list) and v and isinstance(v[0],dict)] if isinstance(embedded,dict) else []
            if len(candidates)!=1:
                raise ValueError("Unexpected ESCO HAL page: "+str(list(embedded)[:3] if isinstance(embedded,dict) else type(embedded)))
            batch=candidates[0]
        for row in batch:
            uri=row.get("uri")
            label=row.get("preferredLabel",{}).get("en") or row.get("preferredTerm",{}).get("en",{}).get("label") or row.get("title")
            alts=row.get("alternativeLabel",{})
            if not isinstance(alts,dict):
                raise ValueError("Unexpected ESCO alternate labels")
            aliases=alts.get("en",[])
            if not aliases and isinstance(row.get("alternativeTerms"),dict):
                aliases=row["alternativeTerms"].get("en",[])
            if isinstance(aliases,list):
                aliases=[x.get("label") if isinstance(x,dict) else x for x in aliases]
            if isinstance(aliases,str):
                aliases=[aliases]
            if not isinstance(uri,str) or not uri.startswith(("http://data.europa.eu/esco/occupation/","https://data.europa.eu/esco/occupation/")) or not label or not isinstance(aliases,list) or not all(isinstance(x,str) for x in aliases):
                raise ValueError("Invalid ESCO occupation payload")
            if uri in out:
                raise ValueError("Duplicate ESCO page/occupation")
            status=str(row.get("status","unknown"))
            observed_statuses.add(status)
            out[uri]={"source":"esco","version":"1.2.1","id":uri,"title":label,"aliases":aliases}
            if status.lower().split("/")[-1] in ("released","active","published"):
                active[uri]=out[uri]
        if len(out)==expected:
            break
        if len(out)>expected or not batch:
            raise ValueError("Incomplete ESCO import")
        # HAL next link defines whether offset represents page or record index.
        next_href=data.get("_links",{}).get("next",{}).get("href","")
        if not next_href:
            raise ValueError("Missing ESCO pagination link")
        next_params=urllib.parse.parse_qs(urllib.parse.urlparse(next_href).query)
        next_offset=int(next_params.get("offset",[-1])[0])
        if offset_mode=="page":
            offset+=1
        else:
            if next_offset<=offset:
                raise ValueError("Non-increasing ESCO page offset")
            offset=next_offset
        time.sleep(.15)
        if page%5==0:
            print("ESCO occupations imported: "+str(len(out))+"/"+str(expected),flush=True)
    if len(out)!=expected:
        raise ValueError("Incomplete ESCO source pagination")
    print("ESCO source statuses: "+str(sorted(observed_statuses))+"; active="+str(len(active)),flush=True)
    selected=active if len(active)==3039 else out if len(out)==3039 and len(active) in (0,3039) else None
    if selected is None or sum(len(x["aliases"]) for x in selected.values())<10000:
        raise ValueError("ESCO 1.2.1 active occupation count/alias volume mismatch")
    return list(selected.values())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", required=True)
    p.add_argument("--esco-file", type=pathlib.Path)
    p.add_argument("--esco-api", action="store_true", help="Try official version-pinned bulk API when CSV is unavailable")
    p.add_argument("--require-esco", action="store_true")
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
    elif args.esco_api:
        try:
            req=urllib.request.Request(ESCO_ARCHIVE,headers={"User-Agent":"SecretJ-Occupational-Import/1.0"})
            with urllib.request.urlopen(req,timeout=60) as response:
                archive=response.read(MAX_BYTES+1)
            if len(archive)>MAX_BYTES or archive[:2]!=b"PK":
                raise ValueError("Official archive endpoint did not return a valid ZIP")
            extracted=esco(archive)
            meta={"version":"1.2.1","url":ESCO_ARCHIVE,"method":"official CSV ZIP","sha256":hashlib.sha256(archive).hexdigest()}
        except Exception as exc:
            print("ESCO direct archive unavailable: "+str(exc)[:250],flush=True)
            try:
                extracted=esco_api()
            except Exception as err:
                print("ESCO import blocked: "+str(err)[:300],flush=True)
                extracted=None
            else:
                meta={"version":"1.2.1","url":ESCO_API,"scheme":ESCO_SCHEME,"method":"version-pinned public bulk API","sha256":hashlib.sha256(json.dumps(extracted,ensure_ascii=False,sort_keys=True).encode()).hexdigest()}
        if extracted is not None:
            result += extracted
            sources["esco"]=meta
    if args.require_esco and "esco" not in sources:
        raise ValueError("Required ESCO import failed")
    result.sort(key=lambda r:(r["source"],r["id"]))
    for r in result:
        r["aliases"] = sorted(set(r["aliases"]))
    target = pathlib.Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({"sources":sources,"occupations":result},ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(json.dumps({"occupations":len(result),"aliases":sum(len(r["aliases"]) for r in result),"sources":list(sources),"bytes":target.stat().st_size}))

if __name__ == "__main__":
    main()
