package edu.klu.calendar.repository;

import edu.klu.calendar.entity.AcademicEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface AcademicEventRepository extends JpaRepository<AcademicEvent, Long> {
    List<AcademicEvent> findByCalendarIdOrderByStartDateAsc(String calendarId);
    void deleteByCalendarId(String calendarId);

    @Query("SELECT e FROM AcademicEvent e WHERE e.endDate >= :today ORDER BY e.startDate ASC")
    List<AcademicEvent> findUpcoming(@Param("today") LocalDate today);

    @Query("SELECT e FROM AcademicEvent e WHERE LOWER(e.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(e.description) LIKE LOWER(CONCAT('%', :q, '%')) ORDER BY e.startDate ASC")
    List<AcademicEvent> search(@Param("q") String query);
}
