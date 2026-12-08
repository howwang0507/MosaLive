"""Glossary terms: new source/target fields and the older ja/zh fields both work (windows/quality_checks.py)."""
import ast,json,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'windows'))
from quality_checks import term_source,term_target,quality_flags

class GlossaryTermTests(unittest.TestCase):
    def test_both_formats(self):
        self.assertEqual((term_source({'source':'ultimate','target':'大絕'}),term_target({'source':'ultimate','target':'大絕'})),('ultimate','大絕'))
        self.assertEqual((term_source({'ja':'配信','zh':'直播'}),term_target({'ja':'配信','zh':'直播'})),('配信','直播'))
        self.assertEqual((term_source({}),term_target({})),('',''))
    def test_missing_term_is_flagged_in_either_format(self):
        for terms in ([{'source':'ultimate','target':'大絕'}],[{'ja':'ultimate','zh':'大絕'}]):
            self.assertIn('missing_glossary_term',quality_flags('ultimate','特殊能力',terms=terms))
            self.assertNotIn('missing_glossary_term',quality_flags('ultimate','大絕',terms=terms))
    def test_repo_glossary_uses_new_format(self):
        terms=json.loads((ROOT/'glossary.json').read_text(encoding='utf-8'))
        self.assertTrue(terms and all(set(t)=={'source','target'} for t in terms))

class AppVersionTests(unittest.TestCase):
    """windows/models.py reports the extension manifest version instead of a hard-coded one."""
    def load(self,root):
        tree=ast.parse((ROOT/'windows'/'models.py').read_text(encoding='utf-8'))
        fn=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='app_version')
        ns={'json':json,'ROOT':root};exec(compile(ast.Module(body=[fn],type_ignores=[]),'models.py','exec'),ns)
        return ns['app_version']
    def test_reads_manifest(self):
        manifest=json.loads((ROOT/'extension'/'manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(self.load(ROOT)(),manifest['version'])
    def test_missing_manifest(self):
        with tempfile.TemporaryDirectory() as d:self.assertEqual(self.load(Path(d))(),'unknown')
    def test_no_hard_coded_version(self):
        self.assertNotIn("version='0.",(ROOT/'windows'/'models.py').read_text(encoding='utf-8'))

if __name__=='__main__':unittest.main()
