import Patient from "../models/patientModel.js";
import enquiryModel from "../models/enquiryModels.js";
import Counter from "../models/counterModel.js";
import neurologicalFormModel from "../models/neurologicalAssessmentModels.js";
import musculoskeletalFormModel from "../models/musculoskeletalAssessmentModels.js";
import obesityFormModel from "../models/obesityAssessmentModels.js";
import pilatesPhysioFormModel from "../models/pilatesAssessmentModels.js";
import Employee from "../models/employeeModels.js";

const ADMIN_ROLES = ["superadmin", "founder", "cofounder"];

const generatePatientCode = async () => {
  const year = new Date().getFullYear();

  const lastPatient = await Patient.findOne(
    {},
    { "personalDetails.patientId": 1 },
  )
    .sort({ "personalDetails.patientId": -1 })
    .lean();

  let nextNumber = 1;

  if (lastPatient?.personalDetails?.patientId) {
    const lastId = lastPatient.personalDetails.patientId;
    const numberPart = parseInt(lastId.split("-")[1].split("/")[0], 10);
    nextNumber = numberPart + 1;
  }

  return `MR-${String(nextNumber).padStart(5, "0")}/${year}`;
};

const createPatient = async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      address,
      contactNumber,
      chiefComplaint,
      enquiryId,
      remark,
      response,
      source,
    } = req.body;

    if (!enquiryId) {
      return res.status(400).json({
        success: false,
        message: "enquiryId is required",
      });
    }

    if (!response) {
      return res.status(400).json({
        success: false,
        message: "response is required",
      });
    }

    if (!source) {
      return res.status(400).json({
        success: false,
        message: "source is required",
      });
    }

    const patientCode = await generatePatientCode();

    const patient = await Patient.create({
      personalDetails: {
        name,
        age,
        gender,
        address,
        contactNumber,
        chiefComplaint,
        patientId: patientCode,
        enquiryId,
      },
    });

    await enquiryModel.findByIdAndUpdate(
      enquiryId,
      {
        patientName: name,
        gender,
        age,
        contactNumber,
        chiefComplaint,
        remark,
        response,
        source,
        enquiryStatus: "patient",
        patientId: patient._id,
      },
      { new: true },
    );

    res.status(201).json({
      success: true,
      message: "Patient created and enquiry converted",
      data: patient,
    });
  } catch (error) {
    console.error(error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Patient ID already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create patient",
      error: error.message,
    });
  }
};

const getAllPatient = async (req, res) => {
  try {
    const role = req.userRole;
    let patients;

    if (ADMIN_ROLES.includes(role)) {
      patients = await Patient.find();
    } else {
      const employee = await Employee.findById(req.id).select(
        "patientLook.patientId",
      );

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      const assignedPatientIds = employee.patientLook?.patientId || [];

      patients = await Patient.find({
        _id: { $in: assignedPatientIds },
      });
    }

    res.status(200).json({ patients });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch patients",
    });
  }
};

const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;
    const role = req.userRole;

    let patient;

    if (ADMIN_ROLES.includes(role)) {
      patient = await Patient.findById(id);
    } else {
      const employee = await Employee.findById(req.id).select(
        "patientLook.patientId",
      );

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      const assignedPatientIds = employee.patientLook?.patientId || [];

      const isAssigned = assignedPatientIds.some(
        (patientId) => patientId.toString() === id.toString(),
      );

      if (!isAssigned) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this patient",
        });
      }

      patient = await Patient.findById(id);
    }

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    await patient.populate([
      { path: "personalDetails.enquiryId" },
      { path: "assessment.neurologicalFormId" },
      { path: "assessment.musculoskeletalFormId" },
      { path: "assessment.obesityFormId" },
      { path: "assessment.pilatesPhysioFormId" },
      { path: "attendance" },
      { path: "billing" },
      { path: "treatment" },
    ]);

    res.status(200).json({ patient });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch patient",
    });
  }
};

const updatedPatientStatus = async (req, res) => {
  try {
    const {
      patientId,
      patientStatus,
      enquiryId,
      remark,
      patientName,
      followUp1,
      followUp2,
      followUp3,
      followUp4,
      followUpNote1,
      followUpNote2,
      followUpNote3,
      followUpNote4,
    } = req.body;

    if (!enquiryId) {
      return res.status(400).json({
        success: false,
        message: "enquiryId is required",
      });
    }

    const enquiryUpdateData = {};

    if (typeof remark === "string") {
      enquiryUpdateData.remark = remark.trim();
    }

    if (typeof patientName === "string" && patientName.trim()) {
      enquiryUpdateData.patientName = patientName.trim();
      enquiryUpdateData.name = patientName.trim();
    }

    for (const key of Object.keys(req.body)) {
      if (/^followUp\d+$/.test(key)) {
        enquiryUpdateData[key] = req.body[key] ? new Date(req.body[key]) : null;
      } else if (/^followUpNote\d+$/.test(key)) {
        enquiryUpdateData[key] =
          typeof req.body[key] === "string"
            ? req.body[key].trim()
            : req.body[key] || "";
      }
    }

    const enquiry = await enquiryModel.findByIdAndUpdate(
      enquiryId,
      { $set: enquiryUpdateData },
      { new: true },
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    let patient = null;
    const targetPatientId = patientId || enquiry.patientId;

    if (targetPatientId) {
      const patientUpdateData = {};

      if (typeof patientStatus === "boolean") {
        patientUpdateData["personalDetails.patientStatus"] = patientStatus;
      }

      if (typeof patientName === "string" && patientName.trim()) {
        patientUpdateData["personalDetails.name"] = patientName.trim();
      }

      if (Object.keys(patientUpdateData).length > 0) {
        patient = await Patient.findByIdAndUpdate(
          targetPatientId,
          { $set: patientUpdateData },
          { new: true },
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Enquiry updated successfully",
      enquiry,
      patient,
    });
  } catch (err) {
    console.error("Error updating enquiry/patient:", err);

    return res.status(500).json({
      success: false,
      message: "Server error while updating enquiry/patient",
    });
  }
};

const addDoctorSuggestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const role = req.userRole;

    if (!ADMIN_ROLES.includes(role)) {
      const employee = await Employee.findById(req.id).select(
        "patientLook.patientId",
      );

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      const assignedPatientIds = employee.patientLook?.patientId || [];

      const isAssigned = assignedPatientIds.some(
        (patientId) => patientId.toString() === id.toString(),
      );

      if (!isAssigned) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this patient",
        });
      }
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Suggestion cannot be empty",
      });
    }

    const patient = await Patient.findById(id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    patient.doctorSuggestions.push({
      text: text.trim(),
    });

    await patient.save();

    res.status(200).json({
      success: true,
      message: "Doctor suggestion added successfully",
      patient,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to add doctor suggestion",
    });
  }
};

const assignEmployeesToPatient = async (req, res) => {
  try {
    const { patientId, employeeIds } = req.body;

    if (!patientId || !Array.isArray(employeeIds)) {
      return res.status(400).json({
        success: false,
        message: "patientId and employeeIds array are required",
      });
    }

    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const uniqueEmployeeIds = [
      ...new Set(employeeIds.filter(Boolean).map((id) => id.toString())),
    ];

    if (uniqueEmployeeIds.length > 0) {
      const validEmployees = await Employee.find({
        _id: { $in: uniqueEmployeeIds },
        "personalDetails.status": "Active",
      }).select("_id");

      if (validEmployees.length !== uniqueEmployeeIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more employee IDs are invalid or inactive",
        });
      }
    }

    await Employee.updateMany(
      {
        "patientLook.patientId": patientId,
      },
      {
        $pull: {
          "patientLook.patientId": patientId,
        },
      },
    );

    if (uniqueEmployeeIds.length > 0) {
      await Employee.updateMany(
        {
          _id: { $in: uniqueEmployeeIds },
        },
        {
          $addToSet: {
            "patientLook.patientId": patientId,
          },
        },
      );
    }

    return res.status(200).json({
      success: true,
      message: "Patient assignments updated successfully",
    });
  } catch (error) {
    console.error("assignEmployeesToPatient error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update patient assignments",
      error: error.message,
    });
  }
};

export {
  createPatient,
  getAllPatient,
  getPatientById,
  updatedPatientStatus,
  addDoctorSuggestion,
  assignEmployeesToPatient,
};
