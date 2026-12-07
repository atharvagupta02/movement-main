// // import React, { useState } from "react";
// // import { useNavigate } from "react-router-dom";
// // import { PDFDownloadLink } from "@react-pdf/renderer";
// // import BillPdf from "../pdf/BillPdf";
// // import { MdEdit, MdClose } from "react-icons/md";

// // const BillSection = ({ fetchData, billing, patientDetail, attendance }) => {
// //   const navigate = useNavigate();
// //   // console.log("patient", patientDetail);
// //   console.log("billing", billing);

// //   const [editId, setEditId] = useState(null);
// //   const [updateStatus, setUpdateStatus] = useState(null);

// //   // --- Session/day billing summary ---
// //   const totalPresent = (attendance || []).filter(
// //     (a) => a?.status === "Present",
// //   ).length;
// //   // Days billed per bill. Prefer the stored sessionsBilled; fall back to the
// //   // session row (items[0].qty) so a bill saved without the field still counts.
// //   const alreadyBilled = (billing || []).reduce(
// //     (s, b) => s + (b?.sessionsBilled || b?.items?.[0]?.qty || 0),
// //     0,
// //   );
// //   const remainingSessions = Math.max(0, totalPresent - alreadyBilled);

// //   const goTo = (path) => {
// //     navigate(path, {
// //       state: {
// //         patient: patientDetail,
// //         attendance,
// //         previousBills: billing,
// //         remainingSessions,
// //       },
// //     });
// //   };

// //   const handleStatusUpdate = async (id, newStatus) => {
// //     console.log(id, newStatus);
// //     try {
// //       const response = await fetch(
// //         `${import.meta.env.VITE_BACKEND_URL}/api/report/bill/${id}`,
// //         {
// //           method: "PUT",
// //           headers: {
// //             "Content-Type": "application/json",
// //           },
// //           body: JSON.stringify({ status: newStatus }),
// //         },
// //       );

// //       const result = await response.json();

// //       console.log("result", result);

// //       if (result.success) {
// //         fetchData(); // refresh
// //         setEditId(null);
// //         setUpdateStatus(null);
// //       } else {
// //         alert(result.message);
// //         setEditId(null);
// //         setUpdateStatus(null);
// //       }
// //     } catch (error) {
// //       console.error("Update failed", error);
// //     }
// //   };
// //   return (
// //     <section className="border rounded-lg p-4">
// //       <h2 className="font-semibold text-lg mb-3">Billing</h2>

// //       {/* Session/day billing summary */}
// //       <div className="flex flex-wrap items-center gap-4 mb-3 text-sm">
// //         <span className="text-gray-600">
// //           Present days: <b className="text-gray-900">{totalPresent}</b>
// //         </span>
// //         <span className="text-gray-600">
// //           Billed: <b className="text-gray-900">{alreadyBilled}</b>
// //         </span>
// //         <span className="text-gray-600">
// //           Remaining to bill:{" "}
// //           <b className={remainingSessions > 0 ? "text-blue-600" : "text-green-600"}>
// //             {remainingSessions}
// //           </b>
// //         </span>
// //       </div>

// //       <button
// //         onClick={() => goTo("/createBill")}
// //         disabled={remainingSessions === 0}
// //         className={`px-3 py-1 mb-2 text-sm border rounded ${
// //           remainingSessions === 0
// //             ? "opacity-50 cursor-not-allowed"
// //             : "hover:bg-gray-100"
// //         }`}
// //       >
// //         Generate Bill
// //       </button>
// //       {remainingSessions === 0 && (
// //         <p className="text-xs text-gray-500 mb-2">
// //           All present days have been billed.
// //         </p>
// //       )}

// //       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
// //         {billing?.length === 0 ? (
// //           <div className="col-span-full text-center text-gray-500 text-lg font-medium">
// //             No bills found for the selected filters.
// //           </div>
// //         ) : (
// //           billing?.map((bill) => (
// //             <div
// //               key={bill?._id}
// //               className="bg-white shadow-md rounded-xl p-4 border border-gray-200"
// //             >
// //               <div className="mb-2">
// //                 <div className="flex items-center gap-2 justify-between">
// //                   <h2 className="text-xl font-semibold text-blue-600">
// //                     {bill?.billNumber}
// //                   </h2>
// //                   <h4 className="text-md font-semibold text-gray-600">
// //                     {bill?.billType}
// //                   </h4>
// //                 </div>
// //                 <p className="text-sm text-gray-600">
// //                   Customer: {bill?.customer}
// //                 </p>
// //                 <p className="text-sm text-gray-600">
// //                   Customer ID: {patientDetail?.personalDetails?.patientId}
// //                 </p>
// //                 <p className="text-sm text-gray-600">
// //                   Date: {new Date(bill?.date).toLocaleDateString("en-GB")}
// //                 </p>
// //                 <p
// //                   className={`text-md font-medium ${
// //                     bill.status === "Cash" ? "text-red-500" : "text-green-500"
// //                   }`}
// //                 >
// //                   Status: {bill.status}
// //                 </p>
// //                 {/* <p
// //                   className={`text-md font-medium ${
// //                     bill?.paymentStatus === "Unpaid"
// //                       ? "text-red-500"
// //                       : "text-green-500"
// //                   }`}
// //                 >
// //                   Payment Status: {bill?.paymentStatus}
// //                 </p> */}
// //                 <div className="flex flex-wrap items-center justify-between">
// //                   {editId === bill._id ? (
// //                     <div className="text-md font-medium">
// //                       Payment Status:
// //                       <select
// //                         value={updateStatus}
// //                         onChange={(e) => setUpdateStatus(e.target.value)}
// //                         className="ml-2 border px-2 py-1 rounded"
// //                       >
// //                         <option value="Paid">Paid</option>
// //                         <option value="Unpaid">Unpaid</option>
// //                       </select>
// //                       <button
// //                         disabled={updateStatus === bill?.paymentStatus}
// //                         onClick={() =>
// //                           handleStatusUpdate(bill._id, updateStatus)
// //                         }
// //                         className={`px-2 py-1 rounded text-xs ml-2 ${
// //                           updateStatus === bill?.paymentStatus
// //                             ? "bg-gray-300 cursor-not-allowed"
// //                             : "bg-green-600 text-white"
// //                         }`}
// //                       >
// //                         OK
// //                       </button>
// //                     </div>
// //                   ) : (
// //                     <p
// //                       className={`text-md font-medium ${
// //                         bill?.paymentStatus === "Unpaid"
// //                           ? "text-red-500"
// //                           : "text-green-500"
// //                       }`}
// //                     >
// //                       Payment Status: {bill?.paymentStatus}
// //                     </p>
// //                   )}

// //                   <button
// //                     onClick={() => {
// //                       setEditId(editId === bill._id ? null : bill._id);
// //                       setUpdateStatus(bill?.paymentStatus);
// //                     }}
// //                     className="p-1 rounded hover:bg-gray-100"
// //                   >
// //                     {editId === bill._id ? (
// //                       <MdClose size={18} className="text-red-500" />
// //                     ) : (
// //                       <MdEdit size={18} className="text-blue-500" />
// //                     )}
// //                   </button>
// //                 </div>
// //               </div>

// //               <div className="mb-2">
// //                 <h3 className="font-semibold text-gray-800">Items:</h3>
// //                 <ul className="list-disc pl-5">
// //                   {bill.items.map((item) => (
// //                     <li key={item?._id} className="text-sm text-gray-700">
// //                       {item?.name} - Session: {item?.qty?.toLocaleString()} × ₹
// //                       {item?.price.toLocaleString()} = ₹
// //                       {(item?.qty * item?.price).toLocaleString("en-IN", {
// //                         minimumFractionDigits: 2,
// //                         maximumFractionDigits: 2,
// //                       })}
// //                     </li>
// //                   ))}
// //                 </ul>
// //               </div>

// //               {/* <div className="text-right font-bold text-green-700">
// //                 Total: ₹{bill?.total.toFixed(2)}
// //               </div> */}
// //               <div className="">
// //                 {/* Total Amount */}
// //                 <div className="flex items-center justify-between text-sm text-gray-600">
// //                   <span>Total Amount</span>
// //                   <span className="text-lg font-semibold text-gray-900">
// //                     ₹
// //                     {bill?.total.toLocaleString("en-IN", {
// //                       minimumFractionDigits: 2,
// //                       maximumFractionDigits: 2,
// //                     })}
// //                   </span>
// //                 </div>
// //                 <div className="flex items-center justify-between text-sm text-gray-600">
// //                   <span> Advance Paid</span>
// //                   <span className="text-lg font-semibold text-gray-900">
// //                     <span className="text-red-600 font-semibold text-xl">
// //                       -{" "}
// //                     </span>{" "}
// //                     ₹
// //                     {bill?.advancePayment.toLocaleString("en-IN", {
// //                       minimumFractionDigits: 2,
// //                       maximumFractionDigits: 2,
// //                     }) || 0}
// //                   </span>
// //                 </div>

// //                 {/* Remaining Balance */}
// //                 <div className="flex items-center justify-between border-t pt-4 mt-4">
// //                   <span className="text-base font-medium text-gray-700">
// //                     Remaining Balance
// //                   </span>
// //                   <span className={`text-right font-bold ${bill?.paymentStatus === "Unpaid" ? "text-red-700": "text-green-700"} `}>
// //                     ₹
// //                     {bill?.total -
// //                       (Number(bill?.advancePayment) + bill?.amountInWallet) <
// //                     0
// //                       ? 0
// //                       : (
// //                           bill?.total -
// //                           (Number(bill?.advancePayment) + bill?.amountInWallet)
// //                         ).toLocaleString("en-IN", {
// //                           minimumFractionDigits: 2,
// //                           maximumFractionDigits: 2,
// //                         })}
// //                   </span>
// //                 </div>
// //                 <div className="flex items-center justify-between border-t pt-4 mt-4">
// //                   <span className="text-base font-medium text-gray-700">
// //                     Remaining Balance In Wallet
// //                   </span>
// //                   <span className="text-right font-bold text-green-700">
// //                     ₹
// //                     {bill?.amountInWallet.toLocaleString("en-IN", {
// //                       minimumFractionDigits: 2,
// //                       maximumFractionDigits: 2,
// //                     })}
// //                   </span>
// //                 </div>
// //               </div>
// //               <PDFDownloadLink
// //                 document={
// //                   <BillPdf
// //                     bill={bill}
// //                     patient={patientDetail?.personalDetails}
// //                   />
// //                 }
// //                 fileName={`Bill-${bill.billNumber}.pdf`}
// //               >
// //                 {({ loading }) => (
// //                   <button className="mt-3 w-full bg-blue-600 text-white py-1 rounded-md text-sm hover:bg-blue-700">
// //                     {loading ? "Generating PDF..." : "Download PDF"}
// //                   </button>
// //                 )}
// //               </PDFDownloadLink>
// //             </div>
// //           ))
// //         )}
// //       </div>
// //     </section>
// //   );
// // };

// // export default BillSection;

// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { PDFDownloadLink } from "@react-pdf/renderer";
// import BillPdf from "../pdf/BillPdf";
// import { MdEdit, MdClose, MdDelete, MdOutlineEdit } from "react-icons/md";

// const API = import.meta.env.VITE_BACKEND_URL;

// const BillSection = ({ fetchData, billing, patientDetail, attendance }) => {
//   const navigate = useNavigate();

//   const [editId, setEditId] = useState(null);
//   const [updateStatus, setUpdateStatus] = useState("");
//   const [deletingId, setDeletingId] = useState(null);

//   const totalPresent = (attendance || []).filter(
//     (a) => a?.status === "Present"
//   ).length;

//   const alreadyBilled = (billing || []).reduce(
//     (sum, bill) =>
//       sum + Number(bill?.sessionsBilled || bill?.items?.[0]?.qty || 0),
//     0
//   );

//   const remainingSessions = Math.max(0, totalPresent - alreadyBilled);

//   const goTo = (path) => {
//     navigate(path, {
//       state: {
//         patient: patientDetail,
//         attendance,
//         previousBills: billing,
//         remainingSessions,
//       },
//     });
//   };

//   const handleEditInvoice = (bill) => {
//     navigate("/createBill", {
//       state: {
//         patient: patientDetail,
//         attendance,
//         previousBills: billing,
//         remainingSessions,
//         editBill: bill,
//       },
//     });
//   };

//   const handleStatusUpdate = async (id, newStatus) => {
//     try {
//       const token =
//         localStorage.getItem("webapptoken") || localStorage.getItem("token");
//       const response = await fetch(`${API}/api/report/bill/${id}`, {
//         method: "PUT",
//         headers: {
//           "Content-Type": "application/json",
//           token: token || "",
//           ...(token ? { Authorization: `Bearer ${token}` } : {}),
//         },
//         body: JSON.stringify({ status: newStatus, paymentStatus: newStatus }),
//       });

//       const contentType = response.headers.get("content-type");
//       let result;
//       if (contentType && contentType.includes("application/json")) {
//         result = await response.json();
//       } else {
//         const text = await response.text();
//         throw new Error(text || `Server error (${response.status})`);
//       }

//       if (!response.ok || !result.success) {
//         throw new Error(result.message || "Unable to update payment status");
//       }

//       await fetchData();
//       setEditId(null);
//       setUpdateStatus("");
//     } catch (error) {
//       console.error("Payment status update failed:", error);
//       alert(error.message);
//     }
//   };

//   const handleDeleteInvoice = async (bill) => {
//     const confirmed = window.confirm(
//       `Are you sure you want to delete invoice ${bill.billNumber}? This action cannot be undone.`
//     );

//     if (!confirmed) return;

//     setDeletingId(bill._id);

//     try {
//       const token =
//         localStorage.getItem("webapptoken") || localStorage.getItem("token");
//       const response = await fetch(`${API}/api/report/bill/${bill._id}`, {
//         method: "DELETE",
//         headers: {
//           "Content-Type": "application/json",
//           token: token || "",
//           ...(token ? { Authorization: `Bearer ${token}` } : {}),
//         },
//       });

//       const contentType = response.headers.get("content-type");
//       let result;
//       if (contentType && contentType.includes("application/json")) {
//         result = await response.json();
//       } else {
//         const text = await response.text();
//         throw new Error(text || `Server error (${response.status})`);
//       }

//       if (!response.ok || !result.success) {
//         throw new Error(result.message || "Unable to delete invoice");
//       }

//       alert("Invoice deleted successfully.");
//       setEditId(null);
//       await fetchData();
//     } catch (error) {
//       console.error("Invoice deletion failed:", error);
//       alert(error.message);
//     } finally {
//       setDeletingId(null);
//     }
//   };

//   const money = (value) =>
//     Number(value || 0).toLocaleString("en-IN", {
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     });

//   const isBillPaid = (bill) =>
//     String(bill?.paymentStatus || "").trim().toLowerCase() === "paid";

//   const getPaidAmount = (bill) => {
//     const total = Number(bill?.total || 0);

//     if (isBillPaid(bill)) return total;

//     return Math.min(
//       total,
//       Number(bill?.advancePayment || 0) +
//         Number(bill?.amountInWallet || 0)
//     );
//   };

//   const getBalance = (bill) =>
//     Math.max(0, Number(bill?.total || 0) - getPaidAmount(bill));

//   return (
//     <section className="border rounded-lg p-4">
//       <h2 className="font-semibold text-lg mb-3">Billing</h2>

//       <div className="flex flex-wrap items-center gap-4 mb-3 text-sm">
//         <span className="text-gray-600">
//           Present days: <b className="text-gray-900">{totalPresent}</b>
//         </span>

//         <span className="text-gray-600">
//           Billed: <b className="text-gray-900">{alreadyBilled}</b>
//         </span>

//         <span className="text-gray-600">
//           Remaining to bill:{" "}
//           <b className={remainingSessions > 0 ? "text-blue-600" : "text-green-600"}>
//             {remainingSessions}
//           </b>
//         </span>
//       </div>

//       <button
//         onClick={() => goTo("/createBill")}
//         disabled={remainingSessions === 0}
//         className={`px-3 py-1 mb-2 text-sm border rounded ${
//           remainingSessions === 0
//             ? "opacity-50 cursor-not-allowed"
//             : "hover:bg-gray-100"
//         }`}
//       >
//         Generate Bill
//       </button>

//       {remainingSessions === 0 && (
//         <p className="text-xs text-gray-500 mb-2">
//           All present days have been billed.
//         </p>
//       )}

//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
//         {!billing || billing.length === 0 ? (
//           <div className="col-span-full text-center text-gray-500 text-lg font-medium">
//             No bills found for the selected filters.
//           </div>
//         ) : (
//           billing.map((bill) => {
//             const paid = isBillPaid(bill);
//             const paidAmount = getPaidAmount(bill);
//             const balance = getBalance(bill);

//             return (
//               <div
//                 key={bill?._id}
//                 className="bg-white shadow-md rounded-xl p-4 border border-gray-200"
//               >
//                 <div className="mb-3">
//                   <div className="flex items-center justify-between gap-2">
//                     <h2 className="text-xl font-semibold text-blue-600">
//                       {bill?.billNumber}
//                     </h2>
//                     <span className="text-sm font-semibold text-gray-600">
//                       {bill?.billType}
//                     </span>
//                   </div>

//                   <p className="text-sm text-gray-600">
//                     Customer: {bill?.customer}
//                   </p>

//                   <p className="text-sm text-gray-600">
//                     Customer ID: {patientDetail?.personalDetails?.patientId}
//                   </p>

//                   <p className="text-sm text-gray-600">
//                     Date:{" "}
//                     {bill?.date
//                       ? new Date(bill.date).toLocaleDateString("en-GB")
//                       : "-"}
//                   </p>

//                   <p className="text-sm text-gray-600">
//                     Payment Method: {bill?.status}
//                   </p>

//                   <div className="flex flex-wrap items-center justify-between mt-2 gap-2">
//                     {editId === bill._id ? (
//                       <div className="flex items-center gap-2 flex-wrap">
//                         <span className="text-sm font-medium">
//                           Payment Status:
//                         </span>

//                         <select
//                           value={updateStatus}
//                           onChange={(e) => setUpdateStatus(e.target.value)}
//                           className="border px-2 py-1 rounded text-sm"
//                         >
//                           <option value="Paid">Paid</option>
//                           <option value="Unpaid">Unpaid</option>
//                         </select>

//                         <button
//                           disabled={updateStatus === bill?.paymentStatus}
//                           onClick={() =>
//                             handleStatusUpdate(bill._id, updateStatus)
//                           }
//                           className="px-2 py-1 rounded text-xs bg-green-600 text-white disabled:bg-gray-300"
//                         >
//                           Save
//                         </button>
//                       </div>
//                     ) : (
//                       <p
//                         className={`text-sm font-medium ${
//                           paid ? "text-green-600" : "text-red-500"
//                         }`}
//                       >
//                         Payment Status: {bill?.paymentStatus || "Unpaid"}
//                       </p>
//                     )}

//                     <button
//                       title="Edit payment status"
//                       onClick={() => {
//                         setEditId(editId === bill._id ? null : bill._id);
//                         setUpdateStatus(bill?.paymentStatus || "Unpaid");
//                       }}
//                       className="p-1 rounded hover:bg-gray-100"
//                     >
//                       {editId === bill._id ? (
//                         <MdClose size={18} className="text-red-500" />
//                       ) : (
//                         <MdEdit size={18} className="text-blue-500" />
//                       )}
//                     </button>
//                   </div>
//                 </div>

//                 <div className="mb-3">
//                   <h3 className="font-semibold text-gray-800">Items:</h3>

//                   <ul className="list-disc pl-5">
//                     {(bill?.items || []).map((item, index) => (
//                       <li key={item?._id || index} className="text-sm text-gray-700">
//                         {item?.name} - Session: {item?.qty} × ₹
//                         {money(item?.price)} = ₹
//                         {money(Number(item?.qty || 0) * Number(item?.price || 0))}
//                       </li>
//                     ))}
//                   </ul>
//                 </div>

//                 <div className="space-y-2 border-t pt-3">
//                   <div className="flex justify-between text-sm text-gray-600">
//                     <span>Total Amount</span>
//                     <b className="text-gray-900">₹{money(bill?.total)}</b>
//                   </div>

//                   <div className="flex justify-between text-sm text-gray-600">
//                     <span>Advance Paid</span>
//                     <b className="text-gray-900">
//                       ₹{money(bill?.advancePayment)}
//                     </b>
//                   </div>

//                   <div className="flex justify-between text-sm text-gray-600">
//                     <span>Wallet Adjustment</span>
//                     <b className="text-gray-900">
//                       ₹{money(bill?.amountInWallet)}
//                     </b>
//                   </div>

//                   <div className="flex justify-between border-t pt-3">
//                     <span className="font-medium text-gray-700">
//                       Amount Paid
//                     </span>
//                     <b className="text-green-700">₹{money(paidAmount)}</b>
//                   </div>

//                   <div className="flex justify-between">
//                     <span className="font-medium text-gray-700">
//                       Remaining Balance
//                     </span>
//                     <b className={balance > 0 ? "text-red-700" : "text-green-700"}>
//                       ₹{money(balance)}
//                     </b>
//                   </div>
//                 </div>

//                 {/* Invoice Actions */}
//                 <div className="grid grid-cols-1 gap-1 mt-4">
//                   <button
//                     onClick={() => handleEditInvoice(bill)}
//                     className="flex items-center justify-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white py-2 text-sm font-medium shadow-sm transition"
//                   >
//                     <MdOutlineEdit size={17} />
//                     Edit Invoice
//                   </button>

//                 </div>

//                 <PDFDownloadLink
//                   document={
//                     <BillPdf
//                       bill={{
//                         ...bill,
//                         paidAmount,
//                         balanceRemaining: balance,
//                       }}
//                       patient={patientDetail?.personalDetails || {}}
//                     />
//                   }
//                   fileName={`Bill-${bill?.billNumber}.pdf`}
//                 >
//                   {({ loading }) => (
//                     <button className="mt-2 w-full bg-blue-600 text-white py-2 rounded-md text-sm hover:bg-blue-700">
//                       {loading ? "Generating PDF..." : "Download PDF"}
//                     </button>
//                   )}
//                 </PDFDownloadLink>
//               </div>
//             );
//           })
//         )}
//       </div>
//     </section>
//   );
// };

// export default BillSection;

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PDFDownloadLink } from "@react-pdf/renderer";
import BillPdf from "../pdf/BillPdf";
import { getBillPayments } from "../../utils/billPayments";
import {
  MdEdit,
  MdClose,
  MdOutlineEdit,
  MdCurrencyRupee,
} from "react-icons/md";
import { canEdit, canFeedData } from "../../utils/roleCheck";

const API = import.meta.env.VITE_BACKEND_URL;

const BillSection = ({ fetchData, billing, patientDetail, attendance }) => {
  const navigate = useNavigate();
  const userCanEdit = canEdit();
  const userCanFeed = canFeedData();

  const [editId, setEditId] = useState(null);
  const [updateStatus, setUpdateStatus] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [refundBill, setRefundBill] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundMethod, setRefundMethod] = useState("UPI");
  const [refundReference, setRefundReference] = useState("");
  const [refundSaving, setRefundSaving] = useState(false);

  // Record a later payment on a bill that is not fully paid
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const [payBill, setPayBill] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayStr());
  const [payMode, setPayMode] = useState("Cash");
  const [payReference, setPayReference] = useState("");
  const [payNote, setPayNote] = useState("");
  const [paySaving, setPaySaving] = useState(false);
  const [payError, setPayError] = useState("");

  const totalPresent = (attendance || []).filter(
    (a) => a?.status === "Present",
  ).length;

  const alreadyBilled = (billing || []).reduce(
    (sum, bill) =>
      sum + Number(bill?.sessionsBilled || bill?.items?.[0]?.qty || 0),
    0,
  );

  const remainingSessions = Math.max(0, totalPresent - alreadyBilled);

  const goTo = (path) => {
    navigate(path, {
      state: {
        patient: patientDetail,
        attendance,
        previousBills: billing,
        remainingSessions,
      },
    });
  };

  const handleEditInvoice = (bill) => {
    navigate("/createBill", {
      state: {
        patient: patientDetail,
        attendance,
        previousBills: billing,
        remainingSessions,
        editBill: bill,
      },
    });
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      const token =
        localStorage.getItem("webapptoken") || localStorage.getItem("token");
      const response = await fetch(`${API}/api/report/bill/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          token: token || "",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: newStatus,
          paymentStatus: newStatus,
          paidDate: newStatus === "Paid" ? new Date() : null,
        }),
      });

      const contentType = response.headers.get("content-type");
      let result;
      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || `Server error (${response.status})`);
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update payment status");
      }

      await fetchData();
      setEditId(null);
      setUpdateStatus("");
    } catch (error) {
      console.error("Payment status update failed:", error);
      alert(error.message);
    }
  };

  const handleDeleteInvoice = async (bill) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete invoice ${bill.billNumber}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(bill._id);

    try {
      const token =
        localStorage.getItem("webapptoken") || localStorage.getItem("token");
      const response = await fetch(`${API}/api/report/bill/${bill._id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          token: token || "",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const contentType = response.headers.get("content-type");
      let result;
      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || `Server error (${response.status})`);
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete invoice");
      }

      alert("Invoice deleted successfully.");
      setEditId(null);
      await fetchData();
    } catch (error) {
      console.error("Invoice deletion failed:", error);
      alert(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const isBillPaid = (bill) =>
    String(bill?.paymentStatus || "")
      .trim()
      .toLowerCase() === "paid";

  const getPaidAmount = (bill) => {
    const total = Number(bill?.total || 0);

    if (isBillPaid(bill)) return total;

    // Money actually received so far. (amountInWallet holds the still-due
    // balance on bills made from the new bill screen, so it is not added.)
    return Math.min(total, Number(bill?.advancePayment || 0));
  };

  const getBalance = (bill) =>
    Math.max(0, Number(bill?.total || 0) - getPaidAmount(bill));

  // Display state: the database only stores Paid / Unpaid, so a bill that is
  // unpaid but has money received against it is shown as "Partially Paid".
  // Amount recorded as received (the advance and any later payments).
  const getRecordedAmount = (bill) =>
    Math.min(Number(bill?.total || 0), Number(bill?.advancePayment || 0));

  // Balance that can still be recorded. For an older bill marked Paid with
  // only part of it recorded, this is the unrecorded difference.
  const getRecordableBalance = (bill) => {
    const total = Number(bill?.total || 0);
    const recorded = getRecordedAmount(bill);
    if (isBillPaid(bill) && !(recorded > 0)) return 0;
    return Math.max(0, Math.round((total - recorded) * 100) / 100);
  };

  const getPaymentLabel = (bill) => {
    if (isBillPaid(bill)) return "Paid";
    return getPaidAmount(bill) > 0 ? "Partially Paid" : "Unpaid";
  };

  const openPayment = (bill) => {
    setPayBill(bill);
    setPayAmount(String(getRecordableBalance(bill)));
    setPayDate(todayStr());
    setPayMode("Cash");
    setPayReference("");
    setPayNote("");
    setPayError("");
  };

  const closePayment = () => {
    if (paySaving) return;
    setPayBill(null);
    setPayError("");
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!payBill || paySaving) return;

    const amount = Number(payAmount);
    const outstanding = getRecordableBalance(payBill);

    if (!Number.isFinite(amount) || amount <= 0) {
      setPayError("Enter a valid payment amount.");
      return;
    }
    if (amount > outstanding + 0.005) {
      setPayError(
        `Amount cannot be more than the outstanding ₹${money(outstanding)}.`,
      );
      return;
    }
    if (!payDate) {
      setPayError("Select the payment date.");
      return;
    }
    if (payDate > todayStr()) {
      setPayError("Payment date cannot be in the future.");
      return;
    }

    setPaySaving(true);
    setPayError("");
    try {
      const token =
        localStorage.getItem("webapptoken") || localStorage.getItem("token");
      const response = await fetch(
        `${API}/api/report/bill/${payBill._id}/payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: token || "",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            amount,
            date: payDate,
            mode: payMode,
            reference: payReference.trim(),
            note: payNote.trim(),
          }),
        },
      );

      const contentType = response.headers.get("content-type");
      let result;
      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || `Server error (${response.status})`);
      }
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to record payment.");
      }

      setPayBill(null);
      await fetchData();
      alert(result.message || "Payment recorded.");
    } catch (error) {
      console.error("Record payment failed:", error);
      setPayError(error.message || "Unable to record payment.");
    } finally {
      setPaySaving(false);
    }
  };

  // A bill may be refunded only once. Partial refunds are also final.
  const hasRefund = (bill) =>
    Boolean(
      bill?.refundStatus ||
      bill?.refund?.status ||
      bill?.refundDetails?.status ||
      Number(bill?.refundedAmount || bill?.refundAmount || 0) > 0,
    );

  const getRefundedAmount = (bill) =>
    Number(
      bill?.refundedAmount ??
        bill?.refundAmount ??
        bill?.refund?.amount ??
        bill?.refundDetails?.amount ??
        0,
    );

  const getRefundableAmount = (bill) =>
    Math.max(0, getPaidAmount(bill) - getRefundedAmount(bill));

  const openRefund = (bill) => {
    if (hasRefund(bill)) {
      alert(
        "A refund has already been recorded for this invoice. A second refund is not allowed.",
      );
      return;
    }
    const refundable = getRefundableAmount(bill);
    if (refundable <= 0) {
      alert("There is no received payment available to refund.");
      return;
    }
    setRefundBill(bill);
    setRefundAmount(String(refundable));
    setRefundReason("");
    setRefundMethod("UPI");
    setRefundReference("");
  };

  const closeRefund = () => {
    if (refundSaving) return;
    setRefundBill(null);
    setRefundAmount("");
    setRefundReason("");
    setRefundReference("");
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundBill || refundSaving) return;

    const amount = Number(refundAmount);
    const refundable = getRefundableAmount(refundBill);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Enter a valid refund amount.");
      return;
    }
    if (amount > refundable) {
      alert(
        `Refund cannot exceed the received amount of ₹${money(refundable)}.`,
      );
      return;
    }
    if (!refundReason.trim()) {
      alert("Please enter a refund reason.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm a one-time refund of ₹${money(amount)} for invoice ${refundBill.billNumber}? This invoice cannot be refunded again.`,
    );
    if (!confirmed) return;

    setRefundSaving(true);
    try {
      const token =
        localStorage.getItem("webapptoken") || localStorage.getItem("token");

      // Backend must enforce one-refund-per-invoice atomically and re-check
      // the received amount. Frontend validation alone is not sufficient.
      const response = await fetch(
        `${API}/api/report/bill/${refundBill._id}/refund`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: token || "",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            amount,
            reason: refundReason.trim(),
            refundMethod,
            referenceId: refundReference.trim(),
          }),
        },
      );

      const contentType = response.headers.get("content-type");
      let result;
      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || `Server error (${response.status})`);
      }

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to process refund.");
      }

      alert("Refund recorded successfully.");
      closeRefund();
      await fetchData();
    } catch (error) {
      console.error("Refund failed:", error);
      alert(error.message || "Refund failed. Please try again.");
    } finally {
      setRefundSaving(false);
    }
  };

  return (
    <section className="border rounded-lg p-4">
      <h2 className="font-semibold text-lg mb-3">Billing</h2>

      <div className="flex flex-wrap items-center gap-4 mb-3 text-sm">
        <span className="text-gray-600">
          Present days: <b className="text-gray-900">{totalPresent}</b>
        </span>

        <span className="text-gray-600">
          Billed: <b className="text-gray-900">{alreadyBilled}</b>
        </span>

        <span className="text-gray-600">
          Remaining to bill:{" "}
          <b
            className={
              remainingSessions > 0 ? "text-blue-600" : "text-green-600"
            }
          >
            {remainingSessions}
          </b>
        </span>
      </div>

      {userCanFeed && (
        <button
          onClick={() => goTo("/createBill")}
          disabled={remainingSessions === 0}
          className={`px-3 py-1 mb-2 text-sm border rounded ${
            remainingSessions === 0
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-gray-100"
          }`}
        >
          Generate Bill
        </button>
      )}

      {remainingSessions === 0 && (
        <p className="text-xs text-gray-500 mb-2">
          All present days have been billed.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {!billing || billing.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 text-lg font-medium">
            No bills found for the selected filters.
          </div>
        ) : (
          billing.map((bill) => {
            const paid = isBillPaid(bill);
            const paidAmount = getPaidAmount(bill);
            const balance = getBalance(bill);
            const refunded = hasRefund(bill);
            const refundedAmount = getRefundedAmount(bill);
            const refundableAmount = getRefundableAmount(bill);
            const paymentLabel = getPaymentLabel(bill);
            const recordable = getRecordableBalance(bill);
            const paySummary = getBillPayments(bill);
            const partial = paymentLabel === "Partially Paid";

            return (
              <div
                key={bill?._id}
                className="bg-white shadow-md rounded-xl p-4 border border-gray-200"
              >
                <div className="mb-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold text-blue-600">
                      {bill?.billNumber}
                    </h2>
                    <span className="text-sm font-semibold text-gray-600">
                      {bill?.billType}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600">
                    Customer: {bill?.customer}
                  </p>

                  <p className="text-sm text-gray-600">
                    Customer ID: {patientDetail?.personalDetails?.patientId}
                  </p>

                  <p className="text-sm text-gray-600">
                    Date:{" "}
                    {bill?.date
                      ? new Date(bill.date).toLocaleDateString("en-GB")
                      : "-"}
                  </p>

                  <p className="text-sm text-gray-600">
                    Payment Method: {bill?.status}
                    {bill?.paymentMode && bill?.paymentMode !== bill?.status
                      ? ` (${bill?.paymentMode})`
                      : ""}
                  </p>
                  {bill?.transactionId && (
                    <p className="text-sm text-gray-600 font-mono">
                      Txn ID: {bill?.transactionId}
                    </p>
                  )}
                  {refunded && (
                    <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      <b>
                        {String(
                          bill?.refundStatus ||
                            bill?.refund?.status ||
                            "Refunded",
                        )}
                      </b>
                      <span className="ml-2">
                        Refunded: ₹{money(refundedAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between mt-2 gap-2">
                    {editId === bill._id ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">
                          Payment Status:
                        </span>

                        <select
                          value={updateStatus}
                          onChange={(e) => setUpdateStatus(e.target.value)}
                          className="border px-2 py-1 rounded text-sm"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Unpaid">Unpaid</option>
                        </select>

                        <button
                          disabled={updateStatus === bill?.paymentStatus}
                          onClick={() =>
                            handleStatusUpdate(bill._id, updateStatus)
                          }
                          className="px-2 py-1 rounded text-xs bg-green-600 text-white disabled:bg-gray-300"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            paid
                              ? "text-green-600"
                              : partial
                                ? "text-amber-600"
                                : "text-red-500"
                          }`}
                        >
                          Payment Status: {paymentLabel}
                        </p>
                        {paid && (bill?.paidDate || bill?.date) && (
                          <p className="text-xs text-gray-500">
                            Paid on:{" "}
                            {new Date(
                              bill.paidDate || bill.date,
                            ).toLocaleDateString("en-GB")}
                          </p>
                        )}
                      </div>
                    )}

                    {userCanEdit && (
                      <button
                        title="Edit payment status"
                        onClick={() => {
                          setEditId(editId === bill._id ? null : bill._id);
                          setUpdateStatus(bill?.paymentStatus || "Unpaid");
                        }}
                        className="p-1 rounded hover:bg-gray-100"
                      >
                        {editId === bill._id ? (
                          <MdClose size={18} className="text-red-500" />
                        ) : (
                          <MdEdit size={18} className="text-blue-500" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <h3 className="font-semibold text-gray-800">Items:</h3>

                  <ul className="list-disc pl-5">
                    {(bill?.items || []).map((item, index) => (
                      <li
                        key={item?._id || index}
                        className="text-sm text-gray-700"
                      >
                        {item?.name} - Session: {item?.qty} × ₹
                        {money(item?.price)} = ₹
                        {money(
                          Number(item?.qty || 0) * Number(item?.price || 0),
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 border-t pt-3">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Total Amount</span>
                    <b className="text-gray-900">₹{money(bill?.total)}</b>
                  </div>

                  {paySummary.initialAdvance > 0 && (
                    <div className="flex justify-between gap-3 text-sm text-gray-600">
                      <span>
                        Payment received
                        {bill?.paidDate || bill?.date
                          ? ` ${new Date(bill.paidDate || bill.date).toLocaleDateString("en-GB")}`
                          : ""}
                        {bill?.paymentMode ? ` (${bill.paymentMode})` : ""}
                      </span>
                      <b className="shrink-0 text-gray-900">
                        ₹{money(paySummary.initialAdvance)}
                      </b>
                    </div>
                  )}

                  <div className="flex justify-between border-t pt-3">
                    <span className="font-medium text-gray-700">
                      Amount Paid
                    </span>
                    <b className="text-green-700">₹{money(paidAmount)}</b>
                  </div>

                  <div className="flex justify-between">
                    <span className="font-medium text-gray-700">
                      Remaining Balance
                    </span>
                    <b
                      className={
                        balance > 0 ? "text-red-700" : "text-green-700"
                      }
                    >
                      ₹{money(balance)}
                    </b>
                  </div>
                </div>

                {/* Later payments received on this bill */}
                {paySummary.payments.length > 0 && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="mb-1 text-sm font-semibold text-gray-800">
                      Payments received later
                    </p>
                    <ul className="space-y-1">
                      {paySummary.payments.map((h, i) => (
                        <li
                          key={h?._id || i}
                          className="flex items-center justify-between text-xs text-gray-700"
                        >
                          <span>
                            {h?.date
                              ? new Date(h.date).toLocaleDateString("en-GB")
                              : "-"}
                            {h?.derived
                              ? " · Balance received (marked Paid)"
                              : ""}
                            {h?.mode ? ` · ${h.mode}` : ""}
                            {h?.reference ? ` · ${h.reference}` : ""}
                          </span>
                          <b className="text-green-700">₹{money(h?.amount)}</b>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Record the remaining payment */}
                {userCanEdit && !refunded && recordable > 0 && (
                  <button
                    type="button"
                    onClick={() => openPayment(bill)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <MdCurrencyRupee size={17} />
                    {paid ? "Record balance payment" : "Record payment"}
                  </button>
                )}

                {/* Invoice Actions */}
                {userCanEdit && (
                  <div className="grid grid-cols-1 gap-1 mt-4">
                    <button
                      onClick={() => handleEditInvoice(bill)}
                      disabled={refunded}
                      title={
                        refunded
                          ? "A refunded invoice cannot be edited"
                          : "Edit invoice"
                      }
                      className="flex items-center justify-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white py-2 text-sm font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <MdOutlineEdit size={17} />
                      Edit Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => openRefund(bill)}
                      disabled={refunded || refundableAmount <= 0}
                      title={
                        refunded
                          ? "This invoice has already been refunded"
                          : refundableAmount <= 0
                            ? "No received payment is available to refund"
                            : "Process one-time refund"
                      }
                      className="flex items-center justify-center gap-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white py-2 text-sm font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <MdCurrencyRupee size={17} />
                      {refunded ? "Refunded" : "Process Refund"}
                    </button>
                  </div>
                )}

                <PDFDownloadLink
                  document={
                    <BillPdf
                      bill={{
                        ...bill,
                        paidAmount,
                        balanceRemaining: balance,
                      }}
                      patient={patientDetail?.personalDetails || {}}
                    />
                  }
                  fileName={`Bill-${bill?.billNumber}.pdf`}
                >
                  {({ loading }) => (
                    <button className="mt-2 w-full bg-blue-600 text-white py-2 rounded-md text-sm hover:bg-blue-700">
                      {loading ? "Generating PDF..." : "Download PDF"}
                    </button>
                  )}
                </PDFDownloadLink>
              </div>
            );
          })
        )}
      </div>

      {payBill && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePayment();
          }}
        >
          <form
            onSubmit={handlePaymentSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-dialog-title"
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="payment-dialog-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Record payment
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Invoice {payBill.billNumber} · {payBill.customer}
                </p>
              </div>
              <button
                type="button"
                onClick={closePayment}
                disabled={paySaving}
                aria-label="Close payment form"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <MdClose size={22} />
              </button>
            </div>

            <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Total invoice</span>
                <b>₹{money(payBill.total)}</b>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-600">Recorded so far</span>
                <b>₹{money(getRecordedAmount(payBill))}</b>
              </div>
              <div className="mt-1 flex justify-between border-t pt-2">
                <span className="font-semibold text-slate-700">
                  {isBillPaid(payBill)
                    ? "Balance not recorded"
                    : "Outstanding balance"}
                </span>
                <b className="text-red-700">
                  ₹{money(getRecordableBalance(payBill))}
                </b>
              </div>
            </div>

            {isBillPaid(payBill) && (
              <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                This bill is marked Paid, but only ₹
                {money(getRecordedAmount(payBill))} of ₹{money(payBill.total)}{" "}
                is recorded. Enter when and how the remaining amount was
                received.
              </p>
            )}

            {payError && (
              <p
                role="alert"
                className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
              >
                {payError}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="mb-1 block text-sm font-semibold text-slate-700"
                  htmlFor="pay-amount"
                >
                  Payment amount (₹)
                </label>
                <input
                  id="pay-amount"
                  type="number"
                  min="0.01"
                  max={getRecordableBalance(payBill)}
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label
                  className="mb-1 block text-sm font-semibold text-slate-700"
                  htmlFor="pay-date"
                >
                  Payment date
                </label>
                <input
                  id="pay-date"
                  type="date"
                  max={todayStr()}
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label
                  className="mb-1 block text-sm font-semibold text-slate-700"
                  htmlFor="pay-mode"
                >
                  Payment mode
                </label>
                <select
                  id="pay-mode"
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                </select>
              </div>
              <div>
                <label
                  className="mb-1 block text-sm font-semibold text-slate-700"
                  htmlFor="pay-reference"
                >
                  Transaction ID{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="pay-reference"
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="UPI / bank reference"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <label
              className="mb-1 mt-4 block text-sm font-semibold text-slate-700"
              htmlFor="pay-note"
            >
              Note{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="pay-note"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />

            {Number(payAmount) > 0 &&
              Number(payAmount) >= getRecordableBalance(payBill) - 0.005 && (
                <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  {isBillPaid(payBill)
                    ? "This completes the payment record for this bill."
                    : "This clears the full balance, so the bill will be marked Paid."}
                </p>
              )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closePayment}
                disabled={paySaving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={paySaving}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {paySaving ? "Saving..." : "Save payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {refundBill && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeRefund();
          }}
        >
          <form
            onSubmit={handleRefundSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-dialog-title"
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="refund-dialog-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Process one-time refund
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Invoice {refundBill.billNumber} · {refundBill.customer}
                </p>
              </div>
              <button
                type="button"
                onClick={closeRefund}
                disabled={refundSaving}
                aria-label="Close refund form"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <MdClose size={22} />
              </button>
            </div>

            <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Total invoice</span>
                <b>₹{money(refundBill.total)}</b>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-600">Amount received</span>
                <b>₹{money(getPaidAmount(refundBill))}</b>
              </div>
              <div className="mt-1 flex justify-between border-t pt-2">
                <span className="font-semibold text-slate-700">
                  Maximum refundable
                </span>
                <b className="text-emerald-700">
                  ₹{money(getRefundableAmount(refundBill))}
                </b>
              </div>
            </div>

            <label
              className="mb-1 block text-sm font-semibold text-slate-700"
              htmlFor="refund-amount"
            >
              Refund amount (₹)
            </label>
            <input
              id="refund-amount"
              type="number"
              min="0.01"
              max={getRefundableAmount(refundBill)}
              step="0.01"
              required
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <label
              className="mb-1 block text-sm font-semibold text-slate-700"
              htmlFor="refund-method"
            >
              Refund method
            </label>
            <select
              id="refund-method"
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value)}
              className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
            </select>

            <label
              className="mb-1 block text-sm font-semibold text-slate-700"
              htmlFor="refund-reference"
            >
              Transaction/reference ID{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="refund-reference"
              value={refundReference}
              onChange={(e) => setRefundReference(e.target.value)}
              placeholder="UPI reference / bank transaction ID"
              className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />

            <label
              className="mb-1 block text-sm font-semibold text-slate-700"
              htmlFor="refund-reason"
            >
              Refund reason
            </label>
            <textarea
              id="refund-reason"
              required
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Enter why the patient requested a refund"
              className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Important: This is a one-time refund. After it is successfully
              recorded, this invoice cannot be refunded again, even if the
              refund is partial. Only money actually received can be refunded.
            </p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeRefund}
                disabled={refundSaving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={refundSaving}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {refundSaving ? "Processing..." : "Confirm refund"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default BillSection;
