// Admin screens whose backend API is not built yet: 19 Dashboard, 20 Users, 21 Jobs, 22 Add Job.
// The Learning card on the dashboard uses real data from the learning content API.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuBriefcase, LuChevronRight, LuCircleCheck, LuFilePen, LuLink, LuMapPin, LuPlus, LuSearch, LuSparkles, LuUserCheck, LuUsers, LuUserX, LuCalendar } from "react-icons/lu";
import { adminLearningApi } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, CardHead, EmptyState, Field, FilterPills, Input, PendingBadge, PendingNote, Select, Textarea, TrailIcon } from "../../components/ui";
import { firstName } from "../../lib/format";
import { useAsync } from "../../lib/hooks";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// ============================== 19 Admin dashboard ==============================
export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const careers = useAsync(() => adminLearningApi.careers());
  const activeRoadmaps = careers.data?.reduce((sum, c) => sum + Number(c.learners_count || 0), 0);
  const publishedUnits = careers.data?.reduce((sum, c) => sum + Number(c.published_units_count || 0), 0);

  return (
    <AppShell title="Dashboard" admin>
      <section className="welcome admin">
        <div>
          <h2>{greeting()}, {firstName(user?.full_name)}</h2>
          <p>Here's an overview of WorkWay. Job and user statistics appear once their APIs are ready.</p>
        </div>
        <div className="row gap-10" style={{ position: "relative" }}>
          <button type="button" className="welcome-btn solid navy" onClick={() => navigate("/admin/jobs/new")}><LuPlus />Add job</button>
          <select className="welcome-select" aria-label="Date range" disabled><option>Last 30 days</option></select>
        </div>
      </section>

      <div className="stats five">
        {[["Total users", LuUsers, "blue"], ["Active users", LuUserCheck, "green"], ["Suspended", LuUserX, "rose"], ["Published jobs", LuBriefcase, "teal"], ["Draft jobs", LuFilePen, "amber"]].map(([label, Icon, tone]: any) => (
          <Card key={label} className="stat">
            <span className={`stat-icon k-${tone}`}><Icon /></span>
            <div className="grow">
              <div className="stat-label">{label}</div>
              <div className="row gap-8" style={{ alignItems: "baseline" }}><span className="stat-value" style={{ fontSize: 24 }}>—</span><PendingBadge>Pending</PendingBadge></div>
            </div>
          </Card>
        ))}
      </div>

      <div className="split side-400 dash-row">
        <Card>
          <div className="dash-card-head"><h2 className="card-title">Jobs expiring soon</h2><Link to="/admin/jobs" className="t-13 w-500">See all jobs</Link></div>
          <table className="table"><thead><tr><th style={{ paddingLeft: 20, width: 310 }}>Job</th><th style={{ width: 140 }}>Deadline</th><th>Saved by</th></tr></thead></table>
          <div style={{ padding: 20 }}><PendingNote feature="adminJobs" /></div>
        </Card>
        <Card className="card-pad">
          <CardHead title="New users" sub="Last 7 days" />
          <div className="chart-empty">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}><i />{d}</span>)}</div>
          <PendingNote feature="adminOverview">Needs a statistics API.</PendingNote>
        </Card>
      </div>

      <div className="split side-400 dash-row">
        <Card className="card-pad">
          <CardHead title="Applications tracked by users" sub="Entered by users, not verified by employers" />
          <div className="status-bar empty" />
          <div style={{ marginTop: 16 }}><PendingNote feature="applications" /></div>
        </Card>
        <Card className="card-pad">
          <h2 className="card-title">Learning</h2>
          <div className="learn-stats">
            <div><i style={{ background: "var(--k-teal)" }} /><span>Active roadmaps</span><b>{activeRoadmaps ?? "…"}</b></div>
            <div><i style={{ background: "var(--k-green)" }} /><span>Published units</span><b>{publishedUnits ?? "…"}</b></div>
            <div><i style={{ background: "var(--k-blue)" }} /><span>Quiz pass rate</span><b className="c-mute">—</b></div>
          </div>
          <p className="t-12 c-txt3" style={{ marginTop: 10 }}>Quiz pass rate needs the statistics API.</p>
        </Card>
      </div>
    </AppShell>
  );
}

// ============================== 20 Users ==============================
export function AdminUsersPage() {
  const [filter, setFilter] = useState("all");
  return (
    <AppShell title="Users" admin>
      <PageHeader title="Users" sub="View accounts, check verification and suspend or reactivate users." />
      <div className="row-between">
        <FilterPills items={[["all", "All"], ["active", "Active"], ["suspended", "Suspended"], ["unverified", "Not verified"]].map(([value, label]) => ({ value, label }))} value={filter} onChange={setFilter} />
        <div style={{ width: 300 }}><Input small icon={LuSearch} placeholder="Search by name or email" aria-label="Search users" /></div>
      </div>
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <table className="table"><thead><tr><th style={{ paddingLeft: 20, width: 310 }}>User</th><th style={{ width: 170 }}>Career goal</th><th style={{ width: 130 }}>Joined</th><th style={{ width: 140 }}>Email</th><th style={{ width: 110 }}>Status</th><th>Last active</th></tr></thead></table>
        <div style={{ padding: 20 }}>
          <PendingNote feature="adminUsers" />
          <EmptyState icon={LuUsers} title="No users to show" text="Accounts with their verification and status, plus Suspend and Reactivate actions, appear here once the admin users API exists." />
        </div>
      </Card>
    </AppShell>
  );
}

// ============================== 21 Jobs ==============================
export function AdminJobsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  return (
    <AppShell title="Jobs" admin>
      <PageHeader title="Jobs" sub="Add jobs, publish them and keep the list up to date." actions={<Button icon={LuPlus} onClick={() => navigate("/admin/jobs/new")}>Add job</Button>} />
      <div className="row-between">
        <FilterPills items={[["all", "All"], ["published", "Published"], ["draft", "Draft"], ["expired", "Expired"], ["archived", "Archived"]].map(([value, label]) => ({ value, label }))} value={filter} onChange={setFilter} />
        <div style={{ width: 300 }}><Input small icon={LuSearch} placeholder="Search jobs or companies" aria-label="Search jobs" /></div>
      </div>
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <table className="table"><thead><tr><th style={{ paddingLeft: 20, width: 340 }}>Job</th><th style={{ width: 180 }}>Category</th><th style={{ width: 140 }}>Deadline</th><th style={{ width: 140 }}>Status</th><th>Added</th></tr></thead></table>
        <div style={{ padding: 20 }}>
          <PendingNote feature="adminJobs" />
          <EmptyState icon={LuBriefcase} title="No jobs to show" text="Jobs with their status and the Edit, Unpublish, Archive and Delete actions appear here once the admin jobs API exists." />
        </div>
      </Card>
    </AppShell>
  );
}

// ============================== 22 Add Job ==============================
export function AdminAddJobPage() {
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  return (
    <AppShell title="Jobs" admin>
      <div className="breadcrumb"><Link to="/admin/jobs">Jobs</Link><LuChevronRight /><b>Add job</b></div>
      <PageHeader title="Add a job" sub="Paste the job post, let AI fill in the details, then check and publish." />
      <div className="split side-380">
        <Card className="addjob">
          <div className="addjob-step"><span>1</span>Paste the job description</div>
          <Textarea rows={5} style={{ minHeight: 120 }} placeholder="Paste the full job post here…" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Job description" />
          <div className="row gap-16" style={{ marginTop: 14 }}>
            <Button icon={LuSparkles} disabled title="Needs the AI job suggestion API">Fill in with AI</Button>
            <span className="t-12 c-txt3">AI suggests the category and required skills. You confirm them.</span>
          </div>
          <hr className="hr" style={{ margin: "22px -24px" }} />
          <div className="addjob-step"><span>2</span>Check the details</div>
          <div className="addjob-grid">
            <Field label="Job title" required><Input placeholder="e.g. Junior Frontend Developer" /></Field>
            <Field label="Company" required><Input placeholder="e.g. TechNova Ltd." /></Field>
            <Field label="Category"><Select value="" onChange={() => undefined} placeholder="Select category">{["IT & Software", "Design", "Accounting"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Industry"><Select value="" onChange={() => undefined} placeholder="Select industry"><option>Software services</option></Select></Field>
          </div>
          <div className="addjob-grid three">
            <Field label="Employment type"><Select value="" onChange={() => undefined} placeholder="Select">{["Full-time", "Part-time", "Internship", "Contract"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Work mode"><Select value="" onChange={() => undefined} placeholder="Select">{["On-site", "Remote", "Hybrid"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Experience level"><Select value="" onChange={() => undefined} placeholder="Select">{["Fresher", "1–2 years", "3+ years"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
          </div>
          <div className="addjob-grid">
            <Field label="Location"><Input icon={LuMapPin} placeholder="e.g. Banani, Dhaka" /></Field>
            <Field label="Salary"><Input placeholder="e.g. BDT 30,000–40,000" /></Field>
            <Field label="Deadline" required><Input placeholder="DD / MM / YYYY" trail={<TrailIcon icon={LuCalendar} />} /></Field>
            <Field label="Education"><Input placeholder="e.g. BSc in CSE or related" /></Field>
            <Field label="Original application URL" required><Input icon={LuLink} placeholder="https://" /></Field>
            <Field label="Source name"><Input placeholder="e.g. TechNova careers page" /></Field>
          </div>
          <div className="addjob-foot">
            <Button kind="secondary" onClick={() => navigate("/admin/jobs")}>Cancel</Button>
            <span className="t-12 c-txt3" style={{ marginLeft: "auto" }}>Saving needs the admin jobs API.</span>
            <Button kind="secondary" disabled>Save as draft</Button>
            <Button disabled>Publish job</Button>
          </div>
        </Card>
        <div className="stack">
          <section className="ai-card">
            <div className="row gap-12">
              <span className="icon-tile" style={{ background: "#fff", color: "var(--k-purple)" }}><LuSparkles /></span>
              <div><b className="ai-title">AI suggestions</b><small>From the pasted description</small></div>
            </div>
            <p className="t-13" style={{ marginTop: 18, color: "#4C1D95" }}>Suggested category and required skills will appear here after you click <b>Fill in with AI</b>.</p>
            <div style={{ marginTop: 16 }}><PendingNote feature="adminJobs">Needs <code>POST /api/admin/jobs/ai-suggest</code>.</PendingNote></div>
          </section>
          <Card className="card-pad">
            <h2 className="card-title">Before publishing</h2>
            {["Deadline is in the future", "Original application link works", "Required skills look right", "Only published jobs are shown to users"].map((t) => (
              <p key={t} className="row gap-8 t-13 c-txt2" style={{ marginTop: 14 }}><LuCircleCheck style={{ width: 16, height: 16, color: "var(--k-green)" }} />{t}</p>
            ))}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
