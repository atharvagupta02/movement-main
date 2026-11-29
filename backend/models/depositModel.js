import mongoose from "mongoose";

const depositSchema = new mongoose.Schema(
  {
    depositDate: { type: Date, required: true },
    source: {
      type: String,
      enum: ["Cash", "Cheque", "UPI", "Debit Card", "Credit Card"],
      required: true,
    },
    amount: { type: Number, required: true },
    bankName: { type: String, required: true },
    accountLast4: { type: String, default: "" },
    reference: { type: String, default: "" },
    depositedBy: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

const Deposit = mongoose.model("Deposit", depositSchema);
export default Deposit;

