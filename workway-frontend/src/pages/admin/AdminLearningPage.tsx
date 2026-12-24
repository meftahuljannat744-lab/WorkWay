// Screen 23 "Admin – Learning Content": careers, required skills, units, resources and quizzes.
import { useEffect, useMemo, useState, type DragEvent } from "react";
import { LuChevronDown, LuChevronRight, LuCircleHelp, LuGraduationCap, LuGripVertical, LuLink, LuPlus, LuTrash2, LuX } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import {
  adminLearningApi, categoriesApi, profileApi, type AdminCareer, type AdminQuestion, type AdminUnitDetail, type AdminUnitRow, type CatalogSkill, type GapSkill
} from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Checkbox, Chip, EmptyState, ErrorState, Field, Input, Loading, LogoTile, Modal, Notice, Pill, Select, StatusTag, Textarea, cx } from "../../components/ui";
import { useAsync } from "../../lib/hooks";
import { RESOURCE_TONE, RESOURCE_TYPES, careerIcon, careerTone, resourceLabel } from "../../lib/visuals";

// ---------------- modals ----------------
function CareerModal({ career, onClose, onSaved }: { career?: AdminCareer; onClose: () => void; onSaved: (id: number) => void }) {
  const [title, setTitle] = useState(career?.title || "");
  const [description, setDescription] = useState(career?.description || "");
  const [active, setActive] = useState(career ? Boolean(career.is_active) : true);
  const [categoryId, setCategoryId] = useState(career?.category_id ? String(career.category_id) : "");
  const tree = useAsync(() => categoriesApi.tree());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!title.trim()) return setError("Title is required.");
    setBusy(true);
    try {
      if (career) {
        await adminLearningApi.updateCareer(career.id, { title: title.trim(), description: description.trim() || null, category_id: categoryId ? Number(categoryId) : null, is_active: active });
        onSaved(career.id);
      } else {
        const res = await adminLearningApi.createCareer({ title: title.trim(), description: description.trim() || undefined, category_id: categoryId ? Number(categoryId) : null, is_active: active });
        onSaved(res.career.id);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={career ? "Edit career" : "Add career"} onClose={onClose} footer={<><Button kind="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <div className="modal-body">
        {error && <Notice kind="error" compact>{error}</Notice>}
        <Field label="Title" required htmlFor="c-title"><Input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={180} placeholder="e.g. Staff Nurse" /></Field>
        <Field label="Description" htmlFor="c-desc"><Textarea id="c-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="One sentence that explains the role" /></Field>
        <Field label="Field" htmlFor="c-cat"><Select id="c-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} placeholder="Select a field">{tree.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Checkbox label="Active — show this career to job seekers" checked={active} onChange={setActive} />
      </div>
    </Modal>
  );
}

function SkillsModal({ careerId, current, onClose, onSaved }: { careerId: number; current: GapSkill[]; onClose: () => void; onSaved: () => void }) {
  const [rows, setRows] = useState(current.map((s) => ({ skill_id: s.skill_id as number | undefined, name: s.name, importance: s.importance })));
  const [catalog, setCatalog] = useState<CatalogSkill[]>([]);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { profileApi.skillCatalog().then(setCatalog).catch(() => setCatalog([])); }, []);

  const add = () => {
    const name = newName.trim();
    if (!name) return;
    if (rows.some((r) => r.name.toLowerCase() === name.toLowerCase())) return setError("That skill is already in the list.");
    const found = catalog.find((c) => c.name.toLowerCase() === name.toLowerCase());
    setRows((r) => [...r, { skill_id: found?.id, name: found?.name || name, importance: "REQUIRED" }]);
    setNewName("");
    setError(null);
  };

  const save = async () => {
    setBusy(true);
    try {
      await adminLearningApi.setSkills(careerId, rows.map((r) => (r.skill_id ? { skill_id: r.skill_id, importance: r.importance } : { name: r.name, importance: r.importance })));
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Required skills" sub="Units teach these skills. Learners who already have a skill skip its units." onClose={onClose} width={620} footer={<><Button kind="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save skills</Button></>}>
      <div className="modal-body">
        {error && <Notice kind="error" compact>{error}</Notice>}
        <div className="row gap-10">
          <div className="grow">
            <Input list="skill-catalog" placeholder="Type a skill, e.g. Lesson Planning" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} aria-label="New skill" />
            <datalist id="skill-catalog">{catalog.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          </div>
          <Button icon={LuPlus} onClick={add}>Add</Button>
        </div>
        <div className="skill-rows">
          {rows.map((r, i) => (
            <div key={r.name} className="row gap-10">
              <span className="grow t-14 c-txt">{r.name}{!r.skill_id && <span className="t-12 c-txt3"> · new</span>}</span>
              <Select small value={r.importance} onChange={(e) => setRows((list) => list.map((x, j) => (j === i ? { ...x, importance: e.target.value } : x)))} aria-label={`Importance of ${r.name}`} style={{ width: 150 }}>
                <option value="REQUIRED">Required</option>
                <option value="PREFERRED">Preferred</option>
              </Select>
              <button type="button" className="icon-btn" onClick={() => setRows((list) => list.filter((_, j) => j !== i))} aria-label={`Remove ${r.name}`}><LuX /></button>
            </div>
          ))}
          {rows.length === 0 && <p className="t-13 c-txt3">No skills yet.</p>}
        </div>
      </div>
    </Modal>
  );
}

function UnitModal({ careerId, unit, skills, onClose, onSaved }: { careerId: number; unit?: AdminUnitRow; skills: GapSkill[]; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(unit?.title || "");
  const [description, setDescription] = useState(unit?.description || "");
  const [skillId, setSkillId] = useState(unit?.skill_id ? String(unit.skill_id) : "");
  const [status, setStatus] = useState(unit?.publish_status || "DRAFT");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!title.trim()) return setError("Title is required.");
    setBusy(true);
    try {
      const body: Record<string, unknown> = { title: title.trim(), description: description.trim() || null, skill_id: skillId ? Number(skillId) : null };
      if (unit) await adminLearningApi.updateUnit(unit.id, { ...body, publish_status: status });
      else await adminLearningApi.createUnit(careerId, body);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!unit || !window.confirm(`Delete "${unit.title}" with its resources and quiz? Learners' results for it are removed too.`)) return;
    setBusy(true);
    try {
      await adminLearningApi.deleteUnit(unit.id);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <Modal
      title={unit ? "Edit unit" : "Add unit"}
      sub={unit ? undefined : "New units start as drafts. Add resources and a quiz, then publish."}
      onClose={onClose}
      footer={<>{unit && <Button kind="danger-ghost" icon={LuTrash2} onClick={remove} disabled={busy} style={{ marginRight: "auto" }}>Delete</Button>}<Button kind="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}
    >
      <div className="modal-body">
        {error && <Notice kind="error" compact>{error}</Notice>}
        <Field label="Unit title" required htmlFor="u-title"><Input id="u-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={190} placeholder="e.g. React Hooks & State" /></Field>
        <Field label="Skill this unit teaches" htmlFor="u-skill" help={skills.length ? undefined : "Add required skills to the career first."}>
          <Select id="u-skill" value={skillId} onChange={(e) => setSkillId(e.target.value)} placeholder="Select a skill">
            {skills.map((s) => <option key={s.skill_id} value={s.skill_id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Description" optional htmlFor="u-desc"><Textarea id="u-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={3000} /></Field>
        {unit && (
          <Field label="Status" htmlFor="u-status" help="Only published units appear in learners' roadmaps.">
            <Select id="u-status" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </Select>
          </Field>
        )}
      </div>
    </Modal>
  );
}

function ResourceModal({ unitId, resource, onClose, onSaved }: { unitId: number; resource?: AdminUnitDetail["resources"][number]; onClose: () => void; onSaved: () => void }) {
  const [type, setType] = useState(resource?.resource_type || "ARTICLE");
  const [title, setTitle] = useState(resource?.title || "");
  const [url, setUrl] = useState(resource?.resource_url || "");
  const [description, setDescription] = useState(resource?.description || "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!title.trim()) return setError("Title is required.");
    if (!/^https?:\/\/\S+$/i.test(url.trim())) return setError("Enter a link that starts with http:// or https://");
    setBusy(true);
    try {
      const body = { resource_type: type, title: title.trim(), resource_url: url.trim(), description: description.trim() || null };
      if (resource) await adminLearningApi.updateResource(resource.id, body);
      else await adminLearningApi.addResource(unitId, body);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={resource ? "Edit resource" : "Add resource"} onClose={onClose} footer={<><Button kind="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <div className="modal-body">
        {error && <Notice kind="error" compact>{error}</Notice>}
        <div className="form-row half">
          <Field label="Type" htmlFor="r-type">
            <Select id="r-type" value={type} onChange={(e) => setType(e.target.value)}>{RESOURCE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          </Field>
          <Field label="Title" required htmlFor="r-title"><Input id="r-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} /></Field>
        </div>
        <Field label="Link" required htmlFor="r-url"><Input id="r-url" type="url" icon={LuLink} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={1000} /></Field>
        <Field label="Description" optional htmlFor="r-desc"><Textarea id="r-desc" rows={2} style={{ minHeight: 64 }} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

const blankQuestion = (): AdminQuestion => ({ question_text: "", explanation: "", options: [{ option_text: "", is_correct: true }, { option_text: "", is_correct: false }, { option_text: "", is_correct: false }, { option_text: "", is_correct: false }] });

function QuizModal({ unitId, quiz, onClose, onSaved }: { unitId: number; quiz: AdminUnitDetail["quiz"]; onClose: () => void; onSaved: () => void }) {
  const [pass, setPass] = useState(quiz ? String(Math.round(Number(quiz.passing_percentage))) : "70");
  const [attempts, setAttempts] = useState(quiz?.max_attempts ? String(quiz.max_attempts) : "");
  const [questions, setQuestions] = useState<AdminQuestion[]>(quiz?.questions.length ? quiz.questions.map((q) => ({ ...q, explanation: q.explanation || "" })) : [blankQuestion()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (i: number, patch: Partial<AdminQuestion>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  const save = async () => {
    const cleaned = questions.map((q) => ({
      question_text: q.question_text.trim(),
      explanation: (q.explanation || "").trim() || undefined,
      question_type: "SINGLE_CHOICE",
      options: q.options.filter((o) => o.option_text.trim()).map((o) => ({ option_text: o.option_text.trim(), is_correct: o.is_correct }))
    }));
    const bad = cleaned.findIndex((q) => !q.question_text || q.options.length < 2 || q.options.filter((o) => o.is_correct).length !== 1);
    if (bad !== -1) return setError(`Question ${bad + 1} needs text, at least 2 options and exactly one correct option.`);
    const p = Number(pass);
    if (!Number.isFinite(p) || p < 1 || p > 100) return setError("Pass mark must be between 1 and 100.");
    setBusy(true);
    try {
      await adminLearningApi.saveQuiz(unitId, { passing_percentage: p, max_attempts: attempts ? Number(attempts) : null, questions: cleaned });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Edit quiz" sub="Single-choice questions. Learners must reach the pass mark to unlock the next unit." width={760} onClose={onClose} footer={<><Button kind="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save quiz</Button></>}>
      <div className="modal-body">
        {error && <Notice kind="error" compact>{error}</Notice>}
        <div className="form-row half">
          <Field label="Pass mark (%)" htmlFor="q-pass"><Input id="q-pass" inputMode="numeric" value={pass} onChange={(e) => setPass(e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="Attempts allowed" htmlFor="q-att" help="Leave empty for unlimited"><Input id="q-att" inputMode="numeric" placeholder="Unlimited" value={attempts} onChange={(e) => setAttempts(e.target.value.replace(/\D/g, ""))} /></Field>
        </div>
        {questions.map((q, i) => (
          <div key={i} className="q-edit">
            <div className="row-between">
              <b className="t-13 c-txt">Question {i + 1}</b>
              {questions.length > 1 && <button type="button" className="link-btn danger" onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}>Remove</button>}
            </div>
            <Input placeholder="Question text" value={q.question_text} onChange={(e) => update(i, { question_text: e.target.value })} aria-label={`Question ${i + 1}`} />
            {q.options.map((o, k) => (
              <div key={k} className="row gap-10">
                <input type="radio" name={`correct-${i}`} checked={o.is_correct} onChange={() => update(i, { options: q.options.map((x, m) => ({ ...x, is_correct: m === k })) })} aria-label={`Option ${k + 1} is correct`} />
                <Input small placeholder={`Option ${String.fromCharCode(65 + k)}`} value={o.option_text} onChange={(e) => update(i, { options: q.options.map((x, m) => (m === k ? { ...x, option_text: e.target.value } : x)) })} />
              </div>
            ))}
            <Input small placeholder="Explanation shown after passing (optional)" value={q.explanation || ""} onChange={(e) => update(i, { explanation: e.target.value })} />
          </div>
        ))}
        <Button kind="secondary" size="sm" icon={LuPlus} onClick={() => setQuestions((qs) => [...qs, blankQuestion()])}>Add question</Button>
      </div>
    </Modal>
  );
}

// ---------------- unit row ----------------
function UnitItem({ row, open, onToggle, onEdit, onChanged, dragProps }: { row: AdminUnitRow; open: boolean; onToggle: () => void; onEdit: () => void; onChanged: () => void; dragProps: Record<string, any> }) {
  const toast = useToast();
  const [detail, setDetail] = useState<AdminUnitDetail | null>(null);
  const [modal, setModal] = useState<"resource" | "quiz" | { id: number } | null>(null);
  const load = () => adminLearningApi.unit(row.id).then(setDetail).catch((e) => toast.error(errorMessage(e)));
  useEffect(() => { if (open) load(); }, [open, row.resources_count, row.quiz_question_count]); // eslint-disable-line react-hooks/exhaustive-deps

  const summary = `${row.resources_count} resource${row.resources_count === 1 ? "" : "s"} · ${row.quiz_question_count ? `${row.quiz_question_count}-question quiz` : "no quiz yet"}`;
  const saved = () => { setModal(null); load(); onChanged(); };

  return (
    <li className={cx("au-row", open && "open")} {...dragProps}>
      <div className="au-head">
        <button type="button" className="icon-btn" onClick={onToggle} aria-expanded={open} aria-label={open ? "Collapse unit" : "Expand unit"}>{open ? <LuChevronDown /> : <LuChevronRight />}</button>
        <span className="au-grip" title="Drag to reorder"><LuGripVertical /></span>
        <button type="button" className="au-title" onClick={onToggle}>
          <small>Unit {row.unit_number}</small>
          <b>{row.title}</b>
        </button>
        {row.skill_name && <Pill tone="teal">{row.skill_name}</Pill>}
        <span className="au-summary">{summary}</span>
        <StatusTag status={row.publish_status === "PUBLISHED" ? "Published" : "Draft"} />
        <button type="button" className="link-btn" onClick={onEdit}>Edit</button>
      </div>
      {open && (
        <div className="au-body">
          {!detail ? <Loading /> : (
            <>
              <div className="au-label">RESOURCES</div>
              {detail.resources.map((r) => (
                <div key={r.id} className="au-res">
                  <Pill tone={RESOURCE_TONE[r.resource_type] || "slate"} h22 style={{ width: 64 }}>{resourceLabel(r.resource_type)}</Pill>
                  <a href={r.resource_url} target="_blank" rel="noreferrer" className="grow t-13 c-txt ellipsis">{r.title}</a>
                  <a href={r.resource_url} target="_blank" rel="noreferrer" className="icon-btn" aria-label="Open link"><LuLink style={{ width: 16, height: 16 }} /></a>
                  <button type="button" className="link-btn" style={{ fontWeight: 500 }} onClick={() => setModal({ id: r.id })}>Edit</button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete ${r.title}`}
                    onClick={async () => {
                      if (!window.confirm(`Delete "${r.title}"?`)) return;
                      try { await adminLearningApi.deleteResource(r.id); load(); onChanged(); } catch (e) { toast.error(errorMessage(e)); }
                    }}
                  >
                    <LuTrash2 style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              ))}
              <button type="button" className="link-btn au-add" onClick={() => setModal("resource")}>+ Add resource</button>
              <div className="au-quiz">
                <LuCircleHelp />
                <span className="grow">{detail.quiz ? `Unit quiz · ${detail.quiz.questions.length} questions · pass mark ${Math.round(Number(detail.quiz.passing_percentage))}%` : "No quiz yet — a published unit needs one"}</span>
                <button type="button" className="link-btn" onClick={() => setModal("quiz")}>{detail.quiz ? "Edit quiz" : "Add quiz"}</button>
              </div>
            </>
          )}
        </div>
      )}
      {modal === "resource" && <ResourceModal unitId={row.id} onClose={() => setModal(null)} onSaved={saved} />}
      {modal && typeof modal === "object" && detail && <ResourceModal unitId={row.id} resource={detail.resources.find((r) => r.id === modal.id)} onClose={() => setModal(null)} onSaved={saved} />}
      {modal === "quiz" && detail && <QuizModal unitId={row.id} quiz={detail.quiz} onClose={() => setModal(null)} onSaved={saved} />}
    </li>
  );
}

// ---------------- page ----------------
export default function AdminLearningPage() {
  const toast = useToast();
  const careers = useAsync(() => adminLearningApi.careers());
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof adminLearningApi.career>> | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [openUnit, setOpenUnit] = useState<number | null>(null);
  const [modal, setModal] = useState<"addCareer" | "editCareer" | "skills" | "addUnit" | { unit: AdminUnitRow } | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);

  useEffect(() => {
    if (!selected && careers.data?.length) setSelected(careers.data[0].id);
  }, [careers.data, selected]);

  const loadDetail = async (id = selected) => {
    if (!id) return;
    try {
      setDetail(await adminLearningApi.career(id));
      setDetailError(null);
    } catch (e) {
      setDetailError(errorMessage(e));
    }
  };
  useEffect(() => { setDetail(null); setOpenUnit(null); loadDetail(); }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => { loadDetail(); careers.reload(); };

  const units = detail?.units || [];
  const indexOf = useMemo(() => new Map(units.map((u, i) => [u.id, i])), [units]);

  const drop = async (targetId: number) => {
    if (!detail || dragId === null || dragId === targetId) return;
    const ids = units.map((u) => u.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setDragId(null);
    try {
      await adminLearningApi.reorderUnits(detail.career.id, ids);
      await loadDetail();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const dragProps = (u: AdminUnitRow) => ({
    draggable: true,
    onDragStart: () => setDragId(u.id),
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: () => drop(u.id),
    "data-index": indexOf.get(u.id)
  });

  return (
    <AppShell title="Learning Content" admin>
      <PageHeader
        title="Learning content"
        sub="Manage careers, their required skills, units, resources and quizzes."
        actions={<><Button kind="secondary" icon={LuPlus} onClick={() => setModal("addCareer")}>Add career</Button><Button icon={LuPlus} onClick={() => setModal("addUnit")} disabled={!detail}>Add unit</Button></>}
      />
      {careers.error && <ErrorState message={careers.error} onRetry={careers.reload} />}
      {careers.loading && !careers.data ? <Loading /> : (
        <div className="lc-grid">
          <aside className="card lc-careers">
            <h2 className="card-title" style={{ padding: "15px 20px 10px" }}>Careers</h2>
            {(careers.data || []).map((c, i) => {
              const active = c.id === selected;
              return (
                <button key={c.id} type="button" className={cx("lc-career", active && "active")} onClick={() => setSelected(c.id)}>
                  <LogoTile icon={careerIcon(c.slug)} tone={careerTone(i)} size={36} iconSize={18} />
                  <span className="grow">
                    <b className="ellipsis">{c.title}</b>
                    <small>{c.units_count} units  ·  {Number(c.learners_count).toLocaleString("en-US")} learners{!c.is_active && "  ·  hidden"}</small>
                  </span>
                </button>
              );
            })}
            {careers.data?.length === 0 && <p className="t-13 c-txt3" style={{ padding: "0 20px 20px" }}>No careers yet.</p>}
          </aside>

          <section className="card lc-detail">
            {detailError && <ErrorState message={detailError} onRetry={() => loadDetail()} />}
            {!detail && !detailError ? (
              careers.data?.length ? <Loading /> : <EmptyState icon={LuGraduationCap} title="Add your first career" action={<Button icon={LuPlus} onClick={() => setModal("addCareer")}>Add career</Button>} />
            ) : detail && (
              <>
                <div className="lc-head">
                  <h2>{detail.career.title}</h2>
                  <button type="button" className="link-btn" style={{ fontWeight: 500 }} onClick={() => setModal("editCareer")}>Edit career</button>
                </div>
                <div className="lc-skills">
                  <span className="t-13 w-600 c-txt2">Required skills:</span>
                  {detail.required_skills.map((s) => <Chip key={s.skill_id} tone={s.importance === "REQUIRED" ? "k-teal" : "s-gray"}>{s.name}{s.importance === "PREFERRED" ? " (preferred)" : ""}</Chip>)}
                  <button type="button" className="link-btn" onClick={() => setModal("skills")}>{detail.required_skills.length ? "Edit skills" : "+ Add skills"}</button>
                </div>
                <ul className="au-list">
                  {units.map((u) => (
                    <UnitItem key={u.id} row={u} open={openUnit === u.id} onToggle={() => setOpenUnit(openUnit === u.id ? null : u.id)} onEdit={() => setModal({ unit: u })} onChanged={refresh} dragProps={dragProps(u)} />
                  ))}
                </ul>
                {units.length === 0 && <EmptyState icon={LuGraduationCap} title="No units yet" text="Add a unit for each skill learners need. Units start as drafts." action={<Button icon={LuPlus} onClick={() => setModal("addUnit")}>Add unit</Button>} />}
              </>
            )}
          </section>
        </div>
      )}

      {modal === "addCareer" && <CareerModal onClose={() => setModal(null)} onSaved={(id) => { setModal(null); careers.reload(); setSelected(id); toast.ok("Career saved."); }} />}
      {modal === "editCareer" && detail && <CareerModal career={detail.career} onClose={() => setModal(null)} onSaved={() => { setModal(null); refresh(); toast.ok("Career updated."); }} />}
      {modal === "skills" && detail && <SkillsModal careerId={detail.career.id} current={detail.required_skills} onClose={() => setModal(null)} onSaved={() => { setModal(null); refresh(); toast.ok("Required skills saved."); }} />}
      {modal === "addUnit" && detail && <UnitModal careerId={detail.career.id} skills={detail.required_skills} onClose={() => setModal(null)} onSaved={() => { setModal(null); refresh(); toast.ok("Unit added as a draft."); }} />}
      {modal && typeof modal === "object" && detail && (
        <UnitModal
          careerId={detail.career.id}
          unit={modal.unit}
          skills={detail.required_skills}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); refresh(); toast.ok("Unit saved."); }}
        />
      )}
    </AppShell>
  );
}
