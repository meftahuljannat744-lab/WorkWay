// Job seeker screens whose backend API is not built yet:
// 08 Find Jobs, 09 Job Details, 10 Saved Jobs, 11 My Applications, 12 Update Application, 17 Notifications.
//
// The full Figma UI is here (search, filters, tables, forms). Nothing is faked: lists are empty,
// and saving is disabled until the APIs in src/api/pending.ts exist.
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  LuBell, LuBookmark, LuBriefcase, LuCalendar, LuCalendarClock, LuChevronRight, LuCircleCheck, LuClipboardList, LuClock, LuExternalLink, LuFileText,
  LuInfo, LuLink, LuMapPin, LuPlus, LuSearch, LuSparkles, LuCheckCheck
} from "react-icons/lu";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import {
  Button, Card, CardHead, Checkbox, EmptyState, Field, FilterPills, Input, Modal, Notice, PendingNote, Radio, Select, Textarea, Toggle, TrailIcon
} from "../../components/ui";

// ============================== 08 Find Jobs ==============================
export function FindJobsPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [modes, setModes] = useState<string[]>([]);
  const [experience, setExperience] = useState("");
  const [sort, setSort] = useState("match");

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setParams(q.trim() ? { q: q.trim() } : {});
  };
  const clear = () => { setTypes([]); setModes([]); setExperience(""); setIndustry(""); };

  return (
    <AppShell title="Find Jobs">
      <PageHeader title="Find jobs" sub="Jobs added by the WorkWay team from company pages, job portals and government notices." />
      <form className="card search-bar" onSubmit={submit} role="search">
        <div style={{ width: 520 }}><Input icon={LuSearch} placeholder="Job title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Job title, company or skill" /></div>
        <div style={{ width: 260 }}><Input icon={LuMapPin} placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Location" /></div>
        <div style={{ width: 180 }}>
          <Select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Industry" placeholder="Any industry">
            {["IT & Software", "Design", "Accounting", "Sales", "Customer service", "Admin"].map((x) => <option key={x}>{x}</option>)}
          </Select>
        </div>
        <Button type="submit" style={{ width: 108, height: 44 }}>Search</Button>
      </form>

      <div className="jobs-layout">
        <aside className="card filters">
          <div className="row-between"><h2 className="card-title">Filters</h2><button type="button" className="link-btn" style={{ fontWeight: 500 }} onClick={clear}>Clear all</button></div>
          <div className="filter-group">
            <h3>Job category</h3>
            <Select small aria-label="Job category" placeholder="All categories" value="" onChange={() => undefined}>
              {["IT & Software", "Design", "Accounting", "Sales"].map((x) => <option key={x}>{x}</option>)}
            </Select>
          </div>
          <div className="filter-group">
            <h3>Employment type</h3>
            {["Full-time", "Part-time", "Internship"].map((t) => <Checkbox key={t} label={t} checked={types.includes(t)} onChange={() => toggle(types, setTypes, t)} />)}
          </div>
          <div className="filter-group">
            <h3>Work mode</h3>
            {["Remote", "On-site", "Hybrid"].map((t) => <Checkbox key={t} label={t} checked={modes.includes(t)} onChange={() => toggle(modes, setModes, t)} />)}
          </div>
          <div className="filter-group">
            <h3>Experience level</h3>
            {["Fresher", "1–2 years", "3+ years"].map((t) => <Radio key={t} name="exp" label={t} checked={experience === t} onChange={() => setExperience(t)} />)}
          </div>
          <div className="filter-group">
            <h3>Salary range (BDT)</h3>
            <div className="row gap-6"><Input small placeholder="Min" aria-label="Minimum salary" /><span className="c-mute">–</span><Input small placeholder="Max" aria-label="Maximum salary" /></div>
          </div>
          <div className="filter-group">
            <h3>Deadline</h3>
            <Select small aria-label="Deadline" value="" onChange={() => undefined} placeholder="Any time"><option>This week</option><option>This month</option></Select>
          </div>
          <div className="filter-group">
            <h3>Industry</h3>
            <Select small aria-label="Industry filter" value="" onChange={() => undefined} placeholder="All industries"><option>Software services</option><option>Banking</option></Select>
          </div>
        </aside>

        <section>
          <div className="row-between" style={{ marginTop: 4 }}>
            <span className="t-14 c-txt2">{params.get("q") ? <>Results for “{params.get("q")}”</> : "Jobs"}</span>
            <label className="row gap-6 t-13 c-txt3">Sort by:
              <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="match">Best match</option>
                <option value="deadline">Deadline</option>
                <option value="new">Newest</option>
              </select>
            </label>
          </div>
          <div className="stack" style={{ marginTop: 14 }}>
            <PendingNote feature="jobs" />
            <Card><EmptyState icon={LuBriefcase} title="Job listings aren't connected yet" text="This screen is ready. Job cards (title, company, tags, salary, skill match, deadline and the save button) will appear here once the jobs API exists." /></Card>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

// ============================== 09 Job Details ==============================
export function JobDetailsPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  return (
    <AppShell title="Job Details">
      <div className="breadcrumb"><Link to="/jobs">Find Jobs</Link><LuChevronRight /><b>Job details</b></div>
      <Card className="job-head">
        <span className="skeleton" style={{ width: 56, height: 56, borderRadius: 8 }} />
        <div className="grow">
          <span className="skeleton" style={{ width: 280, height: 22 }} />
          <span className="skeleton" style={{ width: 360, height: 14, marginTop: 12 }} />
          <div className="row gap-6" style={{ marginTop: 14 }}>{[70, 64, 60, 120].map((w, i) => <span key={i} className="skeleton" style={{ width: w, height: 24 }} />)}</div>
        </div>
        <div className="row gap-10" style={{ alignSelf: "flex-start" }}>
          <Button kind="secondary" icon={LuBookmark} disabled>Save</Button>
          <Button kind="secondary" icon={LuFileText} onClick={() => navigate(`/cv-assistant${jobId ? `?job=${jobId}` : ""}`)}>Get CV suggestions</Button>
          <Button icon={LuExternalLink} disabled>Apply on company site</Button>
        </div>
      </Card>
      <div style={{ marginTop: 16 }}><PendingNote feature="jobs">Job details need <code>GET /api/jobs/:id</code>. "Get CV suggestions" already works — it opens the CV Assistant comparison for this job.</PendingNote></div>
      <div className="split" style={{ marginTop: 16 }}>
        <Card className="card-pad">
          {["About the role", "Responsibilities", "Requirements", "Required skills", "How to apply"].map((h) => (
            <div key={h} style={{ marginBottom: 26 }}>
              <h2 className="card-title">{h}</h2>
              <span className="skeleton" style={{ width: "90%", height: 12, marginTop: 12 }} />
              <span className="skeleton" style={{ width: "70%", height: 12, marginTop: 8 }} />
            </div>
          ))}
          <Button kind="secondary" icon={LuPlus} disabled>I've applied – add to tracker</Button>
        </Card>
        <div className="stack">
          <Card className="card-pad">
            <CardHead title="Your match" sub="Based on your profile and CV" />
            <p className="t-13 c-txt3" style={{ marginTop: 16 }}>Open <b>Get CV suggestions</b> to see your match, matching skills and missing skills for this job.</p>
          </Card>
          <Card className="card-pad">
            <h2 className="card-title">Job information</h2>
            <dl className="kv" style={{ marginTop: 16, gap: 10 }}>
              {["Category", "Industry", "Employment type", "Work mode", "Experience", "Education", "Deadline"].map((k) => <div key={k}><dt>{k}</dt><dd className="c-mute">—</dd></div>)}
            </dl>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

// ============================== 10 Saved Jobs ==============================
export function SavedJobsPage() {
  const [filter, setFilter] = useState("all");
  return (
    <AppShell title="Saved Jobs">
      <PageHeader title="Saved jobs" sub="Jobs you saved to look at later. Saved jobs are separate from your applications." />
      <FilterPills items={[{ value: "all", label: "All" }, { value: "soon", label: "Deadline soon" }, { value: "expired", label: "Expired" }]} value={filter} onChange={setFilter} />
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <table className="table">
          <thead><tr><th style={{ paddingLeft: 20, width: 310 }}>Job</th><th style={{ width: 130 }}>Location</th><th style={{ width: 120 }}>Type</th><th style={{ width: 100 }}>Match</th><th style={{ width: 180 }}>Deadline</th><th>Saved on</th></tr></thead>
        </table>
        <div style={{ padding: 20 }}>
          <PendingNote feature="savedJobs" />
          <EmptyState icon={LuBookmark} title="No saved jobs to show" text="Jobs you bookmark on Find Jobs will be listed here with their deadline." />
        </div>
      </Card>
    </AppShell>
  );
}

// ============================== 11 My Applications + 12 Update Application ==============================
const STATUSES = ["Applied", "Under Review", "Shortlisted", "Interview", "Rejected", "Accepted", "Withdrawn"];

function UpdateApplicationModal({ onClose }: { onClose: () => void }) {
  const [status, setStatus] = useState("Applied");
  const [noDate, setNoDate] = useState(false);
  return (
    <Modal
      title="Add application"
      sub="You applied on the company's site. Keep the details here up to date."
      width={900}
      onClose={onClose}
      footer={<><span className="t-12 c-txt3" style={{ marginRight: "auto" }}>Saving needs the applications API.</span><Button kind="secondary" onClick={onClose}>Cancel</Button><Button disabled title="Not connected yet">Save changes</Button></>}
    >
      <div className="app-modal">
        <div className="app-form">
          <div className="form-row half">
            <Field label="Job title" required><Input placeholder="e.g. Frontend Developer Intern" /></Field>
            <Field label="Company" required><Input placeholder="e.g. TechNova Ltd." /></Field>
          </div>
          <div className="form-row half">
            <Field label="Applied via"><Select value="" onChange={() => undefined} placeholder="Select">{["Company website", "Job portal", "Email", "Newspaper", "Social media"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Application date"><Input placeholder="DD / MM / YYYY" trail={<TrailIcon icon={LuCalendar} />} /></Field>
          </div>
          <Field label="Original application URL"><Input icon={LuLink} placeholder="https://" /></Field>
          <Field label="Status"><Select value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <div className="form-row half">
            <Field label="Interview date"><Input placeholder="DD / MM / YYYY" disabled={noDate} trail={<TrailIcon icon={LuCalendar} />} /></Field>
            <Field label="Interview time"><Input placeholder="e.g. 11:00 AM" disabled={noDate} trail={<TrailIcon icon={LuClock} />} /></Field>
          </div>
          <Checkbox label={<span className="t-13">Interview date not decided yet</span>} checked={noDate} onChange={setNoDate} />
          <Field label="Notes" optional><Textarea rows={2} style={{ minHeight: 64 }} placeholder="e.g. Bring printed CV" /></Field>
        </div>
        <div className="app-history">
          <h3 className="t-15 w-600 c-txt">History</h3>
          <p className="t-13 c-txt3" style={{ marginTop: 12 }}>Status changes and interview dates are listed here after you save.</p>
          <div style={{ marginTop: 16 }}><PendingNote feature="applications" /></div>
        </div>
      </div>
    </Modal>
  );
}

export function ApplicationsPage() {
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState(false);
  return (
    <AppShell title="My Applications">
      <PageHeader title="Application tracker" sub="Add jobs you've applied to and keep their status up to date." actions={<Button icon={LuPlus} onClick={() => setOpen(true)}>Add application</Button>} />
      <FilterPills items={["All", ...STATUSES].map((s) => ({ value: s, label: s }))} value={filter} onChange={setFilter} />
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <table className="table">
          <thead><tr><th style={{ paddingLeft: 20, width: 280 }}>Job</th><th style={{ width: 150 }}>Applied via</th><th style={{ width: 110 }}>Applied on</th><th style={{ width: 140 }}>Status</th><th>Interview</th></tr></thead>
        </table>
        <div style={{ padding: 20 }}>
          <PendingNote feature="applications" />
          <EmptyState icon={LuClipboardList} title="No applications to show" text="Applications you add, with their status and interview dates, will be listed here." action={<Button kind="secondary" icon={LuPlus} onClick={() => setOpen(true)}>Add application</Button>} />
        </div>
      </Card>
      <p className="row gap-6 t-12 c-txt3" style={{ marginTop: 14 }}><LuInfo style={{ width: 14, height: 14, color: "var(--mute)" }} />Statuses are updated by you. WorkWay doesn't send applications to employers — you apply on the job's original site.</p>
      {open && <UpdateApplicationModal onClose={() => setOpen(false)} />}
    </AppShell>
  );
}

// ============================== 17 Notifications ==============================
export function NotificationsPage() {
  const [filter, setFilter] = useState("all");
  return (
    <AppShell title="Notifications">
      <div className="notif-layout">
        <div>
          <PageHeader title="Notifications" sub="Reminders about jobs, deadlines, interviews and your account." actions={<Button kind="secondary" icon={LuCheckCheck} disabled>Mark all as read</Button>} />
          <FilterPills items={[["all", "All"], ["unread", "Unread"], ["jobs", "Jobs"], ["deadlines", "Deadlines"], ["interviews", "Interviews"], ["account", "Account"]].map(([value, label]) => ({ value, label }))} value={filter} onChange={setFilter} />
          <Card style={{ marginTop: 16 }}>
            <div style={{ padding: 20 }}>
              <PendingNote feature="notifications" />
              <EmptyState icon={LuBell} title="No notifications to show" text="New matching jobs, deadline and interview reminders, and account updates will appear here." />
            </div>
          </Card>
        </div>
        <Card className="card-pad notif-prefs">
          <h2 className="card-title">Notify me about</h2>
          {[[LuSparkles, "New matching jobs", "teal"], [LuClock, "Deadline reminders", "rose"], [LuCalendarClock, "Interview reminders", "amber"], [LuCircleCheck, "Account updates", "green"]].map(([Icon, label, tone]: any) => (
            <div key={label} className="pref-row">
              <span className={`logo-tile k-${tone}`} style={{ width: 32, height: 32 }}><Icon style={{ width: 16, height: 16 }} /></span>
              <span className="grow t-13 c-txt">{label}</span>
              <Toggle on label={label} disabled />
            </div>
          ))}
          <hr className="hr" style={{ margin: "16px 0 12px" }} />
          <p className="t-12 c-txt3">Shown in the app. We only email OTP codes.</p>
          <p className="t-12 c-txt3" style={{ marginTop: 6 }}>Preferences can be changed once the notifications API is ready.</p>
        </Card>
      </div>
    </AppShell>
  );
}
