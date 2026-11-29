import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import Employee from "../models/employeeModels.js";
import { encryptPassword } from "../utils/cryptoPassword.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const dummyAdmins = [
      {
        employeeId: "MR-ADM-0002",
        fullName: "Admin User 1",
        qualification: "BPT, MPT",
        experience: 5,
        contactNumber: "9876543211",
        email: "admin1.movementrehab@gmail.com",
        password: "Movement@2015",
        workingBranch: "Movement Rehab",
        status: "Active",
        employeeType: "Full Time",
        employeePost: "Admin",
      },
      {
        employeeId: "MR-ADM-0003",
        fullName: "Admin User 2",
        qualification: "BPT, MPT",
        experience: 4,
        contactNumber: "9876543212",
        email: "admin2.movementrehab@gmail.com",
        password: "Movement@2015",
        workingBranch: "Movement Rehab",
        status: "Active",
        employeeType: "Full Time",
        employeePost: "Admin",
      },
      {
        employeeId: "MR-ADM-0004",
        fullName: "Admin User 3",
        qualification: "BPT, MPT",
        experience: 6,
        contactNumber: "9876543213",
        email: "admin3.movementrehab@gmail.com",
        password: "Movement@2015",
        workingBranch: "Movement Rehab",
        status: "Active",
        employeeType: "Full Time",
        employeePost: "Admin",
      },
    ];

    for (const adm of dummyAdmins) {
      const existing = await Employee.findOne({
        $or: [
          { "personalDetails.email": adm.email },
          { "personalDetails.employeeId": adm.employeeId },
        ],
      });

      const hashedPassword = await bcrypt.hash(adm.password, 10);
      const encryptedPassword = encryptPassword(adm.password);

      if (existing) {
        console.log(`Updating existing admin: ${adm.email} (${adm.employeeId})`);
        await Employee.updateOne(
          { _id: existing._id },
          {
            $set: {
              "personalDetails.fullName": adm.fullName,
              "personalDetails.qualification": adm.qualification,
              "personalDetails.experience": adm.experience,
              "personalDetails.contactNumber": adm.contactNumber,
              "personalDetails.email": adm.email,
              "personalDetails.password": hashedPassword,
              "personalDetails.encryptedPassword": encryptedPassword,
              "personalDetails.workingBranch": adm.workingBranch,
              "personalDetails.status": adm.status,
              "personalDetails.employeeType": adm.employeeType,
              "personalDetails.employeePost": adm.employeePost,
            },
          }
        );
      } else {
        console.log(`Creating new dummy admin: ${adm.email} (${adm.employeeId})`);
        await Employee.create({
          personalDetails: {
            employeeId: adm.employeeId,
            fullName: adm.fullName,
            qualification: adm.qualification,
            experience: adm.experience,
            contactNumber: adm.contactNumber,
            email: adm.email,
            password: hashedPassword,
            encryptedPassword: encryptedPassword,
            workingBranch: adm.workingBranch,
            status: adm.status,
            employeeType: adm.employeeType,
            employeePost: adm.employeePost,
            joiningDate: new Date(),
          },
        });
      }
    }

    const allAdmins = await Employee.find({
      $or: [
        { "personalDetails.employeePost": { $in: ["Admin", "Super Admin"] } },
        { "personalDetails.email": { $regex: /admin|guptaphysio9/i } },
      ],
    }).select("+personalDetails.password +personalDetails.encryptedPassword");

    console.log("\nCurrent Admins in DB:");
    for (const a of allAdmins) {
      console.log(`- [${a.personalDetails?.employeeId}] ${a.personalDetails?.fullName} (${a.personalDetails?.email}) - Post: ${a.personalDetails?.employeePost}`);
    }

    await mongoose.disconnect();
    console.log("Done!");
  } catch (err) {
    console.error("Error in seed:", err);
    process.exit(1);
  }
}

seed();

