import { Edit, Plus, Trash2, Search, Clock } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";

interface VisitorRecord {
  id: string;
  date: string;
  name: string;
  address: string | null;
  mobile: string;
  persons: number;
  timeIn: string;
  timeOut: string | null;
  meet: string;
  purpose: string;
  remarks: string | null;
}

export function Visitors() {
  const [records, setRecords] = useState<VisitorRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [date, setDate] = useState(localDateInputValue);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [mobile, setMobile] = useState("");
  const [persons, setPersons] = useState("1");
  const [timeIn, setTimeIn] = useState("12:00");
  const [timeOut, setTimeOut] = useState("");
  const [meet, setMeet] = useState("");
  const [purpose, setPurpose] = useState("");
  const [remarks, setRemarks] = useState("");

  async function loadVisitors() {
    setLoading(true);
    try {
      const data = await apiRequest(
        `/api/visitors?search=${search}&date=${dateFilter}&page=${page}&limit=10`
      );
      setRecords(data.data);
      setTotal(data.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load visitor register logs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVisitors();
  }, [search, dateFilter, page]);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setDate(localDateInputValue());
    setName("");
    setAddress("");
    setMobile("");
    setPersons("1");
    setTimeIn("12:00");
    setTimeOut("");
    setMeet("");
    setPurpose("");
    setRemarks("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      date,
      name,
      address: address || null,
      mobile,
      persons: Number(persons),
      timeIn,
      timeOut: timeOut || null,
      meet,
      purpose,
      remarks: remarks || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/visitors/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Visitor entry updated successfully");
      } else {
        await apiRequest("/api/visitors", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Visitor entry added successfully");
      }
      setDialogOpen(false);
      resetForm();
      loadVisitors();
    } catch (err: any) {
      setError(err.message || "Error saving visitor register");
    }
  }

  function handleEditClick(v: VisitorRecord) {
    setIsEdit(true);
    setEditId(v.id);
    setDate(v.date);
    setName(v.name);
    setAddress(v.address || "");
    setMobile(v.mobile);
    setPersons(String(v.persons));
    setTimeIn(v.timeIn);
    setTimeOut(v.timeOut || "");
    setMeet(v.meet);
    setPurpose(v.purpose);
    setRemarks(v.remarks || "");
    setDialogOpen(true);
  }

  async function handleSignOutVisitor(v: VisitorRecord) {
    setError("");
    setSuccess("");

    const now = new Date();
    const currentTimeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const payload = {
      date: v.date,
      name: v.name,
      address: v.address,
      mobile: v.mobile,
      persons: v.persons,
      timeIn: v.timeIn,
      timeOut: currentTimeStr, // Set timeOut to now
      meet: v.meet,
      purpose: v.purpose,
      remarks: v.remarks,
    };

    try {
      await apiRequest(`/api/visitors/${v.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSuccess(`${v.name} signed out at ${currentTimeStr}!`);
      loadVisitors();
    } catch (err: any) {
      setError(err.message || "Failed to sign out visitor");
    }
  }

  async function handleDelete(id: string, vname: string) {
    if (confirm(`Are you sure you want to delete visitor entry for ${vname}?`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/visitors/${id}`, {
          method: "DELETE",
        });
        setSuccess("Visitor register entry deleted");
        loadVisitors();
      } catch (err: any) {
        setError(err.message || "Failed to delete entry");
      }
    }
  }

  return (
    <>
      <PageHeader
        title="Visitor Management"
        description="Maintain the physical visitor register digitally: log time in, time out, purpose of visit, and coordinates."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Register Visitor</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Visitor Log" : "New Register Entry"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1">
                  <Field label="Visit Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
                  <Field label="Visitor Full Name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
                  <Field label="Mobile Number"><Input value={mobile} onChange={(e) => setMobile(e.target.value)} required /></Field>
                  <Field label="Number of Persons"><Input type="number" value={persons} onChange={(e) => setPersons(e.target.value)} required /></Field>
                  <Field label="Time In (HH:MM)"><Input value={timeIn} onChange={(e) => setTimeIn(e.target.value)} placeholder="10:00" required /></Field>
                  <Field label="Time Out (HH:MM)"><Input value={timeOut} onChange={(e) => setTimeOut(e.target.value)} placeholder="11:30" /></Field>
                  <Field label="Person to Meet"><Input value={meet} onChange={(e) => setMeet(e.target.value)} placeholder="e.g. Administrator, Coordinator" required /></Field>
                  <Field label="Purpose of Visit"><Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Donation, Health Camp" required /></Field>
                  <Field label="Address / Agency" className="sm:col-span-2"><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. Vaishali Nagar, Jaipur" /></Field>
                  <Field label="Remarks" className="sm:col-span-2"><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Brought grocery kits" /></Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Register Entry</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search by visitor name, mobile, meet person, or purpose..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-52">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading register logs...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No register entries found.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Visitor Name</Th>
                      <Th>Mobile</Th>
                      <Th>Persons</Th>
                      <Th>Time In</Th>
                      <Th>Time Out</Th>
                      <Th>Meet Person</Th>
                      <Th>Purpose</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((row) => (
                      <tr key={row.id}>
                        <Td>{row.date}</Td>
                        <Td className="font-semibold text-slate-900">{row.name}</Td>
                        <Td>{row.mobile}</Td>
                        <Td>{row.persons}</Td>
                        <Td>{row.timeIn}</Td>
                        <Td>
                          {row.timeOut ? (
                            row.timeOut
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2 text-xs border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              onClick={() => handleSignOutVisitor(row)}
                            >
                              <Clock className="h-3 w-3 mr-1" /> Sign Out
                            </Button>
                          )}
                        </Td>
                        <Td>{row.meet}</Td>
                        <Td>{row.purpose}</Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEditClick(row)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(row.id, row.name)}>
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
                <span className="text-sm text-slate-500">Total {total} logs</span>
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
    </>
  );
}
