import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { jsPDF } from "jspdf";

import {
  pdf,
  Document,
  Page,
  View,
  Text,
  StyleSheet as PDFStyleSheet,
} from "@react-pdf/renderer";

import PersonalInfoSection from "./personalDetailsSections/PersonalInfoSection";
import EnquiryInfoSection from "./personalDetailsSections/EnquiryInfoSection";
import AssessmentSection from "./personalDetailsSections/AssessmentSection";
import TreatmentSection from "./personalDetailsSections/TreatmentSection";
import AttendanceSection from "./personalDetailsSections/AttendanceSection";
import BillSection from "./personalDetailsSections/BillSection";

import { getUserRole, ROLES, canFeedData } from "../utils/roleCheck";

// ==========================================
// TERMS & CONDITIONS
// ==========================================

const TERMS = [
  "Cancellation or rescheduling must be informed at least 2 hours before the scheduled session.",
  "Payments are non-refundable, except where required by applicable law or agreed otherwise in writing.",
  "All sessions must be completed within the specified package validity period.",
  "Additional services will be charged separately.",
  "Treatment outcomes may vary from patient to patient.",
  "Please retain your bill for future reference.",
  "All disputes shall be subject to the jurisdiction of Indore, Madhya Pradesh.",
  "Book online and arrive on time for your session.",
];

const formatDate = (date = new Date()) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ==========================================
// TERMS PDF GENERATION
// ==========================================

const createTermsPDF = () => {
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;

  // Header
  doc.setFillColor(0, 58, 128);
  doc.rect(0, 0, pageWidth, 42, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.text("MOVEMENT REHAB", margin, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("TERMS & CONDITIONS", margin, 29);

  let y = 60;

  doc.setTextColor(0, 58, 128);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TERMS AND CONDITIONS", margin, y);

  y += 12;

  doc.setDrawColor(0, 196, 205);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);

  y += 14;

  TERMS.forEach((term, index) => {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 58, 128);
    doc.setFontSize(10);

    const lines = doc.splitTextToSize(term, pageWidth - margin * 2 - 15);

    if (y + lines.length * 6 + 8 > pageHeight - 35) {
      doc.addPage();

      doc.setFillColor(0, 58, 128);
      doc.rect(0, 0, pageWidth, 35, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("MOVEMENT REHAB", margin, 21);

      y = 52;
    }

    doc.text(`${index + 1}.`, margin, y);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(55, 65, 81);
    doc.text(lines, margin + 9, y);

    y += lines.length * 6 + 9;
  });

  // Footer on all pages
  const totalPages = doc.internal.getNumberOfPages();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    doc.setDrawColor(220, 220, 220);
    doc.line(20, pageHeight - 22, pageWidth - 20, pageHeight - 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);

    doc.text(
      "MOVEMENT REHAB | Indore, Madhya Pradesh",
      pageWidth / 2,
      pageHeight - 14,
      { align: "center" },
    );
  }

  return doc;
};

// ==========================================
// DOCTOR SUGGESTION PDF TEMPLATE
// ==========================================

const suggestionStyles = PDFStyleSheet.create({
  page: {
    paddingTop: 35,
    paddingHorizontal: 35,
    paddingBottom: 55,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#222222",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },

  brand: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003A80",
  },

  subtitle: {
    fontSize: 9,
    color: "#555555",
    marginTop: 4,
  },

  meta: {
    fontSize: 10,
    color: "#555555",
    textAlign: "right",
  },

  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#00C4CD",
    marginTop: 8,
    marginBottom: 14,
  },

  title: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#003A80",
    marginBottom: 14,
  },

  section: {
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#003A80",
    marginBottom: 9,
  },

  row: {
    flexDirection: "row",
    marginBottom: 7,
  },

  label: {
    width: "35%",
    fontWeight: "bold",
  },

  value: {
    width: "65%",
  },

  suggestionBox: {
    borderWidth: 1,
    borderColor: "#000000",
    padding: 12,
    minHeight: 130,
    marginTop: 5,
  },

  suggestionText: {
    fontSize: 10,
    lineHeight: 1.6,
  },

  signatureSection: {
    marginTop: 45,
    flexDirection: "row",
    justifyContent: "flex-end",
  },

  signature: {
    width: 150,
    borderTopWidth: 1,
    borderTopColor: "#000000",
    paddingTop: 6,
    textAlign: "center",
    fontSize: 9,
  },

  footer: {
    position: "absolute",
    bottom: 20,
    left: 35,
    right: 35,
    textAlign: "center",
    fontSize: 8,
    color: "#777777",
    borderTopWidth: 1,
    borderTopColor: "#DDDDDD",
    paddingTop: 8,
  },
});

// ==========================================
// SUGGESTION PDF DOCUMENT
// ==========================================

const PdfSuggestionDocument = ({
  patientDetail,
  suggestionText,
  createdAt,
}) => {
  const personal = patientDetail?.personalDetails || {};

  return (
    <Document>
      <Page size="A4" style={suggestionStyles.page} wrap>
        {/* HEADER */}
        <View style={suggestionStyles.header}>
          <View>
            <Text style={suggestionStyles.brand}>MOVEMENT REHAB</Text>

            <Text style={suggestionStyles.subtitle}>
              Doctor's Suggestion / Investigation Advice
            </Text>
          </View>

          <Text style={suggestionStyles.meta}>
            Created On: {formatDate(createdAt || new Date())}
          </Text>
        </View>

        <View style={suggestionStyles.divider} />

        <Text style={suggestionStyles.title}>PATIENT SUGGESTION</Text>

        {/* PATIENT INFORMATION */}
        <View style={suggestionStyles.section}>
          <Text style={suggestionStyles.sectionTitle}>Patient Information</Text>

          <View style={suggestionStyles.row}>
            <Text style={suggestionStyles.label}>Patient Name</Text>

            <Text style={suggestionStyles.value}>
              {personal.name || personal.patientName || "-"}
            </Text>
          </View>

          <View style={suggestionStyles.row}>
            <Text style={suggestionStyles.label}>Patient ID</Text>

            <Text style={suggestionStyles.value}>
              {personal.patientId || "-"}
            </Text>
          </View>

          <View style={suggestionStyles.row}>
            <Text style={suggestionStyles.label}>Age</Text>

            <Text style={suggestionStyles.value}>{personal.age ?? "-"}</Text>
          </View>

          <View style={suggestionStyles.row}>
            <Text style={suggestionStyles.label}>Gender</Text>

            <Text style={suggestionStyles.value}>{personal.gender || "-"}</Text>
          </View>

          <View style={suggestionStyles.row}>
            <Text style={suggestionStyles.label}>Contact Number</Text>

            <Text style={suggestionStyles.value}>
              {personal.contactNumber || personal.phone || "-"}
            </Text>
          </View>
        </View>

        {/* SUGGESTIONS */}
        <View style={suggestionStyles.section}>
          <Text style={suggestionStyles.sectionTitle}>
            Recommended Tests / Investigations / Suggestions
          </Text>

          <View style={suggestionStyles.suggestionBox}>
            <Text style={suggestionStyles.suggestionText}>
              {suggestionText || "-"}
            </Text>
          </View>
        </View>

        {/* SIGNATURE */}
        <View style={suggestionStyles.signatureSection}>
          <Text style={suggestionStyles.signature}>Doctor's Signature</Text>
        </View>

        {/* FOOTER */}
        <Text style={suggestionStyles.footer} fixed>
          MOVEMENT REHAB | Indore, Madhya Pradesh
        </Text>
      </Page>
    </Document>
  );
};

// ==========================================
// MAIN PATIENT DETAILS COMPONENT
// ==========================================

const PatientDetails = () => {
  const { id } = useParams();

  const [patientDetail, setPatientDetail] = useState(null);

  // Temporary suggestion text - not stored in database
  const [suggestionText, setSuggestionText] = useState("");
  const [savingSuggestion, setSavingSuggestion] = useState(false);

  // ========================================
  // DOCTOR MANAGEMENT
  // ========================================

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [doctorLoading, setDoctorLoading] = useState(false);
  const [doctorSaving, setDoctorSaving] = useState(false);
  const [doctorError, setDoctorError] = useState("");

  const currentEmployee = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("loginEmployeeData") || "null");
    } catch {
      return null;
    }
  }, []);

  const currentRole = useMemo(
    () => getUserRole(currentEmployee),
    [currentEmployee],
  );
  console.log("Current Employee:", currentEmployee);
  console.log("Current Role:", currentRole);
  console.log("Employee Post:", currentEmployee?.personalDetails?.employeePost);

  const canChangeDoctor =
    currentRole === ROLES.SUPERADMIN || currentRole === ROLES.FOUNDER;
  const canWritePatientData =
    canFeedData(currentEmployee) && currentRole !== ROLES.ACCOUNTANT;

  const getToken = () =>
    localStorage.getItem("token") || localStorage.getItem("webapptoken") || "";

  // ========================================
  // FETCH PATIENT DATA
  // ========================================

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/patient/getPatientById/${id}`,
        {
          headers: {
            "Content-Type": "application/json",
            token: getToken(),
          },
        },
      );

      if (!res.ok) {
        throw new Error("Failed to fetch patient details");
      }

      const data = await res.json();

      setPatientDetail(data.patient);
    } catch (err) {
      console.error("Patient details error:", err);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id, fetchData]);

  // ========================================
  // FETCH ACTIVE DOCTORS
  // ========================================

  const fetchActiveDoctors = useCallback(async () => {
    if (!canChangeDoctor) return;

    try {
      setDoctorLoading(true);
      setDoctorError("");

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/patient/getActiveDoctors`,
        {
          headers: {
            "Content-Type": "application/json",
            token: getToken(),
          },
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch doctors");
      }

      setDoctors(Array.isArray(data.doctors) ? data.doctors : []);
    } catch (error) {
      console.error("Fetch doctors error:", error);
      setDoctorError(error.message || "Failed to fetch doctors");
    } finally {
      setDoctorLoading(false);
    }
  }, [canChangeDoctor]);

  useEffect(() => {
    if (canChangeDoctor) {
      fetchActiveDoctors();
    }
  }, [canChangeDoctor, fetchActiveDoctors]);

  // ========================================
  // CHANGE DOCTOR
  // ========================================

  const handleChangeDoctor = async () => {
    if (!canChangeDoctor || !patientDetail?._id || !selectedDoctorId) {
      return;
    }

    try {
      setDoctorSaving(true);
      setDoctorError("");

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/patient/changeDoctor`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            token: getToken(),
          },
          body: JSON.stringify({
            patientId: patientDetail._id,
            doctorId: selectedDoctorId,
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to change doctor");
      }

      setSelectedDoctorId("");

      await fetchData();

      alert("Doctor changed successfully.");
    } catch (error) {
      console.error("Change doctor error:", error);
      setDoctorError(error.message || "Failed to change doctor");
    } finally {
      setDoctorSaving(false);
    }
  };

  // ========================================
  // TERMS PDF ACTIONS
  // ========================================

  const downloadTermsPDF = () => {
    const doc = createTermsPDF();

    doc.save("Movement-Rehab-Terms-and-Conditions.pdf");
  };

  const printTermsPDF = () => {
    const doc = createTermsPDF();

    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);

    const printWindow = window.open(url, "_blank");

    if (!printWindow) {
      URL.revokeObjectURL(url);
      alert("Please allow pop-ups to print the PDF.");
      return;
    }

    printWindow.addEventListener("afterprint", () => URL.revokeObjectURL(url), {
      once: true,
    });
  };

  // ========================================
  // SUGGESTION PDF GENERATION
  // ========================================

  const saveDoctorSuggestion = async () => {
    if (!suggestionText.trim()) {
      alert("Please enter the doctor's suggestion first.");
      return;
    }

    try {
      setSavingSuggestion(true);

      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/patient/addDoctorSuggestion/${id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: getToken(),
          },
          body: JSON.stringify({
            text: suggestionText.trim(),
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to save doctor suggestion");
      }

      setPatientDetail(data.patient);
      setSuggestionText("");

      alert("Doctor's suggestion saved successfully.");
    } catch (error) {
      console.error("Save doctor suggestion error:", error);
      alert(error.message || "Unable to save doctor suggestion.");
    } finally {
      setSavingSuggestion(false);
    }
  };

  const generateSuggestionBlob = async (
    text = suggestionText,
    createdAt = null,
  ) => {
    return await pdf(
      <PdfSuggestionDocument
        patientDetail={patientDetail}
        suggestionText={text}
        createdAt={createdAt}
      />,
    ).toBlob();
  };

  // DOWNLOAD A SAVED (OLD) SUGGESTION
  const downloadSavedSuggestion = async (suggestion) => {
    try {
      const blob = await generateSuggestionBlob(
        suggestion?.text,
        suggestion?.createdAt,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const day = suggestion?.createdAt
        ? new Date(suggestion.createdAt).toISOString().slice(0, 10)
        : "saved";

      link.href = url;
      link.download = `Movement-Rehab-Suggestion-${day}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Saved suggestion download error:", error);
      alert("Unable to generate suggestion PDF.");
    }
  };

  // PRINT A SAVED (OLD) SUGGESTION
  const printSavedSuggestion = async (suggestion) => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the PDF.");
      return;
    }

    printWindow.document.write(
      "<html><head><title>Movement Rehab Suggestion</title></head><body>Generating PDF...</body></html>",
    );

    try {
      const blob = await generateSuggestionBlob(
        suggestion?.text,
        suggestion?.createdAt,
      );
      const url = URL.createObjectURL(blob);
      printWindow.location.href = url;
      printWindow.addEventListener(
        "afterprint",
        () => URL.revokeObjectURL(url),
        { once: true },
      );
    } catch (error) {
      console.error("Saved suggestion print error:", error);
      printWindow.close();
      alert("Unable to generate suggestion PDF.");
    }
  };

  // DOWNLOAD SUGGESTION PDF
  const downloadSuggestionPDF = async () => {
    if (!suggestionText.trim()) {
      alert("Please enter the doctor's suggestion first.");
      return;
    }

    try {
      const blob = await generateSuggestionBlob();

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = "Movement-Rehab-Patient-Suggestion.pdf";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Suggestion PDF download error:", error);
      alert("Unable to generate suggestion PDF.");
    }
  };

  // PRINT SUGGESTION PDF
  const printSuggestionPDF = async () => {
    if (!suggestionText.trim()) {
      alert("Please enter the doctor's suggestion first.");
      return;
    }

    // Open window immediately to avoid popup blocking
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the PDF.");
      return;
    }

    printWindow.document.write(
      "<html><head><title>Movement Rehab Suggestion</title></head><body>Generating PDF...</body></html>",
    );

    try {
      const blob = await generateSuggestionBlob();

      const url = URL.createObjectURL(blob);

      printWindow.location.href = url;

      printWindow.addEventListener(
        "afterprint",
        () => URL.revokeObjectURL(url),
        { once: true },
      );
    } catch (error) {
      console.error("Suggestion PDF print error:", error);

      printWindow.close();

      alert("Unable to generate suggestion PDF.");
    }
  };

  // ========================================
  // LOADING STATE
  // ========================================

  if (!patientDetail) {
    return <div className="p-4">Loading...</div>;
  }

  const { personalDetails, assessment, treatment, attendance, billing } =
    patientDetail;

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="p-4 space-y-6">
      {/* ================================== */}
      {/* DOCTOR'S SUGGESTION */}
      {/* ================================== */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            Doctor's Suggestion / Investigation Advice
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Manually enter recommended tests, investigations or instructions.
            This information will be saved in the patient record.
          </p>
        </div>

        {/* SUGGESTION INPUT */}
        {canWritePatientData && (
          <textarea
            value={suggestionText}
            onChange={(e) => setSuggestionText(e.target.value)}
            rows={7}
            placeholder={`Enter doctor's suggestions here...



Example:

1. X-Ray Lumbar Spine
2. CBC and Vitamin D test
3. MRI if clinically indicated

Additional Instructions:
Please bring all previous reports during the next visit.`}
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none transition focus:border-[#003A80] focus:ring-1 focus:ring-[#003A80]"
          />
        )}

        {patientDetail?.doctorSuggestions?.length > 0 && (
          <div className="mt-6">
            <h3 className="text-md font-semibold text-gray-800 mb-3">
              Saved Suggestions
            </h3>

            <div className="space-y-3">
              {patientDetail.doctorSuggestions.map((suggestion) => (
                <div
                  key={suggestion._id}
                  className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                >
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">
                    {suggestion.text}
                  </p>

                  {suggestion.createdAt && (
                    <p className="mt-2 text-xs text-gray-500">
                      Saved on:{" "}
                      {new Date(suggestion.createdAt).toLocaleString()}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => downloadSavedSuggestion(suggestion)}
                      className="rounded-md bg-[#003A80] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-900"
                    >
                      ↓ Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => printSavedSuggestion(suggestion)}
                      className="rounded-md border border-[#003A80] px-3 py-1.5 text-xs font-medium text-[#003A80] transition hover:bg-blue-50"
                    >
                      Print
                    </button>
                    {canWritePatientData && (
                      <button
                        type="button"
                        onClick={() => setSuggestionText(suggestion.text || "")}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-xs text-gray-600 transition hover:bg-gray-100"
                      >
                        Load into editor
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap gap-3">
          {canWritePatientData && (
            <button
              type="button"
              onClick={saveDoctorSuggestion}
              disabled={!suggestionText.trim() || savingSuggestion}
              className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingSuggestion ? "Saving..." : "Save Suggestion"}
            </button>
          )}

          <button
            type="button"
            onClick={downloadSuggestionPDF}
            disabled={!suggestionText.trim()}
            className="rounded-lg bg-[#003A80] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ↓ Download Suggestion PDF
          </button>

          <button
            type="button"
            onClick={printSuggestionPDF}
            disabled={!suggestionText.trim()}
            className="rounded-lg border border-[#003A80] px-4 py-2.5 text-sm font-medium text-[#003A80] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Print Suggestion PDF
          </button>

          {canWritePatientData && (
            <button
              type="button"
              onClick={() => setSuggestionText("")}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-600 transition hover:bg-gray-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* ================================== */}
      {/* CHANGE DOCTOR */}
      {/* ================================== */}

      {canChangeDoctor && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Doctor</h2>

              <p className="mt-1 text-sm text-gray-500">
                {patientDetail?.doctorAssigned?.personalDetails?.fullName
                  ? `Current doctor: ${patientDetail.doctorAssigned.personalDetails.fullName}`
                  : "No doctor assigned"}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                disabled={doctorLoading || doctorSaving}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#003A80] focus:ring-1 focus:ring-[#003A80]"
              >
                <option value="">
                  {doctorLoading ? "Loading doctors..." : "Select doctor"}
                </option>

                {doctors.map((doctor) => {
                  const doctorPersonalDetails = doctor.personalDetails || {};

                  return (
                    <option key={doctor._id} value={doctor._id}>
                      {doctorPersonalDetails.fullName || "Unnamed Doctor"}
                      {doctorPersonalDetails.qualification
                        ? ` - ${doctorPersonalDetails.qualification}`
                        : ""}
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                onClick={handleChangeDoctor}
                disabled={!selectedDoctorId || doctorSaving}
                className="rounded-lg bg-[#003A80] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {doctorSaving ? "Changing..." : "Change Doctor"}
              </button>
            </div>
          </div>

          {doctorError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {doctorError}
            </div>
          )}
        </div>
      )}

      {/* ================================== */}
      {/* PERSONAL INFORMATION */}
      {/* ================================== */}

      <PersonalInfoSection personalDetails={personalDetails} />

      {/* ================================== */}
      {/* ENQUIRY INFORMATION */}
      {/* ================================== */}

      <EnquiryInfoSection enquiryId={personalDetails?.enquiryId} />

      {/* ================================== */}
      {/* ASSESSMENT */}
      {/* ================================== */}

      <AssessmentSection
        assessment={assessment}
        patientDetail={patientDetail}
        id={id}
      />

      {/* ================================== */}
      {/* TREATMENT */}
      {/* ================================== */}

      <TreatmentSection treatment={treatment} patientDetail={patientDetail} />

      {/* ================================== */}
      {/* ATTENDANCE */}
      {/* ================================== */}

      <AttendanceSection
        attendance={attendance}
        patientDetail={patientDetail}
        billing={billing}
      />

      {/* ================================== */}
      {/* BILLING */}
      {/* ================================== */}

      <BillSection
        fetchData={fetchData}
        billing={billing}
        patientDetail={patientDetail}
        attendance={attendance}
      />

      {/* ================================== */}
      {/* TERMS & CONDITIONS */}
      {/* ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            Terms & Conditions
          </h2>

          <p className="text-sm text-gray-500">
            Download or print the Movement Rehab patient terms.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={downloadTermsPDF}
            className="rounded-lg bg-[#003A80] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-900"
          >
            ↓ Download Terms PDF
          </button>

          <button
            type="button"
            onClick={printTermsPDF}
            className="rounded-lg border border-[#003A80] px-4 py-2.5 text-sm font-medium text-[#003A80] transition hover:bg-blue-50"
          >
            Print Terms PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default PatientDetails;
