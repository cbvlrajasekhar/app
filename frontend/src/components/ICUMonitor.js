import { useState, useEffect } from 'react';
import './ICUMonitor.css';
import { Activity, Wifi, MonitorDot } from 'lucide-react';

const ICUMonitor = ({ patientData }) => {
  const [time, setTime] = useState(new Date());
  const [ecgPoints, setEcgPoints] = useState([]);
  const [breathPoints, setBreathPoints] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Generate ECG waveform points
    const generateECG = () => {
      const points = [];
      for (let i = 0; i < 100; i++) {
        let y = 50;
        if (i % 20 === 10) y = 20; // P wave
        if (i % 20 === 12) y = 80; // QRS complex spike
        if (i % 20 === 13) y = 40;
        if (i % 20 === 15) y = 60; // T wave
        points.push({ x: i, y });
      }
      return points;
    };

    // Generate breathing waveform points
    const generateBreath = () => {
      const points = [];
      for (let i = 0; i < 100; i++) {
        const y = 50 + Math.sin(i * 0.1) * 30;
        points.push({ x: i, y });
      }
      return points;
    };

    setEcgPoints(generateECG());
    setBreathPoints(generateBreath());

    const ecgInterval = setInterval(() => {
      setEcgPoints(prev => {
        const newPoints = [...prev];
        newPoints.shift();
        const lastX = newPoints[newPoints.length - 1].x;
        let newY = 50;
        const phase = lastX % 20;
        if (phase === 10) newY = 20;
        if (phase === 12) newY = 80;
        if (phase === 13) newY = 40;
        if (phase === 15) newY = 60;
        newPoints.push({ x: lastX + 1, y: newY });
        return newPoints;
      });
    }, 50);

    const breathInterval = setInterval(() => {
      setBreathPoints(prev => {
        const newPoints = [...prev];
        newPoints.shift();
        const lastX = newPoints[newPoints.length - 1].x;
        const newY = 50 + Math.sin(lastX * 0.1) * 30;
        newPoints.push({ x: lastX + 1, y: newY });
        return newPoints;
      });
    }, 100);

    return () => {
      clearInterval(ecgInterval);
      clearInterval(breathInterval);
    };
  }, []);

  const vitals = patientData?.vitals || {};
  const heartRate = vitals.heart_rate || 0;
  const respiratoryRate = vitals.respiratory_rate || 0;
  const spo2 = vitals.oxygen_saturation || 0;
  const bpSystolic = vitals.blood_pressure_systolic || 0;
  const bpDiastolic = vitals.blood_pressure_diastolic || 0;
  const lastUpdated = vitals.timestamp ? new Date(vitals.timestamp) : new Date();

  const createPath = (points) => {
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * 2} ${p.y}`).join(' ');
  };

  const getVitalStatus = (vital, value) => {
    const ranges = {
      hr: { min: 60, max: 100 },
      rr: { min: 12, max: 20 },
      spo2: { min: 95, max: 100 },
      sys: { min: 90, max: 140 },
      dia: { min: 60, max: 90 }
    };

    const range = ranges[vital];
    if (!range) return 'normal';
    if (value < range.min || value > range.max) return 'abnormal';
    return 'normal';
  };

  return (
    <div className="icu-monitor-container" data-testid="icu-monitor">
      {/* Header Bar */}
      <div className="icu-header">
        <div className="icu-header-left">
          <MonitorDot className="pulse-indicator" size={16} />
          <span className="monitoring-status">MONITORING • LIVE</span>
        </div>
        <div className="icu-header-center">
          <span className="patient-id" data-testid="icu-patient-id">
            {patientData?.bed_id || 'NO BED'} | {patientData?.patient_name || 'NO PATIENT'}
          </span>
        </div>
        <div className="icu-header-right">
          <span className="icu-time">{time.toLocaleTimeString()}</span>
        </div>
      </div>

      {/* Vitals Grid */}
      <div className="icu-vitals-grid">
        {/* Heart Rate with ECG */}
        <div className={`icu-vital-panel ${getVitalStatus('hr', heartRate)}`} data-testid="icu-hr-panel">
          <div className="vital-label">HEART RATE</div>
          <div className="vital-value-large" data-testid="icu-hr-value">
            {heartRate}
            <span className="vital-unit">bpm</span>
          </div>
          <svg className="ecg-waveform" viewBox="0 0 200 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ecgGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#00ff41" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#00ff41" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <path
              d={createPath(ecgPoints)}
              fill="none"
              stroke="url(#ecgGradient)"
              strokeWidth="2"
              className="ecg-line"
            />
          </svg>
          <div className="vital-timestamp">
            {lastUpdated.toLocaleTimeString()}
          </div>
        </div>

        {/* Respiration Rate with Breath Wave */}
        <div className={`icu-vital-panel ${getVitalStatus('rr', respiratoryRate)}`} data-testid="icu-rr-panel">
          <div className="vital-label">RESPIRATION</div>
          <div className="vital-value-large" data-testid="icu-rr-value">
            {respiratoryRate}
            <span className="vital-unit">rpm</span>
          </div>
          <svg className="breath-waveform" viewBox="0 0 200 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="breathGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#00ff41" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#00ff41" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <path
              d={createPath(breathPoints)}
              fill="none"
              stroke="url(#breathGradient)"
              strokeWidth="2.5"
              className="breath-line"
            />
          </svg>
          <div className="vital-timestamp">
            {lastUpdated.toLocaleTimeString()}
          </div>
        </div>

        {/* SpO2 with Saturation Bar */}
        <div className={`icu-vital-panel ${getVitalStatus('spo2', spo2)}`} data-testid="icu-spo2-panel">
          <div className="vital-label">SpO₂ SATURATION</div>
          <div className="vital-value-large" data-testid="icu-spo2-value">
            {spo2}
            <span className="vital-unit">%</span>
          </div>
          <div className="spo2-bar-container">
            <div className="spo2-bar-bg">
              <div 
                className="spo2-bar-fill" 
                style={{ width: `${spo2}%` }}
              >
                <div className="spo2-bar-glow"></div>
              </div>
            </div>
            <div className="spo2-scale">
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>
          <div className="vital-timestamp">
            {lastUpdated.toLocaleTimeString()}
          </div>
        </div>

        {/* Blood Pressure */}
        <div className={`icu-vital-panel ${getVitalStatus('sys', bpSystolic)}`} data-testid="icu-bp-panel">
          <div className="vital-label">BLOOD PRESSURE</div>
          <div className="bp-display">
            <div className="bp-sys" data-testid="icu-bp-sys">
              <span className="bp-label">SYS</span>
              <span className="bp-value">{bpSystolic}</span>
            </div>
            <div className="bp-separator">/</div>
            <div className="bp-dia" data-testid="icu-bp-dia">
              <span className="bp-label">DIA</span>
              <span className="bp-value">{bpDiastolic}</span>
            </div>
          </div>
          <div className="bp-unit">mmHg</div>
          <div className="vital-timestamp">
            {lastUpdated.toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Last Updated Info */}
      <div className="icu-info-bar">
        <div className="info-item">
          <span className="info-label">LAST UPDATED:</span>
          <span className="info-value" data-testid="icu-last-updated">
            {lastUpdated.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="icu-footer">
        <div className="footer-status">
          <Wifi size={14} className="wifi-icon" />
          <span>VITALS LINK OK</span>
        </div>
        <div className="footer-separator">•</div>
        <div className="footer-location">
          <Activity size={14} />
          <span>BEDSIDE MONITORING</span>
        </div>
        <div className="footer-separator">•</div>
        <div className="footer-device">
          <span>DEVICE ID: {patientData?.bed_id || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
};

export default ICUMonitor;