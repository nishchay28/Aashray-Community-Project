import { Edit, Plus, Trash2, Search, Eye, FileSpreadsheet } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Card, CardContent } from "../components/ui/card";
import { Field, Input, Textarea } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { formatCurrency } from "./Dashboard";

interface DonorRecord {
  id: string;
  name: string;
  panCard: string | null;
  mobile: string;
  alternateNumber: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  dob: string | null;
  anniversaryDate: string | null;
  notes: string | null;
  totalDonations: number;
  lastDonation: string;
}

export function Donors() {
  const [records, setRecords] = useState<DonorRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form states
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [panCard, setPanCard] = useState("");
  const [mobile, setMobile] = useState("");
  const [alternateNumber, setAlternateNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [dob, setDob] = useState("");
  const [anniversaryDate, setAnniversaryDate] = useState("");
  const [notes, setNotes] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState<any>(null);

  async function loadDonors() {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/donors?search=${search}&page=${page}&limit=10`);
      setRecords(data.data);
      setTotal(data.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load donors list");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDonors();
  }, [search, page]);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setName("");
    setPanCard("");
    setMobile("");
    setAlternateNumber("");
    setEmail("");
    setAddress("");
    setCity("");
    setState("");
    setDob("");
    setAnniversaryDate("");
    setNotes("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      name,
      panCard: panCard || null,
      mobile,
      alternateNumber: alternateNumber || null,
      email: email || null,
      address: address || null,
      city: city || null,
      state: state || null,
      dob: dob || null,
      anniversaryDate: anniversaryDate || null,
      notes: notes || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/donors/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Donor updated successfully");
      } else {
        await apiRequest("/api/donors", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Donor created successfully");
      }
      setDialogOpen(false);
      resetForm();
      loadDonors();
    } catch (err: any) {
      setError(err.message || "Error saving donor details");
    }
  }

  function handleEditClick(d: DonorRecord) {
    setIsEdit(true);
    setEditId(d.id);
    setName(d.name);
    setPanCard(d.panCard || "");
    setMobile(d.mobile);
    setAlternateNumber(d.alternateNumber || "");
    setEmail(d.email || "");
    setAddress(d.address || "");
    setCity(d.city || "");
    setState(d.state || "");
    setDob(d.dob || "");
    setAnniversaryDate(d.anniversaryDate || "");
    setNotes(d.notes || "");
    setDialogOpen(true);
  }

  async function handleViewProfile(id: string) {
    try {
      const details = await apiRequest(`/api/donors/${id}`);
      setSelectedDonor(details);
      setProfileOpen(true);
    } catch (err: any) {
      setError(err.message || "Failed to load donor profile");
    }
  }

  async function handleDelete(id: string, dname: string) {
    if (confirm(`Are you sure you want to delete donor ${dname}? This will delete their donations.`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/donors/${id}`, {
          method: "DELETE",
        });
        setSuccess("Donor deleted successfully");
        loadDonors();
      } catch (err: any) {
        setError(err.message || "Failed to delete donor");
      }
    }
  }

  return (
    <>
      <PageHeader
        title="Donor Management"
        description="Maintain donor profiles, contact details, giving history, and notes for follow-up."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Add Donor</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Donor Details" : "Add New Donor"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1">
                  <Field label="Full Name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
                  <Field label="PAN Card Number"><Input value={panCard} onChange={(e) => setPanCard(e.target.value.toUpperCase())} placeholder="ABCDE1234F" /></Field>
                  <Field label="Mobile Number"><Input value={mobile} onChange={(e) => setMobile(e.target.value)} required /></Field>
                  <Field label="Alternate Number"><Input value={alternateNumber} onChange={(e) => setAlternateNumber(e.target.value)} /></Field>
                  <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                  <Field label="Address" className="sm:col-span-2"><Input value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
                  <Field label="City"><Input value={city} onChange={(e) => setCity(e.target.value)} /></Field>
                  <Field label="State"><Input value={state} onChange={(e) => setState(e.target.value)} /></Field>
                  <Field label="Date of Birth"><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></Field>
                  <Field label="Anniversary Date"><Input type="date" value={anniversaryDate} onChange={(e) => setAnniversaryDate(e.target.value)} /></Field>
                  <Field label="Notes" className="sm:col-span-2"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Donor</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      <div className="mb-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search donors by name, city, email or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading donors...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No donors found.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Donor ID</Th>
                      <Th>Name</Th>
                      <Th>Mobile Number</Th>
                      <Th>City</Th>
                      <Th>Last Donation</Th>
                      <Th>Total Donations</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((donor) => (
                      <tr key={donor.id}>
                        <Td className="font-semibold text-slate-900">{donor.id}</Td>
                        <Td className="font-medium text-slate-900">{donor.name}</Td>
                        <Td>{donor.mobile}</Td>
                        <Td>{donor.city || "-"}</Td>
                        <Td>{donor.lastDonation}</Td>
                        <Td className="font-semibold text-emerald-600">{formatCurrency(donor.totalDonations)}</Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleViewProfile(donor.id)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleEditClick(donor)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(donor.id, donor.name)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
              <div className="p-4 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm text-slate-500">Total {total} donors</span>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                  <span className="px-3 py-1 text-sm bg-slate-50 border rounded-md font-medium">Page {page} of {Math.ceil(total / 10) || 1}</span>
                  <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / 10)}>Next</Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Profile Detail Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent title="Donor Profile Details">
          {selectedDonor && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Donor ID</p>
                  <p className="text-base font-bold text-slate-900">{selectedDonor.id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">PAN Card</p>
                  <p className="text-base font-semibold text-slate-900">{selectedDonor.panCard || "Not provided"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Full Name</p>
                  <p className="text-base font-semibold text-slate-900">{selectedDonor.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Mobile Number</p>
                  <p className="text-base font-semibold text-slate-900">{selectedDonor.mobile}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Email</p>
                  <p className="text-base font-semibold text-slate-900">{selectedDonor.email || "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">City & State</p>
                  <p className="text-base font-semibold text-slate-900">{[selectedDonor.city, selectedDonor.state].filter(Boolean).join(", ") || "N/A"}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Address</p>
                <p className="text-slate-800 mt-1">{selectedDonor.address || "No address logged."}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Birthday</p>
                  <p className="text-slate-800">{selectedDonor.dob ? new Date(selectedDonor.dob).toLocaleDateString() : "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Anniversary</p>
                  <p className="text-slate-800">{selectedDonor.anniversaryDate ? new Date(selectedDonor.anniversaryDate).toLocaleDateString() : "N/A"}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Notes</p>
                <p className="text-slate-800 italic mt-1 bg-slate-50 p-2.5 rounded">{selectedDonor.notes || "No notes."}</p>
              </div>

              <div>
                <p className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1">
                  <FileSpreadsheet className="h-4 w-4 text-aashray" /> Donation Giving History
                </p>
                {selectedDonor.donations?.length === 0 ? (
                  <p className="text-slate-500 text-xs py-2">No donations recorded for this donor yet.</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto border border-slate-100 rounded">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                        <tr>
                          <th className="p-2 border-b">Receipt No</th>
                          <th className="p-2 border-b">Date</th>
                          <th className="p-2 border-b">Type</th>
                          <th className="p-2 border-b">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedDonor.donations.map((don: any) => (
                          <tr key={don.id} className="hover:bg-slate-50 border-b last:border-b-0">
                            <td className="p-2 font-medium">{don.receipt}</td>
                            <td className="p-2">{new Date(don.date).toLocaleDateString()}</td>
                            <td className="p-2">{don.type}</td>
                            <td className="p-2 font-semibold text-emerald-600">{formatCurrency(don.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={() => setProfileOpen(false)}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
