package com.indusind.transaction.config;

import com.indusind.transaction.model.*;
import com.indusind.transaction.repository.CustomerRepository;
import com.indusind.transaction.repository.MerchantRepository;
import com.indusind.transaction.repository.TransactionRepository;
import com.indusind.transaction.repository.CardRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.*;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final CustomerRepository customerRepository;
    private final MerchantRepository merchantRepository;
    private final TransactionRepository transactionRepository;
    private final CardRepository cardRepository;
    private final PasswordEncoder passwordEncoder;

    private final String[] INDIAN_FIRST_NAMES = {
            "Aarav", "Priya", "Rahul", "Ananya", "Rohan", "Sneha", "Aditya", "Neha", "Vikram", "Pooja",
            "Arjun", "Kavya", "Siddharth", "Divya", "Karan", "Rhea", "Manish", "Ishita", "Suresh", "Meera",
            "Rajesh", "Sunita", "Deepak", "Shweta", "Amit", "Swati", "Nikhil", "Tanvi", "Gaurav", "Nisha"
    };

    private final String[] INDIAN_LAST_NAMES = {
            "Sharma", "Patel", "Verma", "Mehta", "Iyer", "Reddy", "Singh", "Gupta", "Deshmukh", "Nair",
            "Joshi", "Bhat", "Agarwal", "Chatterjee", "Chopra", "Malhotra", "Kulkarni", "Chauhan", "Rao", "Menon"
    };

    public DataInitializer(CustomerRepository customerRepository,
                           MerchantRepository merchantRepository,
                           TransactionRepository transactionRepository,
                           CardRepository cardRepository,
                           PasswordEncoder passwordEncoder) {
        this.customerRepository = customerRepository;
        this.merchantRepository = merchantRepository;
        this.transactionRepository = transactionRepository;
        this.cardRepository = cardRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (customerRepository.count() > 0) {
            log.info(">>> Data already seeded. Skipping initial seeding.");
            return;
        }

        log.info(">>> Starting IndusInd Bank CSV Data Ingestion and LLM Pre-Seeding...");

        Map<String, Merchant> merchantMap = seedMerchants();
        Map<String, Customer> customerMap = seedCustomers();
        seedTransactions(customerMap, merchantMap);

        log.info(">>> Data Seeding Complete! Ready for LLM Fraud Analytics and Live Banking Operations.");
    }

    private InputStream getCsvStream(String filename) {
        try {
            ClassPathResource res = new ClassPathResource("data/" + filename);
            if (res.exists()) return res.getInputStream();
        } catch (Exception ignored) {}

        try {
            ClassPathResource res = new ClassPathResource(filename);
            if (res.exists()) return res.getInputStream();
        } catch (Exception ignored) {}

        File f1 = new File("src/main/resources/data/" + filename);
        if (f1.exists()) {
            try { return new FileInputStream(f1); } catch (Exception ignored) {}
        }

        File f2 = new File("frontend/public/" + filename);
        if (f2.exists()) {
            try { return new FileInputStream(f2); } catch (Exception ignored) {}
        }

        return null;
    }

    private Map<String, Merchant> seedMerchants() {
        Map<String, Merchant> map = new HashMap<>();
        InputStream is = getCsvStream("merchants.csv");
        if (is == null) {
            log.warn("merchants.csv not found, creating baseline merchants.");
            return map;
        }

        List<Merchant> merchants = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line = reader.readLine(); // skip header
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                String[] cols = line.split(",", -1);
                if (cols.length >= 9) {
                    Merchant m = Merchant.builder()
                            .merchantId(cols[0].trim())
                            .merchantName(cols[1].trim())
                            .merchantCategory(cols[2].trim())
                            .merchantSize(cols[3].trim())
                            .city(cols[4].trim())
                            .cityTier(cols[5].trim())
                            .avgDailyTransactions(parseInt(cols[6].trim(), 50))
                            .isRegistered(parseInt(cols[7].trim(), 1))
                            .rating(parseDouble(cols[8].trim(), 4.2))
                            .build();
                    merchants.add(m);
                    map.put(m.getMerchantId(), m);
                }
            }
            merchantRepository.saveAll(merchants);
            log.info(">>> Successfully seeded {} merchants into H2 database.", merchants.size());
        } catch (Exception e) {
            log.error("Failed to parse merchants.csv: {}", e.getMessage(), e);
        }
        return map;
    }

    private Map<String, Customer> seedCustomers() {
        Map<String, Customer> map = new HashMap<>();

        // Create Admin first
        Customer admin = Customer.builder()
                .userId("ADM00001")
                .name("IndusInd Fraud & Risk Officer")
                .email("admin@indusind.com")
                .mobileNumber("+91 9820000000")
                .username("admin")
                .password(passwordEncoder.encode("Admin@123"))
                .role("ROLE_ADMIN")
                .address("IndusInd Bank HQ, Nariman Point, Mumbai, India")
                .kycStatus("Verified")
                .city("Mumbai")
                .cityTier("Tier 1")
                .isHighRiskUser(0)
                .build();
        customerRepository.save(admin);

        InputStream is = getCsvStream("users.csv");
        if (is == null) {
            log.warn("users.csv not found, creating default customer1.");
            Customer customer1 = Customer.builder()
                    .userId("USR00001")
                    .name("Aarav Sharma")
                    .email("customer1@indusind.com")
                    .mobileNumber("+91 9820010001")
                    .username("customer1")
                    .password(passwordEncoder.encode("Password@123"))
                    .role("ROLE_USER")
                    .address("123 Marine Drive, Surat, Gujarat, India")
                    .kycStatus("Verified")
                    .city("Surat")
                    .cityTier("Tier 2")
                    .isHighRiskUser(0)
                    .build();
            customerRepository.save(customer1);
            map.put("USR00001", customer1);
            return map;
        }

        List<Customer> customerList = new ArrayList<>();
        String encodedUserPassword = passwordEncoder.encode("Password@123");

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line = reader.readLine(); // skip header
            int index = 0;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                String[] cols = line.split(",", -1);
                if (cols.length >= 13) {
                    index++;
                    String userId = cols[0].trim();

                    // Generate deterministic Indian full name
                    String firstName = INDIAN_FIRST_NAMES[(index - 1) % INDIAN_FIRST_NAMES.length];
                    String lastName = INDIAN_LAST_NAMES[((index - 1) / INDIAN_FIRST_NAMES.length) % INDIAN_LAST_NAMES.length];
                    String fullName = firstName + " " + lastName;

                    // Generate strictly valid 10-digit Indian mobile number: +91 98XXXXXXXX
                    String mobileNumber = String.format("+91 98%08d", (index % 90000000) + 10000000);

                    // Strictly valid email format
                    String email = String.format("%s.%s.%s@indusind.bank",
                            firstName.toLowerCase(), lastName.toLowerCase(), userId.toLowerCase());

                    String username = userId.toLowerCase();
                    String role = "ROLE_USER";

                    // Map USR00001 specifically as the default demo user customer1
                    if ("USR00001".equalsIgnoreCase(userId)) {
                        username = "customer1";
                        email = "customer1@indusind.com";
                        mobileNumber = "+91 9820010001";
                        fullName = "Aarav Sharma";
                    }

                    String city = cols[2].trim();
                    Customer c = Customer.builder()
                            .userId(userId)
                            .name(fullName)
                            .email(email)
                            .mobileNumber(mobileNumber)
                            .username(username)
                            .password(encodedUserPassword)
                            .role(role)
                            .address(String.format("Flat %d, IndusInd Residency, %s, India", (index % 500) + 101, city))
                            .ageGroup(cols[1].trim())
                            .city(city)
                            .cityTier(cols[3].trim())
                            .kycStatus(cols[4].trim())
                            .accountAgeDays(parseInt(cols[5].trim(), 365))
                            .linkedBankCount(parseInt(cols[6].trim(), 1))
                            .avgMonthlyTransactions(parseInt(cols[7].trim(), 20))
                            .avgTransactionValue(new BigDecimal(parseDouble(cols[8].trim(), 500.0).toString()))
                            .preferredApp(cols[9].trim())
                            .preferredDevice(cols[10].trim())
                            .userLoyaltyScore(parseDouble(cols[11].trim(), 0.75))
                            .isHighRiskUser(parseInt(cols[12].trim(), 0))
                            .build();

                    customerList.add(c);
                    map.put(userId, c);

                    // Seed first 400 users for snappy startup while maintaining broad coverage
                    if (index >= 400) {
                        break;
                    }
                }
            }
            customerRepository.saveAll(customerList);
            log.info(">>> Successfully seeded {} customers with verified mobile & email formats.", customerList.size());

            // Seed default card records for all seeded customers
            List<Card> cardList = new ArrayList<>();
            for (Customer c : customerList) {
                String digits = c.getUserId() != null ? c.getUserId().replaceAll("\\D", "") : "0300";
                String last4 = digits.length() >= 4 ? digits.substring(digits.length() - 4) : "0300";
                Card card = Card.builder()
                        .customer(c)
                        .cardNumber("409284109920" + last4)
                        .cardLast4(last4)
                        .expiryDate("09/30")
                        .cardVariant("Pioneer RuPay Platinum")
                        .cvv("842")
                        .isFrozen(false)
                        .onlineEnabled(true)
                        .internationalEnabled(false)
                        .build();
                cardList.add(card);
            }
            cardRepository.saveAll(cardList);
            log.info(">>> Successfully seeded {} Card records with default settings.", cardList.size());
        } catch (Exception e) {
            log.error("Failed to parse users.csv: {}", e.getMessage(), e);
        }

        return map;
    }

    private void seedTransactions(Map<String, Customer> customerMap, Map<String, Merchant> merchantMap) {
        InputStream is = getCsvStream("transactions.csv");
        if (is == null) {
            log.warn("transactions.csv not found, creating sample transactions.");
            Customer c1 = customerMap.get("USR00001");
            if (c1 != null) {
                Transaction initialTxn = Transaction.builder()
                        .transactionReference("TXN0000001")
                        .accountNumber("INDUS100200300")
                        .amount(new BigDecimal("15000.00"))
                        .transactionType(TransactionType.CREDIT)
                        .status(TransactionStatus.SUCCESS)
                        .description("Salary Credit - IndusInd Bank Ltd")
                        .createdAt(LocalDateTime.now().minusDays(5))
                        .customer(c1)
                        .paymentApp("IndusInd Netbanking")
                        .deviceType("Web")
                        .isFraud(0)
                        .riskScore(5.0)
                        .riskBand("LOW")
                        .fraudReason("Legitimate recurring salary credit")
                        .balanceAfterTransaction(new BigDecimal("40000.00"))
                        .build();
                transactionRepository.save(initialTxn);
            }
            return;
        }

        List<Transaction> transactionList = new ArrayList<>();
        Customer demoCustomer = customerMap.get("USR00001");

        // Add baseline Credit transaction for demoCustomer so passbook has healthy balance
        if (demoCustomer != null) {
            Transaction welcomeCredit = Transaction.builder()
                    .transactionReference("TXN-DEP-001")
                    .accountNumber("INDUS100200300")
                    .amount(new BigDecimal("35000.00"))
                    .transactionType(TransactionType.CREDIT)
                    .status(TransactionStatus.SUCCESS)
                    .description("IndusInd Bank Welcome Deposit & Salary Credit")
                    .createdAt(LocalDateTime.now().minusDays(10))
                    .customer(demoCustomer)
                    .receiverId("INDUS-CORP")
                    .receiverType("Employer")
                    .receiverName("IndusInd Corp Payroll")
                    .paymentApp("IndusInd NetBanking")
                    .deviceType("Web")
                    .hourOfDay(10)
                    .dayOfWeek("MONDAY")
                    .isWeekend(0)
                    .isNightTransaction(0)
                    .timeSinceLastTxnMin(60.0)
                    .userCityTier(demoCustomer.getCityTier())
                    .userKycStatus(demoCustomer.getKycStatus())
                    .userAvgMonthlyTxn(demoCustomer.getAvgMonthlyTransactions())
                    .userAvgTxnValue(demoCustomer.getAvgTransactionValue() != null ? demoCustomer.getAvgTransactionValue().doubleValue() : 500.0)
                    .userLoyaltyScore(demoCustomer.getUserLoyaltyScore())
                    .newDeviceFlag(0)
                    .ipLocationMismatch(0)
                    .failedAttemptsLast24h(0)
                    .transactionVelocity(0.0)
                    .amountDeviationScore(0.1)
                    .isFraud(0)
                    .recurringPaymentFlag(1)
                    .balanceAfterTransaction(new BigDecimal("35000.00"))
                    .transactionFrequencyScore(0.95)
                    .riskScore(4.0)
                    .riskBand("LOW")
                    .fraudReason("Standard verified corporate salary deposit")
                    .build();
            transactionList.add(welcomeCredit);
        }

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line = reader.readLine(); // skip header
            int count = 0;
            int demoCustomerTxnCount = 0;

            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                String[] cols = line.split(",", -1);
                if (cols.length >= 30) {
                    count++;
                    String txnId = cols[0].trim();
                    String userId = cols[1].trim();
                    String receiverId = cols[2].trim();
                    String receiverType = cols[3].trim();
                    BigDecimal amount = new BigDecimal(parseDouble(cols[4].trim(), 500.0).toString());
                    String timestampStr = cols[5].trim();

                    LocalDateTime txnTime = LocalDateTime.now().minusDays(count % 30);
                    try {
                        txnTime = LocalDateTime.parse(timestampStr, DATE_TIME_FORMATTER);
                    } catch (Exception ignored) {}

                    String txnTypeStr = cols[12].trim().toUpperCase();
                    TransactionType txnType = TransactionType.DEBIT;
                    if (txnTypeStr.contains("CREDIT") || txnTypeStr.contains("REFUND")) {
                        txnType = TransactionType.CREDIT;
                    }

                    String paymentApp = cols[13].trim();
                    String deviceType = cols[14].trim();

                    int newDevice = parseInt(cols[21].trim(), 0);
                    int ipMismatch = parseInt(cols[22].trim(), 0);
                    int failedAttempts = parseInt(cols[23].trim(), 0);
                    double velocity = parseDouble(cols[24].trim(), 0.0);
                    double deviation = parseDouble(cols[25].trim(), 0.0);
                    int isFraud = parseInt(cols[26].trim(), 0);
                    int recurring = parseInt(cols[27].trim(), 0);
                    BigDecimal balanceAfter = new BigDecimal(parseDouble(cols[28].trim(), 25000.0).toString());
                    double freqScore = parseDouble(cols[29].trim(), 0.5);

                    // Compute Risk Score for LLM ingestion
                    double riskScore = 8.0 + (deviation * 12.0) + (velocity * 8.0)
                            + (newDevice * 25.0) + (ipMismatch * 20.0) + (failedAttempts * 10.0);
                    if (isFraud == 1) {
                        riskScore = Math.max(76.5, riskScore);
                    } else if (riskScore > 65.0) {
                        riskScore = 48.0;
                    }
                    riskScore = Math.min(99.0, Math.max(5.0, riskScore));

                    String riskBand = (riskScore >= 70.0 || isFraud == 1) ? "HIGH" : (riskScore >= 40.0 ? "MEDIUM" : "LOW");
                    String fraudReason = (riskScore >= 70.0 || isFraud == 1)
                            ? String.format("Compounding anomalies: Deviation %.2fx, Velocity %.1f, New Device: %d, IP Mismatch: %d",
                            deviation, velocity, newDevice, ipMismatch)
                            : "Routine transactional behavior matching customer behavioral baseline";

                    Customer customer = customerMap.get(userId);

                    // Assign some transactions directly to demo customer (customer1 / USR00001) for rich showcase
                    if (customer == null && demoCustomer != null && demoCustomerTxnCount < 25) {
                        customer = demoCustomer;
                        demoCustomerTxnCount++;
                    } else if ("USR00001".equalsIgnoreCase(userId)) {
                        customer = demoCustomer;
                    }

                    // Resolve receiver display name
                    String receiverName = receiverId;
                    if (merchantMap.containsKey(receiverId)) {
                        Merchant m = merchantMap.get(receiverId);
                        receiverName = m.getMerchantName() + " (" + m.getMerchantCategory() + ")";
                    } else if (customerMap.containsKey(receiverId)) {
                        Customer peer = customerMap.get(receiverId);
                        receiverName = peer.getName() + " (UPI)";
                    }

                    Transaction t = Transaction.builder()
                            .transactionReference(txnId)
                            .accountNumber("INDUS" + (100200000 + (count % 900000)))
                            .amount(amount)
                            .transactionType(txnType)
                            .status(TransactionStatus.SUCCESS)
                            .description(cols[12].trim() + " via " + paymentApp + " to " + receiverName)
                            .createdAt(txnTime)
                            .customer(customer)
                            .receiverId(receiverId)
                            .receiverType(receiverType)
                            .receiverName(receiverName)
                            .paymentApp(paymentApp)
                            .deviceType(deviceType)
                            .hourOfDay(parseInt(cols[7].trim(), txnTime.getHour()))
                            .dayOfWeek(cols[8].trim())
                            .isWeekend(parseInt(cols[9].trim(), 0))
                            .isNightTransaction(parseInt(cols[10].trim(), 0))
                            .timeSinceLastTxnMin(parseDouble(cols[11].trim(), 60.0))
                            .userCityTier(cols[16].trim())
                            .userKycStatus(cols[17].trim())
                            .userAvgMonthlyTxn(parseInt(cols[18].trim(), 25))
                            .userAvgTxnValue(parseDouble(cols[19].trim(), 500.0))
                            .userLoyaltyScore(parseDouble(cols[20].trim(), 0.75))
                            .newDeviceFlag(newDevice)
                            .ipLocationMismatch(ipMismatch)
                            .failedAttemptsLast24h(failedAttempts)
                            .transactionVelocity(velocity)
                            .amountDeviationScore(deviation)
                            .isFraud(isFraud)
                            .recurringPaymentFlag(recurring)
                            .balanceAfterTransaction(balanceAfter)
                            .transactionFrequencyScore(freqScore)
                            .riskScore(Math.round(riskScore * 10.0) / 10.0)
                            .riskBand(riskBand)
                            .fraudReason(fraudReason)
                            .build();

                    transactionList.add(t);

                    // Seed 2,000 transactions for optimal H2 performance and deep dataset variety
                    if (count >= 2000) {
                        break;
                    }
                }
            }

            transactionRepository.saveAll(transactionList);
            log.info(">>> Successfully seeded {} transactions (including high-risk and fraud cases) for LLM evaluation.",
                    transactionList.size());

        } catch (Exception e) {
            log.error("Failed to parse transactions.csv: {}", e.getMessage(), e);
        }
    }

    private int parseInt(String val, int def) {
        try {
            return Integer.parseInt(val.trim());
        } catch (Exception e) {
            return def;
        }
    }

    private Double parseDouble(String val, double def) {
        try {
            return Double.parseDouble(val.trim());
        } catch (Exception e) {
            return def;
        }
    }
}
