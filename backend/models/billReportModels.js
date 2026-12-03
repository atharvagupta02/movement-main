import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  qty: { type: Number, required: true },
  price: { type: Number, required: true },
});

const refundSubSchema = new mongoose.Schema({
  status: { type: String, default: "" },
  amount: { type: Number, default: 0 },
  date: { type: Date },
  reason: { type: String, default: "" },
  method: { type: String, default: "UPI" },
  reference: { type: String, default: "" },
});

// One entry per extra payment received after the bill was created
// (e.g. the patient clears the remaining balance of a Partially Paid bill).
const paymentEntrySchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  date: { type: Date, required: true },
  mode: { type: String, default: "Cash" },
  reference: { type: String, default: "" },
  note: { type: String, default: "" },
  recordedAt: { type: Date, default: Date.now },
});

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, required: true },
    billType: {
      type: String,
      enum: ["Home", "Clinic"],
      default: "Home",
      required: true,
    },
    serviceType: { type: String, default: "Home" },
    customer: { type: String, required: true },
    patientName: { type: String },
    patientPhone: { type: String },
    patientCode: { type: String },
    date: { type: Date, required: true },
    status: { type: String, enum: ["Cash", "Online"], default: "Cash" },
    paymentMode: { type: String, default: "" },
    transactionId: { type: String, default: "" },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Unpaid"],
      default: "Unpaid",
      required: true,
    },
    paidDate: { type: Date },
    paymentHistory: [paymentEntrySchema],
    items: [itemSchema],

    // amount
    amountInWallet: { type: Number, required: true, default: 0 },
    total: { type: Number, required: true },
    subtotal: { type: Number, default: 0 },
    advancePayment: { type: Number, default: 0 },

    // Sessions / Days covered
    sessionsBilled: { type: Number, default: 0 },

    // Additional billing metadata from new bill creator
    discount: {
      manual: { type: Number, default: 0 },
      manualType: { type: String, default: "flat" },
      manualValue: { type: Number, default: 0 },
    },
    coupon: {
      code: { type: String },
      kind: { type: String },
      amount: { type: Number, default: 0 },
      referredBy: { type: String },
    },
    gst: {
      rate: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    paymentPlan: { type: String, default: "full" },
    balanceDueDate: { type: Date },
    installmentMode: { type: String },
    installments: [
      {
        amount: { type: Number },
        dueDate: { type: Date },
        label: { type: String },
      },
    ],
    notes: { type: String, default: "" },

    // One-time refund tracking
    refundStatus: {
      type: String,
      default: "",
    },
    refundedAmount: { type: Number, default: 0 },
    refundAmount: { type: Number, default: 0 },
    refundDate: { type: Date },
    refundReason: { type: String, default: "" },
    refundMethod: { type: String, default: "UPI" },
    refundReference: { type: String, default: "" },
    refund: refundSubSchema,
    refundDetails: refundSubSchema,

    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient" },
  },
  {
    timestamps: true,
  },
);

const Bill = mongoose.model("Bill", billSchema);
export default Bill;
