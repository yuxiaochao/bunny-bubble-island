import unittest,json,hashlib
from leaderboard import LIST,MEMBER,ORIGIN,process,handler,token_key,badge_metrics
A="a"*64
B="b"*64
C="c"*64
class Store:
    def __init__(self):
        self.saves={}
        self.members={}
    def saved(self,k):return self.saves.get(k)
    def member(self,k):return self.members.get(k)
    def publish(self,k,row,join):
        if not join and k not in self.members:return False
        if k in self.members and self.members[k]["revision"]>row["revision"]:return False
        self.members[k]={"token_hash":k,"board":"all",**row};return True
    def withdraw(self,k):self.members.pop(k,None)
    def top(self,board):
        m="campaign_score" if board=="main" else "trial_score"
        return sorted(self.members.values(),key=lambda r:r[m],reverse=True)[:50]

def saved(name,clears,tiers=None,duels=None):
    return {"nickname":name,"revision":1,"profile":{"stageClears":clears,"trialTiers":tiers or {},"duels":duels or {},"selected":{"hero":"bear"},"stars":9876,"private":"NEVER PUBLIC"}}

class RankingTests(unittest.TestCase):
    def setUp(self):
        self.store=Store()
        self.store.saves[token_key(A)]=saved("河畔",["1-1","1-2","1-3","2-1"],{"1-1":1})
        self.store.saves[token_key(B)]=saved("河畔",["1-1","1-2"],{"1-1":3,"1-2":2},{"1-1|star":42.0})
    def member(self,token,action):return process(MEMBER,{"p_token":token,"p_action":action},self.store)
    def board(self,name,token=None):return process(LIST,{"p_board":name,"p_token":token},self.store)
    def test_only_opt_in_and_distinct_same_nickname(self):
        self.assertEqual(self.board("main")["entries"],[])
        self.assertFalse(self.member(A,"refresh")["joined"])
        self.assertTrue(self.member(A,"join")["joined"])
        self.assertEqual(len(self.board("main")["entries"]),1)
        self.assertTrue(self.member(B,"join")["joined"])
        rows=self.board("main",A)["entries"]
        self.assertEqual([r["clears"] for r in rows],[4,2])
        self.assertEqual([r["me"] for r in rows],[True,False])
        self.assertEqual([r["nickname"] for r in rows],["河畔","河畔"])
    def test_two_boards_and_whitelist(self):
        self.member(A,"join");self.member(B,"join")
        data=self.board("trial",B)
        self.assertEqual(data["entries"][0]["trialStars"],5)
        self.assertTrue(data["entries"][0]["me"])
        self.assertEqual(set(data["entries"][0]),{"nickname","hero","clears","trialStars","duels","me","rank"})
        self.assertNotIn("NEVER PUBLIC",json.dumps(data))
        self.assertNotIn("token_hash",json.dumps(data))
        self.assertNotIn("revision",json.dumps(data))
        self.assertNotIn("private",json.dumps(data))
    def test_leave_prevents_implicit_rejoin(self):
        self.member(A,"join")
        self.member(A,"leave")
        self.assertFalse(self.member(A,"status")["joined"])
        self.assertFalse(self.member(A,"refresh")["joined"])
        self.assertEqual(self.board("main")["entries"],[])
    def test_saved_stats_are_authoritative_for_sync(self):
        self.member(A,"join")
        r=process(MEMBER,{"p_token":A,"p_action":"refresh","clears":999,"nickname":"假名"},self.store)
        self.assertEqual(r["mine"]["clears"],4)
        self.assertEqual(r["mine"]["nickname"],"河畔")
        self.store.saves[token_key(A)]["profile"]["trialTiers"]["1-2"]=2
        self.store.saves[token_key(A)]["revision"]=2
        self.assertEqual(self.member(A,"refresh")["mine"]["trialStars"],3)
    def test_ties_equal_rank_and_missing_guest(self):
        self.store.saves[token_key(B)]=self.store.saves[token_key(A)].copy()
        self.member(A,"join");self.member(B,"join")
        self.assertEqual([x["rank"] for x in self.board("main")["entries"]],[1,1])
        self.assertEqual(self.member(C,"join")["status"],"save-required")
        self.assertEqual(self.member("no","leave")["status"],"invalid")
    def test_canonical_bounds(self):
        p={"stageClears":["1-1","1-1","1-3","2-1"],"trialTiers":{"1-1":99,"2-1":3},"masteryClears":["1-1","1-3"],"duels":{"1-1|star":80,"1-1|ice":-1,"2-1|star":3}}
        self.assertEqual(badge_metrics(p),{"clears":1,"trialStars":1,"duels":1,"hero":"hero"})
    def test_route_and_origin_no_profile_leak(self):
        e={"requestContext":{"http":{"method":"POST"}},"rawPath":LIST,"headers":{"origin":ORIGIN},"body":'{"p_board":"main"}'}
        self.assertEqual(handler(e,None,self.store)["statusCode"],200)
        e["headers"]["origin"]="https://example.org";self.assertEqual(handler(e,None,self.store)["statusCode"],403)

if __name__=="__main__":unittest.main()
