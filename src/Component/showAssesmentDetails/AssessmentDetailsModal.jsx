import { assessmentFieldConfig } from "./assessmentFieldConfig";
import AssessmentPdf from "../pdf/AssessmentPdf";
import { pdf } from "@react-pdf/renderer";

const AssessmentDetailsModal = ({
  open,
  onClose,
  data,
  title,
  assessmentType,
  onDownloadPdf,
}) => {
  if (!open || !data) return null;

  const fields = assessmentFieldConfig[assessmentType] || [];

  const formatDate = (date) => {
    if (!date) return "-";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return String(date);

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const hasValue = (value) => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  };

  const formatValue = (value) => {
    if (!hasValue(value)) return "-";

    if (Array.isArray(value)) {
      return value
        .map((item) =>
          typeof item === "object" ? formatValue(item) : String(item),
        )
        .join(", ");
    }

    if (typeof value === "object") {
      return Object.entries(value)
        .map(([key, val]) => `${key}: ${formatValue(val)}`)
        .join(", ");
    }

    return String(value);
  };

  const handleDownloadPdf = async () => {
    try {
      if (onDownloadPdf) {
        await onDownloadPdf();
        return;
      }

      const blob = await pdf(
        <AssessmentPdf data={data} assessmentType={assessmentType} />,
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${assessmentType}-assessment.pdf`;
      link.click();

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF download failed:", error);
      alert("Could not download the PDF. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-4xl rounded-lg p-6 overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{title}</h2>

          <p className="text-xs text-gray-500">
            Created on: {formatDate(data.createdAt)}
          </p>
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => {
            if (field.section) {
              return (
                <h3
                  key={`section-${index}`}
                  className="font-bold text-[#0f2557] bg-blue-50 border-l-4 border-blue-600 px-3 py-2 mt-5"
                >
                  {field.section}
                </h3>
              );
            }

            const value = data[field.key];

            if (field.type === "table") {
              if (!Array.isArray(value) || value.length === 0) {
                return null;
              }

              return (
                <div key={field.key}>
                  <h3 className="font-semibold mb-2">{field.label}</h3>

                  <div className="overflow-x-auto">
                    <table className="w-full border text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          {field.columns.map((col) => (
                            <th
                              key={col.key}
                              className="border px-2 py-2 text-left"
                            >
                              {col.label}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {value.map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            {field.columns.map((col) => (
                              <td key={col.key} className="border px-2 py-2">
                                {col.type === "date"
                                  ? formatDate(row?.[col.key])
                                  : formatValue(row?.[col.key])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            }

            if (!hasValue(value)) return null;

            return (
              <div
                key={field.key}
                className="grid grid-cols-1 md:grid-cols-2 gap-2 border-b pb-2"
              >
                <span className="text-gray-500 font-medium">{field.label}</span>

                <span className="whitespace-pre-wrap break-words">
                  {field.type === "date"
                    ? formatDate(value)
                    : formatValue(value)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm border rounded"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded"
          >
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssessmentDetailsModal;
