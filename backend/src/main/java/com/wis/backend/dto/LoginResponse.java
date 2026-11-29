package com.wis.backend.dto;

import com.wis.backend.model.SystemUser;

public class LoginResponse {
    private String token;
    private SystemUser user;
    private String message;

    public LoginResponse() {}

    public LoginResponse(String token, SystemUser user, String message) {
        this.token = token;
        this.user = user;
        this.message = message;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public SystemUser getUser() { return user; }
    public void setUser(SystemUser user) { this.user = user; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
