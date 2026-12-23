// Admin > Categories: add, rename, hide and delete job categories, subcategories and industries.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LuChevronRight, LuPlus } from "react-icons/lu";
import { errorMessage } from "../../api/client";
import { adminApi, type AdminCategory } from "../../api/services";
import { useToast } from "../../context/ToastContext";
import { AppShell, PageHeader } from "../../components/layout/Shells";
import { Button, Card, ErrorState, Input, Loading, Pill, Tabs } from "../../components/ui";
import { useAsync } from "../../lib/hooks";

export default function AdminCategoriesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"category" | "industry">("category");
  const [name, setName] = useState("");
  const [parent, setParent] = useState<number | null>(null);
  const [subName, setSubName] = useState("");
  const list = useAsync(() => adminApi.categories());
  const items = (tab === "category" ? list.data?.categories : list.data?.industries) || [];

  const run = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      toast.ok(done);
      await list.reload();
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    }
  };

  const add = async (e: FormEvent, parentId?: number) => {
    e.preventDefault();
    const value = (parentId ? subName : name).trim();
    if (!value) return;
    if (await run(() => adminApi.addCategory({ name: value, kind: tab, parent_id: parentId }), "Added.")) {
      if (parentId) setSubName(""); else setName("");
    }
  };

  const row = (c: AdminCategory, child = false) => (
    <div key={c.id} className={`category-row${child ? " child" : ""}`}>
      <span className="grow t-14 c-txt">{c.name}</span>
      <span className="t-12 c-txt3">{c.jobs_count} {c.jobs_count === 1 ? "job" : "jobs"}</span>
      {!c.is_active && <Pill tone="slate">Hidden</Pill>}
      {!child && tab === "category" && <Button kind="secondary" size="sm" onClick={() => { setParent(parent === c.id ? null : c.id); setSubName(""); }}>Add subcategory</Button>}
      <Button kind="secondary" size="sm" onClick={() => {
        const next = window.prompt("New name", c.name)?.trim();
        if (next && next !== c.name) run(() => adminApi.updateCategory(c.id, { name: next }), "Renamed.");
      }}>Rename</Button>
      <Button kind="secondary" size="sm" onClick={() => run(() => adminApi.updateCategory(c.id, { is_active: !c.is_active }), c.is_active ? "Hidden." : "Shown.")}>{c.is_active ? "Hide" : "Show"}</Button>
      <Button kind="secondary" size="sm" onClick={() => window.confirm(`Delete "${c.name}"?`) && run(() => adminApi.deleteCategory(c.id), "Deleted.")}>Delete</Button>
    </div>
  );

  return (
    <AppShell title="Jobs" admin>
      <div className="breadcrumb"><Link to="/admin/jobs">Jobs</Link><LuChevronRight /><b>Categories</b></div>
      <PageHeader title="Categories" sub="Fields, subcategories and industries used by jobs, filters, careers and user interests. Changes apply immediately." />
      <Tabs items={[{ value: "category", label: "Job categories" }, { value: "industry", label: "Industries" }]} value={tab} onChange={(v) => { setTab(v); setParent(null); }} />
      <Card className="card-pad" style={{ marginTop: 16 }}>
        <form className="row gap-10" onSubmit={add}>
          <div className="grow"><Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder={tab === "category" ? "New category, e.g. Aviation" : "New industry"} aria-label="New name" /></div>
          <Button type="submit" icon={LuPlus}>Add</Button>
        </form>
        {list.error && !list.data && <ErrorState message={list.error} onRetry={list.reload} />}
        {list.loading && !list.data && <Loading />}
        <div style={{ marginTop: 16 }}>
          {items.map((c) => (
            <div key={c.id}>
              {row(c)}
              {c.children.map((s) => row(s, true))}
              {parent === c.id && (
                <form className="row gap-10 category-row child" onSubmit={(e) => add(e, c.id)}>
                  <div className="grow"><Input small autoFocus value={subName} maxLength={120} onChange={(e) => setSubName(e.target.value)} placeholder={`New subcategory of ${c.name}`} aria-label="New subcategory" /></div>
                  <Button type="submit" size="sm">Add</Button>
                </form>
              )}
            </div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}
