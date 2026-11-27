package com.indusind.transaction.controller;

import com.indusind.transaction.dto.AuthResponse;
import com.indusind.transaction.dto.MobileLoginRequest;
import com.indusind.transaction.dto.UserDataResponse;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/v1/users", "/api/users"})
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * User Identification & Login by Mobile Number + Name.
     * Resumes saved user if matching mobile + name exists.
     * Rejects with error if mobile exists but name does not match.
     * Creates new user record in database if mobile does not exist.
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> loginOrRegister(@Valid @RequestBody MobileLoginRequest request) {
        AuthResponse response = authService.mobileLogin(request);
        HttpStatus status = Boolean.TRUE.equals(response.getIsNewUser()) ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(response);
    }

    /**
     * Completes Two-Factor Security Verification (OTP) before exposing personal or transaction data.
     */
    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody com.indusind.transaction.dto.VerifyOtpRequest request) {
        AuthResponse response = authService.verifyOtpAndLogin(request);
        HttpStatus status = Boolean.TRUE.equals(response.getIsNewUser()) ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(response);
    }

    /**
     * Retrieve authorized user's saved data by mobile number.
     * Enforces authentication and authorization.
     */
    @GetMapping("/{mobileNumber}/data")
    public ResponseEntity<UserDataResponse> getUserData(@PathVariable String mobileNumber) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String callerUsername = (auth != null) ? auth.getName() : null;
        UserDataResponse data = authService.getUserDataByMobile(mobileNumber, callerUsername);
        return ResponseEntity.ok(data);
    }

    /**
     * Retrieve currently authenticated user's saved profile, passbook, and transactions.
     */
    @GetMapping("/me/data")
    public ResponseEntity<UserDataResponse> getCurrentUserData() {
        Customer current = authService.getCurrentCustomer();
        if (current == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserDataResponse data = authService.getUserDataByMobile(current.getMobileNumber(), current.getUsername());
        return ResponseEntity.ok(data);
    }
}
