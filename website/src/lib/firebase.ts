import { prepareFeedback, removeFeedback } from './feedbackWrites';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

export const ADMIN_EMAIL = 'bti0497@gmail.com';

export type FeedbackCategory = 'usage' | 'bug' | 'feature' | 'research';
export type FeedbackTargetApp =
  | 'desktop-v0.2.0'
  | 'desktop-v0.2.1'
  | 'ime-v0.1.0'
  | 'ime-v0.1.1'
  | 'android-apk'
  | 'web-pwa'
  | 'paper'
  | 'general';
export type FeedbackStatus = 'received' | 'reviewing' | 'answered' | 'closed';
export type FeedbackVisibility = 'public' | 'hidden';

export interface FeedbackPost {
  id: string;
  authorUid: string;
  nickname: string;
  category: FeedbackCategory;
  targetApp: FeedbackTargetApp;
  title: string;
  content: string;
  status: FeedbackStatus;
  visibility: FeedbackVisibility;
  adminReply: string | null;
  adminRepliedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface NewFeedbackInput {
  nickname: string;
  category: FeedbackCategory;
  targetApp: FeedbackTargetApp;
  title: string;
  content: string;
  privateContact?: string;
}

export interface AdminPostPatch {
  status: FeedbackStatus;
  visibility: FeedbackVisibility;
  adminReply: string | null;
}

export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  usage: '사용 문의',
  bug: '오류 신고',
  feature: '개선 제안',
  research: '연구·협업',
};

export const TARGET_APP_LABELS: Record<FeedbackTargetApp, string> = {
  'desktop-v0.2.0': 'PC 시뮬레이터 v0.2.0 (.msi)',
  'desktop-v0.2.1': 'PC 시뮬레이터 v0.2.1 (.msi)',
  'ime-v0.1.0': '한글 2벌식 IME v0.1.0 (.msi)',
  'ime-v0.1.1': '한글 2벌식 IME v0.1.1 (.msi)',
  'android-apk': 'Android APK · 시스템 키보드',
  'web-pwa': '모바일·PC 웹 PWA 체험판',
  paper: '학술 논문 · 벤치마크',
  general: '일반 · 기타',
};

export const STATUS_LABELS: Record<FeedbackStatus, string> = {
  received: '접수',
  reviewing: '검토중',
  answered: '답변완료',
  closed: '종료',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export function isAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      !user.isAnonymous &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL,
  );
}

export function subscribeAuthUser(cb: (user: User | null) => void): Unsubscribe {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

export async function ensureSignedInVisitor(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Auth가 아직 초기화되지 않았습니다.');
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function signInAdminWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Auth가 아직 초기화되지 않았습니다.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeFeedbackPosts(
  isAdmin: boolean,
  categoryFilter: FeedbackCategory | 'all',
  onData: (posts: FeedbackPost[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, 'feedbackPosts');
  const constraints = [];

  if (!isAdmin) {
    constraints.push(where('visibility', '==', 'public'));
  }
  if (categoryFilter !== 'all') {
    constraints.push(where('category', '==', categoryFilter));
  }
  constraints.push(orderBy('createdAt', 'desc'));
  constraints.push(limit(isAdmin ? 100 : 50));

  const q = query(colRef, ...constraints);
  return onSnapshot(
    q,
    (snapshot) => {
      const posts: FeedbackPost[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          authorUid: String(raw.authorUid ?? ''),
          nickname: String(raw.nickname ?? '익명'),
          category: (raw.category as FeedbackCategory) ?? 'usage',
          targetApp: (raw.targetApp as FeedbackTargetApp) ?? 'general',
          title: String(raw.title ?? ''),
          content: String(raw.content ?? ''),
          status: (raw.status as FeedbackStatus) ?? 'received',
          visibility: (raw.visibility as FeedbackVisibility) ?? 'public',
          adminReply: typeof raw.adminReply === 'string' ? raw.adminReply : null,
          adminRepliedAt: (raw.adminRepliedAt as Timestamp | null) ?? null,
          createdAt: (raw.createdAt as Timestamp | null) ?? null,
          updatedAt: (raw.updatedAt as Timestamp | null) ?? null,
        };
      });
      onData(posts);
    },
    (err) => {
      onError(err);
    },
  );
}

export function prepareFeedbackPost(input: NewFeedbackInput) {
  if (!db) {
    throw new Error('Cloud Firestore가 아직 연결되지 않았습니다.');
  }

  const nickname = input.nickname.trim();
  const title = input.title.trim();
  const content = input.content.trim();
  const privateContact = (input.privateContact ?? '').trim();

  if (nickname.length < 1 || nickname.length > 30) {
    throw new Error('작성자명(닉네임)은 1~30자 사이여야 합니다.');
  }
  if (title.length < 2 || title.length > 100) {
    throw new Error('제목은 2~100자 사이여야 합니다.');
  }
  if (content.length < 5 || content.length > 2000) {
    throw new Error('본문은 5~2000자 사이여야 합니다.');
  }
  if (privateContact.length > 0 && (privateContact.length < 3 || privateContact.length > 120)) {
    throw new Error('회신 연락처를 남기실 경우 3~120자 사이로 입력해 주세요.');
  }

  const submit = prepareFeedback(db, { ...input, nickname, title, content, privateContact });
  return async () => submit((await ensureSignedInVisitor()).uid);
}

export async function adminUpdateFeedbackPost(
  postId: string,
  patch: AdminPostPatch,
): Promise<void> {
  if (!db) {
    throw new Error('Cloud Firestore가 아직 연결되지 않았습니다.');
  }

  const trimmedReply = patch.adminReply === null ? null : patch.adminReply.trim();
  if (trimmedReply !== null && (trimmedReply.length < 1 || trimmedReply.length > 2000)) {
    throw new Error('관리자 답변은 1~2000자 사이여야 합니다.');
  }

  await updateDoc(doc(db, 'feedbackPosts', postId), {
    status: patch.status,
    visibility: patch.visibility,
    adminReply: trimmedReply,
    adminRepliedAt: trimmedReply ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteFeedbackPost(postId: string): Promise<void> {
  if (!db) {
    throw new Error('Cloud Firestore가 아직 연결되지 않았습니다.');
  }

  await removeFeedback(db, postId);
}

export async function fetchPrivateContact(postId: string): Promise<string | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'feedbackPrivateContacts', postId));
  if (!snap.exists()) return null;
  const data = snap.data();
  return typeof data.contact === 'string' ? data.contact : null;
}
