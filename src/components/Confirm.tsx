import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowClockwise,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Backspace,
  DeviceMobile,
  Info,
  Receipt,
  Storefront,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import type { Outcome, Tx, TxStatus, TxType } from "../lib/store";
import { formatAmount, formatSSP, timeLabel } from "../lib/store";

/** Balance figure that animates from its previous value. */
export function AnimatedNumber({
  value,
  format = formatSSP,
  className = "",
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const previous = useRef(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      previous.current = value;
      setDisplay(value);
      return;
    }
    const from = previous.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 750);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else previous.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-5 pb-4 pt-5">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/12 bg-white text-ink transition hover:border-nile/40 hover:text-nile"
        >
          <ArrowLeft size={17} weight="bold" />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[19px] font-semibold leading-tight tracking-[-0.01em]">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-[13.5px] text-ink/55">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div role="tablist" aria-label="Options" className="flex gap-1 rounded-full border border-ink/10 bg-white p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-full px-3 py-2 text-[14px] font-semibold transition ${
              active ? "bg-nile text-white shadow-sm" : "text-ink/60 hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function AmountField({
  value,
  onChange,
  label = "Amount",
  hint,
  quick,
}: {
  value: string;
  onChange: (next: string) => void;
  label?: string;
  hint?: string;
  quick?: number[];
}) {
  return (
    <div>
      <label htmlFor="np-amount" className="np-label">
        {label}
      </label>
      <div className="mt-2 flex items-end gap-2 rounded-2xl border border-ink/15 bg-white px-4 py-3 transition focus-within:border-nile focus-within:ring-4 focus-within:ring-nile/10">
        <span className="font-display text-[17px] font-semibold leading-none text-ink/45">SSP</span>
        <input
          id="np-amount"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/[^\d]/g, "").slice(0, 7))}
          placeholder="0"
          className="w-full bg-transparent font-display text-[30px] font-semibold leading-none text-ink tabular-nums outline-none placeholder:text-ink/25"
        />
      </div>
      {hint ? <p className="mt-2 text-[13.5px] text-ink/55">{hint}</p> : null}
      {quick && quick.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {quick.map((amount) => {
            const active = value === String(amount);
            return (
              <button
                key={amount}
                type="button"
                onClick={() => onChange(String(amount))}
                className={`rounded-full border px-3.5 py-1.5 text-[14px] font-medium tabular-nums transition ${
                  active
                    ? "border-nile bg-nile text-white"
                    : "border-ink/15 bg-white text-ink hover:border-nile/40 hover:text-nile"
                }`}
              >
                {formatAmount(amount)}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function PinPad({
  onSubmit,
  busy = false,
  error = null,
  onCancel,
  prompt = "Enter your 4-digit PIN",
  footnote,
}: {
  onSubmit: (pin: string) => void;
  busy?: boolean;
  error?: string | null;
  onCancel?: () => void;
  prompt?: string;
  footnote?: string;
}) {
  const reduce = useReducedMotion();
  const [pin, setPin] = useState("");
  const [strikes, setStrikes] = useState(0);

  useEffect(() => {
    if (busy) setPin("");
  }, [busy]);

  useEffect(() => {
    if (busy || !error) return;
    setPin("");
    setStrikes((count) => {
      const next = count + 1;
      if (next >= 3 && onCancel) onCancel();
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, error]);

  const press = (key: string) => {
    if (busy) return;
    if (key === "back") {
      setPin((current) => current.slice(0, -1));
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    if (next.length === 4) onSubmit(next);
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "blank", "0", "back"];

  return (
    <div className="px-5 pb-6">
      <p className="text-[15px] font-medium text-ink/70">{prompt}</p>
      <div key={strikes} className={`mt-4 flex justify-center gap-3 ${strikes > 0 && error ? "pin-shake" : ""}`}>
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`size-3.5 rounded-full transition ${
              index < pin.length ? "scale-105 bg-nile" : "bg-ink/15"
            }`}
          />
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-3 flex items-start justify-center gap-1.5 text-center text-[13.5px] text-danger">
          <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}
      <div className="mt-5 grid grid-cols-3 gap-2.5">
        {keys.map((key) =>
          key === "blank" ? (
            <span key={key} aria-hidden="true" />
          ) : (
            <motion.button
              key={key}
              type="button"
              whileTap={reduce ? undefined : { scale: 0.94 }}
              onClick={() => press(key)}
              disabled={busy}
              aria-label={key === "back" ? "Delete last digit" : key}
              className="grid h-14 place-items-center rounded-2xl border border-ink/10 bg-white font-display text-[22px] font-semibold text-ink shadow-[0_1px_0_rgba(18,33,26,0.05)] transition hover:border-nile/35 hover:text-nile disabled:opacity-40"
            >
              {key === "back" ? <Backspace size={20} weight="bold" /> : key}
            </motion.button>
          ),
        )}
      </div>
      {busy ? (
        <p className="mt-4 text-center text-[13.5px] font-medium text-nile" role="status">
          Contacting the provider…
        </p>
      ) : (
        <p className="mt-4 text-center text-[13px] text-ink/45">
          {footnote ?? "Three wrong entries cancels this payment."}
        </p>
      )}
    </div>
  );
}

export function ReviewCard({
  amount,
  rows,
  note,
  footnote,
  title = "You are paying",
}: {
  amount: number;
  rows: { label: string; value: string }[];
  note?: string;
  footnote?: string;
  title?: string;
}) {
  return (
    <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-[0_18px_40px_-34px_rgba(18,33,26,0.6)]">
      <p className="np-label">{title}</p>
      <p className="mt-1.5 font-display text-[34px] font-semibold leading-none text-ink tabular-nums">
        {formatSSP(amount)}
      </p>
      <dl className="mt-4 space-y-2.5 border-t border-ink/10 pt-4">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 text-[15px]">
            <dt className="text-ink/55">{row.label}</dt>
            <dd className="text-right font-medium text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {note ? (
        <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[14px] text-ink/65">“{note}”</p>
      ) : null}
      {footnote ? (
        <p className="mt-3 flex gap-1.5 text-[13px] leading-snug text-ink/50">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>{footnote}</span>
        </p>
      ) : null}
    </div>
  );
}

export function ResultScreen({
  outcome,
  onDone,
  doneLabel = "Back to home",
  onRetry,
}: {
  outcome: Outcome;
  onDone: () => void;
  doneLabel?: string;
  onRetry?: () => void;
}) {
  const reduce = useReducedMotion();

  if (outcome.status === "failed") {
    return (
      <div className="flex flex-col px-5 pb-8 pt-12">
        <motion.div
          initial={reduce ? false : { scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="mx-auto grid size-20 place-items-center rounded-full bg-danger/10 text-danger"
        >
          <WarningCircle size={44} weight="duotone" />
        </motion.div>
        <h2 className="mt-5 text-center font-display text-[24px] font-semibold tracking-[-0.01em]">
          Payment declined
        </h2>
        <p role="alert" className="mx-auto mt-3 max-w-[310px] text-center text-[15px] leading-relaxed text-ink/65">
          {outcome.reason}
        </p>
        <div className="mt-8 space-y-3">
          {onRetry ? (
            <button type="button" onClick={onRetry} className="np-btn np-btn-primary w-full">
              <ArrowClockwise size={18} weight="bold" />
              Try again
            </button>
          ) : null}
          <button type="button" onClick={onDone} className="np-btn np-btn-ghost w-full">
            {doneLabel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col px-5 pb-8 pt-12">
      <motion.div
        initial={reduce ? false : { scale: 0.9 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto grid size-20 place-items-center rounded-full bg-nile/10 text-nile"
      >
        <svg viewBox="0 0 48 48" className="size-12" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" />
          <path
            d="M14 25.5 L21 32 L34 17"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={reduce ? "" : "check-draw"}
          />
        </svg>
      </motion.div>
      <h2 className="mt-5 text-center font-display text-[24px] font-semibold tracking-[-0.01em]">Payment complete</h2>
      <p className="mt-2 text-center font-display text-[32px] font-semibold text-ink tabular-nums">
        {formatSSP(outcome.tx.amount)}
      </p>
      <p className="mt-1 text-center text-[15px] text-ink/60">to {outcome.tx.toName}</p>
      <div className="mt-6 rounded-2xl border border-ink/10 bg-white p-4">
        <p className="np-label">New balance</p>
        <p className="mt-1 font-display text-[24px] font-semibold text-ink">
          <AnimatedNumber value={outcome.balance} />
        </p>
        <p className="mt-2 text-[13px] text-ink/45">Reference {outcome.tx.id.toUpperCase()}</p>
      </div>
      <button type="button" onClick={onDone} className="np-btn np-btn-primary mt-8 w-full">
        {doneLabel}
      </button>
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/45" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reduce ? { y: 0 } : { y: 64 }}
            animate={{ y: 0 }}
            exit={reduce ? { y: 0 } : { y: 64 }}
            transition={{ type: "spring", stiffness: 330, damping: 32 }}
            className="relative w-full max-w-[420px] rounded-t-[26px] border-t border-ink/10 bg-white px-5 pb-7 pt-3 shadow-[0_-24px_70px_-30px_rgba(18,33,26,0.65)]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[18px] font-semibold">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full bg-ink/5 text-ink/60 transition hover:bg-ink/10"
              >
                <X size={16} weight="bold" />
              </button>
            </div>
            <div className="mt-4 max-h-[70dvh] overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function StatusBadge({ status }: { status: TxStatus }) {
  const tone =
    status === "success" ? "bg-nile/10 text-nile" : status === "failed" ? "bg-danger/10 text-danger" : "bg-gold/25 text-[#7d5a0d]";
  const label = status === "success" ? "Success" : status === "failed" ? "Failed" : "Pending";
  return <span className={`rounded-full px-2 py-0.5 text-[12.5px] font-semibold ${tone}`}>{label}</span>;
}

function TxGlyph({ type, direction }: { type: TxType; direction: "in" | "out" }) {
  if (type === "topup") return <DeviceMobile size={18} weight="duotone" />;
  if (type === "bill") return <Receipt size={18} weight="duotone" />;
  if (type === "merchant") return <Storefront size={18} weight="duotone" />;
  return direction === "in" ? <ArrowDownLeft size={18} weight="bold" /> : <ArrowUpRight size={18} weight="bold" />;
}

export function TxRow({
  tx,
  title,
  direction,
  onSelect,
}: {
  tx: Tx;
  title: string;
  direction: "in" | "out";
  onSelect?: (tx: Tx) => void;
}) {
  const failed = tx.status === "failed";
  return (
    <button
      type="button"
      onClick={() => onSelect?.(tx)}
      className="flex w-full items-center gap-3 rounded-2xl px-1.5 py-2.5 text-left transition hover:bg-white"
    >
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-xl ${
          direction === "in" ? "bg-nile/10 text-nile" : "bg-ink/[0.06] text-ink/70"
        }`}
      >
        <TxGlyph type={tx.type} direction={direction} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] font-medium ${failed ? "text-ink/60" : "text-ink"}`}>{title}</span>
        <span className="mt-1 flex items-center gap-1.5 text-[13px] text-ink/50">
          <span>{timeLabel(tx.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <StatusBadge status={tx.status} />
        </span>
      </span>
      <span
        className={`shrink-0 font-display text-[15px] font-semibold tabular-nums ${
          failed ? "text-ink/35 line-through" : direction === "in" ? "text-nile" : "text-ink"
        }`}
      >
        {direction === "in" ? "+" : "−"}
        {formatAmount(tx.amount)}
      </span>
    </button>
  );
}

const typeLabels: Record<TxType, string> = {
  send: "Money sent",
  bill: "Bill payment",
  merchant: "Merchant payment",
  topup: "Airtime top-up",
};

export function ReceiptSheet({ tx, onClose }: { tx: Tx | null; onClose: () => void }) {
  return (
    <Sheet open={Boolean(tx)} onClose={onClose} title="Receipt">
      {tx ? (
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="np-label">{typeLabels[tx.type]}</p>
              <p className="mt-1.5 font-display text-[30px] font-semibold text-ink tabular-nums">
                {formatSSP(tx.amount)}
              </p>
            </div>
            <StatusBadge status={tx.status} />
          </div>
          <dl className="mt-4 space-y-2.5 border-t border-ink/10 pt-4 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink/55">{tx.type === "merchant" ? "Merchant" : "Paid to"}</dt>
              <dd className="text-right font-medium">{tx.toName}</dd>
            </div>
            {tx.toPhone ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Number</dt>
                <dd className="text-right font-medium tabular-nums">{tx.toPhone}</dd>
              </div>
            ) : null}
            {tx.note ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Note</dt>
                <dd className="text-right font-medium">{tx.note}</dd>
              </div>
            ) : null}
            {tx.reference ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Reference</dt>
                <dd className="text-right font-medium">{tx.reference}</dd>
              </div>
            ) : null}
            {tx.network ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Network</dt>
                <dd className="text-right font-medium">{tx.network}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-ink/55">Date</dt>
              <dd className="text-right font-medium">
                {new Date(tx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} ·{" "}
                {timeLabel(tx.createdAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink/55">Transaction ID</dt>
              <dd className="text-right font-medium text-[13px]">{tx.id.toUpperCase()}</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-canvas px-3 py-2.5 text-[13px] leading-snug text-ink/55">
            Demo receipt. No real provider was contacted and no money moved outside this browser.
          </p>
        </div>
      ) : null}
    </Sheet>
  );
}