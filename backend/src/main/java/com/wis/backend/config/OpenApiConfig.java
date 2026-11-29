package com.wis.backend.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI weatherSystemOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Weather Information System (WIS) API")
                        .description("Enterprise RESTful API for Distributed Wilderness Weather Monitoring, Telemetry Archiving, Hybrid Power Microgrids & Satellite Uplinks")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Weather Information Systems Operations")
                                .email("operations@wis.gov"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0")));
    }
}
