package com.wis.backend.dto;

public class SwitchInstrumentRequest {
    private String instrumentType;
    private String targetId;

    public SwitchInstrumentRequest() {}

    public SwitchInstrumentRequest(String instrumentType, String targetId) {
        this.instrumentType = instrumentType;
        this.targetId = targetId;
    }

    public String getInstrumentType() { return instrumentType; }
    public void setInstrumentType(String instrumentType) { this.instrumentType = instrumentType; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }
}
