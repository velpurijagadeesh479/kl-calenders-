package edu.klu.calendar.repository;

import edu.klu.calendar.entity.CalendarDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CalendarDocumentRepository extends JpaRepository<CalendarDocument, String> {
    List<CalendarDocument> findByStatusOrderByProgramAscCategoryLabelAsc(String status);
    List<CalendarDocument> findByProgramAndStatusOrderByCategoryLabelAsc(String program, String status);
    List<CalendarDocument> findAllByOrderByUpdatedAtDesc();
}
