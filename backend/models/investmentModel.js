import mongoose from "mongoose";

const investmentSchema = new mongoose.Schema(
  {
    investorName: { type: String, required: true },
    investorContact: { type: String, default: "" },
    investmentType: {
      type: String,
      default: "Owner Capital",
      required: true,
    },
    amount: { type: Number, required: true },
    investmentDate: { type: Date, required: true, default: Date.now },
    paymentMethod: { type: String, default: "Bank Transfer" },
    referenceNumber: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

const Investment = mongoose.model("Investment", investmentSchema);
export default Investment;
