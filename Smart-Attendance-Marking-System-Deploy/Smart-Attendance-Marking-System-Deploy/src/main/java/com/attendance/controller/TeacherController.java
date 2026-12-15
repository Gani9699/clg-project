package com.attendance.controller;

import com.attendance.entity.Attendance;
import com.attendance.entity.AttendanceToken;
import com.attendance.entity.Subject;
import com.attendance.entity.User;
import com.attendance.service.AttendanceService;
import com.attendance.service.AttendanceTokenService;
import com.attendance.service.ClassService;
import com.attendance.service.SubjectService;
import com.attendance.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/teacher")
public class TeacherController {

    @Autowired
    private UserService userService;

    @Autowired
    private SubjectService subjectService;

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private AttendanceTokenService attendanceTokenService;

    @Autowired
    private ClassService classService;

    private String buildFrontendQrUrl(HttpServletRequest request, String tokenValue) {
        String origin = request.getHeader("Origin");
        if (origin == null || origin.isBlank()) {
            origin = "http://localhost:5173";
        }
        return origin + "/student/mark-attendance-qr?token=" + tokenValue;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        try {
            User teacher = userService.findByUsername(authentication.getName()).orElse(null);
            if (teacher == null || !teacher.isTeacher()) {
                response.put("error", "Access denied");
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }

            List<User> pending = userService.findPendingStudents();
            List<User> approved = userService.findApprovedStudents();

            response.put("teacher", teacher);
            response.put("subjects", subjectService.findByTeacher(teacher));
            response.put("pendingStudents", pending != null ? pending : new ArrayList<>());
            response.put("approvedStudents", approved != null ? approved : new ArrayList<>());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "An error occurred: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/approve-student/{studentId}")
    public ResponseEntity<?> approveStudent(@PathVariable String studentId) {
        Map<String, Object> response = new HashMap<>();
        try {
            userService.approveStudent(studentId);
            response.put("message", "Student approved successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to approve student: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/add-subject")
    public ResponseEntity<?> addSubjectData(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        User teacher = userService.findByUsername(authentication.getName()).orElse(null);
        response.put("teacher", teacher);
        response.put("classes", classService.findAllClasses());
        response.put("defaultSubjects", subjectService.findAllDefaultSubjects());
        response.put("allSubjects", subjectService.findAllSubjects());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/add-subject")
    public ResponseEntity<?> addSubject(
            Authentication authentication,
            @RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            User teacher = userService.findByUsername(authentication.getName()).orElse(null);
            if (teacher == null) {
                response.put("error", "Unauthorized");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

            Subject subject = new Subject();
            subject.setSubjectName(payload.get("subjectName"));
            subject.setSubjectCode(payload.get("subjectCode"));
            subject.setDescription(payload.get("description"));
            subject.setTeacherId(teacher.getId());
            subject.setClassId(payload.get("classId"));
            subjectService.saveSubject(subject);

            response.put("message", "Subject added successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to add subject: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @GetMapping("/view-attendance/{subjectId}")
    public ResponseEntity<?> viewAttendance(
            @PathVariable String subjectId,
            Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        User teacher = userService.findByUsername(authentication.getName()).orElse(null);
        if (teacher == null) {
            response.put("error", "Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        Optional<Subject> subjectOpt = subjectService.findById(subjectId)
                .filter(subject -> subject.getTeacherId() != null && subject.getTeacherId().equals(teacher.getId()));
        if (subjectOpt.isEmpty()) {
            response.put("error", "Subject not found or access denied");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

        Subject subject = subjectOpt.get();
        List<Attendance> attendanceList = attendanceService.findBySubject(subject);
        Map<String, User> studentMap = new HashMap<>();
        for (Attendance attendance : attendanceList) {
            if (attendance.getStudentId() != null && !studentMap.containsKey(attendance.getStudentId())) {
                userService.findById(attendance.getStudentId()).ifPresent(student ->
                        studentMap.put(attendance.getStudentId(), student)
                );
            }
        }

        response.put("subject", subject);
        response.put("attendanceList", attendanceList);
        response.put("studentMap", studentMap);
        attendanceTokenService.getLatestActiveTokenForSubject(subject)
                .ifPresent(token -> response.put("activeToken", token));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/subjects/{subjectId}/generate-qr")
    public ResponseEntity<?> generateQrCode(
            @PathVariable String subjectId,
            Authentication authentication,
            HttpServletRequest request,
            @RequestBody(required = false) Map<String, Object> payload) {
        Map<String, Object> response = new HashMap<>();
        User teacher = userService.findByUsername(authentication.getName()).orElse(null);
        if (teacher == null) {
            response.put("error", "Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        Optional<Subject> subjectOpt = subjectService.findById(subjectId)
                .filter(subject -> subject.getTeacherId() != null && subject.getTeacherId().equals(teacher.getId()));
        if (subjectOpt.isEmpty()) {
            response.put("error", "Subject not found or access denied");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

        Double teacherLatitude = null;
        Double teacherLongitude = null;
        if (payload != null) {
            if (payload.get("teacherLatitude") != null && !payload.get("teacherLatitude").toString().isBlank()) {
                teacherLatitude = Double.valueOf(payload.get("teacherLatitude").toString());
            }
            if (payload.get("teacherLongitude") != null && !payload.get("teacherLongitude").toString().isBlank()) {
                teacherLongitude = Double.valueOf(payload.get("teacherLongitude").toString());
            }
        }

        Subject subject = subjectOpt.get();
        AttendanceToken token = attendanceTokenService.generateToken(teacher, subject, teacherLatitude, teacherLongitude);
        String qrUrl = buildFrontendQrUrl(request, token.getToken());

        response.put("message", "QR code generated successfully!");
        response.put("subject", subject);
        response.put("qrToken", token.getToken());
        response.put("qrExpiresAt", token.getExpiresAt());
        response.put("qrUrl", qrUrl);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/subjects/{subjectId}/qr")
    public ResponseEntity<?> viewQrData(
            @PathVariable String subjectId,
            Authentication authentication,
            HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        User teacher = userService.findByUsername(authentication.getName()).orElse(null);
        if (teacher == null) {
            response.put("error", "Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        Optional<Subject> subjectOpt = subjectService.findById(subjectId)
                .filter(subject -> subject.getTeacherId() != null && subject.getTeacherId().equals(teacher.getId()));
        if (subjectOpt.isEmpty()) {
            response.put("error", "Subject not found or access denied");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

        Subject subject = subjectOpt.get();
        response.put("subject", subject);

        attendanceTokenService.getLatestActiveTokenForSubject(subject).ifPresent(token -> {
            response.put("qrToken", token.getToken());
            response.put("qrExpiresAt", token.getExpiresAt());
            response.put("qrUrl", buildFrontendQrUrl(request, token.getToken()));
        });

        return ResponseEntity.ok(response);
    }
}