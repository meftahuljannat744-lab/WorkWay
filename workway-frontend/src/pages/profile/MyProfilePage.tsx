// Screen 18 "My Profile" — read view of everything saved in "Set Up Your Profile".
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuAward, LuEye, LuFileText, LuFolderGit2, LuGraduationCap, LuMail, LuMapPin, LuPencil, LuPhone, LuTarget, LuTrash2, LuUpload, LuBriefcase } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { learningApi, profileApi, type Roadmap } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Avatar, Button, Card, ErrorState, Loading, LogoTile, Modal, Overlay, Progress } from "../../components/ui";
import { fileSize, formatDate, levelLabel } from "../../lib/format";
import { openBlob, useAsync } from "../../lib/hooks";
import { CvForm, addressText, describeEntry, type EntryKind } from "./parts";

async function loadProfile() {
  const [profile, educations, experiences, projects, certifications, skills, goal, cv, addresses] = await Promise.all([
    profileApi.get(),
    profileApi.educations.list(),
    profileApi.experiences.list(),
    profileApi.projects.list(),
    profileApi.certifications.list(),
    profileApi.skills(),
    profileApi.careerGoal(),
    profileApi.cv(),
    profileApi.addresses()
  ]);
  return { profile, educations, experiences, projects, certifications, skills, goal, cv, addresses };
}

export default function MyProfilePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { photoUrl } = useAuth();
  const state = useAsync(loadProfile);
  const roadmap = useAsync(() => learningApi.roadmap());
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (state.error) return <AppShell title="My Profile"><ErrorState message={state.error} onRetry={state.reload} /></AppShell>;
  if (!state.data) return <AppShell title="My Profile"><Loading /></AppShell>;
  const d = state.data;
  const p = d.profile;
  const r = roadmap.data && (roadmap.data as any).roadmap ? (roadmap.data as Roadmap) : null;
  const primary = d.addresses.find((a) => a.is_primary) || d.addresses[0];
  const location = p.current_location_text || (primary ? primary.district_name || addressText(primary) : "");
  const missing = Object.entries(p.profile_completion_parts || {}).filter(([, v]) => !v).map(([k]) => k.replace("_", " "));

  const edit = () => navigate("/setup-profile");

  const section = (kind: EntryKind, title: string, icon: any, tone: string, list: any[], empty: string, addLabel: string) => (
    <Card className="mp-section">
      <div className="row-between"><h2 className="card-title">{title}</h2><Link to="/setup-profile" className="t-13 w-500">{list.length ? "Edit" : addLabel}</Link></div>
      {list.length === 0 ? (
        <div className="dashed-box" style={{ marginTop: 14 }}>{empty}</div>
      ) : (
        <div className="mp-items">
          {list.map((e) => {
            const info = describeEntry(kind, e);
            return (
              <div key={e.id} className="mp-item">
                <LogoTile icon={icon} tone={tone as any} size={40} />
                <div className="grow">
                  <div className="t-14 w-600 c-txt">{info.title}</div>
                  {info.sub && <div className="t-13 c-txt3">{info.sub}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  const view = async () => {
    setViewing(true);
    try { openBlob(await profileApi.cvFile()); } catch (e) { toast.error(errorMessage(e)); } finally { setViewing(false); }
  };

  const deleteCv = async () => {
    setDeleting(true);
    try {
      await profileApi.deleteCv();
      setDeleteOpen(false);
      toast.ok("CV deleted.");
      await state.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell title="My Profile">
      <PageHeader title="My profile" sub="Keep your profile up to date to get better job matches." actions={<Button icon={LuPencil} onClick={edit}>Edit profile</Button>} />

      <Card className="mp-header">
        <Avatar name={p.full_name} src={photoUrl} size={80} />
        <div className="grow">
          <h2 className="t-20">{p.full_name}</h2>
          <p className="t-14 c-txt2">{d.goal ? `Career goal: ${(d.goal as any).title}` : p.professional_title || "No career goal yet"}</p>
          <div className="mp-meta">
            {location && <span><LuMapPin />{location}</span>}
            <span><LuMail />{p.email}</span>
            {p.mobile && <span><LuPhone />{p.mobile}</span>}
          </div>
        </div>
        <div className="mp-completion">
          <div className="row-between"><span className="t-13 w-500 c-txt">Profile completion</span><span className="t-13 w-700" style={{ color: "var(--pri-d)" }}>{p.profile_completion}%</span></div>
          <Progress value={p.profile_completion} h8 style={{ marginTop: 6 }} />
          <p className="t-12 c-txt3" style={{ marginTop: 10 }}>{missing.length ? `Add: ${missing.join(", ")}` : "All 4 parts complete"}</p>
        </div>
      </Card>

      <div className="split" style={{ marginTop: 16 }}>
        <div className="stack">
          {section("educations", "Education", LuGraduationCap, "blue", d.educations, "No education added yet.", "+ Add education")}
          <Card className="mp-section">
            <div className="row-between"><h2 className="card-title">Skills</h2><Link to="/setup-profile" className="t-13 w-500">+ Add skill</Link></div>
            {d.skills.length ? (
              <div className="chips" style={{ marginTop: 16 }}>
                {d.skills.map((s) => <span key={s.skill_id} className="chip s-gray" style={{ fontSize: 13 }} title={s.proficiency ? levelLabel(s.proficiency) : undefined}>{s.skill_name}</span>)}
              </div>
            ) : <div className="dashed-box" style={{ marginTop: 14 }}>No skills added yet.</div>}
          </Card>
          {section("experiences", "Work experience", LuBriefcase, "amber", d.experiences, "No experience added yet. Internships and part-time work count too.", "+ Add experience")}
          {section("projects", "Projects", LuFolderGit2, "purple", d.projects, "No projects added yet.", "+ Add project")}
          {section("certifications", "Certifications", LuAward, "amber", d.certifications, "No certifications added yet.", "+ Add certification")}
        </div>

        <div className="stack">
          <Card className="card-pad">
            <h2 className="card-title">CV / Resume</h2>
            {d.cv ? (
              <div className="mp-cv">
                <LogoTile icon={LuFileText} tone="s-red" size={40} />
                <div className="grow">
                  <div className="t-14 w-600 c-txt ellipsis">{d.cv.file_name}</div>
                  <div className="t-12 c-txt3">Uploaded {formatDate(d.cv.uploaded_at)}  ·  {fileSize(d.cv.file_size)}</div>
                </div>
              </div>
            ) : <div className="dashed-box" style={{ marginTop: 14 }}>No CV uploaded yet.</div>}
            <div className="row gap-8" style={{ marginTop: 20 }}>
              {d.cv && <Button kind="secondary" size="sm" icon={LuEye} onClick={view} loading={viewing}>View</Button>}
              <Button kind="secondary" size="sm" icon={LuUpload} onClick={() => setUploadOpen(true)}>{d.cv ? "Replace" : "Upload"}</Button>
              {d.cv && <Button kind="danger-ghost" size="sm" icon={LuTrash2} onClick={() => setDeleteOpen(true)}>Delete</Button>}
            </div>
            <p className="t-12 c-mute" style={{ marginTop: 14 }}>PDF only, up to 5 MB. Optional.</p>
          </Card>

          <Card className="card-pad">
            <div className="row-between"><h2 className="card-title">Career goal</h2><Link to="/setup-profile" className="t-13 w-500">Update</Link></div>
            <div className="row gap-12" style={{ marginTop: 16 }}>
              <LogoTile icon={LuTarget} tone="s-pri" size={40} />
              <div>
                <div className="t-14 w-600 c-txt">{d.goal ? (d.goal as any).title : "Not chosen yet"}</div>
                <div className="t-13 c-txt3">{r ? `Roadmap: ${r.progress.percentage}% complete` : <Link to="/learning/choose">Start a learning roadmap</Link>}</div>
              </div>
            </div>
          </Card>

          <Card className="card-pad">
            <div className="row-between"><h2 className="card-title">Personal information</h2><Link to="/setup-profile" className="t-13 w-500">Edit</Link></div>
            <dl className="kv mp-kv">
              <div><dt>Full name</dt><dd>{p.full_name}</dd></div>
              <div><dt>Email</dt><dd>{p.email}</dd></div>
              <div><dt>Mobile</dt><dd>{p.mobile || "—"}</dd></div>
              <div><dt>Location</dt><dd>{location || "—"}</dd></div>
              <div><dt>Email verified</dt><dd className="c-green">Yes</dd></div>
            </dl>
          </Card>
        </div>
      </div>

      {deleteOpen && (
        <Modal
          title="Delete your CV?"
          sub="Your CV file will be removed. Job matches will use the skills in your profile until you upload a new one."
          width={480}
          onClose={() => !deleting && setDeleteOpen(false)}
          footer={<><Button kind="secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>Keep CV</Button><Button kind="danger" onClick={deleteCv} loading={deleting}>Delete CV</Button></>}
        >
          <div style={{ height: 4 }} />
        </Modal>
      )}

      {uploadOpen && (
        <Overlay onClose={() => setUploadOpen(false)}>
          <CvForm hasCv={!!d.cv} onCancel={() => setUploadOpen(false)} onSaved={async (m) => { setUploadOpen(false); toast.ok(m); await state.reload(); }} />
        </Overlay>
      )}
    </AppShell>
  );
}
