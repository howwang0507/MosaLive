"""MOSA_NMT_WARMUP in windows/models.py: default on; '0' skips the translator warm-up at startup."""
import ast,os,unittest
from pathlib import Path
SRC=Path(__file__).resolve().parents[1]/'windows'/'models.py'

class NmtWarmupTests(unittest.TestCase):
    def setUp(self):
        self.tree=ast.parse(SRC.read_text(encoding='utf-8'))
        node=next(n for n in self.tree.body if isinstance(n,ast.Assign) and any(getattr(t,'id','')=='NMT_WARMUP' for t in n.targets))
        self.expr=compile(ast.Expression(node.value),str(SRC),'eval')
    def value(self,env):
        class Env(dict):
            def get(self,k,d=None):return super().get(k,d)
        return eval(self.expr,{'os':type('os',(),{'environ':Env(env)})})
    def test_default_and_override(self):
        self.assertTrue(self.value({}))
        self.assertTrue(self.value({'MOSA_NMT_WARMUP':'1'}))
        self.assertFalse(self.value({'MOSA_NMT_WARMUP':'0'}))
    def test_boot_guards_the_warmup_request(self):
        boot=next(n for n in self.tree.body if isinstance(n,ast.AsyncFunctionDef) and n.name=='boot')
        guards=[n for n in ast.walk(boot) if isinstance(n,ast.If) and 'NMT_WARMUP' in ast.unparse(n.test)]
        self.assertTrue(guards)
        self.assertIn('api/generate',ast.unparse(guards[0].orelse[0]))

if __name__=='__main__':unittest.main()
