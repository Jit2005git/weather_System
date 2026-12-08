package com.wis.backend.weather;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.model.WeatherReadingPoint;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * ADAPTER / STRATEGY IMPLEMENTATION:
 * Connects to the public Open-Meteo Forecast & Geocoding APIs to retrieve
 * live meteorological observations and 24-hour historical series for India and global coordinates.
 */
@Component
public class OpenMeteoWeatherClient implements WeatherProviderClient {
    private static final Logger logger = LoggerFactory.getLogger(OpenMeteoWeatherClient.class);
    private static final String FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
    private static final String GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public OpenMeteoWeatherClient() {
        this.restClient = RestClient.create();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String getProviderName() {
        return "Open-Meteo Live API";
    }

    @Override
    public WeatherFetchResult fetchLiveWeather(double latitude, double longitude) {
        URI uri = UriComponentsBuilder.fromUriString(FORECAST_URL)
                .queryParam("latitude", latitude)
                .queryParam("longitude", longitude)
                .queryParam("current", "temperature_2m,surface_pressure,wind_speed_10m,wind_direction_10m,rain,shortwave_radiation")
                .queryParam("hourly", "temperature_2m,soil_temperature_0cm,surface_pressure,wind_speed_10m,wind_direction_10m,shortwave_radiation,rain")
                .queryParam("past_hours", 24)
                .queryParam("forecast_hours", 1)
                .queryParam("timezone", "Asia/Kolkata")
                .build()
                .toUri();

        String body = restClient.get()
                .uri(uri)
                .retrieve()
                .body(String.class);

        try {
            JsonNode root = objectMapper.readTree(body);
            double elevation = root.path("elevation").asDouble(0.0);
            JsonNode current = root.path("current");
            JsonNode hourly = root.path("hourly");

            List<WeatherReadingPoint> history = new ArrayList<>();
            JsonNode times = hourly.path("time");
            JsonNode temps = hourly.path("temperature_2m");
            JsonNode soilTemps = hourly.path("soil_temperature_0cm");
            JsonNode pressures = hourly.path("surface_pressure");
            JsonNode winds = hourly.path("wind_speed_10m");
            JsonNode windDirs = hourly.path("wind_direction_10m");
            JsonNode radiations = hourly.path("shortwave_radiation");
            JsonNode rains = hourly.path("rain");

            double cumulativeRain = 0.0;
            double sunshineHours = 0.0;
            double latestSoilTemp = 0.0;

            for (int i = 0; i < times.size(); i++) {
                String isoTime = times.get(i).asText();
                String timeLabel = isoTime.length() >= 16 ? isoTime.substring(11, 16) : isoTime;

                double airTemp = round1(temps.get(i).asDouble(0.0));
                double soilTemp = (soilTemps.isArray() && i < soilTemps.size() && !soilTemps.get(i).isNull())
                        ? round1(soilTemps.get(i).asDouble(airTemp - 1.5))
                        : round1(airTemp - 1.5);
                latestSoilTemp = soilTemp;

                double press = round1(pressures.get(i).asDouble(1013.2));
                double wind = round1(winds.get(i).asDouble(0.0));
                double windDir = windDirs.get(i).asDouble(0.0);
                double rad = Math.round(radiations.get(i).asDouble(0.0));
                double hourRain = rains.get(i).asDouble(0.0);

                cumulativeRain = round1(cumulativeRain + hourRain);
                if (rad >= 120.0) {
                    sunshineHours = round2(sunshineHours + 1.0);
                }

                history.add(new WeatherReadingPoint(
                        isoTime,
                        timeLabel,
                        airTemp,
                        soilTemp,
                        press,
                        wind,
                        windDir,
                        MockStationDataLoader.getCardinalDirection(windDir),
                        rad,
                        sunshineHours,
                        cumulativeRain,
                        120,
                        0
                ));
            }

            double curAirTemp = round1(current.path("temperature_2m").asDouble(
                    history.isEmpty() ? 0.0 : history.get(history.size() - 1).getAirTemperature()));
            double curPress = round1(current.path("surface_pressure").asDouble(1013.2));
            double curWind = round1(current.path("wind_speed_10m").asDouble(0.0));
            double curWindDir = current.path("wind_direction_10m").asDouble(0.0);
            double curRad = Math.round(current.path("shortwave_radiation").asDouble(0.0));
            double curRain = round1(Math.max(cumulativeRain, current.path("rain").asDouble(0.0)));

            WeatherReadingPoint latest = new WeatherReadingPoint(
                    Instant.now().toString(),
                    "Now",
                    curAirTemp,
                    latestSoilTemp,
                    curPress,
                    curWind,
                    curWindDir,
                    MockStationDataLoader.getCardinalDirection(curWindDir),
                    curRad,
                    sunshineHours,
                    curRain,
                    120,
                    0
            );

            return new WeatherFetchResult(latest, history, elevation, getProviderName());
        } catch (Exception e) {
            logger.error("Failed to parse Open-Meteo response for ({}, {}): {}", latitude, longitude, e.getMessage());
            throw new RuntimeException("Unable to parse Open-Meteo weather data: " + e.getMessage(), e);
        }
    }

    @Override
    public List<LocationSearchResult> searchLocations(String query) {
        return searchLocations(query, "IN");
    }

    @Override
    public List<LocationSearchResult> searchLocations(String query, String countryCode) {
        if (query == null || query.trim().length() < 2) {
            return Collections.emptyList();
        }

        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(GEOCODING_URL)
                .queryParam("name", query.trim())
                .queryParam("count", 10)
                .queryParam("language", "en")
                .queryParam("format", "json");

        if (countryCode != null && !countryCode.isBlank() && !"ALL".equalsIgnoreCase(countryCode)) {
            builder.queryParam("countryCode", countryCode.trim().toUpperCase());
        }

        URI uri = builder.build().encode().toUri();

        String body = restClient.get()
                .uri(uri)
                .retrieve()
                .body(String.class);

        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode results = root.path("results");
            if (!results.isArray()) {
                return Collections.emptyList();
            }

            List<LocationSearchResult> locations = new ArrayList<>();
            for (JsonNode item : results) {
                locations.add(new LocationSearchResult(
                        item.path("id").asLong(),
                        item.path("name").asText(),
                        item.path("latitude").asDouble(),
                        item.path("longitude").asDouble(),
                        item.path("elevation").asDouble(0.0),
                        item.path("country").asText("India"),
                        item.path("admin1").asText(""),
                        item.path("admin2").asText(""),
                        item.path("timezone").asText("Asia/Kolkata")
                ));
            }
            return locations;
        } catch (Exception e) {
            logger.error("Location search failed for query '{}': {}", query, e.getMessage());
            throw new RuntimeException("Location search failed: " + e.getMessage(), e);
        }
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
