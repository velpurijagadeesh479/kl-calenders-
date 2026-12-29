package edu.klu.calendar.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PdfExtractionService {
    private static final Pattern DATE_RANGE_PATTERN = Pattern.compile(
            "(\\d{2}-[A-Za-z]{3}-\\d{2})\\s+(\\d{2}-[A-Za-z]{3}-\\d{2})\\s+(.+)");

    public Map<String, Object> extract(byte[] pdfBytes, String filename) throws IOException {
        Map<String, Object> result = new HashMap<>();
        try (PDDocument doc = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            String text = stripper.getText(doc);
            boolean scanned = text == null || text.trim().length() < 40;

            List<Map<String, String>> events = new ArrayList<>();
            if (!scanned) {
                for (String line : text.split("\\R")) {
                    Matcher m = DATE_RANGE_PATTERN.matcher(line.trim());
                    if (m.find()) {
                        Map<String, String> ev = new HashMap<>();
                        ev.put("startDate", m.group(1));
                        ev.put("endDate", m.group(2));
                        ev.put("title", m.group(3).trim());
                        events.add(ev);
                    }
                }
            }

            result.put("filename", filename);
            result.put("pages", doc.getNumberOfPages());
            result.put("requiresOcr", scanned);
            result.put("rawTextPreview", text == null ? "" : text.substring(0, Math.min(text.length(), 1500)));
            result.put("extractedEvents", events);
            result.put("message", scanned
                    ? "PDF appears to be scanned/image-based. Please run OCR or review and add dates manually before approving."
                    : "Extracted " + events.size() + " candidate date entries. Review before approving.");
        }
        return result;
    }
}
