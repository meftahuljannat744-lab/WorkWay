// "Fields you are interested in": used to rank matching jobs higher.
import { useEffect, useState } from "react";
import { errorMessage } from "../../api/client";
import { categoriesApi, type CategoryOption } from "../../api/services";
import { Notice } from "../../components/ui";

const MAX = 10;

export default function InterestPicker() {
  const [options, setOptions] = useState<CategoryOption[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    Promise.all([categoriesApi.tree(), categoriesApi.interests()])
      .then(([tree, mine]) => { setOptions(tree.categories); setChosen(mine.map((m) => m.id)); setReady(true); })
      .catch((e) => setMessage({ kind: "error", text: errorMessage(e) }));
  }, []);

  const toggle = async (id: number) => {
    const next = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];
    if (next.length > MAX) return setMessage({ kind: "error", text: `Choose up to ${MAX} fields.` });
    setBusy(true);
    try {
      const saved = await categoriesApi.setInterests(next);
      setChosen(saved.map((m) => m.id));
      setMessage({ kind: "ok", text: "Saved." });
    } catch (e) {
      setMessage({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop: 16 }}>
      <p className="t-13 w-600 c-txt">Fields you are interested in <span className="c-txt3">(optional, up to {MAX})</span></p>
      <p className="t-12 c-txt3" style={{ margin: "2px 0 10px" }}>Jobs from these fields are ranked higher for you.</p>
      <div className="interest-grid">
        {options.map((c) => (
          <button key={c.id} type="button" disabled={!ready || busy} aria-pressed={chosen.includes(c.id)} className={`interest-chip${chosen.includes(c.id) ? " active" : ""}`} onClick={() => toggle(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      {message && <div style={{ marginTop: 10 }}><Notice kind={message.kind} compact>{message.text}</Notice></div>}
    </div>
  );
}
