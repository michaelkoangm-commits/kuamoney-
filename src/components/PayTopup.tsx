import { useState } from "react";
import { toast } from "sonner";
import { billers, merchants, networks, type Biller, type MerchantInfo, type Network } from "../data/seed";
import type { Outcome } from "../lib/store";
import { formatSSP, useWallet } from "../lib/store";
import { AmountField, PinPad, ResultScreen, ReviewCard, ScreenHeader, Segmented } from "./Confirm";

type PayTab = "bills" | "merchants";
type PayStep = "choose" | "details" | "review" | "pin" | "result";

export function PayFlow({ onExit }: { onExit: () => void }) {
  const { session, payBill, payMerchant } = useWallet();
  const [tab, setTab] = useState<PayTab>("bills");
  const [step, setStep] = useState<PayStep>("choose");
  const [biller, setBiller] = useState<Biller | null>(null);
  const [merchant, setMerchant] = useState<MerchantInfo | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!session) return null;

  const amountValue = Number(amount || "0");
  const payeeName = tab === "bills" ? biller?.name ?? "" : merchant?.name ?? "";

  const findMerchant = () => {
    const found = merchants.find((entry) => entry.code.toUpperCase() === code.trim().toUpperCase());
    if (!found) {
      setCodeError("No merchant uses that code. Try ACHOL7, JUBAM2 or NILEPH.");
      return;
    }
    setCodeError(null);
    setMerchant(found);
    setAmount("");
    setStep("details");
  };

  const handlePay = async (pin: string) => {
    setPinError(null);
    if (pin !== session.pin) {
      setPinError("That PIN is not correct.");
      return;
    }
    setBusy(true);
    try {
      const result =
        tab === "bills"
          ? await payBill({ biller: biller?.name ?? "Biller", reference, amount: amountValue })
          : await payMerchant({ merchantPhone: merchant?.phone, amount: amountValue, note });
      setBusy(false);
      setOutcome(result);
      setStep("result");
    } catch {
      setBusy(false);
      toast.error("The payment could not be completed. Try again.");
    }
  };

  if (step === "result" && outcome) {
    return (
      <ResultScreen
        outcome={outcome}
        onDone={onExit}
        onRetry={() => {
          setOutcome(null);
          setStep("details");
        }}
      />
    );
  }

  if (step === "choose") {
    return (
      <div className="pb-6">
        <ScreenHeader title="Pay" subtitle="Bills and shop payments" onBack={onExit} />
        <div className="px-5">
          <Segmented
            value={tab}
            onChange={(next) => {
              setTab(next);
              setCode("");
              setCodeError(null);
            }}
            options={[
              { value: "bills", label: "Bills" },
              { value: "merchants", label: "Merchants" },
            ]}
          />

          {tab === "bills" ? (
            <div className="mt-4 grid gap-2.5">
              {billers.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setBiller(entry);
                    setAmount("");
                    setReference("");
                    setStep("details");
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-nile/35 hover:shadow-[0_14px_26px_-22px_rgba(18,33,26,0.7)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{entry.name}</span>
                    <span className="block text-[13px] text-ink/50">{entry.category}</span>
                  </span>
                  <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[12.5px] font-medium text-ink/55">
                    {entry.referenceLabel}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <div className="grid gap-2.5">
                {merchants.map((entry) => (
                  <button
                    key={entry.code}
                    type="button"
                    onClick={() => {
                      setMerchant(entry);
                      setAmount("");
                      setStep("details");
                    }}
                    className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-[0_14px_26px_-22px_rgba(18,33,26,0.7)]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{entry.name}</span>
                      <span className="block text-[13px] text-ink/50">{entry.category}</span>
                    </span>
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[12.5px] font-semibold tracking-[0.08em] text-[#8a6412]">
                      {entry.code}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-ink/10 bg-white p-4">
                <label htmlFor="pay-code" className="np-label">
                  Or pay with a merchant code
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="pay-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    maxLength={6}
                    placeholder="ACHOL7"
                    className="np-input tracking-[0.16em]"
                  />
                  <button type="button" onClick={findMerchant} className="np-btn np-btn-primary shrink-0 px-4 py-3 text-[15px]">
                    Find
                  </button>
                </div>
                {codeError ? (
                  <p role="alert" className="mt-2 text-[13.5px] text-danger">
                    {codeError}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (step === "details") {
    return (
      <div className="pb-6">
        <ScreenHeader
          title={tab === "bills" ? "Bill details" : "Merchant payment"}
          subtitle={payeeName}
          onBack={() => setStep("choose")}
        />
        <div className="space-y-4 px-5">
          <AmountField
            value={amount}
            onChange={setAmount}
            quick={[500, 1000, 2000, 5000]}
            hint={`Available ${formatSSP(session.balance)}`}
          />
          {tab === "bills" ? (
            <div>
              <label htmlFor="pay-ref" className="np-label">
                {biller?.referenceLabel ?? "Reference"}
              </label>
              <input
                id="pay-ref"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder={biller?.referenceHint ?? "Reference"}
                className="np-input mt-2"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="pay-note" className="np-label">
                What is it for? (optional)
              </label>
              <input
                id="pay-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Groceries"
                className="np-input mt-2"
              />
            </div>
          )}
          <button
            type="button"
            disabled={amountValue <= 0}
            onClick={() => setStep("review")}
            className="np-btn np-btn-primary w-full"
          >
            Review payment
          </button>
        </div>
      </div>
    );
  }

  if (step === "review") {
    return (
      <div className="pb-6">
        <ScreenHeader title="Review" subtitle="Confirm the details" onBack={() => setStep("details")} />
        <div className="space-y-4 px-5">
          <ReviewCard
            amount={amountValue}
            rows={
              tab === "bills"
                ? [
                    { label: "Biller", value: biller?.name ?? "Biller" },
                    { label: biller?.referenceLabel ?? "Reference", value: reference.trim() || "No reference" },
                    { label: "Fee", value: "Free" },
                  ]
                : [
                    { label: "Merchant", value: merchant?.name ?? "Merchant" },
                    { label: "Code", value: merchant?.code ?? "—" },
                    { label: "Note", value: note.trim() || "No note" },
                    { label: "Fee", value: "Free" },
                  ]
            }
            footnote="Demo build: any amount ending in 13 simulates a provider decline."
          />
          <button type="button" onClick={() => setStep("pin")} className="np-btn np-btn-primary w-full">
            Pay {formatSSP(amountValue)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-6">
      <ScreenHeader title="Confirm payment" subtitle={`${formatSSP(amountValue)} to ${payeeName}`} onBack={() => setStep("review")} />
      <PinPad onSubmit={handlePay} busy={busy} error={pinError} onCancel={onExit} />
    </div>
  );
}

type TopUpStep = "network" | "amount" | "pin" | "result";

export function TopUpFlow({ onExit }: { onExit: () => void }) {
  const { session, topUp } = useWallet();
  const [step, setStep] = useState<TopUpStep>("network");
  const [network, setNetwork] = useState<Network | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!session) return null;

  const amountValue = Number(amount || "0");

  const handlePay = async (pin: string) => {
    setPinError(null);
    if (pin !== session.pin) {
      setPinError("That PIN is not correct.");
      return;
    }
    setBusy(true);
    try {
      const result = await topUp({ network: network?.name ?? "MTN South Sudan", amount: amountValue });
      setBusy(false);
      setOutcome(result);
      setStep("result");
    } catch {
      setBusy(false);
      toast.error("The top-up could not be completed. Try again.");
    }
  };

  if (step === "result" && outcome) {
    return (
      <ResultScreen
        outcome={outcome}
        doneLabel="Back to home"
        onDone={onExit}
        onRetry={() => {
          setOutcome(null);
          setStep("amount");
        }}
      />
    );
  }

  if (step === "network") {
    return (
      <div className="pb-6">
        <ScreenHeader title="Top up airtime" subtitle="Buy credit for this number" onBack={onExit} />
        <div className="grid gap-2.5 px-5">
          {networks.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setNetwork(entry);
                setAmount("");
                setStep("amount");
              }}
              className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3.5 text-left transition hover:-translate-y-0.5 hover:border-nile/35 hover:shadow-[0_14px_26px_-22px_rgba(18,33,26,0.7)]"
            >
              <span
                className="grid size-11 shrink-0 place-items-center rounded-xl font-display text-[13px] font-bold text-ink"
                style={{ backgroundColor: entry.accent, color: entry.id === "zain" ? "#ffffff" : "#12211a" }}
              >
                {entry.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{entry.name}</span>
                <span className="block text-[13px] text-ink/50">Instant airtime · SSP</span>
              </span>
            </button>
          ))}
        </div>
        <p className="px-5 pt-4 text-[13px] leading-relaxed text-ink/45">
          Demo build: airtime is simulated, so no operator is charged. Amounts ending in 13 always decline.
        </p>
      </div>
    );
  }

  if (step === "amount") {
    return (
      <div className="pb-6">
        <ScreenHeader title="Airtime amount" subtitle={network?.name ?? "Network"} onBack={() => setStep("network")} />
        <div className="space-y-4 px-5">
          <AmountField
            value={amount}
            onChange={setAmount}
            quick={network?.amounts ?? [100, 200, 500, 1000]}
            hint={`For ${session.phone} · wallet ${formatSSP(session.balance)}`}
          />
          <button
            type="button"
            disabled={amountValue <= 0}
            onClick={() => setStep("pin")}
            className="np-btn np-btn-primary w-full"
          >
            Confirm {amountValue > 0 ? formatSSP(amountValue) : "top-up"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Confirm top-up"
        subtitle={`${formatSSP(amountValue)} · ${network?.name ?? "Network"}`}
        onBack={() => setStep("amount")}
      />
      <PinPad onSubmit={handlePay} busy={busy} error={pinError} onCancel={onExit} />
    </div>
  );
}
