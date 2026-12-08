package com.wis.backend.dto;

public class EditStationDataRequest {
    private Double airTemperature;
    private Double groundTemperature;
    private Double barometricPressure;
    private Double windSpeed;
    private Double windDirection;
    private Double sunshineWattsM2;
    private Double rainfall24hMm;
    private String name;
    private String terrain;
    private Double elevationM;
    private String calibrationNote;

    public EditStationDataRequest() {}

    public Double getAirTemperature() { return airTemperature; }
    public void setAirTemperature(Double airTemperature) { this.airTemperature = airTemperature; }

    public Double getGroundTemperature() { return groundTemperature; }
    public void setGroundTemperature(Double groundTemperature) { this.groundTemperature = groundTemperature; }

    public Double getBarometricPressure() { return barometricPressure; }
    public void setBarometricPressure(Double barometricPressure) { this.barometricPressure = barometricPressure; }

    public Double getWindSpeed() { return windSpeed; }
    public void setWindSpeed(Double windSpeed) { this.windSpeed = windSpeed; }

    public Double getWindDirection() { return windDirection; }
    public void setWindDirection(Double windDirection) { this.windDirection = windDirection; }

    public Double getSunshineWattsM2() { return sunshineWattsM2; }
    public void setSunshineWattsM2(Double sunshineWattsM2) { this.sunshineWattsM2 = sunshineWattsM2; }

    public Double getRainfall24hMm() { return rainfall24hMm; }
    public void setRainfall24hMm(Double rainfall24hMm) { this.rainfall24hMm = rainfall24hMm; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getTerrain() { return terrain; }
    public void setTerrain(String terrain) { this.terrain = terrain; }

    public Double getElevationM() { return elevationM; }
    public void setElevationM(Double elevationM) { this.elevationM = elevationM; }

    public String getCalibrationNote() { return calibrationNote; }
    public void setCalibrationNote(String calibrationNote) { this.calibrationNote = calibrationNote; }
}
