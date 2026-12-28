"""Guest-only save API. Display name is never the key; no enumeration route."""
import base64
import hashlib
import json
import os
import re
import unicodedata
import zlib
from datetime import datetime, timezone

MAX_PROFILE_BYTES = 65536
TOKEN = re.compile(r"^[a-f0-9]{64}$")
ALLOWED_ORIGINS = {"https://bunny-bubble-island.amplify.app", "https://yuxiaochao.github.io"}
PATH_LOAD = "/rest/rpc/bubble_guest_load"
PATH_SAVE = "/rest/rpc/bubble_guest_save"

def encode(p):
    return json.dumps(p, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")

def valid_name(name):
    return isinstance(name, str) and 1 <= len(name.strip()) <= 24 and not any(unicodedata.category(x) == "Cc" for x in name)

class DDBStore:
    def __init__(self, client=None, table=None):
        if client is None:
            import boto3
            from botocore.config import Config
            client = boto3.client("dynamodb", config=Config(connect_timeout=2,read_timeout=4,retries={"max_attempts":1,"mode":"standard"}))
        self.client = client
        self.table = table or os.environ["TABLE_NAME"]

    def get(self, key):
        result = self.client.get_item(TableName=self.table, Key={"token_hash": {"S": key}}, ConsistentRead=True)
        item = result.get("Item")
        if not item:
            return None
        profile = json.loads(zlib.decompress(item["profile"]["B"]).decode("utf-8"))
        return {"nickname": item["nickname"]["S"], "profile": profile, "revision": int(item["revision"]["N"])}

    def put(self, key, name, profile, revision):
        item = {
            "token_hash": {"S": key}, "nickname": {"S": name},
            "profile": {"B": zlib.compress(encode(profile), 6)},
            "revision": {"N": str(revision + 1)},
            "updated_at": {"S": datetime.now(timezone.utc).isoformat()}
        }
        args = {"TableName": self.table, "Item": item}
        if revision == 0:
            args["ConditionExpression"] = "attribute_not_exists(token_hash)"
        else:
            args.update(ConditionExpression="#revision = :expected",
                        ExpressionAttributeNames={"#revision": "revision"},
                        ExpressionAttributeValues={":expected": {"N": str(revision)}})
        try:
            self.client.put_item(**args)
            return True
        except self.client.exceptions.ConditionalCheckFailedException:
            return False

def process(path, body, store):
    if not isinstance(body, dict):
        return {"status": "invalid"}
    token = body.get("p_token")
    if not isinstance(token, str) or TOKEN.fullmatch(token) is None:
        return {"status": "invalid"}
    key = hashlib.sha256(token.encode("ascii")).hexdigest()
    if path == PATH_LOAD:
        row = store.get(key)
        return {"status": "ok", **row} if row else {"status": "missing"}
    if path != PATH_SAVE:
        return {"status": "invalid"}
    name = body.get("p_nickname")
    revision = body.get("p_revision")
    profile = body.get("p_profile")
    if not valid_name(name) or type(revision) is not int or not 0 <= revision < 2147483646 or not isinstance(profile, dict):
        return {"status": "invalid"}
    try:
        if len(encode(profile)) > MAX_PROFILE_BYTES:
            return {"status": "invalid"}
    except (ValueError, UnicodeError, TypeError, RecursionError):
        return {"status": "invalid"}
    if store.put(key, name.strip(), profile, revision):
        return {"status": "saved", "revision": revision + 1}
    row = store.get(key)
    return {"status": "conflict", **row} if row else {"status": "missing"}

def response(status, data):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(data, ensure_ascii=False)}

_STORE = None

def handler(event, context, store=None):
    global _STORE
    # API Gateway supplies CORS headers; this server-side origin check is not
    # authorization. The high-entropy secret is the only row capability.
    method = (event.get("requestContext", {}).get("http", {}) or {}).get("method")
    path = event.get("rawPath")
    headers = {str(k).lower(): v for k, v in (event.get("headers") or {}).items()}
    if method != "POST" or path not in (PATH_LOAD, PATH_SAVE):
        return response(404, {"status": "not_found"})
    if headers.get("origin") not in ALLOWED_ORIGINS:
        return response(403, {"status": "forbidden"})
    raw = event.get("body")
    if not isinstance(raw, str) or len(raw) > 110000:
        return response(413, {"status": "invalid"})
    try:
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw, validate=True).decode("utf-8")
        if len(raw.encode("utf-8")) > 100000:
            return response(413, {"status": "invalid"})
        body = json.loads(raw)
        if store is None:
            if _STORE is None:
                _STORE = DDBStore()
            store = _STORE
        return response(200, process(path, body, store))
    except (ValueError, UnicodeError, TypeError, RecursionError):
        return response(400, {"status": "invalid"})
    except Exception:
        # Never log request, token, name, or profile. Local save remains safe.
        return response(503, {"status": "unavailable"})
