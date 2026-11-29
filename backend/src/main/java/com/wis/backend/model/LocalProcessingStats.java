package com.wis.backend.model;

public class LocalProcessingStats {
    private long samplesProcessedToday;
    private long outliersFilteredToday;
    private double bufferOccupancyPercent;
    private double averageLatencyMs;

    public LocalProcessingStats() {}

    public LocalProcessingStats(long samplesProcessedToday, long outliersFilteredToday,
                                double bufferOccupancyPercent, double averageLatencyMs) {
        this.samplesProcessedToday = samplesProcessedToday;
        this.outliersFilteredToday = outliersFilteredToday;
        this.bufferOccupancyPercent = bufferOccupancyPercent;
        this.averageLatencyMs = averageLatencyMs;
    }

    public long getSamplesProcessedToday() { return samplesProcessedToday; }
    public void setSamplesProcessedToday(long samplesProcessedToday) { this.samplesProcessedToday = samplesProcessedToday; }

    public long getOutliersFilteredToday() { return outliersFilteredToday; }
    public void setOutliersFilteredToday(long outliersFilteredToday) { this.outliersFilteredToday = outliersFilteredToday; }

    public double getBufferOccupancyPercent() { return bufferOccupancyPercent; }
    public void setBufferOccupancyPercent(double bufferOccupancyPercent) { this.bufferOccupancyPercent = bufferOccupancyPercent; }

    public double getAverageLatencyMs() { return averageLatencyMs; }
    public void setAverageLatencyMs(double averageLatencyMs) { this.averageLatencyMs = averageLatencyMs; }
}
