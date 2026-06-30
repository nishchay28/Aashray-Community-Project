import { ClipboardMinus, CalendarDays } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";

interface InventoryOption {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
}

interface StockOutRecord {
  id: string;
  date: string;
  inventoryId: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  purpose: string;
  approvedBy: string;
  remarks: string;
  user: string;
}

export function StockOut() {
  const [items, setItems] = useState<InventoryOption[]>([]);
  const [records, setRecords] = useState<StockOutRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form states
  const [inventoryId, setInventoryId] = useState("");
  const [date, setDate] = useState(localDateInputValue);
  const [quantity, setQuantity] = useState("");
  const [purpose, setPurpose] = useState("");
  const [approvedBy, setApprovedBy] = useState("");
  const [remarks, setRemarks] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      // Load inventory options
      const inventoryData = await apiRequest("/api/inventory?limit=100");
      setItems(inventoryData.data);
      if (inventoryData.data.length > 0) {
        setInventoryId(inventoryData.data[0].id);
      }

      // Load stock out history
      const historyData = await apiRequest(`/api/stock-out?page=${page}&limit=10`);
      setRecords(historyData.data);
      setTotal(historyData.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load stock-out logs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [page]);

  // Find the unit of the selected item
  const selectedItem = items.find((item) => item.id === inventoryId);
  const unit = selectedItem?.unit || "kg";
  const availableStock = selectedItem ? selectedItem.currentStock : 0;

  async function saveIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const reqQty = Number(quantity);

    if (reqQty <= 0) {
      setError("Ration quantity must be greater than 0.");
      return;
    }

    if (reqQty > availableStock) {
      setError(`Cannot issue stock. Requested quantity (${reqQty} ${unit}) exceeds available stock (${availableStock} ${unit}).`);
      return;
    }

    const payload = {
      inventoryId,
      quantity: reqQty,
      date,
      purpose,
      approvedBy,
      remarks: remarks || null,
    };

    try {
      await apiRequest("/api/stock-out", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess(`Successfully issued ${reqQty} ${unit} of ${selectedItem?.name}!`);
      // Reset form
      setQuantity("");
      setPurpose("");
      setApprovedBy("");
      setRemarks("");
      loadData();
    } catch (err: any) {
      setError(err.message || "Error creating stock-out transaction");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ration Issue / Stock Out"
        description="Deduct stock levels for kitchen needs, educational material issues, and audit transaction records."
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">{success}</div>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardMinus className="h-5 w-5 text-aashray" /> Issue Ration Voucher
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveIssue} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <Field label="Inventory Item">
                <NativeSelect value={inventoryId} onChange={(e) => setInventoryId(e.target.value)}>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Available: {item.currentStock} {item.unit})
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              <Field label="Voucher Date">
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </Field>

              <Field label="Ration Quantity">
                <Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" required />
              </Field>

              <Field label="Unit (Auto)">
                <Input value={unit} disabled className="bg-slate-50 font-semibold" />
              </Field>

              <Field label="Voucher Purpose">
                <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Kitchen lunch ration, Medical Room" required />
              </Field>

              <Field label="Approved By">
                <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} placeholder="e.g. Administrator" required />
              </Field>
            </div>

            <Field label="Remarks / Observations">
              <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Feeding 30 children, doctor prescription" />
            </Field>

            <div className="flex justify-end">
              <Button type="submit">Sign & Complete Issue</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-aashray" /> Ration Issue Audit History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading issue logs...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No stock-out events recorded.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Item Name</Th>
                      <Th>Category</Th>
                      <Th>Quantity Issued</Th>
                      <Th>Purpose</Th>
                      <Th>Approved By</Th>
                      <Th>Logged By</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((row) => (
                      <tr key={row.id}>
                        <Td className="font-semibold text-slate-900">{row.date}</Td>
                        <Td className="font-semibold text-slate-900">{row.itemName}</Td>
                        <Td>
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                            {row.category}
                          </span>
                        </Td>
                        <Td className="font-bold text-rose-600">
                          -{row.quantity} {row.unit}
                        </Td>
                        <Td>{row.purpose}</Td>
                        <Td>{row.approvedBy}</Td>
                        <Td className="text-slate-500">{row.user}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
              <div className="p-4 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm text-slate-500">Total {total} issues</span>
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
    </div>
  );
}
