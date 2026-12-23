"""
Los objetos navideños del Broker (evento del 22/12/2026) → JSON intermedio.

Lee la instalación de Deadlock (sólo lectura) y la API de assets, y deja los
67 objetos con nombre, texto y etiquetas en inglés y en español neutro (latam).
`npm run build:broker` lo convierte en `games/deadlock/data/broker-xmas-2026.json`.
Con --imagenes además baja las ilustraciones y arma las del sitio.

Uso:
    python games/deadlock/tools/broker.py <intermedio.json> [--imagenes]
"""
import io, json, os, re, sys, urllib.request
import struct
import compression.zstd as Z
import lz4.block

class Vpk:
    def __init__(s,p):
        s.base=p[:-8]; f=open(p,'rb'); sig,ver,tree=struct.unpack('<III',f.read(12)); f.read(16 if ver==2 else 0)
        d=f.read(tree); s.off=12+(16 if ver==2 else 0)+tree; s.dir=p; i=0; s.e={}
        def st():
            nonlocal i
            j=d.index(b'\0',i); r=d[i:j].decode('utf8','replace'); i=j+1; return r
        while True:
            ext=st()
            if not ext: break
            while True:
                path=st()
                if not path: break
                while True:
                    n=st()
                    if not n: break
                    crc,pre,arc,o,l,_=struct.unpack_from('<IHHIIH',d,i); i+=18
                    s.e[(path+'/' if path!=' ' else '')+n+'.'+ext]=(d[i:i+pre],arc,o,l); i+=pre
    def read(s,n):
        pre,arc,o,l=s.e[n]
        if not l: return pre
        with open(s.dir if arc==0x7fff else f'{s.base}_{arc:03d}.vpk'.replace('__','_'),'rb') as f:
            f.seek(o+(s.off if arc==0x7fff else 0)); return pre+f.read(l)
P=r'C:\Program Files (x86)\Steam\steamapps\common\Deadlock\game\citadel\pak01_dir.vpk'

N=['','NULL','BOOLEAN','INT64','UINT64','DOUBLE','STRING','BINARY_BLOB','ARRAY','OBJECT','ARRAY_TYPED','INT32','UINT32','BOOLEAN_TRUE','BOOLEAN_FALSE','INT64_ZERO','INT64_ONE','DOUBLE_ZERO','DOUBLE_ONE','FLOAT','INT16','UINT16','INT8','UINT8','ARRAY_TYPE_BYTE_LENGTH','ARRAY_TYPE_AUXILIARY_BUFFER','UINT32_ZERO','UINT32_ONE']

class L:
    def __init__(s,b): s.b=b; s.i=0
    def r(s,f):
        v=struct.unpack_from('<'+f,s.b,s.i)[0]; s.i+=struct.calcsize(f); return v
def al(o,a): return (o+a-1)//a*a
def load(b,T):
    assert b[:4]==b'\x053VK'
    h=struct.unpack_from('<I HH iiii HH iiii ii iiii iiii iiii',b,20)
    (cm,_,_,c1,c4,c8,ct,_,_,_,_,blocks,nb,c2,_,u1,z1,u2,z2,b1,b2,b4,b8,_,nobj,_,_)=h
    p=20+struct.calcsize('<I HH iiii HH iiii ii iiii iiii iiii')
    dec=(lambda x,u:x) if cm==0 else (lambda x,u:Z.decompress(x))
    if cm==1: dec=lambda x,u: lz4.block.decompress(x,uncompressed_size=u)
    if cm==0: z1,z2=u1,u2
    A=dec(b[p:p+z1],u1); B=dec(b[p+z1:p+z1+z2],u2)
    def lanes(D,o,cs):
        r=[]
        for n,w in zip(cs,(1,2,4,8)):
            if n: o=al(o,w)
            r.append(L(D[o:o+n*w])); o+=n*w
        return r,o
    aux,_=lanes(A,0,(c1,c2,c4,c8)); n=aux[2].r('i'); S=[]
    for _ in range(n):
        j=aux[0].b.index(b'\0',aux[0].i); S.append(aux[0].b[aux[0].i:j].decode('utf8','replace')); aux[0].i=j+1
    OL=L(B[:nobj*4]); buf,o=lanes(B,nobj*4,(b1,b2,b4,b8)); ty=L(B[o:o+ct])
    gs=lambda i:S[i] if 0<=i<n else ''
    def rt():
        t=ty.r('B')
        if t&0x80: ty.r('B')
        if t&0x40: ty.r('B')
        return t&0x3f
    F={'BOOLEAN':(0,'?'),'INT8':(0,'b'),'UINT8':(0,'B'),'INT16':(1,'h'),'UINT16':(1,'H'),'INT32':(2,'i'),'UINT32':(2,'I'),'FLOAT':(2,'f'),'INT64':(3,'q'),'UINT64':(3,'Q'),'DOUBLE':(3,'d')}
    C={'NULL':None,'BOOLEAN_TRUE':True,'BOOLEAN_FALSE':False,'INT64_ZERO':0,'INT64_ONE':1,'DOUBLE_ZERO':0.0,'DOUBLE_ONE':1.0,'UINT32_ZERO':0,'UINT32_ONE':1}
    def val(t,lane):
        t=T[t]
        if t in C: return C[t]
        if t in F: k,f=F[t]; return lane[k].r(f)
        if t=='STRING': return gs(buf[2].r('i'))
        if t=='BINARY_BLOB': assert nb==0; return b''
        if t=='ARRAY': return [val(rt(),buf) for _ in range(buf[2].r('i'))]
        if t.startswith('ARRAY_TYPE'):
            c=buf[2].r('i') if t=='ARRAY_TYPED' else buf[0].r('B'); st=rt(); ln=aux if 'AUX' in t else buf
            return [val(st,ln) for _ in range(c)]
        if t=='OBJECT':
            d={}
            for _ in range(OL.r('i')):
                tt=rt(); k=gs(buf[2].r('i')); d[k]=val(tt,buf)
            return d
        raise Exception(t)
    r=val(rt(),buf); assert ty.i==len(ty.b),(ty.i,len(ty.b)); return r
def data(b):
    o,n=struct.unpack_from('<II',b,8)
    for i in range(n):
        p=8+o+i*12
        if b[p:p+4]==b'DATA': s=p+4+struct.unpack_from('<I',b,p+4)[0]; return b[s:s+struct.unpack_from('<I',b,p+8)[0]]


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_IMG = os.path.join(ROOT, "site", "public", "deadlock", "game", "broker-xmas-2026")
API = "https://api.deadlock-api.com/v1/assets/items?language=english"
UA = "vestigo.gg deadlock-assets/1.0 (+https://vestigo.gg)"
ARCHIVOS_LOC = ("attributes", "gc_mod_names", "main", "mods", "seasonal", "christmas_items", "heroes")


def bajar(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()


def textos(idioma):
    base = os.path.join(os.path.dirname(P), "resource", "localization")
    d = {}
    for f in ARCHIVOS_LOC:
        ruta = os.path.join(base, f"citadel_{f}", f"citadel_{f}_{idioma}.txt")
        for ln in open(ruta, encoding="utf-8-sig"):
            m = re.match(r'^\s*"([^"]+)"\s*"((?:[^"\\]|\\.)*)"', ln)
            if m:
                d.setdefault(m[1].lower(), m[2].replace('\\"', '"').replace("\\n", " ").replace("\u2060", ""))
    return d


def localizar(item, juego, locs):
    """El objeto de la API con los textos de un idioma; `locs` va del preferido al de respaldo."""
    def t(clave):
        return next((l[clave.lower()] for l in locs if clave.lower() in l), None)

    def frase(clave):
        s = t(clave.lstrip("#"))
        assert s is not None, clave
        s = re.sub(r"<br>\s*(?:<br>\s*)?\{s:ability_status\}", "", s).replace("{s:ability_status}", "")
        s = re.sub(r"\{g:citadel_inline_attribute:'(\w+)'\}",
                   lambda m: f'<span class="inline-attribute-label {m[1]}">{t("InlineAttribute_" + m[1])}</span>', s)
        s = re.sub(r"\{s:(\w+)\}", lambda m: str(item["properties"][m[1]]["value"]).lstrip("+"), s)
        assert "{" not in s and "None" not in s, (clave, s)
        return s

    out = {k: item.get(k) for k in ("id", "class_name", "type", "item_tier", "item_slot_type", "is_active_item", "image", "imbue")}
    out["name"] = t(item["class_name"])
    out["properties"] = {}
    for k, p in item["properties"].items():
        tok = juego["m_mapAbilityProperties"].get(k, {}).get("m_strLocTokenOverride") or k
        q = {x: p[x] for x in ("value", "icon", "css_class", "disable_value", "scale_function") if x in p}
        q["label"], q["postfix"], q["prefix"] = t(tok + "_label"), t(tok + "_postfix") or "", t(tok + "_prefix") or ""
        out["properties"][k] = q
    out["tooltip_sections"] = json.loads(json.dumps(item["tooltip_sections"]))
    secs = juego["m_vecTooltipSectionInfo"]
    assert len(secs) == len(out["tooltip_sections"]), item["class_name"]
    for a, b in zip(secs, out["tooltip_sections"]):
        aa, bb = a["m_vecSectionAttributes"], b["section_attributes"]
        assert len(aa) == len(bb), item["class_name"]
        for x, y in zip(aa, bb):
            if x.get("m_strLocString"):
                y["loc_string"] = frase(x["m_strLocString"])
    return out


def main():
    v = Vpk(P)
    T = dict(enumerate(N))
    lee = lambda n: load(data(v.read(f"scripts/{n}.vdata_c")), T)
    objetos = {k: x for k, x in lee("abilities").items() if isinstance(x, dict) and x.get("m_eChristmasBrokerTier")}
    general = lee("generic_data")
    api = {i["class_name"]: i for i in json.loads(bajar(API))}
    en, latam, es = textos("english"), textos("latam"), textos("spanish")

    items = []
    for k, x in objetos.items():
        a = api[k]
        for p, q in x["m_mapAbilityProperties"].items():
            if "m_strValue" in q and p in a["properties"]:
                assert str(a["properties"][p]["value"]) == str(q["m_strValue"]), (k, p)
        items.append({
            "en": localizar(a, x, [en]),
            "es": localizar(a, x, [latam, es, en]),
            "tier": int(x["m_eChristmasBrokerTier"][-1]),
            "excluded": (x.get("m_CorruptedItemInfo") or {}).get("m_vecExcludedPenalties", []),
            "noBrawl": bool(x.get("m_bChristmasBrokerDisabledInStreetBrawl")),
            "onePerTeam": bool(x.get("m_bChristmasBrokerOfferedToOnePlayerPerTeam")),
            "trailingOnly": bool(x.get("m_bChristmasBrokerOfferedToTrailingTeamOnly")),
            "weight": x.get("m_flChristmasBrokerOfferWeight", 1),
            "disabledHeroes": x.get("m_vecDisabledOnHeroes", []),
            "brawl": {p: q["m_strStreetBrawlValue"] for p, q in x["m_mapAbilityProperties"].items() if q.get("m_strStreetBrawlValue")},
        })

    def penas(o):
        if isinstance(o, dict):
            if "m_vecCorruptedPenaltyDefs" in o:
                return o["m_vecCorruptedPenaltyDefs"]
            o = list(o.values())
        for x in o if isinstance(o, list) else []:
            r = penas(x)
            if r:
                return r

    penalties = []
    for d in penas(general):
        e = [[float(str(n).rstrip("m")) for n in f["m_strBonusPerTier"][1:5]] for f in d["m_vecEffects"]]
        penalties.append({"key": d["m_strName"], "weight": d["m_flRollWeight"], "effects": e})
    json.dump({"items": items, "penalties": penalties}, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
    print(f"{len(items)} objetos, {len(penalties)} contras -> {sys.argv[1]}")

    if "--imagenes" in sys.argv:
        from PIL import Image
        os.makedirs(OUT_IMG, exist_ok=True)
        for i in items:
            url = i["en"]["image"]
            im = Image.open(io.BytesIO(bajar(url))).convert("RGB")
            im.save(os.path.join(OUT_IMG, url.split("/")[-1].replace(".png", ".webp")), quality=84, method=6)
        print(f"{len(items)} imágenes -> {OUT_IMG}")


if __name__ == "__main__":
    main()
