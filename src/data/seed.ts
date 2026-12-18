export type Role = "customer" | "merchant";
export type TxType = "send" | "bill" | "merchant" | "topup";
export type TxStatus = "success" | "failed" | "pending";

export interface Account {
  phone: string;
  pin: string;
  role: Role;
  name: string;
  businessName?: string | undefined;
  code?: string | undefined;
  balance: number;
}

export interface Tx {
  id: string;
  type: TxType;
  fromPhone: string;
  toPhone?: string | undefined;
  toName: string;
  amount: number;
  note?: string | undefined;
  reference?: string | undefined;
  network?: string | undefined;
  status: TxStatus;
  createdAt: string;
}

export interface PayRequest {
  id: string;
  merchantPhone: string;
  merchantName: string;
  customerPhone: string;
  customerName: string;
  amount: number;
  note?: string | undefined;
  status: "pending" | "paid";
  createdAt: string;
}

export interface StoreData {
  accounts: Account[];
  transactions: Tx[];
  requests: PayRequest[];
  session: string | null;
}

export interface Recipient {
  name: string;
  phone: string;
  tag: string;
}

export interface Biller {
  id: string;
  name: string;
  category: string;
  referenceLabel: string;
  referenceHint: string;
}

export interface MerchantInfo {
  name: string;
  phone: string;
  code: string;
  category: string;
}

export interface Network {
  id: string;
  name: string;
  initials: string;
  accent: string;
  amounts: number[];
}

/** Demo credentials surfaced in the sign-in card. */
export const DEMO = {
  customer: { phone: "0920000001", pin: "1234", name: "Nyandeng Deng" },
  merchant: { phone: "0920000002", pin: "2345", name: "Achol General Store" },
};

export const recipients: Recipient[] = [
  { name: "Ajak Malual", phone: "0920000003", tag: "Family" },
  { name: "Bol Ater", phone: "0920000004", tag: "Landlord" },
  { name: "Deng Majok", phone: "0920000005", tag: "Friend" },
  { name: "Nyakuoth Othow", phone: "0920000006", tag: "Family" },
  { name: "Peter Lual", phone: "0920000007", tag: "Supplier" },
];

export const billers: Biller[] = [
  {
    id: "juba-power",
    name: "Juba Power & Light",
    category: "Electricity",
    referenceLabel: "Meter number",
    referenceHint: "JP-4471",
  },
  {
    id: "city-water",
    name: "City Water Juba",
    category: "Water",
    referenceLabel: "Account number",
    referenceHint: "CW-2093",
  },
  {
    id: "nile-uni",
    name: "Nile University Tuition",
    category: "Education",
    referenceLabel: "Student ID",
    referenceHint: "NU-88-1420",
  },
  {
    id: "city-council",
    name: "Juba City Council Fees",
    category: "Local rates",
    referenceLabel: "Plot number",
    referenceHint: "PL-12-06",
  },
];

export const merchants: MerchantInfo[] = [
  { name: "Achol General Store", phone: "0920000002", code: "ACHOL7", category: "Groceries" },
  { name: "Juba Fresh Market", phone: "0920000010", code: "JUBAM2", category: "Market stall" },
  { name: "Nile Pharma", phone: "0920000011", code: "NILEPH", category: "Pharmacy" },
];

export const networks: Network[] = [
  {
    id: "mtn",
    name: "MTN South Sudan",
    initials: "MTN",
    accent: "#E8B23A",
    amounts: [100, 200, 500, 1000, 2000],
  },
  {
    id: "zain",
    name: "Zain South Sudan",
    initials: "ZN",
    accent: "#0E6B3D",
    amounts: [100, 200, 500, 1000, 2000],
  },
];

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
const daysAgo = (days: number) => hoursAgo(days * 24);

export function createSeed(): StoreData {
  const accounts: Account[] = [
    { phone: "0920000001", pin: "1234", role: "customer", name: "Nyandeng Deng", balance: 25000 },
    {
      phone: "0920000002",
      pin: "2345",
      role: "merchant",
      name: "Achol Deng",
      businessName: "Achol General Store",
      code: "ACHOL7",
      balance: 8400,
    },
    { phone: "0920000003", pin: "1111", role: "customer", name: "Ajak Malual", balance: 1200 },
    { phone: "0920000004", pin: "2222", role: "customer", name: "Bol Ater", balance: 3400 },
    { phone: "0920000005", pin: "3333", role: "customer", name: "Deng Majok", balance: 900 },
    {
      phone: "0920000010",
      pin: "3456",
      role: "merchant",
      name: "Sunday Lado",
      businessName: "Juba Fresh Market",
      code: "JUBAM2",
      balance: 5200,
    },
    {
      phone: "0920000011",
      pin: "4567",
      role: "merchant",
      name: "Grace Wani",
      businessName: "Nile Pharma",
      code: "NILEPH",
      balance: 3100,
    },
  ];

  const transactions: Tx[] = [
    {
      id: "seed_send_01",
      type: "send",
      fromPhone: "0920000001",
      toPhone: "0920000003",
      toName: "Ajak Malual",
      amount: 3000,
      note: "School fees",
      status: "success",
      createdAt: hoursAgo(5),
    },
    {
      id: "seed_merchant_01",
      type: "merchant",
      fromPhone: "0920000001",
      toPhone: "0920000002",
      toName: "Achol General Store",
      amount: 4500,
      note: "Weekly shopping",
      reference: "ACHOL7",
      status: "success",
      createdAt: hoursAgo(20),
    },
    {
      id: "seed_bill_01",
      type: "bill",
      fromPhone: "0920000001",
      toName: "Juba Power & Light",
      amount: 1500,
      reference: "JP-4471",
      status: "success",
      createdAt: daysAgo(2),
    },
    {
      id: "seed_topup_01",
      type: "topup",
      fromPhone: "0920000001",
      toPhone: "0920000001",
      toName: "MTN South Sudan airtime",
      amount: 1000,
      network: "MTN South Sudan",
      status: "success",
      createdAt: daysAgo(3),
    },
    {
      id: "seed_send_02",
      type: "send",
      fromPhone: "0920000001",
      toPhone: "0920000004",
      toName: "Bol Ater",
      amount: 113,
      note: "Rent top-up",
      status: "failed",
      createdAt: daysAgo(4),
    },
    {
      id: "seed_bill_02",
      type: "bill",
      fromPhone: "0920000001",
      toName: "City Water Juba",
      amount: 800,
      reference: "CW-2093",
      status: "success",
      createdAt: daysAgo(6),
    },
    {
      id: "seed_send_03",
      type: "send",
      fromPhone: "0920000001",
      toPhone: "0920000005",
      toName: "Deng Majok",
      amount: 2500,
      note: "Transport",
      status: "success",
      createdAt: daysAgo(9),
    },
    {
      id: "seed_in_01",
      type: "merchant",
      fromPhone: "0920000003",
      toPhone: "0920000002",
      toName: "Ajak Malual",
      amount: 2200,
      note: "Maize flour and oil",
      reference: "ACHOL7",
      status: "success",
      createdAt: hoursAgo(7),
    },
    {
      id: "seed_in_02",
      type: "merchant",
      fromPhone: "0920000005",
      toPhone: "0920000002",
      toName: "Deng Majok",
      amount: 900,
      note: "Sugar and tea",
      reference: "ACHOL7",
      status: "success",
      createdAt: daysAgo(1),
    },
    {
      id: "seed_in_03",
      type: "merchant",
      fromPhone: "0920000004",
      toPhone: "0920000002",
      toName: "Bol Ater",
      amount: 113,
      note: "Cooking oil",
      reference: "ACHOL7",
      status: "failed",
      createdAt: daysAgo(2),
    },
    {
      id: "seed_in_04",
      type: "merchant",
      fromPhone: "0920000003",
      toPhone: "0920000002",
      toName: "Ajak Malual",
      amount: 1500,
      note: "Soap and salt",
      reference: "ACHOL7",
      status: "success",
      createdAt: daysAgo(3),
    },
  ];

  const requests: PayRequest[] = [
    {
      id: "seed_req_01",
      merchantPhone: "0920000002",
      merchantName: "Achol General Store",
      customerPhone: "0920000001",
      customerName: "Nyandeng Deng",
      amount: 4500,
      note: "Restock order for Friday",
      status: "pending",
      createdAt: hoursAgo(3),
    },
    {
      id: "seed_req_02",
      merchantPhone: "0920000002",
      merchantName: "Achol General Store",
      customerPhone: "0920000001",
      customerName: "Nyandeng Deng",
      amount: 1200,
      note: "Airtime card",
      status: "paid",
      createdAt: daysAgo(5),
    },
  ];

  return { accounts, transactions, requests, session: null };
}
