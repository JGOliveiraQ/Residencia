package br.com.estocai;
import org.junit.jupiter.api.Test; import org.springframework.boot.test.context.SpringBootTest; import org.springframework.test.context.ActiveProfiles;
@SpringBootTest(classes = EstocaiApplication.class) @ActiveProfiles("test") class EstocaiApplicationTests { @Test void contextLoads() {} }
