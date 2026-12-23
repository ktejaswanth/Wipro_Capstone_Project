package com.stockpilot.common.exception;

/** The request clashes with existing data, for example a duplicate SKU. */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
