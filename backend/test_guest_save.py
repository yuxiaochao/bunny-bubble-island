import json
import unittest
import hashlib
from guest_save import handler, process, PATH_LOAD, PATH_SAVE, DDBStore

class Memory:
    def __init__(self):self.rows={}
    def get(self,key):return self.rows.get(key)
    def put(self,key,name,profile,revision):
        r=self.rows.get(key)
        if (r["revision"] if r else 0)!=revision:return False
        self.rows[key]={"nickname":name,"profile":profile,"revision":revision+1}
        return True

class TestGuest(unittest.TestCase):
    def setUp(self):self.store=Memory();self.a="a"*64;self.b="b"*64
    def save(self,token,name,p,r):return process(PATH_SAVE,{"p_token":token,"p_nickname":name,"p_profile":p,"p_revision":r},self.store)
    def load(self,token):return process(PATH_LOAD,{"p_token":token},self.store)
    def test_same_name_separate_rows(self):
        self.assertEqual(self.save(self.a,"兔兔",{"stars":1},0)["status"],"saved")
        self.assertEqual(self.save(self.b,"兔兔",{"stars":30},0)["status"],"saved")
        self.assertEqual(self.load(self.a)["profile"]["stars"],1)
        self.assertEqual(self.load(self.b)["profile"]["stars"],30)
        self.assertEqual(self.load("c"*64)["status"],"missing")
        self.assertNotIn(self.a,self.store.rows)
        self.assertIn(hashlib.sha256(self.a.encode()).hexdigest(),self.store.rows)
    def test_compare_and_set(self):
        self.save(self.a,"A",{"stars":10},0)
        self.assertEqual(self.save(self.a,"A",{"stars":20},1)["revision"],2)
        self.assertEqual(self.save(self.a,"A",{"stars":0},1)["status"],"conflict")
        self.assertEqual(self.load(self.a)["profile"]["stars"],20)
    def test_invalid_inputs(self):
        for name,p,r in [("",{},0),("a\n",{},0),("A",{"large":"x"*66000},0),("A",[],0),("A",{},True),("A",{},-1)]:
            self.assertEqual(self.save(self.a,name,p,r)["status"],"invalid")
        self.assertEqual(self.load("name-only")["status"],"invalid")
        self.assertFalse(self.store.rows)
    def test_http_only_allowed_routes_origin_and_no_cache(self):
        e={"requestContext":{"http":{"method":"POST"}},"rawPath":PATH_LOAD,"headers":{"origin":"https://bunny-bubble-island.amplify.app"},"body":json.dumps({"p_token":self.a})}
        q=handler(e,None,self.store);self.assertEqual(q["statusCode"],200);self.assertEqual(q["headers"]["cache-control"],"no-store")
        self.assertEqual(json.loads(q["body"])["status"],"missing")
        e["headers"]["origin"]="https://example.net";self.assertEqual(handler(e,None,self.store)["statusCode"],403)
        e["headers"]["origin"]="https://yuxiaochao.github.io";e["rawPath"]="/list";self.assertEqual(handler(e,None,self.store)["statusCode"],404)

if __name__=="__main__":unittest.main()
