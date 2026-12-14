import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { updateUserRoleAction } from "@/actions/users";

type PageProps = { params: Promise<{ locale: string }> };

const roles = ["READER", "EDITOR", "ADMIN"] as const;

export default async function AdminUsersPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/${locale}/login`);
  if (viewer.role !== "ADMIN") redirect(`/${locale}/admin`);

  const users = await db.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      locale: true,
      createdAt: true,
      _count: { select: { comments: true, articles: true } },
    },
    take: 500,
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink">People</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Readers can comment. Editors can write and publish. Admins manage roles.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="hidden grid-cols-[1fr_1fr_6rem_7rem_8rem] gap-3 border-b border-line px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted lg:grid">
          <span>Name</span>
          <span>Email</span>
          <span>Joined</span>
          <span>Activity</span>
          <span>Role</span>
        </div>
        <ul className="divide-y divide-line">
          {users.map((user) => (
            <li
              key={user.id}
              className="grid gap-3 px-4 py-3 lg:grid-cols-[1fr_1fr_6rem_7rem_8rem] lg:items-center"
            >
              <div>
                <p className="text-[13px] font-medium text-ink">{user.name}</p>
                <p className="text-[10.5px] text-muted">
                  {user.locale.toUpperCase()} · {user.email}
                </p>
              </div>
              <p className="hidden text-[11.5px] text-muted lg:block">{user.email}</p>
              <p className="text-[11px] text-muted">{formatDate(user.createdAt, "en", "short")}</p>
              <p className="text-[11px] text-muted">
                {user._count.comments} comments · {user._count.articles} articles
              </p>

              {user.id === viewer.id ? (
                <span className="justify-self-start rounded-full bg-paper-deep px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-soft">
                  You · {user.role}
                </span>
              ) : (
                <form action={updateUserRoleAction} className="flex items-center gap-1.5">
                  <input type="hidden" name="userId" value={user.id} />
                  <input type="hidden" name="locale" value={locale} />
                  <select
                    name="role"
                    defaultValue={user.role}
                    aria-label={`Role for ${user.name}`}
                    className="rounded-lg border border-line bg-surface px-2 py-1 text-[11.5px] text-ink outline-none focus:border-accent"
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-full border border-line px-2 py-1 text-[10.5px] font-medium text-ink-soft hover:border-accent hover:text-accent"
                  >
                    Save
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-[11px] leading-relaxed text-muted">
        Safety rails: you cannot change your own role, and the last remaining admin cannot be demoted.
      </p>
    </div>
  );
}
