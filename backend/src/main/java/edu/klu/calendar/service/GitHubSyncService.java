package edu.klu.calendar.service;

import edu.klu.calendar.entity.GitHubSyncLog;
import edu.klu.calendar.repository.GitHubSyncLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GitHubSyncService {
    private final GitHubSyncLogRepository logRepo;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${app.github.enabled}")
    private boolean enabled;
    @Value("${app.github.owner}")
    private String owner;
    @Value("${app.github.repo}")
    private String repo;
    @Value("${app.github.branch}")
    private String branch;
    @Value("${app.github.token}")
    private String token;

    public GitHubSyncService(GitHubSyncLogRepository logRepo) {
        this.logRepo = logRepo;
    }

    public GitHubSyncLog syncJsonFile(String calendarId, String repoPath, String jsonContent, String commitMessage) {
        GitHubSyncLog log = new GitHubSyncLog();
        log.setCalendarId(calendarId);
        log.setBranch(branch);
        log.setSyncedAt(LocalDateTime.now());

        if (!enabled || token == null || token.isBlank()) {
            log.setStatus("SKIPPED_NOT_CONFIGURED");
            log.setMessage("GitHub sync is disabled or GITHUB_TOKEN is not set. Database changes are preserved.");
            return logRepo.save(log);
        }

        try {
            String url = "https://api.github.com/repos/" + owner + "/" + repo + "/contents/" + repoPath;
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));

            String existingSha = null;
            String existingContent = null;
            try {
                ResponseEntity<Map> getResp = restTemplate.exchange(
                        url + "?ref=" + branch, HttpMethod.GET, new HttpEntity<>(headers), Map.class);
                if (getResp.getBody() != null) {
                    existingSha = (String) getResp.getBody().get("sha");
                    String b64 = (String) getResp.getBody().get("content");
                    if (b64 != null) {
                        existingContent = new String(Base64.getMimeDecoder().decode(b64), StandardCharsets.UTF_8);
                    }
                }
            } catch (Exception ignored) {
                // File does not exist yet
            }

            if (existingContent != null && existingContent.trim().equals(jsonContent.trim())) {
                log.setStatus("SKIPPED_NO_CHANGES");
                log.setCommitSha(existingSha);
                log.setMessage("No content changes detected for " + repoPath + ". Skipped duplicate commit.");
                return logRepo.save(log);
            }

            Map<String, Object> body = new HashMap<>();
            body.put("message", commitMessage);
            body.put("content", Base64.getEncoder().encodeToString(jsonContent.getBytes(StandardCharsets.UTF_8)));
            body.put("branch", branch);
            if (existingSha != null) {
                body.put("sha", existingSha);
            }

            headers.setContentType(MediaType.APPLICATION_JSON);
            ResponseEntity<Map> putResp = restTemplate.exchange(
                    url, HttpMethod.PUT, new HttpEntity<>(body, headers), Map.class);

            Map commit = putResp.getBody() != null ? (Map) putResp.getBody().get("commit") : null;
            log.setCommitSha(commit != null ? (String) commit.get("sha") : null);
            log.setStatus("SUCCESS");
            log.setMessage("Synchronized " + repoPath + " to branch " + branch);
        } catch (Exception ex) {
            log.setStatus("FAILED");
            log.setMessage("Sync failed (database preserved): " + ex.getMessage());
        }
        return logRepo.save(log);
    }

    public List<GitHubSyncLog> recentLogs() {
        return logRepo.findTop20ByOrderBySyncedAtDesc();
    }
}
