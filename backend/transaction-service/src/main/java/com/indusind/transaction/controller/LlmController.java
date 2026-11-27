package com.indusind.transaction.controller;

import com.indusind.transaction.dto.LlmContextResponse;
import com.indusind.transaction.dto.LlmExplanationResponse;
import com.indusind.transaction.dto.LlmSummaryResponse;
import com.indusind.transaction.service.LlmService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@CrossOrigin(origins = "*")
public class LlmController {

    private final LlmService llmService;

    public LlmController(LlmService llmService) {
        this.llmService = llmService;
    }

    @GetMapping({"/api/llm/context/{id}", "/api/transactions/llm/context/{id}"})
    public ResponseEntity<LlmContextResponse> getContext(@PathVariable Long id) {
        return ResponseEntity.ok(llmService.generateContext(id));
    }

    @GetMapping({"/api/llm/explain/{id}", "/api/transactions/llm/explain/{id}"})
    public ResponseEntity<LlmExplanationResponse> explainTransaction(@PathVariable Long id) {
        return ResponseEntity.ok(llmService.explainTransaction(id));
    }

    @PostMapping({"/api/llm/explain/{id}", "/api/transactions/llm/explain/{id}"})
    public ResponseEntity<LlmExplanationResponse> explainTransactionPost(@PathVariable Long id) {
        return ResponseEntity.ok(llmService.explainTransaction(id));
    }

    @GetMapping({"/api/llm/summary", "/api/transactions/llm/summary"})
    public ResponseEntity<LlmSummaryResponse> getSummary() {
        return ResponseEntity.ok(llmService.getSummary());
    }
}
