// Screen 12 "Update application" (also used for "Add application").
// Adds a new application or edits one, shows its history, and can delete it.
import { useEffect, useState } from "react";
import { LuClock, LuLink } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { applicationsApi, type Application, type AppStatus, type HistoryEntry } from "../../api/services";
import { Button, Checkbox, Field, Input, Loading, Modal, Notice, Select, Textarea, TrailIcon } from "../../components/ui";
import { APPLICATION_STATUSES, formatDate, statusLabel } from "../../lib/format";
import { dayTextToIso, isoToDayText, MaskedDateInput } from "../profile/parts";

export const APPLIED_VIA = ["Company website", "Job portal", "Email", "Newspaper", "Social media"];

/** Starting values when "Add application" comes from a job's page. */
export type ApplicationPrefill = { job_id: number; job_title: string; company_name: string; application_url: string | null };

/** "11:00 AM", "3pm", "15:30" -> "HH:MM" (24 hour), or null when it isn't a time. */
export function parseTime(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = Number(m[2] ?? "0");
  const suffix = m[3]?.toLowerCase();
  if (minutes > 59) return null;
  if (suffix) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (suffix === "pm" ? 12 : 0);
  } else if (hours > 23) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

const clock12 = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

function historyTitle(entry: HistoryEntry) {
  if (entry.note === "Application added") return `Added as ${statusLabel(entry.new_status)}`;
  if (entry.note && /^Interview/.test(entry.note)) return "Interview";
  if (entry.old_status && entry.old_status !== entry.new_status) return `${statusLabel(entry.old_status)} → ${statusLabel(entry.new_status)}`;
  return entry.note || statusLabel(entry.new_status);
}

type Props = {
  application?: Application | null;
  prefill?: ApplicationPrefill | null;
  /** Focus the interview date when opened from "+ Add date". */
  focusInterview?: boolean;
  onClose: () => void;
  onSaved: (application: Application, message: string) => void;
  onDeleted?: (application: Application) => void;
};

export default function ApplicationModal({ application, prefill, focusInterview, onClose, onSaved, onDeleted }: Props) {
  const editing = Boolean(application);
  const [title, setTitle] = useState(application?.job_title || prefill?.job_title || "");
  const [company, setCompany] = useState(application?.company_name || prefill?.company_name || "");
  const [via, setVia] = useState(application?.applied_via || (prefill ? "Company website" : ""));
  const [appliedAt, setAppliedAt] = useState(isoToDayText(application?.applied_at));
  const [url, setUrl] = useState(application?.application_url || prefill?.application_url || "");
  const [status, setStatus] = useState<AppStatus>(application?.status || "APPLIED");
  const [interviewDate, setInterviewDate] = useState(isoToDayText(application?.interview?.date));
  const [interviewTime, setInterviewTime] = useState(application?.interview?.time ? clock12(application.interview.time) : "");
  const [noDate, setNoDate] = useState(false);
  const [notes, setNotes] = useState(application?.notes || "");
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (focusInterview) document.getElementById("interview-date")?.focus();
  }, [focusInterview]);

  useEffect(() => {
    if (!application) return;
    let alive = true;
    applicationsApi.get(application.id).then((r) => alive && setHistory(r.history)).catch(() => alive && setHistory([]));
    return () => { alive = false; };
  }, [application]);

  const save = async () => {
    setError(null);
    if (!title.trim()) return setError("Job title is required.");
    if (!company.trim()) return setError("Company is required.");

    const appliedIso = dayTextToIso(appliedAt);
    if (appliedIso === "invalid") return setError("Application date must look like 15 / 11 / 2026.");
    const interviewIso = noDate ? null : dayTextToIso(interviewDate);
    if (interviewIso === "invalid") return setError("Interview date must look like 27 / 11 / 2026.");
    const time24 = noDate || !interviewTime.trim() ? null : parseTime(interviewTime);
    if (!noDate && interviewTime.trim() && !time24) return setError("Interview time must look like 11:00 AM.");
    if (interviewIso && !time24) return setError("Add the interview time, or tick “Interview date not decided yet”.");
    if (!interviewIso && time24) return setError("Add the interview date for that time.");
    if (url.trim() && !/^https?:\/\//i.test(url.trim())) return setError("The application link must start with http:// or https://");

    const body = {
      job_title: title.trim(),
      company_name: company.trim(),
      applied_via: via || null,
      applied_at: appliedIso,
      application_url: url.trim() || null,
      status,
      notes: notes.trim() || null,
      // Sending the same interview again changes nothing on the server (no new history entry).
      ...(noDate ? { interview_undecided: true } : { interview_date: interviewIso, interview_time: time24 })
    };

    setBusy(true);
    try {
      if (application) {
        const r = await applicationsApi.update(application.id, body);
        onSaved(r.application, "Application updated.");
      } else {
        const r = await applicationsApi.create({ ...body, ...(prefill ? { job_id: prefill.job_id } : {}), applied_at: appliedIso });
        onSaved(r.application, "Application added to your tracker.");
      }
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!application) return;
    setBusy(true);
    setError(null);
    try {
      await applicationsApi.remove(application.id);
      onDeleted?.(application);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={editing ? "Update application" : "Add application"}
      sub="You applied on the company's site. Keep the details here up to date."
      width={900}
      onClose={onClose}
      footer={
        <>
          {editing && (
            confirmDelete
              ? <span className="row gap-8" style={{ marginRight: "auto" }}>
                  <span className="t-13 c-txt2">Delete this application?</span>
                  <Button kind="danger" size="sm" onClick={remove} loading={busy}>Yes, delete</Button>
                  <Button kind="secondary" size="sm" onClick={() => setConfirmDelete(false)} disabled={busy}>Keep it</Button>
                </span>
              : <Button kind="danger-ghost" size="sm" style={{ marginRight: "auto" }} onClick={() => setConfirmDelete(true)} disabled={busy}>Delete</Button>
          )}
          {!editing && error && <span className="t-12 c-red" style={{ marginRight: "auto" }} role="alert">{error}</span>}
          <Button kind="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={save} loading={busy}>{editing ? "Save changes" : "Add application"}</Button>
        </>
      }
    >
      <div className="app-modal">
        <div className="app-form">
          {editing && error && <Notice kind="error" compact>{error}</Notice>}
          <div className="form-row half">
            <Field label="Job title" required><Input placeholder="e.g. Frontend Developer Intern" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} /></Field>
            <Field label="Company" required><Input placeholder="e.g. TechNova Ltd." value={company} onChange={(e) => setCompany(e.target.value)} maxLength={190} /></Field>
          </div>
          <div className="form-row half">
            <Field label="Applied via">
              <Select value={via} onChange={(e) => setVia(e.target.value)} placeholder="Select">
                {APPLIED_VIA.map((x) => <option key={x}>{x}</option>)}
              </Select>
            </Field>
            <Field label="Application date"><MaskedDateInput day value={appliedAt} onChange={setAppliedAt} /></Field>
          </div>
          <Field label="Original application URL"><Input icon={LuLink} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={1000} /></Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as AppStatus)}>
              {APPLICATION_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <div className="form-row half">
            <Field label="Interview date">
              <MaskedDateInput day value={noDate ? "" : interviewDate} onChange={setInterviewDate} id={focusInterview ? "interview-date" : undefined} />
            </Field>
            <Field label="Interview time">
              <Input placeholder="e.g. 11:00 AM" disabled={noDate} value={noDate ? "" : interviewTime} onChange={(e) => setInterviewTime(e.target.value)} maxLength={8} trail={<TrailIcon icon={LuClock} />} />
            </Field>
          </div>
          <Checkbox label={<span className="t-13">Interview date not decided yet</span>} checked={noDate} onChange={setNoDate} />
          <Field label="Notes" optional><Textarea rows={2} style={{ minHeight: 64 }} placeholder="e.g. Bring printed CV" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} /></Field>
        </div>
        <div className="app-history">
          <h3 className="t-15 w-600 c-txt">History</h3>
          {!editing && <p className="t-13 c-txt3" style={{ marginTop: 12 }}>Status changes and interview dates are listed here after you save.</p>}
          {editing && history === null && <Loading text="Loading history…" />}
          {editing && history && history.length === 0 && <p className="t-13 c-txt3" style={{ marginTop: 12 }}>No history yet.</p>}
          {history && history.length > 0 && (
            <ol className="timeline">
              {history.map((h) => (
                <li key={h.id}>
                  <b className="t-13 c-txt">{historyTitle(h)}</b>
                  {h.note && /^Interview/.test(h.note) && <span className="t-12 c-txt2">{h.note.replace(/^Interview /, "Interview ")}</span>}
                  <span className="t-12 c-txt3">{formatDate(h.changed_at)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </Modal>
  );
}
