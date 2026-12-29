-- KL University Academic Calendar Management System
-- PostgreSQL Schema

CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(150),
    full_name VARCHAR(150),
    role_id BIGINT NOT NULL REFERENCES roles(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS academic_years (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    label VARCHAR(50) NOT NULL,
    start_date DATE,
    end_date DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS programs (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS calendar_categories (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES programs(id),
    slug VARCHAR(100) NOT NULL UNIQUE,
    label VARCHAR(150) NOT NULL,
    year_level VARCHAR(50),
    regulation VARCHAR(50),
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS semesters (
    id BIGSERIAL PRIMARY KEY,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    category_id BIGINT NOT NULL REFERENCES calendar_categories(id),
    code VARCHAR(30) NOT NULL,
    name VARCHAR(120) NOT NULL,
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS calendar_documents (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    category_id BIGINT NOT NULL REFERENCES calendar_categories(id),
    source_pdf_name VARCHAR(255),
    source_pdf_path VARCHAR(500),
    version VARCHAR(30) NOT NULL DEFAULT '1.0.0',
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, APPROVED, PUBLISHED, ARCHIVED
    json_payload TEXT,
    uploaded_by BIGINT REFERENCES users(id),
    approved_by BIGINT REFERENCES users(id),
    published_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS academic_events (
    id BIGSERIAL PRIMARY KEY,
    calendar_document_id BIGINT NOT NULL REFERENCES calendar_documents(id) ON DELETE CASCADE,
    semester_id BIGINT REFERENCES semesters(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_date DATE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    event_category VARCHAR(50) NOT NULL, -- COMMENCEMENT, COMPLETION, EXAMINATION, REGISTRATION, DEADLINE, HOLIDAY, ASSIGNMENT, ACADEMIC_EVENT
    last_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS calendar_versions (
    id BIGSERIAL PRIMARY KEY,
    calendar_document_id BIGINT NOT NULL REFERENCES calendar_documents(id) ON DELETE CASCADE,
    version VARCHAR(30) NOT NULL,
    snapshot_json TEXT NOT NULL,
    change_summary VARCHAR(500),
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS github_sync_logs (
    id BIGSERIAL PRIMARY KEY,
    calendar_document_id BIGINT REFERENCES calendar_documents(id) ON DELETE SET NULL,
    branch VARCHAR(100) NOT NULL,
    commit_sha VARCHAR(100),
    status VARCHAR(30) NOT NULL, -- SUCCESS, SKIPPED_NO_CHANGES, FAILED
    message TEXT,
    synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_events_calendar ON academic_events(calendar_document_id);
CREATE INDEX IF NOT EXISTS idx_events_dates ON academic_events(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON academic_events(event_category);
CREATE INDEX IF NOT EXISTS idx_docs_status ON calendar_documents(status);
