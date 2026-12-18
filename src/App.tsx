import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ClockCounterClockwise, House, TrayArrowDown, UserCircle } from "@phosphor-icons/react";
import { WalletProvider, useWallet } from "./lib/store";
import { AuthScreen, ProfileScreen } from "./components/Auth";
import { HomeScreen, MerchantHome } from "./components/Home";
import { SendFlow } from "./components/SendFlow";
import { PayFlow, TopUpFlow } from "./components/PayTopup";
import { ActivityScreen, IncomingScreen } from "./components/History";

type Tab = "home" | "activity" | "incoming" | "profile";
type Flow = "send" | "pay" | "topup";
type TabItem = { id: Tab; label: string; Icon: typeof House };

export default function App() {
  return (
    <WalletProvider>
      <Toaster richColors position="bottom-right" closeButton />
      <Shell />
    </WalletProvider>
  );
}

function Shell() {
  const { session } = useWallet();
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>("home");
  const [flow, setFlow] = useState<Flow | null>(null);
  const signedInAs = session?.phone ?? null;

  useEffect(() => {
    setTab("home");
    setFlow(null);
  }, [signedInAs]);

  const merchant = session?.role === "merchant";
  const tabs: TabItem[] = merchant
    ? [
        { id: "home", label: "Home", Icon: House },
        { id: "incoming", label: "Incoming", Icon: TrayArrowDown },
        { id: "profile", label: "Profile", Icon: UserCircle },
      ]
    : [
        { id: "home", label: "Home", Icon: House },
        { id: "activity", label: "Activity", Icon: ClockCounterClockwise },
        { id: "profile", label: "Profile", Icon: UserCircle },
      ];

  const renderScreen = () => {
    if (!session) return <AuthScreen />;
    if (flow === "send") return <SendFlow onExit={() => setFlow(null)} />;
    if (flow === "pay") return <PayFlow onExit={() => setFlow(null)} />;
    if (flow === "topup") return <TopUpFlow onExit={() => setFlow(null)} />;
    if (tab === "activity") return <ActivityScreen />;
    if (tab === "incoming") return merchant ? <IncomingScreen /> : <ActivityScreen />;
    if (tab === "profile") return <ProfileScreen />;
    if (merchant) return <MerchantHome onNavigate={() => setTab("incoming")} />;
    return (
      <HomeScreen
        onNavigate={(target) => {
          if (target === "activity") setTab("activity");
          else setFlow(target);
        }}
      />
    );
  };

  return (
    <div className="min-h-dvh bg-[radial-gradient(120%_80%_at_50%_0%,#e5efe7_0%,#f4f6f3_46%,#edf1eb_100%)] sm:py-8">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[420px] flex-col bg-canvas sm:min-h-[836px] sm:rounded-[32px] sm:border sm:border-ink/10 sm:shadow-[0_44px_90px_-55px_rgba(18,33,26,0.7)]">
        <div className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={session ? (flow ?? tab) : "auth"}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.24, ease: "easeOut" }}
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        </div>

        {session && !flow ? (
          <nav
            aria-label="Main"
            className="sticky bottom-0 z-10 mt-2 border-t border-ink/10 bg-white/95 pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] backdrop-blur sm:rounded-b-[32px]"
          >
            <ul className="flex items-center justify-around px-2">
              {tabs.map(({ id, label, Icon }) => {
                const active = tab === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setTab(id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex w-[92px] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[13px] font-medium transition ${
                        active ? "text-nile" : "text-ink/45 hover:text-ink/70"
                      }`}
                    >
                      <Icon size={21} weight={active ? "fill" : "regular"} />
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
