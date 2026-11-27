package com.indusind.transaction.exception;

public class AmountNotValid extends RuntimeException {
    public AmountNotValid() {
        super("Invalid amount specified");
    }

    public AmountNotValid(String message) {
        super(message);
    }
}
