import { useState } from "react";
import type { PayRequest, Tx } from "../lib/store";
import { dayLabel, formatSSP, timeLabel, useWallet } from "../lib/store";
import { ReceiptSheet, TxRow } from "./Confirm";

export function ActivityScreen() {
  const { session, accounts, transactionsFor } = useWallet();
  const [selected, setSelected] = useState<Tx | null>(null);

  if (!session) return null;

  const history = transactionsFor(session.phone);
  const groups: { label: string; items: Tx[] }[] = [];
  for (const tx of history) {
    const label = dayLabel(tx.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  }

  const moneyOut = history
    .filter((tx) => tx.fromPhone === session.phone && tx.status === "success")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const moneyIn = history
    .filter((tx) => tx.toPhone === session.phone && tx.fromPhone !== session.phone && tx.status === "success")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const titleFor = (tx: Tx) => {
    if (tx.fromPhone === session.phone) return tx.toName;
    const payer = accounts.find((account) => account.phone === tx.fromPhone);
    return `From ${payer?.name ?? tx.toName}`;
  };

  return (
    <div className="pb-6">
      <div className="px-5 pb-4 pt-5">
        <p className="np-label">Statement</p>
        <h1 className="mt-1 font-display text-[21px] font-semibold leading-tight tracking-[-0.01em]">Activity</h1>
      </div>

      <div className="grid grid-cols-2 gap-2.5 px-5">
        <div className="np-card p-3.5">
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-ink/50">Money out</p>
          <p className="mt-1 font-display text-[19px] font-semibold tabular-nums">{formatSSP(moneyOut)}</p>
        </div>
        <div className="np-card p-3.5">
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-ink/50">Money in</p>
          <p className="mt-1 font-display text-[19px] font-semibold text-nile tabular-nums">{formatSSP(moneyIn)}</p>
        </div>
      </div>

      <div className="mt-5 px-5">
        {groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-5 py-10 text-center">
            <p className="text-[15px] font-medium">Nothing here yet</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink/55">
              Payments you send or receive will show up in this statement, grouped by day.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.label}>
                <h2 className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-ink/45">{group.label}</h2>
                <div className="mt-1.5 divide-y divide-ink/8">
                  {group.items.map((tx) => (
                    <TxRow
                      key={tx.id}
                      tx={tx}
                      direction={tx.fromPhone === session.phone ? "out" : "in"}
                      title={titleFor(tx)}
                      onSelect={setSelected}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <ReceiptSheet tx={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export function IncomingScreen() {
  const { session, accounts, transactionsFor, requests } = useWallet();
  const [selected, setSelected] = useState<Tx | null>(null);

  if (!session) return null;

  const incoming = transactionsFor(session.phone).filter(
    (tx) => tx.type === "merchant" && tx.toPhone === session.phone,
  );
  const groups: { label: string; items: Tx[] }[] = [];
  for (const tx of incoming) {
    const label = dayLabel(tx.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  }

  const myRequests: PayRequest[] = requests
    .filter((request) => request.merchantPhone === session.phone)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = myRequests.filter((request) => request.status === "pending");

  return (
    <div className="pb-6">
      <div className="px-5 pb-4 pt-5">
        <p className="np-label">Merchant</p>
        <h1 className="mt-1 font-display text-[21px] font-semibold leading-tight tracking-[-0.01em]">Incoming</h1>
      </div>

      <div className="px-5">
        <section className="rounded-2xl border border-gold/55 bg-gold-soft p-4">
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#8a6412]">
            Payment requests
          </p>
          {pending.length === 0 ? (
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink/60">
              No open requests. Send one from the home screen and it appears on the customer's phone.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#8a6412]/15">
              {pending.map((request) => (
                <li key={request.id} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-semibold">{request.customerName}</p>
                    <p className="text-[13px] text-ink/55">
                      {request.note ?? "No note"} · {timeLabel(request.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-[15px] font-semibold tabular-nums">{formatSSP(request.amount)}</p>
                    <p className="text-[12.5px] font-semibold text-[#8a6412]">Awaiting customer</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-5 px-5">
        <h2 className="font-display text-[16px] font-semibold">Payments received</h2>
        {groups.length === 0 ? (
          <p className="mt-2 rounded-2xl border border-dashed border-ink/20 bg-white/60 px-4 py-8 text-center text-[13.5px] text-ink/55">
            No payments received yet. Share your code {session.code} with customers.
          </p>
        ) : (
          <div className="mt-2 space-y-5">
            {groups.map((group) => (
              <section key={group.label}>
                <h3 className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-ink/45">{group.label}</h3>
                <div className="mt-1.5 divide-y divide-ink/8">
                  {group.items.map((tx) => {
                    const payer = accounts.find((account) => account.phone === tx.fromPhone);
                    return (
                      <TxRow
                        key={tx.id}
                        tx={tx}
                        direction="in"
                        title={payer?.name ?? tx.toName}
                        onSelect={setSelected}
                      />
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <ReceiptSheet tx={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
