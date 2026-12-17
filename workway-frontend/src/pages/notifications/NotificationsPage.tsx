// Screen 17 "Notifications": GET /api/notifications with filters, read/delete and the "Notify me about" switches.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuBell, LuCalendarClock, LuCheckCheck, LuCircleCheck, LuClock, LuSparkles, LuTrash2 } from "react-icons/lu";
import type { IconType } from "react-icons";
import { errorMessage } from "../../api/client";
import { notificationsApi, type NotificationItem, type NotificationPrefs } from "../../api/services";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, EmptyState, ErrorState, FilterPills, Loading, Notice, Toggle, type Tone } from "../../components/ui";
import { relativeTime } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { notifyChanged } from "../../lib/unread";

const LOOK: Record<string, [IconType, Tone]> = {
  JOB_ALERT: [LuSparkles, "teal"],
  CV_SUGGESTION: [LuSparkles, "teal"],
  JOB_DEADLINE: [LuClock, "amber"],
  INTERVIEW: [LuCalendarClock, "amber"],
  ACCOUNT_VERIFICATION: [LuCircleCheck, "green"],
  APPLICATION_UPDATE: [LuCircleCheck, "green"]
};

const PREFS: [keyof NotificationPrefs, string, IconType, Tone][] = [
  ["job_alerts", "New matching jobs", LuSparkles, "teal"],
  ["deadline_reminders", "Deadline reminders", LuClock, "rose"],
  ["interview_reminders", "Interview reminders", LuCalendarClock, "amber"],
  ["security_alerts", "Account updates", LuCircleCheck, "green"]
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const list = useAsync(async () => {
    const result = await notificationsApi.list(filter, page);
    setPrefs((p) => p ?? result.preferences);
    return result;
  }, [filter, page]);
  const data = list.data;
  const counts = data?.counts;

  const fail = (error: unknown) => setMessage(errorMessage(error));
  const changed = async () => { notifyChanged(); await list.reload(); };

  const open = async (n: NotificationItem) => {
    if (!n.is_read) {
      try { await notificationsApi.markRead(n.id); notifyChanged(); } catch (error) { fail(error); return; }
    }
    if (n.target_type === "job" && n.target_id) navigate(`/jobs/${n.target_id}`);
    else if (n.target_type === "interview") navigate("/applications");
    else list.reload();
  };

  const remove = async (n: NotificationItem) => {
    setMessage(null);
    try {
      await notificationsApi.remove(n.id);
      if (data && data.notifications.length === 1 && page > 1) setPage(page - 1);
      else await changed();
      notifyChanged();
    } catch (error) { fail(error); }
  };

  const markAll = async () => {
    setMessage(null);
    try { await notificationsApi.markAllRead(); await changed(); } catch (error) { fail(error); }
  };

  const setPref = async (key: keyof NotificationPrefs, value: boolean) => {
    setMessage(null);
    const before = prefs;
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
    try { setPrefs(await notificationsApi.setPreference({ [key]: value })); }
    catch (error) { setPrefs(before); fail(error); }
  };

  const today = data?.notifications.filter((n) => n.is_today) || [];
  const earlier = data?.notifications.filter((n) => !n.is_today) || [];

  const row = (n: NotificationItem) => {
    const [Icon, tone] = LOOK[n.type || ""] || [LuBell, "slate" as Tone];
    return (
      <li key={n.id} className={`notif-row${n.is_read ? "" : " unread"}`}>
        <button type="button" className="notif-main" onClick={() => open(n)}>
          <span className={`logo-tile k-${tone}`} style={{ width: 40, height: 40 }}><Icon style={{ width: 20, height: 20 }} /></span>
          <span className="grow">
            <b className="t-14 c-txt">{n.title}</b>
            <span className="t-13 c-txt3 notif-text">{n.message}</span>
          </span>
        </button>
        <span className="notif-meta">
          <span className="row gap-8"><span className="t-12 c-mute">{relativeTime(n)}</span>{!n.is_read && <i className="unread-dot" aria-label="Unread" />}</span>
          <button type="button" className="icon-btn" aria-label={`Delete notification: ${n.title}`} onClick={() => remove(n)}><LuTrash2 /></button>
        </span>
      </li>
    );
  };

  return (
    <AppShell title="Notifications">
      <div className="notif-layout">
        <div>
          <PageHeader
            title="Notifications"
            sub="Reminders about jobs, deadlines, interviews and your account."
            actions={<Button kind="secondary" icon={LuCheckCheck} onClick={markAll} disabled={!counts || counts.unread === 0}>Mark all as read</Button>}
          />
          <FilterPills
            items={[["all", "All"], ["unread", "Unread"], ["jobs", "Jobs"], ["deadlines", "Deadlines"], ["interviews", "Interviews"], ["account", "Account"]].map(([value, label]) => ({
              value, label, count: counts ? counts[value as keyof typeof counts] : null
            }))}
            value={filter}
            onChange={(v) => { setFilter(v); setPage(1); }}
          />
          {message && <div style={{ marginTop: 12 }}><Notice kind="error">{message}</Notice></div>}
          <Card style={{ marginTop: 16 }}>
            {list.error && !data && <div style={{ padding: 20 }}><ErrorState message={list.error} onRetry={list.reload} /></div>}
            {list.loading && !data && <Loading text="Loading notifications…" />}
            {data && data.notifications.length === 0 && (
              <div style={{ padding: 20 }}>
                <EmptyState
                  icon={LuBell}
                  title={filter === "all" ? "You're all caught up" : "Nothing here"}
                  text={filter === "all" ? "New matching jobs, deadline and interview reminders, and account updates will appear here." : "No notifications in this group."}
                />
              </div>
            )}
            {today.length > 0 && <><div className="notif-group">Today</div><ul className="notif-list">{today.map(row)}</ul></>}
            {earlier.length > 0 && <><div className="notif-group">Earlier</div><ul className="notif-list">{earlier.map(row)}</ul></>}
          </Card>
          {data && data.total > data.page_size && (
            <div className="pager">
              <span className="t-13 c-txt3">Page {page} of {Math.ceil(data.total / data.page_size)}</span>
              <span className="row gap-8">
                <Button kind="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button kind="secondary" size="sm" disabled={page * data.page_size >= data.total} onClick={() => setPage(page + 1)}>Next</Button>
              </span>
            </div>
          )}
        </div>
        <Card className="card-pad notif-prefs">
          <h2 className="card-title">Notify me about</h2>
          {PREFS.map(([key, label, Icon, tone]) => (
            <div key={key} className="pref-row">
              <span className={`logo-tile k-${tone}`} style={{ width: 32, height: 32 }}><Icon style={{ width: 16, height: 16 }} /></span>
              <span className="grow t-13 c-txt">{label}</span>
              <Toggle on={prefs ? prefs[key] : true} label={label} disabled={!prefs} onChange={(v) => setPref(key, v)} />
            </div>
          ))}
          <hr className="hr" style={{ margin: "16px 0 12px" }} />
          <p className="t-12 c-txt3">Shown in the app. We only email OTP codes.</p>
        </Card>
      </div>
    </AppShell>
  );
}
