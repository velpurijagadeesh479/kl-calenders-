package edu.klu.calendar.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.klu.calendar.entity.AcademicEvent;
import edu.klu.calendar.entity.CalendarDocument;
import edu.klu.calendar.repository.AcademicEventRepository;
import edu.klu.calendar.repository.CalendarDocumentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.nio.file.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.stream.Stream;

@Component
public class CalendarDataSeeder implements CommandLineRunner {
    private final CalendarDocumentRepository docRepo;
    private final AcademicEventRepository eventRepo;
    private final ObjectMapper mapper = new ObjectMapper();

    @Value("${app.storage.calendar-data-dir}")
    private String calendarDataDir;

    public CalendarDataSeeder(CalendarDocumentRepository docRepo, AcademicEventRepository eventRepo) {
        this.docRepo = docRepo;
        this.eventRepo = eventRepo;
    }

    @Override
    public void run(String... args) throws Exception {
        if (docRepo.count() > 0) return;

        Path root = Paths.get(calendarDataDir);
        if (!Files.exists(root)) return;

        try (Stream<Path> paths = Files.walk(root)) {
            paths.filter(p -> p.toString().endsWith(".json")).forEach(this::loadJsonFile);
        }
    }

    private void loadJsonFile(Path path) {
        try {
            JsonNode node = mapper.readTree(Files.newBufferedReader(path));
            CalendarDocument doc = new CalendarDocument();
            doc.setId(node.get("id").asText());
            doc.setTitle(node.get("title").asText());
            doc.setAcademicYear(node.get("academicYear").asText());
            doc.setProgram(node.get("program").asText());
            doc.setProgramLabel(node.get("programLabel").asText());
            doc.setCategory(node.get("category").asText());
            doc.setCategoryLabel(node.get("categoryLabel").asText());
            doc.setRegulation(node.path("regulation").asText(""));
            doc.setSourcePdf(node.path("sourcePdf").asText(""));
            doc.setStoragePath(path.toString());
            doc.setStatus(node.path("status").asText("PUBLISHED"));
            doc.setVersion(node.path("version").asText("1.0.0"));
            doc.setPublishedAt(LocalDateTime.now());
            doc.setUpdatedAt(LocalDateTime.now());
            docRepo.save(doc);

            for (JsonNode sem : node.path("semesters")) {
                String semCode = sem.path("code").asText();
                String semName = sem.path("name").asText();
                for (JsonNode ev : sem.path("events")) {
                    AcademicEvent event = new AcademicEvent(
                            doc.getId(),
                            semCode,
                            semName,
                            ev.path("title").asText(),
                            ev.path("description").asText(""),
                            LocalDate.parse(ev.path("startDate").asText()),
                            LocalDate.parse(ev.path("endDate").asText()),
                            ev.path("category").asText("ACADEMIC_EVENT")
                    );
                    eventRepo.save(event);
                }
            }
        } catch (Exception ex) {
            System.err.println("Failed to seed calendar JSON: " + path + " -> " + ex.getMessage());
        }
    }
}
