import { useContext, useEffect, useState, useRef } from "react";
import { CompareContext } from "../Components/CompareContext.js";
import productApi from "../api/productApi";
import apiBrands from "../api/brandApi";

import {
  Loader,
  X,
  ChevronDown,
  ChevronUp,
  Star,
  Plus,
  Search as SearchIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

function Compare() {
  const { compareList, addToCompare, removeFromCompare } =
    useContext(CompareContext);

  const [productsData, setProductsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [brands, setBrands] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const searchRef = useRef(null);

  const [openGroups, setOpenGroups] = useState({
    "SO SÁNH NHANH": true,
    "Cấu hình & Bộ nhớ": false,
    "Camera & Màn hình": false,
    "Pin & Sạc": false,
    "Tiện ích": false,
    "Kết nối": false,
    "Thiết kế & Chất liệu": false,
  });

  const toggleGroup = (groupName) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
  useEffect(() => {
    const fetchCompareData = async () => {
      setLoading(true);

      try {
        const requests = compareList.map((item) => productApi.getById(item.id));

        const responses = await Promise.all(requests);

        setProductsData(responses.map((res) => res.result || res));
      } catch (error) {
        console.error("Lỗi lấy data so sánh:", error);
      } finally {
        setLoading(false);
      }
    };

    if (compareList.length > 0) {
      fetchCompareData();
    } else {
      setProductsData([]);
      setLoading(false);
    }
  }, [compareList]);

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const data = await apiBrands.getAll();

        if (data && data.result) {
          setBrands(data.result);
        }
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
      setIsSearching(true);

      try {
        const token = localStorage.getItem("authToken");

        const headers = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const url = keyword.trim()
          ? `${API_BASE_URL}/products?page=1&limit=20&keyword=${encodeURIComponent(keyword)}`
          : `${API_BASE_URL}/products?page=1&limit=20`;

        const res = await fetch(url, { headers });

        const data = await res.json();

        const products =
          data.result?.content || data.result?.data || data.result || [];

        setSearchResults(Array.isArray(products) ? products : []);

        setShowDropdown(keyword.trim());
      } catch (error) {
        console.error("Lỗi tìm kiếm:", error);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(fetchSearch, 300);

    return () => clearTimeout(timer);
  }, [keyword, API_BASE_URL]);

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

    addToCompare(formattedProduct, true);

    setIsSearchOpen(false);
    setKeyword("");
    setShowDropdown(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        <Loader className="animate-spin inline-block mr-2" />
        Đang tải thông số...
      </div>
    );
  }

  if (productsData.length === 0 && !isSearchOpen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="p-10 bg-white rounded-2xl shadow-sm text-center border border-gray-200">
          <h2 className="text-2xl font-black text-gray-900 mb-2">
            Chưa có sản phẩm
          </h2>

          <p className="text-gray-500 mb-6">
            Bạn chưa chọn sản phẩm nào để so sánh.
          </p>

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => navigate("/store")}
              className="px-6 py-2.5 bg-gray-200 text-gray-800 font-bold rounded-lg hover:bg-gray-300 transition-colors"
            >
              Về trang sản phẩm
            </button>

            <button
              onClick={() => setIsSearchOpen(true)}
              className="px-6 py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors"
            >
              Thêm sản phẩm
            </button>
          </div>
        </div>
      </div>
    );
  }

  const GROUP_ORDER = [
    "Cấu hình & Bộ nhớ",
    "Camera & Màn hình",
    "Pin & Sạc",
    "Tiện ích",
    "Kết nối",
    "Thiết kế & Chất liệu",
  ];

  const SPEC_ITEM_ORDER = [
    "Hệ điều hành",
    "Chip xử lý (CPU)",
    "Tốc độ CPU",
    "Chip đồ họa (GPU)",
    "RAM",
    "Dung lượng lưu trữ",
    "Độ phân giải camera sau",
    "Tính năng camera sau",
    "Độ phân giải camera trước",
    "Công nghệ màn hình",
    "Độ phân giải màn hình",
    "Màn hình rộng",
    "Dung lượng pin",
    "Loại pin",
    "Hỗ trợ sạc tối đa",
    "Thiết kế",
    "Chất liệu",
    "Kích thước, khối lượng",
  ];

  const globalGroups = {};

  productsData.forEach((prod) => {
    const variant = prod.variants?.[0] || {};

    const specs = variant.product_variant_specs || prod.specs || [];

    if (variant.ram) {
      specs.push({
        group_name: "Cấu hình & Bộ nhớ",
        name: "RAM",
        value_text: variant.ram,
      });
    }

    if (variant.storage) {
      specs.push({
        group_name: "Cấu hình & Bộ nhớ",
        name: "Dung lượng lưu trữ",
        value_text: variant.storage,
      });
    }

    specs.forEach((spec) => {
      const rawGroup = String(spec.group_name || "Thông số khác").trim();

      const matchedGroup =
        GROUP_ORDER.find((go) => go.toLowerCase() === rawGroup.toLowerCase()) ||
        rawGroup;

      const specName = String(spec.name || "").trim();

      if (!globalGroups[matchedGroup]) {
        globalGroups[matchedGroup] = new Set();
      }

      globalGroups[matchedGroup].add(specName);
    });
  });

  const sortedGroupNames = Object.keys(globalGroups).sort((a, b) => {
    const idxA = GROUP_ORDER.indexOf(a);
    const idxB = GROUP_ORDER.indexOf(b);

    if (idxA === -1 && idxB === -1) return 0;
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;

    return idxA - idxB;
  });

  const sortedGlobalGroups = {};

  sortedGroupNames.forEach((gName) => {
    sortedGlobalGroups[gName] = Array.from(globalGroups[gName]).sort((a, b) => {
      let idxA = SPEC_ITEM_ORDER.indexOf(a);
      let idxB = SPEC_ITEM_ORDER.indexOf(b);

      if (idxA === -1) idxA = 999;
      if (idxB === -1) idxB = 999;

      return idxA - idxB;
    });
  });

  const getQuickCompareData = (prod) => {
    const variant = prod.variants?.[0] || {};

    const specs = variant.product_variant_specs || prod.specs || [];

    const findSpec = (nameKeywords) => {
      const found = specs.find((s) =>
        nameKeywords.some((k) =>
          s.name?.toLowerCase().includes(k.toLowerCase()),
        ),
      );

      return found ? `${found.value_text} ${found.unit || ""}`.trim() : null;
    };

    const bullets = [];

    const screenTech = findSpec(["Công nghệ màn hình"]);

    const screenSize = findSpec(["Màn hình rộng", "Kích thước màn hình"]);

    if (screenTech || screenSize) {
      bullets.push(
        `Màn hình: ${[screenTech, screenSize].filter(Boolean).join(", ")}`,
      );
    }

    const cpu = findSpec(["Chip xử lý", "CPU"]);

    if (cpu) bullets.push(`Chip: ${cpu}`);

    if (variant.ram) {
      bullets.push(`RAM: ${variant.ram}`);
    }

    if (variant.storage) {
      bullets.push(`Dung lượng: ${variant.storage}`);
    }

    const camSau = findSpec(["camera sau"]);

    if (camSau) {
      bullets.push(`Camera sau: ${camSau}`);
    }

    const camTruoc = findSpec(["camera trước"]);

    if (camTruoc) {
      bullets.push(`Camera trước: ${camTruoc}`);
    }

    const battery = findSpec(["Dung lượng pin", "Pin"]);

    const charge = findSpec(["Hỗ trợ sạc", "Sạc"]);

    if (battery || charge) {
      bullets.push(`Pin: ${[battery, charge].filter(Boolean).join(", ")}`);
    }

    return bullets;
  };

  const getSpecValue = (prod, groupName, specName) => {
    const variant = prod.variants?.[0] || {};

    if (specName === "RAM" && variant.ram) {
      return variant.ram;
    }

    if (specName === "Dung lượng lưu trữ" && variant.storage) {
      return variant.storage;
    }

    const specs = variant.product_variant_specs || prod.specs || [];

    const found = specs.find((s) => {
      const matchGroup =
        (s.group_name || "Thông số khác").toLowerCase() ===
        groupName.toLowerCase();

      const matchName = (s.name || "").toLowerCase() === specName.toLowerCase();

      return matchGroup && matchName;
    });

    return found ? `${found.value_text} ${found.unit || ""}`.trim() : "-";
  };

  return (
    <>
      <main className="max-w-[1200px] mx-auto px-4 py-10 bg-white min-h-screen mb-20">
        <h1 className="text-3xl font-black mb-8 text-gray-900">
          SO SÁNH SẢN PHẨM
        </h1>

        {/* CONTENT COMPARE */}

        {productsData.length > 0 && (
          <div className="overflow-x-auto rounded-tl-xl border-l border-t border-gray-200 shadow-sm">
            {/* HEADER */}
            <div className="flex min-w-max bg-white">
              <div className="w-[250px] flex-shrink-0 border-r border-b border-gray-200 p-4 flex items-end">
                <span className="text-gray-400 text-sm font-medium italic">
                  Thông số kỹ thuật
                </span>
              </div>

              {productsData.map((prod) => (
                <div
                  key={prod.id}
                  className="flex-1 min-w-[250px] border-r border-b border-gray-200 relative p-6 flex flex-col items-center text-center bg-white group"
                >
                  <button
                    onClick={() => removeFromCompare(prod.id)}
                    className="absolute top-3 right-3 text-gray-400 hover:text-red-500 bg-gray-50 hover:bg-red-50 rounded-full p-1.5 transition-colors"
                  >
                    <X size={18} />
                  </button>

                  <div
                    onClick={() => navigate(`/product/detail/${prod.id}`)}
                    className="w-40 h-40 mb-4 flex items-center justify-center cursor-pointer"
                  >
                    <img
                      src={
                        prod.images?.[0]?.image_url ||
                        prod.thumbnailUrl ||
                        "/images/img.jpg"
                      }
                      alt={prod.name}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>

                  <h3 className="font-bold text-gray-900 text-[15px] mb-2 h-10 line-clamp-2 leading-snug">
                    {prod.name}
                  </h3>

                  <p className="text-xl font-black text-red-600 mb-4">
                    {Number(
                      prod.variants?.[0]?.price ||
                        prod.min_price ||
                        prod.price ||
                        0,
                    ).toLocaleString("vi-VN")}{" "}
                    ₫
                  </p>

                  <button
                    onClick={() => navigate(`/product/detail/${prod.id}`)}
                    className="mt-auto px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded hover:bg-blue-700 w-full transition-colors"
                  >
                    Mua ngay
                  </button>
                </div>
              ))}

              {[...Array(3 - productsData.length)].map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => setIsSearchOpen(true)}
                  className="flex-1 min-w-[250px] border-r border-b border-gray-200 bg-gray-50 flex flex-col items-center justify-center p-6 text-gray-400 cursor-pointer hover:bg-blue-50 hover:text-blue-600 transition-colors group"
                >
                  <div className="w-16 h-16 border-2 border-dashed border-gray-300 group-hover:border-blue-300 rounded-full flex items-center justify-center mb-3">
                    <Plus size={24} />
                  </div>

                  <span className="text-sm font-bold">Thêm sản phẩm</span>
                </div>
              ))}
            </div>

            {/* SO SÁNH NHANH */}
            <div className="flex flex-col">
              <button
                onClick={() => toggleGroup("SO SÁNH NHANH")}
                className="w-full bg-slate-100 flex items-center justify-between px-4 py-3 border-r border-b border-gray-200 font-bold text-gray-700 text-sm uppercase tracking-wider hover:bg-slate-200 transition-colors"
              >
                <span>SO SÁNH NHANH</span>
                {openGroups["SO SÁNH NHANH"] ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>

              {openGroups["SO SÁNH NHANH"] && (
                <div className="flex min-w-max bg-white">
                  <div className="w-[250px] flex-shrink-0 border-r border-b border-gray-200 p-4 font-semibold text-gray-600 text-sm bg-gray-50 flex items-center">
                    Tóm tắt thông số
                  </div>
                  {productsData.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex-1 min-w-[250px] border-r border-b border-gray-200 p-4 bg-white text-sm"
                    >
                      <ul className="list-disc pl-5 space-y-1 text-gray-700 font-medium">
                        {getQuickCompareData(prod).map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {[...Array(3 - productsData.length)].map((_, idx) => (
                    <div
                      key={idx}
                      className="flex-1 min-w-[250px] border-r border-b border-gray-200 bg-gray-50"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* CHI TIẾT CÁC NHÓM THÔNG SỐ */}
            {Object.keys(sortedGlobalGroups).map((groupName) => (
              <div key={groupName} className="flex flex-col">
                <button
                  onClick={() => toggleGroup(groupName)}
                  className="w-full bg-slate-100 flex items-center justify-between px-4 py-3 border-r border-b border-gray-200 font-bold text-gray-700 text-sm uppercase tracking-wider hover:bg-slate-200 transition-colors"
                >
                  <span>{groupName}</span>
                  {openGroups[groupName] ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </button>

                {openGroups[groupName] &&
                  sortedGlobalGroups[groupName].map((specName) => (
                    <div
                      key={specName}
                      className="flex min-w-max bg-white transition-colors hover:bg-slate-50"
                    >
                      <div className="w-[250px] flex-shrink-0 border-r border-b border-gray-200 p-4 font-semibold text-gray-600 text-sm bg-gray-50 flex items-center">
                        {specName}
                      </div>
                      {productsData.map((prod) => (
                        <div
                          key={prod.id}
                          className="flex-1 min-w-[250px] border-r border-b border-gray-200 p-4 bg-white text-sm text-gray-700 flex items-center font-medium"
                        >
                          {getSpecValue(prod, groupName, specName)}
                        </div>
                      ))}
                      {[...Array(3 - productsData.length)].map((_, idx) => (
                        <div
                          key={idx}
                          className="flex-1 min-w-[250px] border-r border-b border-gray-200 bg-gray-50"
                        />
                      ))}
                    </div>
                  ))}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* SEARCH MODAL */}

      {isSearchOpen && (
        <div className="fixed inset-0 bg-black/60 z-[999] flex items-start justify-center pt-[8vh] px-4">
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
                    <SearchIcon size={20} className="text-slate-400" />
                  </div>

                  <input
                    autoFocus
                    placeholder="Bạn đang tìm sản phẩm gì?"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onFocus={() => keyword.trim() && setShowDropdown(true)}
                    className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-10 pr-24 shadow-sm focus:outline-none focus:ring-4 focus:ring-slate-100 sm:rounded-[2rem] sm:py-5 sm:pl-14 sm:pr-32"
                  />

                  <div className="absolute inset-y-2 right-2 flex items-center">
                    <button
                      type="submit"
                      className="h-full rounded-xl bg-slate-900 px-3 text-[10px] font-black uppercase tracking-wider text-white sm:rounded-[1.5rem] sm:px-8 sm:text-sm sm:tracking-widest"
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
                          />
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
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded uppercase tracking-wider ml-3">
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

                {/* BRANDS */}

                <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest self-center">
                    Gợi ý:
                  </span>

                  {brands.map((brand) => (
                    <button
                      key={brand}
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

            {/* PRODUCT LIST */}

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
              ) : (
                <div className="p-16 text-center text-slate-400 font-medium text-lg">
                  Không có sản phẩm nào
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Compare;
