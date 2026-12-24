// Screen 21 "Admin – Jobs": list with status filters, publish, unpublish, archive and delete.
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LuBriefcase, LuPlus, LuSearch, LuTags, LuTrash2 } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { adminApi, type AdminJobRow } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, EmptyState, ErrorState, FilterPills, Input, Loading, Pill } from "../../components/ui";
import { formatDayMonth } from "../../lib/format";
import { useAsync, useDebounced } from "../../lib/hooks";
import { Pager } from "../jobs/jobParts";
import { JOB_STATUS } from "./adminParts";

export default function AdminJobsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const urlQuery = params.get("q") || "";
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState(urlQuery);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<number | null>(null);
  useEffect(() => { setQ(urlQuery); setPage(1); }, [urlQuery]);
  const term = useDebounced(q);
  const list = useAsync(() => adminApi.jobs({ status: filter === "ALL" ? "" : filter, q: term.trim(), page }), [filter, term, page]);
  const data = list.data;

  const run = async (job: AdminJobRow, work: () => Promise<unknown>, done: string) => {
    setBusy(job.id);
    try {
      await work();
      toast.ok(done);
      await list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppShell title="Jobs" admin>
      <PageHeader
        title="Jobs"
        sub="Add jobs, publish them and keep the list up to date."
        actions={<div className="row gap-10"><Button kind="secondary" icon={LuTags} onClick={() => navigate("/admin/categories")}>Categories</Button><Button icon={LuPlus} onClick={() => navigate("/admin/jobs/new")}>Add job</Button></div>}
      />
      <div className="row-between wrap gap-10">
        <FilterPills
          items={[["ALL", "All"], ["PUBLISHED", "Published"], ["DRAFT", "Draft"], ["EXPIRED", "Expired"], ["ARCHIVED", "Archived"]].map(([value, label]) => ({ value, label, count: data?.counts[value] ?? (data ? 0 : null) }))}
          value={filter}
          onChange={(v) => { setFilter(v); setPage(1); }}
        />
        <div style={{ width: 300, maxWidth: "100%" }}><Input small icon={LuSearch} placeholder="Search jobs or companies" aria-label="Search jobs" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      </div>
      {list.error && !data && <div style={{ marginTop: 16 }}><ErrorState message={list.error} onRetry={list.reload} /></div>}
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        <div className="table-scroll">
          <table className="table admin-table">
            <thead><tr><th>Job</th><th>Category</th><th>Deadline</th><th>Status</th><th>Added</th><th>Actions</th></tr></thead>
            <tbody>
              {data?.jobs.map((job) => (
                <tr key={job.id}>
                  <td><Link to={`/admin/jobs/${job.id}/edit`} className="cell-title">{job.job_title}</Link><div className="cell-sub">{job.company_name}</div></td>
                  <td>{job.category || "—"}</td>
                  <td>{job.deadline_at ? formatDayMonth(job.deadline_at) : "—"}</td>
                  <td><Pill tone={JOB_STATUS[job.status]?.[1]}>{JOB_STATUS[job.status]?.[0] || job.status}</Pill></td>
                  <td>{formatDayMonth(job.created_at)}</td>
                  <td>
                    <div className="row gap-8">
                      <Button kind="secondary" size="sm" onClick={() => navigate(`/admin/jobs/${job.id}/edit`)}>Edit</Button>
                      {job.status === "PUBLISHED" || job.status === "EXPIRED"
                        ? <Button kind="secondary" size="sm" loading={busy === job.id} onClick={() => run(job, () => adminApi.setJobStatus(job.id, "DRAFT"), "Job unpublished.")}>Unpublish</Button>
                        : <Button kind="secondary" size="sm" loading={busy === job.id} onClick={() => run(job, () => adminApi.setJobStatus(job.id, "PUBLISHED"), "Job published.")}>Publish</Button>}
                      {job.status !== "ARCHIVED" && <Button kind="secondary" size="sm" onClick={() => run(job, () => adminApi.setJobStatus(job.id, "ARCHIVED"), "Job archived.")}>Archive</Button>}
                      <button type="button" className="icon-btn" aria-label={`Delete ${job.job_title}`} onClick={() => window.confirm(`Delete "${job.job_title}"? Job seekers will no longer see it.`) && run(job, () => adminApi.deleteJob(job.id), "Job deleted.")}><LuTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.loading && !data && <Loading />}
        {data && data.jobs.length === 0 && <EmptyState icon={LuBriefcase} title="No jobs found" text="Add a job, or try a different search or filter." />}
      </Card>
      {data && data.total > 0 && <Pager showCount={false} page={page} pageSize={data.page_size} total={data.total} shown={data.jobs.length} onPage={setPage} />}
    </AppShell>
  );
}
