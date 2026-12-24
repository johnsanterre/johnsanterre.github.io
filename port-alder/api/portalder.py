"""Fetch records about Port Alder. Needs pandas, pyarrow and requests.
    import portalder as pa
    pa.records()                                 a table of every record
    pa.columns("base/days")                      what each column means
    pa.get("base/days", start="2019-06", end="2019-08", columns=["date","visitors"], where={"storm": "Magnus"})
    pa.sql("select neighborhood, avg(rent) from base.neighborhood_month group by 1")    a question answered by the city's server
    pa.ask("Who paid for the ferry shelter?", about="Low Quay")    a question the records do not answer, for a person to read
sql() and ask() need a key in an environment variable called PORT_ALDER_KEY. The rest needs none.
Request a key at https://santerre.ai/port-alder/key.html. It works once it is approved.
Dates may be a year, a month or a day. `where` keeps rows whose column equals the value, or contains it when it is text."""
import io, os
import pandas as pd, pyarrow.parquet as pq, pyarrow.compute as pc, requests
BASE = "https://santerre.ai/port-alder/"
API = "https://port-alder-api-513106182080.us-central1.run.app"
_index = None
def index():
    global _index
    if _index is None: _index = requests.get(BASE + "api/index.json", timeout=60).json()
    return _index
def _all(): return {t["id"]: t for g in index()["groups"] for t in g["tables"]}
def records():
    return pd.DataFrame([dict(id=t["id"], rows=t["rows"], start=t.get("from"), end=t.get("to"), megabytes=round(t["bytes"]/1e6, 2), about=t["about"]) for t in _all().values()])
def columns(record): return pd.Series(_all()[record]["columns"], name="meaning")
class _Remote(io.RawIOBase):
    "Reads only the parts of the file that are needed."
    def __init__(s, url):
        s.url, s.at, s.http = url, 0, requests.Session(); s.size = int(s.http.head(url, timeout=60, headers={"Accept-Encoding": "identity"}).headers["Content-Length"])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.at
    def seek(s, n, how=0): s.at = n if how == 0 else s.at + n if how == 1 else s.size + n; return s.at
    def read(s, n=-1):
        end = s.size if n is None or n < 0 else min(s.size, s.at + n)
        if end <= s.at: return b""
        r = s.http.get(s.url, headers={"Range": f"bytes={s.at}-{end-1}", "Accept-Encoding": "identity"}, timeout=120); r.raise_for_status()
        b = r.content if r.status_code == 206 else r.content[s.at:end]
        s.at = end; return b
    def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)
def get(record, start=None, end=None, columns=None, where=None):
    t = _all()[record]; f = pq.ParquetFile(_Remote(BASE + t["parquet"])); tc = t.get("time_column"); where = where or {}
    need = None if columns is None else list(dict.fromkeys([*columns, *where, *([tc] if tc else [])])); keep = []
    lo, hi = str(start or ""), str(end or "9999") + "~"
    for i in range(f.num_row_groups):
        if tc and (start or end):
            g = f.metadata.row_group(i); s = next(g.column(j).statistics for j in range(g.num_columns) if g.column(j).path_in_schema == tc)
            if s is not None and s.has_min_max and (str(s.max) < lo or str(s.min) > hi): continue
        keep.append(i)
    d = f.read_row_groups(keep, columns=need).to_pandas() if keep else f.schema_arrow.empty_table().to_pandas()
    if tc and (start or end): x = d[tc].astype(str); d = d[(x >= lo) & (x <= hi)]
    for k, v in where.items(): d = d[d[k].astype(str).str.contains(v, case=False, regex=False)] if isinstance(v, str) else d[d[k] == v]
    return d[columns].reset_index(drop=True) if columns else d.reset_index(drop=True)
def sql(q, limit=50000):
    "One SELECT statement in DuckDB SQL. Tables are named group.dataset, for example harbor.tide_gauges."
    r = requests.post(API + "/v1/sql", json={"q": q, "limit": limit, "format": "arrays"}, headers={"X-API-Key": os.environ.get("PORT_ALDER_KEY", "")}, timeout=90); j = r.json()
    if r.status_code != 200: raise ValueError(j.get("error", j))
    if j["more"]: print(f"Only the first {limit} rows were returned.")
    return pd.DataFrame(j["rows"], columns=j["columns"])
def ask(question, about=""):
    "Send a question the records do not answer yet. A person reads it and decides what to add to the town."
    r = requests.post(API + "/v1/questions", json={"question": question, "about": about}, headers={"X-API-Key": os.environ.get("PORT_ALDER_KEY", "")}, timeout=60); j = r.json()
    if r.status_code != 201: raise ValueError(j.get("error", j))
    return j["id"]
