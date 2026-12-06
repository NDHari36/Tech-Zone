import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ClipboardList, Plus, RefreshCw, X } from "lucide-react";
import stockReceiptApi from "../../api/stockReceiptApi";
import userApi from "../../api/userApi";
import brandApi from "../../api/brandApi";
import categoryApi from "../../api/categoryApi";

const emptyLine = (kind = "existing") => ({
  kind,
  variant_id: "",
  product_id: "",
  product: {
    name: "",
    brand_id: "",
    category_id: "",
    description: "",
  },
  variant: {
    sku: "",
    price: "",
    ram: "",
    storage: "",
    color: "",
    specifications: [],
  },
  quantity: 1,
  import_price: "",
});

const formatCurrency = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")} ₫`;

const formatVariant = (variant) =>
  [
    variant.product_name,
    variant.ram,
    variant.storage,
    variant.color,
    `SKU ${variant.sku}`,
  ]
    .filter(Boolean)
    .join(" · ");

const statusLabel = {
  pending: "Chờ nhập kho",
  completed: "Đã nhập kho",
  cancelled: "Đã hủy",
};

const VariantFields = ({ line, index, updateLinePart }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <input
      value={line.variant.sku}
      onChange={(event) =>
        updateLinePart(index, "variant", "sku", event.target.value)
      }
      maxLength={100}
      required
      className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
      placeholder="Mã SKU"
    />
    <input
      type="number"
      min="0"
      step="0.01"
      value={line.variant.price}
      onChange={(event) =>
        updateLinePart(index, "variant", "price", event.target.value)
      }
      required
      className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
      placeholder="Giá bán"
    />
    <input
      value={line.variant.ram}
      onChange={(event) =>
        updateLinePart(index, "variant", "ram", event.target.value)
      }
      maxLength={50}
      className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
      placeholder="RAM"
    />
    <input
      value={line.variant.storage}
      onChange={(event) =>
        updateLinePart(index, "variant", "storage", event.target.value)
      }
      maxLength={50}
      className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
      placeholder="Dung lượng"
    />
    <input
      value={line.variant.color}
      onChange={(event) =>
        updateLinePart(index, "variant", "color", event.target.value)
      }
      maxLength={50}
      className="rounded-lg border border-gray-300 bg-white p-2 text-sm sm:col-span-2"
      placeholder="Màu sắc"
    />
    <p className="text-xs text-gray-500 sm:col-span-2">
      Nhân viên được giao có thể bổ sung thông số kỹ thuật trước khi hoàn tất
      phiếu.
    </p>
  </div>
);

const StockReceipts = () => {
  const currentUser = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const isAdmin = Number(currentUser.role_id) === 1;
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [selectedReceiptId, setSelectedReceiptId] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [editableItems, setEditableItems] = useState([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lines, setLines] = useState([emptyLine()]);
  const [note, setNote] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadReceipts = useCallback(async () => {
    const response = await stockReceiptApi.getAll();
    const nextReceipts = response.result || [];
    setReceipts(nextReceipts);
    setError("");
    return nextReceipts;
  }, []);

  const handleReload = async () => {
    setLoading(true);
    try {
      const [productResponse] = await Promise.all([
        stockReceiptApi.getProducts(),
        loadReceipts(),
      ]);
      setProducts(productResponse.result || []);
      if (selectedReceiptId) {
        const detailResponse = await stockReceiptApi.getById(
          selectedReceiptId,
        );
        setSelectedReceipt(detailResponse.result);
      }
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Không thể tải lại dữ liệu phiếu.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const requests = [
          stockReceiptApi.getProducts(),
          stockReceiptApi.getAll(),
        ];
        if (isAdmin) {
          requests.push(
            userApi.getAll(),
            brandApi.getAll(),
            categoryApi.getAll(),
          );
        }
        const [
          productResponse,
          receiptResponse,
          userResponse,
          brandResponse,
          categoryResponse,
        ] = await Promise.all(requests);
        if (!active) return;
        const nextReceipts = receiptResponse.result || [];
        const activeEmployees = isAdmin
          ? (userResponse.result?.content ||
              userResponse.result ||
              userResponse.data ||
              []
            ).filter(
              (user) =>
                Number(user.role_id) === 3 && Number(user.is_active) === 1,
            )
          : [];
        setProducts(productResponse.result || []);
        const rawBrands =
          brandResponse?.result || brandResponse?.data || brandResponse || [];
        setBrands(
          isAdmin
          ? rawBrands.map((brand, index) =>
              typeof brand === "string"
                ? { id: index + 1, name: brand }
                : brand,
            )
          : [],
        );
        setCategories(categoryResponse?.result || []);
        setEmployees(activeEmployees);
        setAssignedTo((current) => current || String(activeEmployees[0]?.id || ""));
        setReceipts(nextReceipts);
        setSelectedReceiptId((current) =>
          current || String(nextReceipts[0]?.id || ""),
        );
        setError("");
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Không thể tải dữ liệu phiếu nhập.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    setEditableItems(
      (selectedReceipt?.items || []).map((item) => ({
        ...item,
        specifications: item.specifications || [],
      })),
    );
    setHasUnsavedChanges(false);
  }, [selectedReceipt]);

  useEffect(() => {
    let active = true;
    if (!selectedReceiptId) {
      setSelectedReceipt(null);
      return () => {
        active = false;
      };
    }

    stockReceiptApi
      .getById(selectedReceiptId)
      .then((response) => {
        if (active) setSelectedReceipt(response.result);
      })
      .catch((requestError) => {
        if (active) {
          setSelectedReceipt(null);
          toast.error(
            requestError.response?.data?.message ||
              "Không thể tải chi tiết phiếu nhập.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [selectedReceiptId]);

  const productOptions = [
    ...new Map(
      products.map((product) => [
        Number(product.product_id),
        {
          id: Number(product.product_id),
          name: product.product_name,
          brand_id: Number(product.brand_id),
          brand_name: product.brand_name,
          category_id: Number(product.category_id),
          category_name: product.category_name,
        },
      ]),
    ).values(),
  ];

  const updateLine = (index, key, value) => {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [key]: value } : line,
      ),
    );
  };

  const updateLinePart = (index, part, key, value) => {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index
          ? { ...line, [part]: { ...line[part], [key]: value } }
          : line,
      ),
    );
  };

  const changeLineKind = (index, kind) => {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index
          ? {
              ...emptyLine(kind),
              quantity: line.quantity,
              import_price: line.import_price,
            }
          : line,
      ),
    );
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await stockReceiptApi.create({
        note,
        assigned_to: Number(assignedTo),
        items: lines.map((line) => {
          const item = {
            kind: line.kind,
            quantity: Number(line.quantity),
            import_price: Number(line.import_price),
          };
          if (line.kind === "existing") {
            return { ...item, variant_id: Number(line.variant_id) };
          }
          const variant = {
            ...line.variant,
            price: Number(line.variant.price),
          };
          return line.kind === "new_variant"
            ? {
                ...item,
                product_id: Number(line.product_id),
                variant,
              }
            : {
                ...item,
                product: {
                  ...line.product,
                  brand_id: Number(line.product.brand_id),
                  category_id: Number(line.product.category_id),
                },
                variant,
              };
        }),
      });
      setLines([emptyLine()]);
      setNote("");
      setSelectedReceiptId(String(response.result.id));
      toast.success(`Đã tạo phiếu ${response.result.code}`);
      try {
        const [productResponse] = await Promise.all([
              stockReceiptApi.getProducts(),
              loadReceipts(),
        ]);
        setProducts(productResponse.result || []);
      } catch (refreshError) {
        setError(
              refreshError.response?.data?.message ||
                "Phiếu đã tạo nhưng không thể tải lại danh sách.",
        );
        toast.error("Phiếu đã tạo nhưng cần tải lại danh sách.");
      }
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể tạo phiếu nhập kho.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updateReceiptItem = (itemId, key, value) => {
    setEditableItems((current) =>
      current.map((item) =>
        item.id === itemId ? { ...item, [key]: value } : item,
      ),
    );
    setHasUnsavedChanges(true);
  };

  const updateSpecification = (itemId, index, key, value) => {
    setEditableItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              specifications: item.specifications.map((specification, specIndex) =>
                specIndex === index
                  ? { ...specification, [key]: value }
                  : specification,
              ),
            }
          : item,
      ),
    );
    setHasUnsavedChanges(true);
  };

  const addSpecification = (itemId) => {
    setEditableItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              specifications: [
                ...item.specifications,
                {
                  group_name: "Thông số chung",
                  name: "",
                  value_text: "",
                  unit: "",
                  is_filterable: false,
                },
              ],
            }
          : item,
      ),
    );
    setHasUnsavedChanges(true);
  };

  const removeSpecification = (itemId, index) => {
    setEditableItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              specifications: item.specifications.filter(
                (_, specIndex) => specIndex !== index,
              ),
            }
          : item,
      ),
    );
    setHasUnsavedChanges(true);
  };

  const handleSaveReceipt = async () => {
    if (!selectedReceipt) return;
    setSaving(true);
    try {
      await stockReceiptApi.update(selectedReceipt.id, {
        items: editableItems.map((item) => ({
          id: item.id,
          quantity: Number(item.quantity),
          specifications: item.specifications,
        })),
      });
      await loadReceipts();
      const response = await stockReceiptApi.getById(selectedReceipt.id);
      setSelectedReceipt(response.result);
      setHasUnsavedChanges(false);
      toast.success("Đã lưu số lượng và thông số, có thể hoàn tất phiếu.");
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể lưu thay đổi phiếu nhập.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (action) => {
    if (!selectedReceipt) return;
    const isComplete = action === "complete";
    const confirmation = isComplete
      ? "Hoàn tất phiếu sẽ cộng số lượng vào tồn kho. Bạn có chắc chắn?"
      : "Hủy phiếu nhập đang chờ?";
    if (!window.confirm(confirmation)) return;

    setSaving(true);
    try {
      await stockReceiptApi[action](selectedReceipt.id);
      await loadReceipts();
      const detailResponse = await stockReceiptApi.getById(selectedReceipt.id);
      setSelectedReceipt(detailResponse.result);
      toast.success(
        isComplete
          ? "Đã cập nhật tồn kho theo phiếu nhập."
          : "Đã hủy phiếu nhập.",
      );
      if (isComplete) {
        const productResponse = await stockReceiptApi.getProducts();
        setProducts(productResponse.result || []);
      }
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể cập nhật trạng thái phiếu.",
      );
    } finally {
      setSaving(false);
    }
  };

  const receiptError = error ? (
    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {error}
    </div>
  ) : null;

  return (
    <div className="min-h-full bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-black text-gray-900">
              <ClipboardList className="text-blue-700" />
              Phiếu nhập kho
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {isAdmin
                ? "Tạo phiếu và giao cho nhân viên. Không giới hạn sản phẩm theo quyền sửa."
                : "Cập nhật số lượng và thông số trên phiếu được giao."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReload}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700 hover:bg-gray-100"
          >
            <RefreshCw size={17} /> Tải lại
          </button>
        </div>

        {receiptError}

        {isAdmin && employees.length === 0 && !loading && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Cần có ít nhất một nhân viên đang hoạt động trước khi tạo phiếu.
          </div>
        )}
        {isAdmin &&
          products.length === 0 &&
          !loading &&
          !error && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Chưa có SKU hiện hữu. Bạn vẫn có thể thêm sản phẩm mới vào phiếu.
            </div>
          )}

        <div
          className={`grid gap-6 ${
            isAdmin
              ? "xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]"
              : "grid-cols-1"
          }`}
        >
          {isAdmin && (
            <form
              onSubmit={handleCreate}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                Tạo phiếu và giao nhân viên
              </h2>
              <label className="mb-4 block text-sm font-semibold text-gray-700">
                Giao cho nhân viên
                <select
                  value={assignedTo}
                  onChange={(event) => setAssignedTo(event.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-3 font-normal"
                >
                  <option value="">Chọn nhân viên</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.full_name || employee.username} —{" "}
                      {employee.email}
                    </option>
                  ))}
                </select>
              </label>
              <div className="space-y-3">
                {lines.map((line, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
                  >
                    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_100px_140px_40px]">
                      <select
                        value={line.kind}
                        onChange={(event) =>
                          changeLineKind(index, event.target.value)
                        }
                        className="min-w-0 rounded-lg border border-gray-300 bg-white p-2 text-sm"
                      >
                        <option value="existing">SKU hiện có</option>
                        <option value="new_variant">Thêm SKU cho sản phẩm</option>
                        <option value="new_product">Tạo sản phẩm mới</option>
                      </select>
                      <input
                        aria-label="Số lượng nhập"
                        type="number"
                        min="1"
                        step="1"
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(index, "quantity", event.target.value)
                        }
                        required
                        className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Số lượng"
                      />
                      <input
                        aria-label="Giá nhập"
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.import_price}
                        onChange={(event) =>
                          updateLine(index, "import_price", event.target.value)
                        }
                        required
                        className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Giá nhập"
                      />
                      <button
                        type="button"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((current) =>
                            current.filter(
                              (_, lineIndex) => lineIndex !== index,
                            ),
                          )
                        }
                        aria-label="Xóa dòng sản phẩm"
                        className="flex items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {line.kind === "existing" && (
                      <select
                        value={line.variant_id}
                        onChange={(event) =>
                          updateLine(index, "variant_id", event.target.value)
                        }
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
                      >
                        <option value="">Chọn sản phẩm / SKU</option>
                        {products.map((product) => (
                          <option
                            key={product.variant_id}
                            value={product.variant_id}
                          >
                            {formatVariant(product)} — tồn {product.stock}
                          </option>
                        ))}
                      </select>
                    )}

                    {line.kind === "new_variant" && (
                      <div className="space-y-3">
                        <select
                          value={line.product_id}
                          onChange={(event) =>
                            updateLine(index, "product_id", event.target.value)
                          }
                          required
                          className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
                        >
                          <option value="">Chọn sản phẩm</option>
                          {productOptions.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name}
                            </option>
                          ))}
                        </select>
                        <VariantFields
                          line={line}
                          index={index}
                          updateLinePart={updateLinePart}
                        />
                      </div>
                    )}

                    {line.kind === "new_product" && (
                      <div className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            value={line.product.name}
                            onChange={(event) =>
                              updateLinePart(
                                index,
                                "product",
                                "name",
                                event.target.value,
                              )
                            }
                            maxLength={200}
                            required
                            className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
                            placeholder="Tên sản phẩm"
                          />
                          <select
                            value={line.product.brand_id}
                            onChange={(event) =>
                              updateLinePart(
                                index,
                                "product",
                                "brand_id",
                                event.target.value,
                              )
                            }
                            required
                            className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
                          >
                            <option value="">Chọn thương hiệu</option>
                            {brands.map((brand) => (
                              <option key={brand.id} value={brand.id}>
                                {brand.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={line.product.category_id}
                            onChange={(event) =>
                              updateLinePart(
                                index,
                                "product",
                                "category_id",
                                event.target.value,
                              )
                            }
                            required
                            className="rounded-lg border border-gray-300 bg-white p-2 text-sm"
                          >
                            <option value="">Chọn danh mục</option>
                            {categories.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          value={line.product.description}
                          onChange={(event) =>
                            updateLinePart(
                              index,
                              "product",
                              "description",
                              event.target.value,
                            )
                          }
                          maxLength={10000}
                          rows={2}
                          className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
                          placeholder="Mô tả sản phẩm"
                        />
                        <VariantFields
                          line={line}
                          index={index}
                          updateLinePart={updateLinePart}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setLines((current) => [...current, emptyLine()])}
                className="mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-50"
              >
                <Plus size={16} /> Thêm sản phẩm
              </button>
              <label className="mt-4 block text-sm font-semibold text-gray-700">
                Ghi chú
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={5000}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 font-normal"
                  placeholder="Thông tin lô hàng, nhà cung cấp..."
                />
              </label>
              <button
                type="submit"
                disabled={
                  saving ||
                  loading ||
                  employees.length === 0 ||
                  !assignedTo
                }
                className="mt-4 w-full rounded-xl bg-gray-900 px-4 py-3 font-bold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Tạo phiếu chờ nhập kho"}
              </button>
            </form>
          )}

          <section className="space-y-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-bold text-gray-900">
                Lịch sử phiếu nhập
              </h2>
              {loading ? (
                <p className="text-sm text-gray-500">Đang tải...</p>
              ) : receipts.length === 0 ? (
                <p className="text-sm text-gray-500">Chưa có phiếu nhập.</p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {receipts.map((receipt) => (
                    <button
                      type="button"
                      key={receipt.id}
                      onClick={() => setSelectedReceiptId(String(receipt.id))}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        String(receipt.id) === selectedReceiptId
                          ? "border-blue-400 bg-blue-50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <strong className="text-sm text-gray-900">
                          {receipt.code}
                        </strong>
                        <span className="text-xs font-bold text-gray-600">
                          {statusLabel[receipt.status] || receipt.status}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-gray-500">
                        {receipt.item_count} phiên bản · {receipt.total_quantity} sản phẩm
                        {receipt.created_by_name
                          ? ` · ${receipt.created_by_name}`
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedReceipt && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      {selectedReceipt.code}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {statusLabel[selectedReceipt.status] ||
                        selectedReceipt.status}
                      {selectedReceipt.created_by_name
                        ? ` · ${selectedReceipt.created_by_name}`
                        : ""}
                      {selectedReceipt.assigned_to_name
                        ? ` → ${selectedReceipt.assigned_to_name}`
                        : ""}
                    </p>
                  </div>
                  {selectedReceipt.status === "pending" && isAdmin && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleStatusChange("cancel")}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Hủy phiếu
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleStatusChange("complete")}
                        className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Hoàn tất phiếu
                      </button>
                    </div>
                  )}
                </div>
                {!isAdmin && selectedReceipt.status === "pending" && (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
                      Kiểm tra và lưu số lượng thực nhận cùng thông số sản phẩm.
                      Sau khi lưu xác nhận, bạn mới có thể hoàn tất phiếu.
                    </div>
                    {editableItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-gray-200 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-gray-900">
                              {formatVariant(item)}
                            </p>
                            <p className="text-sm text-gray-500">
                              Giá nhập: {formatCurrency(item.import_price)}
                            </p>
                          </div>
                          <label className="text-sm font-semibold text-gray-700">
                            Số lượng thực nhận
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(event) =>
                                updateReceiptItem(
                                  item.id,
                                  "quantity",
                                  event.target.value,
                                )
                              }
                              className="mt-1 block w-36 rounded-lg border border-gray-300 p-2"
                            />
                          </label>
                        </div>

                        <div className="mt-4">
                          <h3 className="mb-2 font-semibold text-gray-800">
                            Thông số sản phẩm
                          </h3>
                          <div className="space-y-2">
                            {item.specifications.map((specification, index) => (
                              <div
                                key={`${item.id}-spec-${index}`}
                                className="grid gap-2 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_1fr_1.5fr_100px_40px]"
                              >
                                <input
                                  aria-label="Nhóm thông số"
                                  value={specification.group_name}
                                  onChange={(event) =>
                                    updateSpecification(
                                      item.id,
                                      index,
                                      "group_name",
                                      event.target.value,
                                    )
                                  }
                                  maxLength={120}
                                  className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                                  placeholder="Nhóm"
                                />
                                <input
                                  aria-label="Tên thông số"
                                  value={specification.name}
                                  onChange={(event) =>
                                    updateSpecification(
                                      item.id,
                                      index,
                                      "name",
                                      event.target.value,
                                    )
                                  }
                                  maxLength={120}
                                  className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                                  placeholder="Tên thông số"
                                />
                                <input
                                  aria-label="Giá trị thông số"
                                  value={specification.value_text}
                                  onChange={(event) =>
                                    updateSpecification(
                                      item.id,
                                      index,
                                      "value_text",
                                      event.target.value,
                                    )
                                  }
                                  maxLength={255}
                                  className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                                  placeholder="Giá trị"
                                />
                                <input
                                  aria-label="Đơn vị thông số"
                                  value={specification.unit || ""}
                                  onChange={(event) =>
                                    updateSpecification(
                                      item.id,
                                      index,
                                      "unit",
                                      event.target.value,
                                    )
                                  }
                                  maxLength={50}
                                  className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                                  placeholder="Đơn vị"
                                />
                                <button
                                  type="button"
                                  aria-label="Xóa thông số"
                                  onClick={() =>
                                    removeSpecification(item.id, index)
                                  }
                                  className="flex items-center justify-center rounded text-red-600 hover:bg-red-100"
                                >
                                  <X size={18} />
                                </button>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => addSpecification(item.id)}
                            className="mt-2 text-sm font-semibold text-blue-700 hover:underline"
                          >
                            + Thêm thông số
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveReceipt}
                        className="rounded-lg bg-blue-700 px-4 py-2 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        Lưu số lượng và thông số
                      </button>
                      <button
                        type="button"
                        disabled={
                          saving ||
                          hasUnsavedChanges ||
                          Number(selectedReceipt.verified_by) !==
                            Number(currentUser.id)
                        }
                        onClick={() => handleStatusChange("complete")}
                        className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Hoàn tất nhập kho
                      </button>
                    </div>
                  </div>
                )}
                {(isAdmin || selectedReceipt.status !== "pending") && (
                  <div className="mt-4 divide-y divide-gray-100">
                    {(selectedReceipt.items || []).map((item) => (
                      <div key={item.id} className="py-3 text-sm">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {formatVariant(item)}
                            </p>
                            <p className="text-gray-500">
                              {item.quantity} × {formatCurrency(item.import_price)}
                            </p>
                          </div>
                          <strong className="whitespace-nowrap text-gray-800">
                            {formatCurrency(item.quantity * item.import_price)}
                          </strong>
                        </div>
                        {item.specifications?.length > 0 && (
                          <ul className="mt-2 grid gap-x-4 gap-y-1 text-xs text-gray-600 sm:grid-cols-2">
                            {item.specifications.map((specification, index) => (
                              <li key={`${item.id}-spec-${index}`}>
                                {specification.name}: {specification.value_text}
                                {specification.unit
                                  ? ` ${specification.unit}`
                                  : ""}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {selectedReceipt.note && (
                  <p className="mt-2 border-t border-gray-100 pt-3 text-sm text-gray-600">
                    Ghi chú: {selectedReceipt.note}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default StockReceipts;
