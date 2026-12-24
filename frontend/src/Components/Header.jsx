import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import {
  User as UserIcon,
  LogOut,
  ShoppingCart as CartIcon,
  ChevronDown,
  Package,
  Search,
  Menu,
  X,
} from "lucide-react";
import cartApi from "../api/cartApi";

const navItems = [
  { label: "Cửa hàng", to: "/store" },
  { label: "Mac", to: "/Category?keyword=mac" },
  { label: "iPad", to: "/Category?keyword=ipad" },
  { label: "iPhone", to: "/Category?keyword=iphone" },
  { label: "Samsung", to: "/Category?keyword=samsung" },
  { label: "Watch", to: "/Category?keyword=watch" },
  { label: "AirPods", to: "/Category?keyword=airpod" },
];

function Header() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const [cartCount, setCartCount] = useState(0);

  const searchRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const checkLoginStatus = () => {
    const token = localStorage.getItem("authToken");

    setIsLoggedIn(!!token);

    if (token) {
      const storedUserInfo = localStorage.getItem("userInfo");

      if (storedUserInfo) {
        setUserInfo(JSON.parse(storedUserInfo));
      }
    } else {
      setUserInfo(null);
    }
  };

  const fetchCartCount = async () => {
    try {
      const token = localStorage.getItem("authToken");

      if (!token) {
        setCartCount(0);
        return;
      }

      const data = await cartApi.getCart();

      const result = data?.result;

      const items = result?.cartItemResponses || result?.items || [];

      const total =
        result?.totalItems ??
        items.reduce(
          (sum, item) => sum + Number(item.quantity ?? item.qty ?? 0),
          0,
        );

      setCartCount(Number(total) || 0);
    } catch {
      setCartCount(0);
    }
  };

  useEffect(() => {
    checkLoginStatus();
    fetchCartCount();
  }, [location]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onCartUpdated = () => fetchCartCount();

    window.addEventListener("cartUpdated", onCartUpdated);
    window.addEventListener("cartRemoteUpdated", onCartUpdated);

    window.addEventListener("storage", onCartUpdated);

    return () => {
      window.removeEventListener("cartUpdated", onCartUpdated);
      window.removeEventListener("cartRemoteUpdated", onCartUpdated);

      window.removeEventListener("storage", onCartUpdated);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    const intervalId = setInterval(() => {
      cartApi.getCart().catch(() => {});
    }, 3000);

    return () => clearInterval(intervalId);
  }, [isLoggedIn]);

  useEffect(() => {
    const fetchSearch = async () => {
      if (!searchValue.trim()) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsSearching(true);
      setShowDropdown(true);

      try {
        const token = localStorage.getItem("authToken");

        const headers = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch(
          `${API_BASE_URL}/products?page=1&limit=8&keyword=${encodeURIComponent(
            searchValue,
          )}`,
          { headers },
        );

        const data = await res.json();

        const products =
          data.result?.content || data.result?.data || data.result || [];

        setSearchResults(Array.isArray(products) ? products : []);
      } catch (err) {
        console.error("Lỗi tìm kiếm:", err);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(fetchSearch, 300);

    return () => clearTimeout(timer);
  }, [searchValue, API_BASE_URL]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearchSubmit();
    }
  };

  const handleSearchSubmit = () => {
    const keyword = searchValue.trim();

    if (!keyword) return;

    setShowDropdown(false);
    setMobileMenuOpen(false);

    navigate(`/Category?keyword=${encodeURIComponent(keyword)}`);
  };

  const handleSelectProduct = (product) => {
    setSearchValue(product.name);

    setShowDropdown(false);

    navigate(`/Category?keyword=${encodeURIComponent(product.name)}`);
  };

  const handleLogout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.log("Logout API lỗi:", err);
    }

    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("userInfo");
    window.dispatchEvent(new Event("authChanged"));

    setIsLoggedIn(false);
    setUserInfo(null);
    setShowUserMenu(false);

    navigate("/signin");
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "bg-[#121212] shadow-2xl border-b border-gray-800"
          : "bg-[#121212]/95 backdrop-blur-md border-b border-gray-900"
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-xl font-black tracking-tighter text-white">
            TechZone
          </span>
        </Link>

        <nav className="hidden items-center gap-2 xl:flex">
          {navItems.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => {
                const currentKeyword =
                  new URLSearchParams(location.search).get("keyword") || "";

                const targetKeyword =
                  new URL(to, window.location.origin).searchParams.get(
                    "keyword",
                  ) || "";

                const isQueryActive =
                  location.pathname === "/Category" &&
                  currentKeyword === targetKeyword;

                const active = isActive || isQueryActive;

                return `relative px-4 py-1 text-sm transition-all duration-300 ${
                  active
                    ? "text-white font-bold"
                    : "text-gray-400 hover:text-white"
                }`;
              }}
            >
              {({ isActive }) => {
                const currentKeyword =
                  new URLSearchParams(location.search).get("keyword") || "";

                const targetKeyword =
                  new URL(to, window.location.origin).searchParams.get(
                    "keyword",
                  ) || "";

                const active =
                  isActive ||
                  (location.pathname === "/Category" &&
                    currentKeyword === targetKeyword);

                return (
                  <>
                    {label}

                    {active && (
                      <span className="absolute bottom-[-18px] left-0 right-0 h-[2px] bg-blue-500 rounded-full animate-in fade-in zoom-in duration-300"></span>
                    )}
                  </>
                );
              }}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          {/* SEARCH */}
          <div className="relative hidden xl:block" ref={searchRef}>
            <div className="flex items-center bg-[#1c1c1e] border border-gray-800 rounded-full px-3 py-1.5 gap-2 hover:border-gray-600 transition">
              <Search className="h-4 w-4 text-gray-400" />

              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => searchValue.trim() && setShowDropdown(true)}
                onKeyDown={handleKeyDown}
                placeholder="Tìm kiếm sản phẩm..."
                className="bg-transparent outline-none text-sm text-white placeholder-gray-500 w-44"
              />

              {searchValue && (
                <button
                  onClick={handleSearchSubmit}
                  className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 rounded-full hover:bg-blue-500 transition"
                >
                  Tìm
                </button>
              )}
            </div>

            {/* dropdown */}
            {showDropdown && (
              <div className="absolute top-[calc(100%+10px)] left-0 w-[380px] bg-[#1c1c1e] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden z-50">
                {isSearching ? (
                  <div className="px-5 py-4 text-sm text-gray-400">
                    Đang tìm kiếm...
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((product) => {
                    const price =
                      product.variants?.[0]?.price ||
                      product.min_price ||
                      product.price ||
                      0;

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-[#2c2c2e] transition-colors border-b border-gray-800 last:border-0 text-left"
                      >
                        <div className="flex-1 overflow-hidden">
                          <h4 className="text-sm font-bold text-white truncate">
                            {product.name}
                          </h4>

                          <p className="text-red-500 font-black text-sm mt-1">
                            {Number(price).toLocaleString("vi-VN")} ₫
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-5 py-4 text-sm text-gray-400">
                    Không tìm thấy sản phẩm
                  </div>
                )}
              </div>
            )}
          </div>

          {/* USER AREA */}
          {isLoggedIn ? (
            <>
              <Link to="/shopping-cart" className="relative p-2 group">
                <CartIcon className="h-5 w-5 text-gray-400 group-hover:text-white transition-colors" />

                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white ring-2 ring-[#121212]">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 rounded-full bg-[#1c1c1e] px-3 py-1.5 border border-gray-800 hover:border-gray-600 transition-all"
                >
                  <UserIcon className="h-4 w-4 text-gray-300" />

                  <ChevronDown
                    className={`h-3 w-3 text-gray-500 transition-transform ${
                      showUserMenu ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-3 w-56 rounded-xl bg-[#1c1c1e] border border-gray-800 p-2 shadow-2xl animate-in slide-in-from-top-2 duration-200">
                    <div className="px-3 py-2 border-b border-gray-800 mb-1">
                      <p className="text-xs text-gray-500 uppercase font-bold tracking-widest">
                        Tài khoản
                      </p>

                      <p className="text-sm font-medium text-white truncate">
                        {userInfo?.username || "Thành viên"}
                      </p>
                    </div>

                    <Link
                      to="/profile"
                      className="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-[#2c2c2e] rounded-lg transition-colors"
                    >
                      <UserIcon className="h-4 w-4" />
                      Hồ sơ cá nhân
                    </Link>

                    <Link
                      to="/orders"
                      className="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-[#2c2c2e] rounded-lg transition-colors"
                    >
                      <Package className="h-4 w-4" />
                      Lịch sử đặt hàng
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors border-t border-gray-800 mt-1"
                    >
                      <LogOut className="h-4 w-4" />
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              to="/signin"
              className="whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-gray-200 sm:px-5 sm:text-sm"
            >
              Đăng nhập
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 text-gray-200 hover:bg-gray-800 xl:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {mobileMenuOpen && (
        <div className="border-t border-gray-800 bg-[#121212] px-3 pb-4 pt-3 sm:px-6 xl:hidden">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleSearchSubmit();
            }}
            className="mb-3 flex items-center gap-2 rounded-xl border border-gray-700 bg-[#1c1c1e] p-2"
          >
            <Search className="ml-1 h-4 w-4 shrink-0 text-gray-400" />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Tìm kiếm sản phẩm..."
              aria-label="Tìm kiếm sản phẩm"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-white outline-none placeholder:text-gray-500"
            />
            <button
              type="submit"
              disabled={!searchValue.trim()}
              className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Tìm
            </button>
          </form>
          <nav aria-label="Danh mục sản phẩm" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {navItems.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white"
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Header;
