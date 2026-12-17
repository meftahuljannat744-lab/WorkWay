// Screen 07 "Dashboard". Profile, CV and learning data are real; jobs, applications and
// interviews wait for their backend APIs (see src/api/pending.ts).
import { Link, useNavigate } from "react-router-dom";
import { LuArrowRight, LuBookmark, LuCalendarClock, LuCalendarPlus, LuClipboardList, LuGraduationCap, LuRoute, LuSearch, LuUpload } from "react-icons/lu";
import { learningApi, profileApi, type Roadmap } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/Shells";
import { Button, Card, EmptyState, PendingBadge, PendingNote, Tabs } from "../../components/ui";
import { firstName } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { useState } from "react";

const APP_STATUSES: [string, string][] = [
  ["Applied", "#64748B"], ["Under Review", "var(--k-blue)"], ["Shortlisted", "var(--k-purple)"], ["Interview", "var(--k-amber)"],
  ["Rejected", "var(--k-rose)"], ["Accepted", "var(--k-green)"], ["Withdrawn", "#CBD5E1"]
];

function nextStep(parts: Record<string, boolean> | null, hasCv: boolean) {
  if (!parts) return "Complete your profile";
  if (!parts.personal_information) return "Add your title, location and summary";
  if (!parts.education) return "Add your education";
  if (!parts.skills) return "Add your skills";
  if (!parts.career_goal) return "Choose a career goal";
  if (!hasCv) return "Upload your CV for better feedback";
  return "Your profile is complete";
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"recommended" | "recent">("recommended");
  const profile = useAsync(() => profileApi.get());
  const cv = useAsync(() => profileApi.cv());
  const roadmap = useAsync(() => learningApi.roadmap());

  const pct = profile.data?.profile_completion ?? 0;
  const r = roadmap.data && (roadmap.data as any).roadmap ? (roadmap.data as Roadmap) : null;
  const current = r?.units.find((u) => u.id === r.current_unit_id) || null;
  const currentNumber = current ? r!.units.filter((u) => u.status !== "SKIPPED").findIndex((u) => u.id === current.id) + 1 : 0;

  const stat = (label: string, value: string, sub: string, Icon: any, tone: string, pending?: boolean) => (
    <Card className="stat">
      <span className={`stat-icon k-${tone}`}><Icon /></span>
      <div className="grow">
        <div className="stat-label">{label}</div>
        <div className="row gap-10" style={{ alignItems: "baseline" }}>
          <span className="stat-value">{value}</span>
          {pending ? <PendingBadge /> : <span className={`stat-sub c-k-${tone}`}>{sub}</span>}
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
          <p>{r ? `You're ${r.progress.percentage}% through your ${r.roadmap.career.title} roadmap.` : "Choose a career to get your personal learning roadmap."}</p>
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
        {stat("Saved jobs", "—", "", LuBookmark, "blue", true)}
        {stat("Applications", "—", "", LuClipboardList, "purple", true)}
        {stat("Interviews", "—", "", LuCalendarClock, "amber", true)}
        {stat("Learning", r ? `${r.progress.percentage}%` : "0%", r ? (current ? `Unit ${currentNumber} of ${r.progress.units_total}` : `${r.progress.units_passed} of ${r.progress.units_total} passed`) : "No roadmap yet", LuGraduationCap, "teal")}
      </div>

      <div className="split dash-row">
        {/* -------- jobs for you (pending) -------- */}
        <Card className="dash-jobs">
          <div className="dash-card-head">
            <h2 className="card-title">Jobs for you</h2>
            <Link to="/jobs" className="t-13 w-600">See all jobs</Link>
          </div>
          <div style={{ padding: "0 20px" }}>
            <Tabs items={[{ value: "recommended", label: "Recommended" }, { value: "recent", label: "Recently published" }]} value={tab} onChange={setTab} />
          </div>
          <table className="table" style={{ marginTop: 0 }}>
            <thead><tr><th style={{ paddingLeft: 20, width: 280 }}>Job</th><th style={{ width: 170 }}>Location</th><th style={{ width: 100 }}>Match</th><th>Deadline</th></tr></thead>
          </table>
          <div style={{ padding: 20 }}>
            <PendingNote feature="jobs">Job matching needs the jobs API before it can list jobs here.</PendingNote>
            <EmptyState icon={LuSearch} title="No job suggestions yet" text="Once the jobs API is ready, jobs that fit your skills appear here with a match score." />
          </div>
        </Card>

        {/* -------- interviews and deadlines (pending) -------- */}
        <Card className="dash-upcoming">
          <h2 className="card-title">Upcoming interviews</h2>
          <div className="dash-empty-row"><span className="cal"><LuCalendarPlus /></span><span className="t-13 c-txt3">Interviews you add to your applications show here.</span></div>
          <hr className="hr" style={{ margin: "18px -20px" }} />
          <h2 className="card-title">Deadlines this week</h2>
          <p className="t-13 c-txt3" style={{ marginTop: 10 }}>Deadlines of saved jobs show here.</p>
          <div style={{ marginTop: 16 }}><PendingNote feature="applications">Needs the applications and saved jobs APIs.</PendingNote></div>
        </Card>
      </div>

      <div className="split dash-row">
        {/* -------- application status (pending) -------- */}
        <Card className="card-pad">
          <div className="row-between"><h2 className="card-title">My applications</h2><Link to="/applications" className="t-13 w-600">Open tracker</Link></div>
          <p className="t-12 c-txt3" style={{ marginTop: 1 }}>Statuses are updated by you</p>
          <div className="status-bar empty" />
          <div className="legend">
            {APP_STATUSES.map(([l, c]) => <span key={l}><i style={{ background: c }} />{l}<b>—</b></span>)}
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
