import mongoose from "mongoose";

const expensesItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  unit: { type: String, default: "" },
  quantity: { type: Number, default: 1 },
  price: { type: Number, default: 0 },
  amount: { type: Number, required: true },
});

const expensesSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    category: { type: String, required: true },
    description: { type: String, default: "" },
    billerName: { type: String, default: "" },
    gstNumber: { type: String, default: "" },
    billerId: { type: String, default: "" },
    paymentMode: { type: String, default: "" },
    notes: { type: String, default: "" },
    expenses: [expensesItemSchema],
    total: { type: Number, required: true },
  },
  {
    timestamps: true,
  }
);

const Expenses = mongoose.model("Expenses", expensesSchema);
export default Expenses;
