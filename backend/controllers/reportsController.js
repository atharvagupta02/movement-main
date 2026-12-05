import billModel from "../models/billReportModels.js";
import expensesModel from "../models/expensesReportModels.js";
import inventoryModel from "../models/inventoryReportModels.js";
import Patient from "../models/patientModel.js";
import rentModel from "../models/rentReportModels.js";
import salaryModel from "../models/salaryReportModels.js";
import Investment from "../models/investmentModel.js";
import {
  toNum,
  matchesPeriod,
  matchesPeriodString,
} from "../utils/reportFilters.js";

// Effective purchase date for an inventory item. Older records (created before
// the per-item `date` field existed) have no date; bucket those by the parent
// document's createdAt — a stable, correct proxy — instead of dropping them or
// letting them float to "now".
const itemDate = (item, doc) => item?.date || doc?.createdAt;

export const generateNextBillNumber = async () => {
  const bills = await billModel
    .find({ billNumber: { $exists: true, $ne: "" } })
    .select("billNumber")
    .sort({ _id: -1 })
    .limit(500)
    .lean();

  let maxSeq = 0;
  let billYear = "2025";

  for (const b of bills) {
    const numStr = String(b.billNumber || "").trim();
    const m = numStr.match(/^(?:MOV|INV)-(\d{4})-(\d+)$/i);
    if (m) {
      const seq = parseInt(m[2], 10);
      if (seq > maxSeq) {
        maxSeq = seq;
        billYear = m[1];
      }
    } else {
      const m2 = numStr.match(/(\d+)$/);
      if (m2) {
        const seq = parseInt(m2[1], 10);
        if (seq > maxSeq) maxSeq = seq;
      }
    }
  }

  if (maxSeq === 0) {
    const total = await billModel.countDocuments();
    maxSeq = total;
  }

  const nextSeq = maxSeq + 1;
  return `MOV-${billYear}-${String(nextSeq).padStart(3, "0")}`;
};

const getNextBillNumberHandler = async (req, res) => {
  try {
    const nextBillNumber = await generateNextBillNumber();
    res
      .status(200)
      .json({ success: true, nextBillNumber, billNumber: nextBillNumber });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createBill = async (req, res) => {
  try {
    const rawData = req.body.formData || req.body;
    const pid = req.body.patientId || rawData.patientId;

    let patient = null;
    if (pid) {
      patient = await Patient.findById(pid);
    }

    let billNumber = (rawData.billNumber || "").trim();
    if (!billNumber) {
      billNumber = await generateNextBillNumber();
    }

    const items =
      Array.isArray(rawData.items) && rawData.items.length > 0
        ? rawData.items.map((it) => ({
            name: it.name || "Consultation / Service",
            qty: Number(it.qty) || 1,
            price: Number(it.price) || 0,
          }))
        : [
            {
              name: "Consultation / Service",
              qty: Number(rawData.sessions || 1),
              price: Number(rawData.total || 0),
            },
          ];

    const calcTotal = items.reduce((s, it) => s + it.qty * it.price, 0);
    const total = Number(rawData.total ?? calcTotal);
    const advancePayment = Number(
      rawData.advancePayment ?? rawData.paidNow ?? 0,
    );
    const amountInWallet = Number(
      rawData.amountInWallet ?? rawData.balance ?? 0,
    );
    const sessionsBilled = Number(
      rawData.sessionsBilled ?? rawData.sessions ?? items[0]?.qty ?? 0,
    );

    const billData = {
      ...rawData,
      billNumber,
      customer:
        rawData.customer ||
        rawData.patientName ||
        patient?.personalDetails?.name ||
        "Patient",
      billType: rawData.billType || rawData.serviceType || "Home",
      serviceType: rawData.serviceType || rawData.billType || "Home",
      date: rawData.date ? new Date(rawData.date) : new Date(),
      status:
        rawData.status ||
        (rawData.paymentMethod === "Cash" ? "Cash" : "Online"),
      paymentMode: rawData.paymentMode || rawData.paymentMethod || "",
      transactionId: rawData.transactionId || "",
      paymentStatus:
        rawData.paymentStatus ||
        (advancePayment >= total && total > 0 ? "Paid" : "Unpaid"),
      paidDate:
        rawData.paymentStatus === "Paid" ||
        (!rawData.paymentStatus && advancePayment >= total && total > 0)
          ? rawData.paidDate
            ? new Date(rawData.paidDate)
            : rawData.date
              ? new Date(rawData.date)
              : new Date()
          : null,
      items,
      total,
      subtotal: Number(rawData.subtotal ?? total),
      advancePayment,
      amountInWallet,
      sessionsBilled,
      patientId: patient?._id || pid || undefined,
    };

    const newBill = await billModel.create(billData);

    let updatedPatient = null;
    if (patient) {
      updatedPatient = await Patient.findByIdAndUpdate(
        patient._id,
        {
          $push: {
            billing: newBill._id,
          },
        },
        { new: true },
      );
    }

    res.status(201).json({
      success: true,
      message: "Bill created successfully",
      bill: newBill,
      patient: updatedPatient,
      billNumber: newBill.billNumber,
    });
  } catch (err) {
    console.error("createBill error:", err);
    res.status(400).json({
      success: false,
      message: "Failed to create bill",
      error: err.message,
    });
  }
};

const getBill = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let bills = await billModel.find().sort({ date: -1, createdAt: -1 });
    if (month || year) {
      bills = bills.filter((b) => matchesPeriod(b.date, month, year));
    }

    res.status(200).json({
      success: true,
      message: "Bills retrieved successfully",
      data: bills,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to retrieve bills",
      error: err.message,
    });
  }
};

const updateBill = async (req, res) => {
  try {
    const { id } = req.params;
    const bill = await billModel.findById(id);

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    // Check if full formData was sent (from CreateBill editing mode or Bill.jsx EditBillModal)
    if (
      req.body.formData ||
      Array.isArray(req.body.items) ||
      req.body.customer !== undefined
    ) {
      const formData = req.body.formData || req.body;

      if (formData.customer) bill.customer = formData.customer;
      if (formData.date) bill.date = formData.date;
      if (formData.billType) bill.billType = formData.billType;
      if (formData.status) bill.status = formData.status;
      if (formData.paymentMode !== undefined)
        bill.paymentMode = formData.paymentMode;
      if (formData.transactionId !== undefined)
        bill.transactionId = formData.transactionId;
      if (formData.paymentStatus) {
        if (formData.paymentStatus === "Paid") {
          bill.paidDate = formData.paidDate
            ? new Date(formData.paidDate)
            : bill.paidDate || new Date();
        } else if (formData.paymentStatus === "Unpaid") {
          bill.paidDate = null;
        }
        bill.paymentStatus = formData.paymentStatus;
      }
      if (Array.isArray(formData.items)) bill.items = formData.items;
      if (formData.total !== undefined) bill.total = Number(formData.total);
      if (formData.advancePayment !== undefined)
        bill.advancePayment = Number(formData.advancePayment);
      if (formData.amountInWallet !== undefined)
        bill.amountInWallet = Number(formData.amountInWallet);
      if (formData.sessionsBilled !== undefined)
        bill.sessionsBilled = Number(formData.sessionsBilled);

      await bill.save();

      return res.status(200).json({
        success: true,
        message: "Bill updated successfully",
        bill,
      });
    }

    // Quick payment status update
    const status = req.body.paymentStatus || req.body.status;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Payment status or formData is required",
      });
    }

    if (!["Paid", "Unpaid"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status (Only Paid / Unpaid allowed)",
      });
    }

    if (status === "Paid") {
      bill.paidDate = req.body.paidDate
        ? new Date(req.body.paidDate)
        : bill.paidDate || new Date();
    } else if (status === "Unpaid") {
      bill.paidDate = null;
    }

    bill.paymentStatus = status;
    await bill.save();

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      bill,
    });
  } catch (error) {
    console.log("PUT update error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
const updateBillPaymentStatus = updateBill;

const deleteBill = async (req, res) => {
  try {
    const id = req.params.id;
    const bill = await billModel.findByIdAndDelete(id);

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    // Remove bill reference from patient's billing array
    if (bill.patientId) {
      await Patient.findByIdAndUpdate(bill.patientId, {
        $pull: { billing: bill._id },
      });
    } else {
      await Patient.updateMany(
        { billing: bill._id },
        { $pull: { billing: bill._id } },
      );
    }

    res.status(200).json({
      success: true,
      message: "Bill deleted successfully",
      data: bill,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to delete bill",
      error: err.message,
    });
  }
};

const createExpenses = async (req, res) => {
  try {
    const { ...formData } = req.body;
    console.log(formData);
    const newExpenses = new expensesModel(formData);
    const savedExpenses = await newExpenses.save();
    res.status(201).json({
      success: true,
      message: "Expenses created successfully",
      data: savedExpenses,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to create expenses",
      error: err.message,
    });
  }
};

const getExpenses = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let expenses = await expensesModel.find().sort({ date: -1, createdAt: -1 });
    if (month || year) {
      expenses = expenses.filter((e) => matchesPeriod(e.date, month, year));
    }

    res.status(200).json({
      success: true,
      message: "Expenses retrieved successfully",
      data: expenses,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to retrieve expenses",
      error: err.message,
    });
  }
};

const createInventory = async (req, res) => {
  try {
    const { ...formData } = req.body;
    console.log(formData);
    const newInventory = new inventoryModel(formData);
    const savedInventory = await newInventory.save();
    res.status(201).json({
      success: true,
      message: "Inventory created successfully",
      data: savedInventory,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to create inventory",
      error: err.message,
    });
  }
};

const getInventory = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let inventory = await inventoryModel.find().sort({ createdAt: -1 });
    if (month || year) {
      // Inventory has no top-level date — filter by each item's purchase date
      // and recompute the doc total from only the matching items.
      inventory = inventory
        .map((doc) => {
          const o = doc.toObject();
          const items = (o.items || []).filter((it) =>
            matchesPeriod(itemDate(it, o), month, year),
          );
          const total = items.reduce(
            (s, it) => s + (it.quantity || 1) * (it.unitPrice || 0),
            0,
          );
          return { ...o, items, total };
        })
        .filter((o) => o.items.length > 0);
    }

    res.status(200).json({
      success: true,
      message: "Inventory retrieved successfully",
      data: inventory,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to retrieve inventory",
      error: err.message,
    });
  }
};

const updateExpenses = async (req, res) => {
  try {
    const { id } = req.params;
    const { ...formData } = req.body;
    const updated = await expensesModel.findByIdAndUpdate(id, formData, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: updated,
      expense: updated,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to update expense",
      error: err.message,
    });
  }
};

const deleteExpenses = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await expensesModel.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
      data: deleted,
      expense: deleted,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to delete expense",
      error: err.message,
    });
  }
};

const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { ...formData } = req.body;
    const updated = await inventoryModel.findByIdAndUpdate(id, formData, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Inventory purchase not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Inventory updated successfully",
      data: updated,
      inventory: updated,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to update inventory",
      error: err.message,
    });
  }
};

const deleteInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await inventoryModel.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Inventory purchase not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Purchase deleted successfully",
      data: deleted,
      inventory: deleted,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to delete inventory",
      error: err.message,
    });
  }
};

const createRent = async (req, res) => {
  try {
    const { ...formData } = req.body;
    console.log(formData);
    const newRent = new rentModel(formData);
    const savedRent = await newRent.save();
    res.status(201).json({
      success: true,
      message: "Rent created successfully",
      data: savedRent,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to create rent",
      error: err.message,
    });
  }
};

const getRent = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let rents = await rentModel.find().sort({ dueDate: -1, createdAt: -1 });
    if (month || year) {
      rents = rents.filter((r) => matchesPeriod(r.dueDate, month, year));
    }

    res.status(200).json({
      success: true,
      message: "Rents retrieved successfully",
      data: rents,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to retrieve rents",
      error: err.message,
    });
  }
};

// const updateRentStatus = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { status } = req.body;
//     const validStatus = ["Paid", "Unpaid", "Pending"];
//     if (!validStatus.includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid status value",
//       });
//     }

//     console.log(id , status);

//     const updatedRent = await rentModel.findByIdAndUpdate(
//       id,
//       { status },
//       { new: true },
//     );

//     if (!updatedRent) {
//       return res.status(404).json({
//         success: false,
//         message: "Rent record not found",
//       });
//     }

//     res.status(200).json({
//       success: true,
//       message: "Status updated successfully",
//       data: updatedRent,
//     });
//   } catch (error) {
//     console.error("Update error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//     });
//   }
// };

const updateRentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatus = ["Paid", "Unpaid", "Pending"];

    if (!validStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    console.log(id, status);

    const updated = await rentModel.findByIdAndUpdate(
      id,
      { $set: { status } }, // ✅ safer
      { new: true, runValidators: true },
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Rent not found",
      });
    }

    res.json({
      success: true,
      message: "Status updated",
      data: updated,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const createSalary = async (req, res) => {
  try {
    const { ...formData } = req.body;
    console.log(formData);
    const newSalary = new salaryModel(formData);
    const savedSalary = await newSalary.save();
    res.status(201).json({
      success: true,
      message: "Salary created successfully",
      data: savedSalary,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to create salary",
      error: err.message,
    });
  }
};

const getSalary = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let salaries = await salaryModel.find().sort({ createdAt: -1 });
    if (month || year) {
      // Each employee row carries its own "YYYY-MM" pay month — keep only the
      // matching rows and recompute the entry's totalSalary from them.
      salaries = salaries
        .map((doc) => {
          const o = doc.toObject();
          const employees = (o.employees || []).filter((e) =>
            matchesPeriodString(e.month, month, year),
          );
          const totalSalary = employees.reduce(
            (s, e) => s + (e.salary || 0),
            0,
          );
          return { ...o, employees, totalSalary };
        })
        .filter((o) => o.employees.length > 0);
    }

    res.status(200).json({
      success: true,
      message: "Salaries retrieved successfully",
      data: salaries,
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to retrieve salaries",
      error: err.message,
    });
  }
};

const updateSalaryPaidStatus = async (req, res) => {
  try {
    const { entryId, empId } = req.params;
    const { paid, paymentMode, paymentDate } = req.body;

    const salary = await salaryModel.findById(entryId);

    if (!salary) {
      return res.status(404).json({
        success: false,
        message: "Salary entry not found",
      });
    }

    const employee = salary.employees.id(empId);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    employee.paid = paid;

    if (paid) {
      employee.paymentMode = paymentMode || "";
      employee.paymentDate = paymentDate ? new Date(paymentDate) : null;
    } else {
      employee.paymentMode = "";
      employee.paymentDate = null;
    }

    await salary.save();

    res.status(200).json({
      success: true,
      message: "Salary payment details updated successfully",
      data: salary,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Canonical financial summary (P&L) for a period — one authoritative place so
// every screen agrees on what "received", "pending", and "spent" mean.
const getSummary = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);
    const hasPeriod = Boolean(month || year);

    const [bills, expensesDocs, inventoryDocs, rentDocs, salaryDocs] =
      await Promise.all([
        billModel.find(),
        expensesModel.find(),
        inventoryModel.find(),
        rentModel.find(),
        salaryModel.find(),
      ]);

    // Received = full total of Paid bills + capped advances on Unpaid bills.
    // Subtract any recorded refunds.
    const receivedOfBill = (b) => {
      const total = b.total || 0;
      const base =
        b.paymentStatus === "Paid"
          ? total
          : Math.min(b.advancePayment || 0, total);
      const refunded = Number(
        b.refundedAmount || b.refundAmount || b.refund?.amount || 0,
      );
      return Math.max(0, base - refunded);
    };

    const periodBills = hasPeriod
      ? bills.filter((b) => matchesPeriod(b.date, month, year))
      : bills;
    const billed = periodBills.reduce((s, b) => s + (b.total || 0), 0);
    const received = periodBills.reduce((s, b) => s + receivedOfBill(b), 0);
    const pending = billed - received;
    const wallet = periodBills.reduce((s, b) => s + (b.amountInWallet || 0), 0);
    const refunds = periodBills.reduce(
      (s, b) =>
        s + Number(b.refundedAmount || b.refundAmount || b.refund?.amount || 0),
      0,
    );

    const expenses = expensesDocs
      .filter((e) => !hasPeriod || matchesPeriod(e.date, month, year))
      .reduce((s, e) => s + (e.total || 0), 0);

    const inventory = inventoryDocs.reduce((s, doc) => {
      const items = (doc.items || []).filter(
        (it) => !hasPeriod || matchesPeriod(itemDate(it, doc), month, year),
      );
      return (
        s +
        items.reduce((a, it) => a + (it.quantity || 1) * (it.unitPrice || 0), 0)
      );
    }, 0);

    const rent = rentDocs
      .filter((r) => !hasPeriod || matchesPeriod(r.dueDate, month, year))
      .reduce((s, r) => s + (r.amount || 0), 0);

    const salary = salaryDocs.reduce((s, doc) => {
      const emps = (doc.employees || []).filter(
        (e) => !hasPeriod || matchesPeriodString(e.month, month, year),
      );
      return s + emps.reduce((a, e) => a + (e.salary || 0), 0);
    }, 0);

    const totalOutgoing = expenses + inventory + rent + salary;
    const netBalance = received - totalOutgoing;

    // Month-by-month trend for the selected year (or current year) to power a
    // simple bar chart on the dashboard.
    const trendYear = year || new Date().getUTCFullYear();
    const trend = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const rcv = bills.reduce(
        (s, b) =>
          matchesPeriod(b.date, m, trendYear) ? s + receivedOfBill(b) : s,
        0,
      );
      const exp = expensesDocs
        .filter((e) => matchesPeriod(e.date, m, trendYear))
        .reduce((a, e) => a + (e.total || 0), 0);
      const inv = inventoryDocs.reduce(
        (a, doc) =>
          a +
          (doc.items || [])
            .filter((it) => matchesPeriod(itemDate(it, doc), m, trendYear))
            .reduce((x, it) => x + (it.quantity || 1) * (it.unitPrice || 0), 0),
        0,
      );
      const rnt = rentDocs
        .filter((r) => matchesPeriod(r.dueDate, m, trendYear))
        .reduce((a, r) => a + (r.amount || 0), 0);
      const sal = salaryDocs.reduce(
        (a, doc) =>
          a +
          (doc.employees || [])
            .filter((e) => matchesPeriodString(e.month, m, trendYear))
            .reduce((x, e) => x + (e.salary || 0), 0),
        0,
      );
      const spent = exp + inv + rnt + sal;
      return { month: m, received: rcv, spent, net: rcv - spent };
    });

    res.status(200).json({
      success: true,
      message: "Summary computed successfully",
      data: {
        period: { month, year },
        income: { billed, received, pending, wallet, refunds },
        outgoing: { expenses, inventory, rent, salary },
        totalOutgoing,
        netBalance,
        trendYear,
        trend,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(400).json({
      success: false,
      message: "Failed to compute summary",
      error: err.message,
    });
  }
};

/* ======================================================
   REFUNDS MANAGEMENT
   ====================================================== */
const processRefund = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, reason, refundMethod, referenceId } = req.body;

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid refund amount is required",
      });
    }

    const bill = await billModel.findById(id);
    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    if (
      bill.refundStatus === "Refunded" ||
      Number(bill.refundedAmount || bill.refundAmount || 0) > 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A refund has already been recorded for this invoice. A second refund is not allowed.",
      });
    }

    const paidAmount =
      bill.paymentStatus === "Paid"
        ? bill.total || 0
        : Math.min(bill.advancePayment || 0, bill.total || 0);

    if (numAmount > paidAmount) {
      return res.status(400).json({
        success: false,
        message: `Refund amount cannot exceed received amount of ₹${paidAmount}`,
      });
    }

    const refundObj = {
      status: "Refunded",
      amount: numAmount,
      date: new Date(),
      reason: (reason || "").trim(),
      method: refundMethod || "UPI",
      reference: (referenceId || "").trim(),
    };

    bill.refundStatus = "Refunded";
    bill.refundedAmount = numAmount;
    bill.refundAmount = numAmount;
    bill.refundDate = new Date();
    bill.refundReason = (reason || "").trim();
    bill.refundMethod = refundMethod || "UPI";
    bill.refundReference = (referenceId || "").trim();
    bill.refund = refundObj;
    bill.refundDetails = refundObj;

    const saved = await bill.save();

    res.status(200).json({
      success: true,
      message: "Refund processed successfully",
      bill: saved,
    });
  } catch (err) {
    console.error("Refund error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to process refund",
      error: err.message,
    });
  }
};

/**
 * Record an additional payment against a bill that is not fully paid yet.
 * POST /api/report/bill/:id/payment   body: { amount, date, mode, reference, note }
 *
 * "Received so far" is bill.advancePayment (same figure refunds and the
 * Bills page use). When the received amount reaches the bill total the bill
 * is switched to Paid automatically and paidDate is set to the payment date.
 */
const recordBillPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    const mode = String(req.body.mode || "Cash").trim() || "Cash";
    const reference = String(req.body.reference || "").trim();
    const note = String(req.body.note || "").trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid payment amount." });
    }

    const paymentDate = req.body.date ? new Date(req.body.date) : new Date();
    if (Number.isNaN(paymentDate.getTime())) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid payment date." });
    }
    if (paymentDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      return res.status(400).json({
        success: false,
        message: "Payment date cannot be in the future.",
      });
    }

    const bill = await billModel.findById(id);
    if (!bill) {
      return res
        .status(404)
        .json({ success: false, message: "Bill not found" });
    }
    const wasPaid = bill.paymentStatus === "Paid";
    const recordedBefore = Number(bill.advancePayment || 0);
    // An older bill can be marked Paid while only part of it (the advance) was
    // ever recorded. Those bills can still record the unrecorded balance.
    if (
      wasPaid &&
      !(recordedBefore > 0 && recordedBefore < Number(bill.total || 0))
    ) {
      return res
        .status(400)
        .json({ success: false, message: "This bill is already fully paid." });
    }
    if (
      bill.refundStatus ||
      Number(bill.refundedAmount || bill.refundAmount || 0) > 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Payments cannot be added to a refunded bill.",
      });
    }

    const total = Number(bill.total || 0);
    const receivedBefore = Math.min(Number(bill.advancePayment || 0), total);
    const outstanding = Math.round((total - receivedBefore) * 100) / 100;

    if (amount > outstanding + 0.005) {
      return res.status(400).json({
        success: false,
        message: `Amount cannot exceed the outstanding balance of ₹${outstanding}.`,
      });
    }

    const receivedAfter = Math.round((receivedBefore + amount) * 100) / 100;
    const balanceAfter = Math.max(
      0,
      Math.round((total - receivedAfter) * 100) / 100,
    );
    const fullyPaid = balanceAfter <= 0.005;

    const set = {
      advancePayment: receivedAfter,
      // Bills created from the new bill screen keep the due balance here.
      amountInWallet: fullyPaid ? 0 : balanceAfter,
    };
    if (fullyPaid) {
      set.paymentStatus = "Paid";
      set.paidDate = paymentDate;
    }
    // A bill that was already Paid stays Paid.
    if (wasPaid) set.paymentStatus = "Paid";

    // The advancePayment match makes this safe if two people record a
    // payment at the same moment: the second one fails instead of overwriting.
    const updated = await billModel.findOneAndUpdate(
      {
        _id: id,
        advancePayment: bill.advancePayment,
      },
      {
        $set: set,
        $push: {
          paymentHistory: { amount, date: paymentDate, mode, reference, note },
        },
      },
      { new: true },
    );

    if (!updated) {
      return res.status(409).json({
        success: false,
        message:
          "This bill was just updated by someone else. Refresh and try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: fullyPaid
        ? "Payment recorded. The bill is now fully paid."
        : "Payment recorded.",
      bill: updated,
    });
  } catch (err) {
    console.error("recordBillPayment error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

const getRefunds = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    const query = {
      $or: [
        { refundStatus: "Refunded" },
        { refundedAmount: { $gt: 0 } },
        { "refund.status": "Refunded" },
      ],
    };

    let refundedBills = await billModel
      .find(query)
      .sort({ refundDate: -1, updatedAt: -1 });

    if (month || year) {
      refundedBills = refundedBills.filter((b) =>
        matchesPeriod(b.refundDate || b.date, month, year),
      );
    }

    res.status(200).json({
      success: true,
      message: "Refund data retrieved successfully",
      count: refundedBills.length,
      data: refundedBills,
      refunds: refundedBills,
    });
  } catch (err) {
    console.error("Get refunds error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve refunds",
      error: err.message,
    });
  }
};

/* ======================================================
   INVESTMENTS MANAGEMENT
   ====================================================== */
const getInvestments = async (req, res) => {
  try {
    const month = toNum(req.query.month);
    const year = toNum(req.query.year);

    let investments = await Investment.find().sort({
      investmentDate: -1,
      createdAt: -1,
    });

    if (month || year) {
      investments = investments.filter((i) =>
        matchesPeriod(i.investmentDate, month, year),
      );
    }

    res.status(200).json({
      success: true,
      message: "Investments retrieved successfully",
      investments,
      data: investments,
    });
  } catch (err) {
    console.error("Get investments error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve investments",
      error: err.message,
    });
  }
};

const createInvestment = async (req, res) => {
  try {
    const {
      investorName,
      investorContact,
      investmentType,
      amount,
      investmentDate,
      paymentMethod,
      referenceNumber,
      notes,
    } = req.body;

    if (!investorName || !amount) {
      return res.status(400).json({
        success: false,
        message: "Investor name and amount are required",
      });
    }

    const investment = await Investment.create({
      investorName: investorName.trim(),
      investorContact: (investorContact || "").trim(),
      investmentType: investmentType || "Owner Capital",
      amount: Number(amount),
      investmentDate: investmentDate ? new Date(investmentDate) : new Date(),
      paymentMethod: paymentMethod || "Bank Transfer",
      referenceNumber: (referenceNumber || "").trim(),
      notes: (notes || "").trim(),
    });

    res.status(201).json({
      success: true,
      message: "Investment created successfully",
      investment,
      data: investment,
    });
  } catch (err) {
    console.error("Create investment error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to create investment",
      error: err.message,
    });
  }
};

const updateInvestment = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await Investment.findByIdAndUpdate(id, req.body, {
      new: true,
    });
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Investment not found",
      });
    }
    res.status(200).json({
      success: true,
      message: "Investment updated successfully",
      investment: updated,
      data: updated,
    });
  } catch (err) {
    console.error("Update investment error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update investment",
      error: err.message,
    });
  }
};

const deleteInvestment = async (req, res) => {
  try {
    const { id } = req.params;
    const inv = await Investment.findById(id);
    if (!inv) {
      return res.status(404).json({
        success: false,
        message: "Investment not found",
      });
    }
    await Investment.findByIdAndDelete(id);
    res.status(200).json({
      success: true,
      message: "Investment deleted successfully",
    });
  } catch (err) {
    console.error("Delete investment error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to delete investment",
      error: err.message,
    });
  }
};

export {
  createBill,
  getBill,
  getNextBillNumberHandler,
  getSummary,
  updateBillPaymentStatus,
  updateBill,
  deleteBill,
  processRefund,
  recordBillPayment,
  getRefunds,
  getInvestments,
  createInvestment,
  updateInvestment,
  deleteInvestment,
  createExpenses,
  getExpenses,
  updateExpenses,
  deleteExpenses,
  createInventory,
  getInventory,
  updateInventory,
  deleteInventory,
  createRent,
  getRent,
  updateRentStatus,
  createSalary,
  getSalary,
  updateSalaryPaidStatus,
};
