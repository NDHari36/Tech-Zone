// ProtectedRoute.jsx
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children, allowAdminOnly, allowedRoleIds }) => {
  const token = localStorage.getItem("authToken");
  const user = JSON.parse(localStorage.getItem("userInfo") || "{}");

  if (!token) {
    return <Navigate to="/signin" replace />;
  }

  const allowedRoles = allowAdminOnly ? [1] : allowedRoleIds;
  if (
    allowedRoles &&
    !allowedRoles.includes(Number(user.role_id))
  ) {
    const roleId = Number(user.role_id);
    return (
      <Navigate
        to={roleId === 1 ? "/admin" : roleId === 3 ? "/staff" : "/"}
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;
