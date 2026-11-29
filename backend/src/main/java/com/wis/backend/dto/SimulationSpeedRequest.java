package com.wis.backend.dto;

public class SimulationSpeedRequest {
    private int speed; // 1, 2, 5

    public SimulationSpeedRequest() {}

    public SimulationSpeedRequest(int speed) {
        this.speed = speed;
    }

    public int getSpeed() { return speed; }
    public void setSpeed(int speed) { this.speed = speed; }
}
