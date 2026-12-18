import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createSeed } from "../data/seed";
import type { Account, PayRequest, Role, StoreData, Tx, TxType } from "../data/seed";

export type { Account, PayRequest, Role, StoreData, Tx, TxStatus, TxType } from "../data/seed";

export const BRAND = "NilePay";
export const SUPPORT_PHONE = "0920 000 111";

const STORAGE_KEY = "nilepay_v1";
const numberFormatter = new Intl.NumberFormat("en-US");

export const formatAmount = (value: number) => numberFormatter.format(Math.round(value));
export const formatSSP = (value: number) => `SSP ${formatAmount(value)}`;

const dayFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const timeFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export function dayLabel(iso: string): string {
  const date = new Date(iso);
  const diff = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return dayFormatter.format(date);
}

export const timeLabel = (iso: string) => timeFormatter.format(new Date(iso));

export type Outcome =
  | { status: "success"; tx: Tx; balance: number }
  | { status: "failed"; reason: string };

export type SimpleResult = { ok: true } | { ok: false; error: string };

export interface SignUpInput {
  phone: string;
  pin: string;
  name: string;
  role: Role;
  businessName?: string;
}

interface Intent {
  type: TxType;
  amount: number;
  toPhone?: string;
  toName: string;
  note?: string;
  reference?: string;
  network?: string;
  creditToPhone?: string;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const providerLatency = () => sleep(900 + Math.random() * 400);
const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function makeCode(source: string) {
  const letters = source.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return `${(letters + "NILE").slice(0, 5)}9`;
}

function readStore(): StoreData {
  if (typeof window === "undefined") return createSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (!parsed || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
      const seeded = createSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return {
      accounts: parsed.accounts,
      transactions: parsed.transactions,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      session: typeof parsed.session === "string" ? parsed.session : null,
    };
  } catch {
    return createSeed();
  }
}

function writeStore(data: StoreData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage blocked — the session still lives in memory */
  }
}

function settle(state: StoreData, me: Account, intent: Intent): { next: StoreData; outcome: Outcome } {
  const amount = Math.round(intent.amount);
  const isTopUp = intent.type === "topup";
  let reason = "";

  if (!Number.isFinite(amount) || amount <= 0) {
    reason = "Enter an amount greater than zero.";
  } else if (!isTopUp && amount % 100 === 13) {
    reason = "Declined by the provider. This demo fails any amount ending in 13, so try a different one.";
  } else if (!isTopUp && amount > me.balance) {
    reason = `Not enough balance. You have ${formatSSP(me.balance)} available.`;
  }

  const base = {
    id: newId(intent.type),
    type: intent.type,
    fromPhone: me.phone,
    toPhone: intent.toPhone,
    toName: intent.toName,
    amount,
    note: intent.note,
    reference: intent.reference,
    network: intent.network,
    createdAt: new Date().toISOString(),
  };

  if (reason) {
    const failed: Tx = { ...base, status: "failed" };
    return {
      next: { ...state, transactions: [failed, ...state.transactions] },
      outcome: { status: "failed", reason },
    };
  }

  const tx: Tx = { ...base, status: "success" };
  const balance = isTopUp ? me.balance + amount : me.balance - amount;
  const accounts = state.accounts.map((account) => {
    if (account.phone === me.phone) return { ...account, balance };
    if (!isTopUp && intent.creditToPhone && account.phone === intent.creditToPhone) {
      return { ...account, balance: account.balance + amount };
    }
    return account;
  });

  return {
    next: { ...state, accounts, transactions: [tx, ...state.transactions] },
    outcome: { status: "success", tx, balance },
  };
}

export interface WalletValue {
  session: Account | null;
  accounts: Account[];
  transactions: Tx[];
  requests: PayRequest[];
  transactionsFor: (phone: string) => Tx[];
  pendingRequestsFor: (phone: string) => PayRequest[];
  signIn: (phone: string, pin: string) => Promise<SimpleResult>;
  signUp: (input: SignUpInput) => Promise<SimpleResult>;
  signOut: () => void;
  sendMoney: (input: { toPhone: string; toName?: string; amount: number; note?: string }) => Promise<Outcome>;
  payBill: (input: { biller: string; reference: string; amount: number }) => Promise<Outcome>;
  payMerchant: (input: { merchantPhone?: string; code?: string; amount: number; note?: string }) => Promise<Outcome>;
  payRequest: (requestId: string) => Promise<Outcome>;
  topUp: (input: { network: string; amount: number }) => Promise<Outcome>;
  changePin: (input: { oldPin: string; newPin: string }) => Promise<SimpleResult>;
  createPayRequest: (input: { customerPhone: string; amount: number; note?: string }) => Promise<SimpleResult>;
  resetDemo: () => Promise<void>;
}

const WalletContext = createContext<WalletValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData>(() => readStore());
  const dataRef = useRef<StoreData>(data);

  const commit = useCallback((next: StoreData) => {
    dataRef.current = next;
    setData(next);
    writeStore(next);
  }, []);

  const pay = useCallback(
    async (intent: Intent): Promise<Outcome> => {
      await providerLatency();
      const state = dataRef.current;
      const me = state.accounts.find((account) => account.phone === state.session);
      if (!me) return { status: "failed", reason: "Your session expired. Sign in again to continue." };
      const { next, outcome } = settle(state, me, intent);
      commit(next);
      return outcome;
    },
    [commit],
  );

  const signIn = useCallback(
    async (phone: string, pin: string): Promise<SimpleResult> => {
      await providerLatency();
      const state = dataRef.current;
      const account = state.accounts.find((item) => item.phone === phone.trim());
      if (!account) return { ok: false, error: "No NilePay account uses that number yet. Create one below." };
      if (account.pin !== pin) return { ok: false, error: "Wrong PIN. Try again, or use the demo card." };
      commit({ ...state, session: account.phone });
      return { ok: true };
    },
    [commit],
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<SimpleResult> => {
      await providerLatency();
      const state = dataRef.current;
      const phone = input.phone.trim();
      const businessName = (input.businessName ?? "").trim();
      if (!/^09\d{8}$/.test(phone)) return { ok: false, error: "Enter a 10-digit number that starts with 09." };
      if (!/^\d{4}$/.test(input.pin)) return { ok: false, error: "Choose a 4-digit PIN." };
      if (!input.name.trim()) return { ok: false, error: "Enter the name on the account." };
      if (input.role === "merchant" && !businessName) return { ok: false, error: "Merchant accounts need a business name." };
      if (state.accounts.some((account) => account.phone === phone)) {
        return { ok: false, error: "That number already has an account. Sign in instead." };
      }
      const account: Account = {
        phone,
        pin: input.pin,
        role: input.role,
        name: input.name.trim(),
        businessName: input.role === "merchant" ? businessName : undefined,
        code: input.role === "merchant" ? makeCode(businessName || input.name) : undefined,
        balance: 5000,
      };
      commit({ ...state, accounts: [...state.accounts, account], session: phone });
      return { ok: true };
    },
    [commit],
  );

  const signOut = useCallback(() => {
    const state = dataRef.current;
    commit({ ...state, session: null });
  }, [commit]);

  const sendMoney = useCallback(
    async (input: { toPhone: string; toName?: string; amount: number; note?: string }): Promise<Outcome> => {
      const state = dataRef.current;
      const recipient = state.accounts.find((account) => account.phone === input.toPhone);
      const name = (input.toName ?? "").trim() || recipient?.name || input.toPhone;
      return pay({
        type: "send",
        amount: input.amount,
        toPhone: input.toPhone,
        toName: name,
        note: input.note?.trim() || undefined,
        creditToPhone: input.toPhone,
      });
    },
    [pay],
  );

  const payBill = useCallback(
    async (input: { biller: string; reference: string; amount: number }): Promise<Outcome> =>
      pay({
        type: "bill",
        amount: input.amount,
        toName: input.biller,
        reference: input.reference.trim() || "No reference",
      }),
    [pay],
  );

  const payMerchant = useCallback(
    async (input: { merchantPhone?: string; code?: string; amount: number; note?: string }): Promise<Outcome> => {
      const state = dataRef.current;
      const query = (input.code ?? "").trim().toUpperCase();
      const merchant = input.merchantPhone
        ? state.accounts.find((account) => account.phone === input.merchantPhone)
        : state.accounts.find((account) => (account.code ?? "").toUpperCase() === query);
      if (!merchant) return { status: "failed", reason: "No merchant matches that number or payment code." };
      return pay({
        type: "merchant",
        amount: input.amount,
        toPhone: merchant.phone,
        toName: merchant.businessName ?? merchant.name,
        note: input.note?.trim() || undefined,
        reference: merchant.code,
        creditToPhone: merchant.phone,
      });
    },
    [pay],
  );

  const payRequest = useCallback(
    async (requestId: string): Promise<Outcome> => {
      const state = dataRef.current;
      const request = state.requests.find((item) => item.id === requestId);
      if (!request) return { status: "failed", reason: "That payment request is no longer available." };
      if (request.status === "paid") return { status: "failed", reason: "This request was already paid." };
      const outcome = await pay({
        type: "merchant",
        amount: request.amount,
        toPhone: request.merchantPhone,
        toName: request.merchantName,
        note: request.note,
        creditToPhone: request.merchantPhone,
      });
      if (outcome.status === "success") {
        const latest = dataRef.current;
        commit({
          ...latest,
          requests: latest.requests.map((item) => (item.id === requestId ? { ...item, status: "paid" } : item)),
        });
      }
      return outcome;
    },
    [commit, pay],
  );

  const topUp = useCallback(
    async (input: { network: string; amount: number }): Promise<Outcome> =>
      pay({
        type: "topup",
        amount: input.amount,
        toPhone: dataRef.current.session ?? undefined,
        toName: `${input.network} airtime`,
        network: input.network,
      }),
    [pay],
  );

  const changePin = useCallback(
    async (input: { oldPin: string; newPin: string }): Promise<SimpleResult> => {
      await providerLatency();
      const state = dataRef.current;
      const me = state.accounts.find((account) => account.phone === state.session);
      if (!me) return { ok: false, error: "Your session expired. Sign in again to continue." };
      if (me.pin !== input.oldPin) return { ok: false, error: "That current PIN is not correct." };
      if (!/^\d{4}$/.test(input.newPin)) return { ok: false, error: "Your new PIN must be 4 digits." };
      if (input.newPin === input.oldPin) return { ok: false, error: "Choose a PIN different from your current one." };
      commit({
        ...state,
        accounts: state.accounts.map((account) =>
          account.phone === me.phone ? { ...account, pin: input.newPin } : account,
        ),
      });
      return { ok: true };
    },
    [commit],
  );

  const createPayRequest = useCallback(
    async (input: { customerPhone: string; amount: number; note?: string }): Promise<SimpleResult> => {
      await providerLatency();
      const state = dataRef.current;
      const me = state.accounts.find((account) => account.phone === state.session);
      if (!me) return { ok: false, error: "Your session expired. Sign in again to continue." };
      const customer = state.accounts.find((account) => account.phone === input.customerPhone.trim());
      if (!customer) return { ok: false, error: "No customer account uses that number yet." };
      if (customer.role !== "customer") return { ok: false, error: "That number belongs to a merchant account." };
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: "Enter an amount greater than zero." };
      }
      const request: PayRequest = {
        id: newId("req"),
        merchantPhone: me.phone,
        merchantName: me.businessName ?? me.name,
        customerPhone: customer.phone,
        customerName: customer.name,
        amount: Math.round(input.amount),
        note: input.note?.trim() || undefined,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      commit({ ...state, requests: [request, ...state.requests] });
      return { ok: true };
    },
    [commit],
  );

  const resetDemo = useCallback(async () => {
    await sleep(500);
    commit(createSeed());
  }, [commit]);

  const session = useMemo(
    () => data.accounts.find((account) => account.phone === data.session) ?? null,
    [data],
  );

  const value = useMemo<WalletValue>(
    () => ({
      session,
      accounts: data.accounts,
      transactions: data.transactions,
      requests: data.requests,
      transactionsFor: (phone) =>
        data.transactions
          .filter((tx) => tx.fromPhone === phone || tx.toPhone === phone)
          .slice()
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      pendingRequestsFor: (phone) =>
        data.requests.filter((request) => request.customerPhone === phone && request.status === "pending"),
      signIn,
      signUp,
      signOut,
      sendMoney,
      payBill,
      payMerchant,
      payRequest,
      topUp,
      changePin,
      createPayRequest,
      resetDemo,
    }),
    [
      data,
      session,
      signIn,
      signUp,
      signOut,
      sendMoney,
      payBill,
      payMerchant,
      payRequest,
      topUp,
      changePin,
      createPayRequest,
      resetDemo,
    ],
  );

  return createElement(WalletContext.Provider, { value }, children);
}

export function useWallet(): WalletValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used inside WalletProvider");
  return value;
}
