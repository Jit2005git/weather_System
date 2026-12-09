package com.wis.backend.dto;

public class DataArchiveEntryRequest {
    private String timeLabel;
    private Double airTemperature;
    private Double groundTemperature;
    private Double barometricPressure;
    private Double windSpeed;
    private Double windDirection;
    private Double sunshineWattsM2;
    private Double sunshineHoursAccumulated;
    private Double rainfall24hMm;
    private Integer rawSampleCount;
    private Integer filteredNoiseCount;
    private String qcFlag; // QC-1 Verified, QC-2 Interpolated, QC-3 Corrected
    private String archiveNote;

    public DataArchiveEntryRequest() {}

    public String getTimeLabel() { return timeLabel; }
    public void setTimeLabel(String timeLabel) { this.timeLabel = timeLabel; }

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

    public Double getSunshineHoursAccumulated() { return sunshineHoursAccumulated; }
    public void setSunshineHoursAccumulated(Double sunshineHoursAccumulated) { this.sunshineHoursAccumulated = sunshineHoursAccumulated; }

    public Double getRainfall24hMm() { return rainfall24hMm; }
    public void setRainfall24hMm(Double rainfall24hMm) { this.rainfall24hMm = rainfall24hMm; }

    public Integer getRawSampleCount() { return rawSampleCount; }
    public void setRawSampleCount(Integer rawSampleCount) { this.rawSampleCount = rawSampleCount; }

    public Integer getFilteredNoiseCount() { return filteredNoiseCount; }
    public void setFilteredNoiseCount(Integer filteredNoiseCount) { this.filteredNoiseCount = filteredNoiseCount; }

    public String getQcFlag() { return qcFlag; }
    public void setQcFlag(String qcFlag) { this.qcFlag = qcFlag; }

    public String getArchiveNote() { return archiveNote; }
    public void setArchiveNote(String archiveNote) { this.archiveNote = archiveNote; }
}
