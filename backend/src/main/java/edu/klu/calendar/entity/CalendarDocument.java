package edu.klu.calendar.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "calendar_documents")
public class CalendarDocument {
    @Id
    private String id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 20)
    private String academicYear;

    @Column(nullable = false, length = 20)
    private String program; // B.TECH or M.TECH

    @Column(nullable = false, length = 50)
    private String programLabel;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(nullable = false, length = 150)
    private String categoryLabel;

    private String regulation;
    private String sourcePdf;
    private String storagePath;

    @Column(nullable = false, length = 30)
    private String status = "PUBLISHED"; // DRAFT, APPROVED, PUBLISHED, ARCHIVED

    @Column(nullable = false, length = 30)
    private String version = "1.0.0";

    private LocalDateTime publishedAt;
    private LocalDateTime updatedAt = LocalDateTime.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }
    public String getProgram() { return program; }
    public void setProgram(String program) { this.program = program; }
    public String getProgramLabel() { return programLabel; }
    public void setProgramLabel(String programLabel) { this.programLabel = programLabel; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getCategoryLabel() { return categoryLabel; }
    public void setCategoryLabel(String categoryLabel) { this.categoryLabel = categoryLabel; }
    public String getRegulation() { return regulation; }
    public void setRegulation(String regulation) { this.regulation = regulation; }
    public String getSourcePdf() { return sourcePdf; }
    public void setSourcePdf(String sourcePdf) { this.sourcePdf = sourcePdf; }
    public String getStoragePath() { return storagePath; }
    public void setStoragePath(String storagePath) { this.storagePath = storagePath; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
