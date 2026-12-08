import java.util.*;

abstract class BaseInstrument { // abstraction + encapsulation
    private final String id, name;
    private int errorCount;
    private String health = "healthy";

    protected BaseInstrument(String id, String name) {
        this.id = id;
        this.name = name;
    }

    public abstract boolean validatePhysicalRange(double v);

    public boolean recordNewReading(double v) {
        if (validatePhysicalRange(v)) return true; // polymorphic call
        if (++errorCount >= 2) health = "degraded";
        return false;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getHealth() { return health; }
    public int getErrorCount() { return errorCount; }
}

class WindSpeedInstrument extends BaseInstrument { // inheritance
    WindSpeedInstrument(String id, String n) { super(id, n); }
    @Override
    public boolean validatePhysicalRange(double v) { return v >= 0 && v <= 250; }
}

class TemperatureInstrument extends BaseInstrument { // inheritance
    TemperatureInstrument(String id, String n) { super(id, n); }
    @Override
    public boolean validatePhysicalRange(double v) { return v >= -80 && v <= 70; }
}

class PowerSystemState { // encapsulated microgrid state
    private double turbineW = 150, solarW = 50, loadW = 40, netW = 160;
    private boolean heatingOn, hazard;

    private void recalc() { netW = turbineW + solarW - loadW; }

    public synchronized void toggleHeating() {
        heatingOn = !heatingOn;
        loadW += heatingOn ? 60 : -60;
        recalc();
    }

    public synchronized void engageHighWindCutoff() {
        turbineW = 0;
        hazard = true;
        recalc();
    }

    public boolean isHazard() { return hazard; }
    public double getNetW() { return netW; }
}

class WeatherStation {
    private final List<BaseInstrument> instruments = new ArrayList<>();
    private final PowerSystemState power = new PowerSystemState();

    WeatherStation(String id, String name) {
        System.out.println("Station " + id + " (" + name + ") created");
    }

    void addInstrument(BaseInstrument i) {
        instruments.add(i);
        System.out.println("Added instrument: " + i.getName() + " [" + i.getId() + "]");
    }

    void toggleHeating() {
        power.toggleHeating();
        System.out.printf("Heating toggled -> net power = %.1f W%n", power.getNetW());
    }

    void ingest(String instId, double v) {
        BaseInstrument i = instruments.stream().filter(x -> x.getId().equals(instId)).findFirst().get();
        if (i.recordNewReading(v)) {
            System.out.printf("[OK] %s = %.1f%n", i.getName(), v);
            if (i instanceof WindSpeedInstrument && v > 120) {
                power.engageHighWindCutoff();
                System.out.printf("!! High wind: turbine feathered, net power = %.1f W%n", power.getNetW());
            }
        } else {
            System.out.printf("[FAIL] %s rejected %.1f (errors=%d, health=%s)%n",
                    i.getName(), v, i.getErrorCount(), i.getHealth());
        }
    }

    String status() {
        boolean degraded = instruments.stream().anyMatch(x -> x.getHealth().equals("degraded"));
        return (degraded || power.isHazard()) ? "warning" : "normal";
    }
}

public class WeatherStationDemo {
    public static void main(String[] args) {
        WeatherStation ws = new WeatherStation("WS-01", "Bhatpara Ridge Station");
        ws.addInstrument(new WindSpeedInstrument("WS-ANEMO-1", "Anemometer"));
        ws.addInstrument(new TemperatureInstrument("TS-RTD-1", "RTD Probe"));
        ws.ingest("WS-ANEMO-1", 62.5);
        ws.ingest("TS-RTD-1", 31.2);
        ws.ingest("WS-ANEMO-1", 310.0); // out of range
        ws.ingest("WS-ANEMO-1", 400.0); // out of range, health degrades
        ws.toggleHeating();
        ws.ingest("WS-ANEMO-1", 140.0); // triggers high-wind cut-off
        System.out.println("Station status: " + ws.status());
    }
}
