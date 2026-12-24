// Screen 08 "Find Jobs": real jobs from GET /api/jobs with search, filters, sort and the save button.
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { LuBriefcase, LuMapPin, LuSearch } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { jobsApi, savedJobsApi, type JobItem, type JobQuery } from "../../api/services";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, Checkbox, EmptyState, ErrorState, Input, Loading, Notice, Radio, Select } from "../../components/ui";
import { useAsync, useDebounced } from "../../lib/hooks";
import { notifyChanged } from "../../lib/unread";
import { JobCard, Pager } from "./jobParts";
import { RecommendedJobs } from "./RecommendedJobs";

const PAGE_SIZE = 10;
const MODES: [string, string][] = [["remote", "Remote"], ["on-site", "On-site"], ["hybrid", "Hybrid"]];
const EXPERIENCE: [string, string][] = [["fresher", "Fresher"], ["1-2", "1–2 years"], ["3+", "3+ years"]];

export default function FindJobsPage() {
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") || "";

  const [q, setQ] = useState(urlQuery);
  const [location, setLocation] = useState("");
  const [applied, setApplied] = useState({ q: urlQuery, location: "" });
  const [category, setCategory] = useState("");
  const [industry, setIndustry] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [modes, setModes] = useState<string[]>([]);
  const [experience, setExperience] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [deadline, setDeadline] = useState("");
  const [sort, setSort] = useState("match");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // The top-bar search sends ?q= — keep the page in step with it.
  useEffect(() => {
    setQ(urlQuery);
    setApplied((a) => ({ ...a, q: urlQuery }));
    setPage(1);
  }, [urlQuery]);

  const filters = useAsync(() => jobsApi.filters());

  const minDebounced = useDebounced(salaryMin);
  const maxDebounced = useDebounced(salaryMax);
  const query: JobQuery = {
    q: applied.q.trim(), location: applied.location.trim(), category, industry, type: types, mode: modes, experience,
    salary_min: minDebounced.replace(/\D/g, ""), salary_max: maxDebounced.replace(/\D/g, ""), deadline, sort, page, page_size: PAGE_SIZE
  };
  const jobs = useAsync(() => jobsApi.list(query), [JSON.stringify(query)]);

  const resetPage = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => { set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]); setPage(1); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setApplied({ q, location });
    setPage(1);
    setParams(q.trim() ? { q: q.trim() } : {});
  };
  const clear = () => {
    setTypes([]); setModes([]); setExperience(""); setIndustry(""); setCategory(""); setSalaryMin(""); setSalaryMax(""); setDeadline(""); setPage(1);
  };

  const toggleSave = async (job: JobItem) => {
    setBusyId(job.id);
    setMessage(null);
    try {
      if (job.is_saved) await savedJobsApi.remove(job.id);
      else await savedJobsApi.save(job.id);
      jobs.setData((d) => d && { ...d, jobs: d.jobs.map((j) => (j.id === job.id ? { ...j, is_saved: !job.is_saved } : j)) });
      notifyChanged();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const data = jobs.data;
  const categories = filters.data?.categories || [];
  const industries = filters.data?.industries || [];
  const typeOptions = filters.data?.employment_types.map((t) => t.name) || ["Full-time", "Part-time", "Internship"];
  const hasFilters = Boolean(applied.q.trim() || applied.location.trim() || category || industry || types.length || modes.length || experience || salaryMin || salaryMax || deadline);

  return (
    <AppShell title="Find Jobs">
      <PageHeader title="Find jobs" sub="Jobs added by the WorkWay team from company pages, job portals and government notices." />
      <form className="card search-bar" onSubmit={submit} role="search">
        <div style={{ width: 520 }}><Input icon={LuSearch} placeholder="Job title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Job title, company or skill" maxLength={100} /></div>
        <div style={{ width: 260 }}><Input icon={LuMapPin} placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Location" maxLength={100} /></div>
        <div style={{ width: 180 }}>
          <Select value={industry} onChange={(e) => resetPage(setIndustry)(e.target.value)} aria-label="Industry" placeholder="Any industry">
            {industries.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        </div>
        <Button type="submit" style={{ width: 108, height: 44 }}>Search</Button>
      </form>

      <div className="jobs-layout">
        <aside className="card filters">
          <div className="row-between"><h2 className="card-title">Filters</h2><button type="button" className="link-btn" style={{ fontWeight: 500 }} onClick={clear}>Clear all</button></div>
          <div className="filter-group">
            <h3>Job category</h3>
            <Select small aria-label="Job category" placeholder="All categories" value={category} onChange={(e) => resetPage(setCategory)(e.target.value)}>
              {categories.map((x) => (x.children?.length ? (
                <optgroup key={x.id} label={x.name}>
                  <option value={x.id}>{x.name}</option>
                  {x.children.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </optgroup>
              ) : <option key={x.id} value={x.id}>{x.name}</option>))}
            </Select>
          </div>
          <div className="filter-group">
            <h3>Employment type</h3>
            {typeOptions.map((t) => <Checkbox key={t} label={t} checked={types.includes(t)} onChange={() => toggle(types, setTypes, t)} />)}
          </div>
          <div className="filter-group">
            <h3>Work mode</h3>
            {MODES.map(([value, label]) => <Checkbox key={value} label={label} checked={modes.includes(value)} onChange={() => toggle(modes, setModes, value)} />)}
          </div>
          <div className="filter-group">
            <h3>Experience level</h3>
            {EXPERIENCE.map(([value, label]) => <Radio key={value} name="exp" label={label} checked={experience === value} onChange={() => resetPage(setExperience)(value)} />)}
          </div>
          <div className="filter-group">
            <h3>Salary range (BDT)</h3>
            <div className="row gap-6">
              <Input small inputMode="numeric" placeholder="Min" aria-label="Minimum salary" value={salaryMin} onChange={(e) => resetPage(setSalaryMin)(e.target.value.replace(/\D/g, "").slice(0, 9))} />
              <span className="c-mute">–</span>
              <Input small inputMode="numeric" placeholder="Max" aria-label="Maximum salary" value={salaryMax} onChange={(e) => resetPage(setSalaryMax)(e.target.value.replace(/\D/g, "").slice(0, 9))} />
            </div>
          </div>
          <div className="filter-group">
            <h3>Deadline</h3>
            <Select small aria-label="Deadline" value={deadline} onChange={(e) => resetPage(setDeadline)(e.target.value)} placeholder="Any time">
              <option value="week">This week</option>
              <option value="month">This month</option>
            </Select>
          </div>
          <div className="filter-group">
            <h3>Industry</h3>
            <Select small aria-label="Industry filter" value={industry} onChange={(e) => resetPage(setIndustry)(e.target.value)} placeholder="All industries">
              {industries.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          </div>
        </aside>

        <section aria-live="polite">
          <div className="row-between" style={{ marginTop: 4 }}>
            <span className="t-14 c-txt2">
              {data ? <>Showing {data.jobs.length} of {data.total.toLocaleString("en-US")} {data.total === 1 ? "job" : "jobs"}{applied.q.trim() ? <> for “{applied.q.trim()}”</> : null}</> : "Jobs"}
            </span>
            <label className="row gap-6 t-13 c-txt3">Sort by:
              <select className="sort-select" value={sort} onChange={(e) => resetPage(setSort)(e.target.value)} aria-label="Sort jobs">
                <option value="match">Best match</option>
                <option value="deadline">Deadline</option>
                <option value="new">Newest</option>
              </select>
            </label>
          </div>
          <RecommendedJobs />
          <div className="stack" style={{ marginTop: 14 }}>
            {message && <Notice kind="error">{message}</Notice>}
            {jobs.error && !data && <ErrorState message={jobs.error} onRetry={jobs.reload} />}
            {jobs.loading && !data && <Card><Loading text="Loading jobs…" /></Card>}
            {data && data.jobs.length === 0 && (
              <Card>
                <EmptyState
                  icon={LuBriefcase}
                  title={hasFilters ? "No jobs match your search" : "No jobs have been published yet"}
                  text={hasFilters ? "Try a different word, or remove some filters." : "New jobs appear here as soon as the WorkWay team publishes them."}
                  action={hasFilters ? <Button kind="secondary" onClick={() => { clear(); setQ(""); setLocation(""); setApplied({ q: "", location: "" }); setParams({}); }}>Clear search and filters</Button> : undefined}
                />
              </Card>
            )}
            {data?.jobs.map((job) => <JobCard key={job.id} job={job} onToggleSave={toggleSave} saving={busyId === job.id} />)}
            {data && data.total > 0 && <Pager showCount={false} page={page} pageSize={PAGE_SIZE} total={data.total} shown={data.jobs.length} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />}
          </div>
          {data && data.match_source === "PROFILE" && data.jobs.some((j) => j.match_percentage !== null) && (
            <p className="t-12 c-txt3" style={{ marginTop: 14 }}>Match is based on the skills in your profile. Upload your CV for a more accurate match.</p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
