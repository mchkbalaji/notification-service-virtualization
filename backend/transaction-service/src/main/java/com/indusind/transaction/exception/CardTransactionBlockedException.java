package com.indusind.transaction.exception;

import lombok.Getter;

@Getter
public class CardTransactionBlockedException extends RuntimeException {
    private final String code;
    private final String reason;

    public CardTransactionBlockedException(String code, String reason, String message) {
        super(message);
        this.code = code;
        this.reason = reason;
    }
}
