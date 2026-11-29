import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Upload,
  Download,
  Edit2,
  Trash2,
  Loader2,
  X,
} from "lucide-react";
import {
  getInventory,
  getInventoryVersion,
  validateInventoryUpload,
  confirmInventoryUpload,
  updateInventoryItem,
  deleteInventoryItem,
} from "../api/inventory.api";
import { formatDate } from "../utils/format";
import { useToast } from "../hooks/useToast";
import "../styles/pages.css";

const InventoryPage = () => {
  const toast = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit] = useState(25);

  // Search/Sort filter states
  const [searchBy, setSearchBy] = useState("all");
  const [sortBy, setSortBy] = useState("location");
  const [sortOrder, setSortOrder] = useState("asc");
  const [stagedValidation, setStagedValidation] = useState(null);
  const [uploadMode, setUploadMode] = useState("smart");

  // Edit / Delete states
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItemId, setDeletingItemId] = useState(null);

  const { data: versionRes } = useQuery({
    queryKey: ["inventoryVersion"],
    queryFn: getInventoryVersion,
  });
  const activeVersionMeta = versionRes?.data || {};

  const {
    data: response,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [
      "inventory",
      searchTerm,
      searchBy,
      sortBy,
      sortOrder,
      page,
      limit,
    ],
    queryFn: () =>
      getInventory({
        search: searchTerm,
        searchBy,
        sortBy,
        sortOrder,
        page,
        limit,
      }).then((res) => res.data),
    keepPreviousData: true,
  });

  const validateMutation = useMutation({
    mutationFn: validateInventoryUpload,
    onSuccess: (res) => {
      setStagedValidation(res.data);
      toast.success("File validated! Review changes before confirming upload.");
    },
    onError: (err) => {
      const details = err.errors?.length ? ` (${err.errors[0]})` : "";
      toast.error(`Validation failed: ${err.message || "Unknown error"}${details}`);
      setPendingFile(null);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: confirmInventoryUpload,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryVersion"] });
      queryClient.invalidateQueries({ queryKey: ["uploadHistory"] });
      setPendingFile(null);
      setStagedValidation(null);
      toast.success(`File "${res.data?.original_filename}" uploaded successfully!`);
    },
    onError: (err) => {
      toast.error(`Upload failed: ${err.message || "Previous inventory preserved."}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateInventoryItem({ id, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryVersion"] });
      setEditingItem(null);
      toast.success("Inventory item updated successfully!");
    },
    onError: (err) => {
      const errMsg =
        err.response?.data?.message || err.message || "Unknown error";
      toast.error(`Update failed: ${errMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteInventoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryVersion"] });
      setDeletingItemId(null);
      toast.success("Inventory item deleted successfully!");
    },
    onError: (err) => {
      const errMsg =
        err.response?.data?.message || err.message || "Unknown error";
      toast.error(`Delete failed: ${errMsg}`);
    },
  });

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPendingFile(file);
      setStagedValidation(null);
      e.target.value = null; // reset
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchTerm(searchInput);
    setPage(1); // Reset to first page on new search
  };

  const items = response?.items || [];
  const totalItems = response?.total || 0;
  const totalPages = response?.totalPages || 1;

  return (
    <div className="page-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>Parts Master &amp; Inventory</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            Active File: <strong>{activeVersionMeta.original_filename || "None"}</strong> ({activeVersionMeta.version || "v0"})
            {activeVersionMeta.source_label ? ` · ${activeVersionMeta.source_label}` : ""}
            {activeVersionMeta.imported_at ? ` · Updated ${formatDate(activeVersionMeta.imported_at)}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          {(validateMutation.isPending || confirmMutation.isPending) && (
            <span style={{ color: "var(--color-primary)" }}>Processing file...</span>
          )}
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: "none" }}
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
          />
          <button
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={validateMutation.isPending || confirmMutation.isPending}
          >
            <Upload size={18} />
            Upload Excel File
          </button>
        </div>
      </div>

      <div className="card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            justifyContent: "space-between",
            marginBottom: "1.5rem",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <form
              onSubmit={handleSearch}
              className="input-with-icon"
              style={{ width: "220px" }}
            >
              <Search size={18} className="input-icon" />
              <input
                type="text"
                className="input-field"
                placeholder="Search..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" style={{ display: "none" }}>
                Search
              </button>
            </form>

            <select
              className="input-field"
              style={{
                width: "130px",
                padding: "0.375rem 0.5rem",
                height: "38px",
                borderRadius: "6px",
              }}
              value={searchBy}
              onChange={(e) => {
                setSearchBy(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Fields</option>
              <option value="part_no">Part No</option>
              <option value="barcode">Barcode</option>
              <option value="description">Description</option>
              <option value="location">Location</option>
            </select>

            <select
              className="input-field"
              style={{
                width: "140px",
                padding: "0.375rem 0.5rem",
                height: "38px",
                borderRadius: "6px",
              }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              <option value="part_no">Sort: Part No</option>
              <option value="barcode">Sort: Barcode</option>
              <option value="description">Sort: Description</option>
              <option value="location">Sort: Location</option>
            </select>

            <select
              className="input-field"
              style={{
                width: "120px",
                padding: "0.375rem 0.5rem",
                height: "38px",
                borderRadius: "6px",
              }}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setPage(1);
              }}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
          <span
            style={{
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Showing {items.length} of {totalItems} items
          </span>
        </div>

        <div className="table-container">
          {isLoading ? (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                color: "var(--color-text-secondary)",
              }}
            >
              <Loader2
                size={24}
                className="spin"
                style={{
                  margin: "0 auto",
                  display: "block",
                  marginBottom: "1rem",
                }}
              />
              Loading inventory...
            </div>
          ) : isError ? (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                color: "var(--color-danger)",
              }}
            >
              Failed to load inventory. Please check backend connection.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Part No</th>
                  <th>Description</th>
                  <th>Location</th>
                  <th>Selling Price</th>
                  <th>In Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td style={{ fontWeight: 500 }}>{item.part_no}</td>
                    <td>{item.description}</td>
                    <td>
                      <span className="badge badge-info">{item.location}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      ₹{(item.price || 0).toFixed(2)}
                    </td>
                    <td
                      style={{
                        fontWeight: 600,
                        color:
                          (item.stock || 0) > 0
                            ? "var(--color-success)"
                            : "var(--color-danger)",
                      }}
                    >
                      {item.stock || 0}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          className="icon-btn"
                          style={{ width: "32px", height: "32px" }}
                          title="Edit"
                          onClick={() => setEditingItem(item)}
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="icon-btn"
                          style={{
                            width: "32px",
                            height: "32px",
                            color: "var(--color-danger)",
                          }}
                          title="Delete"
                          onClick={() => setDeletingItemId(item._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!isLoading && items.length === 0 && (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                color: "var(--color-text-secondary)",
              }}
            >
              No inventory found {searchTerm ? `matching "${searchTerm}"` : ""}
            </div>
          )}
        </div>

        {/* Pagination controls */}
        {!isLoading && totalPages > 1 && (
          <div
            className="pagination-controls"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "1.5rem",
              padding: "1rem 0",
              borderTop: "1px solid var(--color-border)",
            }}
          >
            <span
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Page <strong>{page}</strong> of {totalPages} (Total: {totalItems}{" "}
              items)
            </span>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="btn btn-secondary"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <button
                className="btn btn-secondary"
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Two-Step Validate & Confirm Upload File Dialog */}
      {pendingFile &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1001,
              padding: "1rem",
            }}
          >
            <div className="card page-enter" style={{ width: "460px", maxWidth: "100%", padding: "1.75rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Upload Excel File</h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => {
                    setPendingFile(null);
                    setStagedValidation(null);
                  }}
                >
                  <X size={18} />
                </button>
              </div>
              <p style={{ fontWeight: 600, marginBottom: "0.25rem" }}>{pendingFile.name}</p>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.85rem", marginBottom: "1rem" }}>
                Missing or &quot;LOCATION NOT DEFINED&quot; entries are automatically normalized to <strong>NN</strong> (No Location).
              </p>

              {!stagedValidation ? (
                <div style={{ display: "flex", gap: "1rem" }}>
                  <button className="btn btn-secondary" onClick={() => setPendingFile(null)} style={{ flex: 1 }}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => validateMutation.mutate(pendingFile)}
                    style={{ flex: 1 }}
                    disabled={validateMutation.isPending}
                  >
                    {validateMutation.isPending ? "Validating..." : "Validate File"}
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "1rem", fontSize: "0.85rem" }}>
                    <div>Added: <strong>{stagedValidation.summary.added}</strong></div>
                    <div>Changed: <strong>{stagedValidation.summary.changed}</strong></div>
                    <div>Unchanged (skipped): <strong>{stagedValidation.summary.unchanged}</strong></div>
                    <div>Missing from file: <strong>{stagedValidation.summary.removed}</strong></div>
                  </div>
                  <div style={{ marginBottom: "1rem", fontSize: "0.85rem" }}>
                    <label style={{ display: "flex", gap: "0.5rem", marginBottom: "0.35rem" }}>
                      <input type="radio" name="invMode" checked={uploadMode === "smart"} onChange={() => setUploadMode("smart")} />
                      Smart Update (Recommended)
                    </label>
                    <label style={{ display: "flex", gap: "0.5rem" }}>
                      <input type="radio" name="invMode" checked={uploadMode === "full_replace"} onChange={() => setUploadMode("full_replace")} />
                      Full Replace (remove missing parts)
                    </label>
                  </div>
                  <div style={{ display: "flex", gap: "1rem" }}>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setPendingFile(null);
                        setStagedValidation(null);
                      }}
                      style={{ flex: 1 }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => confirmMutation.mutate({ import_id: stagedValidation.import_id, mode: uploadMode })}
                      style={{ flex: 1 }}
                      disabled={confirmMutation.isPending}
                    >
                      {confirmMutation.isPending ? "Uploading..." : "Confirm & Upload"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Edit Item Modal */}
      {editingItem &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1001,
            }}
          >
            <div
              className="card page-enter"
              style={{ width: "450px", padding: "2rem" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1.5rem",
                }}
              >
                <h2 style={{ fontSize: "1.25rem", fontWeight: 600 }}>
                  Edit Inventory Item
                </h2>
                <button
                  onClick={() => setEditingItem(null)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  <X size={20} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMutation.mutate({
                    id: editingItem._id,
                    data: {
                      part_no: editingItem.part_no,
                      barcode: editingItem.barcode,
                      location: editingItem.location,
                      description: editingItem.description,
                      price: editingItem.price,
                      stock: editingItem.stock,
                    },
                  });
                }}
              >
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      marginBottom: "0.5rem",
                    }}
                  >
                    Part No
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={editingItem.part_no}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        part_no: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      marginBottom: "0.5rem",
                    }}
                  >
                    Barcode
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={editingItem.barcode}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        barcode: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      marginBottom: "0.5rem",
                    }}
                  >
                    Location
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={editingItem.location}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        location: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "1rem",
                    marginBottom: "1rem",
                  }}
                >
                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.875rem",
                        fontWeight: 500,
                        marginBottom: "0.5rem",
                      }}
                    >
                      Selling Price (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      className="input-field"
                      value={editingItem.price || 0}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          price: parseFloat(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.875rem",
                        fontWeight: 500,
                        marginBottom: "0.5rem",
                      }}
                    >
                      In Stock
                    </label>
                    <input
                      type="number"
                      className="input-field"
                      value={editingItem.stock || 0}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          stock: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: "1.5rem" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      marginBottom: "0.5rem",
                    }}
                  >
                    Description
                  </label>
                  <textarea
                    className="input-field"
                    value={editingItem.description}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description: e.target.value,
                      })
                    }
                    style={{
                      minHeight: "80px",
                      padding: "0.5rem",
                      resize: "vertical",
                    }}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "1rem",
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingItem(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Delete Item Confirmation Dialog */}
      {deletingItemId &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1001,
            }}
          >
            <div
              className="card page-enter"
              style={{ width: "400px", padding: "2rem", textAlign: "center" }}
            >
              <div
                style={{ color: "var(--color-danger)", marginBottom: "1rem" }}
              >
                <Trash2 size={48} style={{ margin: "0 auto" }} />
              </div>
              <h2 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
                Delete Inventory Item
              </h2>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  fontSize: "0.875rem",
                  marginBottom: "1.5rem",
                }}
              >
                Are you sure you want to delete this inventory item? This action
                is permanent and will trigger a global database version
                increment.
              </p>
              <div
                style={{
                  display: "flex",
                  gap: "1rem",
                  justifyContent: "center",
                }}
              >
                <button
                  className="btn btn-secondary"
                  onClick={() => setDeletingItemId(null)}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => deleteMutation.mutate(deletingItemId)}
                  style={{
                    flex: 1,
                    backgroundColor: "var(--color-danger)",
                    color: "white",
                  }}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default InventoryPage;
