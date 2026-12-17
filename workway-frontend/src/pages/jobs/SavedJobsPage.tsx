// Screen 10 "Saved Jobs": GET /api/saved-jobs with the All / Deadline soon / Expired tabs.
import { useState } from "react";
import { Link } from "react-router-dom";
import { LuBookmark } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { savedJobsApi, type JobItem } from "../../api/services";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, EmptyState, ErrorState, FilterPills, Loading, MatchPill, Notice, Pill, Tag } from "../../components/ui";
import { daysPhrase, formatDate, formatDayMonth } from "../../lib/format";
import { useAsync } from "../../lib/hooks";
import { notifyChanged } from "../../lib/unread";
import { JobLogo, Pager } from "./jobParts";

const PAGE_SIZE = 7;
type Tab = "all" | "soon" | "expired";

function DeadlineCell({ job }: { job: JobItem }) {
  if (!job.deadline_at) return <span className="c-mute">No deadline</span>;
  if (job.is_expired) return <><span className="c-txt2">{formatDayMonth(job.deadline_at)}</span> <Pill tone="slate" h22>Expired</Pill></>;
  const urgent = (job.days_left ?? 99) <= 7;
  return (
    <>
      <div className="c-txt">{formatDayMonth(job.deadline_at)}</div>
      <div className={`t-12 ${urgent ? "c-red" : "c-txt3"}`}>{daysPhrase(job.days_left)}</div>
    </>
  );
}

export default function SavedJobsPage() {
  const [filter, setFilter] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const saved = useAsync(() => savedJobsApi.list(filter, page, PAGE_SIZE), [filter, page]);
  const data = saved.data;

  const remove = async (job: JobItem) => {
    setRemoving(job.id);
    setMessage(null);
    try {
      await savedJobsApi.remove(job.id);
      // Go back a page when the last row of this page was removed.
      if (data && data.jobs.length === 1 && page > 1) setPage(page - 1);
      else await saved.reload();
      notifyChanged();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setRemoving(null);
    }
  };

  const choose = (tab: Tab) => { setFilter(tab); setPage(1); };

  return (
    <AppShell title="Saved Jobs">
      <PageHeader title="Saved jobs" sub="Jobs you saved to look at later. Saved jobs are separate from your applications." />
      <FilterPills
        items={[
          { value: "all", label: "All", count: data?.counts.all ?? null },
          { value: "soon", label: "Deadline soon", count: data?.counts.soon ?? null },
          { value: "expired", label: "Expired", count: data?.counts.expired ?? null }
        ]}
        value={filter}
        onChange={choose}
      />
      {message && <div style={{ marginTop: 12 }}><Notice kind="error">{message}</Notice></div>}
      <Card style={{ marginTop: 16, overflow: "hidden" }}>
        {saved.error && !data && <div style={{ padding: 20 }}><ErrorState message={saved.error} onRetry={saved.reload} /></div>}
        {saved.loading && !data && <Loading text="Loading saved jobs…" />}
        {data && data.jobs.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingLeft: 20, width: 310 }}>Job</th><th style={{ width: 130 }}>Location</th><th style={{ width: 120 }}>Type</th>
                <th style={{ width: 100 }}>Match</th><th style={{ width: 160 }}>Deadline</th><th>Saved on</th><th style={{ width: 150 }} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {data.jobs.map((job) => (
                <tr key={job.id} className={job.is_expired ? "row-muted" : undefined}>
                  <td style={{ paddingLeft: 20, height: 64 }}>
                    <div className="row gap-12">
                      <JobLogo category={job.category} size={36} />
                      <div>
                        <Link to={`/jobs/${job.id}`} className="cell-title">{job.job_title}</Link>
                        <div className="cell-sub">{job.company_name}</div>
                      </div>
                    </div>
                  </td>
                  <td>{job.location || <span className="c-mute">—</span>}</td>
                  <td>{job.employment_types[0] ? <Tag>{job.employment_types[0]}</Tag> : <span className="c-mute">—</span>}</td>
                  <td><MatchPill value={job.match_percentage} /></td>
                  <td><DeadlineCell job={job} /></td>
                  <td>{formatDate(job.saved_at)}</td>
                  <td>
                    <span className="row gap-8" style={{ justifyContent: "flex-end", paddingRight: 20 }}>
                      <Link to={`/jobs/${job.id}`} className="w-600">View</Link>
                      <button type="button" className="link-btn c-txt3" style={{ fontWeight: 500 }} disabled={removing === job.id} onClick={() => remove(job)} aria-label={`Remove ${job.job_title} from saved jobs`}>Remove</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && data.jobs.length === 0 && (
          <div style={{ padding: 20 }}>
            <EmptyState
              icon={LuBookmark}
              title={filter === "all" ? "No saved jobs yet" : filter === "soon" ? "No saved jobs closing soon" : "No expired saved jobs"}
              text={filter === "all" ? "Jobs you bookmark on Find Jobs are listed here with their deadline." : "Saved jobs appear here when this applies to them."}
              action={filter === "all" ? <Link to="/jobs"><Button kind="secondary">Find jobs</Button></Link> : undefined}
            />
          </div>
        )}
      </Card>
      {data && data.total > 0 && (
        <div style={{ marginTop: 12 }}>
          <Pager page={page} pageSize={PAGE_SIZE} total={data.total} shown={data.jobs.length} onPage={setPage} />
        </div>
      )}
    </AppShell>
  );
}
