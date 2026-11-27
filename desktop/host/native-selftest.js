// Runs only in an explicit, isolated native --self-test profile. No human timing claims.
window.__nativeSelfTestResult = null;
(async () => {
  const phase = window.__nativeSelfTestPhase;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const status = () => document.querySelector('[aria-label="입력 자동 저장"]')?.innerText || '';
  const until = async predicate => { const deadline = Date.now() + 20000; while (!predicate()) { if (Date.now() > deadline) throw Error('Timed out waiting for app state: ' + status()); await wait(100); } };
  const dirty = () => { const event = new Event('beforeunload', {cancelable:true}); window.dispatchEvent(event); return event.defaultPrevented; };
  const settled = () => /준비됨|완료/.test(status()) && !/반영 중|저장 중|실패/.test(status()) && !dirty();
  const read = async () => {
    const db = await new Promise((resolve,reject) => { const r=indexedDB.open('key-communicator-manual-journal-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error); });
    const tx=db.transaction(['events','drafts'],'readonly');
    const all=name=>new Promise((resolve,reject)=>{const r=tx.objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const [events,drafts]=await Promise.all([all('events'),all('drafts')]);db.close();return {format:'key-communicator-manual-journal-1',events,drafts};
  };
  const hash = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(n=>n.toString(16).padStart(2,'0')).join('');
  await until(settled);
  const before=await read();
  if(phase==='write') {
    if(before.events.length||before.drafts.length)throw Error('Write test requires an empty isolated profile; existing records were preserved');
    const actor=document.querySelector('select[aria-label="직접 입력 구분"]');
    if(!actor)throw Error('Actor selector missing');
    actor.value='test_driver';actor.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    const clicked=[];
    for(const label of ['ㅇㅁ0','ㅣ1']) {
      const key=[...document.querySelectorAll('#phone-simulator-cheonjiin button:not([disabled])')].find(b=>(b.textContent||'').replace(/\s/g,'')===label);
      if(!key)throw Error('Actual simulator key missing: '+label);key.click();clicked.push(label);await wait(100);
    }
    await until(settled);
    const journal=await read(),draft=journal.drafts[0],inputs=journal.events.filter(e=>e.kind==='input');
    const generated=draft?.run?.results?.[0]?.generated;
    if(inputs.length!==2||inputs.some(e=>e.actor!=='test_driver'||e.outcome!=='accepted')||generated!=='い')throw Error('Actual input or saved result mismatch');
    return {passed:true,phase,saveStatus:status(),actualButtons:clicked,generated,runId:draft.id,tracksSha256:await hash(draft.run.tracks),webBuildIdentity:draft.run.researchCapture?.build?.id,humanTimeMs:draft.run.studyContext?.humanTimeMs,journal};
  }
  if(phase!=='reopen')throw Error('Unknown test phase');
  const original=before.drafts.find(d=>d.actor==='test_driver'&&d.state==='active');
  if(!original)throw Error('No original active test draft to restore');
  const beforeTracks=await hash(original.run.tracks);
  const details=[...document.querySelectorAll('[aria-label="입력 자동 저장"] details')].find(d=>d.querySelector('summary')?.textContent.includes('중단된 입력 복구'));
  const restore=details&&[...details.querySelectorAll('button:not([disabled])')].find(b=>b.textContent.includes('에이전트 검증'));
  if(!restore)throw Error('Real recovery button missing');restore.click();await wait(200);await until(settled);
  const journal=await read(),restored=journal.drafts.find(d=>d.id===original.id);
  const oldIntact=before.events.every(e=>JSON.stringify(journal.events.find(n=>n.id===e.id))===JSON.stringify(e));
  const sessions=[...new Set(journal.events.filter(e=>e.runId===original.id).map(e=>e.pageSessionId))];
  const afterTracks=await hash(restored?.run?.tracks);
  const generated=restored?.run?.results?.[0]?.generated;
  if(!oldIntact||beforeTracks!==afterTracks||sessions.length<2||generated!=='い'||!journal.events.some(e=>e.runId===original.id&&e.kind==='resume'))throw Error('Restart/restore verification failed');
  return {passed:true,phase,saveStatus:status(),generated,originalRunId:original.id,restoredRunId:restored.id,originalEventsUnchanged:oldIntact,originalTracksSha256:beforeTracks,restoredTracksSha256:afterTracks,pageSessionIds:sessions,webBuildIdentity:restored.run.researchCapture?.build?.id,humanTimeMs:restored.run.studyContext?.humanTimeMs,journal};
})().then(result=>{window.__nativeSelfTestResult=JSON.stringify(result);}).catch(error=>{window.__nativeSelfTestResult=JSON.stringify({passed:false,error:String(error)});});
