package com.wis.backend.dto;

public class MaintenanceEntryRequest {
    // Instrument calibration & health entry
    private String instrumentId;
    private String instrumentHealth; // operational, degraded, fault, offline
    private Double sampleRateHz;
    private Double minRange;
    private Double maxRange;
    private String lastCalibrated;
    private String instrumentNotes;

    // Power & satellite engineering setpoints
    private Double highWindCutoffThresholdKmh;
    private String constellation;
    private Double signalStrengthDbm;
    private Double snrDb;
    private Double transmissionBitrateKbps;

    // Optional manual hardware inspection / fault report entry
    private String faultSubsystem; // Instruments, Power System, Satellite Comms, Software Runtime
    private String faultSeverity;  // info, warning, critical
    private String faultCode;
    private String faultMessage;
    private String remediationAction;

    public MaintenanceEntryRequest() {}

    public String getInstrumentId() { return instrumentId; }
    public void setInstrumentId(String instrumentId) { this.instrumentId = instrumentId; }

    public String getInstrumentHealth() { return instrumentHealth; }
    public void setInstrumentHealth(String instrumentHealth) { this.instrumentHealth = instrumentHealth; }

    public Double getSampleRateHz() { return sampleRateHz; }
    public void setSampleRateHz(Double sampleRateHz) { this.sampleRateHz = sampleRateHz; }

    public Double getMinRange() { return minRange; }
    public void setMinRange(Double minRange) { this.minRange = minRange; }

    public Double getMaxRange() { return maxRange; }
    public void setMaxRange(Double maxRange) { this.maxRange = maxRange; }

    public String getLastCalibrated() { return lastCalibrated; }
    public void setLastCalibrated(String lastCalibrated) { this.lastCalibrated = lastCalibrated; }

    public String getInstrumentNotes() { return instrumentNotes; }
    public void setInstrumentNotes(String instrumentNotes) { this.instrumentNotes = instrumentNotes; }

    public Double getHighWindCutoffThresholdKmh() { return highWindCutoffThresholdKmh; }
    public void setHighWindCutoffThresholdKmh(Double highWindCutoffThresholdKmh) { this.highWindCutoffThresholdKmh = highWindCutoffThresholdKmh; }

    public String getConstellation() { return constellation; }
    public void setConstellation(String constellation) { this.constellation = constellation; }

    public Double getSignalStrengthDbm() { return signalStrengthDbm; }
    public void setSignalStrengthDbm(Double signalStrengthDbm) { this.signalStrengthDbm = signalStrengthDbm; }

    public Double getSnrDb() { return snrDb; }
    public void setSnrDb(Double snrDb) { this.snrDb = snrDb; }

    public Double getTransmissionBitrateKbps() { return transmissionBitrateKbps; }
    public void setTransmissionBitrateKbps(Double transmissionBitrateKbps) { this.transmissionBitrateKbps = transmissionBitrateKbps; }

    public String getFaultSubsystem() { return faultSubsystem; }
    public void setFaultSubsystem(String faultSubsystem) { this.faultSubsystem = faultSubsystem; }

    public String getFaultSeverity() { return faultSeverity; }
    public void setFaultSeverity(String faultSeverity) { this.faultSeverity = faultSeverity; }

    public String getFaultCode() { return faultCode; }
    public void setFaultCode(String faultCode) { this.faultCode = faultCode; }

    public String getFaultMessage() { return faultMessage; }
    public void setFaultMessage(String faultMessage) { this.faultMessage = faultMessage; }

    public String getRemediationAction() { return remediationAction; }
    public void setRemediationAction(String remediationAction) { this.remediationAction = remediationAction; }
}
