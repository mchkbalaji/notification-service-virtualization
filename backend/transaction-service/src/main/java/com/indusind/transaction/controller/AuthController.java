package com.indusind.transaction.controller;

import com.indusind.transaction.dto.*;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/v1/auth", "/api/auth"})
public class AuthController {
    private final AuthService authService;
    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/mobile-login")
    public ResponseEntity<AuthResponse> mobileLogin(@Valid @RequestBody MobileLoginRequest request) {
        AuthResponse response = authService.mobileLogin(request);
        HttpStatus status = Boolean.TRUE.equals(response.getIsNewUser()) ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(response);
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        AuthResponse response = authService.verifyOtpAndLogin(request);
        HttpStatus status = Boolean.TRUE.equals(response.getIsNewUser()) ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(response);
    }

    @RequestMapping(value = "/check-duplicate", method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<?> checkDuplicate(@RequestParam(required = false) String mobileNumber,
                                           @RequestParam(required = false) String email,
                                           @RequestBody(required = false) java.util.Map<String, String> body) {
        String mob = mobileNumber;
        String em = email;
        if (body != null) {
            if (mob == null || mob.isBlank()) mob = body.get("mobileNumber");
            if (em == null || em.isBlank()) em = body.get("email");
        }
        java.util.Map<String, Object> result = authService.checkDuplicate(mob, em);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/register-otp")
    public ResponseEntity<?> sendRegistrationOtp(@RequestBody java.util.Map<String, String> body) {
        String name = body.get("name");
        String mobile = body.get("mobileNumber");
        String email = body.get("email");
        java.util.Map<String, Object> result = authService.sendRegistrationOtp(name, mobile, email);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/verify-registration-otp")
    public ResponseEntity<?> verifyRegistrationOtp(@RequestBody java.util.Map<String, String> body) {
        String mobile = body.get("mobileNumber");
        String otp = body.get("otp");
        boolean valid = authService.verifyRegistrationOtp(mobile, otp);
        return ResponseEntity.ok(java.util.Map.of("verified", valid));
    }

    @PostMapping("/digital-register")
    public ResponseEntity<?> completeDigitalRegistration(@RequestBody java.util.Map<String, String> body) {
        String name = body.get("name");
        String mobile = body.get("mobileNumber");
        String email = body.get("email");
        String password = body.get("password");
        String otp = body.get("otp");
        java.util.Map<String, Object> result = authService.completeDigitalRegistration(name, mobile, email, password, otp);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/forgot-id/request-otp")
    public ResponseEntity<?> requestForgotIdOtp(@RequestBody java.util.Map<String, String> body) {
        String mobile = body.get("mobileNumber");
        java.util.Map<String, Object> result = authService.requestForgotIdOtp(mobile);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/forgot-id/verify-otp")
    public ResponseEntity<?> verifyForgotIdOtp(@RequestBody java.util.Map<String, String> body) {
        String mobile = body.get("mobileNumber");
        String otp = body.get("otp");
        java.util.Map<String, Object> result = authService.verifyForgotIdOtp(mobile, otp);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        System.out.println("========== REGISTER CUSTOMER ==========");
        System.out.println("Registering username: " + request.getUsername() + ", email: " + request.getEmail());
        AuthResponse response = authService.register(request);
        System.out.println("Customer registered successfully with ID: " + response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        System.out.println("========== LOGIN CUSTOMER ==========");
        System.out.println("Login attempt for username: " + request.getUsername());
        AuthResponse response = authService.login(request);
        System.out.println("Login successful for username: " + response.getUsername());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/identify")
    public ResponseEntity<?> identifyCustomer(@RequestParam String identifier) {
        java.util.Optional<Customer> custOpt = authService.findCustomerByIdentifier(identifier);
        if (custOpt.isPresent()) {
            Customer c = custOpt.get();
            String clean10 = AuthService.extractClean10(c.getMobileNumber());
            String email = c.getEmail() != null ? c.getEmail() : "";
            return ResponseEntity.ok(java.util.Map.of(
                "found", true,
                "name", c.getName(),
                "mobileNumber", c.getMobileNumber() != null ? c.getMobileNumber() : clean10,
                "maskedMobile", com.indusind.transaction.service.OtpVerificationService.maskMobile(clean10),
                "email", email,
                "maskedEmail", com.indusind.transaction.service.OtpVerificationService.maskEmail(email),
                "userId", c.getUserId() != null ? c.getUserId() : "",
                "accountNumber", AuthService.deriveAccountNumber(c.getId())
            ));
        }
        String clean10 = AuthService.extractClean10(identifier);
        if (clean10.length() == 10 && clean10.matches("^[6-9]\\d{9}$")) {
            String defaultEmail = "customer" + clean10.substring(6) + "@indusind.bank";
            return ResponseEntity.ok(java.util.Map.of(
                "found", false,
                "isNewUser", true,
                "name", "Valued Customer",
                "mobileNumber", AuthService.formatIndianMobile(clean10),
                "maskedMobile", com.indusind.transaction.service.OtpVerificationService.maskMobile(clean10),
                "email", defaultEmail,
                "maskedEmail", com.indusind.transaction.service.OtpVerificationService.maskEmail(defaultEmail)
            ));
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(java.util.Map.of(
            "found", false,
            "message", "Customer ID or Registered Mobile number not recognized. Please verify and try again."
        ));
    }

    @GetMapping("/login")
    public ResponseEntity<java.util.Map<String, Object>> loginInfo() {
        java.util.Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("service", "IndusInd Bank Authentication API");
        body.put("status", "UP");
        body.put("info", "Please perform a POST request to this endpoint with JSON credentials to authenticate.");
        body.put("format", java.util.Map.of("username", "string", "password", "string"));
        body.put("demoCustomer", "customer1 / Password@123");
        body.put("demoAdmin", "admin / Admin@123");
        return ResponseEntity.ok(body);
    }

    @GetMapping("/me")
    public ResponseEntity<CustomerResponse> getCurrentUser() {
        Customer currentCustomer = authService.getCurrentCustomer();
        if (currentCustomer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(CustomerResponse.fromEntity(currentCustomer));
    }
}
