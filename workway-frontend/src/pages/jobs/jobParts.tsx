// Pieces shared by Find Jobs, Saved Jobs, Job Details and the Dashboard.
import { Link } from "react-router-dom";
import {
  LuBookmark, LuBriefcase, LuBuilding2, LuCalculator, LuCheck, LuChartBar, LuCode, LuGraduationCap, LuHeadset, LuPenLine, LuPenTool, LuPlus, LuTrendingUp, LuWrench, LuFactory, LuFlaskConical, LuHandHeart, LuHardHat, LuHeartPulse, LuLandmark, LuMegaphone, LuPalette, LuScale, LuSprout, LuTruck, LuUsers, LuUtensils
} from "react-icons/lu";
import type { IconType } from "react-icons";
import type { JobItem, JobSkillChip } from "../../api/services";
import { Button, Chip, LogoTile, MatchPill, Tag, type Tone } from "../../components/ui";
import { formatDayMonth, postedPhrase } from "../../lib/format";

// The Figma cards pick an icon and colour from the job's category.
const CATEGORY_LOOK: Record<string, [IconType, Tone]> = {
  "IT & Software": [LuCode, "blue"],
  Design: [LuPenTool, "purple"],
  "Data & Analytics": [LuChartBar, "amber"],
  Accounting: [LuCalculator, "green"],
  Sales: [LuTrendingUp, "rose"],
  "Customer service": [LuHeadset, "teal"],
  Admin: [LuBuilding2, "slate"],
  "Content & Writing": [LuPenLine, "purple"],
  Engineering: [LuWrench, "amber"],
  "Education & Training": [LuGraduationCap, "blue"],
  "Healthcare & Medical": [LuHeartPulse, "rose"],
  "Finance & Banking": [LuLandmark, "green"],
  "Business & Management": [LuBriefcase, "blue"],
  Marketing: [LuMegaphone, "purple"],
  "Human Resources": [LuUsers, "teal"],
  "Government & Public Sector": [LuLandmark, "slate"],
  "Creative Arts & Media": [LuPalette, "rose"],
  "Agriculture & Environment": [LuSprout, "green"],
  "Law & Legal": [LuScale, "amber"],
  "Hospitality & Tourism": [LuUtensils, "amber"],
  "Manufacturing & Production": [LuFactory, "slate"],
  "NGO & Development": [LuHandHeart, "teal"],
  "Research & Science": [LuFlaskConical, "purple"],
  "Logistics & Supply Chain": [LuTruck, "blue"],
  "Construction & Architecture": [LuHardHat, "amber"],
  "Skilled Trades": [LuWrench, "slate"]
};

export const jobLook = (category: string | null): [IconType, Tone] => (category && CATEGORY_LOOK[category]) || [LuBriefcase, "slate"];

export function JobLogo({ category, size = 56 }: { category: string | null; size?: number }) {
  const [Icon, tone] = jobLook(category);
  return <LogoTile icon={Icon} tone={tone} size={size} iconSize={Math.round(size * 0.43)} />;
}

export function SkillChip({ skill }: { skill: Pick<JobSkillChip, "name" | "matched"> }) {
  return skill.matched
    ? <Chip tone="s-pri" icon={LuCheck}>{skill.name}</Chip>
    : <Chip tone="s-warn" icon={LuPlus}>{skill.name}</Chip>;
}

export function deadlineText(job: Pick<JobItem, "deadline_at" | "is_expired">) {
  if (!job.deadline_at) return "No deadline";
  return job.is_expired ? `Closed ${formatDayMonth(job.deadline_at)}` : `Deadline ${formatDayMonth(job.deadline_at)}`;
}

export function JobCard({ job, onToggleSave, saving }: { job: JobItem; onToggleSave: (job: JobItem) => void; saving?: boolean }) {
  return (
    <article className="card job-card">
      <JobLogo category={job.category} />
      <div className="job-main">
        <h3 className="job-title"><Link to={`/jobs/${job.id}`}>{job.job_title}</Link></h3>
        <div className="job-sub">{job.company_name}{job.location ? ` · ${job.location}` : ""}</div>
        <div className="job-tags">
          {job.employment_types.map((t) => <Tag key={t}>{t}</Tag>)}
          {job.work_mode_label && <Tag>{job.work_mode_label}</Tag>}
          {job.salary && <span className="job-salary">{job.salary}</span>}
        </div>
        {job.skills.length > 0 && <div className="chips job-skills">{job.skills.map((s) => <SkillChip key={s.skill_id} skill={s} />)}</div>}
      </div>
      <div className="job-side">
        <div className="job-match">
          <span className="t-12 c-txt3">Match</span>
          <MatchPill value={job.match_percentage} />
          <button
            type="button"
            className={`bookmark${job.is_saved ? " on" : ""}`}
            aria-label={job.is_saved ? `Remove ${job.job_title} from saved jobs` : `Save ${job.job_title}`}
            aria-pressed={job.is_saved}
            disabled={saving}
            onClick={() => onToggleSave(job)}
          >
            <LuBookmark />
          </button>
        </div>
        <div className="job-dates">
          <span className={job.is_expired ? "c-red" : undefined}>{deadlineText(job)}</span>
          <span>{postedPhrase(job.posted_days_ago)}</span>
          <Link to={`/jobs/${job.id}`} className="w-600">View details</Link>
        </div>
      </div>
    </article>
  );
}

/** "Showing 1–10 of 24" with Previous / Next. Renders nothing when everything fits on one page. */
export function Pager({ page, pageSize, total, shown, onPage, noun = ["job", "jobs"], showCount = true }: { page: number; pageSize: number; total: number; shown: number; onPage: (page: number) => void; noun?: [string, string]; showCount?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (!showCount && pages <= 1) return null;
  return (
    <div className="pager">
      {showCount ? <span className="t-13 c-txt3">Showing {shown} of {total.toLocaleString("en-US")} {total === 1 ? noun[0] : noun[1]}</span> : <span />}
      {pages > 1 && (
        <span className="row gap-8">
          <Button kind="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
          <span className="t-13 c-txt3">Page {page} of {pages}</span>
          <Button kind="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
        </span>
      )}
    </div>
  );
}
