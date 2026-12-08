package com.wis.backend.dto;

public class SelectIndianStationRequest {
    private String stationId;
    private String name;
    private String state;
    private String district;
    private double latitude;
    private double longitude;
    private double elevationM;

    public SelectIndianStationRequest() {}

    public String getStationId() { return stationId; }
    public void setStationId(String stationId) { this.stationId = stationId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public double getElevationM() { return elevationM; }
    public void setElevationM(double elevationM) { this.elevationM = elevationM; }
}
