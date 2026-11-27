import {
  collection, doc, getDocFromServer, serverTimestamp, writeBatch, type Firestore,
} from 'firebase/firestore';
import type { NewFeedbackInput } from './firebase';

// The retry closure owns one immutable draft and one document ID.
export function prepareFeedback(db: Firestore, input: NewFeedbackInput) {
  const post = doc(collection(db, 'feedbackPosts'));
  const { privateContact, ...fields } = input;
  return async (authorUid: string) => {
    const immutable = { ...fields, authorUid };
    const batch = writeBatch(db);
    batch.set(post, {
      ...immutable, status: 'received', visibility: 'public', adminReply: null,
      adminRepliedAt: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    if (privateContact) {
      batch.set(doc(db, 'feedbackPrivateContacts', post.id), {
        authorUid, contact: privateContact, createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      // A lost acknowledgement can cause the next create to be denied as an update.
      // Only a server read of this intent's immutable fields can acknowledge it.
      const prior = await getDocFromServer(post).catch(() => null);
      if (!prior?.exists() || !Object.entries(immutable).every(([k,v]) => prior.get(k) === v)) throw error;
    }
    return post.id;
  };
}

export function removeFeedback(db: Firestore, id: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'feedbackPrivateContacts', id));
  batch.delete(doc(db, 'feedbackPosts', id));
  return batch.commit();
}
