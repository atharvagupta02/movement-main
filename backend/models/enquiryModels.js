// import mongoose from "mongoose";

// const enquirySchema = new mongoose.Schema({
//   patientName: {
//     type: String,
//     required: true,
//   },
//   gender: {
//     type: String,
//     enum: ["Male", "Female", "Other"],
//     required: true,
//   },
//   age: {
//     type: Number,
//     min: 0,
//     max: 120,
//     required: true,
//   },
//   occupation: {
//     type: String,
//     required: true,
//   },
//   contactNumber: {
//     type: String,
//     required: true,
//     match: /^[0-9]{10}$/,
//   },
//   email: {
//     type: String,
//     // required: true,
//     match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
//   },
//   chiefComplaint: {
//     type: String,
//     // required: true,
//   },
//   remark: {
//     type: String,
//   },
//   response: {
//     type: String,
//     enum: ["Pending", "Done", "Deny"],
//     // required: true,
//   },
//   source: {
//     type: String,
//     enum: ["Walk-in", "Phone", "Referral", "Online"],
//     // required: true,
//   },
//   paymentStatus: {
//     type: String,
//     enum: ["Paid", "Unpaid", "Partially Paid"],
//     // required: true,
//   },
//   amountPerDay: {
//     type: Number,
//     // required: true,
//   },
//   numberOfDays: {
//     type: Number,
//     // required: true,
//   },
//   total: {
//     type: Number,
//     // required: true,
//   },
//   enquiryStatus: {
//     type: String,
//     enum: ["lead" , "patient"],
//     default: "lead",
//   },
//   patientId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Patient",
//   },
//   patientStatus:{
//     type: Boolean,
//     default:true,
//   },
//   musculoskeletalFormId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "MusculoskeletalForm", // Reference to MusculoskeletalForm
//     required: false,
//   },
//   neurologicalFormId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "NeurologicalForm", // Reference to NeurologicalForm
//     required: false,
//   },
//   obesityFormId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "ObesityForm", // Reference to NeurologicalForm
//     required: false,
//   },
//   pilatesPhysioFormId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "PilatesPhysioForm", // Reference to NeurologicalForm
//     required: false,
//   }
// }, {
//   timestamps: true,
// });

// const enquiryModel =mongoose.models.enquiry ||  mongoose.model("enquiry" , enquirySchema);

// export default enquiryModel;



import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: true,
      trim: true,
    },

    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      required: true,
    },

    age: {
      type: Number,
      min: 1,
      max: 120,
      required: true,
    },

    occupation: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    chiefComplaint: {
      type: String,
      required: true,
      trim: true,
    },

    serviceType: {
      type: String,
      enum: ["Home", "Clinic"],
      required: true,
    },

    contactNumber: {
      type: String,
      required: true,
      match: /^[0-9]{10}$/,
    },

    email: {
      type: String,
      default: "",
      trim: true,
      validate: {
        validator: function (value) {
          return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },
        message: "Please enter a valid email address.",
      },
    },

    remark: {
      type: String,
      default: "",
    },

    response: {
      type: String,
      enum: ["Pending", "Done", "Deny"],
      default: "Pending",
    },

    source: {
      type: String,
      enum: [
        "Walk in",
        "Phone",
        "Social media",
        "Camps",
        "Referral",
      ],
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["Paid", "Unpaid", "Partially Paid"],
    },

    amountPerDay: {
      type: Number,
    },

    numberOfDays: {
      type: Number,
    },

    total: {
      type: Number,
    },

    enquiryStatus: {
      type: String,
      enum: ["lead", "patient"],
      default: "lead",
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
    },

    patientStatus: {
      type: Boolean,
      default: true,
    },

    musculoskeletalFormId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MusculoskeletalForm",
    },

    neurologicalFormId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NeurologicalForm",
    },

    obesityFormId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ObesityForm",
    },

    pilatesPhysioFormId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PilatesPhysioForm",
    },

    followUp1: { type: Date },
    followUp2: { type: Date },
    followUp3: { type: Date },
    followUp4: { type: Date },
    followUp5: { type: Date },
    followUp6: { type: Date },
    followUp7: { type: Date },
    followUp8: { type: Date },
    followUp9: { type: Date },
    followUp10: { type: Date },

    followUpNote1: { type: String, default: "" },
    followUpNote2: { type: String, default: "" },
    followUpNote3: { type: String, default: "" },
    followUpNote4: { type: String, default: "" },
    followUpNote5: { type: String, default: "" },
    followUpNote6: { type: String, default: "" },
    followUpNote7: { type: String, default: "" },
    followUpNote8: { type: String, default: "" },
    followUpNote9: { type: String, default: "" },
    followUpNote10: { type: String, default: "" },
  },
  {
    timestamps: true,
    strict: false,
  }
);

const enquiryModel =
  mongoose.models.enquiry ||
  mongoose.model("enquiry", enquirySchema);

export default enquiryModel;
