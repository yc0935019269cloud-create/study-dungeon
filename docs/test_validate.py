import unittest,json
from validate import check,evaluate,Path
d=Path(__file__).parent
import subprocess
fixture=json.loads(subprocess.check_output(['node',str(d.parent/'tests/fixture.cjs')]))
fixture['questions']=fixture['questions'][:1]
example=json.dumps(fixture).encode()
class Cases(unittest.TestCase):
 def setUp(self):
    self.x=json.loads(example)
    self.q=self.x['questions'][0]
 def errors(self,**kw):return check(json.dumps(self.x).encode(),**kw)
 def test_good(self):self.assertFalse(self.errors())
 def test_bom(self):self.assertFalse(check(b'\xef\xbb\xbf'+example))
 def test_dup(self):self.assertTrue(check(b'{"a":1,"a":2}'))
 def test_link(self):self.x['lessons'][0]['check']='q3';self.assertTrue(self.errors())
 def test_empty(self):self.q['stem']='  ';self.assertTrue(self.errors())
 def test_id(self):self.x['questions'].append(self.q);self.assertTrue(self.errors())
 def test_xss(self):self.q['stem']='<img src=x>';self.assertTrue(self.errors())
 def test_url(self):self.q['ref']='https://invalid.example';self.assertTrue(self.errors())
 def test_key(self):self.q['key']='fake';self.assertTrue(self.errors())
 def test_fence(self):self.assertTrue(check(b'~~~{}~~~'))
 def test_size(self):self.assertTrue(check(b' '*1048577))
 def test_answer(self):self.q['answer']='5';self.assertTrue(self.errors())
 def test_similar(self):self.q['options'][:2]=['Ａ','a '];self.assertTrue(self.errors())
 def test_ref(self):self.assertTrue(self.errors(src='不同內容'))
 def test_original(self):
    self.x['lessons']=[]
    orig=dict(self.q)
    self.assertFalse(self.errors(task='explain',original=orig))
    self.q['answer']='C';self.assertTrue(self.errors(task='explain',original=orig))
 def test_less(self):self.q['feedback'].pop();self.assertTrue(self.errors())
 def test_error(self):self.assertTrue(check(b'{"error":"?"}'))
 def test_utf(self):self.assertTrue(check(b'\xff'))
if __name__=='__main__':unittest.main()
