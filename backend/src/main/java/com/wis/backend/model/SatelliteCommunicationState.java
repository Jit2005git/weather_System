package com.wis.backend.model;

/**
 * ENCAPSULATION:
 * Orbital satellite transponder and telemetry buffer state.
 */
public class SatelliteCommunicationState {
    private String linkStatus; // connected, transmitting, searching, degraded, offline
    private String constellation; // e.g. Orbital-MetSat 4B
    private double signalStrengthDbm; // e.g. -78 dBm
    private double snrDb; // Signal to Noise Ratio
    private double uplinkFrequencyMhz;
    private double downlinkFrequencyMhz;
    private String lastUplinkTimestamp;
    private int nextPassCountdownSec;
    private int queuedPackets;
    private int packetsTransmittedTotal;
    private double transmissionBitrateKbps;

    public SatelliteCommunicationState() {}

    /**
     * ENCAPSULATION:
     * Enqueues a telemetry packet into the store-and-forward orbital uplink buffer.
     */
    public synchronized void bufferPacket() {
        this.queuedPackets++;
    }

    /**
     * ENCAPSULATION:
     * Executes orbital burst telemetry transmission and flushes queued packets.
     */
    public synchronized int burstSync() {
        int packetsFlushed = this.queuedPackets;
        this.packetsTransmittedTotal += packetsFlushed + 1;
        this.queuedPackets = 0;
        this.linkStatus = "connected";
        this.lastUplinkTimestamp = "Just now";
        return packetsFlushed;
    }

    /**
     * ENCAPSULATION:
     * Decrements countdown to next satellite line-of-sight pass window.
     */
    public synchronized void decrementCountdown() {
        this.nextPassCountdownSec = this.nextPassCountdownSec > 1 ? this.nextPassCountdownSec - 1 : 480;
    }

    public String getLinkStatus() { return linkStatus; }
    public void setLinkStatus(String linkStatus) { this.linkStatus = linkStatus; }

    public String getConstellation() { return constellation; }
    public void setConstellation(String constellation) { this.constellation = constellation; }

    public double getSignalStrengthDbm() { return signalStrengthDbm; }
    public void setSignalStrengthDbm(double signalStrengthDbm) { this.signalStrengthDbm = signalStrengthDbm; }

    public double getSnrDb() { return snrDb; }
    public void setSnrDb(double snrDb) { this.snrDb = snrDb; }

    public double getUplinkFrequencyMhz() { return uplinkFrequencyMhz; }
    public void setUplinkFrequencyMhz(double uplinkFrequencyMhz) { this.uplinkFrequencyMhz = uplinkFrequencyMhz; }

    public double getDownlinkFrequencyMhz() { return downlinkFrequencyMhz; }
    public void setDownlinkFrequencyMhz(double downlinkFrequencyMhz) { this.downlinkFrequencyMhz = downlinkFrequencyMhz; }

    public String getLastUplinkTimestamp() { return lastUplinkTimestamp; }
    public void setLastUplinkTimestamp(String lastUplinkTimestamp) { this.lastUplinkTimestamp = lastUplinkTimestamp; }

    public int getNextPassCountdownSec() { return nextPassCountdownSec; }
    public void setNextPassCountdownSec(int nextPassCountdownSec) { this.nextPassCountdownSec = nextPassCountdownSec; }

    public int getQueuedPackets() { return queuedPackets; }
    public void setQueuedPackets(int queuedPackets) { this.queuedPackets = queuedPackets; }

    public int getPacketsTransmittedTotal() { return packetsTransmittedTotal; }
    public void setPacketsTransmittedTotal(int packetsTransmittedTotal) { this.packetsTransmittedTotal = packetsTransmittedTotal; }

    public double getTransmissionBitrateKbps() { return transmissionBitrateKbps; }
    public void setTransmissionBitrateKbps(double transmissionBitrateKbps) { this.transmissionBitrateKbps = transmissionBitrateKbps; }
}
