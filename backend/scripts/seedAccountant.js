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

    const accountantUser = {
      employeeId: "MR-ACC-0001",
      fullName: "Accountant",
      qualification: "B.Com / M.Com",
      experience: 5,
      contactNumber: "9876543210",
      email: "accountant.movementrehab@gmail.com",
      password: "Movement@2015",
      workingBranch: "Movement Rehab",
      status: "Active",
      employeeType: "Full Time",
      employeePost: "Accountant",
    };

    const existing = await Employee.findOne({
      $or: [
        { "personalDetails.email": accountantUser.email },
        { "personalDetails.employeeId": accountantUser.employeeId },
      ],
    });

    const hashedPassword = await bcrypt.hash(accountantUser.password, 10);
    const encryptedPassword = encryptPassword(accountantUser.password);

    if (existing) {
      console.log(`Updating existing Accountant: ${accountantUser.email}`);
      await Employee.updateOne(
        { _id: existing._id },
        {
          $set: {
            "personalDetails.fullName": accountantUser.fullName,
            "personalDetails.qualification": accountantUser.qualification,
            "personalDetails.experience": accountantUser.experience,
            "personalDetails.contactNumber": accountantUser.contactNumber,
            "personalDetails.email": accountantUser.email,
            "personalDetails.password": hashedPassword,
            "personalDetails.encryptedPassword": encryptedPassword,
            "personalDetails.workingBranch": accountantUser.workingBranch,
            "personalDetails.status": accountantUser.status,
            "personalDetails.employeeType": accountantUser.employeeType,
            "personalDetails.employeePost": accountantUser.employeePost,
          },
        }
      );
    } else {
      console.log(`Creating new Accountant: ${accountantUser.email}`);
      await Employee.create({
        personalDetails: {
          employeeId: accountantUser.employeeId,
          fullName: accountantUser.fullName,
          qualification: accountantUser.qualification,
          experience: accountantUser.experience,
          contactNumber: accountantUser.contactNumber,
          email: accountantUser.email,
          password: hashedPassword,
          encryptedPassword: encryptedPassword,
          workingBranch: accountantUser.workingBranch,
          status: accountantUser.status,
          employeeType: accountantUser.employeeType,
          employeePost: accountantUser.employeePost,
          joiningDate: new Date(),
        },
      });
    }

    const acc = await Employee.findOne({
      "personalDetails.email": accountantUser.email,
    }).select("+personalDetails.password +personalDetails.encryptedPassword");

    console.log("Accountant in DB:", {
      id: acc._id,
      email: acc.personalDetails.email,
      post: acc.personalDetails.employeePost,
      fullName: acc.personalDetails.fullName,
    });

    await mongoose.disconnect();
    console.log("Done!");
  } catch (err) {
    console.error("Error seeding accountant:", err);
    process.exit(1);
  }
}

seed();
