package com.wis.backend.model;

public class WeatherReadingPoint {
    private String timestamp;
    private String timeLabel;
    private double airTemperature;
    private double groundTemperature;
    private double barometricPressure;
    private double windSpeed;
    private double windDirection;
    private String windDirectionCardinal;
    private double sunshineWattsM2;
    private double sunshineHoursAccumulated;
    private double rainfall24hMm;
    private int rawSampleCount;
    private int filteredNoiseCount;

    public WeatherReadingPoint() {}

    public WeatherReadingPoint(String timestamp, String timeLabel, double airTemperature, double groundTemperature,
                               double barometricPressure, double windSpeed, double windDirection,
                               String windDirectionCardinal, double sunshineWattsM2, double sunshineHoursAccumulated,
                               double rainfall24hMm, int rawSampleCount, int filteredNoiseCount) {
        this.timestamp = timestamp;
        this.timeLabel = timeLabel;
        this.airTemperature = airTemperature;
        this.groundTemperature = groundTemperature;
        this.barometricPressure = barometricPressure;
        this.windSpeed = windSpeed;
        this.windDirection = windDirection;
        this.windDirectionCardinal = windDirectionCardinal;
        this.sunshineWattsM2 = sunshineWattsM2;
        this.sunshineHoursAccumulated = sunshineHoursAccumulated;
        this.rainfall24hMm = rainfall24hMm;
        this.rawSampleCount = rawSampleCount;
        this.filteredNoiseCount = filteredNoiseCount;
    }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getTimeLabel() { return timeLabel; }
    public void setTimeLabel(String timeLabel) { this.timeLabel = timeLabel; }

    public double getAirTemperature() { return airTemperature; }
    public void setAirTemperature(double airTemperature) { this.airTemperature = airTemperature; }

    public double getGroundTemperature() { return groundTemperature; }
    public void setGroundTemperature(double groundTemperature) { this.groundTemperature = groundTemperature; }

    public double getBarometricPressure() { return barometricPressure; }
    public void setBarometricPressure(double barometricPressure) { this.barometricPressure = barometricPressure; }

    public double getWindSpeed() { return windSpeed; }
    public void setWindSpeed(double windSpeed) { this.windSpeed = windSpeed; }

    public double getWindDirection() { return windDirection; }
    public void setWindDirection(double windDirection) { this.windDirection = windDirection; }

    public String getWindDirectionCardinal() { return windDirectionCardinal; }
    public void setWindDirectionCardinal(String windDirectionCardinal) { this.windDirectionCardinal = windDirectionCardinal; }

    public double getSunshineWattsM2() { return sunshineWattsM2; }
    public void setSunshineWattsM2(double sunshineWattsM2) { this.sunshineWattsM2 = sunshineWattsM2; }

    public double getSunshineHoursAccumulated() { return sunshineHoursAccumulated; }
    public void setSunshineHoursAccumulated(double sunshineHoursAccumulated) { this.sunshineHoursAccumulated = sunshineHoursAccumulated; }

    public double getRainfall24hMm() { return rainfall24hMm; }
    public void setRainfall24hMm(double rainfall24hMm) { this.rainfall24hMm = rainfall24hMm; }

    public int getRawSampleCount() { return rawSampleCount; }
    public void setRawSampleCount(int rawSampleCount) { this.rawSampleCount = rawSampleCount; }

    public int getFilteredNoiseCount() { return filteredNoiseCount; }
    public void setFilteredNoiseCount(int filteredNoiseCount) { this.filteredNoiseCount = filteredNoiseCount; }
}
