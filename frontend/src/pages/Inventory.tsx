import { Edit, Plus, Search, History, PackageOpen } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { apiRequest } from "../lib/api";

interface InventoryRecord {
  id: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  storageLocation: string | null;
  notes: string | null;
}

interface AuditTransaction {
  id: string;
  user: string;
  date: string;
  quantity: number;
  action: string;
  remarks: string | null;
}

export function Inventory() {
  const [records, setRecords] = useState<InventoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [lowStock, setLowStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create/Edit Item State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [itemCategory, setItemCategory] = useState("Grocery");
  const [unit, setUnit] = useState("kg");
  const [currentStock, setCurrentStock] = useState("");
  const [minimumStock, setMinimumStock] = useState("");
  const [storageLocation, setStorageLocation] = useState("");
  const [notes, setNotes] = useState("");

  // Stock In State
  const [stockInOpen, setStockInOpen] = useState(false);
  const [stockInId, setStockInId] = useState("");
  const [stockInName, setStockInName] = useState("");
  const [adjustmentQuantity, setAdjustmentQuantity] = useState("");
  const [adjustmentRemarks, setAdjustmentRemarks] = useState("");

  // Audit Logs State
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditItemName, setAuditItemName] = useState("");
  const [auditLogs, setAuditLogs] = useState<AuditTransaction[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  async function loadInventory() {
    setLoading(true);
    try {
      const data = await apiRequest(
        `/api/inventory?search=${search}&category=${category}&lowStock=${lowStock}&page=${page}&limit=10`
      );
      setRecords(data.data);
      setTotal(data.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load inventory stock");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, [search, category, lowStock, page]);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setName("");
    setItemCategory("Grocery");
    setUnit("kg");
    setCurrentStock("");
    setMinimumStock("");
    setStorageLocation("");
    setNotes("");
  }

  async function handleSaveItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      name,
      category: itemCategory,
      unit,
      currentStock: isEdit ? undefined : Number(currentStock || 0),
      minimumStock: Number(minimumStock || 0),
      storageLocation: storageLocation || null,
      notes: notes || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/inventory/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Inventory item updated successfully");
      } else {
        await apiRequest("/api/inventory", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New inventory item created successfully");
      }
      setDialogOpen(false);
      resetForm();
      loadInventory();
    } catch (err: any) {
      setError(err.message || "Error saving inventory item details");
    }
  }

  function handleEditClick(item: InventoryRecord) {
    setIsEdit(true);
    setEditId(item.id);
    setName(item.name);
    setItemCategory(item.category);
    setUnit(item.unit);
    setMinimumStock(String(item.minimumStock));
    setStorageLocation(item.storageLocation || "");
    setNotes(item.notes || "");
    setDialogOpen(true);
  }

  function handleStockInClick(item: InventoryRecord) {
    setStockInId(item.id);
    setStockInName(item.name);
    setAdjustmentQuantity("");
    setAdjustmentRemarks("");
    setStockInOpen(true);
  }

  async function handleStockInSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/api/inventory/${stockInId}/stock-in`, {
        method: "POST",
        body: JSON.stringify({
          quantity: Number(adjustmentQuantity),
          remarks: adjustmentRemarks,
        }),
      });

      setSuccess(`Adjusted stock of ${stockInName} successfully!`);
      setStockInOpen(false);
      loadInventory();
    } catch (err: any) {
      setError(err.message || "Error adjusting stock");
    }
  }

  async function handleViewAudit(item: InventoryRecord) {
    setAuditItemName(item.name);
    setAuditLogs([]);
    setLoadingAudit(true);
    setAuditOpen(true);

    try {
      const data = await apiRequest<AuditTransaction[]>(`/api/inventory/${item.id}/transactions`);
      setAuditLogs(data);
    } catch (err: any) {
      setError(err.message || "Failed to load audit transaction logs");
    } finally {
      setLoadingAudit(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        description="Maintain rational stock levels, storage rooms, low-stock warnings, and manual stock updates."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Create Item</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Stock Settings" : "Create New Inventory Item"}>
              <form onSubmit={handleSaveItem} className="space-y-4">
                <Field label="Item Name">
                  <Input value={name} onChange={(e) => setName(e.target.value)} required disabled={isEdit} placeholder="e.g. Rice, Paracetamol, Blankets" />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Category">
                    <NativeSelect value={itemCategory} onChange={(e) => setItemCategory(e.target.value)}>
                      <option>Grocery</option>
                      <option>Furniture</option>
                      <option>Medicine</option>
                      <option>Stationery</option>
                      <option>Clothes</option>
                      <option>Kitchen Items</option>
                      <option>Other</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Unit">
                    <NativeSelect value={unit} onChange={(e) => setUnit(e.target.value)}>
                      <option value="kg">kg</option>
                      <option value="litre">litre</option>
                      <option value="pcs">pcs</option>
                      <option value="packets">packets</option>
                      <option value="strips">strips</option>
                    </NativeSelect>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {!isEdit && (
                    <Field label="Initial Stock Level">
                      <Input type="number" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} placeholder="0" />
                    </Field>
                  )}
                  <Field label="Minimum Threshold (Low Stock Limit)">
                    <Input type="number" value={minimumStock} onChange={(e) => setMinimumStock(e.target.value)} placeholder="e.g. 50" required />
                  </Field>
                </div>
                <Field label="Storage Location / Room">
                  <Input value={storageLocation} onChange={(e) => setStorageLocation(e.target.value)} placeholder="e.g. Kitchen Store A, Dorm Room B" />
                </Field>
                <Field label="Stock Notes / Remarks">
                  <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Storage precautions or supplier data" />
                </Field>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Stock Settings</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">{success}</div>}

      <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            className="pl-9 bg-white"
            placeholder="Search items by name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="w-56">
          <NativeSelect value={category} onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}>
            <option>All Categories</option>
            <option>Grocery</option>
            <option>Furniture</option>
            <option>Medicine</option>
            <option>Stationery</option>
            <option>Clothes</option>
            <option>Kitchen Items</option>
            <option>Other</option>
          </NativeSelect>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => {
              setLowStock(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 text-aashray focus:ring-aashray/20 rounded border-slate-300"
          />
          Show Low Stock Warnings Only
        </label>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading inventory lists...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No items match your filter criteria.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Item Name</Th>
                      <Th>Category</Th>
                      <Th>Current Stock</Th>
                      <Th>Min stock</Th>
                      <Th>Storage Location</Th>
                      <Th>Status</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((item) => {
                      const isLow = item.currentStock <= item.minimumStock;
                      const isCritical = item.currentStock <= item.minimumStock * 0.5;

                      return (
                        <tr key={item.id}>
                          <Td className="font-semibold text-slate-900">{item.name}</Td>
                          <Td>
                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                              {item.category}
                            </span>
                          </Td>
                          <Td className="font-bold text-slate-800">
                            {item.currentStock} {item.unit}
                          </Td>
                          <Td className="text-slate-500">
                            {item.minimumStock} {item.unit}
                          </Td>
                          <Td>{item.storageLocation || "-"}</Td>
                          <Td>
                            <Badge variant={isCritical ? "critical" : isLow ? "low" : "normal"}>
                              {isCritical ? "Critical" : isLow ? "Low Stock" : "Normal"}
                            </Badge>
                          </Td>
                          <Td>
                            <div className="flex gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-2 text-xs"
                                onClick={() => handleStockInClick(item)}
                              >
                                <PackageOpen className="h-3.5 w-3.5 mr-1" /> Stock In
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleViewAudit(item)}>
                                <History className="h-4 w-4 text-slate-500" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleEditClick(item)}>
                                <Edit className="h-4 w-4 text-slate-500" />
                              </Button>
                            </div>
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrap>
              <div className="p-4 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm text-slate-500">Total {total} items</span>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                    Prev
                  </Button>
                  <span className="px-3 py-1 text-sm bg-slate-50 border rounded-md font-medium">
                    Page {page} of {Math.ceil(total / 10) || 1}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / 10)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Manual Stock In Dialog */}
      <Dialog open={stockInOpen} onOpenChange={setStockInOpen}>
        <DialogContent title={`Manual Stock In: ${stockInName}`}>
          <form onSubmit={handleStockInSubmit} className="space-y-4">
            <Field label="Adjust Added Quantity">
              <Input
                type="number"
                required
                value={adjustmentQuantity}
                onChange={(e) => setAdjustmentQuantity(e.target.value)}
                placeholder="e.g. 50"
              />
            </Field>
            <Field label="Audit Remarks">
              <Input
                required
                value={adjustmentRemarks}
                onChange={(e) => setAdjustmentRemarks(e.target.value)}
                placeholder="e.g. Restocking shelf, bought from market"
              />
            </Field>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setStockInOpen(false)}>Cancel</Button>
              <Button type="submit">Complete Stock Adjustment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Audit History Dialog */}
      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent title={`Audit Trail: ${auditItemName}`}>
          {loadingAudit ? (
            <div className="text-center py-6 text-slate-500">Loading audit history...</div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-6 text-slate-500">No transaction logs recorded.</div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto space-y-3">
              {auditLogs.map((log) => {
                const date = new Date(log.date).toLocaleDateString();
                const time = new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const isOut = log.quantity < 0;

                return (
                  <div key={log.id} className="border border-slate-100 p-3.5 rounded-lg bg-slate-50/50 flex justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {log.action}
                      </p>
                      <p className="text-xs text-slate-500">
                        Logged by: {log.user} | {date} {time}
                      </p>
                      {log.remarks && (
                        <p className="text-xs text-slate-600 bg-white p-2 border border-slate-100 rounded mt-1 italic">
                          {log.remarks}
                        </p>
                      )}
                    </div>
                    <div className="text-right self-center">
                      <span className={`text-base font-bold ${isOut ? "text-rose-600" : "text-emerald-600"}`}>
                        {isOut ? "" : "+"}{log.quantity}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <Button onClick={() => setAuditOpen(false)}>Close Log</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
