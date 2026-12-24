import {
  ClipboardList,
  LogOut,
  MessageSquare,
  Package,
  ShoppingCart,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";

const StaffPortal = () => {
  const navigate = useNavigate();
  const navItems = [
    {
      path: "/staff/receipts",
      label: "Phiếu nhập kho",
      icon: <ClipboardList size={20} />,
    },
    {
      path: "/staff/products",
      label: "Sản phẩm",
      icon: <Package size={20} />,
    },
    {
      path: "/staff/orders",
      label: "Quản lý đơn hàng",
      icon: <ShoppingCart size={20} />,
    },
    {
      path: "/staff/reviews",
      label: "Quản lý đánh giá",
      icon: <MessageSquare size={20} />,
    },
  ];

  const logout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userInfo");
    localStorage.removeItem("authEvent");
    window.dispatchEvent(new Event("authChanged"));
    navigate("/signin", { replace: true });
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-gray-50 lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <aside className="z-10 flex w-full shrink-0 flex-col border-b border-gray-200 bg-white shadow-sm lg:h-[calc(100vh-4rem)] lg:w-72 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 border-b border-gray-100 p-4 sm:p-6">
          <div className="rounded-xl bg-gray-900 p-2.5 text-white shadow-md">
            <LayoutDashboard size={24} />
          </div>
          <span className="text-2xl font-black uppercase tracking-tight text-gray-900">
            TechZone
          </span>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 lg:block lg:flex-1 lg:space-y-3 lg:overflow-y-auto lg:p-5">
          <div className="hidden px-3 text-xs font-bold uppercase tracking-wider text-gray-400 lg:mb-4 lg:block">
            Khu vực nhân viên
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex w-max shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition-all duration-200 lg:w-full lg:gap-4 lg:rounded-2xl lg:p-4 lg:text-base ${
                  isActive
                    ? "bg-gray-900 text-white shadow-lg lg:translate-x-1"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:hover:translate-x-1"
                }`
              }
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="whitespace-nowrap">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-100 p-3 sm:p-5">
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-red-100 p-3 font-bold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 lg:rounded-2xl lg:p-4"
          >
            <LogOut size={20} />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="relative min-w-0 flex-1 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default StaffPortal;
