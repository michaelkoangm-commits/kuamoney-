import { useState } from "react";
import { toast } from "sonner";
import { recipients } from "../data/seed";
import type { Outcome } from "../lib/store";
import { formatSSP, useWallet } from "../lib/store";
import { AmountField, PinPad, ResultScreen, ReviewCard, ScreenHeader } from "./Confirm";

type Step = "recipient" | "amount" | "review" | "pin" | "result";

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function SendFlow({ onExit }: { onExit: () => void }) {
  const { session, accounts, sendMoney } = useWallet();
  const [step, setStep] = useState<Step>("recipient");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!session) return null;

  const amountValue = Number(amount || "0");
  const directory = accounts
    .filter((account) => account.phone !== session.phone)
    .map((account) => ({
      phone: account.phone,
      name: account.businessName ?? account.name,
      tag:
        recipients.find((entry) => entry.phone === account.phone)?.tag ??
        (account.role === "merchant" ? "Merchant" : "NilePay user"),
    }));

  const pick = (phone: string, name: string) => {
    setRecipientPhone(phone);
    setRecipientName(name);
    setStep("amount");
  };

  const chooseManual = () => {
    const phone = manual.trim();
    if (!/^09\d{8}$/.test(phone)) {
      setManualError("Enter a 10-digit number that starts with 09.");
      return;
    }
    if (phone === session.phone) {
      setManualError("That is your own number. Choose someone else.");
      return;
    }
    setManualError(null);
    const known = directory.find((entry) => entry.phone === phone);
    pick(phone, known?.name ?? "NilePay customer");
  };

  const handlePay = async (pin: string) => {
    setPinError(null);
    if (pin !== session.pin) {
      setPinError("That PIN is not correct.");
      return;
    }
    setBusy(true);
    try {
      const result = await sendMoney({
        toPhone: recipientPhone,
        toName: recipientName,
        amount: amountValue,
        note,
      });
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
          setStep("amount");
        }}
      />
    );
  }

  if (step === "recipient") {
    return (
      <div className="pb-6">
        <ScreenHeader title="Send money" subtitle="Free between NilePay wallets" onBack={onExit} />
        <div className="px-5">
          <ul className="divide-y divide-ink/8 overflow-hidden rounded-2xl border border-ink/10 bg-white">
            {directory.map((entry) => (
              <li key={entry.phone}>
                <button
                  type="button"
                  onClick={() => pick(entry.phone, entry.name)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-canvas"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-nile/10 font-display text-[14px] font-semibold text-nile">
                    {initialsOf(entry.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{entry.name}</span>
                    <span className="block text-[13px] text-ink/50 tabular-nums">{entry.phone}</span>
                  </span>
                  <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[12.5px] font-medium text-ink/55">
                    {entry.tag}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-4">
            <label htmlFor="send-manual" className="np-label">
              Or type a phone number
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="send-manual"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={manual}
                onChange={(event) => setManual(event.target.value.replace(/[^\d]/g, ""))}
                placeholder="09xx xxx xxx"
                className="np-input tabular-nums"
              />
              <button type="button" onClick={chooseManual} className="np-btn np-btn-primary shrink-0 px-4 py-3 text-[15px]">
                Continue
              </button>
            </div>
            {manualError ? (
              <p role="alert" className="mt-2 text-[13.5px] text-danger">
                {manualError}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (step === "amount") {
    return (
      <div className="pb-6">
        <ScreenHeader
          title="Amount"
          subtitle={`To ${recipientName} · ${recipientPhone}`}
          onBack={() => setStep("recipient")}
        />
        <div className="space-y-4 px-5">
          <AmountField
            value={amount}
            onChange={setAmount}
            quick={[500, 1000, 2000, 5000]}
            hint={`Available ${formatSSP(session.balance)}`}
          />
          <div>
            <label htmlFor="send-note" className="np-label">
              Note (optional)
            </label>
            <input
              id="send-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="School fees"
              className="np-input mt-2"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-ink/10 bg-white px-3.5 py-3 text-[14px]">
            <span className="text-ink/55">Transfer fee</span>
            <span className="font-semibold text-nile">Free</span>
          </div>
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
        <ScreenHeader title="Review" subtitle="Check the details before paying" onBack={() => setStep("amount")} />
        <div className="space-y-4 px-5">
          <ReviewCard
            amount={amountValue}
            rows={[
              { label: "To", value: recipientName },
              { label: "Number", value: recipientPhone },
              { label: "Note", value: note.trim() || "No note" },
              { label: "Fee", value: "Free" },
            ]}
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
      <ScreenHeader title="Confirm payment" subtitle={`${formatSSP(amountValue)} to ${recipientName}`} onBack={() => setStep("review")} />
      <PinPad onSubmit={handlePay} busy={busy} error={pinError} onCancel={onExit} />
    </div>
  );
}
