package edu.klu.calendar.controller;

import edu.klu.calendar.entity.AcademicEvent;
import edu.klu.calendar.entity.CalendarDocument;
import edu.klu.calendar.repository.AcademicEventRepository;
import edu.klu.calendar.repository.CalendarDocumentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CalendarController {
    private final CalendarDocumentRepository docRepo;
    private final AcademicEventRepository eventRepo;

    public CalendarController(CalendarDocumentRepository docRepo, AcademicEventRepository eventRepo) {
        this.docRepo = docRepo;
        this.eventRepo = eventRepo;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP", "service", "kl-academic-calendar");
    }

    @GetMapping("/calendars")
    public List<CalendarDocument> getAllPublished() {
        return docRepo.findByStatusOrderByProgramAscCategoryLabelAsc("PUBLISHED");
    }

    @GetMapping("/calendars/btech")
    public List<CalendarDocument> getBtech() {
        return docRepo.findByProgramAndStatusOrderByCategoryLabelAsc("B.TECH", "PUBLISHED");
    }

    @GetMapping("/calendars/mtech")
    public List<CalendarDocument> getMtech() {
        return docRepo.findByProgramAndStatusOrderByCategoryLabelAsc("M.TECH", "PUBLISHED");
    }

    @GetMapping("/calendars/{id}")
    public ResponseEntity<CalendarDocument> getById(@PathVariable String id) {
        return docRepo.findById(id)
                .filter(d -> "PUBLISHED".equals(d.getStatus()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/calendars/{id}/events")
    public List<AcademicEvent> getEventsByCalendar(@PathVariable String id) {
        return eventRepo.findByCalendarIdOrderByStartDateAsc(id);
    }

    @GetMapping("/events/upcoming")
    public List<AcademicEvent> getUpcoming() {
        return eventRepo.findUpcoming(LocalDate.now());
    }

    @GetMapping("/events/search")
    public List<AcademicEvent> search(@RequestParam("q") String query) {
        return eventRepo.search(query);
    }
}
