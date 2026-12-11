#!/usr/bin/env python3
"""Generates src/generated/* from scripts/api-docs.json (data taken from the Sales app API docs page).
Run: python3 scripts/generate.py   (from packages/api)"""
import json, re, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = json.load(open(os.path.join(HERE, "api-docs.json"), encoding="utf-8"))
OUT = os.path.join(HERE, "..", "src", "generated")
BY_PATH = {a["path"]: a for a in DOCS}

# (group, name, METHOD, path or None for the API's own path, options)
# options: auth=False, kind="multipart", resp=<derive>, status=<success code>, primary=True (owns shared required fields)
def op(group, name, method, path=None, **kw): return dict(group=group, name=name, method=method, path=path, **kw)
M = {
 "/ums/otp/login": [op("auth","requestOtpLegacy","POST",auth=False)],
 "/ums/login/": [op("auth","loginLegacy","POST",auth=False)],
 "/ums/token/refresh/": [op("auth","refreshToken","POST",auth=False)],
 "/ums/logout/": [op("auth","logout","POST",auth=False)],
 "/ums/fcm/token/": [op("auth","registerPushToken","PUT"), op("auth","updatePushToken","PATCH")],
 "/salesapp/user": [op("auth","getProfile","GET")],
 "/salesapp/v2/auth/otp/": [op("auth","requestOtp","POST",auth=False)],
 "/salesapp/v2/auth/login/": [op("auth","login","POST",auth=False)],
 "/salesapp/attendance/status": [op("attendance","getStatus","GET")],
 "/salesapp/checkin/": [op("attendance","checkIn","POST",kind="multipart",status=201)],
 "/salesapp/checkout/": [op("attendance","checkOut","POST")],
 "/salesapp/v2/day/break/": [op("attendance","setBreak","POST")],
 "/salesapp/v2/day/clock/": [op("attendance","getClock","GET")],
 "/salesapp/v2/locations/": [op("attendance","sendLocations","POST")],
 "/salesapp/me/leave/": [op("leave","list","GET"), op("leave","create","POST",resp="item0",status=201,primary=True)],
 "/salesapp/me/leave/<id>/cancel/": [op("leave","cancel","POST")],
 "/salesapp/me/today/": [op("home","getToday","GET")],
 "/salesapp/me/targets/": [op("home","getTargets","GET")],
 "/salesapp/me/nudges/": [op("home","getNudges","GET")],
 "/salesapp/performance": [op("home","getPerformance","GET")],
 "/salesapp/leaderboard/": [op("home","getLeaderboard","GET")],
 "/salesapp/me/incentive/": [op("incentives","get","GET")],
 "/salesapp/v2/payouts/": [op("incentives","getPayouts","GET")],
 "/salesapp/v2/disputes/": [op("incentives","listDisputes","GET"), op("incentives","createDispute","POST",resp="results0",status=201,primary=True)],
 "/salesapp/v2/gmv-mix/": [op("incentives","getGmvMix","GET")],
 "/salesapp/inbox/": [op("inbox","list","GET")],
 "/salesapp/inbox/read/": [op("inbox","markAllRead","POST")],
 "/salesapp/inbox/<id>/read/": [op("inbox","markRead","POST")],
 "/salesapp/v2/acks/<id>/": [op("inbox","acknowledge","POST")],
 "/salesapp/v2/threads/": [op("messages","listThreads","GET"), op("messages","createThread","POST",resp="results0",status=201,primary=True)],
 "/salesapp/v2/threads/<id>/messages/": [op("messages","listMessages","GET"), op("messages","sendMessage","POST",resp="results0",status=201,primary=True)],
 "/salesapp/me/plan/": [op("plan","get","GET")],
 "/salesapp/v2/tasks/<id>/skip/": [op("plan","skipTask","POST")],
 "/salesapp/v2/plan/leads/": [op("plan","addLeads","POST")],
 "/salesapp/mechanics/": [op("mechanics","list","GET")],
 "/salesapp/mechanics/<id>/": [op("mechanics","get","GET")],
 "/salesapp/me/customers/": [op("mechanics","listMyCustomers","GET")],
 "/salesapp/me/customers/<id>/brief/": [op("mechanics","getBrief","GET")],
 "/salesapp/me/onboarding/": [op("mechanics","getOnboarding","GET")],
 "/salesapp/mechanic/notes/": [op("mechanics","listNotes","GET")],
 "/salesapp/mechanic/overview/": [op("mechanics","getOverview","GET")],
 "/salesapp/mechanic/near-me/": [op("mechanics","listNearby","GET")],
 "/catalog/google-verified-leads/": [op("mechanics","listLeads","GET")],
 "/catalog/mechanics/flag/": [op("mechanics","flagListing","POST")],
 "/salesapp/v2/mechanic-requests/": [op("mechanics","listRequests","GET",resp="pagedOf"), op("mechanics","createRequest","POST",kind="multipart",status=201,primary=True)],
 "/salesapp/v2/mechanics/<id>/kyc-link/": [op("mechanics","resendKycLink","POST")],
 "/order/connect-sales/user/<id>/": [op("calls","connectToMechanic","GET")],
 "/order/connect-sales/lead/<phone>/": [op("calls","connectToLead","GET")],
 "/salesapp/call-logs/": [op("calls","listLogs","GET")],
 "/salesapp/v2/calls/session/": [op("calls","createSession","POST",status=201)],
 "/salesapp/v2/calls/<id>/outcome/": [op("calls","setOutcome","POST")],
 "/salesapp/v2/calls/<id>/summary/": [op("calls","getSummary","GET"), op("calls","updateSummary","PATCH",primary=True)],
 "/catalog/products/": [op("catalog","listProducts","GET")],
 "/catalog/products/v2/": [op("catalog","listProductsV2","GET")],
 "/catalog/products/v3/": [op("catalog","listProductsV3","GET")],
 "/catalog/products/v2/variants/": [op("catalog","getVariants","GET")],
 "/catalog/search": [op("catalog","search","GET")],
 "/catalog/frequentlybought/": [op("catalog","listFrequentlyBought","GET")],
 "/catalog/top_skus/": [op("catalog","listTopSkus","GET")],
 "/catalog/voice-search/v2/": [op("catalog","voiceSearch","POST",kind="multipart")],
 "/catalog/historysearch/": [op("catalog","getSearchHistory","GET"), op("catalog","clearSearchHistory","DELETE",resp="empty",status=204)],
 "/catalog/home-sales/*": [op("catalog","listSaleTypes","GET","/catalog/home-sales/active-sale-types/",resp="val0",loose=True),
                           op("catalog","getSaleHomepage","GET","/catalog/home-sales/homepage/",resp="val1",loose=True)],
 "/catalog/dropdown/": [op("catalog","getDropdown","GET")],
 "/catalog/config/sales_app_config/": [op("config","getAppConfig","GET",loose=True)],
 "/internal/v4/cart/": [op("cart","get","GET",loose=True), op("cart","update","POST",loose=True)],
 "/order/v5/cart/": [op("cart","getV5","GET",loose=True), op("cart","updateV5","POST",loose=True), op("cart","clearV5","DELETE",loose=True)],
 "/salesapp/v2/cart/send-to-mechanic/": [op("cart","sendToMechanic","POST",status=201)],
 "/internal/v2/order-create/": [op("orders","create","POST",status=201)],
 "/internal/v3/order/": [op("orders","createV3","POST",status=201)],
 "/internal/orders/": [op("orders","list","GET")],
 "/salesapp/orders/": [op("orders","listMine","GET")],
 "/salesapp/v2/orders/<id>/complaints/": [op("orders","listComplaints","GET"), op("orders","createComplaint","POST",resp="results0",status=201,primary=True)],
 "/discount/v2/coupon/": [op("coupons","list","GET")],
 "/discount/v3/coupon/": [op("coupons","listV3","GET")],
 "/discount/v3/coupon/apply/": [op("coupons","apply","POST")],
 "/catalog/part-requests/": [op("requests","createPartRequest","POST",status=201)],
 "/order-return/battery-replacement/*": [op("requests","batteryReplacementGet","GET","/order-return/battery-replacement/<path>",loose=True),
                                         op("requests","batteryReplacementPost","POST","/order-return/battery-replacement/<path>",loose=True,status=201),
                                         op("requests","batteryReplacementPatch","PATCH","/order-return/battery-replacement/<path>",loose=True)],
 "/order-return/requests/timeline/": [op("returns","getTimeline","GET")],
 "/order-return/reasons/": [op("returns","listReasons","GET",loose=True)],
 "/order-return/statuses": [op("returns","listStatuses","GET")],
 "/order-return/config/effective/": [op("returns","getConfig","GET")],
 "/order-return/customer-refund-details/": [op("returns","listRefundDetails","GET",loose=True), op("returns","createRefundDetails","POST",kind="multipart",resp="results0",status=201,loose=True)],
 "/order-return/requests/": [op("returns","list","GET",resp="pagedOf",loose=True),
                             op("returns","get","GET","/order-return/requests/<id>/",loose=True),
                             op("returns","update","PATCH","/order-return/requests/<id>/",loose=True),
                             op("returns","markPickupCollected","POST","/order-return/requests/<id>/mark-pickup-collected/",loose=True)],
 "/salesapp/visit/": [op("visits","completeLegacy","PUT",kind="multipart")],
 "/salesapp/v2/visits/": [op("visits","start","POST",status=201)],
 "/salesapp/v2/visits/<id>/unable/": [op("visits","markUnable","POST")],
 "/salesapp/v2/visits/<id>/photos/": [op("visits","addPhoto","POST",kind="multipart",status=201)],
 "/salesapp/v2/visits/<id>/recording/": [op("visits","attachRecording","POST",status=201)],
 "/salesapp/v2/visits/<id>/finish/": [op("visits","finish","POST")],
 "/salesapp/v2/visits/<id>/cancel/": [op("visits","cancel","POST")],
 "/salesapp/v2/visits/<id>/summary/": [op("visits","getSummary","GET")],
 "/salesapp/v2/location-fix/": [op("visits","createLocationFix","POST",kind="multipart",status=201)],
 "/salesapp/v2/location-fix/<id>/": [op("visits","getLocationFix","GET")],
 "/salesapp/v2/demand/": [op("visits","reportDemand","POST",status=201)],
 "/salesapp/v2/issues/": [op("visits","reportIssue","POST",status=201)],
 "/salesapp/v2/media/uploads/": [op("media","createUpload","POST",status=201,loose=True),
                                 op("media","getUpload","GET","/salesapp/v2/media/uploads/<id>/",loose=True),
                                 op("media","signParts","POST","/salesapp/v2/media/uploads/<id>/parts/",loose=True),
                                 op("media","completeUpload","POST","/salesapp/v2/media/uploads/<id>/complete/",loose=True),
                                 op("media","abortUpload","DELETE","/salesapp/v2/media/uploads/<id>/",resp="empty",status=204,loose=True)],
 "/ums/image/upload": [op("media","uploadImage","POST",kind="multipart")],
 "/salesapp/v2/followups/": [op("followups","list","GET"), op("followups","create","POST",resp="results0",status=201),
                             op("followups","update","PATCH","/salesapp/v2/followups/<id>/",resp="results0")],
 "/salesapp/v2/activity/": [op("activity","list","GET")],
 "/salesapp/v2/search/": [op("search","query","GET")],
 "/salesapp/v2/settings/": [op("settings","get","GET"), op("settings","update","PATCH",primary=True)],
}
missing = [p for p in BY_PATH if p not in M]; extra = [p for p in M if p not in BY_PATH]
assert not missing and not extra, (missing, extra)

IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
def ts_field_type(t, query):
    t = (t or "").lower()
    if query: return "string | number | boolean"
    if re.search(r"\blist\b|array|\[\]", t): return "unknown[]"
    if re.search(r"object|json|dict", t): return "Record<string, unknown>"
    if re.search(r"file|image|binary", t): return "FileInput"
    if "bool" in t: return "boolean"
    if re.search(r"\bint|float|number|decimal", t): return "number"
    return "string"
def clean_fields(api, o, single):
    """Returns [(name, tstype, required, note)] for this operation, or None when the docs are too loose to type."""
    out = []; seen = set(); query = o["method"] in ("GET", "DELETE")
    params = re.findall(r"<(\w+)>", o["path"] or api["path"])
    for f in api["request"]["fields"]:
        name, typ, req, note = (list(f) + ["", "", "", ""])[:4]
        m = re.match(r"^(GET|POST|PUT|PATCH|DELETE) (.+)$", name)
        if m:
            if m.group(1) != o["method"]: continue
            name = m.group(2)
        elif not single and not o.get("primary") and not query:
            continue
        elif not single and query and o.get("primary") is None and any(x.get("primary") for x in M[api["path"]]):
            # shared list: unprefixed fields belong to the primary write op
            req = "no"
        if "(path)" in name or "(header)" in name: continue
        base = re.split(r"[.\[]", name)[0].strip()
        if not IDENT.match(base): continue
        if base in params: continue  # the docs sometimes list a path parameter as a plain field
        nested = base != name
        if base in seen: continue
        seen.add(base)
        t = "unknown" if nested else ts_field_type(typ, query)
        required = (req.strip().lower() == "yes") and not nested and (single or bool(m) or o.get("primary"))
        if query and not single and not m: required = False
        out.append((base, t, required, note))
    required = [x for x in out if x[2]]
    if query and len(params) == 1 and len(required) == 1 and required[0][0] in ("mechanic_id", "phone_number"):
        out.remove(required[0])  # same thing: the one required value is the path parameter under another name
    return out
def path_params(p): return re.findall(r"<(\w+)>", p)
def pascal(s): return s[0].upper() + s[1:]
def infer(v, ind=1):
    pad = "  " * ind
    if v is None: return "unknown"
    if isinstance(v, bool): return "boolean"
    if isinstance(v, (int, float)): return "number"
    if isinstance(v, str): return "string"
    if isinstance(v, list):
        if not v: return "unknown[]"
        if all(isinstance(x, dict) for x in v):
            keys = []; 
            for x in v:
                for k in x:
                    if k not in keys: keys.append(k)
            merged = {}; opt = set()
            for k in keys:
                vals = [x[k] for x in v if k in x]
                if len(vals) < len(v): opt.add(k)
                merged[k] = next((y for y in vals if y is not None), None)
            return infer_obj(merged, ind, opt) + "[]"
        ts = sorted({infer(x, ind) for x in v})
        return (ts[0] if len(ts) == 1 else "(" + " | ".join(ts) + ")") + "[]"
    return infer_obj(v, ind, set())
def infer_obj(v, ind, opt):
    if not v: return "Record<string, unknown>"
    pad = "  " * ind
    rows = []
    for k, x in v.items():
        key = k if IDENT.match(k) else json.dumps(k)
        rows.append(f"{pad}{key}{'?' if k in opt else ''}: {infer(x, ind + 1)};")
    return "{\n" + "\n".join(rows) + "\n" + "  " * (ind - 1) + "}"
def derive(example, how):
    if how is None: return example
    if how == "results0": return example["results"][0]
    if how == "item0": return example[0]
    if how == "pagedOf": return {"count": 1, "next": None, "previous": None, "results": [example]}
    if how == "empty": return {}
    if how.startswith("val"): return list(example.values())[int(how[3:])]
    raise ValueError(how)

ops = []; types = []; fixtures = {}; fns = {}
for api in DOCS:
    example = json.loads(api["response"]["example"])
    single = len(M[api["path"]]) == 1
    for o in M[api["path"]]:
        oid = f'{o["group"]}.{o["name"]}'
        path = o["path"] or api["path"]
        params = path_params(path)
        resp = derive(example, o.get("resp"))
        fixtures[oid] = resp
        T = pascal(o["group"]) + pascal(o["name"])
        fields = [] if o.get("loose") else clean_fields(api, o, single)
        query = o["method"] in ("GET", "DELETE")
        kind = "none" if query else o.get("kind", "json")
        # input type
        rows = []
        for name, t, required, note in fields:
            doc = re.sub(r"\s+", " ", note).replace("*/", "* /").strip()
            if doc: rows.append(f"  /** {doc[:300]} */")
            rows.append(f"  {name}{'' if required else '?'}: {t};")
        rows.append("  [key: string]: unknown;")
        types.append(f"/** Input for `{oid}`: {o['method']} {path} ({'query' if query else kind + ' body'}). */\nexport interface {T}Input {{\n" + "\n".join(rows) + "\n}")
        rt = infer(resp)
        note = "" if not api["response"].get("proposed") else " Proposed design, not final."
        types.append(f"/** Response of `{oid}`. Inferred from the sample in the API docs.{note} */\nexport type {T}Response = {rt};")
        required = [n for n, _, r, _ in fields if r]
        ops.append(dict(id=oid, group=o["group"], name=o["name"], method=o["method"], path=path, auth=o.get("auth", True),
                        bodyKind=kind, required=required, requiredIn="query" if query else "body", status=o.get("status", 200),
                        section=api["section"], feature=api["feature"], scope=api["scope"], summary=api["summary"],
                        v2=path.startswith("/salesapp/v2/"), apiPath=api["path"], proposed=bool(api["response"].get("proposed")),
                        errors=[e[0] for e in api["response"]["errors"]]))
        # endpoint function
        args = [f"{p}: string | number" for p in params]
        has_required = bool(required)
        args.append(f"input{'' if has_required else '?'}: T.{T}Input")
        args.append("opts?: CallOptions")
        tpl = re.sub(r"<(\w+)>", lambda m: "${seg(" + m.group(1) + ")}", path)
        if "<path>" in path: tpl = tpl.replace("${seg(path)}", "${String(path).replace(/^\\/+/, '')}")
        doc = f"    /** {api['summary']}. {o['method']} {path} [{api['section']}{', ' + api['scope'] if api['scope'] else ''}] */"
        body = (f"client.request<T.{T}Response>({{ id: '{oid}', method: '{o['method']}', path: `{tpl}`, "
                + ("query: { ...input, ...opts?.query }" if query else f"body: input, bodyKind: '{kind}', query: opts?.query")
                + (", auth: false" if not o.get("auth", True) else "") + ", headers: opts?.headers, idempotencyKey: opts?.idempotencyKey, signal: opts?.signal })")
        fns.setdefault(o["group"], []).append(f"{doc}\n    {o['name']}: ({', '.join(args)}) =>\n      {body},")

os.makedirs(OUT, exist_ok=True)
HDR = "// GENERATED by scripts/generate.py from scripts/api-docs.json. Do not edit by hand.\n"
open(os.path.join(OUT, "catalog.ts"), "w").write(HDR + """
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface Operation {
  /** `group.name`, the same name as the function on the api object. */
  id: string; group: string; name: string; method: HttpMethod;
  /** Path template. `<id>` marks a path parameter. */
  path: string; auth: boolean; bodyKind: 'none' | 'json' | 'multipart';
  /** Fields the docs mark as required, checked by the mock. */
  required: string[]; requiredIn: 'query' | 'body';
  /** Success status the mock returns. */
  status: number;
  /** reuse = exists in the docs as is, change = existing with additions, new = proposed under /salesapp/v2/. */
  section: 'reuse' | 'change' | 'new'; feature: string; scope: string; summary: string;
  v2: boolean; apiPath: string; proposed: boolean; errors: string[];
}
export const operations: Operation[] = """ + json.dumps(ops, indent=1, ensure_ascii=False) + " as Operation[];\n")
open(os.path.join(OUT, "fixtures.ts"), "w").write(HDR + "\n/** Sample responses from the API docs, keyed by operation id. */\nexport const fixtures: Record<string, unknown> = " + json.dumps(fixtures, indent=1, ensure_ascii=False) + ";\n")
open(os.path.join(OUT, "types.ts"), "w").write(HDR + "import type { FileInput } from '../core/transport';\n\n" + "\n\n".join(types) + "\n")
groups = "\n".join(f"  {g}: {{\n" + "\n".join(v) + "\n  }," for g, v in fns.items())
open(os.path.join(OUT, "endpoints.ts"), "w").write(HDR + """import type { ApiClient, CallOptions } from '../core/client';
import type * as T from './types';

const seg = (v: string | number) => encodeURIComponent(String(v));

/** Typed functions for every operation in the API docs. */
export const createEndpoints = (client: ApiClient) => ({
""" + groups + "\n});\n\nexport type Endpoints = ReturnType<typeof createEndpoints>;\n")
print("apis", len(DOCS), "operations", len(ops), "groups", len(fns))
