package com.wis.backend.dto;

public class DeployModuleRequest {
    private String moduleId;

    public DeployModuleRequest() {}

    public DeployModuleRequest(String moduleId) {
        this.moduleId = moduleId;
    }

    public String getModuleId() { return moduleId; }
    public void setModuleId(String moduleId) { this.moduleId = moduleId; }
}
