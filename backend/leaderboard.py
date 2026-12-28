"""Opt-in casual ranking API. Private guest profiles are never enumerated.
Only an explicitly joined guest's own synced row can populate a public entry.
The underlying game is local-first, so this ranks reported progress; it is
not an anti-cheat certified competitive service.
"""
import base64
import hashlib
import json
import math
import os
import re
import unicodedata
import zlib

ORIGIN = "https://bunny-bubble-island.amplify.app"
LIST = "/rest/rpc/bubble_rank_list"
MEMBER = "/rest/rpc/bubble_rank_member"
TOKEN = re.compile(r"^[a-f0-9]{64}$")
STAGES = tuple(f"{i}-{j}" for i in range(1,5) for j in range(1,4))
WEAPONS = ("star","crystal","giant","ice","rainbow")
HEROES = ("hero","bear","cat")
BOARDS = {"main": ("MainRank","campaign_score"), "trial": ("TrialRank","trial_score")}

def token_key(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest() if isinstance(token,str) and TOKEN.fullmatch(token) else None

def public_name(name):
    if not isinstance(name,str):
        return None
    name = unicodedata.normalize("NFC",name.strip())
    if not 1 <= len(name) <= 24 or any(unicodedata.category(c).startswith("C") for c in name):
        return None
    return name

def badge_metrics(profile):
    if not isinstance(profile,dict):
        profile={}
    raw=profile.get("stageClears")
    raw=raw if isinstance(raw,list) else []
    clears=[]
    for stage in STAGES:
        if stage not in raw:
            break
        clears.append(stage)
    tiers=profile.get("trialTiers")
    tiers=tiers if isinstance(tiers,dict) else {}
    mastery=profile.get("masteryClears")
    mastery=mastery if isinstance(mastery,list) else []
    score=0
    for stage in clears:
        v=tiers.get(stage)
        n=v if type(v) is int and 1 <= v <= 3 else 0
        score+=max(n,1 if stage in mastery else 0)
    raw_duels=profile.get("duels")
    raw_duels=raw_duels if isinstance(raw_duels,dict) else {}
    duels=0
    for stage in clears:
        for weapon in WEAPONS:
            n=raw_duels.get(stage+"|"+weapon)
            if type(n) in (int,float) and 0 < n <= 80 and math.isfinite(n):
                duels+=1
    selected=profile.get("selected")
    hero=selected.get("hero") if isinstance(selected,dict) else None
    return {"clears":len(clears),"trialStars":score,"duels":duels,"hero":hero if hero in HEROES else "hero"}

def row_from_saved(row):
    name=public_name(row.get("nickname"))
    if not name:
        return None
    m=badge_metrics(row.get("profile"))
    # Ranking precedence: primary metric, then secondary achievement.
    # Integer composite is bounded; equal score earns equal rank.
    return {"nickname":name,**m,"campaign_score":m["clears"]*100+m["trialStars"],
            "trial_score":m["trialStars"]*100+m["duels"],"revision":row["revision"]}

def public_entry(row,me=False,rank=None):
    entry={k:row[k] for k in ("nickname","clears","trialStars","duels","hero")}
    entry["me"]=bool(me)
    if rank is not None:entry["rank"]=rank
    return entry

class DDBLeaderboard:
    def __init__(self,client=None,guest=None,table=None):
        if client is None:
            import boto3
            from botocore.config import Config
            client=boto3.client("dynamodb",config=Config(connect_timeout=2,read_timeout=4,retries={"max_attempts":1,"mode":"standard"}))
        self.client=client
        self.guest=guest or os.environ["GUEST_TABLE"]
        self.table=table or os.environ["RANK_TABLE"]

    def saved(self,key):
        result=self.client.get_item(TableName=self.guest,Key={"token_hash":{"S":key}},ConsistentRead=True)
        raw=result.get("Item")
        if raw is None:return None
        return {"nickname":raw["nickname"]["S"],"profile":json.loads(zlib.decompress(raw["profile"]["B"]).decode("utf-8")),"revision":int(raw["revision"]["N"])}

    @staticmethod
    def decode(item):
        return {k:(int(v["N"]) if "N" in v else v["S"]) for k,v in item.items() if "N" in v or "S" in v}

    def member(self,key):
        r=self.client.get_item(TableName=self.table,Key={"token_hash":{"S":key}},ConsistentRead=True).get("Item")
        return self.decode(r) if r else None

    def publish(self,key,row,join):
        attrs={"token_hash":key,"board":"all",**row}
        item={k:{"N":str(v)} if type(v) is int else {"S":v} for k,v in attrs.items()}
        condition="attribute_not_exists(token_hash) OR #rev <= :rev" if join else "attribute_exists(token_hash) AND #rev <= :rev"
        try:
            self.client.put_item(TableName=self.table,Item=item,ConditionExpression=condition,
                ExpressionAttributeNames={"#rev":"revision"},ExpressionAttributeValues={":rev":{"N":str(row["revision"])}})
            return True
        except self.client.exceptions.ConditionalCheckFailedException:
            return False

    def withdraw(self,key):
        self.client.delete_item(TableName=self.table,Key={"token_hash":{"S":key}})

    def top(self,board):
        index,metric=BOARDS[board]
        result=self.client.query(TableName=self.table,IndexName=index,
            KeyConditionExpression="#board = :all",
            ExpressionAttributeNames={"#board":"board"},
            ExpressionAttributeValues={":all":{"S":"all"}},ScanIndexForward=False,Limit=50)
        return [self.decode(item) for item in result.get("Items",[])]

def process(path,body,store):
    if not isinstance(body,dict):return {"status":"invalid"}
    key=token_key(body.get("p_token"))
    if path==LIST:
        board=body.get("p_board","main")
        if board not in BOARDS:return {"status":"invalid"}
        rows=store.top(board);metric=BOARDS[board][1];last=None;rank=0;entries=[]
        for n,row in enumerate(rows,1):
            if row[metric]!=last:rank=n;last=row[metric]
            entries.append(public_entry(row,row.get("token_hash")==key,rank))
        mine=store.member(key) if key else None
        return {"status":"ok","board":board,"stageTotal":len(STAGES),"entries":entries,
            "mine":public_entry(mine,True) if mine else None}
    if path!=MEMBER or key is None:return {"status":"invalid"}
    action=body.get("p_action")
    if action=="leave":
        store.withdraw(key);return {"status":"ok","joined":False}
    if action=="status":
        mine=store.member(key);return {"status":"ok","joined":bool(mine),"mine":public_entry(mine,True) if mine else None}
    if action not in ("join","refresh"):return {"status":"invalid"}
    # A refresh can NEVER silently opt a player in.
    if action=="refresh" and not store.member(key):return {"status":"ok","joined":False}
    saved=store.saved(key)
    if not saved:return {"status":"save-required"}
    row=row_from_saved(saved)
    if not row:return {"status":"nickname-invalid"}
    if not store.publish(key,row,action=="join"):
        existing=store.member(key)
        return {"status":"ok","joined":bool(existing),"mine":public_entry(existing,True) if existing else None}
    return {"status":"ok","joined":True,"mine":public_entry(row,True)}

def response(code,data):
    return {"statusCode":code,"headers":{"content-type":"application/json","cache-control":"no-store"},"body":json.dumps(data,ensure_ascii=False)}
_STORE=None
def handler(event,context,store=None):
    global _STORE
    method=(event.get("requestContext",{}).get("http",{}) or {}).get("method")
    path=event.get("rawPath")
    headers={str(k).lower():v for k,v in (event.get("headers") or {}).items()}
    if method!="POST" or path not in (LIST,MEMBER):return response(404,{"status":"not_found"})
    if headers.get("origin")!=ORIGIN:return response(403,{"status":"forbidden"})
    raw=event.get("body")
    if not isinstance(raw,str) or len(raw)>16000:return response(413,{"status":"invalid"})
    try:
        if event.get("isBase64Encoded"):raw=base64.b64decode(raw,validate=True).decode("utf-8")
        if len(raw.encode("utf-8"))>12000:return response(413,{"status":"invalid"})
        body=json.loads(raw)
        if store is None:
            if _STORE is None:_STORE=DDBLeaderboard()
            store=_STORE
        return response(200,process(path,body,store))
    except (ValueError,TypeError,UnicodeError,RecursionError):return response(400,{"status":"invalid"})
    except Exception:return response(503,{"status":"unavailable"})
