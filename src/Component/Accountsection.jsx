import { Fragment, useEffect, useMemo, useState } from "react";
import { exportToExcel } from "../utils/exportToExcel";
import { fetchReport, MONTHS, formatINR } from "../utils/reportFetch";
import { isEmployeeAdmin } from "../utils/adminCheck";
import { canEdit, canDelete, canFeedData } from "../utils/roleCheck";

/* ------------------------------------------------------------------
   Accounts (admin): what came in, how it came in, and what reached the bank.

   RECEIVED  comes from your bills (fetchReport("bill")). Each bill is counted
             by its payment mode: Cash, UPI, Card, Bank transfer or Cheque.
             Paid bills count in full; for unpaid bills only the advance counts.
             Bills need a `paymentMode` field with one of those five values.
             Bills that only say Cash or Online still work: Cash is counted as
             cash, and "Online" with no mode goes to "Other / not set" so you
             can see how much still needs a mode.
   DEPOSITS  are entered here: cash or cheques you took to the bank.
   POSITION  Cash in hand = cash received - cash deposited.
             Cheques to deposit = cheques received - cheques deposited.
             UPI, card and bank transfer go straight to the bank.

   BACKEND: deposits are loaded and saved through the account API.

   Theme: brand blue #0B4BAA, deep navy #051F4A, cyan #00C2CB.
------------------------------------------------------------------- */

const MODES = [
  "Cash",
  "UPI",
  "Credit Card",
  "Debit Card",
  "Bank transfer",
  "Cheque",
];
const OTHER = "Other / not set";
const SOURCES = ["Cash", "Cheque", "UPI", "Debit Card", "Credit Card"];
const PAGE_SIZE = 8;

const MODE_STYLE = {
  Cash: {
    bar: "bg-amber-500",
    tile: "bg-amber-50 text-amber-600",
    dot: "bg-amber-500",
  },
  UPI: {
    bar: "bg-[#0B4BAA]",
    tile: "bg-[#0B4BAA]/10 text-[#0B4BAA]",
    dot: "bg-[#0B4BAA]",
  },
  "Credit Card": {
    bar: "bg-[#00C2CB]",
    tile: "bg-[#00C2CB]/15 text-[#0A8C93]",
    dot: "bg-[#00C2CB]",
  },
  "Debit Card": {
    bar: "bg-teal-500",
    tile: "bg-teal-50 text-teal-600",
    dot: "bg-teal-500",
  },
  Card: {
    bar: "bg-[#00C2CB]",
    tile: "bg-[#00C2CB]/15 text-[#0A8C93]",
    dot: "bg-[#00C2CB]",
  },
  "Bank transfer": {
    bar: "bg-indigo-500",
    tile: "bg-indigo-50 text-indigo-600",
    dot: "bg-indigo-500",
  },
  Cheque: {
    bar: "bg-violet-500",
    tile: "bg-violet-50 text-violet-600",
    dot: "bg-violet-500",
  },
  [OTHER]: {
    bar: "bg-slate-400",
    tile: "bg-slate-100 text-slate-500",
    dot: "bg-slate-400",
  },
};

/* ---------------- helpers ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const keyOfDate = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => keyOfDate(new Date());
const dateOnly = (v) => (v ? String(v).slice(0, 10) : "");
const showDate = (v) =>
  v ? new Date(`${dateOnly(v)}T00:00:00`).toLocaleDateString("en-IN") : "-";
const money = (n) =>
  `${Number(n) < 0 ? "−" : ""}₹${formatINR(Math.abs(Number(n) || 0))}`;

// Same rule as the Bill page: paid bills count in full, unpaid bills only the advance
const receivedOf = (bill) =>
  bill.paymentStatus === "Paid"
    ? bill.total || 0
    : Math.min(bill.advancePayment || 0, bill.total || 0);

const modeOf = (bill) => {
  const m = (bill.paymentMode || "").trim().toLowerCase();
  if (m === "credit card" || m === "credit") return "Credit Card";
  if (m === "debit card" || m === "debit") return "Debit Card";
  if (m === "card" || m === "card payment" || m === "credit/debit card")
    return "Credit Card";
  if (
    m === "upi" ||
    m === "google pay" ||
    m === "gpay" ||
    m === "phonepe" ||
    m === "paytm"
  )
    return "UPI";
  if (m === "bank transfer" || m === "neft" || m === "rtgs" || m === "imps")
    return "Bank transfer";
  if (m === "cheque") return "Cheque";
  if (m === "cash" || bill.status === "Cash") return "Cash";

  const hit = MODES.find((x) => x.toLowerCase() === m);
  if (hit) return hit;
  if (bill.status === "Online") return "UPI";
  return OTHER;
};

const isAdminUser = () => {
  try {
    const d = JSON.parse(localStorage.getItem("loginEmployeeData"));
    return isEmployeeAdmin(d);
  } catch {
    return false;
  }
};

const inPeriod = (dateStr, month, year) => {
  const d = new Date(`${dateOnly(dateStr)}T00:00:00`);
  if (month && Number(month) !== d.getMonth() + 1) return false;
  if (year && Number(year) !== d.getFullYear()) return false;
  return true;
};

/* ---------------- API layer ---------------- */
const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
const BASE = `${BACKEND_URL}/api/account`;
const authHeaders = () => {
  const token =
    localStorage.getItem("webapptoken") || localStorage.getItem("token") || "";
  return {
    "Content-Type": "application/json",
    token,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};
const call = async (url, options = {}) => {
  if (!BACKEND_URL) throw new Error("VITE_BACKEND_URL is not configured.");
  const res = await fetch(url, { headers: authHeaders(), ...options });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || `Request failed (${res.status}).`);
  }
  return json;
};

const realApi = {
  bills: () => fetchReport("bill"),
  deposits: async () => {
    const result = await call(`${BASE}/getAllDeposits`);
    return Array.isArray(result.deposits) ? result.deposits : [];
  },
  create: async (data) =>
    (
      await call(`${BASE}/createDeposit`, {
        method: "POST",
        body: JSON.stringify(data),
      })
    ).deposit,
  update: async (id, data) =>
    (
      await call(`${BASE}/updateDeposit/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      })
    ).deposit,
  remove: async (id) => {
    await call(`${BASE}/deleteDeposit/${id}`, { method: "DELETE" });
  },
};

const api = realApi;

/* ---------------- ui pieces ---------------- */
const Icon = ({ d, className = "h-5 w-5" }) => (
  <svg
    className={`${className} shrink-0`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const ICONS = {
  plus: "M12 5v14M5 12h14",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z",
  trash:
    "M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6",
  download: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3",
  close: "M6 18L18 6M6 6l12 12",
  alert: "M12 8v4M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  check: "M20 6L9 17l-5-5",
  refresh:
    "M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15",
  wallet: "M20 7H5a2 2 0 010-4h13v4zM3 5v14a2 2 0 002 2h15V7M16 14h.01",
  total: "M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
  bank: "M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M12 3l9 5H3z",
  digital:
    "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  // payment modes
  Cash: "M2 6h20v12H2zM12 15a3 3 0 100-6 3 3 0 000 6zM6 9v.01M18 15v.01",
  UPI: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  Card: "M2 5h20v14H2zM2 10h20M6 15h4",
  "Bank transfer": "M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M12 3l9 5H3z",
  Cheque: "M3 6h18v12H3zM7 10h6M7 14h3M15 14l1.5 1.5L20 12",
  "Debit Card": "M2 5h20v14H2zM2 10h20M6 15h4",
  "Credit Card": "M2 5h20v14H2zM2 10h20M6 15h4",
  [OTHER]: "M12 8v4M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
};

const Card = ({ className = "", children }) => (
  <div
    className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}
  >
    {children}
  </div>
);

const Section = ({ title, sub, action, children }) => (
  <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const KPI_TONES = {
  blue: "bg-[#0B4BAA]/10 text-[#0B4BAA]",
  emerald: "bg-emerald-50 text-emerald-600",
  cyan: "bg-[#00C2CB]/15 text-[#0A8C93]",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};
const Kpi = ({
  icon,
  tone,
  label,
  value,
  hint,
  valueClass = "text-slate-900",
}) => (
  <Card>
    <div className="flex items-center justify-between">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <span
        className={`grid h-10 w-10 place-items-center rounded-xl ${KPI_TONES[tone]}`}
      >
        <Icon d={icon} />
      </span>
    </div>
    <p
      className={`mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px] ${valueClass}`}
    >
      {value}
    </p>
    <p className="mt-1 text-[13px] text-slate-500">{hint}</p>
  </Card>
);

const FilterLabel = ({ htmlFor, children }) => (
  <label
    htmlFor={htmlFor}
    className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400"
  >
    {children}
  </label>
);

const inputClass =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4";
const inputOk =
  "border-slate-300 focus:border-[#0B4BAA] focus:ring-[#00C2CB]/20";
const inputErr = "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10";

/* One labelled form field (kept outside the form so typing never loses focus) */
const FormField = ({
  label,
  name,
  optional,
  className = "",
  error,
  children,
  ...props
}) => (
  <div className={className}>
    <label
      htmlFor={`ac-${name}`}
      className="mb-1.5 block text-sm font-semibold text-slate-700"
    >
      {label}
      {optional && (
        <span className="ml-1.5 text-xs font-normal text-slate-400">
          Optional
        </span>
      )}
    </label>
    {children || (
      <input
        id={`ac-${name}`}
        name={name}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${error ? inputErr : inputOk}`}
        {...props}
      />
    )}
    {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
  </div>
);

/* ---------------- deposit form ---------------- */
const EMPTY = {
  depositDate: todayStr(),
  source: "Cash",
  amount: "",
  bankName: "",
  accountLast4: "",
  reference: "",
  depositedBy: "",
  notes: "",
};

function DepositForm({ initial, banks, onClose, onSave }) {
  const editing = !!initial;
  const [form, setForm] = useState(
    initial
      ? {
          ...EMPTY,
          ...initial,
          depositDate: dateOnly(initial.depositDate),
          amount: String(initial.amount ?? ""),
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [busy, onClose]);

  const set = (name, value) => {
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => (p[name] ? { ...p, [name]: "" } : p));
  };
  const onChange = (e) => {
    const { name, value } = e.target;
    if (name === "amount" && !/^\d*\.?\d{0,2}$/.test(value)) return;
    if (name === "accountLast4" && (!/^\d*$/.test(value) || value.length > 4))
      return;
    set(name, value);
  };
  const bind = (name) => ({ value: form[name], onChange, error: errors[name] });

  const validate = () => {
    const e = {};
    if (!form.depositDate) e.depositDate = "Choose the deposit date.";
    else if (form.depositDate > todayStr())
      e.depositDate = "The date cannot be in the future.";
    if (!(Number(form.amount) > 0)) e.amount = "Enter an amount above 0.";
    if (!form.bankName.trim()) e.bankName = "Enter the bank name.";
    if (form.accountLast4 && form.accountLast4.length !== 4)
      e.accountLast4 = "Enter the last 4 digits.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setSubmitError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await onSave(
        {
          ...form,
          amount: Number(form.amount),
          bankName: form.bankName.trim(),
          reference: form.reference.trim(),
          depositedBy: form.depositedBy.trim(),
          notes: form.notes.trim(),
        },
        initial?._id,
      );
    } catch (err) {
      setSubmitError(err.message || "Could not save. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ac-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10"
      >
        <header className="flex items-start justify-between gap-4 bg-gradient-to-br from-[#0B4BAA] to-[#051F4A] px-6 py-5 text-white">
          <div>
            <h2 id="ac-title" className="text-xl font-semibold tracking-tight">
              {editing ? "Edit bank deposit" : "Record bank deposit"}
            </h2>
            <p className="mt-1 text-sm text-blue-100/80">
              Record cash, cheque, UPI, debit-card or credit-card
              receipts/settlements in your bank account.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg p-2 text-blue-100/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
          >
            <Icon d={ICONS.close} />
          </button>
        </header>

        <form
          onSubmit={submit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {submitError}
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                What was deposited
              </span>
              <div
                role="radiogroup"
                aria-label="What was deposited"
                className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
              >
                {SOURCES.map((s) => {
                  const on = form.source === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set("source", s)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] ${on ? "bg-white text-[#0B4BAA] shadow-sm" : "text-slate-600 hover:text-[#0B4BAA]"}`}
                    >
                      <Icon d={ICONS[s]} className="h-4 w-4" /> {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <FormField
                label="Deposit date"
                name="depositDate"
                type="date"
                max={todayStr()}
                {...bind("depositDate")}
              />
              <FormField
                label="Amount (₹)"
                name="amount"
                inputMode="decimal"
                placeholder="0"
                {...bind("amount")}
              />
              <FormField
                label="Bank name"
                name="bankName"
                list="ac-banks"
                placeholder="e.g. HDFC Bank"
                autoComplete="off"
                {...bind("bankName")}
              />
              <FormField
                label="Account (last 4 digits)"
                name="accountLast4"
                optional
                inputMode="numeric"
                placeholder="e.g. 4821"
                {...bind("accountLast4")}
              />
              <FormField
                label={
                  form.source === "Cheque"
                    ? "Cheque number"
                    : form.source === "UPI"
                      ? "UPI transaction ID"
                      : form.source.includes("Card")
                        ? "Card transaction reference"
                        : "Slip number"
                }
                name="reference"
                optional
                {...bind("reference")}
              />
              <FormField
                label="Deposited by"
                name="depositedBy"
                optional
                {...bind("depositedBy")}
              />
              <FormField
                label="Notes"
                name="notes"
                optional
                className="sm:col-span-2"
                {...bind("notes")}
              >
                <textarea
                  id="ac-notes"
                  name="notes"
                  rows={2}
                  value={form.notes}
                  onChange={onChange}
                  className={`${inputClass} ${inputOk} resize-y`}
                />
              </FormField>
            </div>
            <datalist id="ac-banks">
              {banks.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#0B4BAA] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0B4BAA]/30 transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Saving..." : editing ? "Save changes" : "Record deposit"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */
const Accounts = () => {
  const [bills, setBills] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [loadingBills, setLoadingBills] = useState(true);
  const [loadingDeposits, setLoadingDeposits] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);

  let loginUser = null;
  try {
    loginUser = JSON.parse(localStorage.getItem("loginEmployeeData"));
  } catch {
    loginUser = null;
  }
  const userCanEdit = canEdit(loginUser);
  const userCanDelete = canDelete(loginUser);
  const userCanFeed = canFeedData(loginUser);

  const allowed = isAdminUser();
  const loading = loadingBills || loadingDeposits;

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Receipts follow the period (the server filters bills by month and year)
  useEffect(() => {
    if (!allowed) return undefined;
    let active = true;
    (async () => {
      setLoadingBills(true);
      setError("");
      try {
        const data = await api.bills();
        if (active) setBills(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) {
          console.error("Error loading bills:", err);
          setError("Failed to load the bills. Please try again.");
          setBills([]);
        }
      } finally {
        if (active) setLoadingBills(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadKey, allowed]);

  // Filter the complete bill history locally, so every year with real records is available.
  const periodBills = useMemo(
    () => bills.filter((bill) => inPeriod(bill.date, month, year)),
    [bills, month, year],
  );

  const availableYears = useMemo(() => {
    const values = [
      ...bills.map((bill) => dateOnly(bill.date).slice(0, 4)),
      ...deposits.map((deposit) => dateOnly(deposit.depositDate).slice(0, 4)),
    ];
    return [...new Set(values.filter((value) => /^\d{4}$/.test(value)))].sort(
      (a, b) => Number(b) - Number(a),
    );
  }, [bills, deposits]);

  // Deposits are loaded once and filtered here
  useEffect(() => {
    if (!allowed) return undefined;
    let active = true;
    (async () => {
      setLoadingDeposits(true);
      try {
        const data = await api.deposits();
        if (active) setDeposits(data);
      } catch (err) {
        if (active) {
          console.error("Error loading deposits:", err);
          setError("Failed to load the bank deposits. Please try again.");
        }
      } finally {
        if (active) setLoadingDeposits(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadKey, allowed]);

  useEffect(() => setPage(1), [month, year]);

  const periodDeposits = useMemo(
    () =>
      deposits
        .filter((d) => inPeriod(d.depositDate, month, year))
        .sort((a, b) =>
          dateOnly(b.depositDate).localeCompare(dateOnly(a.depositDate)),
        ),
    [deposits, month, year],
  );

  /* ---------- numbers ---------- */
  const calc = useMemo(() => {
    const by = Object.fromEntries(
      [...MODES, OTHER].map((m) => [m, { amount: 0, count: 0 }]),
    );
    periodBills.forEach((b) => {
      const amt = receivedOf(b);
      if (amt <= 0) return;
      const m = modeOf(b);
      by[m].amount += amt;
      by[m].count += 1;
    });
    const totalReceived = Object.values(by).reduce((s, x) => s + x.amount, 0);

    const dep = Object.fromEntries(SOURCES.map((source) => [source, 0]));
    periodDeposits.forEach((d) => {
      if (dep[d.source] !== undefined) dep[d.source] += Number(d.amount) || 0;
    });
    const totalDeposited = Object.values(dep).reduce(
      (sum, amount) => sum + amount,
      0,
    );
    const digital =
      (by.UPI?.amount || 0) +
      (by["Credit Card"]?.amount || 0) +
      (by["Debit Card"]?.amount || 0) +
      (by["Bank transfer"]?.amount || 0);

    return {
      by,
      totalReceived,
      dep,
      totalDeposited,
      digital,
      cashInHand: by.Cash.amount - dep.Cash,
      chequePending: by.Cheque.amount - dep.Cheque,
    };
  }, [periodBills, periodDeposits]);

  const pct = (v) =>
    calc.totalReceived > 0 ? (v / calc.totalReceived) * 100 : 0;
  const rows = [...MODES, ...(calc.by[OTHER].amount > 0 ? [OTHER] : [])];

  const pages = Math.max(1, Math.ceil(periodDeposits.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageRows = periodDeposits.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const bankNames = useMemo(
    () =>
      [
        ...new Set(
          deposits.map((d) => (d.bankName || "").trim()).filter(Boolean),
        ),
      ].sort(),
    [deposits],
  );

  const monthName = month
    ? MONTHS.find((m) => String(m.value) === String(month))?.label
    : "";
  const periodLabel =
    month && year
      ? `${monthName} ${year}`
      : year
        ? `Year ${year}`
        : month
          ? `${monthName}, all years`
          : "All time";
  const hasPeriod = !!(month || year);

  const chips = [
    month && { key: "m", label: monthName, clear: () => setMonth("") },
    year && { key: "y", label: String(year), clear: () => setYear("") },
  ].filter(Boolean);
  const clearAll = () => {
    setMonth("");
    setYear("");
  };

  /* ---------- actions ---------- */
  const save = async (payload, id) => {
    if (id) {
      const updated = await api.update(id, payload);
      setDeposits((l) =>
        l.map((d) => (d._id === id ? { ...d, ...updated } : d)),
      );
      setToast({ type: "success", text: "Deposit updated." });
    } else {
      const created = await api.create(payload);
      setDeposits((l) => [created, ...l]);
      setToast({ type: "success", text: "Deposit recorded." });
    }
    setFormOpen(false);
    setEditing(null);
  };

  const remove = async (d) => {
    if (
      !window.confirm(
        `Delete the ${d.source.toLowerCase()} deposit of ${money(d.amount)}? This cannot be undone.`,
      )
    )
      return;
    try {
      await api.remove(d._id);
      setDeposits((l) => l.filter((x) => x._id !== d._id));
      setToast({ type: "success", text: "Deposit deleted." });
    } catch (err) {
      setToast({
        type: "error",
        text: err.message || "Could not delete the deposit.",
      });
    }
  };

  const downloadExcel = () => {
    const out = [];
    [...MODES, OTHER].forEach((m) =>
      out.push({
        Section: "Received",
        Label: m,
        Detail: `${calc.by[m]?.count || 0} bills`,
        Amount: calc.by[m]?.amount || 0,
      }),
    );
    out.push({
      Section: "Received",
      Label: "Total received",
      Detail: "",
      Amount: calc.totalReceived,
    });
    periodDeposits.forEach((d) =>
      out.push({
        Section: "Bank deposits",
        Label: showDate(d.depositDate),
        Detail: [d.source, d.bankName, d.reference].filter(Boolean).join(", "),
        Amount: Number(d.amount) || 0,
      }),
    );
    out.push({
      Section: "Summary",
      Label: "Total deposited in bank",
      Detail: "",
      Amount: calc.totalDeposited,
    });
    out.push({
      Section: "Summary",
      Label: "Cash in hand",
      Detail: "Cash received minus cash deposited",
      Amount: calc.cashInHand,
    });
    out.push({
      Section: "Summary",
      Label: "Cheques to deposit",
      Detail: "Cheques received minus cheques deposited",
      Amount: calc.chequePending,
    });
    exportToExcel({
      data: out,
      fileName: `Accounts_${hasPeriod ? periodLabel.replace(/\s+/g, "_") : "All_time"}`,
      sheetName: "Accounts",
    });
  };

  if (!allowed) {
    return (
      <div className="p-6 text-sm text-slate-600">
        You are not authorized to access this page.
      </div>
    );
  }

  const balanceText = (v, noun, doneText) =>
    v > 0
      ? { text: `${money(v)} ${noun}`, cls: "text-amber-700" }
      : v === 0
        ? { text: doneText, cls: "text-emerald-700" }
        : {
            text: `Deposited ${money(-v)} more than received`,
            cls: "text-rose-600",
          };

  const cashStatus = balanceText(
    calc.cashInHand,
    "still in hand",
    "All cash deposited",
  );
  const chequeStatus = balanceText(
    calc.chequePending,
    "still to deposit",
    "All cheques deposited",
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Accounts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review collections, track cash and cheque deposits, and export your
            accounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={downloadExcel}
            disabled={loading || !!error}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-emerald-700"
          >
            <Icon d={ICONS.download} className="h-4 w-4" /> Excel
          </button>
          {userCanFeed && (
            <button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0B4BAA]/30 transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
            >
              <Icon d={ICONS.plus} className="h-4 w-4" /> Record deposit
            </button>
          )}
        </div>
      </header>

      {/* Filters */}
      <section aria-label="Filters">
        <Card>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-800">
                Period
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Applies to everything below: received amounts, bank deposits and
                the Excel file.
              </p>
            </div>
            <p className="rounded-full bg-[#0B4BAA]/10 px-3 py-1 text-sm font-semibold text-[#0B4BAA]">
              {periodLabel}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FilterLabel htmlFor="ac-f-month">Month</FilterLabel>
              <select
                id="ac-f-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className={`${inputClass} ${inputOk}`}
              >
                <option value="">All months</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FilterLabel htmlFor="ac-f-year">Year</FilterLabel>
              <select
                id="ac-f-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className={`${inputClass} ${inputOk}`}
              >
                <option value="">All years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active
              </span>
              {chips.map((c) => (
                <span
                  key={c.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4BAA]/10 py-1 pl-3 pr-1.5 text-xs font-semibold text-[#0B4BAA]"
                >
                  {c.label}
                  <button
                    type="button"
                    onClick={c.clear}
                    aria-label={`Remove filter ${c.label}`}
                    className="grid h-5 w-5 place-items-center rounded-full transition hover:bg-[#0B4BAA]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                  >
                    <Icon d={ICONS.close} className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 text-sm font-semibold text-slate-500 underline-offset-2 transition hover:text-[#0B4BAA] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
              >
                Clear all
              </button>
            </div>
          )}
        </Card>
      </section>

      {loading ? (
        <div
          className="animate-pulse space-y-6"
          aria-busy="true"
          aria-label="Loading accounts"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      ) : error ? (
        <Card className="text-center">
          <p className="text-base font-bold text-slate-800">{error}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
          >
            <Icon d={ICONS.refresh} className="h-4 w-4" /> Try again
          </button>
        </Card>
      ) : (
        <>
          {/* Summary */}
          <Section title="Summary" sub={`For ${periodLabel.toLowerCase()}.`}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi
                icon={ICONS.total}
                tone="blue"
                label="Total received"
                value={money(calc.totalReceived)}
                hint={`${periodBills.length} ${periodBills.length === 1 ? "bill" : "bills"} in this period`}
              />
              <Kpi
                icon={ICONS.digital}
                tone="cyan"
                label="Received digitally"
                value={money(calc.digital)}
                hint="UPI, card and bank transfer"
              />
              <Kpi
                icon={ICONS.wallet}
                tone={calc.cashInHand < 0 ? "rose" : "amber"}
                label="Cash in hand"
                value={money(calc.cashInHand)}
                hint="Cash received minus cash deposited"
                valueClass={
                  calc.cashInHand < 0 ? "text-rose-600" : "text-slate-900"
                }
              />
              <Kpi
                icon={ICONS.bank}
                tone="emerald"
                label="Deposited in bank"
                value={money(calc.totalDeposited)}
                hint={`Cash ${money(calc.dep.Cash)} · Cheque ${money(calc.dep.Cheque)} · UPI ${money(calc.dep.UPI)} · Debit ${money(calc.dep["Debit Card"])} · Credit ${money(calc.dep["Credit Card"])}`}
              />
            </div>
          </Section>

          {/* By payment mode */}
          <Section
            title="Received by payment mode"
            sub="How patients paid. Paid bills count in full, unpaid bills only their partial payment."
          >
            {calc.totalReceived === 0 ? (
              <Card className="py-10 text-center text-sm text-slate-500">
                No payments were received in this period.
              </Card>
            ) : (
              <>
                <Card>
                  <div
                    className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100"
                    role="img"
                    aria-label={`Share of received amount: ${rows.map((m) => `${m} ${Math.round(pct(calc.by[m].amount))}%`).join(", ")}`}
                  >
                    {rows.map((m) => (
                      <div
                        key={m}
                        className={`${MODE_STYLE[m].bar} h-full`}
                        style={{ width: `${pct(calc.by[m].amount)}%` }}
                        title={`${m}: ${money(calc.by[m].amount)}`}
                      />
                    ))}
                  </div>
                </Card>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {rows.map((m) => {
                    const v = calc.by[m];
                    return (
                      <Card key={m}>
                        <div className="flex items-center gap-3">
                          <span
                            className={`grid h-11 w-11 place-items-center rounded-xl ${MODE_STYLE[m].tile}`}
                          >
                            <Icon d={ICONS[m]} />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-500">
                              {m}
                            </p>
                            <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                              {money(v.amount)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${MODE_STYLE[m].bar}`}
                            style={{ width: `${pct(v.amount)}%` }}
                          />
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          {Math.round(pct(v.amount))}% of the total, {v.count}{" "}
                          {v.count === 1 ? "bill" : "bills"}
                        </p>
                      </Card>
                    );
                  })}
                </div>
                {calc.by[OTHER].amount > 0 && (
                  <p className="flex items-start gap-2 text-[13px] text-slate-500">
                    <Icon
                      d={ICONS.alert}
                      className="mt-0.5 h-4 w-4 text-amber-500"
                    />
                    {money(calc.by[OTHER].amount)} came from bills with no
                    payment mode (online payments without UPI, card or bank
                    transfer chosen). Set a payment mode on those bills to
                    include them above.
                  </p>
                )}
              </>
            )}
          </Section>

          {/* Position */}
          <Section
            title="Cash and bank position"
            sub="How much of what was received has reached the bank."
          >
            <Card className="!p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3 font-semibold">Payment mode</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Received
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Deposited in bank
                      </th>
                      <th className="px-5 py-3 font-semibold">Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-slate-100">
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        Cash
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-700">
                        {money(calc.by.Cash.amount)}
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-700">
                        {money(calc.dep.Cash)}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-semibold ${cashStatus.cls}`}
                      >
                        {cashStatus.text}
                      </td>
                    </tr>
                    <tr className="border-t border-slate-100">
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        Cheque
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-700">
                        {money(calc.by.Cheque.amount)}
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-700">
                        {money(calc.dep.Cheque)}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-semibold ${chequeStatus.cls}`}
                      >
                        {chequeStatus.text}
                      </td>
                    </tr>
                    {["UPI", "Debit Card", "Credit Card", "Bank transfer"].map(
                      (m) => (
                        <tr key={m} className="border-t border-slate-100">
                          <td className="px-5 py-3.5 font-semibold text-slate-800">
                            {m}
                          </td>
                          <td className="px-3 py-3.5 text-right text-slate-700">
                            {money(calc.by[m]?.amount || 0)}
                          </td>
                          <td className="px-3 py-3.5 text-right text-slate-700">
                            {calc.dep[m] > 0 ? money(calc.dep[m]) : "-"}
                          </td>
                          <td className="px-5 py-3.5 text-slate-500">
                            Goes straight to the bank
                          </td>
                        </tr>
                      ),
                    )}
                    {calc.by[OTHER].amount > 0 && (
                      <tr className="border-t border-slate-100">
                        <td className="px-5 py-3.5 font-semibold text-slate-800">
                          {OTHER}
                        </td>
                        <td className="px-3 py-3.5 text-right text-slate-700">
                          {money(calc.by[OTHER].amount)}
                        </td>
                        <td className="px-3 py-3.5 text-right text-slate-300">
                          -
                        </td>
                        <td className="px-5 py-3.5 text-slate-500">
                          Payment mode not set
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">
                      <td className="px-5 py-3.5">Total</td>
                      <td className="px-3 py-3.5 text-right">
                        {money(calc.totalReceived)}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        {money(calc.totalDeposited)}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-semibold text-slate-600">
                        In bank so far:{" "}
                        {money(calc.digital + calc.dep.Cash + calc.dep.Cheque)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>
            {hasPeriod && (
              <p className="flex items-start gap-2 text-[13px] text-slate-500">
                <Icon
                  d={ICONS.alert}
                  className="mt-0.5 h-4 w-4 text-amber-500"
                />
                These balances cover only {periodLabel.toLowerCase()}. Cash
                taken in one month and deposited in the next will look
                unbalanced here. Choose All time for the running balance.
              </p>
            )}
          </Section>

          {/* Deposits */}
          <Section
            title="Bank deposits"
            sub={`${periodDeposits.length} ${periodDeposits.length === 1 ? "deposit" : "deposits"} in this period, ${money(calc.totalDeposited)} in total.`}
          >
            <Card className="!p-0">
              {periodDeposits.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-base font-semibold text-slate-700">
                    No deposits recorded
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Record each cash, cheque, UPI, debit-card or credit-card
                    deposit/settlement to keep your bank records accurate.
                  </p>
                  {userCanFeed && (
                    <button
                      onClick={() => {
                        setEditing(null);
                        setFormOpen(true);
                      }}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
                    >
                      <Icon d={ICONS.plus} className="h-4 w-4" /> Record deposit
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <th className="px-5 py-3 font-semibold">Date</th>
                          <th className="px-3 py-3 font-semibold">Deposited</th>
                          <th className="px-3 py-3 text-right font-semibold">
                            Amount
                          </th>
                          <th className="px-3 py-3 font-semibold">Bank</th>
                          <th className="px-3 py-3 font-semibold">Reference</th>
                          <th className="px-3 py-3 font-semibold">By</th>
                          {(userCanEdit || userCanDelete) && (
                            <th className="px-5 py-3">
                              <span className="sr-only">Actions</span>
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {pageRows.map((d) => (
                          <Fragment key={d._id}>
                            <tr className="border-t border-slate-100 transition hover:bg-slate-50">
                              <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                                {showDate(d.depositDate)}
                              </td>
                              <td className="px-3 py-3.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${MODE_STYLE[d.source]?.tile || "bg-slate-100 text-slate-600"}`}
                                >
                                  <Icon
                                    d={ICONS[d.source] || ICONS[OTHER]}
                                    className="h-3.5 w-3.5"
                                  />{" "}
                                  {d.source}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 text-right font-bold text-slate-900">
                                {money(d.amount)}
                              </td>
                              <td className="px-3 py-3.5">
                                <p className="font-semibold text-slate-800">
                                  {d.bankName}
                                </p>
                                {d.accountLast4 && (
                                  <p className="text-xs text-slate-400">
                                    Account ending {d.accountLast4}
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-3.5 text-slate-600">
                                {d.reference || (
                                  <span className="text-slate-300">-</span>
                                )}
                                {d.notes && (
                                  <p
                                    className="max-w-[12rem] truncate text-xs text-slate-400"
                                    title={d.notes}
                                  >
                                    {d.notes}
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-3.5 text-slate-600">
                                {d.depositedBy || (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                              {(userCanEdit || userCanDelete) && (
                                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                  {userCanEdit && (
                                    <button
                                      onClick={() => {
                                        setEditing(d);
                                        setFormOpen(true);
                                      }}
                                      aria-label={`Edit deposit of ${money(d.amount)} on ${showDate(d.depositDate)}`}
                                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-[#0B4BAA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                                    >
                                      <Icon
                                        d={ICONS.edit}
                                        className="h-[18px] w-[18px]"
                                      />
                                    </button>
                                  )}
                                  {userCanDelete && (
                                    <button
                                      onClick={() => remove(d)}
                                      aria-label={`Delete deposit of ${money(d.amount)} on ${showDate(d.depositDate)}`}
                                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                                    >
                                      <Icon
                                        d={ICONS.trash}
                                        className="h-[18px] w-[18px]"
                                      />
                                    </button>
                                  )}
                                </td>
                              )}
                            </tr>
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row">
                    <span>
                      Showing {(safePage - 1) * PAGE_SIZE + 1}–
                      {Math.min(safePage * PAGE_SIZE, periodDeposits.length)} of{" "}
                      {periodDeposits.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(safePage - 1)}
                        disabled={safePage <= 1}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="px-1 font-medium text-slate-700">
                        Page {safePage} of {pages}
                      </span>
                      <button
                        onClick={() => setPage(safePage + 1)}
                        disabled={safePage >= pages}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </Card>
          </Section>
        </>
      )}

      {formOpen && (
        <DepositForm
          initial={editing}
          banks={bankNames}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSave={save}
        />
      )}

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed bottom-6 right-6 z-[100] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.type === "error" ? "bg-rose-600" : "bg-[#051F4A]"}`}
        >
          <Icon
            d={toast.type === "error" ? ICONS.alert : ICONS.check}
            className="h-5 w-5"
          />
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default Accounts;
