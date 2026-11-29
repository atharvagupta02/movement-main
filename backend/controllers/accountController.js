import Deposit from "../models/depositModel.js";
import { archiveForRecycleBin } from "../utils/archiveForRecycleBin.js";

export const getAllDeposits = async (req, res) => {
  try {
    const deposits = await Deposit.find().sort({ depositDate: -1, createdAt: -1 });
    res.status(200).json({ success: true, deposits });
  } catch (err) {
    console.error("Error fetching deposits:", err);
    res.status(500).json({ success: false, message: "Failed to fetch deposits" });
  }
};

export const createDeposit = async (req, res) => {
  try {
    const { depositDate, source, amount, bankName, accountLast4, reference, depositedBy, notes } = req.body;
    if (!depositDate || !source || !amount || !bankName) {
      return res.status(400).json({ success: false, message: "Required fields missing" });
    }
    const deposit = await Deposit.create({
      depositDate,
      source,
      amount: Number(amount),
      bankName: bankName.trim(),
      accountLast4: (accountLast4 || "").trim(),
      reference: (reference || "").trim(),
      depositedBy: (depositedBy || "").trim(),
      notes: (notes || "").trim(),
    });
    res.status(201).json({ success: true, deposit });
  } catch (err) {
    console.error("Error creating deposit:", err);
    res.status(500).json({ success: false, message: "Failed to create deposit" });
  }
};

export const updateDeposit = async (req, res) => {
  try {
    const deposit = await Deposit.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!deposit) {
      return res.status(404).json({ success: false, message: "Deposit not found" });
    }
    res.status(200).json({ success: true, deposit });
  } catch (err) {
    console.error("Error updating deposit:", err);
    res.status(500).json({ success: false, message: "Failed to update deposit" });
  }
};

export const deleteDeposit = async (req, res) => {
  try {
    const deposit = await Deposit.findById(req.params.id);
    if (!deposit) {
      return res.status(404).json({ success: false, message: "Deposit not found" });
    }
    await archiveForRecycleBin({
      label: `Deposit: ${deposit.source} ₹${deposit.amount} (${deposit.bankName})`,
      records: [{ model: Deposit, document: deposit }],
      deletedBy: req.id,
    });
    await Deposit.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Deposit deleted" });
  } catch (err) {
    console.error("Error deleting deposit:", err);
    res.status(500).json({ success: false, message: "Failed to delete deposit" });
  }
};

