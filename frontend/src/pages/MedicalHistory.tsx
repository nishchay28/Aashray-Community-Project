import { Edit, Plus, Trash2, Calendar, Stethoscope, BriefcaseMedical } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, Textarea, NativeSelect } from "../components/ui/form";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";

interface ChildOption {
  id: string;
  name: string;
}

interface MedicalRecord {
  id: string;
  childId: string;
  child: {
    name: string;
  };
  date: string;
  doctorName: string;
  hospitalName: string | null;
  diagnosis: string;
  symptoms: string | null;
  medicines: string | null;
  treatmentNotes: string | null;
  followUpDate: string | null;
}

export function MedicalHistory() {
  const [children, setChildren] = useState<ChildOption[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [childId, setChildId] = useState("");
  const [date, setDate] = useState(localDateInputValue);
  const [doctorName, setDoctorName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [medicines, setMedicines] = useState("");
  const [treatmentNotes, setTreatmentNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      // Load children
      const childrenData = await apiRequest("/api/children?limit=100");
      setChildren(childrenData.data);
      if (childrenData.data.length > 0) {
        setChildId(childrenData.data[0].id);
      }

      // Load medical logs
      const logs = await apiRequest<MedicalRecord[]>("/api/medical");
      setRecords(logs);
    } catch (err: any) {
      setError(err.message || "Failed to load medical logs");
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
    setDate(localDateInputValue());
    setDoctorName("");
    setHospitalName("");
    setDiagnosis("");
    setSymptoms("");
    setMedicines("");
    setTreatmentNotes("");
    setFollowUpDate("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      childId,
      date,
      doctorName,
      hospitalName: hospitalName || null,
      diagnosis,
      symptoms: symptoms || null,
      medicines: medicines || null,
      treatmentNotes: treatmentNotes || null,
      followUpDate: followUpDate || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/medical/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Medical history card updated successfully");
      } else {
        await apiRequest("/api/medical", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New medical history card saved");
      }
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.message || "Error saving medical log");
    }
  }

  function handleEditClick(r: MedicalRecord) {
    setIsEdit(true);
    setEditId(r.id);
    setChildId(r.childId);
    setDate(r.date);
    setDoctorName(r.doctorName);
    setHospitalName(r.hospitalName || "");
    setDiagnosis(r.diagnosis);
    setSymptoms(r.symptoms || "");
    setMedicines(r.medicines || "");
    setTreatmentNotes(r.treatmentNotes || "");
    setFollowUpDate(r.followUpDate || "");
    setDialogOpen(true);
  }

  async function handleDelete(id: string) {
    if (confirm("Are you sure you want to delete this medical card?")) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/medical/${id}`, {
          method: "DELETE",
        });
        setSuccess("Medical history record deleted");
        loadData();
      } catch (err: any) {
        setError(err.message || "Failed to delete medical log");
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical History"
        description="Record diagnoses, medicines, hospitals, and track follow-up checkup timelines for children."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Log Checkup</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Medical Observations" : "Log New Medical Checkup"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1">
                  <Field label="Select Child">
                    <NativeSelect value={childId} onChange={(e) => setChildId(e.target.value)} disabled={isEdit}>
                      {children.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.id})
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Checkup Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
                  <Field label="Doctor Name"><Input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} required placeholder="e.g. Dr. Kavita Rao" /></Field>
                  <Field label="Hospital Name"><Input value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} placeholder="e.g. City Hospital" /></Field>
                  <Field label="Diagnosis Details" className="sm:col-span-2"><Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} required placeholder="e.g. Seasonal fever, Routine eye check" /></Field>
                  <Field label="Reported Symptoms" className="sm:col-span-2"><Input value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="e.g. High temperature, dry cough" /></Field>
                  <Field label="Medicines Prescribed" className="sm:col-span-2"><Input value={medicines} onChange={(e) => setMedicines(e.target.value)} placeholder="e.g. Paracetamol 500mg (1-0-1), Syrup" /></Field>
                  <Field label="Treatment / Observation Notes" className="sm:col-span-2"><Textarea value={treatmentNotes} onChange={(e) => setTreatmentNotes(e.target.value)} placeholder="Bed rest advised, diet instructions" /></Field>
                  <Field label="Follow-up Date"><Input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} /></Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Record</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-500 font-medium">Loading medical history register...</div>
      ) : records.length === 0 ? (
        <div className="text-center py-12 text-slate-500 font-medium">No medical cards created.</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {records.map((med) => {
            const hasFollowUp = med.followUpDate && med.followUpDate !== "";
            return (
              <Card key={med.id} className="relative hover:shadow-md transition">
                <CardHeader className="bg-slate-50 border-b border-slate-100 p-4 flex flex-row items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{med.child?.name || "N/A"}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="h-3 w-3 text-aashray" /> {new Date(med.date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleEditClick(med)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500 hover:bg-rose-50" onClick={() => handleDelete(med.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3.5 text-sm">
                  <div>
                    <span className="text-xs text-slate-400 font-bold uppercase block">Diagnosis</span>
                    <span className="text-slate-800 font-semibold text-sm flex items-start gap-1 mt-0.5">
                      <BriefcaseMedical className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                      {med.diagnosis}
                    </span>
                  </div>

                  {med.symptoms && (
                    <div>
                      <span className="text-xs text-slate-400 font-bold uppercase block">Symptoms</span>
                      <span className="text-slate-700 text-xs">{med.symptoms}</span>
                    </div>
                  )}

                  {med.medicines && (
                    <div className="bg-teal-50/40 p-2.5 rounded border border-teal-100/50">
                      <span className="text-xs text-teal-700 font-bold uppercase block">Medicines</span>
                      <span className="text-slate-950 font-medium text-xs">{med.medicines}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 border-t pt-3">
                    <div>
                      <span className="text-xs text-slate-400 font-bold uppercase block">Doctor</span>
                      <span className="text-xs text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                        <Stethoscope className="h-3.5 w-3.5 text-slate-500" />
                        {med.doctorName}
                      </span>
                    </div>
                    {med.hospitalName && (
                      <div>
                        <span className="text-xs text-slate-400 font-bold uppercase block">Hospital</span>
                        <span className="text-xs text-slate-700 font-medium truncate block mt-0.5">{med.hospitalName}</span>
                      </div>
                    )}
                  </div>

                  {med.treatmentNotes && (
                    <div className="border-t pt-3">
                      <span className="text-xs text-slate-400 font-bold uppercase block">Care Notes</span>
                      <span className="text-xs text-slate-600 block italic mt-0.5">{med.treatmentNotes}</span>
                    </div>
                  )}

                  {hasFollowUp && (
                    <div className="rounded bg-rose-50 border border-rose-100 p-2 text-center text-xs text-rose-700 font-semibold">
                      Follow up scheduled: {new Date(med.followUpDate!).toLocaleDateString()}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
