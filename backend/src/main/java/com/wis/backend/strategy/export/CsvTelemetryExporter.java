package com.wis.backend.strategy.export;

import com.wis.backend.model.WeatherReadingPoint;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM & TEMPLATE METHOD PATTERN:
 * Concrete CSV exporter extending AbstractTelemetryExporter.
 */
@Component("csvExporter")
public class CsvTelemetryExporter extends AbstractTelemetryExporter {

    @Override
    protected void appendHeader(StringBuilder builder, WeatherStation station) {
        builder.append("timestamp,air_temp_c,ground_temp_c,baro_press_hpa,wind_speed_kmh,wind_dir_deg,wind_cardinal,sunshine_w_m2,rain_24h_mm\n");
    }

    @Override
    protected void appendBody(StringBuilder builder, WeatherStation station) {
        for (WeatherReadingPoint p : station.getHistory24h()) {
            builder.append(p.getTimestamp()).append(",")
                    .append(p.getAirTemperature()).append(",")
                    .append(p.getGroundTemperature()).append(",")
                    .append(p.getBarometricPressure()).append(",")
                    .append(p.getWindSpeed()).append(",")
                    .append(p.getWindDirection()).append(",")
                    .append(p.getWindDirectionCardinal()).append(",")
                    .append(p.getSunshineWattsM2()).append(",")
                    .append(p.getRainfall24hMm()).append("\n");
        }
    }

    @Override
    public String getContentType() {
        return "text/csv";
    }

    @Override
    public String getFileExtension() {
        return "csv";
    }
}
