// Screens 14 Choose Career, 15 Learning Roadmap and 16 Unit Quiz.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  LuArrowLeft, LuChartBar, LuCheck, LuCircle, LuCircleCheck, LuCircleHelp, LuCircleX, LuExternalLink, LuLock, LuPlus, LuRefreshCw,
  LuRoute, LuSearch, LuSkipForward, LuSparkles, LuTrophy
} from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { learningApi, type LearningCareer, type Quiz, type QuizResult, type Roadmap, type RoadmapUnit, type SkillGap } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, CardHead, Chip, EmptyState, ErrorState, Input, Loading, LogoTile, Notice, Pill, Progress, cx } from "../../components/ui";
import { useAsync } from "../../lib/hooks";
import { RESOURCE_TONE, careerIcon } from "../../lib/visuals";

// ============================== 14 Choose career ==============================
function SkillGapChips({ gap, split }: { gap: SkillGap; split?: boolean }) {
  return (
    <div className={split ? "gap-split" : "gap-stack"}>
      <div>
        <h3 className="cv-h" style={{ marginTop: 0 }}>Skills you have</h3>
        {gap.skills_you_have.length ? (
          <div className="chips">{gap.skills_you_have.map((s) => <Chip key={s.skill_id} tone="k-green" icon={LuCheck}>{s.name}</Chip>)}</div>
        ) : <p className="t-13 c-txt3">None yet — add skills in your profile or upload a CV.</p>}
      </div>
      <div>
        <h3 className="cv-h" style={{ marginTop: split ? 0 : 18 }}>Skills to learn</h3>
        {gap.skills_to_learn.length ? (
          <div className="chips">{gap.skills_to_learn.map((s) => <Chip key={s.skill_id} tone="s-warn" icon={LuPlus}>{s.name}</Chip>)}</div>
        ) : <p className="t-13 c-green">You already have every skill for this career.</p>}
      </div>
    </div>
  );
}

export function ChooseCareerPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState("");
  const careers = useAsync(() => learningApi.careers());
  const [selected, setSelected] = useState<number | null>(params.get("career") ? Number(params.get("career")) : null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof learningApi.preview>> | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // preselect: current roadmap, then career goal, then the first career
  useEffect(() => {
    if (!careers.data || selected) return;
    const c = careers.data.find((x) => x.is_current_roadmap) || careers.data.find((x) => x.is_career_goal) || careers.data[0];
    if (c) setSelected(c.id);
  }, [careers.data, selected]);

  useEffect(() => {
    if (!selected) return;
    setPreview(null);
    setPreviewError(null);
    learningApi.preview(selected).then(setPreview).catch((e) => setPreviewError(errorMessage(e)));
  }, [selected]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (careers.data || []).filter((c) => !term || c.title.toLowerCase().includes(term) || (c.description || "").toLowerCase().includes(term) || (c.category || "").toLowerCase().includes(term));
  }, [careers.data, q]);

  const generate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await learningApi.generate(selected);
      navigate("/learning");
    } catch (e) {
      setPreviewError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const gap = preview?.skill_gap;
  const hasRoadmap = careers.data?.some((c) => c.is_current_roadmap);

  return (
    <AppShell title="Learning Roadmap">
      <PageHeader title="Choose your target career" sub="Pick the role you're aiming for. We'll compare it with your skills and build a roadmap." />
      <div style={{ width: 420, marginTop: 12 }}>
        <Input icon={LuSearch} placeholder="Search a role or field, e.g. Teacher or Healthcare" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search careers" />
      </div>

      {careers.error && <div style={{ marginTop: 20 }}><ErrorState message={careers.error} onRetry={careers.reload} /></div>}
      {careers.loading && !careers.data ? <Loading /> : (
        <>
          <div className="role-grid">
            {shown.map((c: LearningCareer) => {
              const Icon = careerIcon(c.slug);
              const active = c.id === selected;
              return (
                <button key={c.id} type="button" className={cx("role-card", active && "active")} onClick={() => setSelected(c.id)} aria-pressed={active}>
                  <span className="role-icon"><Icon /></span>
                  {active && <LuCircleCheck className="role-check" />}
                  <b>{c.title}</b>
                  {c.category && <span className="t-12 c-txt3">{c.category}</span>}
                  <small>{c.description}</small>
                  {!c.has_roadmap_content && <span className="role-soon">Units coming soon</span>}
                </button>
              );
            })}
            {shown.length === 0 && <div className="t-13 c-txt3" style={{ gridColumn: "1 / -1" }}>{careers.data?.length ? "No careers match your search." : "No careers have been added yet. An admin adds them in Learning Content."}</div>}
          </div>

          {selected && (
            <Card className="career-preview">
              {previewError && <Notice kind="error" compact>{previewError}</Notice>}
              {!preview && !previewError ? <Loading /> : preview && gap && (
                <>
                  <CardHead title={`${preview.career.title} — what you'll need`} sub="Compared with the skills in your profile and CV" />
                  <div style={{ marginTop: 22 }}><SkillGapChips gap={gap} split /></div>
                  <hr className="hr" />
                  <div className="row gap-16">
                    <span className="t-13 w-600 c-txt" style={{ width: 104 }}>Skill coverage</span>
                    <Progress value={gap.required_skills_total ? (gap.required_skills_have / gap.required_skills_total) * 100 : 0} h8 style={{ width: 400 }} />
                    <span className="t-13 w-500 c-txt2">{gap.required_skills_have} of {gap.required_skills_total} required skills</span>
                  </div>
                  <p className="t-14 c-txt2" style={{ marginTop: 26 }}>Your roadmap will have learning units for the skills you're missing. Each unit has resources and a short quiz.</p>
                  <p className="t-14 c-txt2" style={{ marginTop: 4 }}>Skills you already have are skipped. Pass a unit's quiz to unlock the next one.</p>
                  {!preview.can_generate && <div style={{ marginTop: 16 }}><Notice kind="info" compact>Learning units for this career are not ready yet. Pick another career or check back later.</Notice></div>}
                  <div className="preview-actions">
                    <Button kind="secondary" onClick={() => navigate(hasRoadmap ? "/learning" : "/dashboard")}>Cancel</Button>
                    <Button icon={LuSparkles} onClick={generate} loading={busy} disabled={!preview.can_generate}>Generate my roadmap</Button>
                  </div>
                </>
              )}
            </Card>
          )}
        </>
      )}
    </AppShell>
  );
}

// ============================== 15 Learning roadmap ==============================
const STATUS_PILL: Record<RoadmapUnit["status"], string> = { SKIPPED: "slate", PASSED: "green", IN_PROGRESS: "teal", AVAILABLE: "teal", LOCKED: "slate" };

function UnitRow({ unit, last, onToggle, busyId }: { unit: RoadmapUnit; last: boolean; onToggle: (resourceId: number, done: boolean) => void; busyId: number | null }) {
  const navigate = useNavigate();
  const current = unit.status === "IN_PROGRESS" || unit.status === "AVAILABLE";
  const [open, setOpen] = useState(current);
  useEffect(() => setOpen(current), [current]);
  const done = unit.status === "PASSED" || unit.status === "SKIPPED";
  const expandable = unit.status !== "LOCKED";

  return (
    <li className={cx("unit", `is-${unit.status.toLowerCase()}`)}>
      {!last && <span className={cx("unit-line", done && "done")} />}
      <span className="unit-dot">
        {unit.status === "PASSED" ? <LuCheck /> : unit.status === "SKIPPED" ? <LuSkipForward /> : unit.status === "LOCKED" ? <LuLock /> : <i />}
      </span>
      <div className="grow">
        <button type="button" className="unit-head" onClick={() => expandable && setOpen((o) => !o)} disabled={!expandable} aria-expanded={open}>
          <span>
            <small>{unit.label}</small>
            <b>{unit.title}</b>
          </span>
          <Pill tone={STATUS_PILL[unit.status]}>{unit.status_text}</Pill>
        </button>
        {open && expandable && (
          <div className="unit-box">
            <div className="row-between">
              <span className="t-13 w-600 c-txt">Resources</span>
              <span className="t-12 c-txt3">{unit.resources_done} of {unit.resources_total} done</span>
            </div>
            <ul className="res-list">
              {unit.resources.map((r) => (
                <li key={r.id}>
                  <button type="button" className={cx("res-check", r.done && "done")} onClick={() => onToggle(r.id, !r.done)} disabled={busyId === r.id} aria-label={r.done ? `Mark "${r.title}" as not done` : `Mark "${r.title}" as done`}>
                    {r.done ? <LuCircleCheck /> : <LuCircle />}
                  </button>
                  <Pill tone={RESOURCE_TONE[r.type] || "slate"} h22 style={{ width: 64 }}>{r.type_label}</Pill>
                  <a href={r.url} target="_blank" rel="noreferrer" className="res-title">{r.title}</a>
                  <a href={r.url} target="_blank" rel="noreferrer" aria-label={`Open ${r.title}`} className="icon-btn"><LuExternalLink style={{ width: 16, height: 16 }} /></a>
                </li>
              ))}
              {unit.resources.length === 0 && <li className="t-13 c-txt3">No resources for this unit yet.</li>}
            </ul>
            {unit.quiz && (
              <div className="quiz-bar">
                <LuCircleHelp />
                <span className="grow">
                  Unit quiz · {unit.quiz.question_count} questions · pass mark {Math.round(unit.quiz.passing_percentage)}%
                  {unit.quiz.best_percentage !== null && <span className="c-txt3"> · best {Math.round(unit.quiz.best_percentage)}%</span>}
                </span>
                <Button onClick={() => navigate(`/learning/units/${unit.id}/quiz`)} style={{ height: 32, fontSize: 13, width: 104 }}>
                  {unit.status === "PASSED" ? "Retake" : "Take quiz"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function RoadmapPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const state = useAsync(() => learningApi.roadmap());
  const [busyId, setBusyId] = useState<number | null>(null);

  const data = state.data as (Roadmap & { roadmap: Roadmap["roadmap"] }) | { roadmap: null; suggested_career_id: number | null } | null;

  useEffect(() => {
    if (data && data.roadmap === null) {
      const s = (data as any).suggested_career_id;
      navigate(`/learning/choose${s ? `?career=${s}` : ""}`, { replace: true });
    }
  }, [data, navigate]);

  const toggle = async (resourceId: number, done: boolean) => {
    setBusyId(resourceId);
    try {
      await learningApi.setResourceDone(resourceId, done);
      await state.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  if (state.error) return <AppShell title="Learning Roadmap"><ErrorState message={state.error} onRetry={state.reload} /></AppShell>;
  if (!data || data.roadmap === null) return <AppShell title="Learning Roadmap"><Loading /></AppShell>;
  const r = data as Roadmap;
  const career = r.roadmap.career;

  return (
    <AppShell title="Learning Roadmap">
      <PageHeader
        title={`${career.title} roadmap`}
        sub="Units are picked for the skills you're missing. Pass each unit's quiz to unlock the next."
        actions={<Button kind="secondary" icon={LuRefreshCw} onClick={() => navigate(`/learning/choose?career=${career.id}`)}>Change career</Button>}
      />
      <Card className="overall">
        <span className="t-14 w-600 c-txt" style={{ width: 134 }}>Overall progress</span>
        <Progress value={r.progress.percentage} h8 style={{ flex: 1 }} />
        <span className="t-14 w-700 c-pri" style={{ width: 60, marginLeft: 20 }}>{r.progress.percentage}%</span>
        <span className="t-13 c-txt3">{r.progress.units_total ? `${r.progress.units_passed} of ${r.progress.units_total} units passed` : "All skills already covered"}</span>
      </Card>
      {r.roadmap.status === "COMPLETED" && <div style={{ marginTop: 16 }}><Notice kind="ok">Roadmap complete — you passed every unit. Great work!</Notice></div>}

      <div className="split" style={{ marginTop: 16 }}>
        <Card className="card-pad">
          <h2 className="card-title">Units</h2>
          <ul className="units">
            {r.units.map((u, i) => <UnitRow key={u.id} unit={u} last={i === r.units.length - 1} onToggle={toggle} busyId={busyId} />)}
          </ul>
          {r.units.length === 0 && <EmptyState icon={LuRoute} title="No units yet" text="This career has no published units." />}
        </Card>

        <div className="stack">
          <Card className="card-pad">
            <CardHead title="Skill gap" sub={`${career.title} vs. your profile`} />
            <div style={{ marginTop: 20 }}><SkillGapChips gap={r.skill_gap} /></div>
          </Card>
          <div className="mini-stats">
            <Card className="mini-stat">
              <span className="icon-tile k-green"><LuTrophy /></span>
              <b>{r.progress.units_passed} / {r.progress.units_total}</b>
              <small>Units passed</small>
            </Card>
            <Card className="mini-stat">
              <span className="icon-tile k-blue"><LuChartBar /></span>
              <b>{r.progress.quiz_average === null ? "—" : `${r.progress.quiz_average}%`}</b>
              <small>Quiz average</small>
            </Card>
          </div>
          <div className="how-box">
            <h3>How it works</h3>
            {["Skills you already have are skipped.", "Each unit has resources and one quiz.", "Pass the quiz to unlock the next unit.", "Your progress is saved automatically."].map((t) => (
              <p key={t}><LuCheck />{t}</p>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ============================== 16 Unit quiz ==============================
export function QuizPage() {
  const { unitId } = useParams();
  const navigate = useNavigate();
  const state = useAsync(() => learningApi.quiz(Number(unitId)), [unitId]);
  const quiz = state.data as Quiz | null;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const restart = () => {
    setResult(null);
    setAnswers({});
    setIndex(0);
    state.reload();
  };

  const submit = async () => {
    if (!quiz) return;
    const unanswered = quiz.questions.length - Object.keys(answers).length;
    if (unanswered > 0 && !window.confirm(`You haven't answered ${unanswered} question${unanswered > 1 ? "s" : ""}. Submit anyway?`)) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await learningApi.submitQuiz(quiz.unit.id, Object.entries(answers).map(([q, o]) => ({ question_id: Number(q), option_id: o })));
      setResult(res.result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (state.error) {
    return (
      <AppShell title="Learning Roadmap">
        <ErrorState message={state.error} />
        <Button kind="secondary" icon={LuArrowLeft} onClick={() => navigate("/learning")} style={{ marginTop: 16 }}>Back to roadmap</Button>
      </AppShell>
    );
  }
  if (!quiz) return <AppShell title="Learning Roadmap"><Loading /></AppShell>;

  const q = quiz.questions[index];
  const answered = Object.keys(answers).length;
  const isLast = index === quiz.questions.length - 1;
  const nextText = quiz.next_unit ? `Passing unlocks ${quiz.next_unit.label}.` : "This is the last unit in your roadmap.";

  return (
    <AppShell title="Learning Roadmap">
      <PageHeader title={`${quiz.unit.label} quiz: ${quiz.unit.title}`} sub={quiz.next_unit ? `Pass this quiz to unlock ${quiz.next_unit.label}.` : "Pass this quiz to finish your roadmap."} />
      <div className="split side-340">
        <Card className="quiz-main">
          {result ? (
            <div className="quiz-result">
              <span className={cx("result-icon", result.passed ? "pass" : "fail")}>{result.passed ? <LuTrophy /> : <LuCircleX />}</span>
              <h2>{result.passed ? "You passed!" : "Not quite yet"}</h2>
              <p className="t-14 c-txt2">
                You scored <b>{Math.round(result.percentage)}%</b> ({result.correct_count} of {result.question_count} correct). Pass mark: {Math.round(result.passing_percentage)}%.
              </p>
              {result.passed && result.unlocked_unit && <Notice kind="ok" compact>{result.unlocked_unit.label}: {result.unlocked_unit.title} is now unlocked.</Notice>}
              {result.roadmap_completed && <Notice kind="ok" compact>You finished the whole roadmap.</Notice>}
              {!result.passed && <Notice kind="warn" compact>Review the resources and try again — attempts are {quiz.max_attempts ? `limited to ${quiz.max_attempts}` : "unlimited"}.</Notice>}
              <ol className="result-list">
                {quiz.questions.map((qq) => {
                  const r = result.questions.find((x) => x.question_id === qq.id);
                  return (
                    <li key={qq.id} className={r?.is_correct ? "ok" : "bad"}>
                      {r?.is_correct ? <LuCircleCheck /> : <LuCircleX />}
                      <div>
                        <div className="t-13 c-txt">{qq.number}. {qq.text}</div>
                        {r?.explanation && <div className="t-12 c-txt3" style={{ marginTop: 2 }}>{r.explanation}</div>}
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="row gap-10" style={{ marginTop: 8 }}>
                <Button kind="secondary" icon={LuArrowLeft} onClick={() => navigate("/learning")}>Back to roadmap</Button>
                {!result.passed && <Button onClick={restart}>Try again</Button>}
              </div>
            </div>
          ) : (
            <>
              <div className="quiz-inner">
                <div className="t-13 w-600" style={{ color: "var(--pri-d)" }}>Question {index + 1} of {quiz.questions.length}</div>
                <Progress value={((index + 1) / quiz.questions.length) * 100} style={{ marginTop: 9 }} />
                <h2 className="quiz-q">{q.text}</h2>
                <div className="quiz-options" role="radiogroup" aria-label={q.text}>
                  {q.options.map((o, i) => {
                    const sel = answers[q.id] === o.id;
                    return (
                      <button key={o.id} type="button" role="radio" aria-checked={sel} className={cx("quiz-option", sel && "selected")} onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}>
                        <span className="opt-dot" />
                        <span>{String.fromCharCode(65 + i)}.&nbsp;&nbsp;{o.text}</span>
                      </button>
                    );
                  })}
                </div>
                {error && <div style={{ marginTop: 16 }}><Notice kind="error" compact>{error}</Notice></div>}
              </div>
              <div className="quiz-foot">
                <Button kind="secondary" icon={LuArrowLeft} onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>Previous</Button>
                {isLast ? (
                  <Button onClick={submit} loading={submitting}>Submit quiz</Button>
                ) : (
                  <Button onClick={() => setIndex((i) => i + 1)}>Next question</Button>
                )}
              </div>
            </>
          )}
        </Card>

        <div className="stack">
          <Card className="card-pad">
            <h2 className="card-title">Questions</h2>
            <div className="q-grid">
              {quiz.questions.map((qq, i) => (
                <button
                  key={qq.id}
                  type="button"
                  className={cx("q-cell", i === index && !result && "now", answers[qq.id] !== undefined && "done")}
                  onClick={() => { setResult(null); setIndex(i); }}
                  aria-label={`Question ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <hr className="hr" style={{ margin: "18px 0 14px" }} />
            <dl className="kv">
              <div><dt>Pass mark</dt><dd>{quiz.points_needed} of {quiz.total_points} ({Math.round(quiz.passing_percentage)}%)</dd></div>
              <div><dt>Attempts</dt><dd>{quiz.max_attempts ? `${quiz.attempts_used} of ${quiz.max_attempts}` : "Unlimited"}</dd></div>
              <div><dt>Answered</dt><dd>{answered} of {quiz.questions.length}</dd></div>
            </dl>
          </Card>
          <Notice kind="teal">{nextText}</Notice>
          <Link to="/learning" className="row gap-6 t-13 w-500 c-txt2"><LuArrowLeft style={{ width: 14, height: 14 }} />Back to roadmap</Link>
        </div>
      </div>
    </AppShell>
  );
}
