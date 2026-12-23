package com.stockpilot.common.event;

/** A message waiting for the current database transaction to commit. */
public record DomainEvent(String topic, String key, Object payload) {
}
