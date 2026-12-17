// Reusable building blocks that mirror the WorkWay Figma components.
import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { LuCheck, LuChevronDown, LuCircleAlert, LuInfo, LuCircleCheck, LuPlug, LuX } from "react-icons/lu";
import type { IconType } from "react-icons";
import { PENDING } from "../../api/pending";

const cx = (...c: unknown[]) => c.filter(Boolean).join(" ");

// ---------------- Button ----------------
type BtnKind = "primary" | "secondary" | "danger" | "ghost" | "danger-ghost" | "dark";
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: BtnKind;
  icon?: IconType;
  size?: "sm" | "lg";
  block?: boolean;
  loading?: boolean;
};

export function Button({ kind = "primary", icon: Icon, size, block, loading, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx("btn", `btn-${kind}`, size && `btn-${size}`, block && "btn-block", className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="spinner" aria-hidden /> : Icon ? <Icon aria-hidden /> : null}
      {children}
    </button>
  );
}

// ---------------- Field wrapper ----------------
type FieldProps = {
  label?: ReactNode;
  required?: boolean;
  optional?: boolean;
  help?: ReactNode;
  error?: string | null;
  className?: string;
  htmlFor?: string;
  children: ReactNode;
};

export function Field({ label, required, optional, help, error, className, htmlFor, children }: FieldProps) {
  return (
    <div className={cx("field", className)}>
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="req"> *</span>}
          {optional && <span className="opt"> (optional)</span>}
        </label>
      )}
      {children}
      {(error || help) && <div className={cx("field-help", error && "is-error")}>{error || help}</div>}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { icon?: IconType; trail?: ReactNode; invalid?: boolean; small?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ icon: Icon, trail, invalid, small, className, ...rest }, ref) {
  return (
    <div className="input-wrap">
      {Icon && <Icon className="input-icon" aria-hidden />}
      <input
        ref={ref}
        className={cx("input", Icon && "has-icon", trail && "has-trail", invalid && "is-error", small && "input-sm", className)}
        {...rest}
      />
      {trail}
    </div>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { icon?: IconType; placeholder?: string; invalid?: boolean; small?: boolean };

export function Select({ icon: Icon, placeholder, invalid, small, className, children, value, ...rest }: SelectProps) {
  const empty = value === "" || value === undefined || value === null;
  return (
    <div className="input-wrap">
      {Icon && <Icon className="input-icon" aria-hidden />}
      <select
        className={cx("input", Icon && "has-icon", empty && placeholder && "placeholder", invalid && "is-error", small && "input-sm", className)}
        value={value ?? ""}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {children}
      </select>
      <LuChevronDown className="input-trail" aria-hidden />
    </div>
  );
}

export function Textarea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={cx("input", invalid && "is-error", className)} {...rest} />;
}

export function TrailIcon({ icon: Icon }: { icon: IconType }) {
  return <Icon className="input-trail" aria-hidden />;
}

// ---------------- Checkbox / radio / toggle ----------------
export function Checkbox({ label, checked, onChange, disabled, size }: { label: ReactNode; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; size?: number }) {
  return (
    <label className={cx("check", disabled && "is-disabled")} style={size ? { fontSize: size } : undefined}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} />
      <span className="check-box"><LuCheck /></span>
      <span>{label}</span>
    </label>
  );
}

export function Radio({ label, checked, onChange, name, disabled }: { label: ReactNode; checked: boolean; onChange?: () => void; name: string; disabled?: boolean }) {
  return (
    <label className={cx("check radio", disabled && "is-disabled")}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={() => onChange?.()} />
      <span className="radio-dot" />
      <span>{label}</span>
    </label>
  );
}

export function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx("toggle", on && "on")} disabled={disabled} onClick={() => onChange?.(!on)} />;
}

// ---------------- Tabs and filter pills ----------------
export function Tabs<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => (
        <button key={it.value} type="button" role="tab" aria-selected={it.value === value} className={cx("tab", it.value === value && "active")} onClick={() => onChange(it.value)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function FilterPills<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count?: number | string | null }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="filter-pills">
      {items.map((it) => (
        <button key={it.value} type="button" className={cx("filter-pill", it.value === value && "active")} onClick={() => onChange(it.value)}>
          {it.label}
          {it.count !== undefined && it.count !== null && <span className="count">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------------- Pills, tags, chips ----------------
export type Tone = "teal" | "blue" | "purple" | "amber" | "rose" | "green" | "slate";

export const Pill = ({ tone = "teal", children, h22, className, style }: { tone?: Tone | string; children: ReactNode; h22?: boolean; className?: string; style?: React.CSSProperties }) => (
  <span className={cx("pill", tone.startsWith("s-") ? tone : `k-${tone}`, h22 && "h22", className)} style={style}>{children}</span>
);

export const MatchPill = ({ value }: { value: number | null }) =>
  value === null ? <Pill tone="slate">—</Pill> : <Pill tone={value >= 80 ? "green" : value >= 70 ? "teal" : "slate"} style={{ minWidth: 56 }}>{value}%</Pill>;

const STATUS_TONE: Record<string, string> = {
  Applied: "s-gray", "Under Review": "s-blue", Shortlisted: "s-purple", Interview: "s-warn", Rejected: "s-red", Accepted: "s-green", Withdrawn: "s-mute",
  Published: "s-green", Draft: "s-txt3", Expired: "s-txt3", Archived: "s-mute", Active: "s-green", Suspended: "s-red", Verified: "s-green", "Not verified": "s-warn"
};
export const StatusTag = ({ status }: { status: string }) => <span className={cx("tag", STATUS_TONE[status] || "s-gray")}>{status}</span>;
export const Tag = ({ children, large }: { children: ReactNode; large?: boolean }) => <span className={cx("tag s-gray", large && "lg")}>{children}</span>;

export function Chip({ children, tone = "s-pri", icon: Icon, onRemove, removeLabel }: { children: ReactNode; tone?: string; icon?: IconType; onRemove?: () => void; removeLabel?: string }) {
  return (
    <span className={cx("chip", tone)}>
      {Icon && <Icon aria-hidden />}
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={removeLabel || "Remove"}>
          <LuX />
        </button>
      )}
    </span>
  );
}

// ---------------- Card pieces ----------------
export function Card({ className, children, style, id }: { className?: string; children: ReactNode; style?: React.CSSProperties; id?: string }) {
  return <section id={id} className={cx("card", className)} style={style}>{children}</section>;
}

export function CardHead({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card-head">
      <div>
        <h2 className="card-title">{title}</h2>
        {sub && <p className="card-sub">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function LogoTile({ icon: Icon, size = 40, tone = "slate", iconSize }: { icon: IconType; size?: number; tone?: Tone | string; iconSize?: number }) {
  return (
    <span className={cx("logo-tile", tone.startsWith("s-") ? tone : `k-${tone}`)} style={{ width: size, height: size }}>
      <Icon style={{ width: iconSize || size / 2, height: iconSize || size / 2 }} />
    </span>
  );
}

export function IconTile({ icon: Icon, tone = "teal" }: { icon: IconType; tone?: Tone }) {
  return <span className={`icon-tile k-${tone}`}><Icon /></span>;
}

export function Progress({ value, h8, color, track, style }: { value: number; h8?: boolean; color?: string; track?: string; style?: React.CSSProperties }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cx("progress", h8 && "h8")} style={{ background: track, ...style }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%`, background: color, minWidth: pct === 0 ? 0 : undefined }} />
    </div>
  );
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.375) }}>
      {src ? <img src={src} alt="" /> : ini}
    </span>
  );
}

// ---------------- Notices and states ----------------
export function Notice({ kind = "info", children, compact, action }: { kind?: "info" | "warn" | "ok" | "teal" | "error"; children: ReactNode; compact?: boolean; action?: ReactNode }) {
  const Icon = kind === "ok" ? LuCircleCheck : kind === "error" || kind === "warn" ? LuCircleAlert : LuInfo;
  return (
    <div className={cx("notice", kind, compact && "compact")} role={kind === "error" ? "alert" : undefined}>
      <Icon aria-hidden />
      <div className="notice-text">{children}</div>
      {action}
    </div>
  );
}

/** Marks a screen or section whose backend API is still to be built. */
export function PendingNote({ feature, children }: { feature: keyof typeof PENDING; children?: ReactNode }) {
  const f = PENDING[feature];
  return (
    <div className="pending-note">
      <LuPlug aria-hidden />
      <div>
        <b>Not connected yet:</b> {children || `${f.title} needs a backend API before it can show real data.`}{" "}
        <span className="c-txt3">Planned: <code>{f.endpoints[0].split("?")[0]}</code></span>
      </div>
    </div>
  );
}

export const PendingBadge = ({ children = "Coming soon" }: { children?: ReactNode }) => (
  <span className="pending-badge"><LuPlug style={{ width: 12, height: 12 }} />{children}</span>
);

export function EmptyState({ icon: Icon, title, text, action }: { icon: IconType; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon /></span>
      <div className="empty-title">{title}</div>
      {text && <div className="empty-text">{text}</div>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export const Loading = ({ text = "Loading…" }: { text?: string }) => (
  <div className="loading-block"><span className="spinner" aria-hidden />{text}</div>
);

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Notice kind="error" action={onRetry && <Button kind="secondary" size="sm" onClick={onRetry}>Try again</Button>}>
      {message}
    </Notice>
  );
}

// ---------------- Modal ----------------
export function Modal({ title, sub, width = 560, onClose, children, footer }: { title: ReactNode; sub?: ReactNode; width?: number; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" style={{ maxWidth: width }}>
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          {sub && <p className="modal-sub">{sub}</p>}
          <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close">
            <LuX style={{ width: 20, height: 20 }} />
          </button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Plain overlay for forms that already have their own card frame (Figma 06b forms). */
export function Overlay({ width = 620, onClose, children }: { width?: number; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" style={{ width: "100%", maxWidth: width }}>{children}</div>
    </div>
  );
}

export { cx };
