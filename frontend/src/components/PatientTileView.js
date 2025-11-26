import { Heart, Droplets, Thermometer, Wind, Gauge, Activity, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import './PatientTileView.css';

const PatientTileView = ({ patients, onTileClick }) => {
  const getVitalStatus = (vital, value) => {
    const ranges = {
      heart_rate: { low: 60, high: 100 },
      oxygen_saturation: { low: 95, high: 100 },
      temperature: { low: 97.0, high: 99.5 },
      respiratory_rate: { low: 12, high: 20 },
      bp_systolic: { low: 90, high: 140 },
      bp_diastolic: { low: 60, high: 90 }
    };

    const range = ranges[vital];
    if (!range) return 'normal';
    if (value < range.low || value > range.high) return 'abnormal';
    return 'normal';
  };

  const hasAbnormalVitals = (vitals) => {
    return (
      getVitalStatus('heart_rate', vitals.heart_rate) === 'abnormal' ||
      getVitalStatus('respiratory_rate', vitals.respiratory_rate) === 'abnormal' ||
      getVitalStatus('oxygen_saturation', vitals.oxygen_saturation) === 'abnormal' ||
      getVitalStatus('bp_systolic', vitals.blood_pressure_systolic) === 'abnormal' ||
      getVitalStatus('temperature', vitals.temperature) === 'abnormal'
    );
  };

  if (!patients || patients.length === 0) {
    return (
      <div className="empty-tiles-state" data-testid="empty-tiles-state">
        <Activity size={64} strokeWidth={1.5} />
        <h2>No Patients Admitted</h2>
        <p>Click "Admit Patient" to add patients to the monitoring system</p>
      </div>
    );
  }

  return (
    <div className="patient-tiles-container" data-testid="patient-tiles-container">
      <div className="tiles-grid">
        {patients.map((patient) => {
          const hasAlert = hasAbnormalVitals(patient.vitals);
          return (
            <Card 
              key={patient.id} 
              className={`patient-tile ${hasAlert ? 'patient-tile-alert' : ''}`}
              onClick={() => onTileClick && onTileClick(patient)}
              data-testid={`patient-tile-${patient.bed_id}`}
            >
              {/* Tile Header */}
              <CardHeader className="tile-header">
                <div className="tile-header-top">
                  <div className="tile-bed-badge" data-testid="tile-bed-id">
                    <Activity size={14} />
                    {patient.bed_id}
                  </div>
                  {hasAlert && (
                    <div className="tile-alert-badge" data-testid="alert-badge">
                      <AlertCircle size={14} />
                      Alert
                    </div>
                  )}
                </div>
                <CardTitle className="tile-patient-name" data-testid="tile-patient-name">
                  {patient.patient_name}
                </CardTitle>
                <div className="tile-patient-meta">
                  <span data-testid="tile-patient-age">{patient.age}y</span>
                  <span className="meta-separator">•</span>
                  <span data-testid="tile-patient-gender">{patient.gender}</span>
                  <span className="meta-separator">•</span>
                  <span className="tile-diagnosis" data-testid="tile-patient-diagnosis">{patient.diagnosis}</span>
                </div>
              </CardHeader>

              {/* Vitals Grid */}
              <CardContent className="tile-vitals">
                {/* Heart Rate */}
                <div className={`tile-vital ${getVitalStatus('heart_rate', patient.vitals.heart_rate)}`}>
                  <div className="tile-vital-icon">
                    <Heart size={18} />
                  </div>
                  <div className="tile-vital-content">
                    <div className="tile-vital-label">Heart Rate</div>
                    <div className="tile-vital-value" data-testid="tile-hr-value">
                      {patient.vitals.heart_rate}
                      <span className="tile-vital-unit">bpm</span>
                    </div>
                  </div>
                </div>

                {/* Respiration */}
                <div className={`tile-vital ${getVitalStatus('respiratory_rate', patient.vitals.respiratory_rate)}`}>
                  <div className="tile-vital-icon">
                    <Wind size={18} />
                  </div>
                  <div className="tile-vital-content">
                    <div className="tile-vital-label">Respiration</div>
                    <div className="tile-vital-value" data-testid="tile-rr-value">
                      {patient.vitals.respiratory_rate}
                      <span className="tile-vital-unit">rpm</span>
                    </div>
                  </div>
                </div>

                {/* SpO2 */}
                <div className={`tile-vital ${getVitalStatus('oxygen_saturation', patient.vitals.oxygen_saturation)}`}>
                  <div className="tile-vital-icon">
                    <Droplets size={18} />
                  </div>
                  <div className="tile-vital-content">
                    <div className="tile-vital-label">SpO₂</div>
                    <div className="tile-vital-value" data-testid="tile-spo2-value">
                      {patient.vitals.oxygen_saturation}
                      <span className="tile-vital-unit">%</span>
                    </div>
                  </div>
                </div>

                {/* Blood Pressure */}
                <div className={`tile-vital ${getVitalStatus('bp_systolic', patient.vitals.blood_pressure_systolic)}`}>
                  <div className="tile-vital-icon">
                    <Gauge size={18} />
                  </div>
                  <div className="tile-vital-content">
                    <div className="tile-vital-label">Blood Pressure</div>
                    <div className="tile-vital-value" data-testid="tile-bp-value">
                      {patient.vitals.blood_pressure_systolic}/{patient.vitals.blood_pressure_diastolic}
                      <span className="tile-vital-unit">mmHg</span>
                    </div>
                  </div>
                </div>

                {/* Temperature */}
                <div className={`tile-vital ${getVitalStatus('temperature', patient.vitals.temperature)}`}>
                  <div className="tile-vital-icon">
                    <Thermometer size={18} />
                  </div>
                  <div className="tile-vital-content">
                    <div className="tile-vital-label">Temperature</div>
                    <div className="tile-vital-value" data-testid="tile-temp-value">
                      {patient.vitals.temperature}
                      <span className="tile-vital-unit">°F</span>
                    </div>
                  </div>
                </div>

                {/* Last Updated */}
                <div className="tile-timestamp">
                  <span className="timestamp-label">Updated:</span>
                  <span className="timestamp-value" data-testid="tile-timestamp">
                    {new Date(patient.vitals.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default PatientTileView;