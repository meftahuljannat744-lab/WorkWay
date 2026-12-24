// "Recommend jobs for me": AI picks when the backend has an AI key, otherwise skill matching.
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage } from "../../api/client";
import { Button, Card, Notice } from "../../components/ui";

type Result = {
  engine: "AI" | "RULES";
  recommendations: { id: number; job_title: string; company_name: string; match_percentage: number | null; reason: string }[];
};

export function RecommendedJobs() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await api.post<Result>("/jobs/recommendations"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ padding: 16, marginTop: 14 }}>
      <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h3 className="t-14 w-600">Recommended for you</h3>
          <p className="t-12 c-txt3" style={{ marginTop: 2 }}>
            {!result ? "Based on your skills and the fields you follow." : result.engine === "AI" ? "Chosen by AI from current openings." : "Ranked by your skills and interests."}
          </p>
        </div>
        <Button kind="secondary" loading={busy} onClick={load}>{result ? "Refresh" : "Recommend jobs for me"}</Button>
      </div>
      {error && <div style={{ marginTop: 10 }}><Notice kind="error" compact>{error}</Notice></div>}
      {result && result.recommendations.length === 0 && <p className="t-13" style={{ marginTop: 10 }}>There are no open jobs to recommend yet.</p>}
      {result?.recommendations.map((job) => (
        <div key={job.id} className="rec-item" style={{ marginTop: 12 }}>
          <Link to={`/jobs/${job.id}`} className="t-14 w-600">{job.job_title}</Link>
          <span className="t-13 c-txt2"> · {job.company_name}{job.match_percentage !== null ? ` · ${job.match_percentage}% match` : ""}</span>
          <p className="t-12 c-txt3" style={{ marginTop: 2 }}>{job.reason}</p>
        </div>
      ))}
    </Card>
  );
}
