package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class SplitsmartApiApplicationTests {

    @LocalServerPort
    private int port;

    @Test
    void contextLoadsAndHealthEndpointResponds() {
        RestClient client = RestClient.create("http://localhost:" + port);
        ResponseEntity<String> health = client.get().uri("/api/v1/health").retrieve().toEntity(String.class);

        assertThat(health.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(health.getBody()).contains("splitsmart-api").contains("UP");
    }

    @Test
    void openApiAndSwaggerUiRespond() {
        RestClient client = RestClient.create("http://localhost:" + port);
        ResponseEntity<String> docs = client.get().uri("/v3/api-docs").retrieve().toEntity(String.class);
        ResponseEntity<String> swagger = client.get().uri("/swagger-ui/index.html").retrieve().toEntity(String.class);

        assertThat(docs.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(docs.getBody()).contains("SplitSmart API").contains("/api/v1/health");
        assertThat(swagger.getStatusCode()).isEqualTo(HttpStatus.OK);
    }
}
