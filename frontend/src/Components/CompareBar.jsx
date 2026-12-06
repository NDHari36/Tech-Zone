import { useContext, useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { CompareContext } from "./CompareContext.js";
import { X, Plus, Search as SearchIcon, Loader } from "lucide-react";
import apiBrands from "../api/brandApi.js";

export default function CompareBar() {
  const {
    compareList,
    addToCompare,
    removeFromCompare,
    clearCompare,
    showBar,
    markAsCompared,
  } = useContext(CompareContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [brands, setBrands] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const searchRef = useRef(null);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const data = await apiBrands.getAll();
        if (data.result) setBrands(data.result);
      } catch (err) {
        console.error("Lỗi lấy danh sách hãng:", err);
      }
    };
    fetchBrands();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchSearch = async () => {
      if (!keyword.trim()) {
        const fetchDefault = async () => {
          try {
            const first = compareList?.[0];

            const fallbackKeyword =
              first?.category?.name || first?.brand?.name || first?.name || "";

            const token = localStorage.getItem("authToken");
            const headers = { "Content-Type": "application/json" };
            if (token) headers.Authorization = `Bearer ${token}`;

            const res = await fetch(
              `${API_BASE_URL}/products?page=1&limit=20&keyword=${encodeURIComponent(
                fallbackKeyword,
              )}`,
              { headers },
            );

            const data = await res.json();
            const products =
              data.result?.content || data.result?.data || data.result || [];

            setSearchResults(Array.isArray(products) ? products : []);
            setShowDropdown(true);
          } catch (err) {
            console.error("Lỗi load default products:", err);
            setSearchResults([]);
          }
        };

        fetchDefault();
        return;
      }
      setIsSearching(true);
      setShowDropdown(true);
      try {
        const token = localStorage.getItem("authToken");
        const headers = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(
          `${API_BASE_URL}/products?page=1&limit=20&keyword=${encodeURIComponent(keyword)}`,
          { headers },
        );
        const data = await res.json();

        const products =
          data.result?.content || data.result?.data || data.result || [];
        setSearchResults(Array.isArray(products) ? products : []);
      } catch (error) {
        console.error("Lỗi tìm kiếm:", error);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(fetchSearch, 300);
    return () => clearTimeout(timer);
  }, [keyword, compareList, API_BASE_URL]);
  useEffect(() => {
    setIsSearchOpen(false);
  }, [location.pathname]);

  if (
    !showBar ||
    !compareList ||
    compareList.length === 0 ||
    !location.pathname.includes("/product/detail")
  ) {
    return null;
  }

  const slots = [0, 1, 2];

  const handleAddProduct = (product) => {
    const formattedProduct = {
      ...product,
      image:
        product.thumbnailUrl ||
        product.images?.[0]?.image_url ||
        product.image_url ||
        product.image ||
        "/images/img.jpg",
      price:
        product.variants?.[0]?.price || product.min_price || product.price || 0,
    };
    addToCompare(formattedProduct);
    setIsSearchOpen(false);
    setKeyword("");
    setShowDropdown(false);
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-[900] flex justify-center border-t border-gray-300 bg-white py-2 shadow-[0_-5px_20px_rgba(0,0,0,0.15)] animate-slideUp sm:py-4">
        <div className="flex w-full max-w-5xl items-center px-2 sm:px-4">
          <div className="flex min-w-0 flex-1 items-stretch justify-between border-r border-gray-200 pr-2 sm:pr-6">
            {slots.map((index) => {
              const product = compareList[index];
              return (
                <div
                  key={index}
                  className="relative flex min-w-0 flex-1 flex-col items-center justify-center px-1 sm:px-2"
                >
                  {product ? (
                    <>
                      <button
                        onClick={() => removeFromCompare(product.id)}
                        aria-label={`Xóa ${product.name} khỏi danh sách so sánh`}
                        className="absolute right-0 top-0 font-bold text-gray-400 transition-colors hover:text-red-500 sm:right-4"
                      >
                        <X size={18} />
                      </button>
                      <img
                        src={product.image}
                        alt=""
                        className="mb-1 h-8 max-w-full object-contain sm:mb-2 sm:h-12"
                      />
                      <p className="line-clamp-2 px-1 text-center text-[10px] font-medium text-gray-700 sm:px-2 sm:text-[13px]">
                        {product.name}
                      </p>
                    </>
                  ) : (
                    <div
                      onClick={() => setIsSearchOpen(true)}
                      className="flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:text-blue-600 transition-colors"
                    >
                      <div className="mb-1 flex h-8 w-8 items-center justify-center rounded border border-dashed border-gray-300 sm:mb-2 sm:h-12 sm:w-12">
                        <Plus size={20} className="text-gray-300 sm:h-6 sm:w-6" />
                      </div>
                      <span className="text-center text-[10px] sm:text-[13px]">Thêm sản phẩm</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex w-28 shrink-0 flex-col items-center justify-center pl-2 sm:w-56 sm:pl-6">
            <button
              onClick={() => {
                markAsCompared();
                localStorage.setItem("hasCompared", "true");
                navigate("/compare");
              }}
              disabled={compareList.length < 2}
              className={`mb-1 w-full rounded py-2 text-[10px] font-bold transition-colors sm:mb-2 sm:py-2.5 sm:text-[15px] ${
                compareList.length >= 2
                  ? "bg-[#288ad6] text-white hover:bg-blue-600 shadow-sm"
                  : "bg-gray-300 text-white cursor-not-allowed"
              }`}
            >
              So sánh ngay
            </button>
            <button
              onClick={clearCompare}
              className="text-center text-[10px] text-[#288ad6] hover:text-blue-700 sm:text-[14px]"
            >
              Xóa tất cả sản phẩm
            </button>
          </div>
        </div>
      </div>

      {isSearchOpen && (
        <div className="fixed inset-0 bg-black/60 z-[999] flex items-start justify-center pt-[8vh] px-4 font-sans">
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:rounded-[2.5rem]">
            <div className="relative border-b border-slate-100 p-4 pb-5 sm:p-8 sm:pb-6">
              <button
                onClick={() => setIsSearchOpen(false)}
                aria-label="Đóng tìm kiếm"
                className="absolute right-3 top-3 rounded-full bg-slate-50 p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 sm:right-6 sm:top-6"
              >
                <X size={24} />
              </button>

              <h3 className="mb-5 pr-8 text-center text-lg font-black uppercase tracking-tight text-slate-900 sm:mb-8 sm:pr-0 sm:text-2xl">
                Tìm sản phẩm so sánh
              </h3>

              <form
                onSubmit={(e) => e.preventDefault()}
                className="w-full max-w-2xl mx-auto"
                ref={searchRef}
              >
                <div className="relative group">
                  <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center sm:left-5">
                    <SearchIcon
                      size={20}
                      className="text-slate-400 group-focus-within:text-slate-900 transition-colors"
                    />
                  </div>

                  <input
                    autoFocus
                    aria-label="Từ khóa"
                    placeholder="Bạn đang tìm sản phẩm gì?"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onFocus={() => keyword.trim() && setShowDropdown(true)}
                    className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-10 pr-24 font-medium text-slate-800 shadow-sm transition-all placeholder:text-slate-400 focus:border-slate-300 focus:outline-none focus:ring-4 focus:ring-slate-100 sm:rounded-[2rem] sm:py-5 sm:pl-14 sm:pr-32"
                  />

                  <div className="absolute inset-y-2 right-2 flex items-center">
                    <button
                      type="submit"
                      className="h-full rounded-xl bg-slate-900 px-3 text-[10px] font-black uppercase tracking-wider text-white shadow-lg shadow-slate-200 transition-all hover:bg-blue-600 active:scale-95 sm:rounded-[1.5rem] sm:px-8 sm:text-sm sm:tracking-widest"
                    >
                      Tìm kiếm
                    </button>
                  </div>

                  {showDropdown && (
                    <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white rounded-2xl shadow-xl border border-slate-100 z-50 max-h-64 overflow-y-auto py-2">
                      {isSearching ? (
                        <div className="px-6 py-4 text-sm text-slate-500 flex items-center gap-2">
                          <Loader
                            size={16}
                            className="animate-spin text-slate-400"
                          />{" "}
                          Đang tìm kiếm...
                        </div>
                      ) : searchResults.length > 0 ? (
                        searchResults.map((prod) => {
                          const isAdded = compareList.find(
                            (item) => item.id === prod.id,
                          );
                          return (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => !isAdded && handleAddProduct(prod)}
                              className={`w-full text-left px-6 py-3 text-[15px] font-semibold transition-colors flex items-center justify-between border-b border-slate-50 last:border-0 ${
                                isAdded
                                  ? "text-slate-400 bg-slate-50 cursor-not-allowed"
                                  : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                              }`}
                            >
                              <span className="truncate">{prod.name}</span>
                              {isAdded && (
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded uppercase tracking-wider whitespace-nowrap ml-3">
                                  Đã chọn
                                </span>
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <div className="px-6 py-4 text-sm text-slate-500">
                          Không tìm thấy sản phẩm "{keyword}"
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
                  {brands.map((brand) => (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() => {
                        setKeyword(brand.name);
                        setShowDropdown(true);
                      }}
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-blue-600 transition-colors"
                    >
                      {brand.name}
                    </button>
                  ))}
                </div>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-8">
              {isSearching ? (
                <div className="flex flex-col items-center justify-center p-10 gap-3">
                  <Loader className="animate-spin text-slate-400" size={36} />
                  <span className="text-slate-500 font-medium">
                    Đang tìm kiếm...
                  </span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {searchResults.map((prod) => {
                    const isAdded = compareList.find(
                      (item) => item.id === prod.id,
                    );
                    const prodImage =
                      prod.thumbnailUrl ||
                      prod.images?.[0]?.image_url ||
                      prod.image_url ||
                      prod.image ||
                      "/images/img.jpg";
                    const prodPrice =
                      prod.variants?.[0]?.price ||
                      prod.min_price ||
                      prod.price ||
                      0;

                    return (
                      <div
                        key={prod.id}
                        onClick={() => !isAdded && handleAddProduct(prod)}
                        className={`flex items-center gap-3 rounded-2xl border bg-white p-3 transition-all sm:gap-5 sm:rounded-3xl sm:p-5 ${
                          isAdded
                            ? "opacity-50 cursor-not-allowed border-slate-200 shadow-none"
                            : "border-white shadow-sm hover:border-slate-300 hover:shadow-md cursor-pointer group"
                        }`}
                      >
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-50 bg-white p-2 sm:h-20 sm:w-20 sm:rounded-2xl">
                          <img
                            src={prodImage}
                            alt={prod.name}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-900 line-clamp-2 leading-tight mb-1">
                            {prod.name}
                          </h4>
                          <p className="text-red-600 font-black text-[15px]">
                            {Number(prodPrice).toLocaleString("vi-VN")} ₫
                          </p>
                        </div>
                        {isAdded ? (
                          <span className="text-[10px] font-black text-slate-400 border-2 border-slate-200 px-3 py-1.5 rounded-lg uppercase tracking-wider">
                            Đã chọn
                          </span>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all shadow-sm">
                            <Plus size={20} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : keyword ? (
                <div className="p-16 text-center text-slate-500 font-medium text-lg">
                  Không tìm thấy sản phẩm "{keyword}"
                </div>
              ) : (
                <div className="p-16 text-center text-slate-400 font-medium text-lg">
                  Bạn có thể tìm kiếm theo tên máy hoặc chọn gợi ý bên trên.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
