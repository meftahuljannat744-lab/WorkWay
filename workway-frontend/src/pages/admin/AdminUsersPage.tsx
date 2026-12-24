// Screen 20 "Admin – Users": list, search, suspend and restore.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LuSearch, LuUsers } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { adminApi, type AdminUser } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, EmptyState, ErrorState, FilterPills, Input, Loading, Pill } from "../../components/ui";
import { formatDayMonth } from "../../lib/format";
import { useAsync, useDebounced } from "../../lib/hooks";
import { Pager } from "../jobs/jobParts";
import { USER_STATUS } from "./adminParts";

export default function AdminUsersPage() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState(params.get("q") || "");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<number | null>(null);
  const term = useDebounced(q);
  const list = useAsync(() => adminApi.users({ status: filter === "ALL" ? "" : filter, q: term.trim(), page }), [filter, term, page]);
  const data = list.data;

  const change = async (u: AdminUser) => {
    const suspend = u.account_status !== "SUSPENDED";
    if (suspend && !window.confirm(`Suspend ${u.full_name}? They are signed out and cannot sign in until you restore them.`)) return;
    setBusy(u.id);
    try {
      const res = await adminApi.setUserStatus(u.id, suspend ? "SUSPENDED" : "ACTIVE");
      toast.ok(res.message);
      await list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppShell title="Users" admin>
      <PageHeader title="Users" sub="View accounts, check verification and suspend or reactivate users." />
      <div className="row-between wrap gap-10">
        <FilterPills
          items={[["ALL", "All"], ["ACTIVE", "Active"], ["SUSPENDED", "Suspended"], ["PENDING", "Not verified"]].map(([value, label]) => ({ value, label, count: data?.counts[value] ?? (data ? 0 : null) }))}
          value={filter}
          onChange={(v) => { setFilter(v); setPage(1); }}
        />
        <div style={{ width: 300, maxWidth: "100%" }}><Input small icon={LuSearch} placeholder="Search by name or email" aria-label="Search users" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      </div>
      {list.error && !data && <div style={{ marginTop: 16 }}><ErrorState message={list.error} onRetry={list.reload} /></div>}
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <div className="table-scroll">
          <table className="table admin-table">
            <thead><tr><th>User</th><th>Career goal</th><th>Joined</th><th>Email</th><th>Status</th><th>Last active</th><th>Action</th></tr></thead>
            <tbody>
              {data?.users.map((u) => (
                <tr key={u.id}>
                  <td><div className="cell-title">{u.full_name}{u.role === "ADMIN" && <span className="c-txt3"> · Admin</span>}</div><div className="cell-sub">{u.email}</div></td>
                  <td>{u.career_goal || "—"}</td>
                  <td>{formatDayMonth(u.created_at)}</td>
                  <td>{u.email_verified ? "Verified" : "Not verified"}</td>
                  <td><Pill tone={USER_STATUS[u.account_status]?.[1]}>{USER_STATUS[u.account_status]?.[0] || u.account_status}</Pill></td>
                  <td>{u.last_login_at ? formatDayMonth(u.last_login_at) : "Never"}</td>
                  <td>{u.role !== "ADMIN" && <Button kind="secondary" size="sm" loading={busy === u.id} onClick={() => change(u)}>{u.account_status === "SUSPENDED" ? "Restore" : "Suspend"}</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.loading && !data && <Loading />}
        {data && data.users.length === 0 && <EmptyState icon={LuUsers} title="No users found" text="Try a different search or filter." />}
      </Card>
      {data && data.total > 0 && <Pager showCount={false} page={page} pageSize={data.page_size} total={data.total} shown={data.users.length} onPage={setPage} />}
    </AppShell>
  );
}
