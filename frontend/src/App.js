import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Activity, Heart, Droplets, Thermometer, Wind, Gauge, Plus, UserPlus, RefreshCw, Monitor, LayoutGrid, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import ICUMonitor from "@/components/ICUMonitor";
import PatientTileView from "@/components/PatientTileView";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [selectedBed, setSelectedBed] = useState("");
  const [patientData, setPatientData] = useState(null);
  const [allPatients, setAllPatients] = useState([]);
  const [occupiedBeds, setOccupiedBeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [viewMode, setViewMode] = useState("tiles"); // "dashboard", "tiles", or "icu"
  const [newPatient, setNewPatient] = useState({
    bed_id: "",
    patient_name: "",
    age: "",
    gender: "Male",
    diagnosis: "",
    admission_date: new Date().toISOString().split('T')[0],
    vitals: {
      heart_rate: 75,
      blood_pressure_systolic: 120,
      blood_pressure_diastolic: 80,
      oxygen_saturation: 98,
      temperature: 98.6,
      respiratory_rate: 16
    }
  });

  useEffect(() => {
    fetchAllPatients();
    fetchOccupiedBeds();
  }, []);

  const fetchAllPatients = async () => {
    try {
      const response = await axios.get(`${API}/patients`);
      setAllPatients(response.data);
    } catch (e) {
      console.error("Error fetching all patients:", e);
    }
  };

  const fetchOccupiedBeds = async () => {
    try {
      const response = await axios.get(`${API}/beds/occupied`);
      setOccupiedBeds(response.data.occupied_beds);
    } catch (e) {
      console.error("Error fetching occupied beds:", e);
    }
  };

  const fetchPatientData = async (bedId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/patients/bed/${bedId}`);
      setPatientData(response.data);
      toast.success(`Loaded patient data for Bed ${bedId}`);
    } catch (e) {
      console.error("Error fetching patient:", e);
      if (e.response?.status === 404) {
        toast.error("No patient found in this bed");
        setPatientData(null);
      } else {
        toast.error("Error loading patient data");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBedSelect = (bedId) => {
    setSelectedBed(bedId);
    fetchPatientData(bedId);
  };

  const handleTileClick = (patient) => {
    setSelectedBed(patient.bed_id);
    setPatientData(patient);
    setViewMode("dashboard");
    toast.success(`Viewing patient: ${patient.patient_name}`);
  };

  const handleAddPatient = async () => {
    try {
      await axios.post(`${API}/patients`, {
        ...newPatient,
        age: parseInt(newPatient.age)
      });
      toast.success("Patient admitted successfully");
      setIsAddPatientOpen(false);
      fetchAllPatients();
      fetchOccupiedBeds();
      if (newPatient.bed_id) {
        setSelectedBed(newPatient.bed_id);
        fetchPatientData(newPatient.bed_id);
      }
      setNewPatient({
        bed_id: "",
        patient_name: "",
        age: "",
        gender: "Male",
        diagnosis: "",
        admission_date: new Date().toISOString().split('T')[0],
        vitals: {
          heart_rate: 75,
          blood_pressure_systolic: 120,
          blood_pressure_diastolic: 80,
          oxygen_saturation: 98,
          temperature: 98.6,
          respiratory_rate: 16
        }
      });
    } catch (e) {
      console.error("Error adding patient:", e);
      toast.error(e.response?.data?.detail || "Error admitting patient");
    }
  };

  const handleRefresh = () => {
    if (selectedBed) {
      fetchPatientData(selectedBed);
    }
    fetchAllPatients();
    fetchOccupiedBeds();
    toast.success("Data refreshed");
  };

  const getVitalStatus = (vital, value) => {
    const ranges = {
      heart_rate: { low: 60, high: 100, critical_low: 40, critical_high: 120 },
      oxygen_saturation: { low: 95, high: 100, critical_low: 90, critical_high: 100 },
      temperature: { low: 97.0, high: 99.5, critical_low: 95.0, critical_high: 101.0 },
      respiratory_rate: { low: 12, high: 20, critical_low: 8, critical_high: 25 },
      bp_systolic: { low: 90, high: 140, critical_low: 80, critical_high: 160 },
      bp_diastolic: { low: 60, high: 90, critical_low: 50, critical_high: 100 }
    };

    const range = ranges[vital];
    if (!range) return "normal";

    if (value < range.critical_low || value > range.critical_high) return "critical";
    if (value < range.low || value > range.high) return "warning";
    return "normal";
  };

  // If ICU Monitor mode and patient selected, show ICU Monitor
  if (viewMode === "icu" && patientData) {
    return <ICUMonitor patientData={patientData} />;
  }

  // If Tiles view mode, show all patients in tiles
  if (viewMode === "tiles") {
    return (
      <div className="app-container">
        {/* Header */}
        <header className="header">
          <div className="header-content">
            <div className="header-left">
              <Activity className="header-icon" size={32} />
              <div>
                <h1 className="header-title">EMR Studio</h1>
                <p className="header-subtitle">All Patients Overview</p>
              </div>
            </div>
            <div className="header-actions">
              <Button 
                onClick={() => setViewMode("dashboard")} 
                variant="outline" 
                size="sm"
                data-testid="switch-to-dashboard-button"
              >
                <LayoutDashboard size={16} />
                Single View
              </Button>
              <Button onClick={handleRefresh} variant="outline" size="sm" data-testid="refresh-button">
                <RefreshCw size={16} />
                Refresh
              </Button>
              <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="add-patient-button">
                    <UserPlus size={16} />
                    Admit Patient
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Admit New Patient</DialogTitle>
                    <DialogDescription>Enter patient details and initial vitals</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Bed ID</Label>
                        <Input
                          data-testid="bed-id-input"
                          value={newPatient.bed_id}
                          onChange={(e) => setNewPatient({...newPatient, bed_id: e.target.value})}
                          placeholder="e.g., ICU-101"
                        />
                      </div>
                      <div>
                        <Label>Patient Name</Label>
                        <Input
                          data-testid="patient-name-input"
                          value={newPatient.patient_name}
                          onChange={(e) => setNewPatient({...newPatient, patient_name: e.target.value})}
                          placeholder="Full name"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Age</Label>
                        <Input
                          data-testid="age-input"
                          type="number"
                          value={newPatient.age}
                          onChange={(e) => setNewPatient({...newPatient, age: e.target.value})}
                        />
                      </div>
                      <div>
                        <Label>Gender</Label>
                        <Select value={newPatient.gender} onValueChange={(val) => setNewPatient({...newPatient, gender: val})}>
                          <SelectTrigger data-testid="gender-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Admission Date</Label>
                        <Input
                          data-testid="admission-date-input"
                          type="date"
                          value={newPatient.admission_date}
                          onChange={(e) => setNewPatient({...newPatient, admission_date: e.target.value})}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Diagnosis</Label>
                      <Input
                        data-testid="diagnosis-input"
                        value={newPatient.diagnosis}
                        onChange={(e) => setNewPatient({...newPatient, diagnosis: e.target.value})}
                        placeholder="Primary diagnosis"
                      />
                    </div>
                    <div className="pt-4">
                      <h3 className="font-semibold mb-3">Initial Vitals</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Heart Rate (bpm)</Label>
                          <Input
                            data-testid="heart-rate-input"
                            type="number"
                            value={newPatient.vitals.heart_rate}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, heart_rate: parseInt(e.target.value)}})}
                          />
                        </div>
                        <div>
                          <Label>O2 Saturation (%)</Label>
                          <Input
                            data-testid="o2-input"
                            type="number"
                            value={newPatient.vitals.oxygen_saturation}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, oxygen_saturation: parseInt(e.target.value)}})}
                          />
                        </div>
                        <div>
                          <Label>BP Systolic (mmHg)</Label>
                          <Input
                            data-testid="bp-systolic-input"
                            type="number"
                            value={newPatient.vitals.blood_pressure_systolic}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, blood_pressure_systolic: parseInt(e.target.value)}})}
                          />
                        </div>
                        <div>
                          <Label>BP Diastolic (mmHg)</Label>
                          <Input
                            data-testid="bp-diastolic-input"
                            type="number"
                            value={newPatient.vitals.blood_pressure_diastolic}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, blood_pressure_diastolic: parseInt(e.target.value)}})}
                          />
                        </div>
                        <div>
                          <Label>Temperature (°F)</Label>
                          <Input
                            data-testid="temperature-input"
                            type="number"
                            step="0.1"
                            value={newPatient.vitals.temperature}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, temperature: parseFloat(e.target.value)}})}
                          />
                        </div>
                        <div>
                          <Label>Respiratory Rate (breaths/min)</Label>
                          <Input
                            data-testid="respiratory-rate-input"
                            type="number"
                            value={newPatient.vitals.respiratory_rate}
                            onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, respiratory_rate: parseInt(e.target.value)}})}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsAddPatientOpen(false)} data-testid="cancel-button">
                      Cancel
                    </Button>
                    <Button onClick={handleAddPatient} data-testid="submit-patient-button">
                      Admit Patient
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        {/* Tiles View */}
        <PatientTileView patients={allPatients} onTileClick={handleTileClick} />
      </div>
    );
  }

  // Dashboard view (original single patient view)
  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="header-left">
            <Activity className="header-icon" size={32} />
            <div>
              <h1 className="header-title">EMR Studio</h1>
              <p className="header-subtitle">Patient Vitals Monitoring System</p>
            </div>
          </div>
          <div className="header-actions">
            <Button 
              onClick={() => setViewMode("tiles")} 
              variant="outline" 
              size="sm"
              data-testid="switch-to-tiles-button"
            >
              <LayoutGrid size={16} />
              All Patients
            </Button>
            {patientData && (
              <Button 
                onClick={() => setViewMode(viewMode === "dashboard" ? "icu" : "dashboard")} 
                variant="outline" 
                size="sm"
                data-testid="toggle-view-button"
              >
                <Monitor size={16} />
                {viewMode === "dashboard" ? "ICU Monitor" : "Dashboard"}
              </Button>
            )}
            <Button onClick={handleRefresh} variant="outline" size="sm" data-testid="refresh-button">
              <RefreshCw size={16} />
              Refresh
            </Button>
            <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="add-patient-button">
                  <UserPlus size={16} />
                  Admit Patient
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Admit New Patient</DialogTitle>
                  <DialogDescription>Enter patient details and initial vitals</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Bed ID</Label>
                      <Input
                        data-testid="bed-id-input"
                        value={newPatient.bed_id}
                        onChange={(e) => setNewPatient({...newPatient, bed_id: e.target.value})}
                        placeholder="e.g., ICU-101"
                      />
                    </div>
                    <div>
                      <Label>Patient Name</Label>
                      <Input
                        data-testid="patient-name-input"
                        value={newPatient.patient_name}
                        onChange={(e) => setNewPatient({...newPatient, patient_name: e.target.value})}
                        placeholder="Full name"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Age</Label>
                      <Input
                        data-testid="age-input"
                        type="number"
                        value={newPatient.age}
                        onChange={(e) => setNewPatient({...newPatient, age: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Gender</Label>
                      <Select value={newPatient.gender} onValueChange={(val) => setNewPatient({...newPatient, gender: val})}>
                        <SelectTrigger data-testid="gender-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Admission Date</Label>
                      <Input
                        data-testid="admission-date-input"
                        type="date"
                        value={newPatient.admission_date}
                        onChange={(e) => setNewPatient({...newPatient, admission_date: e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Diagnosis</Label>
                    <Input
                      data-testid="diagnosis-input"
                      value={newPatient.diagnosis}
                      onChange={(e) => setNewPatient({...newPatient, diagnosis: e.target.value})}
                      placeholder="Primary diagnosis"
                    />
                  </div>
                  <div className="pt-4">
                    <h3 className="font-semibold mb-3">Initial Vitals</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Heart Rate (bpm)</Label>
                        <Input
                          data-testid="heart-rate-input"
                          type="number"
                          value={newPatient.vitals.heart_rate}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, heart_rate: parseInt(e.target.value)}})}
                        />
                      </div>
                      <div>
                        <Label>O2 Saturation (%)</Label>
                        <Input
                          data-testid="o2-input"
                          type="number"
                          value={newPatient.vitals.oxygen_saturation}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, oxygen_saturation: parseInt(e.target.value)}})}
                        />
                      </div>
                      <div>
                        <Label>BP Systolic (mmHg)</Label>
                        <Input
                          data-testid="bp-systolic-input"
                          type="number"
                          value={newPatient.vitals.blood_pressure_systolic}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, blood_pressure_systolic: parseInt(e.target.value)}})}
                        />
                      </div>
                      <div>
                        <Label>BP Diastolic (mmHg)</Label>
                        <Input
                          data-testid="bp-diastolic-input"
                          type="number"
                          value={newPatient.vitals.blood_pressure_diastolic}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, blood_pressure_diastolic: parseInt(e.target.value)}})}
                        />
                      </div>
                      <div>
                        <Label>Temperature (°F)</Label>
                        <Input
                          data-testid="temperature-input"
                          type="number"
                          step="0.1"
                          value={newPatient.vitals.temperature}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, temperature: parseFloat(e.target.value)}})}
                        />
                      </div>
                      <div>
                        <Label>Respiratory Rate (breaths/min)</Label>
                        <Input
                          data-testid="respiratory-rate-input"
                          type="number"
                          value={newPatient.vitals.respiratory_rate}
                          onChange={(e) => setNewPatient({...newPatient, vitals: {...newPatient.vitals, respiratory_rate: parseInt(e.target.value)}})}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddPatientOpen(false)} data-testid="cancel-button">
                    Cancel
                  </Button>
                  <Button onClick={handleAddPatient} data-testid="submit-patient-button">
                    Admit Patient
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {/* Bed Selection Panel */}
        <div className="bed-panel">
          <h2 className="panel-title">Bed Selection</h2>
          <div className="bed-search">
            <Input
              data-testid="bed-search-input"
              placeholder="Enter Bed ID (e.g., ICU-101)"
              value={selectedBed}
              onChange={(e) => setSelectedBed(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleBedSelect(selectedBed)}
            />
            <Button onClick={() => handleBedSelect(selectedBed)} disabled={!selectedBed} data-testid="search-bed-button">
              Load Bed
            </Button>
          </div>
          
          {occupiedBeds.length > 0 && (
            <div className="occupied-beds">
              <h3 className="text-sm font-semibold mb-2">Occupied Beds</h3>
              <div className="bed-list">
                {occupiedBeds.map((bedId) => (
                  <button
                    key={bedId}
                    data-testid={`bed-${bedId}-button`}
                    className={`bed-item ${selectedBed === bedId ? 'active' : ''}`}
                    onClick={() => handleBedSelect(bedId)}
                  >
                    <Activity size={14} />
                    {bedId}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Patient Dashboard */}
        {loading ? (
          <div className="loading-state" data-testid="loading-indicator">
            <Activity className="animate-pulse" size={48} />
            <p>Loading patient data...</p>
          </div>
        ) : patientData ? (
          <div className="patient-dashboard" data-testid="patient-dashboard">
            {/* Patient Info Card */}
            <Card className="patient-info-card">
              <CardHeader>
                <CardTitle>Patient Information</CardTitle>
                <CardDescription>Bed {patientData.bed_id}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="patient-details">
                  <div>
                    <span className="detail-label">Name:</span>
                    <span className="detail-value" data-testid="patient-name">{patientData.patient_name}</span>
                  </div>
                  <div>
                    <span className="detail-label">Age:</span>
                    <span className="detail-value" data-testid="patient-age">{patientData.age} years</span>
                  </div>
                  <div>
                    <span className="detail-label">Gender:</span>
                    <span className="detail-value" data-testid="patient-gender">{patientData.gender}</span>
                  </div>
                  <div>
                    <span className="detail-label">Diagnosis:</span>
                    <span className="detail-value" data-testid="patient-diagnosis">{patientData.diagnosis}</span>
                  </div>
                  <div>
                    <span className="detail-label">Admitted:</span>
                    <span className="detail-value" data-testid="admission-date">{patientData.admission_date}</span>
                  </div>
                  <div>
                    <span className="detail-label">Last Updated:</span>
                    <span className="detail-value" data-testid="last-updated">
                      {new Date(patientData.vitals.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Vitals Grid */}
            <div className="vitals-grid">
              {/* Heart Rate */}
              <Card className={`vital-card ${getVitalStatus('heart_rate', patientData.vitals.heart_rate)}`}>
                <CardHeader className="vital-header">
                  <Heart className="vital-icon" size={24} />
                  <CardTitle className="vital-title">Heart Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="vital-value" data-testid="heart-rate-value">{patientData.vitals.heart_rate}</div>
                  <div className="vital-unit">bpm</div>
                  <div className="vital-range">Normal: 60-100</div>
                </CardContent>
              </Card>

              {/* Blood Pressure */}
              <Card className={`vital-card ${getVitalStatus('bp_systolic', patientData.vitals.blood_pressure_systolic)}`}>
                <CardHeader className="vital-header">
                  <Gauge className="vital-icon" size={24} />
                  <CardTitle className="vital-title">Blood Pressure</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="vital-value" data-testid="blood-pressure-value">
                    {patientData.vitals.blood_pressure_systolic}/{patientData.vitals.blood_pressure_diastolic}
                  </div>
                  <div className="vital-unit">mmHg</div>
                  <div className="vital-range">Normal: 90-140 / 60-90</div>
                </CardContent>
              </Card>

              {/* Oxygen Saturation */}
              <Card className={`vital-card ${getVitalStatus('oxygen_saturation', patientData.vitals.oxygen_saturation)}`}>
                <CardHeader className="vital-header">
                  <Droplets className="vital-icon" size={24} />
                  <CardTitle className="vital-title">O₂ Saturation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="vital-value" data-testid="oxygen-saturation-value">{patientData.vitals.oxygen_saturation}</div>
                  <div className="vital-unit">%</div>
                  <div className="vital-range">Normal: 95-100</div>
                </CardContent>
              </Card>

              {/* Temperature */}
              <Card className={`vital-card ${getVitalStatus('temperature', patientData.vitals.temperature)}`}>
                <CardHeader className="vital-header">
                  <Thermometer className="vital-icon" size={24} />
                  <CardTitle className="vital-title">Temperature</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="vital-value" data-testid="temperature-value">{patientData.vitals.temperature}</div>
                  <div className="vital-unit">°F</div>
                  <div className="vital-range">Normal: 97.0-99.5</div>
                </CardContent>
              </Card>

              {/* Respiratory Rate */}
              <Card className={`vital-card ${getVitalStatus('respiratory_rate', patientData.vitals.respiratory_rate)}`}>
                <CardHeader className="vital-header">
                  <Wind className="vital-icon" size={24} />
                  <CardTitle className="vital-title">Respiratory Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="vital-value" data-testid="respiratory-rate-value">{patientData.vitals.respiratory_rate}</div>
                  <div className="vital-unit">breaths/min</div>
                  <div className="vital-range">Normal: 12-20</div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="empty-state" data-testid="empty-state">
            <Activity size={64} strokeWidth={1.5} />
            <h2>No Patient Selected</h2>
            <p>Enter a bed ID or select from occupied beds to view patient vitals</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;