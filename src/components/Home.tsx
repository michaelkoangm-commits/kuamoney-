import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowUpRight,
  CaretRight,
  Copy,
  DeviceMobile,
  Eye,
  EyeSlash,
  Storefront,
  WarningCircle,
} from "@phosphor-icons/react";
import type { PayRequest, Tx } from "../lib/store";
import { formatSSP, timeLabel, useWallet, type Outcome } from "../lib/store";
import { AnimatedNumber, PinPad, ReceiptSheet, ResultScreen, ReviewCard, Sheet, TxRow } from "./Confirm";

export type HomeTarget = "send" | "pay" | "topup" | "activity";

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function HomeScreen({ onNavigate }: { onNavigate: (target: HomeTarget) => void }) {
  const { session, transactionsFor, pendingRequestsFor, payRequest } = useWallet();
  const [hidden, setHidden] = useState(false);
  const [selected, setSelected] = useState<Tx | null>(null);
  const [request, setRequest] = useState<PayRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!session) return null;

  const history = transactionsFor(session.phone);
  const recent = history.slice(0, 3);
  const pending = pendingRequestsFor(session.phone);

  if (outcome) {
    return (
      <ResultScreen
        outcome={outcome}
        doneLabel="Back to home"
        onRetry={() => setOutcome(null)}
        onDone={() => {
          setOutcome(null);
          setRequest(null);
        }}
      />
    );
  }

  const confirmRequest = async (pin: string) => {
    if (!request) return;
    if (pin !== session.pin) {
      toast.error("That PIN is not correct");
      return;
    }
    setBusy(true);
    try {
      const result = await payRequest(request.id);
      setBusy(false);
      if (result.status === "success") {
        setRequest(null);
        setOutcome(result);
      } else {
        toast.error(result.reason);
      }
    } catch {
      setBusy(false);
      toast.error("The payment could not be completed. Try again.");
    }
  };

  return (
    <div className="pb-5">
      <div className="flex items-end justify-between px-5 pt-5">
        <div>
          <p className="np-label">NilePay wallet</p>
          <h1 className="mt-1 font-display text-[21px] font-semibold leading-tight tracking-[-0.01em]">
            Hello, {session.name.split(" ")[0]}
          </h1>
        </div>
        <span className="grid size-10 place-items-center rounded-full bg-nile/10 font-display text-[15px] font-semibold text-nile">
          {initialsOf(session.name)}
        </span>
      </div>

      <div className="px-5 pt-4">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-nile to-nile-deep p-5 text-white shadow-[0_24px_50px_-32px_rgba(10,79,46,0.95)]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-14 size-40 rounded-full bg-gold/15" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.13em] text-white/60">Available balance</p>
              <button
                type="button"
                onClick={() => setHidden((value) => !value)}
                aria-label={hidden ? "Show balance" : "Hide balance"}
                className="text-white/70 transition hover:text-white"
              >
                {hidden ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="mt-2 font-display text-[36px] font-semibold leading-none tabular-nums">
              {hidden ? "SSP ••••••" : <AnimatedNumber value={session.balance} />}
            </p>
            <div className="mt-4 flex items-center justify-between text-[13px] text-white/70">
              <span className="tabular-nums">{session.phone}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 font-medium">Demo wallet</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5 px-5">
        {(
          [
            { label: "Send", target: "send", icon: ArrowUpRight, tone: "bg-nile/10 text-nile" },
            { label: "Pay", target: "pay", icon: Storefront, tone: "bg-gold/25 text-[#8a6412]" },
            { label: "Top up", target: "topup", icon: DeviceMobile, tone: "bg-ink/[0.07] text-ink/75" },
          ] as const
        ).map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => onNavigate(action.target)}
              className="flex flex-col items-center gap-2 rounded-2xl border border-ink/10 bg-white px-2 py-3.5 transition hover:-translate-y-0.5 hover:border-nile/35 hover:shadow-[0_14px_26px_-22px_rgba(18,33,26,0.7)]"
            >
              <span className={`grid size-10 place-items-center rounded-xl ${action.tone}`}>
                <Icon size={20} weight="bold" />
              </span>
              <span className="text-[14px] font-semibold">{action.label}</span>
            </button>
          );
        })}
      </div>

      {pending.length > 0 ? (
        <div className="px-5 pt-5">
          {pending.map((item) => (
            <div key={item.id} className="rounded-2xl border border-gold/60 bg-gold-soft p-4">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#8a6412]">
                Payment request
              </p>
              <p className="mt-1 text-[15px] font-semibold text-ink">{item.merchantName}</p>
              <p className="mt-0.5 text-[13.5px] text-ink/60">
                {item.note ?? "No note"} · {timeLabel(item.createdAt)}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="font-display text-[22px] font-semibold tabular-nums">{formatSSP(item.amount)}</span>
                <button
                  type="button"
                  onClick={() => setRequest(item)}
                  className="np-btn np-btn-gold px-4 py-2 text-[14px]"
                >
                  Review & pay
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-6 px-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[16px] font-semibold">Recent activity</h2>
          <button
            type="button"
            onClick={() => onNavigate("activity")}
            className="flex items-center gap-0.5 text-[13.5px] font-semibold text-nile"
          >
            See all
            <CaretRight size={13} weight="bold" />
          </button>
        </div>
        <div className="mt-2">
          {recent.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink/15 px-4 py-6 text-center text-[14px] text-ink/55">
              Your first payment will appear here. Send money, pay a bill or top up airtime.
            </p>
          ) : (
            <div className="divide-y divide-ink/8">
              {recent.map((tx) => (
                <TxRow
                  key={tx.id}
                  tx={tx}
                  direction={tx.fromPhone === session.phone ? "out" : "in"}
                  title={tx.fromPhone === session.phone ? tx.toName : `From ${tx.toName}`}
                  onSelect={setSelected}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="px-5 pt-5 text-[13px] leading-relaxed text-ink/45">
        Free between NilePay wallets. Payments are simulated on this device for the demo build.
      </p>

      <Sheet open={Boolean(request)} onClose={() => setRequest(null)} title="Pay payment request">
        {request ? (
          <div>
            <ReviewCard
              title="Requested"
              amount={request.amount}
              rows={[
                { label: "Merchant", value: request.merchantName },
                { label: "Number", value: request.merchantPhone },
                { label: "Note", value: request.note ?? "No note" },
                { label: "Fee", value: "Free" },
              ]}
              footnote="Demo build: amounts ending in 13 simulate a provider decline."
            />
            <div className="-mx-5 mt-2 border-t border-ink/10 pt-1">
              <PinPad prompt="Enter your PIN to approve" busy={busy} onSubmit={confirmRequest} onCancel={() => setRequest(null)} />
            </div>
          </div>
        ) : null}
      </Sheet>

      <ReceiptSheet tx={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export function MerchantHome({ onNavigate }: { onNavigate: (target: "incoming") => void }) {
  const { session, transactionsFor, createPayRequest } = useWallet();
  const [customerPhone, setCustomerPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Tx | null>(null);

  if (!session) return null;

  const incoming = transactionsFor(session.phone).filter(
    (tx) => tx.type === "merchant" && tx.toPhone === session.phone,
  );
  const recent = incoming.slice(0, 3);

  const copyCode = async () => {
    if (!session.code) return;
    try {
      await navigator.clipboard.writeText(session.code);
      toast.success("Payment code copied");
    } catch {
      toast.error("This browser would not let us copy the code");
    }
  };

  const requestPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await createPayRequest({ customerPhone, amount: Number(amount), note });
    setBusy(false);
    if (result.ok) {
      toast.success("Request saved — it now shows on the customer's home screen");
      setAmount("");
      setNote("");
    } else {
      setError("error" in result ? result.error : "The request could not be saved.");
    }
  };

  return (
    <div className="pb-5">
      <div className="flex items-end justify-between px-5 pt-5">
        <div>
          <p className="np-label">Merchant wallet</p>
          <h1 className="mt-1 font-display text-[21px] font-semibold leading-tight tracking-[-0.01em]">
            {session.businessName ?? session.name}
          </h1>
        </div>
        <span className="rounded-full bg-nile/10 px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-nile">
          Open
        </span>
      </div>

      <div className="px-5 pt-4">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-nile to-nile-deep p-5 text-white shadow-[0_24px_50px_-32px_rgba(10,79,46,0.95)]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-14 size-40 rounded-full bg-gold/15" />
          <div className="relative">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.13em] text-white/60">Collected today</p>
            <p className="mt-2 font-display text-[36px] font-semibold leading-none tabular-nums">
              <AnimatedNumber value={session.balance} />
            </p>
            <p className="mt-4 text-[13px] text-white/70">
              {incoming.length} merchant payment{incoming.length === 1 ? "" : "s"} received · {session.phone}
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="rounded-2xl border border-gold/60 bg-gold-soft p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#8a6412]">Payment code</p>
              <p className="mt-1 font-display text-[26px] font-semibold tracking-[0.16em] text-ink">{session.code}</p>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="flex items-center gap-1.5 rounded-xl border border-[#8a6412]/30 bg-white/70 px-3 py-2 text-[13px] font-semibold text-[#8a6412] transition hover:bg-white"
            >
              <Copy size={15} weight="bold" />
              Copy
            </button>
          </div>
          <p className="mt-2 text-[13px] text-ink/60">Customers type this code in Pay → Merchants.</p>
        </div>
      </div>

      <form onSubmit={requestPayment} className="mt-5 px-5">
        <h2 className="font-display text-[16px] font-semibold">Request by phone</h2>
        <div className="mt-2.5 space-y-2.5">
          <div>
            <label htmlFor="req-phone" className="np-label">
              Customer number
            </label>
            <input
              id="req-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="0920 000 001"
              className="np-input mt-1.5 tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="req-amount" className="np-label">
                Amount (SSP)
              </label>
              <input
                id="req-amount"
                inputMode="numeric"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, "").slice(0, 7))}
                placeholder="1500"
                className="np-input mt-1.5 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="req-note" className="np-label">
                Note (optional)
              </label>
              <input
                id="req-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Maize flour"
                className="np-input mt-1.5"
              />
            </div>
          </div>
          {error ? (
            <p role="alert" className="flex items-start gap-1.5 text-[13.5px] text-danger">
              <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}
          <button type="submit" disabled={busy} className="np-btn np-btn-primary w-full">
            {busy ? "Saving request…" : "Send request"}
          </button>
        </div>
      </form>

      <div className="mt-6 px-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[16px] font-semibold">Recent payments in</h2>
          <button
            type="button"
            onClick={() => onNavigate("incoming")}
            className="flex items-center gap-0.5 text-[13.5px] font-semibold text-nile"
          >
            See all
            <CaretRight size={13} weight="bold" />
          </button>
        </div>
        <div className="mt-2">
          {recent.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink/15 px-4 py-6 text-center text-[14px] text-ink/55">
              No merchant payments yet. Share your code or send a request.
            </p>
          ) : (
            <div className="divide-y divide-ink/8">
              {recent.map((tx) => (
                <TxRow key={tx.id} tx={tx} title={tx.toName} direction="in" onSelect={setSelected} />
              ))}
            </div>
          )}
        </div>
      </div>

      <ReceiptSheet tx={selected} onClose={() => setSelected(null)} />
    </div>
  );
}