import json,sys,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'windows'))

class OllamaConnectionPoolTests(unittest.IsolatedAsyncioTestCase):
    """0.4.3 B1: every Ollama call shares one keep-alive client instead of opening a new connection."""
    async def test_calls_share_one_client_and_shutdown_closes_it(self):
        import httpx,models as m
        done=json.dumps({'done':True,'done_reason':'stop'})
        def reply(request):
            if request.url.path=='/api/tags':return httpx.Response(200,json={'models':[{'name':m.NMT}]})
            if request.url.path=='/api/ps':return httpx.Response(200,json={'models':[]})
            return httpx.Response(200,content=(json.dumps({'message':{'content':'好'}})+'\n'+done).encode())
        real=httpx.AsyncClient;made=[]
        def factory(**kw):
            client=real(transport=httpx.MockTransport(reply),**kw);made.append(client);return client
        await m.close_ollama_http()
        with patch.object(m.httpx,'AsyncClient',factory),patch.dict(m.dependency_status,{'checked_at':0}),patch.dict(m.placement,{},clear=True):
            self.assertEqual(''.join([t async for t in m.ollama_tokens('Hello',[],[])]),'好')
            self.assertEqual(''.join([t async for t in m.ollama_tokens('Again',[],[])]),'好')
            self.assertTrue((await m.translation_health())['available'] or m.NMT_ENGINE!='ollama')
            await m.check_placement(m.ollama_http())
        self.assertEqual(len(made),1)
        self.assertIsInstance(made[0].timeout,httpx.Timeout)
        await m.close_ollama_http()
        self.assertTrue(made[0].is_closed)
        self.assertIsNone(m._ollama_http)

    async def test_closed_client_is_replaced(self):
        import models as m
        first=m.ollama_http();await m.close_ollama_http()
        second=m.ollama_http()
        self.assertIsNot(first,second);self.assertFalse(second.is_closed)
        await m.close_ollama_http()

if __name__=='__main__':unittest.main()
