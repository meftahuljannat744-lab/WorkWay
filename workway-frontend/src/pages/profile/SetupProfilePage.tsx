// Screen 06 "Set Up Your Profile" with the add/edit forms from 06b.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { LuCamera, LuCircle, LuCircleCheck, LuEye, LuFileText, LuHouse, LuInfo, LuMail, LuMapPin, LuPhone, LuPlus, LuSparkles, LuTarget, LuUpload, LuUserRound } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { profileApi, type Address, type Career, type CvMeta, type Option, type Profile, type UserLanguage, type UserSkill } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { SimpleTopBar } from "../../components/layout/Shells";
import { Button, ErrorState, Field, Input, Loading, Notice, Pill, Select, Textarea } from "../../components/ui";
import InterestPicker from "./InterestPicker";
import { AVAILABILITY, GENDERS, fileSize, firstName, formatDate } from "../../lib/format";
import { openBlob } from "../../lib/hooks";
import {
  AddressForm, CvForm, ENTRY_CONFIG, EntryCard, EntryForm, LanguagesEditor, PhotoForm, SkillsEditor, addressText, dayTextToIso, describeEntry, isoToDayText,
  MaskedDateInput, type EntryKind
} from "./parts";

type Data = {
  profile: Profile;
  educations: any[];
  experiences: any[];
  projects: any[];
  certifications: any[];
  skills: UserSkill[];
  careers: Career[];
  goal: { career_id: number } | null;
  cv: CvMeta | null;
  languages: UserLanguage[];
  addresses: Address[];
  employmentTypes: Option[];
};

async function loadAll(): Promise<Data> {
  const [profile, educations, experiences, projects, certifications, skills, careers, goal, cv, languages, addresses, employmentTypes] = await Promise.all([
    profileApi.get(),
    profileApi.educations.list(),
    profileApi.experiences.list(),
    profileApi.projects.list(),
    profileApi.certifications.list(),
    profileApi.skills(),
    profileApi.careers(),
    profileApi.careerGoal(),
    profileApi.cv(),
    profileApi.languages(),
    profileApi.addresses(),
    profileApi.employmentTypes()
  ]);
  return { profile, educations, experiences, projects, certifications, skills, careers, goal, cv, languages, addresses, employmentTypes };
}

export function SectionHead({ n, title, required, note }: { n: number; title: string; required?: boolean; note?: string }) {
  return (
    <div className="sp-head">
      <div className="sp-head-row">
        <span className="sp-num">{n}</span>
        <h3>{title}</h3>
        {required && <Pill tone="teal" h22>Required</Pill>}
      </div>
      {note && <p className="sp-note">{note}</p>}
    </div>
  );
}

export default function SetupProfilePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { photoUrl, refreshPhoto, refreshUser } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // personal info + job preferences form
  const [form, setForm] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"save" | "continue" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // which inline form is open: "photo", "cv", "address:new", "address:12", "educations:new", "educations:5" ...
  const [open, setOpen] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const d = await loadAll();
      setData(d);
      setLoadError(null);
      return d;
    } catch (e) {
      setLoadError(errorMessage(e));
      return null;
    }
  }, []);

  useEffect(() => {
    document.title = "Set up your profile · WorkWay";
    reload().then((d) => {
      if (!d) return;
      const p = d.profile;
      setForm({
        full_name: p.full_name || "",
        professional_title: p.professional_title || "",
        date_of_birth: isoToDayText(p.date_of_birth),
        gender: p.gender || "",
        current_location_text: p.current_location_text || "",
        career_summary: p.career_summary || "",
        expected_salary_min: p.expected_salary_min ? String(Number(p.expected_salary_min)) : "",
        expected_salary_max: p.expected_salary_max ? String(Number(p.expected_salary_max)) : "",
        availability: p.availability || ""
      });
    });
  }, [reload]);

  const set = (name: string, value: string) => setForm((f) => ({ ...f, [name]: value }));

  const savePersonal = async (mode: "save" | "continue") => {
    const errs: Record<string, string> = {};
    if (!form.full_name?.trim()) errs.full_name = "Full name is required.";
    const dob = dayTextToIso(form.date_of_birth || "");
    if (dob === "invalid") errs.date_of_birth = "Use DD / MM / YYYY.";
    else if (dob && dob > new Date().toISOString().slice(0, 10)) errs.date_of_birth = "Date of birth can't be in the future.";
    const min = form.expected_salary_min ? Number(form.expected_salary_min) : null;
    const max = form.expected_salary_max ? Number(form.expected_salary_max) : null;
    if (min !== null && (!Number.isFinite(min) || min < 0)) errs.expected_salary_min = "Enter a number.";
    if (max !== null && (!Number.isFinite(max) || max < 0)) errs.expected_salary_max = "Enter a number.";
    if (min !== null && max !== null && min > max) errs.salary = "Minimum can't be more than maximum.";
    setFormErrors(errs);
    if (Object.keys(errs).length) {
      setSaveError("Please fix the highlighted fields.");
      return;
    }

    setSaving(mode);
    setSaveError(null);
    try {
      const res = await profileApi.update({
        full_name: form.full_name.trim(),
        professional_title: form.professional_title.trim() || null,
        date_of_birth: dob,
        gender: form.gender || null,
        current_location_text: form.current_location_text.trim() || null,
        career_summary: form.career_summary.trim() || null,
        expected_salary_min: min,
        expected_salary_max: max,
        availability: form.availability || null
      });
      await reload();
      refreshUser().catch(() => undefined);
      if (mode === "continue") navigate("/dashboard");
      else toast.ok(`Profile saved · ${res.profile_completion}% complete`);
    } catch (e) {
      setSaveError(errorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  const afterChange = async (message?: string) => {
    setOpen(null);
    await reload();
    if (message) toast.ok(message);
  };

  const removeEntry = async (kind: EntryKind, id: number, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await profileApi[kind].remove(id);
      await afterChange("Deleted.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const changeGoal = async (careerId: string) => {
    if (!careerId) return;
    try {
      await profileApi.setCareerGoal(Number(careerId));
      await afterChange("Career goal saved.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (loadError && !data) {
    return (
      <div className="setup-page">
        <SimpleTopBar />
        <div className="setup-wrap" style={{ paddingTop: 40 }}><ErrorState message={loadError} onRetry={reload} /></div>
      </div>
    );
  }
  if (!data) return <div className="setup-page"><SimpleTopBar /><Loading text="Loading your profile…" /></div>;

  const p = data.profile;
  const parts = p.profile_completion_parts || { personal_information: false, education: false, skills: false, career_goal: false };
  const goal = data.careers.find((c) => c.id === data.goal?.career_id);

  const entrySection = (kind: EntryKind, list: any[], opts: { emptyText?: string; addLabel: string }) => {
    const cfg = ENTRY_CONFIG[kind];
    const adding = open === `${kind}:new`;
    const form = (initial?: any) => (
      <EntryForm kind={kind} initial={initial} employmentTypes={data.employmentTypes} onCancel={() => setOpen(null)} onSaved={() => afterChange("Saved.")} />
    );
    return (
      <>
        {list.length === 0 && !adding && opts.emptyText ? (
          <div className="dashed-box row-between">
            <span>{opts.emptyText}</span>
            <Button kind="ghost" size="sm" icon={LuPlus} onClick={() => setOpen(`${kind}:new`)}>{opts.addLabel}</Button>
          </div>
        ) : (
          <div className="entry-list">
            {list.map((e) => {
              if (open === `${kind}:${e.id}`) return <div key={e.id}>{form(e)}</div>;
              const d = describeEntry(kind, e);
              return <EntryCard key={e.id} icon={cfg.icon} tone={cfg.tone} title={d.title} sub={d.sub} meta={d.meta} onEdit={() => setOpen(`${kind}:${e.id}`)} onDelete={() => removeEntry(kind, e.id, d.title)} />;
            })}
          </div>
        )}
        {adding && <div className="entry-list" style={{ marginTop: list.length ? 12 : 0 }}>{form()}</div>}
        {!adding && (list.length > 0 || !opts.emptyText) && (
          <Button kind="secondary" size="sm" icon={LuPlus} onClick={() => setOpen(`${kind}:new`)} style={{ marginTop: 12 }}>{opts.addLabel}</Button>
        )}
      </>
    );
  };

  const divider = <hr className="sp-divider" />;

  return (
    <div className="setup-page">
      <SimpleTopBar />
      <div className="setup-wrap">
        {/* -------- banner: profile completion (4 parts) -------- */}
        <div className="setup-banner">
          <LuSparkles className="spark" />
          <div className="grow">
            <div className="row-between">
              <b className="t-16">Welcome to WorkWay, {firstName(p.full_name)}!</b>
              <span className="pct">{p.profile_completion}% complete</span>
            </div>
            <p className="t-13">Complete these 4 parts to reach 100% and get better job matches.</p>
            <div className="banner-progress"><span style={{ width: `${p.profile_completion}%` }} /></div>
            <div className="banner-parts">
              {([["Personal information", parts.personal_information], ["Education", parts.education], ["Skills", parts.skills], ["Career goal", parts.career_goal]] as const).map(([label, done]) => (
                <span key={label} className={done ? "done" : ""}>{done ? <LuCircleCheck /> : <LuCircle />}{label}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="setup-card">
          <h2 className="setup-title">Set up your profile</h2>

          {/* -------- 1 Personal information -------- */}
          <SectionHead n={1} title="Personal information" required note="Full name, mobile, professional title, location and career summary complete this part." />
          {open === "photo" ? (
            <PhotoForm currentUrl={photoUrl} onCancel={() => setOpen(null)} onSaved={async () => { await refreshPhoto(); await afterChange("Profile photo saved."); }} />
          ) : (
            <div className="photo-row">
              <span className="photo-avatar">
                {photoUrl ? <img src={photoUrl} alt="Your profile photo" /> : <LuUserRound />}
                <span className="cam"><LuCamera /></span>
              </span>
              <div className="grow">
                <div className="t-14 w-600 c-txt">Profile photo</div>
                <div className="t-12 c-txt3">JPG or PNG, up to 2 MB. Square photos look best.</div>
              </div>
              <Button kind="secondary" size="sm" icon={LuCamera} onClick={() => setOpen("photo")} style={{ width: 140 }}>{photoUrl ? "Change photo" : "Add photo"}</Button>
            </div>
          )}

          <div className="sp-grid">
            <Field label="Full name" required htmlFor="full_name" error={formErrors.full_name}>
              <Input id="full_name" value={form.full_name || ""} onChange={(e) => set("full_name", e.target.value)} maxLength={150} invalid={!!formErrors.full_name} />
            </Field>
            <Field label="Professional title" htmlFor="professional_title">
              <Input id="professional_title" placeholder="e.g. Nursing Student, Junior Accountant" value={form.professional_title || ""} onChange={(e) => set("professional_title", e.target.value)} maxLength={180} />
            </Field>
            <Field label="Email" htmlFor="email">
              <Input id="email" icon={LuMail} value={p.email} disabled />
            </Field>
            <Field label="Mobile number" htmlFor="mobile" help="From your account — can't be changed here">
              <Input id="mobile" icon={LuPhone} value={p.mobile || ""} placeholder="Not added" disabled />
            </Field>
            <Field label="Date of birth" htmlFor="dob" error={formErrors.date_of_birth}>
              <MaskedDateInput id="dob" day value={form.date_of_birth || ""} onChange={(v) => set("date_of_birth", v)} invalid={!!formErrors.date_of_birth} />
            </Field>
            <Field label="Gender" htmlFor="gender">
              <Select id="gender" value={form.gender || ""} onChange={(e) => set("gender", e.target.value)} placeholder="Select gender">
                {GENDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Current location" htmlFor="location" className="span-2">
              <Input id="location" icon={LuMapPin} placeholder="City, Country — e.g. Dhaka, Bangladesh" value={form.current_location_text || ""} onChange={(e) => set("current_location_text", e.target.value)} maxLength={255} />
            </Field>
            <Field label="Career summary" htmlFor="summary" className="span-2">
              <Textarea id="summary" rows={3} placeholder="Write a short professional introduction — what you study, what you can do, and the kind of role you're looking for." value={form.career_summary || ""} onChange={(e) => set("career_summary", e.target.value)} maxLength={3000} />
            </Field>
          </div>

          {divider}
          {/* -------- 2 Education -------- */}
          <SectionHead n={2} title="Education" required note="Add at least one. Institution is required." />
          {entrySection("educations", data.educations, { addLabel: "Add education" })}

          {divider}
          {/* -------- 3 Skills -------- */}
          <SectionHead n={3} title="Existing skills" required note="Pick skills from the list and set your level." />
          <SkillsEditor skills={data.skills} onChanged={() => afterChange()} />

          {divider}
          {/* -------- 4 Career goal -------- */}
          <SectionHead n={4} title="Career goal" required note="Choose one role from the list. You can change it later." />
          <Select icon={LuTarget} value={data.goal ? String(data.goal.career_id) : ""} onChange={(e) => changeGoal(e.target.value)} placeholder="Choose a career" aria-label="Career goal">
            {Array.from(new Set(data.careers.map((c) => c.category || "Other"))).sort().map((group) => (
              <optgroup key={group} label={group}>
                {data.careers.filter((c) => (c.category || "Other") === group).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </optgroup>
            ))}
          </Select>
          {goal?.description && (
            <div className="goal-desc"><LuInfo />{goal.description}</div>
          )}
          {data.careers.length === 0 && <div style={{ marginTop: 12 }}><Notice kind="info" compact>No careers have been added yet. An admin adds them in Learning Content.</Notice></div>}
          <InterestPicker />

          <div className="sp-optional"><span>OPTIONAL — HELPS YOU GET BETTER MATCHES</span></div>

          {/* -------- 5 Job preferences -------- */}
          <SectionHead n={5} title="Job preferences" />
          <div className="sp-grid three">
            <Field label="Expected salary — min (BDT)" htmlFor="smin" error={formErrors.expected_salary_min}>
              <Input id="smin" inputMode="numeric" placeholder="e.g. 25000" value={form.expected_salary_min || ""} onChange={(e) => set("expected_salary_min", e.target.value.replace(/[^\d.]/g, ""))} invalid={!!formErrors.expected_salary_min || !!formErrors.salary} />
            </Field>
            <Field label="Expected salary — max (BDT)" htmlFor="smax" error={formErrors.expected_salary_max}>
              <Input id="smax" inputMode="numeric" placeholder="e.g. 40000" value={form.expected_salary_max || ""} onChange={(e) => set("expected_salary_max", e.target.value.replace(/[^\d.]/g, ""))} invalid={!!formErrors.expected_salary_max || !!formErrors.salary} />
            </Field>
            <Field label="Availability" htmlFor="avail">
              <Select id="avail" value={form.availability || ""} onChange={(e) => set("availability", e.target.value)} placeholder="Select">
                {AVAILABILITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Field>
          </div>
          <p className={`sp-hint${formErrors.salary ? " c-red" : ""}`}><LuInfo />Minimum can't be more than maximum.</p>

          {divider}
          {/* -------- 6–8 Experience, projects, certifications -------- */}
          <SectionHead n={6} title="Work experience" />
          {entrySection("experiences", data.experiences, { emptyText: "No experience yet — internships and part-time work count too.", addLabel: "Add experience" })}

          {divider}
          <SectionHead n={7} title="Projects" />
          {entrySection("projects", data.projects, { emptyText: "No projects added yet.", addLabel: "Add project" })}

          {divider}
          <SectionHead n={8} title="Certifications" />
          {entrySection("certifications", data.certifications, { emptyText: "No certifications added yet.", addLabel: "Add certification" })}

          {divider}
          {/* -------- 9 CV -------- */}
          <SectionHead n={9} title="CV / Resume" note="PDF only, up to 5 MB. The CV Assistant uses this file." />
          {open === "cv" ? (
            <CvForm hasCv={!!data.cv} onCancel={() => setOpen(null)} onSaved={(m) => afterChange(m)} />
          ) : data.cv ? (
            <CvFileCard cv={data.cv} onReplace={() => setOpen("cv")} />
          ) : (
            <div className="dashed-box row-between">
              <span>No CV uploaded yet.</span>
              <Button kind="ghost" size="sm" icon={LuUpload} onClick={() => setOpen("cv")}>Upload CV</Button>
            </div>
          )}

          {divider}
          {/* -------- 10 Languages -------- */}
          <SectionHead n={10} title="Languages" note="Add every language you can use and how well you know it." />
          <LanguagesEditor languages={data.languages} onChanged={() => afterChange()} />

          {divider}
          {/* -------- 11 Addresses -------- */}
          <SectionHead n={11} title="Addresses" note="Add your current and permanent address." />
          <div className="entry-list">
            {data.addresses.map((a) =>
              open === `address:${a.id}` ? (
                <AddressForm key={a.id} initial={a} existingTypes={data.addresses.map((x) => x.address_type)} onCancel={() => setOpen(null)} onSaved={() => afterChange("Address saved.")} />
              ) : (
                <EntryCard
                  key={a.id}
                  icon={a.address_type === "CURRENT" ? LuMapPin : LuHouse}
                  tone={a.address_type === "CURRENT" ? "green" : "slate"}
                  title={a.address_type === "CURRENT" ? "Current address" : "Permanent address"}
                  sub={addressText(a)}
                  meta={a.is_primary ? "Primary" : undefined}
                  onEdit={() => setOpen(`address:${a.id}`)}
                  onDelete={async () => {
                    if (!window.confirm("Delete this address?")) return;
                    try {
                      await profileApi.removeAddress(a.id);
                      await afterChange("Address deleted.");
                    } catch (e) {
                      toast.error(errorMessage(e));
                    }
                  }}
                />
              )
            )}
            {open === "address:new" && (
              <AddressForm existingTypes={data.addresses.map((x) => x.address_type)} onCancel={() => setOpen(null)} onSaved={() => afterChange("Address saved.")} />
            )}
          </div>
          {open !== "address:new" && data.addresses.length < 2 && (
            <Button kind="secondary" size="sm" icon={LuPlus} onClick={() => setOpen("address:new")} style={{ marginTop: data.addresses.length ? 12 : 0 }}>Add address</Button>
          )}

          {/* -------- footer -------- */}
          <div className="setup-foot">
            <p className="row gap-6 t-12 c-txt3"><LuInfo style={{ width: 14, height: 14, color: "var(--mute)" }} />You can edit all of this later from My Profile.</p>
            <div className="row gap-12">
              <Button kind="secondary" onClick={() => savePersonal("save")} loading={saving === "save"} disabled={!!saving} style={{ width: 120 }}>Save profile</Button>
              <Button onClick={() => savePersonal("continue")} loading={saving === "continue"} disabled={!!saving}>Continue to dashboard</Button>
            </div>
          </div>
          {saveError && <div style={{ marginTop: -8, paddingBottom: 20 }}><Notice kind="error" compact>{saveError}</Notice></div>}
        </div>
      </div>
    </div>
  );
}

export function CvFileCard({ cv, onReplace, extra }: { cv: CvMeta; onReplace: () => void; extra?: ReactNode }) {
  const toast = useToast();
  const [opening, setOpening] = useState(false);
  const view = async () => {
    setOpening(true);
    try {
      openBlob(await profileApi.cvFile());
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setOpening(false);
    }
  };
  return (
    <div className="entry-card">
      <span className="entry-icon k-rose"><LuFileText /></span>
      <div className="grow">
        <div className="entry-title ellipsis">{cv.file_name}</div>
        <div className="entry-sub">PDF  ·  {fileSize(cv.file_size)}  ·  Uploaded {formatDate(cv.uploaded_at)}</div>
      </div>
      <Button kind="secondary" size="sm" icon={LuEye} onClick={view} loading={opening} style={{ width: 82 }}>View</Button>
      <Button kind="secondary" size="sm" icon={LuUpload} onClick={onReplace} style={{ width: 104 }}>Replace</Button>
      {extra}
    </div>
  );
}
