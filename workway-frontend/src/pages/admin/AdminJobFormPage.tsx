// Screen 22 "Admin – Add Job" (also used to edit a job).
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuChevronRight, LuCircle, LuCircleCheck, LuLink, LuMapPin, LuPlus, LuSparkles, LuX } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { adminApi, categoriesApi, type AdminJobForm } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, ErrorState, Field, Input, Loading, Notice, Select, Textarea } from "../../components/ui";
import { useAsync } from "../../lib/hooks";

const EMPTY: AdminJobForm = {
  job_title: "", company_name: "", description: "", requirements: "", responsibilities: "", benefits: "", application_url: "",
  category_id: null, industry_id: null, employment_type: "", work_mode: "NOT_SPECIFIED", experience: "", location: "",
  salary_min: "", salary_max: "", deadline: "", education: "", source_name: "", skills: []
};

export default function AdminJobFormPage() {
  const { jobId } = useParams();
  const id = jobId ? Number(jobId) : null;
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<AdminJobForm>(EMPTY);
  const [skill, setSkill] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const tree = useAsync(() => categoriesApi.tree());
  const existing = useAsync(async () => (id ? adminApi.job(id) : null), [id]);

  useEffect(() => {
    if (!existing.data) { if (!id) setForm(EMPTY); return; }
    const job = existing.data as any;
    const next: any = { ...EMPTY };
    Object.keys(EMPTY).forEach((key) => { next[key] = job[key] ?? (EMPTY as any)[key]; });
    next.job_status = job.job_status;
    setForm(next);
  }, [existing.data, id]);

  const set = <K extends keyof AdminJobForm>(key: K, value: AdminJobForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key: keyof AdminJobForm) => ({
    value: String(form[key] ?? ""),
    onChange: (e: { target: { value: string } }) => set(key, e.target.value as never)
  });

  const addSkill = () => {
    const name = skill.trim();
    if (!name) return;
    if (!form.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) set("skills", [...form.skills, { name, importance: "REQUIRED" }]);
    setSkill("");
  };

  const suggest = async () => {
    setBusy("ai");
    setError([]);
    try {
      const res = await adminApi.suggest(form.description);
      const s = res.suggestions;
      // Suggestions only fill empty fields, so typed values are never overwritten.
      setForm((f) => {
        const next: any = { ...f };
        Object.entries(s).forEach(([key, value]) => {
          const current = next[key];
          const empty = current === "" || current === null || current === "NOT_SPECIFIED" || (Array.isArray(current) && !current.length);
          if (value !== null && value !== undefined && empty) next[key] = value;
        });
        return next;
      });
      setNote(res.source === "AI" ? "AI filled in the empty fields. Check them before publishing." : "Filled from keywords in the text (no AI key is set). Check the fields before publishing.");
    } catch (e) {
      setError([errorMessage(e)]);
    } finally {
      setBusy(null);
    }
  };

  const save = async (status: "DRAFT" | "PUBLISHED" | null) => {
    setBusy(status || "KEEP");
    setError([]);
    try {
      const { job_status, ...values } = form;
      const body: Record<string, unknown> = { ...values, ...(status ? { status } : {}) };
      if (id) await adminApi.updateJob(id, body);
      else await adminApi.createJob(body);
      toast.ok(status === "PUBLISHED" ? "Job published." : "Job saved.");
      navigate("/admin/jobs");
    } catch (e: any) {
      setError(e?.errors?.length ? e.errors : [errorMessage(e)]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(null);
    }
  };

  const published = form.job_status === "PUBLISHED";
  const today = new Date().toLocaleDateString("en-CA");
  const checks: [string, boolean][] = [
    ["Title, company and description are filled in", Boolean(form.job_title && form.company_name && form.description)],
    ["A category is chosen", Boolean(form.category_id)],
    ["Deadline is today or later", Boolean(form.deadline) && form.deadline >= today],
    ["Original application link is added", /^https?:\/\//i.test(form.application_url)],
    ["Required skills are listed (used for matching)", form.skills.length > 0]
  ];

  return (
    <AppShell title="Jobs" admin>
      <div className="breadcrumb"><Link to="/admin/jobs">Jobs</Link><LuChevronRight /><b>{id ? "Edit job" : "Add job"}</b></div>
      <PageHeader title={id ? "Edit job" : "Add a job"} sub="Paste the job post, let AI fill in the details, then check and publish." />
      {error.length > 0 && <div style={{ marginBottom: 16 }}><Notice kind="error">{error.join(" ")}</Notice></div>}
      {existing.error && <ErrorState message={existing.error} onRetry={existing.reload} />}
      {id && existing.loading && !existing.data ? <Loading /> : (
        <div className="split side-380">
          <Card className="addjob">
            <div className="addjob-step"><span>1</span>Paste the job description</div>
            <Textarea rows={6} style={{ minHeight: 130 }} placeholder="Paste the full job post here…" aria-label="Job description" maxLength={10000} {...text("description")} />
            <div className="row gap-16 wrap" style={{ marginTop: 14 }}>
              <Button icon={LuSparkles} onClick={suggest} loading={busy === "ai"} disabled={form.description.trim().length < 40}>Fill in with AI</Button>
              <span className="t-12 c-txt3">{note || "Suggests the category and required skills. You confirm them."}</span>
            </div>
            <hr className="hr" style={{ margin: "22px -24px" }} />
            <div className="addjob-step"><span>2</span>Check the details</div>
            <div className="addjob-grid">
              <Field label="Job title" required><Input placeholder="e.g. Staff Nurse" maxLength={190} {...text("job_title")} /></Field>
              <Field label="Company" required><Input placeholder="e.g. organisation name" maxLength={190} {...text("company_name")} /></Field>
              <Field label="Category">
                <Select value={form.category_id ? String(form.category_id) : ""} onChange={(e) => set("category_id", e.target.value ? Number(e.target.value) : null)} placeholder="Select category">
                  {tree.data?.categories.map((c) => (
                    <optgroup key={c.id} label={c.name}>
                      <option value={c.id}>{c.name} (general)</option>
                      {c.children.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label="Industry">
                <Select value={form.industry_id ? String(form.industry_id) : ""} onChange={(e) => set("industry_id", e.target.value ? Number(e.target.value) : null)} placeholder="Select industry">
                  {tree.data?.industries.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </Select>
              </Field>
            </div>
            <div className="addjob-grid three">
              <Field label="Employment type">
                <Select placeholder="Select" {...text("employment_type")}>{["Full-time", "Part-time", "Internship", "Contract", "Freelance", "Temporary"].map((x) => <option key={x}>{x}</option>)}</Select>
              </Field>
              <Field label="Work mode">
                <Select value={form.work_mode === "NOT_SPECIFIED" ? "" : form.work_mode} onChange={(e) => set("work_mode", e.target.value || "NOT_SPECIFIED")} placeholder="Select">
                  <option value="ONSITE">On-site</option><option value="REMOTE">Remote</option><option value="HYBRID">Hybrid</option><option value="FIELD">Field</option>
                </Select>
              </Field>
              <Field label="Experience level">
                <Select placeholder="Select" {...text("experience")}><option value="fresher">Fresher</option><option value="1-2">1–2 years</option><option value="3+">3+ years</option></Select>
              </Field>
            </div>
            <div className="addjob-grid">
              <Field label="Location"><Input icon={LuMapPin} placeholder="e.g. Banani, Dhaka" maxLength={255} {...text("location")} /></Field>
              <Field label="Monthly salary (BDT)">
                <div className="row gap-8">
                  <Input type="number" min={0} placeholder="Min" aria-label="Minimum salary" {...text("salary_min")} />
                  <Input type="number" min={0} placeholder="Max" aria-label="Maximum salary" {...text("salary_max")} />
                </div>
              </Field>
              <Field label="Deadline" required><Input type="date" {...text("deadline")} /></Field>
              <Field label="Education"><Input placeholder="e.g. Bachelor degree in a related subject" maxLength={190} {...text("education")} /></Field>
              <Field label="Original application URL" required><Input icon={LuLink} type="url" placeholder="https://" maxLength={900} {...text("application_url")} /></Field>
              <Field label="Source name"><Input placeholder="e.g. company careers page" maxLength={190} {...text("source_name")} /></Field>
            </div>
            <Field label="Requirements (one per line)"><Textarea rows={3} maxLength={6000} {...text("requirements")} /></Field>
            <Field label="Responsibilities (one per line)"><Textarea rows={3} maxLength={6000} {...text("responsibilities")} /></Field>
            <Field label="Benefits (one per line)"><Textarea rows={2} maxLength={4000} {...text("benefits")} /></Field>
            <Field label="Skills">
              <div className="row gap-8">
                <div className="grow"><Input placeholder="Type a skill, e.g. Patient Care" value={skill} maxLength={120} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} /></div>
                <Button kind="secondary" icon={LuPlus} onClick={addSkill}>Add</Button>
              </div>
              <div className="skill-rows" style={{ marginTop: 8 }}>
                {form.skills.map((s, i) => (
                  <div key={s.name} className="row gap-10">
                    <span className="grow t-14 c-txt">{s.name}</span>
                    <Select small aria-label={`Importance of ${s.name}`} style={{ width: 140 }} value={s.importance} onChange={(e) => set("skills", form.skills.map((x, j) => (j === i ? { ...x, importance: e.target.value } : x)))}>
                      <option value="REQUIRED">Required</option><option value="PREFERRED">Preferred</option><option value="OPTIONAL">Optional</option>
                    </Select>
                    <button type="button" className="icon-btn" aria-label={`Remove ${s.name}`} onClick={() => set("skills", form.skills.filter((_, j) => j !== i))}><LuX /></button>
                  </div>
                ))}
              </div>
            </Field>
            <div className="addjob-foot">
              <Button kind="secondary" onClick={() => navigate("/admin/jobs")}>Cancel</Button>
              <span style={{ marginLeft: "auto" }} />
              {published ? (
                <Button loading={busy === "KEEP"} onClick={() => save(null)}>Save changes</Button>
              ) : (
                <>
                  <Button kind="secondary" loading={busy === "DRAFT"} onClick={() => save("DRAFT")}>Save as draft</Button>
                  <Button loading={busy === "PUBLISHED"} onClick={() => save("PUBLISHED")}>Publish job</Button>
                </>
              )}
            </div>
          </Card>
          <div className="stack">
            <Card className="card-pad">
              <h2 className="card-title">Before publishing</h2>
              {checks.map(([label, ok]) => (
                <p key={label} className="row gap-8 t-13 c-txt2" style={{ marginTop: 14 }}>
                  {ok ? <LuCircleCheck style={{ width: 16, height: 16, color: "var(--k-green)", flex: "none" }} /> : <LuCircle style={{ width: 16, height: 16, flex: "none" }} />}{label}
                </p>
              ))}
              <p className="t-12 c-txt3" style={{ marginTop: 14 }}>Only published jobs are shown to users.</p>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
