import {createServer,type Server} from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {ResearchDatabase,Conflict} from './database';

export interface ApiOptions {database:ResearchDatabase;token:string;origins:string[];port:number;dropResponseOnce?:boolean;}
export async function startApi(options:ApiOptions):Promise<Server> {
  if(options.token.length<32)throw new Error('연결 키는 32자 이상이어야 합니다.');
  for(const origin of options.origins){const u=new URL(origin);if(u.origin!==origin||u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw new Error('허용 origin은 명시적 loopback origin이어야 합니다.');}
  let drop=options.dropResponseOnce;
  const server=createServer(async(req,res)=>{
    const reply=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    const origin=req.headers.origin;
    const expectedHost=`127.0.0.1:${(server.address() as {port:number}).port}`;
    if(req.headers.host!==expectedHost||typeof origin!=='string'||!options.origins.includes(origin)){reply(403,{error:'Host/Origin 거부'});return;}
    res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
    if(req.method==='OPTIONS') {
      const requested=String(req.headers['access-control-request-headers']||'').toLowerCase().split(',').map(s=>s.trim());
      if(!['GET','POST'].includes(String(req.headers['access-control-request-method']))||requested.some(h=>!['authorization','content-type'].includes(h))){reply(403,{error:'preflight 거부'});return;}
      res.setHeader('Access-Control-Allow-Methods','GET, POST');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');reply(204,null);return;
    }
    const expected=Buffer.from(`Bearer ${options.token}`),actual=Buffer.from(req.headers.authorization||'');
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected)){reply(401,{error:'로컬 연결 키가 필요합니다.'});return;}
    const path=req.url||'';
    try {
      if(req.method==='GET'&&path==='/v1/health'){reply(200,{schema:1,databaseId:options.database.databaseId,location:options.database.location,...options.database.counts()});return;}
      if(req.method==='GET'&&path==='/v1/entries'){reply(200,{entries:options.database.rows()});return;}
      if(req.method==='GET'&&path.startsWith('/v1/entries/')){const row=options.database.get(decodeURIComponent(path.slice('/v1/entries/'.length)));reply(row?200:404,row||{error:'기록 없음'});return;}
      if(req.method!=='POST'||path!=='/v1/entries'){reply(404,{error:'지원하지 않는 경로'});return;}
      if(req.headers['content-type']!=='application/json'){reply(415,{error:'application/json 필요'});return;}
      const chunks:Buffer[]=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16*1024*1024){reply(413,{error:'16MiB 요청 한도 초과'});return;}chunks.push(chunk);}
      const raw=Buffer.concat(chunks).toString('utf8');
      try {
        const receipt=await options.database.save(JSON.parse(raw));
        // Only injected by Node tests, never exposed as an HTTP switch.
        if(drop){drop=false;req.socket.destroy();return;}
        reply(200,receipt);
      }catch(e){options.database.quarantine(raw,String(e));reply(e instanceof Conflict?409:422,{error:String(e)});}
    } catch(e){reply(500,{error:String(e)});}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(options.port,'127.0.0.1',()=>resolve());});return server;
}
