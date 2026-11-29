package com.wis.backend.service;

/**
 * ABSTRACTION:
 * Simulation service contract.
 */
public interface ISimulationService {
    void start();
    void shutdown();
    void setSimulating(boolean simulating);
    void setSpeed(int speed);
    boolean isSimulating();
    int getSpeed();
}
