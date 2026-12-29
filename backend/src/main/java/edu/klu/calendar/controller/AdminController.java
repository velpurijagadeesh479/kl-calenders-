package edu.klu.calendar.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.klu.calendar.entity.AcademicEvent;
import edu.klu.calendar.entity.CalendarDocument;
import edu.klu.calendar.entity.GitHubSyncLog;
import edu.klu.calendar.repository.AcademicEventRepository;
import edu.klu.calendar.repository.CalendarDocumentRepository;
import edu.klu.calendar.security.JwtService;
import edu.klu.calendar.service.GitHubSyncService;
import edu.klu.calendar.service.PdfExtractionService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final JwtService jwtService;
    private final CalendarDocumentRepository docRepo;
    private final AcademicEventRepository eventRepo;
    private final PdfExtractionService pdfService;
    private final GitHubSyncService gitHubSyncService;
    private final ObjectMapper mapper = new ObjectMapper().findAndRegisterModules();

    @Value("${app.admin.default-username}")
    private String adminUser;
    @Value("${app.admin.default-password}")
    private String adminPassword;

    public AdminController(JwtService jwtService, CalendarDocumentRepository docRepo,
                           AcademicEventRepository eventRepo, PdfExtractionService pdfService,
                           GitHubSyncService gitHubSyncService) {
        this.jwtService = jwtService;
        this.docRepo = docRepo;
        this.eventRepo = eventRepo;
        this.pdfService = pdfService;
        this.gitHubSyncService = gitHubSyncService;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(@RequestBody Map<String, String> body) {
        String user = body.getOrDefault("username", "");
        String pass = body.getOrDefault("password", "");
        if (adminUser.equals(user) && adminPassword.equals(pass)) {
            String token = jwtService.generateToken(user, "ADMIN");
            return ResponseEntity.ok(Map.of("token", token, "username", user, "role", "ADMIN"));
        }
        return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
    }

    @GetMapping("/calendars")
    public List<CalendarDocument> allCalendars() {
        return docRepo.findAllByOrderByUpdatedAtDesc();
    }

    @PostMapping("/calendars/upload")
    public ResponseEntity<Map<String, Object>> uploadPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "program", defaultValue = "B.TECH") String program,
            @RequestParam(value = "category", defaultValue = "custom") String category,
            @RequestParam(value = "academicYear", defaultValue = "2026-27") String academicYear) throws Exception {
        if (file.isEmpty() || !Objects.requireNonNullElse(file.getOriginalFilename(), "").toLowerCase().endsWith(".pdf")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only valid PDF files are accepted."));
        }
        Map<String, Object> extraction = pdfService.extract(file.getBytes(), file.getOriginalFilename());
        extraction.put("program", program);
        extraction.put("category", category);
        extraction.put("academicYear", academicYear);
        extraction.put("status", "DRAFT");
        return ResponseEntity.ok(extraction);
    }

    @PostMapping("/calendars/{id}/approve")
    public ResponseEntity<CalendarDocument> approve(@PathVariable String id) {
        return docRepo.findById(id).map(doc -> {
            doc.setStatus("APPROVED");
            doc.setUpdatedAt(LocalDateTime.now());
            return ResponseEntity.ok(docRepo.save(doc));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/calendars/{id}/publish")
    public ResponseEntity<Map<String, Object>> publish(@PathVariable String id) throws Exception {
        Optional<CalendarDocument> opt = docRepo.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        CalendarDocument doc = opt.get();
        doc.setStatus("PUBLISHED");
        doc.setPublishedAt(LocalDateTime.now());
        doc.setUpdatedAt(LocalDateTime.now());
        docRepo.save(doc);

        List<AcademicEvent> events = eventRepo.findByCalendarIdOrderByStartDateAsc(id);
        String json = mapper.writerWithDefaultPrettyPrinter().writeValueAsString(
                Map.of("calendar", doc, "events", events));
        String repoPath = "calendar-data/" + doc.getProgram().toLowerCase().replace(".", "") + "/" + doc.getId() + ".json";
        GitHubSyncLog syncLog = gitHubSyncService.syncJsonFile(id, repoPath, json, "Publish calendar " + doc.getTitle());

        return ResponseEntity.ok(Map.of("calendar", doc, "githubSync", syncLog));
    }

    @PutMapping("/events/{id}")
    public ResponseEntity<AcademicEvent> updateEvent(@PathVariable Long id, @RequestBody AcademicEvent updated) {
        return eventRepo.findById(id).map(ev -> {
            ev.setTitle(updated.getTitle());
            ev.setDescription(updated.getDescription());
            ev.setStartDate(updated.getStartDate());
            ev.setEndDate(updated.getEndDate());
            ev.setEventDate(updated.getStartDate());
            ev.setCategory(updated.getCategory());
            ev.setLastUpdated(LocalDateTime.now());
            return ResponseEntity.ok(eventRepo.save(ev));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/events/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable Long id) {
        if (!eventRepo.existsById(id)) return ResponseEntity.notFound().build();
        eventRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/github/sync")
    public GitHubSyncLog manualSync(@RequestParam("calendarId") String calendarId) throws Exception {
        CalendarDocument doc = docRepo.findById(calendarId).orElseThrow();
        List<AcademicEvent> events = eventRepo.findByCalendarIdOrderByStartDateAsc(calendarId);
        String json = mapper.writerWithDefaultPrettyPrinter().writeValueAsString(
                Map.of("calendar", doc, "events", events));
        String repoPath = "calendar-data/" + doc.getProgram().toLowerCase().replace(".", "") + "/" + doc.getId() + ".json";
        return gitHubSyncService.syncJsonFile(calendarId, repoPath, json, "Manual sync: " + doc.getTitle());
    }

    @GetMapping("/github/status")
    public List<GitHubSyncLog> githubStatus() {
        return gitHubSyncService.recentLogs();
    }
}
