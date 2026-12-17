// Screen 07 "Dashboard". Everything here is real: profile, CV, learning, jobs for you,
// saved jobs, applications, interviews and deadlines (GET /api/dashboard and GET /api/jobs).
import { Link, useNavigate } from "react-router-dom";
import { LuArrowRight, LuBookmark, LuCalendarClock, LuCalendarPlus, LuClipboardList, LuGraduationCap, LuRoute, LuSearch, LuUpload } from "react-icons/lu";
import { dashboardApi, jobsApi, learningApi, profileApi, type AppStatus, type Roadmap } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/Shells";
import { Button, Card, EmptyState, MatchPill, Tabs } from "../../components/ui";
import { daysPhrase, firstName, formatDayMonth } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { useState } from "react";
import { JobLogo } from "../jobs/jobParts";

const APP_STATUSES: [AppStatus, string, string][] = [
  ["APPLIED", "Applied", "#64748B"], ["UNDER_REVIEW", "Under Review", "var(--k-blue)"], ["SHORTLISTED", "Shortlisted", "var(--k-purple)"], ["INTERVIEW", "Interview", "var(--k-amber)"],
  ["REJECTED", "Rejected", "var(--k-rose)"], ["OFFERED", "Accepted", "var(--k-green)"], ["WITHDRAWN", "Withdrawn", "#CBD5E1"]
];
const MONTH_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function nextStep(parts: Record<string, boolean> | null, hasCv: boolean) {
  if (!parts) return "Complete your profile";
  if (!parts.personal_information) return "Add your title, location and summary";
  if (!parts.education) return "Add your education";
  if (!parts.skills) return "Add your skills";
  if (!parts.career_goal) return "Choose a career goal";
  if (!hasCv) return "Upload your CV for better feedback";
  return "Your profile is complete";
}

const formatClockText = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"recommended" | "recent">("recommended");
  const profile = useAsync(() => profileApi.get());
  const cv = useAsync(() => profileApi.cv());
  const roadmap = useAsync(() => learningApi.roadmap());
  const dash = useAsync(() => dashboardApi.get());
  const jobs = useAsync(() => jobsApi.list({ sort: tab === "recommended" ? "match" : "new", page_size: 5 }), [tab]);
  const dd = dash.data;

  const pct = profile.data?.profile_completion ?? 0;
  const r = roadmap.data && (roadmap.data as any).roadmap ? (roadmap.data as Roadmap) : null;
  const current = r?.units.find((u) => u.id === r.current_unit_id) || null;
  const currentNumber = current ? r!.units.filter((u) => u.status !== "SKIPPED").findIndex((u) => u.id === current.id) + 1 : 0;

  const weekLine = dd && (dd.interviews.this_week > 0 || dd.deadlines.this_week > 0)
    ? `You have ${plural(dd.interviews.this_week, "interview")} and ${plural(dd.deadlines.this_week, "application deadline")} this week.`
    : "";

  const stat = (label: string, value: string, sub: string, Icon: any, tone: string) => (
    <Card className="stat">
      <span className={`stat-icon k-${tone}`}><Icon /></span>
      <div className="grow">
        <div className="stat-label">{label}</div>
        <div className="row gap-10" style={{ alignItems: "baseline" }}>
          <span className="stat-value">{value}</span>
          <span className={`stat-sub c-k-${tone}`}>{sub}</span>
        </div>
      </div>
    </Card>
  );

  return (
    <AppShell title="Dashboard">
      {/* -------- welcome banner -------- */}
      <section className="welcome">
        <div>
          <h2>Welcome back, {firstName(user?.full_name)}</h2>
          <p>{weekLine || (r ? `You're ${r.progress.percentage}% through your ${r.roadmap.career.title} roadmap.` : "Choose a career to get your personal learning roadmap.")}</p>
          <div className="row gap-10" style={{ marginTop: 14 }}>
            <button type="button" className="welcome-btn solid" onClick={() => navigate("/jobs")}><LuSearch />Find Jobs</button>
            <button type="button" className="welcome-btn" onClick={() => navigate("/cv-assistant")}><LuUpload />{cv.data ? "Check CV" : "Upload CV"}</button>
          </div>
        </div>
        <Link to="/setup-profile" className="welcome-profile">
          <b>Profile {pct}% complete</b>
          <span className="bar"><span style={{ width: `${pct}%` }} /></span>
          <span className="row-between">
            <small>{nextStep(profile.data?.profile_completion_parts as any, !!cv.data)}</small>
            <span className="go">{pct < 100 ? "Complete" : "View"}<LuArrowRight /></span>
          </span>
        </Link>
      </section>

      {/* -------- stats -------- */}
      <div className="stats">
        {stat("Saved jobs", dd ? String(dd.saved_jobs.total) : "—", dd ? (dd.saved_jobs.added_this_week > 0 ? `+${dd.saved_jobs.added_this_week} this week` : "Jobs you bookmark") : "", LuBookmark, "blue")}
        {stat("Applications", dd ? String(dd.applications.total) : "—", dd ? (dd.applications.updated_today > 0 ? `${dd.applications.updated_today} updated today` : "In your tracker") : "", LuClipboardList, "purple")}
        {stat("Interviews", dd ? String(dd.interviews.upcoming_total) : "—", dd ? (dd.interviews.next_in_days !== null ? `Next ${daysPhrase(dd.interviews.next_in_days)}` : "None scheduled") : "", LuCalendarClock, "amber")}
        {stat("Learning", r ? `${r.progress.percentage}%` : "0%", r ? (current ? `Unit ${currentNumber} of ${r.progress.units_total}` : `${r.progress.units_passed} of ${r.progress.units_total} passed`) : "No roadmap yet", LuGraduationCap, "teal")}
      </div>

      <div className="split dash-row">
        {/* -------- jobs for you -------- */}
        <Card className="dash-jobs">
          <div className="dash-card-head">
            <h2 className="card-title">Jobs for you</h2>
            <Link to="/jobs" className="t-13 w-600">See all jobs</Link>
          </div>
          <div style={{ padding: "0 20px" }}>
            <Tabs items={[{ value: "recommended", label: "Recommended" }, { value: "recent", label: "Recently published" }]} value={tab} onChange={setTab} />
          </div>
          {jobs.data && jobs.data.jobs.length > 0 ? (
            <table className="table" style={{ marginTop: 0 }}>
              <thead><tr><th style={{ paddingLeft: 20, width: 280 }}>Job</th><th style={{ width: 170 }}>Location</th><th style={{ width: 100 }}>Match</th><th>Deadline</th><th style={{ width: 70 }} aria-label="Open" /></tr></thead>
              <tbody>
                {jobs.data.jobs.map((job) => (
                  <tr key={job.id}>
                    <td style={{ paddingLeft: 20, height: 52 }}>
                      <div className="row gap-12">
                        <JobLogo category={job.category} size={32} />
                        <div style={{ minWidth: 0 }}>
                          <Link to={`/jobs/${job.id}`} className="cell-title ellipsis">{job.job_title}</Link>
                          <div className="cell-sub ellipsis">{job.company_name}</div>
                        </div>
                      </div>
                    </td>
                    <td>{[job.location, job.employment_types[0]].filter(Boolean).join(" · ") || "—"}</td>
                    <td><MatchPill value={job.match_percentage} /></td>
                    <td>
                      {job.deadline_at ? <><div className="c-txt">{formatDayMonth(job.deadline_at)}</div><div className={`t-12 ${(job.days_left ?? 99) <= 5 ? "c-red" : "c-warn"}`}>{plural(job.days_left ?? 0, "day")} left</div></> : <span className="c-mute">No deadline</span>}
                    </td>
                    <td><Link to={`/jobs/${job.id}`} className="w-600" style={{ paddingRight: 20 }}>View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: 20 }}>
              {jobs.error ? <p className="t-13 c-red">{jobs.error}</p> : jobs.loading && !jobs.data ? <p className="t-13 c-txt3">Loading jobs…</p> : (
                <EmptyState icon={LuSearch} title="No jobs to show yet" text="Published jobs that fit your skills appear here with a match score." />
              )}
            </div>
          )}
        </Card>

        {/* -------- interviews and deadlines -------- */}
        <Card className="dash-upcoming">
          <h2 className="card-title">Upcoming interviews</h2>
          {dd && (dd.interviews.upcoming.length > 0 || dd.interviews.needs_date.length > 0) ? (
            <div className="stack" style={{ marginTop: 12, gap: 8 }}>
              {dd.interviews.upcoming.slice(0, 2).map((iv, i) => {
                const [, month, day] = iv.date.split("-").map(Number);
                return (
                  <Link key={iv.application_id} to="/applications" className={`iv-card${i === 0 ? " next" : ""}`}>
                    <span className="iv-date"><small>{MONTH_SHORT[month - 1]}</small><b>{day}</b></span>
                    <span className="grow" style={{ minWidth: 0 }}>
                      <b className="t-14 c-txt ellipsis" style={{ display: "block" }}>{iv.job_title}</b>
                      <span className="t-12 c-txt2 ellipsis" style={{ display: "block" }}>{formatClockText(iv.time)} · {iv.company_name}</span>
                    </span>
                    <span className="iv-pill">{daysPhrase(iv.days_until)}</span>
                  </Link>
                );
              })}
              {dd.interviews.upcoming.length < 2 && dd.interviews.needs_date.slice(0, 2 - dd.interviews.upcoming.length).map((n) => (
                <Link key={n.application_id} to="/applications" className="iv-card">
                  <span className="iv-date muted"><LuCalendarPlus /></span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <b className="t-14 c-txt ellipsis" style={{ display: "block" }}>{n.job_title}</b>
                    <span className="t-12 c-txt3 ellipsis" style={{ display: "block" }}>{n.company_name} · date not set</span>
                  </span>
                  <span className="t-12 w-600 c-pri">+ Add date</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="dash-empty-row"><span className="cal"><LuCalendarPlus /></span><span className="t-13 c-txt3">Interviews you add to your applications show here.</span></div>
          )}
          <hr className="hr" style={{ margin: "18px -20px" }} />
          <h2 className="card-title">Deadlines this week</h2>
          {dd && dd.deadlines.items.length > 0 ? (
            <ul className="dl-list">
              {dd.deadlines.items.slice(0, 3).map((d) => (
                <li key={d.job_id}>
                  <i className={`dl-dot${d.days_left <= 2 ? " hot" : ""}`} />
                  <Link to={`/jobs/${d.job_id}`} className="grow" style={{ minWidth: 0 }}>
                    <b className="t-13 c-txt ellipsis" style={{ display: "block" }}>{d.job_title}</b>
                    <span className="t-12 c-txt3 ellipsis" style={{ display: "block" }}>{d.company_name}</span>
                  </Link>
                  <span className={`dl-pill${d.days_left <= 2 ? " hot" : ""}`}>{d.days_left === 0 ? "Today" : d.days_left === 1 ? "Tomorrow" : `${d.days_left} days`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="t-13 c-txt3" style={{ marginTop: 10 }}>Deadlines of saved jobs in the next 7 days show here.</p>
          )}
        </Card>
      </div>

      <div className="split dash-row">
        {/* -------- application status -------- */}
        <Card className="card-pad">
          <div className="row-between"><h2 className="card-title">My applications</h2><Link to="/applications" className="t-13 w-600">Open tracker</Link></div>
          <p className="t-12 c-txt3" style={{ marginTop: 1 }}>{dd ? `${plural(dd.applications.total, "application")} · statuses updated by you` : "Statuses are updated by you"}</p>
          {dd && dd.applications.total > 0 ? (
            <div className="status-bar" role="img" aria-label="Applications by status">
              {APP_STATUSES.filter(([k]) => dd.applications.by_status[k] > 0).map(([k, label, color]) => (
                <span key={k} title={`${label}: ${dd.applications.by_status[k]}`} style={{ flex: dd.applications.by_status[k], background: color }} />
              ))}
            </div>
          ) : <div className="status-bar empty" />}
          <div className="legend">
            {APP_STATUSES.map(([k, l, c]) => <span key={k}><i style={{ background: c }} />{l}<b>{dd ? dd.applications.by_status[k] : "—"}</b></span>)}
          </div>
        </Card>

        {/* -------- learning progress (real) -------- */}
        <section className="dash-learning">
          {r ? (
            <>
              <div className="row gap-12">
                <span className="icon-tile" style={{ background: "#fff", color: "var(--k-teal)" }}><LuRoute /></span>
                <div className="grow">
                  <b className="t-14 w-600">{r.roadmap.career.title}</b>
                  <div className="t-12" style={{ color: "var(--teal-ink2)" }}>{current ? `Unit ${currentNumber} of ${r.progress.units_total} · ${current.title}` : r.roadmap.status === "COMPLETED" ? "Roadmap complete" : "All units passed"}</div>
                </div>
                <span className="dash-pct">{r.progress.percentage}%</span>
              </div>
              <span className="bar"><span style={{ width: `${r.progress.percentage}%` }} /></span>
              {r.skill_gap.skills_to_learn.length > 0 && (
                <div className="row gap-6 wrap" style={{ marginTop: 14 }}>
                  <span className="t-12 w-600" style={{ color: "var(--teal-ink)", marginRight: 4 }}>Skills to improve:</span>
                  {r.skill_gap.skills_to_learn.slice(0, 3).map((s) => <span key={s.skill_id} className="pill" style={{ background: "#fff", color: "#B45309" }}>{s.name}</span>)}
                </div>
              )}
              <button type="button" className="dash-continue" onClick={() => navigate(current ? `/learning` : "/learning")}>
                {current ? `Continue: ${current.title}` : "Open roadmap"}
              </button>
            </>
          ) : (
            <>
              <div className="row gap-12">
                <span className="icon-tile" style={{ background: "#fff", color: "var(--k-teal)" }}><LuRoute /></span>
                <div className="grow">
                  <b className="t-14 w-600">Learning roadmap</b>
                  <div className="t-12" style={{ color: "var(--teal-ink2)" }}>Pick a career to see the skills you're missing.</div>
                </div>
              </div>
              <Button onClick={() => navigate("/learning/choose")} className="dash-continue">Choose a career</Button>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
