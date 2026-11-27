import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  adminUpdateFeedbackPost,
  deleteFeedbackPost,
  fetchPrivateContact,
  isAdminUser,
  signInAdminWithGoogle,
  signOutFirebase,
  prepareFeedbackPost,
  subscribeAuthUser,
  subscribeFeedbackPosts,
  type FeedbackCategory,
  type FeedbackPost,
  type FeedbackStatus,
  type FeedbackTargetApp,
  type FeedbackVisibility,
} from '../lib/firebase';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import { SITE_COPY, type SiteLang } from '../lib/i18n';

interface FeedbackBoardSectionProps {
  lang: SiteLang;
  defaultTargetApp: FeedbackTargetApp;
}

const STATUS_BADGE_STYLE: Record<FeedbackStatus, string> = {
  received: 'bg-slate-800 text-slate-200 border-slate-700',
  reviewing: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  answered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  closed: 'bg-zinc-800 text-zinc-400 border-zinc-700',
};

const DATE_LOCALES: Record<SiteLang, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
  mn: 'mn-MN',
};

export function FeedbackBoardSection({ lang, defaultTargetApp }: FeedbackBoardSectionProps) {
  const t = SITE_COPY[lang].feedback;

  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedbackPost[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<FeedbackCategory | 'all'>('all');
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [boardError, setBoardError] = useState<string | null>(null);

  const [nickname, setNickname] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('usage');
  const [targetApp, setTargetApp] = useState<FeedbackTargetApp>(defaultTargetApp);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [privateContact, setPrivateContact] = useState('');
  const submission = useRef<{ key: string; send: () => Promise<string> } | null>(null);
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('answered');
  const [editVisibility, setEditVisibility] = useState<FeedbackVisibility>('public');
  const [editReply, setEditReply] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [privateContacts, setPrivateContacts] = useState<Record<string, string | null>>({});

  useEffect(() => {
    setTargetApp(defaultTargetApp);
  }, [defaultTargetApp]);

  useEffect(() => {
    return subscribeAuthUser(setUser);
  }, []);

  const admin = isAdminUser(user);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoadingPosts(false);
      return;
    }
    setLoadingPosts(true);
    setBoardError(null);
    return subscribeFeedbackPosts(
      admin,
      categoryFilter,
      (rows) => {
        setPosts(rows);
        setLoadingPosts(false);
      },
      (err) => {
        setBoardError(err.message);
        setLoadingPosts(false);
      },
    );
  }, [admin, categoryFilter]);

  const formatDate = (ts: FeedbackPost['createdAt']): string => {
    if (!ts) return t.justNow;
    return new Intl.DateTimeFormat(DATE_LOCALES[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(ts.toDate());
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitError(null);
    setSubmitNotice(null);
    setSubmitting(true);
    try {
      const draft = { nickname, category, targetApp, title, content, privateContact };
      const key = JSON.stringify(draft);
      if (submission.current?.key !== key) {
        submission.current = { key, send: prepareFeedbackPost(draft) };
      }
      await submission.current.send();
      submission.current = null;
      setTitle('');
      setContent('');
      setPrivateContact('');
      setSubmitNotice(t.submitSuccessNotice);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleAdminSignIn = async () => {
    setBoardError(null);
    try {
      const signed = await signInAdminWithGoogle();
      if (!isAdminUser(signed)) {
        setBoardError(t.notAdminError(signed.email ?? 'unknown', ADMIN_EMAIL));
      }
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : String(err));
    }
  };

  const startAdminEdit = (post: FeedbackPost) => {
    setEditingPostId(post.id);
    setEditStatus(post.status === 'received' ? 'answered' : post.status);
    setEditVisibility(post.visibility);
    setEditReply(post.adminReply ?? '');
  };

  const saveAdminEdit = async (postId: string) => {
    setSavingAdmin(true);
    setBoardError(null);
    try {
      await adminUpdateFeedbackPost(postId, {
        status: editStatus,
        visibility: editVisibility,
        adminReply: editReply.trim() ? editReply.trim() : null,
      });
      setEditingPostId(null);
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleLoadPrivateContact = async (postId: string) => {
    try {
      const contact = await fetchPrivateContact(postId);
      setPrivateContacts((prev) => ({
        ...prev,
        [postId]: contact ?? t.noPrivateContact,
      }));
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (post: FeedbackPost) => {
    if (!window.confirm(t.confirmDeleteMsg(post.title))) return;
    setBoardError(null);
    try {
      await deleteFeedbackPost(post.id);
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <section id="feedback" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-white sm:text-2xl">{t.title}</h2>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              {t.realtimeBadge}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {admin ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                <ShieldCheck className="h-4 w-4" />
                {t.adminSignedInPrefix} ({user?.email})
              </span>
              <button
                type="button"
                onClick={() => void signOutFirebase()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.adminSignOutBtn}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void handleAdminSignIn()}
              disabled={!isFirebaseConfigured}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {t.adminSignInBtn}
            </button>
          )}
        </div>
      </div>

      {!isFirebaseConfigured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200">
          {t.notConfiguredBanner}
        </div>
      )}

      {boardError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
          {t.errorPrefix}
          {boardError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-base font-bold text-white">
            <MessageSquarePlus className="h-5 w-5 text-emerald-400" />
            {t.formTitle}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-300">{t.nicknameLabel}</span>
              <input
                type="text"
                required
                minLength={1}
                maxLength={30}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.nicknamePlaceholder}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-300">{t.categoryLabel}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {(Object.keys(t.categories) as FeedbackCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {t.categories[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-300">{t.targetAppLabel}</span>
            <select
              value={targetApp}
              onChange={(e) => setTargetApp(e.target.value as FeedbackTargetApp)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {(Object.keys(t.targetApps) as FeedbackTargetApp[]).map((k) => (
                <option key={k} value={k}>
                  {t.targetApps[k]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-300">{t.titleLabel}</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.titlePlaceholder}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-300">{t.contentLabel}</span>
            <textarea
              required
              minLength={5}
              maxLength={2000}
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t.contentPlaceholder}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 flex items-center gap-1 font-medium text-slate-300">
              <Lock className="h-3 w-3 text-amber-400" />
              {t.privateContactLabel}
            </span>
            <input
              type="text"
              maxLength={120}
              value={privateContact}
              onChange={(e) => setPrivateContact(e.target.value)}
              placeholder={t.privateContactPlaceholder}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </label>

          {submitError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2.5 text-xs text-rose-200">
              {submitError}
            </div>
          )}
          {submitNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {submitNotice}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isFirebaseConfigured}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? t.submittingBtn : t.submitBtn}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'usage', 'bug', 'feature', 'research'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={
                    categoryFilter === cat
                      ? 'rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900'
                      : 'rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800'
                  }
                >
                  {cat === 'all' ? t.filterAll : t.categories[cat]}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400">{t.totalCount(posts.length)}</span>
          </div>

          {loadingPosts ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              {t.loadingPosts}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              {t.emptyPosts}
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => {
                const isMineUnanswered = Boolean(
                  user && post.authorUid === user.uid && post.status === 'received',
                );
                const isEditingThis = editingPostId === post.id;

                return (
                  <article
                    key={post.id}
                    className={`rounded-2xl border p-5 ${
                      post.visibility === 'hidden'
                        ? 'border-amber-500/40 bg-amber-950/10'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-semibold ${
                            STATUS_BADGE_STYLE[post.status]
                          }`}
                        >
                          {t.statuses[post.status]}
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                          {t.categories[post.category]}
                        </span>
                        <span className="rounded-md bg-slate-800/80 px-2 py-0.5 text-sky-300">
                          {t.targetApps[post.targetApp]}
                        </span>
                        {post.visibility === 'hidden' && (
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-amber-300">
                            {t.hiddenBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">{formatDate(post.createdAt)}</span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-white">{post.title}</h3>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                      {post.content}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                        {t.authorPrefix}: <strong className="text-slate-200">{post.nickname}</strong>
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {admin && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleLoadPrivateContact(post.id)}
                              className="rounded border border-slate-700 px-2 py-1 text-[11px] text-amber-300 hover:bg-slate-800"
                            >
                              {t.viewPrivateContactBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                isEditingThis ? setEditingPostId(null) : startAdminEdit(post)
                              }
                              className="rounded border border-emerald-600/50 bg-emerald-600/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-600/25"
                            >
                              {isEditingThis ? t.closeManageBtn : t.manageAdminBtn}
                            </button>
                          </>
                        )}
                        {(admin || isMineUnanswered) && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(post)}
                            className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3 w-3" />
                            {t.deleteBtn}
                          </button>
                        )}
                      </div>
                    </div>

                    {admin && privateContacts[post.id] !== undefined && (
                      <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
                        {t.privateContactPrefix}: {privateContacts[post.id]}
                      </div>
                    )}

                    {post.adminReply && (
                      <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                          <span>{t.adminReplyTitle}</span>
                          <span className="text-emerald-400/70">
                            {formatDate(post.adminRepliedAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-emerald-50">
                          {post.adminReply}
                        </p>
                      </div>
                    )}

                    {admin && isEditingThis && (
                      <div className="mt-3 space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="text-xs">
                            <span className="mb-1 block text-slate-400">{t.statusEditLabel}</span>
                            <select
                              value={editStatus}
                              onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white"
                            >
                              {(Object.keys(t.statuses) as FeedbackStatus[]).map((k) => (
                                <option key={k} value={k}>
                                  {t.statuses[k]}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-xs">
                            <span className="mb-1 block text-slate-400">
                              {t.visibilityEditLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditVisibility((prev) =>
                                  prev === 'public' ? 'hidden' : 'public',
                                )
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white hover:bg-slate-800"
                            >
                              {editVisibility === 'public' ? (
                                <>
                                  <Eye className="h-4 w-4 text-emerald-400" /> {t.publicLabel}
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-4 w-4 text-amber-400" /> {t.hiddenLabel}
                                </>
                              )}
                            </button>
                          </label>
                        </div>

                        <label className="block text-xs">
                          <span className="mb-1 block text-slate-400">
                            {t.adminReplyInputLabel}
                          </span>
                          <textarea
                            rows={3}
                            maxLength={2000}
                            value={editReply}
                            onChange={(e) => setEditReply(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                          />
                        </label>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingPostId(null)}
                            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                          >
                            {t.cancelBtn}
                          </button>
                          <button
                            type="button"
                            disabled={savingAdmin}
                            onClick={() => void saveAdminEdit(post.id)}
                            className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            {savingAdmin ? t.savingAdminBtn : t.saveAdminBtn}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
