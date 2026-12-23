// Building blocks shared by "Set Up Your Profile" (06/06b) and "My Profile" (18).
import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  LuAward, LuBriefcase, LuCalendar, LuCamera, LuFileText, LuFolderGit2, LuGitBranch, LuGraduationCap, LuHouse, LuLanguages,
  LuLink, LuMapPin, LuPencil, LuPlus, LuSearch, LuTrash2, LuUpload, LuUserRound, LuX
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { errorMessage } from "../../api/client";
import { profileApi, type Address, type CatalogSkill, type Option, type UserLanguage, type UserSkill } from "../../api/services";
import { Button, Checkbox, Chip, Field, Input, Notice, Pill, Select, Textarea, TrailIcon, cx, type Tone } from "../../components/ui";
import { dateRange, levelLabel, years } from "../../lib/format";

// ---------------------------------------------------------------------------
// Date helpers: Figma uses "MM / YYYY" and "DD / MM / YYYY"; the API uses YYYY-MM-DD.
// ---------------------------------------------------------------------------
export function isoToMonthText(iso: string | null | undefined) {
  if (!iso) return "";
  const [y, m] = iso.slice(0, 10).split("-");
  return y && m ? `${m} / ${y}` : "";
}

export function monthTextToIso(text: string): string | null | "invalid" {
  const clean = text.replace(/\s/g, "");
  if (!clean) return null;
  const m = clean.match(/^(\d{1,2})\/(\d{4})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return "invalid";
  return `${m[2]}-${m[1].padStart(2, "0")}-01`;
}

export function isoToDayText(iso: string | null | undefined) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d} / ${m} / ${y}` : "";
}

export function dayTextToIso(text: string): string | null | "invalid" {
  const clean = text.replace(/\s/g, "");
  if (!clean) return null;
  const m = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return "invalid";
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? "invalid" : iso;
}

/** Text input that formats digits as "MM / YYYY" or "DD / MM / YYYY". */
export function MaskedDateInput({ value, onChange, day, id, invalid }: { value: string; onChange: (v: string) => void; day?: boolean; id?: string; invalid?: boolean }) {
  const format = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, day ? 8 : 6);
    const parts = day ? [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)] : [digits.slice(0, 2), digits.slice(2)];
    return parts.filter(Boolean).join(" / ");
  };
  return (
    <Input
      id={id}
      inputMode="numeric"
      placeholder={day ? "DD / MM / YYYY" : "MM / YYYY"}
      value={value}
      invalid={invalid}
      onChange={(e) => onChange(format(e.target.value))}
      trail={<TrailIcon icon={LuCalendar} />}
    />
  );
}

// ---------------------------------------------------------------------------
// Generic add/edit form (06b): education, experience, project, certification
// ---------------------------------------------------------------------------
type FieldDef = {
  name: string;
  label: string;
  kind?: "text" | "month" | "textarea" | "checkbox" | "url" | "select";
  required?: boolean;
  placeholder?: string;
  icon?: IconType;
  half?: boolean;
  options?: string[];
  max?: number;
};

export type EntryKind = "educations" | "experiences" | "projects" | "certifications";

export const ENTRY_CONFIG: Record<EntryKind, { title: string; noun: string; section: number; icon: IconType; tone: Tone; fields: FieldDef[]; range: [string, string] }> = {
  educations: {
    title: "education",
    noun: "Education",
    section: 2,
    icon: LuGraduationCap,
    tone: "blue",
    range: ["start_date", "end_date"],
    fields: [
      { name: "institution", label: "Institution", required: true, placeholder: "Your university or college", max: 190 },
      { name: "degree", label: "Degree", placeholder: "e.g. BSc, HSC", half: true, max: 150 },
      { name: "field_of_study", label: "Field of study", placeholder: "e.g. Economics, Nursing, Civil Engineering", half: true, max: 150 },
      { name: "start_date", label: "Start date", kind: "month", half: true },
      { name: "end_date", label: "End date", kind: "month", half: true },
      { name: "is_current", label: "Currently studying here", kind: "checkbox" },
      { name: "result_text", label: "Result / CGPA", placeholder: "e.g. 3.50", max: 80 },
      { name: "description", label: "Description", kind: "textarea", placeholder: "Relevant courses, thesis or achievements (optional)", max: 3000 }
    ]
  },
  experiences: {
    title: "work experience",
    noun: "Work experience",
    section: 6,
    icon: LuBriefcase,
    tone: "amber",
    range: ["start_date", "end_date"],
    fields: [
      { name: "organization_name", label: "Organization", required: true, placeholder: "Company or organization", half: true, max: 190 },
      { name: "job_title", label: "Job title", required: true, placeholder: "e.g. Teaching Assistant, Intern", half: true, max: 150 },
      { name: "employment_type", label: "Employment type", kind: "select", placeholder: "e.g. Internship, Part-time", half: true },
      { name: "location_text", label: "Location", placeholder: "e.g. Dhaka", half: true, max: 190 },
      { name: "start_date", label: "Start date", kind: "month", half: true },
      { name: "end_date", label: "End date", kind: "month", half: true },
      { name: "is_current", label: "I currently work here", kind: "checkbox" },
      { name: "description", label: "Description", kind: "textarea", placeholder: "What you did and what you achieved (optional)", max: 3000 }
    ]
  },
  projects: {
    title: "project",
    noun: "Projects",
    section: 7,
    icon: LuFolderGit2,
    tone: "purple",
    range: ["start_date", "end_date"],
    fields: [
      { name: "title", label: "Project title", required: true, placeholder: "e.g. Community health survey", max: 190 },
      { name: "project_url", label: "Project URL", kind: "url", placeholder: "https://", icon: LuLink, half: true, max: 500 },
      { name: "repository_url", label: "Work sample URL", kind: "url", placeholder: "https://", icon: LuGitBranch, half: true, max: 500 },
      { name: "start_date", label: "Start date", kind: "month", half: true },
      { name: "end_date", label: "End date", kind: "month", half: true },
      { name: "description", label: "Description", kind: "textarea", placeholder: "What the project does and your role (optional)", max: 3000 }
    ]
  },
  certifications: {
    title: "certification",
    noun: "Certifications",
    section: 8,
    icon: LuAward,
    tone: "rose",
    range: ["issue_date", "expiry_date"],
    fields: [
      { name: "name", label: "Certification name", required: true, placeholder: "e.g. First Aid Training", max: 190 },
      { name: "issuing_organization", label: "Issuing organization", placeholder: "e.g. Bangladesh Red Crescent", half: true, max: 190 },
      { name: "credential_id", label: "Credential ID", placeholder: "Optional", half: true, max: 150 },
      { name: "issue_date", label: "Issue date", kind: "month", half: true },
      { name: "expiry_date", label: "Expiry date", kind: "month", placeholder: "MM / YYYY (if any)", half: true },
      { name: "credential_url", label: "Credential URL", kind: "url", placeholder: "https://", icon: LuLink, max: 500 }
    ]
  }
};

/** Card frame used by every add/edit form in Figma 06b. */
export function FormCard({ icon: Icon, tone, title, section, children, footer }: { icon: IconType; tone: Tone; title: string; section?: number; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="form-card">
      <div className="form-card-head">
        <span className={`icon-tile k-${tone}`}><Icon /></span>
        <h3>{title}</h3>
        {section && <span className="section-no">Section {section}</span>}
      </div>
      <div className="form-card-body">{children}</div>
      <div className="form-card-foot">{footer}</div>
    </div>
  );
}

export function EntryForm({ kind, initial, onCancel, onSaved, employmentTypes }: { kind: EntryKind; initial?: any; onCancel: () => void; onSaved: (completion?: number) => void; employmentTypes?: Option[] }) {
  const cfg = ENTRY_CONFIG[kind];
  const [values, setValues] = useState<Record<string, any>>(() => {
    const v: Record<string, any> = {};
    for (const f of cfg.fields) {
      const raw = initial?.[f.name];
      v[f.name] = f.kind === "month" ? isoToMonthText(raw) : f.kind === "checkbox" ? Boolean(Number(raw)) : raw ?? "";
    }
    return v;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isCurrent = Boolean(values.is_current);

  const set = (name: string, value: any) => setValues((v) => ({ ...v, [name]: value }));

  const save = async () => {
    const next: Record<string, string> = {};
    const body: Record<string, any> = {};
    for (const f of cfg.fields) {
      let value = values[f.name];
      if (f.kind === "checkbox") {
        body[f.name] = Boolean(value);
        continue;
      }
      if (typeof value === "string") value = value.trim();
      if (f.required && !value) next[f.name] = `${f.label} is required.`;
      if (f.kind === "month") {
        if (f.name === cfg.range[1] && isCurrent) { body[f.name] = null; continue; }
        const iso = monthTextToIso(value || "");
        if (iso === "invalid") next[f.name] = "Use MM / YYYY.";
        else body[f.name] = iso;
        continue;
      }
      if (f.kind === "url" && value && !/^https?:\/\/\S+$/i.test(value)) next[f.name] = "Start with http:// or https://";
      if (f.max && value && value.length > f.max) next[f.name] = `Keep it under ${f.max} characters.`;
      body[f.name] = value || null;
    }
    const [startName, endName] = cfg.range;
    if (!next[startName] && !next[endName] && body[startName] && body[endName] && body[endName] < body[startName]) {
      next[endName] = "Can't be before the start date.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setError(null);
    try {
      const api = profileApi[kind];
      const res = initial?.id ? await api.update(initial.id, body) : await api.create(body);
      onSaved(res.profile_completion);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // group fields into rows (two half fields share a row)
  const rows: FieldDef[][] = [];
  for (const f of cfg.fields) {
    const last = rows[rows.length - 1];
    if (f.half && last && last.length === 1 && last[0].half) last.push(f);
    else rows.push([f]);
  }

  const renderField = (f: FieldDef) => {
    const id = `${kind}-${f.name}`;
    const err = errors[f.name];
    if (f.kind === "checkbox") return <Checkbox key={f.name} label={<span className="t-13">{f.label}</span>} checked={Boolean(values[f.name])} onChange={(v) => set(f.name, v)} />;
    let control: ReactNode;
    if (f.kind === "month") {
      const disabled = f.name === cfg.range[1] && isCurrent;
      control = disabled ? <Input id={id} value="Present" disabled trail={<TrailIcon icon={LuCalendar} />} /> : <MaskedDateInput id={id} value={values[f.name]} onChange={(v) => set(f.name, v)} invalid={!!err} />;
    } else if (f.kind === "textarea") {
      control = <Textarea id={id} rows={3} style={{ minHeight: 72 }} placeholder={f.placeholder} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
    } else if (f.kind === "select") {
      control = (
        <Select id={id} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder}>
          {(employmentTypes || []).map((o) => <option key={o.id} value={o.name}>{o.name}</option>)}
        </Select>
      );
    } else {
      control = <Input id={id} type={f.kind === "url" ? "url" : "text"} icon={f.icon} placeholder={f.placeholder} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} invalid={!!err} />;
    }
    return (
      <Field key={f.name} label={f.label} required={f.required} htmlFor={id} error={err}>
        {control}
      </Field>
    );
  };

  return (
    <FormCard
      icon={cfg.icon}
      tone={cfg.tone}
      title={`${initial?.id ? "Edit" : "Add"} ${cfg.title}`}
      section={cfg.section}
      footer={
        <>
          <Button kind="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button onClick={save} loading={busy}>Save</Button>
        </>
      }
    >
      {error && <Notice kind="error" compact>{error}</Notice>}
      {rows.map((row, i) => (
        <div key={i} className={cx("form-row", row.length === 2 && "half", row[0].kind === "checkbox" && "check-row")}>
          {row.map(renderField)}
        </div>
      ))}
    </FormCard>
  );
}

// ---------------------------------------------------------------------------
// Entry row (Figma: 72 px card with icon, title, subtitle, optional pill, edit/delete)
// ---------------------------------------------------------------------------
export function EntryCard({ icon: Icon, tone, title, sub, meta, onEdit, onDelete }: { icon: IconType; tone: Tone; title: string; sub?: string; meta?: string; onEdit?: () => void; onDelete?: () => void }) {
  return (
    <div className="entry-card">
      <span className={`entry-icon k-${tone}`}><Icon /></span>
      <div className="grow">
        <div className="entry-title ellipsis">{title}</div>
        {sub && <div className="entry-sub ellipsis">{sub}</div>}
      </div>
      {meta && <Pill tone="teal">{meta}</Pill>}
      {onEdit && <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${title}`}><LuPencil style={{ width: 18, height: 18 }} /></button>}
      {onDelete && <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Delete ${title}`}><LuTrash2 style={{ width: 18, height: 18 }} /></button>}
    </div>
  );
}

export function describeEntry(kind: EntryKind, e: any): { title: string; sub: string; meta?: string } {
  if (kind === "educations") {
    const title = [e.degree, e.field_of_study].filter(Boolean).join(" in ") || e.institution;
    const sub = [e.degree || e.field_of_study ? e.institution : null, dateRange(e.start_date, e.end_date, e.is_current), e.result_text ? `CGPA ${e.result_text}` : null].filter(Boolean).join("  ·  ");
    return { title, sub, meta: Number(e.is_current) ? "Currently studying" : undefined };
  }
  if (kind === "experiences") {
    return {
      title: `${e.job_title} — ${e.organization_name}`,
      sub: [e.employment_type, e.location_text, dateRange(e.start_date, e.end_date, e.is_current)].filter(Boolean).join("  ·  "),
      meta: Number(e.is_current) ? "Current" : undefined
    };
  }
  if (kind === "projects") {
    return { title: e.title, sub: [dateRange(e.start_date, e.end_date), e.project_url ? "Live link" : null, e.repository_url ? "Repository" : null].filter(Boolean).join("  ·  ") };
  }
  return {
    title: e.name,
    sub: [e.issuing_organization, dateRange(e.issue_date, e.expiry_date) || null, e.credential_id ? `ID ${e.credential_id}` : null].filter(Boolean).join("  ·  ")
  };
}

// ---------------------------------------------------------------------------
// Skills: chips + add row with searchable skill list
// ---------------------------------------------------------------------------
const SKILL_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];

export function SkillPicker({ catalog, value, onPick }: { catalog: CatalogSkill[]; value: CatalogSkill | null; onPick: (s: CatalogSkill | null) => void }) {
  const [q, setQ] = useState(value?.name || "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setQ(value?.name || ""), [value]);
  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    return catalog.filter((s) => !term || s.name.toLowerCase().includes(term)).slice(0, 8);
  }, [catalog, q]);

  const pick = (s: CatalogSkill) => {
    onPick(s);
    setQ(s.name);
    setOpen(false);
  };

  return (
    <div className="combo" ref={box}>
      <Input
        small
        icon={LuSearch}
        placeholder="Search skills..."
        value={q}
        aria-label="Skill"
        role="combobox"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
          if (value) onPick(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && open && matches[active]) { e.preventDefault(); pick(matches[active]); }
          if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && (
        <ul className="combo-list" role="listbox">
          {matches.length === 0 && <li className="combo-empty">{catalog.length ? "No matching skill" : "The skills list is empty. Ask an admin to add skills."}</li>}
          {matches.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active} className={i === active ? "active" : ""} onMouseDown={(e) => { e.preventDefault(); pick(s); }}>
              {s.name}
              {s.category_name && <small>{s.category_name}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SkillsEditor({ skills, onChanged }: { skills: UserSkill[]; onChanged: (completion?: number) => void }) {
  const [catalog, setCatalog] = useState<CatalogSkill[]>([]);
  const [picked, setPicked] = useState<CatalogSkill | null>(null);
  const [level, setLevel] = useState("INTERMEDIATE");
  const [yrs, setYrs] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    profileApi.skillCatalog().then(setCatalog).catch((e) => setError(errorMessage(e)));
  }, []);

  const add = async () => {
    setError(null);
    if (!picked) return setError("Pick a skill from the list.");
    const y = yrs.trim() === "" ? null : Number(yrs);
    if (y !== null && (!Number.isFinite(y) || y < 0 || y > 60)) return setError("Years must be a number between 0 and 60.");
    setBusy(true);
    try {
      const res = await profileApi.addSkill(picked.id, level, y);
      setPicked(null);
      setYrs("");
      onChanged(res.profile_completion);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    try {
      const res = await profileApi.removeSkill(id);
      onChanged(res.profile_completion);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <>
      {skills.length > 0 && (
        <div className="skill-chips">
          {skills.map((s) => (
            <span key={s.skill_id} className="skill-chip k-teal">
              <b>{s.skill_name}</b>
              {[levelLabel(s.proficiency), years(s.years_experience)].filter(Boolean).map((t) => <span key={t}>  ·  {t}</span>)}
              <button type="button" onClick={() => remove(s.skill_id)} aria-label={`Remove ${s.skill_name}`}><LuX /></button>
            </span>
          ))}
        </div>
      )}
      <div className="add-row">
        <div className="add-row-fields">
          <Field label="Skill" className="w-236"><SkillPicker catalog={catalog} value={picked} onPick={setPicked} /></Field>
          <Field label="Proficiency" className="w-168">
            <Select small value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Proficiency">
              {SKILL_LEVELS.map((l) => <option key={l} value={l}>{levelLabel(l)}</option>)}
            </Select>
          </Field>
          <Field label="Years" className="w-104">
            <Input small inputMode="decimal" placeholder="e.g. 1.5" value={yrs} onChange={(e) => setYrs(e.target.value)} aria-label="Years of experience" />
          </Field>
          <Button icon={LuPlus} onClick={add} loading={busy} className="add-btn" style={{ height: 40, fontSize: 13, width: 86 }}>Add</Button>
        </div>
        {error && <div className="field-help is-error" style={{ marginTop: 10 }}>{error}</div>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Languages: chips + add row with proficiency pills
// ---------------------------------------------------------------------------
export const LANGUAGE_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "FLUENT", "NATIVE"];

export function LanguagesEditor({ languages, onChanged }: { languages: UserLanguage[]; onChanged: () => void }) {
  const [catalog, setCatalog] = useState<Option[]>([]);
  const [languageId, setLanguageId] = useState("");
  const [level, setLevel] = useState("INTERMEDIATE");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    profileApi.languageCatalog().then((r) => setCatalog(r.languages)).catch((e) => setError(errorMessage(e)));
  }, []);

  const add = async () => {
    setError(null);
    if (!languageId) return setError("Select a language.");
    setBusy(true);
    try {
      await profileApi.addLanguage(Number(languageId), level);
      setLanguageId("");
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await profileApi.removeLanguage(id);
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <>
      {languages.length > 0 && (
        <div className="skill-chips">
          {languages.map((l) => (
            <span key={l.language_id} className="skill-chip k-blue lang">
              <b>{l.name}</b><span>  ·  {levelLabel(l.proficiency)}</span>
              <button type="button" onClick={() => remove(l.language_id)} aria-label={`Remove ${l.name}`}><LuX /></button>
            </span>
          ))}
        </div>
      )}
      <div className="add-row lang-row">
        <Field label="Language">
          <Select small icon={LuLanguages} value={languageId} onChange={(e) => setLanguageId(e.target.value)} placeholder="Select a language" aria-label="Language">
            {catalog.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
        </Field>
        <div className="field-label" style={{ marginTop: 16, marginBottom: 6 }}>Proficiency</div>
        <div className="row-between">
          <div className="choice-pills" role="radiogroup" aria-label="Proficiency">
            {LANGUAGE_LEVELS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={level === l} className={cx("choice-pill", level === l && "active")} onClick={() => setLevel(l)}>
                {levelLabel(l)}
              </button>
            ))}
          </div>
          <Button icon={LuPlus} onClick={add} loading={busy} style={{ height: 36, fontSize: 13, width: 86 }}>Add</Button>
        </div>
        {error && <div className="field-help is-error" style={{ marginTop: 10 }}>{error}</div>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Addresses (Current / Permanent)
// ---------------------------------------------------------------------------
export function AddressForm({ initial, existingTypes, onCancel, onSaved }: { initial?: Address; existingTypes: string[]; onCancel: () => void; onSaved: () => void }) {
  const freeTypes = ["CURRENT", "PERMANENT"].filter((t) => t === initial?.address_type || !existingTypes.includes(t));
  const [type, setType] = useState(initial?.address_type || freeTypes[0] || "CURRENT");
  const [line, setLine] = useState(initial?.address_line || "");
  const [divisionId, setDivisionId] = useState(initial?.division_id ? String(initial.division_id) : "");
  const [districtId, setDistrictId] = useState(initial?.district_id ? String(initial.district_id) : "");
  const [areaId, setAreaId] = useState(initial?.area_id ? String(initial.area_id) : "");
  const [postal, setPostal] = useState(initial?.postal_code || "");
  const [primary, setPrimary] = useState(Boolean(initial?.is_primary));
  const [divisions, setDivisions] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [areas, setAreas] = useState<Option[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { profileApi.divisions().then(setDivisions).catch(() => setDivisions([])); }, []);
  useEffect(() => {
    if (!divisionId) { setDistricts([]); return; }
    profileApi.districts(Number(divisionId)).then(setDistricts).catch(() => setDistricts([]));
  }, [divisionId]);
  useEffect(() => {
    if (!districtId) { setAreas([]); return; }
    profileApi.areas(Number(districtId)).then(setAreas).catch(() => setAreas([]));
  }, [districtId]);

  const save = async () => {
    setError(null);
    if (!line.trim() && !districtId) return setError("Enter the address line or choose a district.");
    if (divisionId && !districtId) return setError("Choose a district for this division.");
    const body = {
      address_type: type,
      address_line: line.trim() || null,
      division_id: divisionId ? Number(divisionId) : null,
      district_id: districtId ? Number(districtId) : null,
      area_id: areaId ? Number(areaId) : null,
      postal_code: postal.trim() || null,
      is_primary: primary
    };
    setBusy(true);
    try {
      if (initial) await profileApi.updateAddress(initial.id, body);
      else await profileApi.addAddress(body);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormCard
      icon={LuMapPin}
      tone="green"
      title={initial ? "Edit address" : "Add address"}
      section={11}
      footer={<><Button kind="secondary" onClick={onCancel} disabled={busy}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}
    >
      {error && <Notice kind="error" compact>{error}</Notice>}
      <div className="form-row">
        <Field label="Address type" htmlFor="addr-type">
          <Select id="addr-type" value={type} onChange={(e) => setType(e.target.value as any)}>
            {freeTypes.map((t) => <option key={t} value={t}>{t === "CURRENT" ? "Current address" : "Permanent address"}</option>)}
          </Select>
        </Field>
      </div>
      <div className="form-row">
        <Field label="Address line" htmlFor="addr-line">
          <Input id="addr-line" icon={LuHouse} placeholder="House, road, area" value={line} onChange={(e) => setLine(e.target.value)} maxLength={255} />
        </Field>
      </div>
      <div className="form-row half">
        <Field label="Division" htmlFor="addr-div">
          <Select id="addr-div" value={divisionId} onChange={(e) => { setDivisionId(e.target.value); setDistrictId(""); setAreaId(""); }} placeholder="Select division">
            {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="District" htmlFor="addr-dis">
          <Select id="addr-dis" value={districtId} onChange={(e) => { setDistrictId(e.target.value); setAreaId(""); }} placeholder="Select district" disabled={!divisionId}>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
      </div>
      <div className="form-row half">
        <Field label="Area / Thana" htmlFor="addr-area" help={districtId && areas.length === 0 ? "No areas listed for this district yet — optional." : undefined}>
          <Select id="addr-area" value={areaId} onChange={(e) => setAreaId(e.target.value)} placeholder="Select area" disabled={!districtId || areas.length === 0}>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
        <Field label="Postal code" htmlFor="addr-postal">
          <Input id="addr-postal" placeholder="e.g. 1216" value={postal} onChange={(e) => setPostal(e.target.value)} maxLength={20} />
        </Field>
      </div>
      <div className="form-row check-row">
        <Checkbox label={<span className="t-13">Set as my primary address</span>} checked={primary} onChange={setPrimary} />
      </div>
    </FormCard>
  );
}

export const addressText = (a: Address) =>
  [a.address_line, a.area_name, a.district_name, a.postal_code].filter(Boolean).join(", ") || a.division_name || "";

// ---------------------------------------------------------------------------
// File drop zone (photo and CV forms in 06b)
// ---------------------------------------------------------------------------
export function DropZone({ accept, hint, label, onFile, compact }: { accept: string; hint: string; label: string; onFile: (f: File) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };
  return (
    <div
      className={cx("dropzone", compact && "row-layout", over && "over")}
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <LuUpload className="dz-icon" />
      <div>
        <div className="dz-text"><b>Click to upload</b> {label}</div>
        <div className="dz-hint">{hint}</div>
      </div>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    </div>
  );
}

export function PhotoForm({ currentUrl, onCancel, onSaved }: { currentUrl: string | null; onCancel: () => void; onSaved: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (f: File) => {
    setError(null);
    if (!["image/jpeg", "image/png"].includes(f.type)) return setError("Choose a JPG or PNG image.");
    if (f.size > 2 * 1024 * 1024) return setError("The photo must be 2 MB or smaller.");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    if (!file) return setError("Choose a photo first.");
    setBusy(true);
    try {
      await profileApi.uploadPhoto(file);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const shown = preview || currentUrl;
  return (
    <FormCard icon={LuCamera} tone="teal" title="Profile photo" section={1} footer={<><Button kind="secondary" onClick={onCancel} disabled={busy}>Cancel</Button><Button onClick={save} loading={busy} disabled={!file}>Save photo</Button></>}>
      {error && <Notice kind="error" compact>{error}</Notice>}
      <div className="photo-form">
        <div className="photo-preview">
          <span className="photo-circle">{shown ? <img src={shown} alt="Preview" /> : <LuUserRound />}</span>
          <small>Preview</small>
        </div>
        <DropZone accept="image/jpeg,image/png" label="or drag a photo here" hint="JPG or PNG, up to 2 MB" onFile={choose} />
      </div>
    </FormCard>
  );
}

export function CvForm({ hasCv, onCancel, onSaved }: { hasCv: boolean; onCancel: () => void; onSaved: (message: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = (f: File) => {
    setError(null);
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("Your CV must be a PDF file.");
    if (f.size > 5 * 1024 * 1024) return setError("The CV must be 5 MB or smaller.");
    setFile(f);
  };

  const save = async () => {
    if (!file) return setError("Choose a PDF file first.");
    setBusy(true);
    try {
      const res = await profileApi.uploadCv(file);
      onSaved(res.message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormCard icon={LuFileText} tone="rose" title={hasCv ? "Upload or replace CV" : "Upload CV"} section={9} footer={<><Button kind="secondary" onClick={onCancel} disabled={busy}>Cancel</Button><Button onClick={save} loading={busy} disabled={!file}>Upload CV</Button></>}>
      {error && <Notice kind="error" compact>{error}</Notice>}
      <DropZone compact accept="application/pdf,.pdf" label="or drag your CV here" hint={file ? `Selected: ${file.name}` : `PDF only, up to 5 MB.${hasCv ? " This replaces your current CV." : ""}`} onFile={choose} />
    </FormCard>
  );
}
