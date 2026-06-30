import {
  Edit,
  Plus,
  Trash2,
  Calendar as CalendarIcon,
  ToggleLeft,
  ToggleRight,
  History,
  List,
  TableProperties,
  CalendarHeart,
  Search,
  SlidersHorizontal,
  X,
  Bell,
  AlertCircle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, Textarea, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";

interface UserOption {
  id: string;
  username: string;
  name: string;
  role: string;
}

interface ReminderRecord {
  id: string;
  title: string;
  purpose: string | null;
  description: string | null;
  personResponsible: string | null;
  email: string;
  reminderDate: string;
  reminderTime: string;
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "Pending" | "Sent" | "Completed" | "Cancelled" | "Overdue";
  repeatType: "None" | "Daily" | "Weekly" | "Monthly" | "Yearly";
  notes: string | null;
  assignedUserId: string | null;
  assignedUser?: {
    username: string;
    name: string;
  };
  completedAt?: string | null;
  completedBy?: string | null;
  escalated: boolean;
}

interface HistoryRecord {
  id: string;
  reminderId: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  performedBy: string;
  createdAt: string;
}

export function Reminders() {
  const [records, setRecords] = useState<ReminderRecord[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Stats State
  const [stats, setStats] = useState({
    totalPending: 0,
    completed: 0,
    overdue: 0,
    today: 0,
    upcoming: 0,
    urgent: 0,
    high: 0,
    dueToday: 0,
  });

  // View States
  const [viewMode, setViewMode] = useState<"table" | "list" | "calendar">("table");

  // Filters State
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterPriority, setFilterPriority] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterResponsible, setFilterResponsible] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [description, setDescription] = useState("");
  const [personResponsible, setPersonResponsible] = useState("");
  const [email, setEmail] = useState("");
  const [reminderDate, setReminderDate] = useState(localDateInputValue);
  const [reminderTime, setReminderTime] = useState("09:00");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Urgent">("Medium");
  const [status, setStatus] = useState<"Pending" | "Sent" | "Completed" | "Cancelled" | "Overdue">("Pending");
  const [repeatType, setRepeatType] = useState<"None" | "Daily" | "Weekly" | "Monthly" | "Yearly">("None");
  const [notes, setNotes] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");

  // History Dialog States
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLogs, setHistoryLogs] = useState<HistoryRecord[]>([]);
  const [historyTaskTitle, setHistoryTaskTitle] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      const remindersData = await apiRequest<ReminderRecord[]>("/api/reminders");
      setRecords(remindersData);

      const statsData = await apiRequest<any>("/api/reminders/stats");
      setStats(statsData);

      const usersList = await apiRequest<UserOption[]>("/api/auth/users");
      setUsers(usersList);
    } catch (err: any) {
      setError(err.message || "Failed to load reminders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setTitle("");
    setPurpose("");
    setDescription("");
    setPersonResponsible("");
    setEmail("");
    setReminderDate(localDateInputValue());
    setReminderTime("09:00");
    setPriority("Medium");
    setStatus("Pending");
    setRepeatType("None");
    setNotes("");
    setAssignedUserId(users[0]?.id || "");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Email address is required for reminder delivery.");
      return;
    }

    const payload = {
      title,
      purpose: purpose || null,
      description: description || null,
      personResponsible: personResponsible || null,
      email: email.trim(),
      reminderDate,
      reminderTime,
      priority,
      status,
      repeatType,
      notes: notes || null,
      assignedUserId: assignedUserId || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/reminders/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Reminder updated successfully.");
      } else {
        await apiRequest("/api/reminders", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New reminder created.");
      }
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.message || "Error saving reminder");
    }
  }

  function handleEditClick(rem: ReminderRecord) {
    setIsEdit(true);
    setEditId(rem.id);
    setTitle(rem.title);
    setPurpose(rem.purpose || "");
    setDescription(rem.description || "");
    setPersonResponsible(rem.personResponsible || "");
    setEmail(rem.email);
    setReminderDate(rem.reminderDate);
    setReminderTime(rem.reminderTime);
    setPriority(rem.priority);
    setStatus(rem.status);
    setRepeatType(rem.repeatType);
    setNotes(rem.notes || "");
    setAssignedUserId(rem.assignedUserId || "");
    setDialogOpen(true);
  }

  async function handleToggleStatus(rem: ReminderRecord) {
    setError("");
    setSuccess("");
    const nextStatus = rem.status === "Completed" ? "Pending" : "Completed";

    try {
      await apiRequest(`/api/reminders/${rem.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setSuccess(`Reminder marked as ${nextStatus}!`);
      loadData();
    } catch (err: any) {
      setError(err.message || "Failed to toggle status");
    }
  }

  async function handleDelete(id: string, remTitle: string) {
    if (confirm(`Are you sure you want to delete reminder for "${remTitle}"?`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/reminders/${id}`, {
          method: "DELETE",
        });
        setSuccess("Reminder deleted successfully");
        loadData();
      } catch (err: any) {
        setError(err.message || "Failed to delete reminder");
      }
    }
  }

  async function openHistoryLog(rem: ReminderRecord) {
    setHistoryTaskTitle(rem.title);
    try {
      const history = await apiRequest<HistoryRecord[]>(`/api/reminders/${rem.id}/history`);
      setHistoryLogs(history);
      setHistoryOpen(true);
    } catch (err: any) {
      setError("Failed to fetch history logs.");
    }
  }

  // Local Filter and Search calculation
  const filteredRecords = records.filter((r) => {
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.purpose?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterPriority && filterPriority !== "All" && r.priority !== filterPriority) return false;
    if (filterStatus && filterStatus !== "All" && r.status !== filterStatus) return false;

    if (filterResponsible && !r.personResponsible?.toLowerCase().includes(filterResponsible.toLowerCase())) return false;
    if (filterStartDate && r.reminderDate < filterStartDate) return false;
    if (filterEndDate && r.reminderDate > filterEndDate) return false;
    return true;
  });

  // Calendar View Generator (simple Month grid)
  const todayVal = new Date();
  const currentYear = todayVal.getFullYear();
  const currentMonth = todayVal.getMonth();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  
  // First day offset and total days
  const firstDayOffset = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarDays: (Date | null)[] = [];
  for (let i = 0; i < firstDayOffset; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarDays.push(new Date(currentYear, currentMonth, d));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reminders"
        description="Schedule critical events and staff followups with automatic email reminders."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="cursor-pointer">
                <Plus className="mr-2 h-4 w-4" /> Create Reminder
              </Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Task Reminder" : "Create Task Reminder"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1 text-slate-800">
                  <Field label="Task Title" className="sm:col-span-2">
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Call Donor Ritika, Medicine check" />
                  </Field>
                  <Field label="Reminder Purpose">
                    <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Health follow-up, accounts check" />
                  </Field>
                  <Field label="Responsible Person Name">
                    <Input value={personResponsible} onChange={(e) => setPersonResponsible(e.target.value)} placeholder="e.g. Care Coordinator" />
                  </Field>
                  <Field label="Reminder Email">
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. user@domain.com" required />
                  </Field>
                  <Field label="Reminder Date">
                    <Input type="date" value={reminderDate} onChange={(e) => setReminderDate(e.target.value)} required />
                  </Field>
                  <Field label="Reminder Time (HH:MM)">
                    <Input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} required />
                  </Field>
                  <Field label="Priority Level">
                    <NativeSelect value={priority} onChange={(e) => setPriority(e.target.value as any)}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Repeat Cycle">
                    <NativeSelect value={repeatType} onChange={(e) => setRepeatType(e.target.value as any)}>
                      <option value="None">None</option>
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Monthly">Monthly</option>
                      <option value="Yearly">Yearly</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Assign Task Owner (User Account)">
                    <NativeSelect value={assignedUserId} onChange={(e) => setAssignedUserId(e.target.value)}>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Description" className="sm:col-span-2">
                    <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Provide task outline details..." />
                  </Field>
                  <Field label="Notes / Comments" className="sm:col-span-2">
                    <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional coordinator guidelines..." />
                  </Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Settings</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">{success}</div>}

      {/* Primary Cards at the top of Reminder Dashboard */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-rose-500 shadow-sm bg-rose-50/5">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Urgent Reminders</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.urgent}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-amber-500 shadow-sm bg-amber-50/5">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">High Priority Reminders</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.high}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-teal-500 shadow-sm bg-teal-50/5">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <CalendarIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">Reminders Due Today</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.dueToday}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Secondary Metrics Bar */}
      <section className="grid gap-3 grid-cols-2 md:grid-cols-5 text-center">
        <Card className="p-3 bg-slate-50/50">
          <p className="text-xs text-slate-500 font-medium">Pending/Sent</p>
          <p className="text-lg font-bold text-slate-800">{stats.totalPending}</p>
        </Card>
        <Card className="p-3 bg-slate-50/50">
          <p className="text-xs text-slate-500 font-medium">Today's Total</p>
          <p className="text-lg font-bold text-slate-800">{stats.today}</p>
        </Card>
        <Card className="p-3 bg-slate-50/50">
          <p className="text-xs text-slate-500 font-medium">Upcoming</p>
          <p className="text-lg font-bold text-slate-800">{stats.upcoming}</p>
        </Card>
        <Card className="p-3 bg-rose-50/30">
          <p className="text-xs text-rose-600 font-medium">Total Overdue</p>
          <p className="text-lg font-bold text-rose-700">{stats.overdue}</p>
        </Card>
        <Card className="p-3 bg-emerald-50/30">
          <p className="text-xs text-emerald-600 font-medium">Completed</p>
          <p className="text-lg font-bold text-emerald-700">{stats.completed}</p>
        </Card>
      </section>

      {/* Filter and View Toggles */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="flex flex-1 max-w-md gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, purpose..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-aashray"
            />
          </div>
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
          </Button>
        </div>

        {/* View Mode Toggle Buttons */}
        <div className="flex items-center rounded-md border border-slate-200 p-0.5 bg-slate-50">
          <button
            onClick={() => setViewMode("table")}
            className={`rounded-md p-1.5 cursor-pointer text-xs font-semibold ${viewMode === "table" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
            title="Table View"
          >
            <TableProperties className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`rounded-md p-1.5 cursor-pointer text-xs font-semibold ${viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
            title="List Cards View"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("calendar")}
            className={`rounded-md p-1.5 cursor-pointer text-xs font-semibold ${viewMode === "calendar" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
            title="Calendar View"
          >
            <CalendarHeart className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Advanced Filter Panel */}
      {showFilters && (
        <Card className="bg-slate-50/50">
          <CardContent className="p-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 text-slate-800">
            <Field label="Priority Level">
              <NativeSelect value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
                <option value="All">All Priorities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </NativeSelect>
            </Field>
            <Field label="Status">
              <NativeSelect value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Sent">Sent</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Overdue">Overdue</option>
              </NativeSelect>
            </Field>
            <Field label="Responsible Person">
              <Input value={filterResponsible} onChange={(e) => setFilterResponsible(e.target.value)} placeholder="e.g. Staff Name" />
            </Field>
            <Field label="Start Date">
              <Input type="date" value={filterStartDate} onChange={(e) => setFilterStartDate(e.target.value)} />
            </Field>
            <Field label="End Date">
              <Input type="date" value={filterEndDate} onChange={(e) => setFilterEndDate(e.target.value)} />
            </Field>
            {/* Clear Filters Button */}
            <div className="flex items-end justify-end sm:col-span-2 md:col-span-3 lg:col-span-6 mt-1">
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-500 hover:text-slate-800"
                onClick={() => {
                  setFilterPriority("All");
                  setFilterStatus("All");
                  setFilterResponsible("");
                  setFilterStartDate("");
                  setFilterEndDate("");
                }}
              >
                <X className="mr-1 h-3.5 w-3.5" /> Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Multi-View Display Panel */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-medium">Loading reminder tasks...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No matching reminders found.</div>
          ) : viewMode === "table" ? (
            /* ================= 1. TABLE VIEW ================= */
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>Status</Th>
                    <Th>Due Date & Time</Th>
                    <Th>Reminder Task</Th>
                    <Th>Purpose / Channel</Th>
                    <Th>Assigned User</Th>
                    <Th>Priority</Th>
                    <Th>Notes / History</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((rem) => {
                    const isOverdue = rem.status === "Overdue";
                    return (
                      <tr key={rem.id} className={isOverdue ? "bg-rose-50/20 text-rose-950" : ""}>
                        <Td>
                          <button
                            onClick={() => handleToggleStatus(rem)}
                            className="focus:outline-none flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                          >
                            {rem.status === "Completed" ? (
                              <span className="flex items-center text-emerald-600 gap-1"><ToggleRight className="h-6 w-6 text-emerald-600" /> Completed</span>
                            ) : (
                              <span className="flex items-center text-slate-500 gap-1"><ToggleLeft className="h-6 w-6 text-slate-300" /> Pending</span>
                            )}
                          </button>
                        </Td>
                        <Td className="font-semibold">
                          <span className="flex flex-col">
                            <span className="flex items-center gap-1.5 text-xs">
                              <CalendarIcon className={`h-3.5 w-3.5 ${isOverdue ? "text-rose-600" : "text-slate-400"}`} />
                              {new Date(rem.reminderDate).toLocaleDateString()}
                            </span>
                            <span className="text-[10px] text-slate-400 pl-5">At {rem.reminderTime}</span>
                          </span>
                        </Td>
                        <Td className="max-w-xs">
                          <p className="font-semibold text-slate-900 truncate">{rem.title}</p>
                          {rem.description && <p className="text-[10px] text-slate-500 line-clamp-1">{rem.description}</p>}
                        </Td>
                        <Td>
                          <span className="flex flex-col">
                            <span className="text-xs text-slate-800 font-medium">{rem.purpose || "General"}</span>
                            <span className="text-[10px] text-slate-400">{rem.email}</span>
                          </span>
                        </Td>
                        <Td>
                          <span className="flex flex-col">
                            <span className="text-xs text-slate-900 font-medium">{rem.personResponsible || "Unassigned"}</span>
                            {rem.assignedUser && <span className="text-[10px] text-slate-400 font-semibold">User: {rem.assignedUser.name}</span>}
                          </span>
                        </Td>
                        <Td>
                          <Badge variant={rem.priority === "Urgent" ? "critical" : rem.priority === "High" ? "low" : rem.priority === "Medium" ? "purple" : "default"}>
                            {rem.priority}
                          </Badge>
                        </Td>
                        <Td className="max-w-[200px] text-slate-600 text-xs">
                          <p className="truncate italic mb-1">{rem.notes || "No extra guidelines"}</p>
                          <button
                            onClick={() => openHistoryLog(rem)}
                            className="inline-flex items-center gap-1 text-[10px] text-aashray hover:underline font-semibold cursor-pointer"
                          >
                            <History className="h-3 w-3" /> Audit Log
                          </button>
                        </Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEditClick(rem)}>
                              <Edit className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(rem.id, rem.title)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrap>
          ) : viewMode === "list" ? (
            /* ================= 2. LIST/CARD VIEW ================= */
            <div className="p-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3 bg-slate-50/20">
              {filteredRecords.map((rem) => {
                const isOverdue = rem.status === "Overdue";
                return (
                  <Card key={rem.id} className={`shadow-sm relative overflow-hidden transition hover:shadow-md border ${isOverdue ? "border-rose-300 bg-rose-50/10 text-rose-950" : "border-slate-200bg-white"}`}>
                    <CardHeader className="pb-2 border-b border-slate-100 flex flex-row items-start justify-between gap-4">
                      <div>
                        <Badge variant={rem.priority === "Urgent" ? "critical" : rem.priority === "High" ? "low" : rem.priority === "Medium" ? "purple" : "default"} className="mb-1">
                          {rem.priority}
                        </Badge>
                        <CardTitle className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">{rem.title}</CardTitle>
                        <p className="text-[10px] text-slate-500 font-semibold">{rem.purpose || "General Task"}</p>
                      </div>
                      
                      <div className="flex gap-0.5 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditClick(rem)}>
                          <Edit className="h-3.5 w-3.5 text-slate-500" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500" onClick={() => handleDelete(rem.id, rem.title)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="p-4 space-y-3 text-xs">
                      {rem.description && <p className="text-slate-600 text-xs leading-normal line-clamp-2">{rem.description}</p>}
                      
                      <div className="grid grid-cols-2 gap-2 border-t border-b border-slate-100 py-2.5 text-[11px]">
                        <div>
                          <p className="text-slate-400 font-medium">Due Date & Time</p>
                          <p className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                            <CalendarIcon className="h-3 w-3 text-slate-400" />
                            {new Date(rem.reminderDate).toLocaleDateString()} at {rem.reminderTime}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 font-medium">Reminder Email</p>
                          <p className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                            <Bell className="h-3 w-3 text-slate-400" />
                            {rem.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-col text-[10px]">
                          <span className="text-slate-400 font-medium">Responsible Owner</span>
                          <span className="font-bold text-slate-700">{rem.personResponsible || "Care coordinator"}</span>
                        </div>
                        
                        <button
                          onClick={() => handleToggleStatus(rem)}
                          className="flex items-center gap-1.5 focus:outline-none text-[11px] font-bold cursor-pointer"
                        >
                          {rem.status === "Completed" ? (
                            <span className="flex items-center text-emerald-600 gap-1.5"><CheckCircle2 className="h-4 w-4" /> Completed</span>
                          ) : (
                            <span className="flex items-center text-amber-500 gap-1.5"><Clock className="h-4 w-4" /> Pending</span>
                          )}
                        </button>
                      </div>

                      {rem.notes && <div className="rounded bg-slate-50 p-2 text-[10px] text-slate-500 italic">Notes: {rem.notes}</div>}
                      
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => openHistoryLog(rem)}
                          className="inline-flex items-center gap-1 text-[10px] text-aashray hover:underline font-bold cursor-pointer"
                        >
                          <History className="h-3.5 w-3.5" /> View Log History
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* ================= 3. CALENDAR VIEW ================= */
            <div className="p-6 bg-slate-50/10">
              <div className="flex items-center justify-between gap-3 mb-6 bg-white border border-slate-200 rounded-lg p-3">
                <span className="text-base font-bold text-slate-900">{monthNames[currentMonth]} {currentYear}</span>
                <span className="text-xs text-slate-500 font-medium">NGO June Calendar View</span>
              </div>
              
              <div className="grid grid-cols-7 gap-px rounded-lg border border-slate-200 bg-slate-200 overflow-hidden text-center text-xs font-semibold text-slate-900">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="bg-slate-50 py-3">{day}</div>
                ))}
              </div>
              
              <div className="grid grid-cols-7 gap-px rounded-b-lg border-l border-r border-b border-slate-200 bg-slate-200 overflow-hidden min-h-[400px]">
                {calendarDays.map((day, idx) => {
                  if (!day) {
                    return <div key={`empty-${idx}`} className="bg-slate-50/20 p-2" />;
                  }

                  const dayStr = day.toISOString().split("T")[0];
                  const dayReminders = records.filter(r => r.reminderDate === dayStr);

                  return (
                    <div key={dayStr} className="bg-white p-2 min-h-[90px] hover:bg-slate-50/40 transition flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${day.getDate() === todayVal.getDate() ? "flex h-5 w-5 items-center justify-center rounded-full bg-aashray text-white" : "text-slate-400"}`}>
                          {day.getDate()}
                        </span>
                        {dayReminders.length > 0 && (
                          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-100 px-1 text-[8px] font-bold text-slate-600">
                            {dayReminders.length}
                          </span>
                        )}
                      </div>
                      
                      <div className="mt-2 space-y-1 overflow-y-auto max-h-[60px] text-left">
                        {dayReminders.slice(0, 3).map(r => (
                          <div
                            key={r.id}
                            onClick={() => handleEditClick(r)}
                            className={`px-1.5 py-0.5 rounded text-[8px] font-bold truncate cursor-pointer ${
                              r.status === "Completed"
                                ? "bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500"
                                : r.priority === "Urgent" || r.status === "Overdue"
                                ? "bg-rose-50 text-rose-800 border-l-2 border-rose-500"
                                : r.priority === "High"
                                ? "bg-amber-50 text-amber-800 border-l-2 border-amber-500"
                                : "bg-teal-50 text-teal-800 border-l-2 border-teal-500"
                            }`}
                            title={`${r.title} (${r.status})`}
                          >
                            {r.title}
                          </div>
                        ))}
                        {dayReminders.length > 3 && (
                          <p className="text-[8px] text-slate-400 font-semibold text-center mt-0.5">+{dayReminders.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* History Log Dialog Popup */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent title={`Reminder Log History - ${historyTaskTitle}`} className="sm:max-w-lg">
          <div className="max-h-[50vh] overflow-y-auto p-1 text-slate-800">
            {historyLogs.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-6">No audit history recorded for this task.</p>
            ) : (
              <div className="relative border-l border-slate-200 pl-5 space-y-5 ml-2 py-1">
                {historyLogs.map((log) => (
                  <div key={log.id} className="relative">
                    {/* Circle icon on line */}
                    <span className="absolute -left-[26px] top-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-aashray text-white ring-4 ring-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">{log.action}</span>
                      <span className="text-[10px] text-slate-400 font-medium">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    
                    <p className="text-xs text-slate-500 font-semibold mt-1">Performed by: {log.performedBy}</p>
                    
                    {log.oldValue && (
                      <div className="mt-1 bg-slate-50 rounded p-1.5 text-[10px] space-y-0.5">
                        <p className="text-slate-400">Previous: <span className="font-semibold text-slate-700">{log.oldValue}</span></p>
                        {log.newValue && <p className="text-slate-400">New Value: <span className="font-semibold text-emerald-600">{log.newValue}</span></p>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={() => setHistoryOpen(false)}>Close Log</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
