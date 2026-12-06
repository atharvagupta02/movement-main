// One place that works out what has been paid on a bill, so the invoice PDF,
// the patient's billing card and the edit page all show the same figures for
// every bill, including older ones.
//
// Older bills were saved with only the advance. When they were later marked
// Paid, nothing recorded how much was received then, or when. For those bills
// the missing amount is shown as a balance payment on the Paid date. Bills
// that already have recorded payments (paymentHistory) use those instead.

const round2 = (n) => Math.round(n * 100) / 100;

export const getBillPayments = (bill = {}) => {
  const total = Math.max(0, Number(bill.total) || 0);
  const isPaid =
    String(bill.paymentStatus || "")
      .trim()
      .toLowerCase() === "paid";

  // advancePayment holds the first advance plus any payments recorded later
  const recordedAdvance = Math.max(0, Number(bill.advancePayment) || 0);

  const history = (
    Array.isArray(bill.paymentHistory) ? bill.paymentHistory : []
  )
    .filter((p) => Number(p?.amount) > 0)
    .map((p) => ({ ...p, amount: Number(p.amount), derived: false }));

  const historyTotal = history.reduce((sum, p) => sum + p.amount, 0);
  const initialAdvance = Math.max(0, round2(recordedAdvance - historyTotal));

  const recorded = Math.min(total, recordedAdvance);
  const missing = isPaid ? Math.max(0, round2(total - recorded)) : 0;

  const payments = [...history];
  if (missing > 0.005) {
    payments.push({
      amount: missing,
      date: bill.paidDate || bill.date || null,
      mode: "",
      derived: true,
    });
  }

  return {
    total,
    isPaid,
    initialAdvance,
    payments,
    received: isPaid ? total : recorded,
    due: isPaid ? 0 : Math.max(0, round2(total - recorded)),
  };
};
