import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Bank,
  CaretRight,
  IdentificationCard,
  Key,
  ShieldCheck,
  SignOut,
  Storefront,
  WarningCircle,
} from "@phosphor-icons/react";
import type { Role } from "../lib/store";
import { BRAND, SUPPORT_PHONE, formatSSP, useWallet } from "../lib/store";
import { DEMO } from "../data/seed";
import { PinPad, ScreenHeader, Segmented, Sheet } from "./Confirm";

function BrandMark({ tone = "light" }: { tone?: "light" | "dark" }) {
  const isLight = tone === "light";
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-10 place-items-center rounded-xl bg-gold font-display text-[19px] font-bold text-ink">
        N
      </span>
      <span className="leading-tight">
        <span className={`block font-display text-[17px] font-semibold ${isLight ? "text-white" : "text-ink"}`}>
          {BRAND}
        </span>
        <span className={`block text-[12.5px] ${isLight ? "text-white/65" : "text-ink/55"}`}>South Sudan</span>
      </span>
    </div>
  );
}

export function AuthScreen() {
  const { signIn, signUp } = useWallet();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy("form");
    setError(null);
    try {
      const result =
        mode === "signin"
          ? await signIn(phone, pin)
          : await signUp({ phone, pin, name, role, businessName });
      if (!result.ok) setError("error" in result ? result.error : "Sign in failed. Try again.");
    } catch {
      toast.error("Something went wrong on this device. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const useDemo = async (which: "customer" | "merchant") => {
    setBusy(which);
    setError(null);
    const credentials = which === "customer" ? DEMO.customer : DEMO.merchant;
    try {
      const result = await signIn(credentials.phone, credentials.pin);
      if (!result.ok) {
        const message = "error" in result ? result.error : "Sign in failed. Try again.";
        setError(message);
        toast.error(message);
      }
    } catch {
      toast.error("Something went wrong on this device. Try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative overflow-hidden rounded-b-[26px] bg-gradient-to-br from-nile to-nile-deep px-5 pb-8 pt-6 text-white sm:rounded-t-[32px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-gold/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-10 size-44 rounded-full bg-white/5"
        />
        <div className="relative">
          <BrandMark />
          <h1 className="mt-6 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.02em]">
            Move money with your phone, not a bank queue.
          </h1>
          <p className="mt-3 max-w-[300px] text-[15px] leading-relaxed text-white/75">
            Send to any number, pay a bill or merchant, and top up airtime in South Sudanese Pounds.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-[13px] font-medium text-white/80">
            <span className="rounded-full border border-white/20 px-2.5 py-1">No bank account needed</span>
            <span className="rounded-full border border-white/20 px-2.5 py-1">Free between wallets</span>
          </div>
        </div>
      </header>

      <main className="px-5 pb-10 pt-6">
        <Segmented
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
          }}
          options={[
            { value: "signin", label: "Sign in" },
            { value: "signup", label: "Create account" },
          ]}
        />

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="auth-phone" className="np-label">
              Phone number
            </label>
            <input
              id="auth-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="09xx xxx xxx"
              className="np-input mt-2 tabular-nums"
            />
          </div>

          {mode === "signup" ? (
            <>
              <div>
                <span className="np-label">I am a</span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { value: "customer", label: "Customer", icon: IdentificationCard },
                      { value: "merchant", label: "Merchant", icon: Storefront },
                    ] as const
                  ).map((option) => {
                    const active = role === option.value;
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRole(option.value)}
                        aria-pressed={active}
                        className={`flex items-center gap-2 rounded-2xl border px-3 py-3 text-[15px] font-medium transition ${
                          active
                            ? "border-nile bg-nile/5 text-nile"
                            : "border-ink/15 bg-white text-ink/70 hover:border-nile/35"
                        }`}
                      >
                        <Icon size={18} weight="duotone" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label htmlFor="auth-name" className="np-label">
                  Full name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nyandeng Deng"
                  className="np-input mt-2"
                />
              </div>
              {role === "merchant" ? (
                <div>
                  <label htmlFor="auth-business" className="np-label">
                    Business name
                  </label>
                  <input
                    id="auth-business"
                    name="business"
                    required
                    value={businessName}
                    onChange={(event) => setBusinessName(event.target.value)}
                    placeholder="Achol General Store"
                    className="np-input mt-2"
                  />
                </div>
              ) : null}
            </>
          ) : null}

          <div>
            <label htmlFor="auth-pin" className="np-label">
              4-digit PIN
            </label>
            <input
              id="auth-pin"
              name="pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={4}
              required
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="••••"
              className="np-input mt-2 tracking-[0.4em] tabular-nums"
            />
          </div>

          {error ? (
            <p role="alert" className="flex items-start gap-1.5 rounded-xl bg-danger/8 px-3 py-2 text-[14px] text-danger">
              <WarningCircle size={17} weight="bold" className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}

          <button type="submit" disabled={busy !== null} className="np-btn np-btn-primary w-full">
            {busy === "form" ? "Working…" : mode === "signin" ? "Sign in" : "Create my wallet"}
            {busy === "form" ? null : <ArrowRight size={18} weight="bold" />}
          </button>
        </form>

        <section className="mt-6 rounded-2xl border border-gold/45 bg-gold-soft p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} weight="bold" className="text-[#8a6412]" />
            <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#8a6412]">Demo accounts</p>
          </div>
          <p className="mt-2 text-[14px] leading-snug text-ink/75">
            Customer {DEMO.customer.phone} · PIN {DEMO.customer.pin}
            <br />
            Merchant {DEMO.merchant.phone} · PIN {DEMO.merchant.pin}
          </p>
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              onClick={() => useDemo("customer")}
              disabled={busy !== null}
              className="np-btn np-btn-gold w-full py-2.5 text-[15px]"
            >
              {busy === "customer" ? "Opening wallet…" : "Open customer demo"}
            </button>
            <button
              type="button"
              onClick={() => useDemo("merchant")}
              disabled={busy !== null}
              className="np-btn np-btn-ghost w-full py-2.5 text-[15px]"
            >
              {busy === "merchant" ? "Opening wallet…" : "Open merchant demo"}
            </button>
          </div>
        </section>

        <p className="mt-5 text-center text-[13px] leading-relaxed text-ink/45">
          Demo build: payments are simulated in this browser and no real mobile-money operator is connected.
          Support {SUPPORT_PHONE}.
        </p>
      </main>
    </div>
  );
}

export function ProfileScreen() {
  const { session, changePin, signOut, resetDemo } = useWallet();
  const [pinStep, setPinStep] = useState<"idle" | "current" | "next">("idle");
  const [currentPin, setCurrentPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!session) return null;

  const initials = session.name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const closeSheet = () => {
    setPinStep("idle");
    setCurrentPin("");
    setError(null);
    setBusy(false);
  };

  const submitNewPin = async (newPin: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await changePin({ oldPin: currentPin, newPin });
      if (result.ok) {
        toast.success("Your PIN was updated");
        closeSheet();
      } else {
        setError("error" in result ? result.error : "Could not update the PIN. Try again.");
        setPinStep("current");
        setCurrentPin("");
      }
    } catch {
      toast.error("Could not update the PIN. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    await resetDemo();
    toast.success("Demo data restored to the starting balances");
  };

  return (
    <div className="pb-6">
      <ScreenHeader title="Profile" subtitle={session.role === "merchant" ? "Merchant account" : "Customer wallet"} />

      <div className="px-5">
        <div className="np-card p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full bg-nile/10 font-display text-[17px] font-semibold text-nile">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold">{session.businessName ?? session.name}</p>
              <p className="text-[13.5px] text-ink/55 tabular-nums">{session.phone}</p>
            </div>
            <span className="rounded-full bg-ink/5 px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-ink/55">
              {session.role === "merchant" ? "Merchant" : "Customer"}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-ink/10 pt-4 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink/55">Balance</dt>
              <dd className="font-display font-semibold tabular-nums">{formatSSP(session.balance)}</dd>
            </div>
            {session.code ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Payment code</dt>
                <dd className="font-display font-semibold tracking-[0.12em]">{session.code}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-ink/55">Account holder</dt>
              <dd className="text-right font-medium">{session.name}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-4 divide-y divide-ink/8 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <button
            type="button"
            onClick={() => {
              setPinStep("current");
              setError(null);
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-canvas"
          >
            <Key size={19} weight="duotone" className="text-nile" />
            <span className="flex-1 text-[15px] font-medium">Change PIN</span>
            <CaretRight size={16} className="text-ink/35" />
          </button>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Bank size={19} weight="duotone" className="text-nile" />
            <span className="flex-1 text-[15px] font-medium">Linked bank</span>
            <span className="text-[13px] text-ink/45">Not linked</span>
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <ShieldCheck size={19} weight="duotone" className="text-nile" />
            <span className="flex-1 text-[15px] font-medium">Demo mode</span>
            <span className="text-[13px] text-ink/45">On</span>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button type="button" onClick={handleReset} className="np-btn np-btn-ghost w-full text-[15px]">
            Reset demo data
          </button>
          <button
            type="button"
            onClick={signOut}
            className="np-btn w-full bg-danger/10 text-[15px] text-danger hover:bg-danger/15"
          >
            <SignOut size={18} weight="bold" />
            Sign out
          </button>
        </div>

        <p className="mt-5 text-[13px] leading-relaxed text-ink/45">
          {BRAND} demo build. Balances, transactions and PINs are stored only in this browser with a simulated
          payment engine — no real operator, bank or cash agent is connected. Support {SUPPORT_PHONE}.
        </p>
      </div>

      <Sheet
        open={pinStep !== "idle"}
        onClose={closeSheet}
        title={pinStep === "current" ? "Confirm current PIN" : "Choose a new PIN"}
      >
        {pinStep === "current" ? (
          <PinPad
            key="current"
            prompt="Enter your current 4-digit PIN"
            error={error}
            onCancel={closeSheet}
            onSubmit={(entered) => {
              setCurrentPin(entered);
              setError(null);
              setPinStep("next");
            }}
          />
        ) : (
          <PinPad
            key="next"
            prompt="Type a new 4-digit PIN"
            busy={busy}
            error={error}
            onCancel={closeSheet}
            onSubmit={submitNewPin}
          />
        )}
      </Sheet>
    </div>
  );
}