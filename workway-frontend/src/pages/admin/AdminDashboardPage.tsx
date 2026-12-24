// Screen 19 "Admin – Dashboard": real numbers from GET /api/admin/stats.
import { Link, useNavigate } from "react-router-dom";
import { LuBriefcase, LuFilePen, LuPlus, LuUserCheck, LuUsers, LuCalendarClock } from "react-icons/lu";
import { adminApi } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/Shells";
import { Card, CardHead, ErrorState, Loading } from "../../components/ui";
import { firstName, formatDayMonth } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { greeting } from "./adminParts";

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const stats = useAsync(() => adminApi.stats());
  const d = stats.data;
  const peak = Math.max(1, ...(d?.new_users.map((x) => x.total) || [1]));

  return (
    <AppShell title="Dashboard" admin>
      <section className="welcome admin">
        <div>
          <h2>{greeting()}, {firstName(user?.full_name)}</h2>
          <p>Here's an overview of WorkWay.</p>
        </div>
        <div className="row gap-10" style={{ position: "relative" }}>
          <button type="button" className="welcome-btn solid navy" onClick={() => navigate("/admin/jobs/new")}><LuPlus />Add job</button>
        </div>
      </section>

      {stats.error && !d && <div style={{ marginTop: 20 }}><ErrorState message={stats.error} onRetry={stats.reload} /></div>}
      {!d ? (stats.loading && <Loading />) : (
        <>
          <div className="stats five">
            {([["Total users", d.users.total, LuUsers, "blue"], ["Active users", d.users.active, LuUserCheck, "green"], ["Published jobs", d.jobs.published, LuBriefcase, "teal"],
              ["Draft jobs", d.jobs.drafts, LuFilePen, "amber"], ["Closing in 7 days", d.jobs.expiring_soon, LuCalendarClock, "rose"]] as const).map(([label, value, Icon, tone]) => (
              <Card key={label} className="stat">
                <span className={`stat-icon k-${tone}`}><Icon /></span>
                <div className="grow"><div className="stat-label">{label}</div><span className="stat-value" style={{ fontSize: 24 }}>{value}</span></div>
              </Card>
            ))}
          </div>

          <div className="split side-400 dash-row">
            <Card>
              <div className="dash-card-head"><h2 className="card-title">Jobs expiring soon</h2><Link to="/admin/jobs" className="t-13 w-500">See all jobs</Link></div>
              <div className="table-scroll">
                <table className="table admin-table">
                  <thead><tr><th>Job</th><th>Deadline</th><th>Saved by</th></tr></thead>
                  <tbody>
                    {d.expiring_jobs.map((j) => (
                      <tr key={j.id}>
                        <td><Link to={`/admin/jobs/${j.id}/edit`} className="cell-title">{j.job_title}</Link><div className="cell-sub">{j.company_name}</div></td>
                        <td>{formatDayMonth(j.deadline_at)}</td>
                        <td>{j.saved_by} {j.saved_by === 1 ? "user" : "users"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {d.expiring_jobs.length === 0 && <p className="t-13 c-txt3" style={{ padding: 20 }}>No published job closes in the next 7 days.</p>}
            </Card>
            <Card className="card-pad">
              <CardHead title="New users" sub="Last 7 days" />
              <div className="mini-bars">
                {d.new_users.map((x) => (
                  <span key={x.date} title={`${x.total} on ${x.date}`}>
                    <b>{x.total}</b>
                    <i style={{ height: `${(x.total / peak) * 90 + 2}px` }} />
                    {new Date(`${x.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          <div className="split side-400 dash-row">
            <Card className="card-pad">
              <CardHead title="Applications tracked by users" sub="Entered by users, not verified by employers" />
              {d.applications.total === 0 ? <p className="t-13 c-txt3" style={{ marginTop: 16 }}>No applications yet.</p> : (
                <div className="learn-stats">
                  {Object.entries(d.applications.by_status).map(([status, total]) => (
                    <div key={status}><span>{status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ")}</span><b>{total}</b></div>
                  ))}
                  <div><span>Total</span><b>{d.applications.total}</b></div>
                </div>
              )}
            </Card>
            <Card className="card-pad">
              <h2 className="card-title">Learning</h2>
              <div className="learn-stats">
                <div><i style={{ background: "var(--k-teal)" }} /><span>Active careers</span><b>{d.learning.careers}</b></div>
                <div><i style={{ background: "var(--k-green)" }} /><span>Published units</span><b>{d.learning.published_units}</b></div>
                <div><i style={{ background: "var(--k-blue)" }} /><span>Learners</span><b>{d.learning.learners}</b></div>
              </div>
            </Card>
          </div>
        </>
      )}
    </AppShell>
  );
}
