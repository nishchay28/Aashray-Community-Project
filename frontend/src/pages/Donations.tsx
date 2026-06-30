import { Plus, ReceiptText, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";
import { formatCurrency } from "./Dashboard";

interface DonorOption {
  id: string;
  name: string;
  panCard: string | null;
}

interface DonationRecord {
  id: string;
  receipt: string;
  donorId: string;
  donor: {
    name: string;
  };
  date: string;
  type: string;
  amount: number;
}

export function Donations() {
  const [donors, setDonors] = useState<DonorOption[]>([]);
  const [records, setRecords] = useState<DonationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form states
  const [donorId, setDonorId] = useState("");
  const [date, setDate] = useState(localDateInputValue);
  const [type, setType] = useState("Cash");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [panCard, setPanCard] = useState("");
  const [items, setItems] = useState<{ itemName: string; quantity: string; unit: string }[]>([
    { itemName: "", quantity: "", unit: "kg" },
  ]);

  async function loadData() {
    setLoading(true);
    try {
      // Load donors for dropdown
      const donorsData = await apiRequest("/api/donors?limit=100");
      setDonors(donorsData.data);
      if (donorsData.data.length > 0) {
        setDonorId(donorsData.data[0].id);
      }

      // Load donations history
      const donationsData = await apiRequest(`/api/donations?page=${page}&limit=10`);
      setRecords(donationsData.data);
      setTotal(donationsData.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load donations history");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [page]);

  // Set default PAN from selected donor if they have one
  useEffect(() => {
    const selected = donors.find((d) => d.id === donorId);
    if (selected && selected.panCard) {
      setPanCard(selected.panCard);
    } else {
      setPanCard("");
    }
  }, [donorId, donors]);

  function handleAddItemRow() {
    setItems([...items, { itemName: "", quantity: "", unit: "kg" }]);
  }

  function handleRemoveItemRow(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function handleItemChange(index: number, field: string, value: string) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  async function saveDonation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const donationAmount = Number(amount);

    // Frontend PAN validation logic
    if (donationAmount >= 10000) {
      if (!panCard.trim()) {
        setError("PAN Card is required for donations of ₹10,000 or more.");
        return;
      }
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(panCard.trim().toUpperCase())) {
        setError("Invalid PAN Card format. Must be like ABCDE1234F.");
        return;
      }
    }

    // Filter out blank items
    const filteredItems = items
      .filter((i) => i.itemName.trim() !== "")
      .map((i) => ({
        itemName: i.itemName,
        quantity: Number(i.quantity),
        unit: i.unit,
      }));

    if ((type === "Grocery" || type === "Furniture") && filteredItems.length === 0) {
      setError("Please add at least one item detail for Grocery/Furniture donations.");
      return;
    }

    const payload = {
      donorId,
      date,
      type,
      amount: donationAmount,
      notes: notes || null,
      panCard: panCard ? panCard.toUpperCase() : null,
      items: filteredItems,
    };

    try {
      await apiRequest("/api/donations", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess("Donation saved successfully! Thank-you WhatsApp message logged.");
      // Reset form
      setAmount("");
      setNotes("");
      setType("Cash");
      setItems([{ itemName: "", quantity: "", unit: "kg" }]);
      loadData();
    } catch (err: any) {
      setError(err.message || "Error saving donation details");
    }
  }

  async function handleDelete(id: string) {
    if (confirm("Are you sure you want to delete this donation record? This will NOT revert inventory stock changes.")) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/donations/${id}`, {
          method: "DELETE",
        });
        setSuccess("Donation record deleted.");
        loadData();
      } catch (err: any) {
        setError(err.message || "Failed to delete donation record");
      }
    }
  }

  const showItemsBlock = type === "Grocery" || type === "Furniture";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donations"
        description="Record cash and material donations, automatically update inventory stock levels, and send thank-you notifications."
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">{success}</div>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-aashray" /> New Donation Entry
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveDonation} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <Field label="Donor Name">
                <NativeSelect value={donorId} onChange={(e) => setDonorId(e.target.value)}>
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.id})
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              <Field label="Donation Date">
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </Field>

              <Field label="Donation Type">
                <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="Cash">Cash</option>
                  <option value="Grocery">Grocery</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Clothes">Clothes</option>
                  <option value="Books">Books</option>
                  <option value="Medical Supplies">Medical Supplies</option>
                  <option value="Other">Other</option>
                </NativeSelect>
              </Field>

              <Field label="Amount (Value in ₹)">
                <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 5000" required />
              </Field>

              <Field label="PAN Card Number">
                <Input
                  value={panCard}
                  onChange={(e) => setPanCard(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  required={Number(amount) >= 10000}
                />
              </Field>
            </div>

            <Field label="Receipt Notes / Remarks">
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. In memory of / sponsorship details" />
            </Field>

            {showItemsBlock && (
              <div className="rounded-lg border border-aashray-100 bg-aashray-50/20 p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{type} Items Received</h3>
                    <p className="text-xs text-slate-500">Specify details to auto-increment stock levels</p>
                  </div>
                  <Button size="sm" type="button" variant="secondary" onClick={handleAddItemRow}>
                    <Plus className="h-4 w-4" /> Add Item
                  </Button>
                </div>
                <div className="space-y-3">
                  {items.map((row, index) => (
                    <div className="grid gap-3 grid-cols-1 sm:grid-cols-[1fr_120px_120px_50px]" key={index}>
                      <Input
                        value={row.itemName}
                        onChange={(e) => handleItemChange(index, "itemName", e.target.value)}
                        placeholder={`e.g. ${type === "Grocery" ? "Rice" : "Chairs"}`}
                        required
                      />
                      <Input
                        type="number"
                        value={row.quantity}
                        onChange={(e) => handleItemChange(index, "quantity", e.target.value)}
                        placeholder="Qty"
                        required
                      />
                      <NativeSelect value={row.unit} onChange={(e) => handleItemChange(index, "unit", e.target.value)}>
                        <option value="kg">kg</option>
                        <option value="litre">litre</option>
                        <option value="pcs">pcs</option>
                        <option value="packets">packets</option>
                        <option value="strips">strips</option>
                      </NativeSelect>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-rose-500 hover:bg-rose-50"
                        disabled={items.length === 1}
                        onClick={() => handleRemoveItemRow(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit">Save Donation</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Donation History Log</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading donation history...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No donation entries logged.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Receipt No</Th>
                      <Th>Donor Name</Th>
                      <Th>Date</Th>
                      <Th>Type</Th>
                      <Th>Amount</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((item) => (
                      <tr key={item.id}>
                        <Td className="font-semibold text-slate-900">{item.receipt}</Td>
                        <Td>{item.donor?.name || "N/A"}</Td>
                        <Td>{new Date(item.date).toLocaleDateString()}</Td>
                        <Td>
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                            {item.type}
                          </span>
                        </Td>
                        <Td className="font-bold text-emerald-600">{formatCurrency(item.amount)}</Td>
                        <Td>
                          <Button variant="ghost" size="icon" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
              <div className="p-4 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm text-slate-500">Total {total} entries</span>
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
