import { Edit, Plus, Trash2, Calendar, FileText, GraduationCap, Users } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, Textarea, NativeSelect } from "../components/ui/form";
import { apiRequest } from "../lib/api";

interface ChildOption {
  id: string;
  name: string;
}

interface CaseStudy {
  id: string;
  childId: string;
  child: {
    name: string;
  };
  familyBackground: string | null;
  educationStatus: string | null;
  behaviourNotes: string | null;
  psychologicalNotes: string | null;
  progressNotes: string | null;
  counsellorNotes: string | null;
  rehabilitationNotes: string | null;
  createdAt: string;
}

export function CaseStudies() {
  const [children, setChildren] = useState<ChildOption[]>([]);
  const [records, setRecords] = useState<CaseStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [childId, setChildId] = useState("");
  const [familyBackground, setFamilyBackground] = useState("");
  const [educationStatus, setEducationStatus] = useState("");
  const [behaviourNotes, setBehaviourNotes] = useState("");
  const [psychologicalNotes, setPsychologicalNotes] = useState("");
  const [progressNotes, setProgressNotes] = useState("");
  const [counsellorNotes, setCounsellorNotes] = useState("");
  const [rehabilitationNotes, setRehabilitationNotes] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      // Load children options
      const childrenData = await apiRequest("/api/children?limit=100");
      setChildren(childrenData.data);
      if (childrenData.data.length > 0) {
        setChildId(childrenData.data[0].id);
      }

      // Load case study logs
      const data = await apiRequest<CaseStudy[]>("/api/case-studies");
      setRecords(data);
    } catch (err: any) {
      setError(err.message || "Failed to load case studies logs");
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
    setFamilyBackground("");
    setEducationStatus("");
    setBehaviourNotes("");
    setPsychologicalNotes("");
    setProgressNotes("");
    setCounsellorNotes("");
    setRehabilitationNotes("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      childId,
      familyBackground: familyBackground || null,
      educationStatus: educationStatus || null,
      behaviourNotes: behaviourNotes || null,
      psychologicalNotes: psychologicalNotes || null,
      progressNotes: progressNotes || null,
      counsellorNotes: counsellorNotes || null,
      rehabilitationNotes: rehabilitationNotes || null,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/case-studies/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Case study progress report updated.");
      } else {
        await apiRequest("/api/case-studies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New case study report saved.");
      }
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.message || "Error saving case study");
    }
  }

  function handleEditClick(c: CaseStudy) {
    setIsEdit(true);
    setEditId(c.id);
    setChildId(c.childId);
    setFamilyBackground(c.familyBackground || "");
    setEducationStatus(c.educationStatus || "");
    setBehaviourNotes(c.behaviourNotes || "");
    setPsychologicalNotes(c.psychologicalNotes || "");
    setProgressNotes(c.progressNotes || "");
    setCounsellorNotes(c.counsellorNotes || "");
    setRehabilitationNotes(c.rehabilitationNotes || "");
    setDialogOpen(true);
  }

  async function handleDelete(id: string) {
    if (confirm("Are you sure you want to delete this case study card?")) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/case-studies/${id}`, {
          method: "DELETE",
        });
        setSuccess("Case study deleted successfully");
        loadData();
      } catch (err: any) {
        setError(err.message || "Failed to delete case study");
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Case Studies"
        description="Maintain comprehensive files about child development progress, background history, behaviour, and counsellor reviews."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Create Case Record</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Case Record" : "Add New Case Study Record"}>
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
                  <div className="hidden sm:block" />
                  <Field label="Family Background" className="sm:col-span-2"><Textarea value={familyBackground} onChange={(e) => setFamilyBackground(e.target.value)} placeholder="History, siblings, parental details..." /></Field>
                  <Field label="Education Status" className="sm:col-span-2"><Input value={educationStatus} onChange={(e) => setEducationStatus(e.target.value)} placeholder="Current grade, schooling challenges, school name..." /></Field>
                  <Field label="Behaviour Observations" className="sm:col-span-2"><Textarea value={behaviourNotes} onChange={(e) => setBehaviourNotes(e.target.value)} placeholder="Interactions with peers, staff notes..." /></Field>
                  <Field label="Psychological Progress" className="sm:col-span-2"><Textarea value={psychologicalNotes} onChange={(e) => setPsychologicalNotes(e.target.value)} placeholder="Mental well-being, play therapy reviews..." /></Field>
                  <Field label="Rehabilitation Milestones" className="sm:col-span-2"><Textarea value={rehabilitationNotes} onChange={(e) => setRehabilitationNotes(e.target.value)} placeholder="Integration, health updates, self-reliance metrics..." /></Field>
                  <Field label="Counsellor Review Notes" className="sm:col-span-2"><Textarea value={counsellorNotes} onChange={(e) => setCounsellorNotes(e.target.value)} placeholder="Recommendations, therapy details..." /></Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Case File</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-500 font-medium">Loading case studies registry...</div>
      ) : records.length === 0 ? (
        <div className="text-center py-12 text-slate-500 font-medium">No case studies records logged.</div>
      ) : (
        <div className="space-y-6">
          {records.map((c) => (
            <Card key={c.id} className="relative hover:shadow-md transition">
              <CardHeader className="bg-slate-50 border-b border-slate-100 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg flex items-center justify-center">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{c.child?.name || "N/A"}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="h-3 w-3" /> Logged on {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditClick(c)}>
                    <Edit className="h-4 w-4 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500 hover:bg-rose-50" onClick={() => handleDelete(c.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3 text-sm">
                {c.familyBackground && (
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 font-bold uppercase flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" /> Family Background</span>
                    <p className="text-slate-800 text-xs leading-relaxed">{c.familyBackground}</p>
                  </div>
                )}
                
                {c.educationStatus && (
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 font-bold uppercase flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5 text-slate-400" /> Schooling & Education</span>
                    <p className="text-slate-800 text-xs leading-relaxed">{c.educationStatus}</p>
                  </div>
                )}

                {c.behaviourNotes && (
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 font-bold uppercase block">Behavioural Observations</span>
                    <p className="text-slate-800 text-xs leading-relaxed">{c.behaviourNotes}</p>
                  </div>
                )}

                {c.psychologicalNotes && (
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 font-bold uppercase block">Psychological Progress</span>
                    <p className="text-slate-800 text-xs leading-relaxed">{c.psychologicalNotes}</p>
                  </div>
                )}

                {c.rehabilitationNotes && (
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 font-bold uppercase block">Rehabilitation Milestones</span>
                    <p className="text-slate-800 text-xs leading-relaxed">{c.rehabilitationNotes}</p>
                  </div>
                )}

                {c.counsellorNotes && (
                  <div className="space-y-1 bg-indigo-50/30 p-3 rounded border border-indigo-100/50 md:col-span-2 lg:col-span-3">
                    <span className="text-xs text-indigo-700 font-bold uppercase block">Counsellor Review & Action Plan</span>
                    <p className="text-slate-900 text-xs leading-relaxed italic">"{c.counsellorNotes}"</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
