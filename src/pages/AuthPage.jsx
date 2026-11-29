import { useState } from "react";
import AuthModal from "../Component/AuthModal";
import { useNavigate } from "react-router-dom";
import { isAccountant } from "../utils/roleCheck";

const AuthPage = ({setRole}) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md">
        <AuthModal
          onClose={() => {}}
          onAuthSuccess={() => {
            let employee = null;
            try {
              employee = JSON.parse(localStorage.getItem("loginEmployeeData"));
            } catch {
              employee = null;
            }
            if (isAccountant(employee)) {
              navigate("/Accountsection");
            } else {
              navigate("/");
            }
          }}
          setRole={setRole}
        />
      </div>
    </div>
  );
};

export default AuthPage;
