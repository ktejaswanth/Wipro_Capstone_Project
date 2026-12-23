package com.stockpilot.common.event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends events to Kafka only after the data they describe is committed, so
 * consumers never hear about changes that were rolled back.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class EventRelay {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void send(DomainEvent event) {
        try {
            kafkaTemplate.send(event.topic(), event.key(), event.payload())
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("Could not publish to {}: {}", event.topic(), ex.getMessage());
                        }
                    });
        } catch (Exception ex) {
            // The database change already succeeded, so the request must not fail here.
            log.error("Could not publish to {}: {}", event.topic(), ex.getMessage());
        }
    }
}
