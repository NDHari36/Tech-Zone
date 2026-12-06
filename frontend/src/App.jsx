import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./ProtectedRoute";
import { CompareProvider } from "./Components/CompareContext.jsx";
import CompareBar from "./Components/CompareBar";
import ScrollToTop from "./Components/ScrollToTop";
import Header from "./Components/Header";

const Home = lazy(() => import("./Pages/Home"));
const Landing = lazy(() => import("./Pages/Landing"));
const SignIn = lazy(() => import("./Pages/Signin"));
const SignUp = lazy(() => import("./Pages/Signup"));
const ShoppingCart = lazy(() => import("./Pages/ShoppingCart"));
const Catogory = lazy(() => import("./Pages/Category"));
const Profile = lazy(() => import("./Pages/Profile"));
const Details = lazy(() => import("./Pages/Details"));
const Payment = lazy(() => import("./Pages/Payment"));
const Orders = lazy(() => import("./Pages/Orders"));
const OrderDetail = lazy(() => import("./Pages/OrderDetail"));
const Compare = lazy(() => import("./Pages/Compare"));
const Admin = lazy(() => import("./Components/admin/Admin"));
const StaffPortal = lazy(() => import("./Components/StaffPortal"));
const Dashboard = lazy(() => import("./Components/admin/Dashboard"));
const ProductManager = lazy(() => import("./Components/admin/ProductManager"));
const UserManager = lazy(() => import("./Components/admin/UserManager"));
const OrderManager = lazy(() => import("./Components/admin/OrderManager"));
const StockReceipts = lazy(() => import("./Components/admin/StockReceipts"));
const StaffProductPermissions = lazy(
  () => import("./Components/admin/StaffProductPermissions"),
);
const StaffProductCatalog = lazy(
  () => import("./Components/admin/StaffProductCatalog"),
);
const ReviewManager = lazy(() => import("./Components/admin/ReviewManager"));
const Operations = lazy(() => import("./Components/admin/Operations"));

function AppContent() {
  const VITE_SOCKET_URL = import.meta.env.VITE_SOCKET_URL;
  const socketRef = useRef(null);
  const authTokenRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const socket = io(VITE_SOCKET_URL, {
      auth: (callback) =>
        callback({ token: localStorage.getItem("authToken") }),
      reconnection: true,
    });

    socketRef.current = socket;
    authTokenRef.current = localStorage.getItem("authToken");

    const handleForceLogout = () => {
      localStorage.removeItem("authToken");
      localStorage.removeItem("userInfo");
      window.dispatchEvent(new Event("authChanged"));
      navigate("/signin", { replace: true });
      alert("Tài khoản của bạn đã bị khóa.");
    };
    const handleInventoryUpdated = () => {
      window.dispatchEvent(new Event("inventoryUpdated"));
    };
    const handleCartUpdated = () => {
      window.dispatchEvent(new Event("cartRemoteUpdated"));
    };
    const syncSocketAuth = () => {
      const token = localStorage.getItem("authToken");
      if (token === authTokenRef.current) return;

      authTokenRef.current = token;
      socket.disconnect();
      socket.connect();
    };

    socket.on("force_logout", handleForceLogout);
    socket.on("inventory_updated", handleInventoryUpdated);
    socket.on("cart_updated", handleCartUpdated);
    window.addEventListener("authChanged", syncSocketAuth);
    window.addEventListener("storage", syncSocketAuth);

    return () => {
      socket.off("force_logout", handleForceLogout);
      socket.off("inventory_updated", handleInventoryUpdated);
      socket.off("cart_updated", handleCartUpdated);
      window.removeEventListener("authChanged", syncSocketAuth);
      window.removeEventListener("storage", syncSocketAuth);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [VITE_SOCKET_URL, navigate]);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (token === authTokenRef.current) return;

    authTokenRef.current = token;
    socketRef.current?.disconnect();
    socketRef.current?.connect();
  }, [location.pathname]);

  return (
    <>
      <ScrollToTop />
      <Header />

      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
            Đang tải trang...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/store" element={<Home />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/Category" element={<Catogory />} />
          <Route path="/product/detail/:id" element={<Details />} />
          <Route path="/compare" element={<Compare />} />
          <Route
            path="/Shopping-Cart"
            element={
              <ProtectedRoute>
                <ShoppingCart />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pay"
            element={
              <ProtectedRoute>
                <Payment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowAdminOnly>
                <Admin />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="products" element={<ProductManager />} />
            <Route path="users" element={<UserManager />} />
            <Route path="receipts" element={<StockReceipts />} />
            <Route
              path="staff-permissions"
              element={<StaffProductPermissions />}
            />
            <Route path="orders" element={<OrderManager />} />
            <Route path="reviews" element={<ReviewManager />} />
            <Route path="operations" element={<Operations />} />
            <Route
              path="*"
              element={<Navigate to="/admin/dashboard" replace />}
            />
          </Route>
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoleIds={[3]}>
                <StaffPortal />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="receipts" replace />} />
            <Route path="receipts" element={<StockReceipts />} />
            <Route path="products" element={<StaffProductCatalog />} />
            <Route path="orders" element={<OrderManager />} />
            <Route path="reviews" element={<ReviewManager />} />
            <Route
              path="*"
              element={<Navigate to="/staff/receipts" replace />}
            />
          </Route>
        </Routes>
      </Suspense>

      <CompareBar />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2600,
          style: { borderRadius: "12px", fontWeight: 700 },
        }}
      />
    </>
  );
}

function App() {
  return (
    <CompareProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </CompareProvider>
  );
}

export default App;
