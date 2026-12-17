// Screen 09 "Job Details": GET /api/jobs/:id with the user's match, skills and tips.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuBookmark, LuBriefcase, LuCheck, LuChevronRight, LuClock, LuExternalLink, LuFileText, LuPlus } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { jobsApi, savedJobsApi } from "../../api/services";
import { AppShell } from "../../components/layout/Shells";
import { Button, Card, CardHead, EmptyState, ErrorState, Loading, Notice, Tag } from "../../components/ui";
import { daysPhrase, formatDate, formatDayMonth, postedPhrase } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { notifyChanged } from "../../lib/unread";
import ApplicationModal from "../applications/ApplicationModal";
import { JobLogo, SkillChip } from "./jobParts";

function MatchRing({ value }: { value: number | null }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const shown = value ?? 0;
  return (
    <svg className="match-ring" width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={value === null ? "No match score" : `${value} percent match`}>
      <circle cx="48" cy="48" r={radius} fill="none" stroke="var(--gray-bg)" strokeWidth="9" />
      {value !== null && (
        <circle
          cx="48" cy="48" r={radius} fill="none" stroke="var(--pri)" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(shown / 100) * circumference} ${circumference}`} transform="rotate(-90 48 48)"
        />
      )}
      <text x="48" y="54" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--txt)">{value === null ? "—" : `${value}%`}</text>
    </svg>
  );
}

export default function JobDetailsPage() {
  const { jobId } = useParams();
  const id = Number(jobId);
  const navigate = useNavigate();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const details = useAsync(() => jobsApi.details(id), [id]);

  const data = details.data;
  const job = data?.job;
  const match = data?.match;
  const notFound = details.error && /not available|Invalid/i.test(details.error);

  const toggleSave = async () => {
    if (!job) return;
    setSaving(true);
    setMessage(null);
    try {
      if (job.is_saved) await savedJobsApi.remove(job.id);
      else await savedJobsApi.save(job.id);
      details.setData((d) => d && { ...d, job: { ...d.job, is_saved: !job.is_saved } });
      notifyChanged();
    } catch (error) {
      setMessage({ kind: "error", text: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const deadlineLine = job?.deadline_at
    ? job.is_expired
      ? `Deadline passed: ${formatDayMonth(job.deadline_at)}`
      : `Deadline: ${formatDayMonth(job.deadline_at)} (${job.days_left === 0 ? "today" : `${job.days_left} day${job.days_left === 1 ? "" : "s"} left`})`
    : "No deadline listed";

  const requiredSkills = job?.skills.filter((s) => s.importance !== "OPTIONAL") || [];
  const location = job?.location ? ` · ${job.location}` : "";

  return (
    <AppShell title="Job Details">
      <div className="breadcrumb"><Link to="/jobs">Find Jobs</Link><LuChevronRight /><b>{job ? job.job_title : "Job details"}</b></div>

      {details.loading && !data && <Card><Loading text="Loading job…" /></Card>}
      {notFound && (
        <Card><EmptyState icon={LuBriefcase} title="This job isn't available" text="It may have been removed or isn't published any more." action={<Button kind="secondary" onClick={() => navigate("/jobs")}>Back to Find Jobs</Button>} /></Card>
      )}
      {details.error && !notFound && !data && <ErrorState message={details.error} onRetry={details.reload} />}

      {job && match && (
        <>
          {message && <div style={{ marginBottom: 12 }}><Notice kind={message.kind}>{message.text}</Notice></div>}
          <Card className="job-head">
            <JobLogo category={job.category} />
            <div className="grow">
              <h1 className="job-detail-title">{job.job_title}</h1>
              <div className="job-sub">{job.company_name}{location}{job.posted_days_ago !== null ? ` · ${postedPhrase(job.posted_days_ago)}` : ""}</div>
              <div className="job-tags">
                {job.employment_types.map((t) => <Tag key={t}>{t}</Tag>)}
                {job.work_mode_label && <Tag>{job.work_mode_label}</Tag>}
                {job.experience && <Tag>{job.experience.split(/[\s(]/)[0] === "Fresher" ? "Fresher" : job.experience}</Tag>}
                {job.salary && <Tag>{job.salary}</Tag>}
              </div>
              <div className="t-12 c-mute" style={{ marginTop: 10 }}>Added {formatDate(job.added_at)}</div>
            </div>
            <div className="job-head-actions">
              <div className="row gap-10">
                <Button kind="secondary" icon={LuBookmark} onClick={toggleSave} loading={saving} aria-pressed={job.is_saved}>{job.is_saved ? "Saved" : "Save"}</Button>
                <Button kind="secondary" icon={LuFileText} onClick={() => navigate(`/cv-assistant?job=${job.id}`)}>Get CV suggestions</Button>
                {job.application_url && !job.is_expired
                  ? <a className="btn btn-primary" href={job.application_url} target="_blank" rel="noopener noreferrer"><LuExternalLink />Apply on company site</a>
                  : <Button icon={LuExternalLink} disabled title={job.is_expired ? "The deadline has passed" : "No application link was added for this job"}>Apply on company site</Button>}
              </div>
              <div className={`job-deadline${job.is_expired || (job.days_left !== null && job.days_left <= 3) ? " urgent" : ""}`}><LuClock />{deadlineLine}</div>
            </div>
          </Card>

          <div className="split" style={{ marginTop: 16 }}>
            <Card className="card-pad job-body">
              <section>
                <h2 className="card-title">About the role</h2>
                <p className="job-text">{job.description}</p>
              </section>
              {job.responsibilities.length > 0 && (
                <section><h2 className="card-title">Responsibilities</h2><ul className="job-list">{job.responsibilities.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
              )}
              {job.requirements.length > 0 && (
                <section><h2 className="card-title">Requirements</h2><ul className="job-list">{job.requirements.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
              )}
              {job.benefits.length > 0 && (
                <section><h2 className="card-title">Benefits</h2><ul className="job-list">{job.benefits.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
              )}
              {requiredSkills.length > 0 && (
                <section>
                  <h2 className="card-title">Required skills</h2>
                  <div className="chips" style={{ marginTop: 10 }}>{requiredSkills.map((s) => <Tag key={s.skill_id} large>{s.name}</Tag>)}</div>
                </section>
              )}
              <hr className="hr" style={{ margin: "4px 0 22px" }} />
              <section>
                <h2 className="card-title">How to apply</h2>
                <p className="job-text">
                  {job.is_expired
                    ? `The deadline for this job has passed, so applications are closed.`
                    : `Apply on ${job.company_name}'s site using the button above. After you apply, add it to your tracker so you can follow its status and interview date.`}
                </p>
                {job.application_id
                  ? <p className="row gap-6 t-13 c-pri w-600" style={{ marginTop: 14 }}><LuCheck />Already in your tracker · <Link to="/applications">Open My Applications</Link></p>
                  : <Button kind="secondary" icon={LuPlus} style={{ marginTop: 16 }} onClick={() => setAdding(true)}>I've applied – add to tracker</Button>}
              </section>
            </Card>

            <div className="stack">
              <Card className="card-pad">
                <CardHead title="Your match" sub={match.source === "CV" ? "Based on your CV" : "Based on your profile skills"} />
                <div className="row gap-16" style={{ marginTop: 16 }}>
                  <MatchRing value={match.match_percentage} />
                  <div>
                    <b className="t-16 c-txt">{match.label || "No score yet"}</b>
                    <div className="t-13 c-txt3" style={{ marginTop: 4 }}>
                      {match.required_skills_total > 0 ? `${match.required_skills_found} of ${match.required_skills_total} required skills` : match.note}
                    </div>
                  </div>
                </div>
                {match.matching_skills.length > 0 && (
                  <div className="match-block"><h3>Matching skills</h3><div className="chips">{match.matching_skills.map((s) => <SkillChip key={s.skill_id} skill={{ name: s.name, matched: true }} />)}</div></div>
                )}
                {match.missing_skills.length > 0 && (
                  <div className="match-block"><h3>Missing skills</h3><div className="chips">{match.missing_skills.map((s) => <SkillChip key={s.skill_id} skill={{ name: s.name, matched: false }} />)}</div></div>
                )}
                {match.tips.length > 0 && (
                  <div className="match-block">
                    <h3>How to improve</h3>
                    <ul className="tip-list">{match.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                    {match.missing_skills.length > 0 && <Link to="/learning" className="t-13 w-600">Open your learning roadmap</Link>}
                  </div>
                )}
              </Card>
              <Card className="card-pad">
                <h2 className="card-title">Job information</h2>
                <dl className="kv" style={{ marginTop: 16, gap: 10 }}>
                  {[
                    ["Category", job.category], ["Industry", job.industry], ["Employment type", job.employment_types.join(", ")],
                    ["Work mode", job.work_mode_label], ["Experience", job.experience], ["Education", job.education],
                    ["Deadline", job.deadline_at ? `${formatDate(job.deadline_at)}${job.is_expired ? "" : job.days_left !== null ? ` (${daysPhrase(job.days_left)})` : ""}` : null]
                  ].map(([k, v]) => <div key={k as string}><dt>{k}</dt><dd className={v ? undefined : "c-mute"}>{v || "—"}</dd></div>)}
                </dl>
              </Card>
            </div>
          </div>

          {adding && (
            <ApplicationModal
              prefill={{ job_id: job.id, job_title: job.job_title, company_name: job.company_name, application_url: job.application_url }}
              onClose={() => setAdding(false)}
              onSaved={(application, text) => {
                setAdding(false);
                details.setData((d) => d && { ...d, job: { ...d.job, application_id: application.id, application_status: application.status } });
                setMessage({ kind: "ok", text });
                notifyChanged();
              }}
            />
          )}
        </>
      )}
    </AppShell>
  );
}

