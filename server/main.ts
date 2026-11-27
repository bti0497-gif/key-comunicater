import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
import {ResearchDatabase,restoreDatabase} from './database';
import {startApi} from './api';

const args=process.argv.slice(2),command=args.shift()||'serve';
const option=(name:string,fallback?:string)=>{const i=args.indexOf('--'+name);return i<0?fallback:args[i+1];};
const path=resolve(option('db','.research/research.sqlite')!);
if(command==='restore') {
  const from=option('from');if(!from)throw new Error('--from 백업 경로 필요');console.log(JSON.stringify(await restoreDatabase(resolve(from),path),null,2));
} else {
  if(command!=='serve'&&!existsSync(path))throw new Error('지정한 원본 DB가 없습니다. 빈 DB를 만들지 않습니다.');
  const db=new ResearchDatabase(path,command!=='serve');
  if(command==='verify'){try{console.log(JSON.stringify(await db.verify(),null,2));}finally{db.close();}}
  else if(command==='backup'){try{const to=option('to');if(!to)throw new Error('--to 새 백업 경로 필요');console.log(JSON.stringify(await db.backup(to),null,2));}finally{db.close();}}
  else if(command==='export'){try{const to=option('to');if(!to)throw new Error('--to 새 JSON 경로 필요');console.log(JSON.stringify(await db.exportJson(to),null,2));}finally{db.close();}}
  else if(command==='serve') {
    await db.verify();
    const tokenPath=resolve(option('key',dirname(path)+'/connection.key')!);mkdirSync(dirname(tokenPath),{recursive:true});
    if(!existsSync(tokenPath))writeFileSync(tokenPath,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
    const token=readFileSync(tokenPath,'utf8').trim(),port=Number(option('port','4317'));
    const origins=option('origins','http://127.0.0.1:3000,http://localhost:3000')!.split(',');
    const server=await startApi({database:db,token,port,origins});
    console.log(JSON.stringify({listening:`http://127.0.0.1:${port}`,database:path,databaseId:db.databaseId,origins,keyFile:tokenPath,keyHint:'앱의 연결 키에 이 파일 내용을 붙여넣으세요. 로그에는 키를 출력하지 않습니다.'}));
    let closing=false;const close=()=>{if(closing)return;closing=true;server.close(()=>{db.close();process.exit(0);});server.closeIdleConnections();};process.on('SIGINT',close);process.on('SIGTERM',close);
  } else {db.close();throw new Error('serve | verify | export | backup | restore 중 하나를 사용하세요.');}
}
