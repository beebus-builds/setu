import Link from "next/link";
import CommentForm from "@/components/CommentForm";
import { deleteOwnCommentAction } from "@/actions/comments";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";
import { formatDateTime, initials } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";

type CommentView = {
  id: string;
  body: string;
  createdAt: Date;
  parentId: string | null;
  userId: string;
  user: { name: string; avatarUrl: string | null; role: string };
};

function Avatar({ name, image }: { name: string; image: string | null }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" className="h-9 w-9 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-deep text-[11px] font-semibold text-ink-soft">
      {initials(name)}
    </span>
  );
}

function CommentBody({
  comment,
  locale,
  dict,
  viewer,
  articleId,
  canReply,
}: {
  comment: CommentView;
  locale: Locale;
  dict: Dictionary;
  viewer: SessionUser | null;
  articleId: string;
  canReply: boolean;
}) {
  const isStaff = comment.user.role === "EDITOR" || comment.user.role === "ADMIN";

  return (
    <article className="flex gap-3">
      <Avatar name={comment.user.name} image={comment.user.avatarUrl} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="font-semibold text-ink">{comment.user.name}</span>
          {isStaff && (
            <span className="rounded-sm bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
              {dict.nav.newsroom}
            </span>
          )}
          <time className="text-muted" dateTime={comment.createdAt.toISOString()}>
            {formatDateTime(comment.createdAt, locale)}
          </time>
        </div>
        <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
          {comment.body}
        </p>

        <div className="mt-1.5 flex items-center gap-3">
          {canReply && viewer && (
            <details className="group">
              <summary className="cursor-pointer list-none text-[11.5px] font-medium text-muted transition hover:text-accent">
                {dict.article.reply}
              </summary>
              <div className="mt-2">
                <CommentForm
                  articleId={articleId}
                  locale={locale}
                  parentId={comment.id}
                  placeholder={dict.article.replyPlaceholder}
                  submitLabel={dict.article.commentSubmit}
                  pendingMessage={dict.article.commentPending}
                  compact
                />
              </div>
            </details>
          )}
          {viewer?.id === comment.userId && (
            <form action={deleteOwnCommentAction}>
              <input type="hidden" name="commentId" value={comment.id} />
              <button
                type="submit"
                className="text-[11.5px] text-muted transition hover:text-accent"
              >
                {dict.ui.close}
              </button>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}

export default function CommentSection({
  articleId,
  locale,
  dict,
  comments,
  viewer,
  loginHref,
}: {
  articleId: string;
  locale: Locale;
  dict: Dictionary;
  comments: CommentView[];
  viewer: SessionUser | null;
  loginHref: string;
}) {
  const roots = comments.filter((comment) => !comment.parentId);
  const repliesFor = (parentId: string) => comments.filter((comment) => comment.parentId === parentId);

  return (
    <section id="comments" className="mt-12 border-t border-line pt-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          {dict.article.comments}
          <span className="ml-2 align-middle text-sm font-normal text-muted">{comments.length}</span>
        </h2>
        <p className="text-[11px] text-muted">{dict.article.commentPolicy}</p>
      </div>

      <div className="mt-5">
        {viewer ? (
          <div className="rounded-xl border border-line bg-paper-deep/40 p-4">
            <CommentForm
              articleId={articleId}
              locale={locale}
              placeholder={dict.article.commentPlaceholder}
              submitLabel={dict.article.commentSubmit}
              pendingMessage={dict.article.commentPending}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-paper-deep/40 px-4 py-3.5 text-sm text-ink-soft">
            <Link href={loginHref} className="font-semibold text-accent underline-offset-4 hover:underline">
              {dict.article.commentLogin}
            </Link>
          </div>
        )}
      </div>

      <div className="mt-8 space-y-7">
        {roots.length === 0 && (
          <p className="text-sm text-muted">{dict.article.commentsEmpty}</p>
        )}
        {roots.map((comment) => (
          <div key={comment.id}>
            <CommentBody
              comment={comment}
              locale={locale}
              dict={dict}
              viewer={viewer}
              articleId={articleId}
              canReply
            />
            {repliesFor(comment.id).length > 0 && (
              <div className="mt-4 space-y-5 border-l-2 border-line pl-4 sm:ml-12">
                {repliesFor(comment.id).map((reply) => (
                  <CommentBody
                    key={reply.id}
                    comment={reply}
                    locale={locale}
                    dict={dict}
                    viewer={viewer}
                    articleId={articleId}
                    canReply={false}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
