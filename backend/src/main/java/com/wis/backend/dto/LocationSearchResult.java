package com.wis.backend.dto;

public class LocationSearchResult {
    private long id;
    private String name;
    private double latitude;
    private double longitude;
    private double elevation;
    private String country;
    private String admin1; // State / UT
    private String admin2; // District
    private String timezone;

    public LocationSearchResult() {}

    public LocationSearchResult(long id, String name, double latitude, double longitude,
                                double elevation, String country, String admin1, String admin2, String timezone) {
        this.id = id;
        this.name = name;
        this.latitude = latitude;
        this.longitude = longitude;
        this.elevation = elevation;
        this.country = country;
        this.admin1 = admin1;
        this.admin2 = admin2;
        this.timezone = timezone;
    }

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public double getElevation() { return elevation; }
    public void setElevation(double elevation) { this.elevation = elevation; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public String getAdmin1() { return admin1; }
    public void setAdmin1(String admin1) { this.admin1 = admin1; }

    public String getAdmin2() { return admin2; }
    public void setAdmin2(String admin2) { this.admin2 = admin2; }

    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
}
