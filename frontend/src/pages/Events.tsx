import { Edit, Plus, Trash2, CalendarDays, IndianRupee } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, Textarea, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";
import { formatCurrency } from "./Dashboard";

interface EventRecord {
  id: string;
  name: string;
  date: string;
  type: string;
  description: string | null;
  budget: number | null;
  coordinator: string;
}

export function Events() {
  const [records, setRecords] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState(localDateInputValue);
  const [type, setType] = useState("Medical");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [coordinator, setCoordinator] = useState("");

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await apiRequest<EventRecord[]>("/api/events");
      setRecords(data);
    } catch (err: any) {
      setError(err.message || "Failed to load events list");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setName("");
    setDate(localDateInputValue());
    setType("Medical");
    setDescription("");
    setBudget("");
    setCoordinator("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      name,
      date,
      type,
      description: description || null,
      budget: budget ? Number(budget) : null,
      coordinator,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/events/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Event updated successfully");
      } else {
        await apiRequest("/api/events", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New event scheduled successfully");
      }
      setDialogOpen(false);
      resetForm();
      loadEvents();
    } catch (err: any) {
      setError(err.message || "Error scheduling event");
    }
  }

  function handleEditClick(ev: EventRecord) {
    setIsEdit(true);
    setEditId(ev.id);
    setName(ev.name);
    setDate(ev.date);
    setType(ev.type);
    setDescription(ev.description || "");
    setBudget(ev.budget ? String(ev.budget) : "");
    setCoordinator(ev.coordinator);
    setDialogOpen(true);
  }

  async function handleDelete(id: string, evName: string) {
    if (confirm(`Are you sure you want to delete event "${evName}"?`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/events/${id}`, {
          method: "DELETE",
        });
        setSuccess("Event deleted successfully");
        loadEvents();
      } catch (err: any) {
        setError(err.message || "Failed to delete event");
      }
    }
  }

  return (
    <>
      <PageHeader
        title="Event Management"
        description="Schedule events, assign staff coordinators, set budgets, and view event logs."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Schedule Event</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Scheduled Event" : "Schedule New Event"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1">
                  <Field label="Event Title"><Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Aashray Health Camp" /></Field>
                  <Field label="Event Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
                  <Field label="Event Category">
                    <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
                      <option>Medical</option>
                      <option>Education</option>
                      <option>Cultural</option>
                      <option>Volunteer</option>
                      <option>Other</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Coordinator Name"><Input value={coordinator} onChange={(e) => setCoordinator(e.target.value)} required placeholder="Staff member name" /></Field>
                  <Field label="Approved Budget (₹)"><Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 15000" /></Field>
                  <div className="hidden sm:block" />
                  <Field label="Event Description" className="sm:col-span-2"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Objectives, volunteers needed, location..." /></Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Event Details</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading events list...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No events currently scheduled.</div>
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>Event Date</Th>
                    <Th>Event Title</Th>
                    <Th>Category</Th>
                    <Th>Coordinator</Th>
                    <Th>Allocated Budget</Th>
                    <Th>Description</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((ev) => (
                    <tr key={ev.id}>
                      <Td className="font-semibold text-slate-900 flex items-center gap-1.5 mt-2.5">
                        <CalendarDays className="h-4 w-4 text-aashray" />
                        {new Date(ev.date).toLocaleDateString()}
                      </Td>
                      <Td className="font-medium text-slate-900">{ev.name}</Td>
                      <Td>
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                          {ev.type}
                        </span>
                      </Td>
                      <Td>{ev.coordinator}</Td>
                      <Td className="font-semibold text-slate-700">
                        {ev.budget ? (
                          <span className="flex items-center text-xs"><IndianRupee className="h-3 w-3 shrink-0" /> {formatCurrency(ev.budget)}</span>
                        ) : (
                          "No budget"
                        )}
                      </Td>
                      <Td className="text-slate-500 max-w-[240px] truncate">{ev.description || "-"}</Td>
                      <Td>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEditClick(ev)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(ev.id, ev.name)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </CardContent>
      </Card>
    </>
  );
}
