package com.indusind.transaction.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MobileLoginRequest {

    @NotBlank(message = "Name is required.")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters.")
    private String name;

    @NotBlank(message = "Mobile number is required.")
    @Pattern(
        regexp = "^(?:\\+91[\\s-]?)?[6-9]\\d{9}$",
        message = "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. 9820010001 or +91 9820010001)."
    )
    private String mobileNumber;

    private String email;
    private String address;
    private String city;
    private String otp;
    private Boolean skipOtp;
}
