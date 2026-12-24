import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";

import { accentClasses, initials } from "@/lib/auth/avatar";
import {
  USER_ACCENTS,
  type AccountRole,
  type AdminUserDto,
  type UserAccent,
} from "@/lib/auth/types.shared";
import { translate, type Translate } from "@/lib/i18n/language";
import { useLanguage } from "@/lib/i18n/useLanguage";

export const Route = createFileRoute("/admin")({
  head: ({ match }) => {
    const { lang } = match.context.language;
    return {
      meta: [
        { title: translate(lang, "admin.title") },
        { name: "description", content: translate(lang, "admin.description") },
      ],
    };
  },
  component: Admin,
});

async function readError(res: Response, t: Translate): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? t("common.requestFailed", { status: res.status });
  } catch {
    return t("common.requestFailed", { status: res.status });
  }
}

function Admin() {
  const { t } = useLanguage();
  const [users, setUsers] = useState<AdminUserDto[] | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = () => {
    setLoading(true);
    void fetch("/api/admin/users")
      .then(async (res) => {
        if (!res.ok) {
          toast.error(await readError(res, t));
          setUsers([]);
          return;
        }
        const data = (await res.json()) as { users: AdminUserDto[] };
        setUsers(data.users);
      })
      .catch(() => toast.error(t("common.serverUnreachable")))
      .finally(() => setLoading(false));
  };

  useEffect(reload, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div aria-hidden className="grid-field pointer-events-none absolute inset-0 opacity-40" />
      <div className="halo relative mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-10 sm:px-6 sm:py-14">
        <header className="mb-8 flex items-center gap-3 sm:mb-10">
          <Link
            to="/"
            aria-label={t("admin.back")}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-lg leading-none tracking-tight text-foreground/90 sm:text-xl">
              {t("common.adminPanel")}
            </h1>
            <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-muted-foreground sm:text-[11px]">
              {t("admin.subtitle")}
            </p>
          </div>
        </header>

        <div className="rise space-y-6">
          <CreateAccountCard onCreated={reload} />

          <section className="space-y-3">
            <p className="label-mono">
              {t("admin.accounts")} · {users?.length ?? "…"}
            </p>
            {loading ? (
              <div className="flex items-center justify-center rounded-2xl border border-dashed border-border/60 py-12 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" strokeWidth={1.75} />
              </div>
            ) : !users || users.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/60 px-4 py-8 text-center font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground/70">
                {t("admin.noAccounts")}
              </p>
            ) : (
              <ul className="space-y-3">
                {users.map((u) => (
                  <AccountCard
                    key={u.id}
                    user={u}
                    onChanged={reload}
                    adminCount={adminCount(users)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function adminCount(users: AdminUserDto[]): number {
  return users.filter((u) => u.role === "admin").length;
}

// --- tworzenie konta ---------------------------------------------------------

function CreateAccountCard({ onCreated }: { onCreated: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState("");
  const [accent, setAccent] = useState<UserAccent>("primary");
  const [role, setRole] = useState<AccountRole>("user");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setId("");
    setName("");
    setPassword("");
    setAvatar("");
    setAccent("primary");
    setRole("user");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    void fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, name, password, avatar: avatar || undefined, accent, role }),
    })
      .then(async (res) => {
        if (!res.ok) {
          toast.error(await readError(res, t));
          return;
        }
        toast.success(t("admin.created", { name }));
        reset();
        setOpen(false);
        onCreated();
      })
      .catch(() => toast.error(t("common.serverUnreachable")))
      .finally(() => setBusy(false));
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 px-4 py-3.5 font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground transition-colors duration-300 hover:border-primary/40 hover:text-foreground"
      >
        <Plus className="size-3.5" strokeWidth={1.75} />
        {t("admin.newAccount")}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="glass relative space-y-4 rounded-2xl p-5 sm:p-6">
      <span aria-hidden className="absolute inset-x-6 top-0 hairline-top opacity-60" />
      <p className="label-mono">{t("admin.newAccount")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("admin.login")}>
          <input
            required
            value={id}
            onChange={(e) => setId(e.target.value.toLowerCase())}
            pattern="[a-z0-9_-]{2,32}"
            placeholder={t("admin.loginExample")}
            className="field-input"
          />
        </Field>
        <Field label={t("admin.displayName")}>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("admin.displayNameExample")}
            className="field-input"
          />
        </Field>
        <Field label={t("admin.newAccountPassword")}>
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            className="field-input"
          />
        </Field>
        <Field label={t("admin.avatarOptional")}>
          <input
            value={avatar}
            onChange={(e) => setAvatar(e.target.value)}
            maxLength={8}
            placeholder="🦊"
            className="field-input"
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <AccentPicker value={accent} onChange={setAccent} />
        <label className="flex items-center gap-2 font-mono text-[11px] tracking-[0.1em] text-muted-foreground">
          <input
            type="checkbox"
            checked={role === "admin"}
            onChange={(e) => setRole(e.target.checked ? "admin" : "user")}
            className="size-3.5 accent-primary"
          />
          {t("admin.role")}
        </label>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={busy}
          className="flex min-h-10 items-center gap-2 rounded-lg border border-primary/40 bg-primary/8 px-4 py-2 font-mono text-[11px] tracking-[0.16em] uppercase text-foreground transition-colors duration-300 hover:border-primary/70 hover:bg-primary/16 disabled:opacity-40"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <Plus className="size-3.5" strokeWidth={1.75} />
          )}
          {t("admin.create")}
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          className="min-h-10 rounded-lg border border-border/60 px-4 py-2 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground transition-colors duration-300 hover:border-foreground/30 hover:text-foreground"
        >
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="label-mono block text-[10px]">{label}</span>
      {children}
    </label>
  );
}

function AccentPicker({
  value,
  onChange,
}: {
  value: UserAccent;
  onChange: (v: UserAccent) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-2">
      <span className="label-mono text-[10px]">{t("admin.color")}</span>
      <div className="flex gap-1.5">
        {USER_ACCENTS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => onChange(a)}
            aria-label={t(`admin.color.${a}`)}
            aria-pressed={value === a}
            className={`size-6 rounded-full border transition-all duration-300 ${accentClasses(a).avatar} ${
              value === a
                ? "scale-110 ring-2 ring-offset-2 ring-offset-background ring-primary/50"
                : "opacity-60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// --- karta istniejącego konta -----------------------------------------------

function AccountCard({
  user,
  onChanged,
  adminCount,
}: {
  user: AdminUserDto;
  onChanged: () => void;
  adminCount: number;
}) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar ?? "");
  const [accent, setAccent] = useState<UserAccent>(user.accent);
  const [role, setRole] = useState<AccountRole>(user.role);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const isLastAdmin = user.role === "admin" && adminCount <= 1;

  const saveEdits = () => {
    setBusy(true);
    void fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, avatar: avatar || undefined, accent, role }),
    })
      .then(async (res) => {
        if (!res.ok) {
          toast.error(await readError(res, t));
          return;
        }
        toast.success(t("admin.saved"));
        setEditing(false);
        onChanged();
      })
      .catch(() => toast.error(t("common.serverUnreachable")))
      .finally(() => setBusy(false));
  };

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    void fetch(`/api/admin/users/${encodeURIComponent(user.id)}/password`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    })
      .then(async (res) => {
        if (!res.ok) {
          toast.error(await readError(res, t));
          return;
        }
        toast.success(t("admin.passwordSet", { name: user.name }));
        setNewPassword("");
        setPasswordOpen(false);
      })
      .catch(() => toast.error(t("common.serverUnreachable")))
      .finally(() => setBusy(false));
  };

  const remove = () => {
    if (!window.confirm(t("admin.confirmDelete", { name: user.name, id: user.id }))) {
      return;
    }
    setBusy(true);
    void fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: "DELETE" })
      .then(async (res) => {
        if (!res.ok) {
          toast.error(await readError(res, t));
          return;
        }
        toast.success(t("admin.deleted", { name: user.name }));
        onChanged();
      })
      .catch(() => toast.error(t("common.serverUnreachable")))
      .finally(() => setBusy(false));
  };

  return (
    <li className="glass relative space-y-4 rounded-2xl p-5 sm:p-6">
      <span aria-hidden className="absolute inset-x-6 top-0 hairline-top opacity-60" />

      <div className="flex items-start gap-3">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-full border font-display text-sm ${accentClasses(user.accent).avatar}`}
        >
          {user.avatar ?? initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
            {user.role === "admin" ? (
              <span className="flex items-center gap-1 rounded-full border border-primary/40 bg-primary/8 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-primary uppercase">
                <ShieldCheck className="size-2.5" strokeWidth={2} />
                {t("admin.badge")}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            @{user.id}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={t("admin.editAccount")}
            title={t("admin.edit")}
            onClick={() => setEditing((v) => !v)}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors duration-300 hover:bg-surface-2/60 hover:text-foreground"
          >
            <UserCog className="size-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={t("admin.setNewPassword")}
            title={t("admin.setNewPassword")}
            onClick={() => setPasswordOpen((v) => !v)}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors duration-300 hover:bg-surface-2/60 hover:text-primary"
          >
            <KeyRound className="size-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={t("admin.delete")}
            title={isLastAdmin ? t("admin.cannotDeleteLastAdmin") : t("admin.delete")}
            disabled={isLastAdmin || busy}
            onClick={remove}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors duration-300 hover:bg-surface-2/60 hover:text-destructive disabled:opacity-30"
          >
            <Trash2 className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {editing ? (
        <div className="space-y-4 border-t border-border/50 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("admin.displayName")}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field-input"
              />
            </Field>
            <Field label={t("admin.avatar")}>
              <input
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                maxLength={8}
                className="field-input"
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <AccentPicker value={accent} onChange={setAccent} />
            <label
              className={`flex items-center gap-2 font-mono text-[11px] tracking-[0.1em] text-muted-foreground ${isLastAdmin ? "opacity-40" : ""}`}
            >
              <input
                type="checkbox"
                checked={role === "admin"}
                disabled={isLastAdmin}
                onChange={(e) => setRole(e.target.checked ? "admin" : "user")}
                className="size-3.5 accent-primary"
              />
              {t("admin.role")}
              {isLastAdmin ? ` ${t("admin.lastAdmin")}` : ""}
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={saveEdits}
              disabled={busy}
              className="flex min-h-9 items-center gap-2 rounded-lg border border-primary/40 bg-primary/8 px-4 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-foreground transition-colors duration-300 hover:border-primary/70 hover:bg-primary/16 disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={1.75} /> : null}
              {t("common.save")}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-9 rounded-lg border border-border/60 px-4 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground transition-colors duration-300 hover:border-foreground/30 hover:text-foreground"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      ) : null}

      {passwordOpen ? (
        <form onSubmit={submitPassword} className="space-y-3 border-t border-border/50 pt-4">
          <Field label={t("common.newPassword")}>
            <input
              required
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className="field-input"
            />
          </Field>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex min-h-9 items-center gap-2 rounded-lg border border-primary/40 bg-primary/8 px-4 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-foreground transition-colors duration-300 hover:border-primary/70 hover:bg-primary/16 disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={1.75} /> : null}
              {t("admin.setPassword")}
            </button>
            <button
              type="button"
              onClick={() => {
                setNewPassword("");
                setPasswordOpen(false);
              }}
              className="min-h-9 rounded-lg border border-border/60 px-4 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground transition-colors duration-300 hover:border-foreground/30 hover:text-foreground"
            >
              {t("common.cancel")}
            </button>
          </div>
        </form>
      ) : null}
    </li>
  );
}
