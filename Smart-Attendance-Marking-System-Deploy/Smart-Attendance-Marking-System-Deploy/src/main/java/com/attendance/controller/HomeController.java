package com.attendance.controller;

import com.attendance.entity.User;
import com.attendance.service.OTPService;
import com.attendance.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class HomeController {

    @Autowired
    private UserService userService;

    @Autowired
    private OTPService otpService;

    @Autowired
    private AuthenticationManager authenticationManager;

    private final SecurityContextRepository securityContextRepository =
            new HttpSessionSecurityContextRepository();

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse httpResponse) {
        Map<String, Object> response = new HashMap<>();
        String username = payload.get("username");
        String password = payload.get("password");

        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, password)
            );

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(auth);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, request, httpResponse);

            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                response.put("error", "User not found");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

            String role = "USER";
            if (user.isAdmin()) role = "ADMIN";
            else if (user.isTeacher()) role = "TEACHER";
            else if (user.isStudent()) role = "STUDENT";

            response.put("message", "Login successful");
            response.put("role", role);
            response.put("approved", Boolean.TRUE.equals(user.getIsApproved()));
            response.put("username", user.getUsername());
            response.put("fullName", user.getFullName());
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Invalid username or password");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String username = payload.get("username");
            String password = payload.get("password");
            String email = payload.get("email");
            String fullName = payload.get("fullName");
            String parentEmail = payload.get("parentEmail");

            if (userService.existsByUsername(username)) {
                response.put("error", "Username already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            if (userService.existsByEmail(email)) {
                response.put("error", "Email already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            User user = new User();
            user.setUsername(username);
            user.setPassword(password);
            user.setEmail(email);
            user.setFullName(fullName);
            user.setParentEmail(parentEmail != null && !parentEmail.isBlank() ? parentEmail : null);
            user.setRoleId(2);
            user.setIsApproved(false);

            userService.saveUser(user);
            response.put("message", "Registration successful! Please wait for teacher approval.");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Registration failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @RequestBody Map<String, String> payload,
            HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        try {
            String usernameOrEmail = payload.get("usernameOrEmail");
            Optional<User> userOpt = userService.findByUsername(usernameOrEmail);
            if (userOpt.isEmpty()) {
                userOpt = userService.findByEmail(usernameOrEmail);
            }
            if (userOpt.isEmpty()) {
                response.put("error", "No account found with that username or email.");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            User user = userOpt.get();
            otpService.generateOTP(user.getEmail(), user.getUsername());
            session.setAttribute("resetUserId", user.getId());
            session.setAttribute("resetEmail", user.getEmail());

            response.put("email", user.getEmail());
            response.put("message", "OTP sent to your registered email.");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to send OTP: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody Map<String, String> payload,
            HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        String email = (String) session.getAttribute("resetEmail");
        String userId = (String) session.getAttribute("resetUserId");

        if (email == null && payload.get("email") != null) {
            email = payload.get("email");
            userId = userService.findByEmail(email).map(User::getId).orElse(null);
        }

        if (email == null || userId == null) {
            response.put("error", "Session expired. Please start again.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String otp = payload.get("otp");
        String newPassword = payload.get("newPassword");
        String confirmPassword = payload.get("confirmPassword");

        if (newPassword == null || !newPassword.equals(confirmPassword)) {
            response.put("error", "Passwords do not match.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!otpService.validateOTP(email, otp)) {
            response.put("error", "Invalid or expired OTP.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        userService.resetPassword(userId, newPassword);
        session.removeAttribute("resetUserId");
        session.removeAttribute("resetEmail");

        response.put("message", "Password reset successfully! You can now log in.");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            Authentication authentication,
            @RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            if (authentication == null) {
                response.put("error", "Unauthorized");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

            User user = userService.findByUsername(authentication.getName()).orElse(null);
            if (user == null) {
                response.put("error", "User not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            String oldPassword = payload.get("oldPassword");
            String newPassword = payload.get("newPassword");
            String confirmPassword = payload.get("confirmPassword");

            if (newPassword == null || !newPassword.equals(confirmPassword)) {
                response.put("error", "New password and confirm password do not match");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            if (newPassword.length() < 6) {
                response.put("error", "New password must be at least 6 characters long");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            boolean success = userService.changePassword(user.getId(), oldPassword, newPassword);
            if (success) {
                response.put("message", "Password changed successfully!");
                return ResponseEntity.ok(response);
            } else {
                response.put("error", "Old password is incorrect");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

        } catch (Exception e) {
            response.put("error", "Failed to change password: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}