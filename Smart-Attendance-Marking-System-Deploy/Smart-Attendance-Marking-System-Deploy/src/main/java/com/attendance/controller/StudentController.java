package com.attendance.controller;

import com.attendance.entity.Attendance;
import com.attendance.entity.AttendanceToken;
import com.attendance.entity.Subject;
import com.attendance.entity.User;
import com.attendance.service.AttendanceService;
import com.attendance.service.AttendanceTokenService;
import com.attendance.service.SubjectService;
import com.attendance.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/student")
public class StudentController {

    @Autowired
    private UserService userService;

    @Autowired
    private SubjectService subjectService;

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private AttendanceTokenService attendanceTokenService;

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        User student = userService.findByUsername(authentication.getName()).orElse(null);

        if (student == null) {
            response.put("error", "Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        if (!Boolean.TRUE.equals(student.getIsApproved())) {
            response.put("error", "Your account is pending approval from teacher.");
            response.put("approved", false);
            response.put("student", student);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
        }

        List<Subject> subjects = subjectService.findAllSubjects();
        Map<String, User> teacherMap = new HashMap<>();
        for (Subject subject : subjects) {
            if (subject.getTeacherId() != null && !teacherMap.containsKey(subject.getTeacherId())) {
                userService.findById(subject.getTeacherId()).ifPresent(teacher ->
                        teacherMap.put(subject.getTeacherId(), teacher)
                );
            }
        }

        List<Attendance> attendanceList = attendanceService.findByStudent(student);
        Map<String, Subject> subjectMap = new HashMap<>();
        for (Attendance attendance : attendanceList) {
            if (attendance.getSubjectId() != null && !subjectMap.containsKey(attendance.getSubjectId())) {
                subjectService.findById(attendance.getSubjectId()).ifPresent(subj ->
                        subjectMap.put(attendance.getSubjectId(), subj)
                );
            }
        }

        response.put("student", student);
        response.put("subjects", subjects);
        response.put("teacherMap", teacherMap);
        response.put("attendanceList", attendanceList);
        response.put("subjectMap", subjectMap);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/mark-attendance")
    public ResponseEntity<?> markAttendanceData() {
        Map<String, Object> response = new HashMap<>();
        List<Subject> subjects = subjectService.findAllSubjects();
        Map<String, User> teacherMap = new HashMap<>();
        for (Subject subject : subjects) {
            if (subject.getTeacherId() != null && !teacherMap.containsKey(subject.getTeacherId())) {
                userService.findById(subject.getTeacherId()).ifPresent(teacher ->
                        teacherMap.put(subject.getTeacherId(), teacher)
                );
            }
        }
        response.put("subjects", subjects);
        response.put("teacherMap", teacherMap);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/mark-attendance")
    public ResponseEntity<?> markAttendance(
            Authentication authentication,
            @RequestBody Map<String, Object> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            User student = userService.findByUsername(authentication.getName()).orElse(null);
            if (student == null) {
                response.put("error", "Unauthorized");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

            if (!Boolean.TRUE.equals(student.getIsApproved())) {
                response.put("error", "Your account is not approved yet");
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }

            String subjectCode = payload.get("subjectCode") != null ? payload.get("subjectCode").toString() : "";
            Double latitude = payload.get("latitude") != null ? Double.valueOf(payload.get("latitude").toString()) : null;
            Double longitude = payload.get("longitude") != null ? Double.valueOf(payload.get("longitude").toString()) : null;
            String locationAddress = payload.get("locationAddress") != null ? payload.get("locationAddress").toString() : null;

            Subject subject = subjectService.findBySubjectCode(subjectCode).orElse(null);
            if (subject == null) {
                response.put("error", "Invalid subject code");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            if (attendanceService.hasMarkedAttendanceToday(student, subject)) {
                response.put("error", "Attendance already marked for today");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            attendanceService.markAttendance(
                    student,
                    subject,
                    latitude != null ? latitude : 0.0,
                    longitude != null ? longitude : 0.0,
                    locationAddress != null ? locationAddress : "Location not provided"
            );

            response.put("message", "Attendance marked successfully!");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to mark attendance: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/mark-attendance-qr")
    public ResponseEntity<?> markAttendanceViaQr(
            Authentication authentication,
            @RequestBody Map<String, Object> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            User student = userService.findByUsername(authentication.getName()).orElse(null);
            if (student == null) {
                response.put("error", "Unauthorized");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

            if (!Boolean.TRUE.equals(student.getIsApproved())) {
                response.put("error", "Your account is not approved yet");
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }

            String tokenValue = null;
            if (payload.get("tokenValue") != null) tokenValue = payload.get("tokenValue").toString();
            else if (payload.get("qrToken") != null) tokenValue = payload.get("qrToken").toString();
            else if (payload.get("token") != null) tokenValue = payload.get("token").toString();

            Double latitude = payload.get("latitude") != null ? Double.valueOf(payload.get("latitude").toString()) : null;
            Double longitude = payload.get("longitude") != null ? Double.valueOf(payload.get("longitude").toString()) : null;
            String locationAddress = payload.get("locationAddress") != null ? payload.get("locationAddress").toString() : null;

            AttendanceToken attendanceToken = attendanceTokenService.getActiveToken(tokenValue).orElse(null);
            if (attendanceToken == null) {
                response.put("error", "Invalid or expired QR token");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            Subject subject = subjectService.findById(attendanceToken.getSubjectId()).orElse(null);
            if (subject == null) {
                response.put("error", "Subject not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            if (attendanceService.hasMarkedAttendanceToday(student, subject)) {
                response.put("error", "Attendance already marked for today for this subject");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            // Proximity check: student must be within 100m of teacher's location
            if (attendanceToken.getTeacherLatitude() != null && attendanceToken.getTeacherLongitude() != null) {
                if (latitude == null || longitude == null) {
                    response.put("error", "Your location is required to mark attendance. Please allow location access.");
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }
                double distance = calculateDistance(
                        attendanceToken.getTeacherLatitude(), attendanceToken.getTeacherLongitude(),
                        latitude, longitude
                );
                if (distance > 100) {
                    response.put("error", String.format(
                            "You are not in class. You are %.0f meters away from the classroom (maximum allowed: 100 meters).",
                            distance
                    ));
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }
            }

            attendanceService.markAttendance(
                    student,
                    subject,
                    latitude != null ? latitude : 0.0,
                    longitude != null ? longitude : 0.0,
                    locationAddress != null ? locationAddress : "Marked via QR"
            );

            response.put("message", "Attendance marked successfully using QR code!");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to mark attendance: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/view-attendance")
    public ResponseEntity<?> viewAttendance(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        User student = userService.findByUsername(authentication.getName()).orElse(null);

        if (student == null) {
            response.put("error", "Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        List<Attendance> attendanceList = attendanceService.findByStudent(student);
        Map<String, Subject> subjectMap = new HashMap<>();
        Map<String, User> teacherMap = new HashMap<>();

        for (Attendance attendance : attendanceList) {
            if (attendance.getSubjectId() != null && !subjectMap.containsKey(attendance.getSubjectId())) {
                subjectService.findById(attendance.getSubjectId()).ifPresent(subj -> {
                    subjectMap.put(attendance.getSubjectId(), subj);
                    if (subj.getTeacherId() != null && !teacherMap.containsKey(subj.getTeacherId())) {
                        userService.findById(subj.getTeacherId()).ifPresent(teacher ->
                                teacherMap.put(subj.getTeacherId(), teacher)
                        );
                    }
                });
            }
        }

        response.put("student", student);
        response.put("attendanceList", attendanceList);
        response.put("subjectMap", subjectMap);
        response.put("teacherMap", teacherMap);
        return ResponseEntity.ok(response);
    }

    // Haversine formula — returns distance in meters between two GPS coordinates
    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371000;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}