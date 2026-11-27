// Run against a fresh local Firestore emulator with website/firestore.rules loaded.
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getFirestore, connectFirestoreEmulator, collection, doc, getDocsFromServer, getDocFromServer,
  updateDoc, serverTimestamp, terminate, setLogLevel,
} from 'firebase/firestore';
import { prepareFeedback, removeFeedback } from '../src/lib/feedbackWrites';

setLogLevel('silent');
const projectId = 'demo-keycom-p1';
const apps = ['writer', 'admin'].map(name=>initializeApp({ projectId }, name));
const [writer, admin] = apps.map((app,i)=>{
  const db=getFirestore(app);
  const mockUserToken = i === 0 ? {sub:'fixture-writer'} :
    {sub:'fixture-admin',email:'bti0497@gmail.com',email_verified:true};
  connectFirestoreEmulator(db,'127.0.0.1',18785,{mockUserToken});
  return db;
});
const count = async (name:string) => (await getDocsFromServer(collection(admin,name))).size;
const counts = () => Promise.all(['feedbackPosts','feedbackPrivateContacts'].map(count));
const draft = { nickname:'Fixture',category:'bug' as const,targetApp:'general' as const,
  title:'Local fixture',content:'Local regression fixture',privateContact:'fixture.invalid' };
try {
  assert.deepEqual(await counts(),[0,0],'needs empty local emulator');
  const send = prepareFeedback(writer,draft);
  const id = await send('fixture-writer');
  assert.deepEqual(await counts(),[1,1]);
  assert.equal(await send('fixture-writer'),id,'retry after acknowledged or lost response');
  assert.deepEqual(await counts(),[1,1]);
  assert.equal((await getDocFromServer(doc(admin,'feedbackPrivateContacts',id))).get('contact'),draft.privateContact);
  assert.equal((await getDocFromServer(doc(writer,'feedbackPosts',id))).get('contact'),undefined);
  await assert.rejects(getDocFromServer(doc(writer,'feedbackPrivateContacts',id)));
  await removeFeedback(writer,id);
  assert.deepEqual(await counts(),[0,0]);
  const invalid = prepareFeedback(writer,{...draft,privateContact:'x'});
  for(let i=0;i<2;i++) {
    await assert.rejects(invalid('fixture-writer'));
    assert.deepEqual(await counts(),[0,0]);
  }
  const plain = await prepareFeedback(writer,{...draft,privateContact:''})('fixture-writer');
  assert.deepEqual(await counts(),[1,0]);
  await removeFeedback(writer,plain);
  assert.deepEqual(await counts(),[0,0]);
  const review = await prepareFeedback(writer,draft)('fixture-writer');
  await updateDoc(doc(admin,'feedbackPosts',review),{status:'reviewing',updatedAt:serverTimestamp()});
  await assert.rejects(removeFeedback(writer,review));
  assert.deepEqual(await counts(),[1,1]);
  await removeFeedback(admin,review);
  assert.deepEqual(await counts(),[0,0]);
  for (const targetApp of ['web-pwa', 'android-apk', 'desktop-v0.2.0', 'ime-v0.1.0', 'desktop-v0.2.1', 'ime-v0.1.1'] as const) {
    const post = await prepareFeedback(writer,{...draft,targetApp})('fixture-writer');
    assert.equal((await getDocFromServer(doc(writer,'feedbackPosts',post))).get('targetApp'),targetApp);
    await removeFeedback(writer,post);
  }
  assert.deepEqual(await counts(),[0,0]);
  console.log('PASS Android APK, Web PWA, old and new Windows MSI feedback target round trips');
  console.log('PASS atomic create, same-intent retry, private read, author delete, two rollbacks, no-contact delete, review retention, admin delete');
} finally {
  await Promise.all([writer,admin].map(db=>terminate(db)));
  await Promise.all(apps.map(app=>deleteApp(app)));
}
