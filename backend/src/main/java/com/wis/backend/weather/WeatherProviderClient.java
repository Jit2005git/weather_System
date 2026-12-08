package com.wis.backend.weather;

import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.model.WeatherReadingPoint;

import java.util.List;

/**
 * ABSTRACTION & ADAPTER/STRATEGY PATTERN:
 * Contract for external meteorological API providers (e.g., Open-Meteo, IMD / OpenWeather).
 */
public interface WeatherProviderClient {
    String getProviderName();

    WeatherFetchResult fetchLiveWeather(double latitude, double longitude);

    List<LocationSearchResult> searchLocations(String query);

    List<LocationSearchResult> searchLocations(String query, String countryCode);

    class WeatherFetchResult {
        private final WeatherReadingPoint latestReading;
        private final List<WeatherReadingPoint> history24h;
        private final double elevationM;
        private final String providerName;

        public WeatherFetchResult(WeatherReadingPoint latestReading,
                                  List<WeatherReadingPoint> history24h,
                                  double elevationM,
                                  String providerName) {
            this.latestReading = latestReading;
            this.history24h = history24h;
            this.elevationM = elevationM;
            this.providerName = providerName;
        }

        public WeatherReadingPoint getLatestReading() { return latestReading; }
        public List<WeatherReadingPoint> getHistory24h() { return history24h; }
        public double getElevationM() { return elevationM; }
        public String getProviderName() { return providerName; }
    }
}
