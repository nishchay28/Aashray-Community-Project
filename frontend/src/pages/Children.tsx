import { Edit, Plus, Trash2, Search, Eye, Stethoscope, FileText } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { Field, Input, NativeSelect } from "../components/ui/form";
import { Table, TableWrap, Td, Th } from "../components/ui/table";
import { apiRequest } from "../lib/api";
import { localDateInputValue } from "../lib/utils";

interface ChildRecord {
  id: string;
  name: string;
  gender: string;
  dob: string;
  admissionDate: string;
  guardianName: string | null;
  guardianContact: string | null;
  bloodGroup: string | null;
  status: string;
  medicalRecords?: { id: string; date: string; diagnosis: string }[];
}

export function Children() {
  const [records, setRecords] = useState<ChildRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dialog & Form states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Male");
  const [dob, setDob] = useState("2018-01-01");
  const [admissionDate, setAdmissionDate] = useState(localDateInputValue);
  const [guardianName, setGuardianName] = useState("");
  const [guardianContact, setGuardianContact] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [status, setStatus] = useState("Active");

  // Profile Drawer State
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedChild, setSelectedChild] = useState<any>(null);

  async function loadChildren() {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/children?search=${search}&page=${page}&limit=10`);
      setRecords(data.data);
      setTotal(data.pagination.total);
    } catch (err: any) {
      setError(err.message || "Failed to load children records");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadChildren();
  }, [search, page]);

  function resetForm() {
    setIsEdit(false);
    setEditId("");
    setId("");
    setName("");
    setGender("Male");
    setDob("2018-01-01");
    setAdmissionDate(localDateInputValue());
    setGuardianName("");
    setGuardianContact("");
    setBloodGroup("O+");
    setStatus("Active");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const payload = {
      id: isEdit ? editId : id || undefined,
      name,
      gender,
      dob,
      admissionDate,
      guardianName: guardianName || null,
      guardianContact: guardianContact || null,
      bloodGroup: bloodGroup || null,
      status,
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/children/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Child profile updated successfully");
      } else {
        await apiRequest("/api/children", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Child profile created successfully");
      }
      setDialogOpen(false);
      resetForm();
      loadChildren();
    } catch (err: any) {
      setError(err.message || "Error saving child details");
    }
  }

  function handleEditClick(c: ChildRecord) {
    setIsEdit(true);
    setEditId(c.id);
    setId(c.id);
    setName(c.name);
    setGender(c.gender);
    setDob(c.dob);
    setAdmissionDate(c.admissionDate);
    setGuardianName(c.guardianName || "");
    setGuardianContact(c.guardianContact || "");
    setBloodGroup(c.bloodGroup || "O+");
    setStatus(c.status);
    setDialogOpen(true);
  }

  async function handleViewProfile(id: string) {
    try {
      const details = await apiRequest(`/api/children/${id}`);
      setSelectedChild(details);
      setProfileOpen(true);
    } catch (err: any) {
      setError(err.message || "Failed to load child profile details");
    }
  }

  async function handleDelete(id: string, cname: string) {
    if (confirm(`Are you sure you want to delete profile for ${cname}?`)) {
      setError("");
      setSuccess("");
      try {
        await apiRequest(`/api/children/${id}`, {
          method: "DELETE",
        });
        setSuccess("Child profile deleted");
        loadChildren();
      } catch (err: any) {
        setError(err.message || "Failed to delete profile");
      }
    }
  }

  function getAge(birthDateStr: string) {
    const birth = new Date(birthDateStr);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age -= 1;
    return age;
  }

  return (
    <>
      <PageHeader
        title="Children Profiles"
        description="Manage child registration, admission details, blood groups, and access their medical/counselling logs."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="h-4 w-4" />Register Child</Button>
            </DialogTrigger>
            <DialogContent title={isEdit ? "Edit Profile Settings" : "New Child Registration"}>
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2 max-h-[60vh] overflow-y-auto p-1">
                  {!isEdit && (
                    <Field label="Child ID (Optional)"><Input value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. CH-005" /></Field>
                  )}
                  <Field label="Full Name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
                  <Field label="Gender">
                    <NativeSelect value={gender} onChange={(e) => setGender(e.target.value)}>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Blood Group">
                    <NativeSelect value={bloodGroup || "O+"} onChange={(e) => setBloodGroup(e.target.value)}>
                      <option>A+</option>
                      <option>A-</option>
                      <option>B+</option>
                      <option>B-</option>
                      <option>AB+</option>
                      <option>AB-</option>
                      <option>O+</option>
                      <option>O-</option>
                    </NativeSelect>
                  </Field>
                  <Field label="Date of Birth"><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required /></Field>
                  <Field label="Admission Date"><Input type="date" value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} required /></Field>
                  <Field label="Guardian Name"><Input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} /></Field>
                  <Field label="Guardian Contact"><Input value={guardianContact} onChange={(e) => setGuardianContact(e.target.value)} /></Field>
                  <Field label="Current Status" className="sm:col-span-2">
                    <NativeSelect value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option>Active</option>
                      <option>Schooling</option>
                      <option>Rehabilitated</option>
                      <option>Other</option>
                    </NativeSelect>
                  </Field>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Profile</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600 font-medium mb-4">{error}</div>}
      {success && <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-700 font-medium mb-4">{success}</div>}

      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search children by ID, name or status..."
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
            <div className="text-center py-12 text-slate-500 font-medium">Loading children profiles...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">No children found.</div>
          ) : (
            <>
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Child ID</Th>
                      <Th>Name</Th>
                      <Th>Gender</Th>
                      <Th>Age</Th>
                      <Th>Admission Date</Th>
                      <Th>Status</Th>
                      <Th>Last Medical Observation</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((c) => (
                      <tr key={c.id}>
                        <Td className="font-semibold text-slate-900">{c.id}</Td>
                        <Td className="font-medium text-slate-900">{c.name}</Td>
                        <Td>{c.gender}</Td>
                        <Td>{getAge(c.dob)} yrs</Td>
                        <Td>{new Date(c.admissionDate).toLocaleDateString()}</Td>
                        <Td>
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            c.status === "Active" ? "bg-teal-50 text-teal-700" : c.status === "Schooling" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-750"
                          }`}>
                            {c.status}
                          </span>
                        </Td>
                        <Td className="text-slate-600 max-w-[200px] truncate">
                          {c.medicalRecords && c.medicalRecords.length > 0 ? (
                            `${c.medicalRecords[0].diagnosis} (${new Date(c.medicalRecords[0].date).toLocaleDateString()})`
                          ) : (
                            "None recorded"
                          )}
                        </Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleViewProfile(c.id)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleEditClick(c)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(c.id, c.name)}>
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
                <span className="text-sm text-slate-500">Total {total} children</span>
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

      {/* Profile Detail Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent title="Child Portfolio Profile">
          {selectedChild && (
            <div className="space-y-5 text-sm max-h-[75vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Child ID</p>
                  <p className="text-base font-bold text-slate-900">{selectedChild.id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Blood Group</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.bloodGroup || "Not recorded"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Full Name</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Gender / Age</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.gender} ({getAge(selectedChild.dob)} yrs)</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Admission Date</p>
                  <p className="text-base font-semibold text-slate-900">{new Date(selectedChild.admissionDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Care Status</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.status}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Guardian Name</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.guardianName || "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Guardian Contact</p>
                  <p className="text-base font-semibold text-slate-900">{selectedChild.guardianContact || "N/A"}</p>
                </div>
              </div>

              {/* Medical Tab */}
              <div>
                <p className="text-sm font-bold text-slate-950 mb-2.5 flex items-center gap-1.5 border-b pb-1">
                  <Stethoscope className="h-4.5 w-4.5 text-teal-600" /> Medical Logs Timeline
                </p>
                {selectedChild.medicalRecords?.length === 0 ? (
                  <p className="text-slate-500 text-xs py-2 italic">No medical events logged.</p>
                ) : (
                  <div className="space-y-3 pl-2 border-l border-teal-100 ml-2">
                    {selectedChild.medicalRecords.map((med: any) => (
                      <div key={med.id} className="relative pl-4">
                        <div className="absolute -left-[13px] top-[5px] h-2.5 w-2.5 rounded-full bg-teal-500 border border-white" />
                        <p className="text-xs text-slate-500 font-medium">{med.date} (Doctor: {med.doctorName})</p>
                        <p className="text-sm font-semibold text-slate-900">{med.diagnosis}</p>
                        {med.medicines && <p className="text-xs text-slate-600">Prescription: {med.medicines}</p>}
                        {med.treatmentNotes && <p className="text-xs text-slate-500 italic mt-0.5">{med.treatmentNotes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Case Studies Tab */}
              <div>
                <p className="text-sm font-bold text-slate-950 mb-2.5 flex items-center gap-1.5 border-b pb-1">
                  <FileText className="h-4.5 w-4.5 text-indigo-600" /> Counselling & Case File Progress
                </p>
                {selectedChild.caseStudies?.length === 0 ? (
                  <p className="text-slate-500 text-xs py-2 italic">No case study reports available.</p>
                ) : (
                  <div className="space-y-4">
                    {selectedChild.caseStudies.map((study: any, idx: number) => (
                      <div key={study.id} className="bg-slate-50 p-3.5 rounded-lg border border-slate-100 space-y-2">
                        <p className="text-xs text-slate-400 font-semibold">Report #{selectedChild.caseStudies.length - idx} (Logged {new Date(study.createdAt).toLocaleDateString()})</p>
                        {study.familyBackground && (
                          <div>
                            <span className="text-xs text-slate-500 font-semibold block uppercase">Background</span>
                            <span className="text-xs text-slate-800">{study.familyBackground}</span>
                          </div>
                        )}
                        {study.behaviourNotes && (
                          <div>
                            <span className="text-xs text-slate-500 font-semibold block uppercase">Behavioural Observations</span>
                            <span className="text-xs text-slate-800">{study.behaviourNotes}</span>
                          </div>
                        )}
                        {study.counsellorNotes && (
                          <div className="pt-1 border-t border-slate-200">
                            <span className="text-xs text-indigo-600 font-bold block uppercase">Counsellor Guidance</span>
                            <span className="text-xs text-slate-800 italic">{study.counsellorNotes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2 border-t mt-4">
                <Button onClick={() => setProfileOpen(false)}>Close Profile</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
