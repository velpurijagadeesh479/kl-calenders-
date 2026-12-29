package edu.klu.calendar.repository;

import edu.klu.calendar.entity.GitHubSyncLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GitHubSyncLogRepository extends JpaRepository<GitHubSyncLog, Long> {
    List<GitHubSyncLog> findTop20ByOrderBySyncedAtDesc();
}
