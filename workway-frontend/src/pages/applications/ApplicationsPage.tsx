// Screen 11 "My Applications": the tracker table (GET /api/applications) with add, edit and delete.
import { useEffect, useRef, useState } from "react";
import { LuClipboardList, LuEllipsisVertical, LuExternalLink, LuInfo, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { applicationsApi, type Application } from "../../api/services";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, EmptyState, ErrorState, FilterPills, Loading, Modal, Notice, StatusTag } from "../../components/ui";
import { APPLICATION_STATUSES, daysPhrase, formatDayMonth, interviewText, statusLabel } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { notifyChanged } from "../../lib/unread";
import { Pager } from "../jobs/jobParts";
import ApplicationModal from "./ApplicationModal";

const PAGE_SIZE = 10;

function InterviewCell({ app, onAddDate }: { app: Application; onAddDate: () => void }) {
  const iv = app.interview;
  if (iv) {
    return (
      <>
        <div className="c-txt">{interviewText(iv.date, iv.time)}</div>
        {iv.is_past
          ? <div className="t-12 c-txt3">Interview held</div>
          : <div className="t-12 c-warn w-500">{daysPhrase(iv.days_until)}</div>}
      </>
    );
  }
  if (app.status === "INTERVIEW") {
    return (
      <>
        <div className="c-txt3">Date not set</div>
        <button type="button" className="link-btn t-12 w-600" onClick={onAddDate}>+ Add date</button>
      </>
    );
  }
  return <span className="c-mute">—</span>;
}

function RowMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", key); };
  }, [open]);

  return (
    <span className="row-menu" ref={ref}>
      <button type="button" className="icon-btn" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}><LuEllipsisVertical /></button>
      {open && (
        <div className="menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit(); }}><LuPencil />Edit details</button>
          <button type="button" role="menuitem" className="danger" onClick={() => { setOpen(false); onDelete(); }}><LuTrash2 />Delete</button>
        </div>
      )}
    </span>
  );
}

export default function ApplicationsPage() {
  const [filter, setFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<{ application: Application | null; focusInterview?: boolean } | null>(null);
  const [deleting, setDeleting] = useState<Application | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const list = useAsync(() => applicationsApi.list(filter, page, PAGE_SIZE), [filter, page]);
  const data = list.data;
  const counts = data?.counts;

  const refreshed = (text: string) => { setMessage({ kind: "ok", text }); notifyChanged(); list.reload(); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await applicationsApi.remove(deleting.id);
      setDeleting(null);
      if (data && data.applications.length === 1 && page > 1) setPage(page - 1);
      refreshed("Application deleted.");
    } catch (error) {
      setMessage({ kind: "error", text: errorMessage(error) });
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AppShell title="My Applications">
      <PageHeader title="Application tracker" sub="Add jobs you've applied to and keep their status up to date." actions={<Button icon={LuPlus} onClick={() => setModal({ application: null })}>Add application</Button>} />
      <FilterPills
        items={[{ value: "ALL", label: "All", count: counts?.all ?? null }, ...APPLICATION_STATUSES.map(([value, label]) => ({ value, label, count: counts ? counts[value] ?? 0 : null }))]}
        value={filter}
        onChange={(v) => { setFilter(v); setPage(1); }}
      />
      {message && <div style={{ marginTop: 12 }} role="status"><Notice kind={message.kind}>{message.text}</Notice></div>}
      <Card style={{ marginTop: 16, overflow: "visible" }}>
        {list.error && !data && <div style={{ padding: 20 }}><ErrorState message={list.error} onRetry={list.reload} /></div>}
        {list.loading && !data && <Loading text="Loading applications…" />}
        {data && data.applications.length > 0 && (
          <table className="table">
            <thead><tr><th style={{ paddingLeft: 20, width: 280 }}>Job</th><th style={{ width: 150 }}>Applied via</th><th style={{ width: 110 }}>Applied on</th><th style={{ width: 140 }}>Status</th><th>Interview</th><th style={{ width: 150 }} aria-label="Actions" /></tr></thead>
            <tbody>
              {data.applications.map((app) => (
                <tr key={app.id}>
                  <td style={{ paddingLeft: 20, height: 56 }}>
                    <div className="cell-title">{app.job_title}</div>
                    <div className="cell-sub">{app.company_name}</div>
                  </td>
                  <td>{app.applied_via || <span className="c-mute">—</span>}</td>
                  <td>{app.applied_at ? formatDayMonth(app.applied_at) : <span className="c-mute">—</span>}</td>
                  <td><StatusTag status={statusLabel(app.status)} /></td>
                  <td><InterviewCell app={app} onAddDate={() => setModal({ application: app, focusInterview: true })} /></td>
                  <td>
                    <span className="row gap-12" style={{ justifyContent: "flex-end", paddingRight: 20 }}>
                      <button type="button" className="link-btn w-600" onClick={() => setModal({ application: app })} aria-label={`Edit ${app.job_title}`}>Edit</button>
                      {app.application_url
                        ? <a className="icon-btn" href={app.application_url} target="_blank" rel="noopener noreferrer" aria-label={`Open the original application page for ${app.job_title}`}><LuExternalLink /></a>
                        : <span className="icon-btn disabled" aria-hidden title="No link saved"><LuExternalLink /></span>}
                      <RowMenu onEdit={() => setModal({ application: app })} onDelete={() => setDeleting(app)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && data.applications.length === 0 && (
          <div style={{ padding: 20 }}>
            <EmptyState
              icon={LuClipboardList}
              title={filter === "ALL" ? "No applications yet" : `No applications marked ${statusLabel(filter)}`}
              text={filter === "ALL" ? "Add a job you applied to and follow its status and interview date here." : "Applications with this status are listed here."}
              action={<Button kind="secondary" icon={LuPlus} onClick={() => setModal({ application: null })}>Add application</Button>}
            />
          </div>
        )}
      </Card>
      {data && data.total > 0 && (
        <div style={{ marginTop: 12 }}>
          <Pager page={page} pageSize={PAGE_SIZE} total={data.total} shown={data.applications.length} onPage={setPage} noun={["application", "applications"]} />
        </div>
      )}
      <p className="row gap-6 t-12 c-txt3" style={{ marginTop: 14 }}><LuInfo style={{ width: 14, height: 14, color: "var(--mute)" }} />Statuses are updated by you. WorkWay doesn't send applications to employers — you apply on the job's original site.</p>

      {modal && (
        <ApplicationModal
          application={modal.application}
          focusInterview={modal.focusInterview}
          onClose={() => setModal(null)}
          onSaved={(_, text) => { setModal(null); refreshed(text); }}
          onDeleted={() => { setModal(null); refreshed("Application deleted."); }}
        />
      )}
      {deleting && (
        <Modal
          title="Delete this application?"
          sub={`${deleting.job_title} at ${deleting.company_name} and its history will be removed from your tracker.`}
          width={460}
          onClose={() => setDeleting(null)}
          footer={<><Button kind="secondary" onClick={() => setDeleting(null)} disabled={deleteBusy}>Keep it</Button><Button kind="danger" onClick={confirmDelete} loading={deleteBusy}>Delete</Button></>}
        >
          <div style={{ height: 4 }} />
        </Modal>
      )}
    </AppShell>
  );
}
