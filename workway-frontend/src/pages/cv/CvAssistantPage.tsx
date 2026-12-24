// Screen 13 "CV Assistant": general feedback and comparison with one job.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LuBriefcase, LuCheck, LuCircleAlert, LuCopy, LuEye, LuFileText, LuInfo, LuPlus, LuRefreshCw, LuSparkles, LuTarget, LuUpload } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { cvApi, profileApi, type CvAnalysis, type CvComparison, type CvMeta, type JobOption } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, Chip, EmptyState, ErrorState, Field, Loading, LogoTile, Notice, Overlay, Pill, Select } from "../../components/ui";
import { fileSize, formatChecked, formatDate } from "../../lib/format";
import { openBlob, useAsync } from "../../lib/hooks";
import { CvForm } from "../profile/parts";

function CopyLink({ text }: { text: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className="link-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.ok("Copied to clipboard.");
        } catch {
          toast.error("Couldn't copy. Select the text and copy it yourself.");
        }
      }}
    >
      <span className="sr-only"><LuCopy /></span>Copy
    </button>
  );
}

function CardIconHead({ icon: Icon, tone, title, sub }: { icon: any; tone: string; title: string; sub: string }) {
  return (
    <div className="cv-card-head">
      <span className={`icon-tile k-${tone}`}><Icon /></span>
      <div>
        <h2 className="card-title">{title}</h2>
        <p className="t-12 c-txt3">{sub}</p>
      </div>
    </div>
  );
}

function GeneralFeedback({ analysis }: { analysis: CvAnalysis }) {
  return (
    <div className="cv-body">
      {analysis.ai_message && <Notice kind="warn" compact>{analysis.ai_message}</Notice>}
      {analysis.note && <Notice kind="info" compact>{analysis.note}</Notice>}

      <h3 className="cv-h">Missing information</h3>
      {analysis.missing_information.length ? (
        <ul className="cv-list">
          {analysis.missing_information.map((m) => <li key={m}><LuCircleAlert className="c-amber" />{m}</li>)}
        </ul>
      ) : (
        <p className="cv-ok"><LuCheck />Nothing important is missing.</p>
      )}

      <h3 className="cv-h">Weak sections</h3>
      {analysis.weak_sections.length ? (
        <div className="cv-weak">
          {analysis.weak_sections.map((w, i) => (
            <div key={i} className="row gap-12"><Pill tone="amber" style={{ minWidth: 78 }}>{w.section}</Pill><span className="t-13 c-txt2">{w.reason}</span></div>
          ))}
        </div>
      ) : (
        <p className="cv-ok"><LuCheck />No weak sections found.</p>
      )}

      {analysis.better_wording.length > 0 && (
        <>
          <h3 className="cv-h">Better wording</h3>
          {analysis.better_wording.map((w, i) => (
            <div key={i} className="cv-wording">
              <div className="before"><small>BEFORE</small><p>{w.before}</p></div>
              <div className="after"><small>AFTER</small><p>{w.after}</p></div>
            </div>
          ))}
        </>
      )}

      <div className="row-between cv-h"><h3>Suggested summary</h3><CopyLink text={analysis.suggested_summary} /></div>
      <div className="cv-quote">{analysis.suggested_summary}</div>

      <h3 className="cv-h">Skills you could add</h3>
      {analysis.skills_to_add.length ? (
        <div className="chips">{analysis.skills_to_add.map((s) => <Chip key={s} tone="k-purple" icon={LuPlus}>{s}</Chip>)}</div>
      ) : (
        <p className="t-13 c-txt3">Choose a career goal in your profile to get skill suggestions.</p>
      )}
    </div>
  );
}

function JobComparison({ comparison }: { comparison: CvComparison }) {
  const m = comparison.match_percentage;
  return (
    <div className="cv-body">
      <div className="cv-match">
        <div>
          <b>Your match</b>
          <small>
            {comparison.required_skills_total
              ? `${comparison.required_skills_found} of ${comparison.required_skills_total} required skills found in your ${comparison.source === "CV" ? "CV" : "profile"}`
              : "This job has no listed skills yet"}
          </small>
        </div>
        <span className="cv-match-pill">{m === null ? "—" : `${m}%`}</span>
      </div>
      {comparison.ai_message && <Notice kind="warn" compact>{comparison.ai_message}</Notice>}
      {comparison.note && <Notice kind="info" compact>{comparison.note}</Notice>}

      <h3 className="cv-h">Matching skills</h3>
      {comparison.matching_skills.length ? (
        <div className="chips">{comparison.matching_skills.map((s) => <Chip key={s.skill_id} tone="k-green" icon={LuCheck}>{s.name}</Chip>)}</div>
      ) : <p className="t-13 c-txt3">None of the listed skills were found yet.</p>}

      <h3 className="cv-h">Missing skills</h3>
      {comparison.missing_skills.length ? (
        <div className="chips">{comparison.missing_skills.map((s) => <Chip key={s.skill_id} tone="k-amber" icon={LuPlus}>{s.name}</Chip>)}</div>
      ) : <p className="cv-ok"><LuCheck />You have every listed skill.</p>}

      {!!(comparison.other_matching?.length || comparison.other_missing?.length) && (
        <>
          <h3 className="cv-h">Other job requirements</h3>
          <div className="chips">
            {comparison.other_matching?.map((r) => <Chip key={r} tone="k-green" icon={LuCheck}>{r}</Chip>)}
            {comparison.other_missing?.map((r) => <Chip key={r} tone="k-amber" icon={LuPlus}>{r}</Chip>)}
          </div>
        </>
      )}

      <h3 className="cv-h">Recommended changes</h3>
      <ol className="cv-steps">
        {comparison.recommended_changes.map((c, i) => <li key={i}><span>{i + 1}</span>{c}</li>)}
      </ol>

      <div className="row-between cv-h"><h3>Summary for this job</h3><CopyLink text={comparison.tailored_summary} /></div>
      <div className="cv-quote">{comparison.tailored_summary}</div>
      <p className="t-12 c-txt3" style={{ marginTop: 10 }}>{comparison.engine === "AI" ? "Compared by AI." : "Compared with WorkWay's built-in rules."}</p>
    </div>
  );
}

export default function CvAssistantPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const overview = useAsync(() => cvApi.overview());
  const jobs = useAsync(() => cvApi.jobs());
  const [analysis, setAnalysis] = useState<CvAnalysis | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string>(params.get("job") || "");
  const [comparison, setComparison] = useState<CvComparison | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState(false);

  useEffect(() => {
    if (overview.data) setAnalysis(overview.data.analysis);
  }, [overview.data]);

  // Load the saved comparison for the chosen job, or run one if there is none.
  useEffect(() => {
    if (!jobId) { setComparison(null); return; }
    let cancelled = false;
    (async () => {
      setComparing(true);
      setCompareError(null);
      try {
        const saved = await cvApi.savedComparison(Number(jobId));
        const result = saved || (await cvApi.compare(Number(jobId)));
        if (!cancelled) setComparison(result);
      } catch (e) {
        if (!cancelled) setCompareError(errorMessage(e));
      } finally {
        if (!cancelled) setComparing(false);
      }
    })();
    return () => { cancelled = true; };
  }, [jobId]);

  const checkAgain = async () => {
    setChecking(true);
    setCheckError(null);
    try {
      setAnalysis(await cvApi.analyze());
      overview.reload();
      if (jobId) setComparison(await cvApi.compare(Number(jobId)));
    } catch (e) {
      setCheckError(errorMessage(e));
    } finally {
      setChecking(false);
    }
  };

  const view = async () => {
    setViewing(true);
    try {
      openBlob(await profileApi.cvFile());
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setViewing(false);
    }
  };

  const cv: CvMeta | null = overview.data?.cv || null;

  return (
    <AppShell title="CV Assistant">
      <PageHeader title="CV Assistant" sub="AI feedback on your CV — in general, and for a specific job." />

      {overview.error && <ErrorState message={overview.error} onRetry={overview.reload} />}
      {overview.loading && !overview.data ? <Loading /> : overview.data && (
        <>
          <Card className="cv-file">
            <LogoTile icon={LuFileText} tone="rose" size={40} />
            <div className="grow">
              {cv ? (
                <>
                  <div className="t-14 w-600 c-txt ellipsis">{cv.file_name}</div>
                  <div className="t-12 c-txt3">
                    Uploaded {formatDate(cv.uploaded_at)}  ·  {fileSize(cv.file_size)}
                    {analysis && <>  ·  Last checked {formatChecked(analysis.checked_at)}</>}
                  </div>
                </>
              ) : (
                <>
                  <div className="t-14 w-600 c-txt">No CV uploaded</div>
                  <div className="t-12 c-txt3">We use your profile information until you upload a PDF CV.</div>
                </>
              )}
            </div>
            <div className="row gap-10">
              {cv && <Button kind="secondary" icon={LuEye} onClick={view} loading={viewing}>View</Button>}
              <Button kind="secondary" icon={LuUpload} onClick={() => setUploadOpen(true)}>{cv ? "Replace" : "Upload CV"}</Button>
              <Button icon={LuRefreshCw} onClick={checkAgain} loading={checking}>{analysis ? "Check again" : "Check my CV"}</Button>
            </div>
          </Card>

          {overview.data.is_outdated && (
            <div style={{ marginTop: 16 }}><Notice kind="warn" compact>Your CV changed after the last check. Click <b>Check again</b> to update the feedback.</Notice></div>
          )}

          <div className="cv-grid">
            <Card className="cv-col">
              <CardIconHead icon={LuSparkles} tone="purple" title="General feedback" sub="How to make your CV stronger overall" />
              {checkError && <div className="cv-body"><Notice kind="error" compact>{checkError}</Notice></div>}
              {checking && !analysis ? <Loading text="Checking your CV…" /> : analysis ? (
                <GeneralFeedback analysis={analysis} />
              ) : (
                <EmptyState icon={LuSparkles} title="Your CV hasn't been checked yet" text="Click Check my CV to get feedback. It takes a few seconds." action={<Button icon={LuRefreshCw} onClick={checkAgain} loading={checking}>Check my CV</Button>} />
              )}
              {analysis && (
                <p className="cv-foot"><LuInfo />{analysis.engine === "AI" ? "Written with AI from your " : "Checked with WorkWay's built-in rules from your "}{analysis.source === "CV" ? "CV" : "profile"}.</p>
              )}
            </Card>

            <Card className="cv-col">
              <CardIconHead icon={LuTarget} tone="blue" title="Compare with a job" sub="Tailor your CV for one job" />
              <div className="cv-body" style={{ paddingBottom: 0 }}>
                <Field label="Job" htmlFor="job">
                  <Select
                    id="job"
                    icon={LuBriefcase}
                    value={jobId}
                    onChange={(e) => {
                      setJobId(e.target.value);
                      setParams(e.target.value ? { job: e.target.value } : {});
                    }}
                    placeholder={jobs.loading ? "Loading jobs…" : jobs.data?.length ? "Choose a job" : "No open jobs yet"}
                    disabled={!jobs.data?.length}
                  >
                    {(jobs.data || []).map((j: JobOption) => <option key={j.id} value={j.id}>{j.job_title} — {j.company_name}</option>)}
                  </Select>
                </Field>
              </div>
              {compareError && <div className="cv-body"><Notice kind="error" compact>{compareError}</Notice></div>}
              {comparing ? <Loading text="Comparing…" /> : comparison ? (
                <JobComparison comparison={comparison} />
              ) : (
                <EmptyState icon={LuTarget} title="Pick a job to compare" text={jobs.data?.length ? "We'll show which required skills you have and what to change in your CV." : "Jobs appear here once an admin publishes them."} />
              )}
              <p className="cv-foot"><LuInfo />No CV uploaded? We use your profile information instead.</p>
            </Card>
          </div>
        </>
      )}

      {uploadOpen && (
        <Overlay onClose={() => setUploadOpen(false)} width={620}>
            <CvForm
              hasCv={!!cv}
              onCancel={() => setUploadOpen(false)}
              onSaved={async (message) => {
                setUploadOpen(false);
                toast.ok(message);
                await overview.reload();
              }}
            />
        </Overlay>
      )}
    </AppShell>
  );
}
