package com.attendance.controller;

import com.attendance.entity.Attendance;
import com.attendance.entity.AttendanceToken;
import com.attendance.entity.ClassEntity;
import com.attendance.entity.Subject;
import com.attendance.entity.User;
import com.attendance.service.AttendanceService;
import com.attendance.service.ClassService;
import com.attendance.service.EmailService;
import com.attendance.service.FirebaseAttendanceTokenService;
import com.attendance.service.SubjectService;
import com.attendance.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UserService userService;

    @Autowired
    private SubjectService subjectService;

    @Autowired
    private ClassService classService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private FirebaseAttendanceTokenService firebaseAttendanceTokenService;

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    // ============================================================
    // ADMIN DASHBOARD
    // ============================================================

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard() {
        Map<String, Object> response = new HashMap<>();
        response.put("teachers", userService.findAllTeachers());
        response.put("students", userService.findApprovedStudents());
        response.put("pendingStudents", userService.findPendingStudents());
        response.put("classes", classService.findAllClasses());
        response.put("subjects", subjectService.findAllSubjects());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/teachers")
    public ResponseEntity<List<User>> getAllTeachers() {
        return ResponseEntity.ok(userService.findAllTeachers());
    }

    // ============================================================
    // ADD TEACHER
    // ============================================================

    @PostMapping("/add-teacher")
    public ResponseEntity<?> addTeacher(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String username = payload.get("username");
            String password = payload.get("password");
            String email = payload.get("email");
            String fullName = payload.get("fullName");

            if (userService.existsByUsername(username)) {
                response.put("error", "Username already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            if (userService.existsByEmail(email)) {
                response.put("error", "Email already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            User teacher = new User();
            teacher.setUsername(username);
            teacher.setPassword(password);
            teacher.setEmail(email);
            teacher.setFullName(fullName);
            teacher.setRoleId(1);
            teacher.setIsApproved(true);

            userService.saveUser(teacher);

            emailService.sendTeacherCredentials(email, username, password, fullName);

            response.put("message", "Teacher added successfully! Login credentials have been sent to " + email);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to add teacher: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // ADD CLASS
    // ============================================================

    @PostMapping("/add-class")
    public ResponseEntity<?> addClass(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String className = payload.get("className");
            String classCode = payload.get("classCode");
            String description = payload.get("description");

            if (classService.existsByClassCode(classCode)) {
                response.put("error", "Class code already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            classService.createClass(className, classCode, description);
            response.put("message", "Class added successfully!");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to add class: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // ADD SUBJECT (ADMIN)
    // ============================================================

    @PostMapping("/add-subject")
    public ResponseEntity<?> addSubject(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String subjectName = payload.get("subjectName");
            String subjectCode = payload.get("subjectCode");
            String description = payload.get("description");
            String teacherId = payload.get("teacherId");

            if (subjectService.findBySubjectCode(subjectCode).isPresent()) {
                response.put("error", "Subject code already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            Subject subject = new Subject();
            subject.setSubjectName(subjectName);
            subject.setSubjectCode(subjectCode);
            subject.setDescription(description);
            subject.setTeacherId(teacherId);
            subjectService.saveSubject(subject);

            response.put("message", "Subject added successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to add subject: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // MASTER ACCESS
    // ============================================================

    @GetMapping("/master-access")
    public ResponseEntity<?> masterAccessList() {
        List<User> allUsers = new ArrayList<>();
        List<User> teachers = userService.findAllTeachers();
        List<User> approved = userService.findApprovedStudents();
        List<User> pending = userService.findPendingStudents();
        if (teachers != null) allUsers.addAll(teachers);
        if (approved != null) allUsers.addAll(approved);
        if (pending != null) allUsers.addAll(pending);

        List<Object> result = new ArrayList<>();
        for (User u : allUsers) {
            Map<String, Object> row = new HashMap<>();
            row.put("id", u.getId());
            row.put("fullName", u.getFullName());
            row.put("username", u.getUsername());
            row.put("email", u.getEmail());
            row.put("role", u.isAdmin() ? "ADMIN" : u.isTeacher() ? "TEACHER" : "STUDENT");
            row.put("approved", Boolean.TRUE.equals(u.getIsApproved()));
            result.add(row);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/master-access/{action}")
    public ResponseEntity<?> masterAccessToggle(
            @PathVariable String action,
            @RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        String id = payload.get("id");
        Optional<User> userOpt = userService.findById(id);
        if (userOpt.isEmpty()) {
            response.put("error", "User not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

        User user = userOpt.get();
        boolean grant = "approve".equalsIgnoreCase(action);
        user.setIsApproved(grant);
        userService.updateUser(user);

        response.put("message", (grant ? "Access granted for " : "Access revoked for ") + user.getFullName());
        return ResponseEntity.ok(response);
    }

    // ============================================================
    // UPDATE / DELETE TEACHER
    // ============================================================

    @PostMapping("/update-teacher")
    public ResponseEntity<?> updateTeacher(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String id = payload.get("id");
            String fullName = payload.get("fullName");
            String username = payload.get("username");
            String email = payload.get("email");

            Optional<User> userOpt = userService.findById(id);
            if (userOpt.isPresent()) {
                User user = userOpt.get();

                if (!user.getUsername().equals(username) && userService.existsByUsername(username)) {
                    response.put("error", "Username already exists");
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }

                if (!user.getEmail().equals(email) && userService.existsByEmail(email)) {
                    response.put("error", "Email already exists");
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }

                user.setFullName(fullName);
                user.setUsername(username);
                user.setEmail(email);
                userService.updateUser(user);

                response.put("message", "Teacher updated successfully!");
                return ResponseEntity.ok(response);
            } else {
                response.put("error", "Teacher not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }
        } catch (Exception e) {
            response.put("error", "Failed to update teacher: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/delete-teacher")
    public ResponseEntity<?> deleteTeacher(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            userService.deleteUser(payload.get("id"));
            response.put("message", "Teacher deleted successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to delete teacher: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // UPDATE / DELETE STUDENT
    // ============================================================

    @PostMapping("/update-student")
    public ResponseEntity<?> updateStudent(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String id = payload.get("id");
            String fullName = payload.get("fullName");
            String username = payload.get("username");
            String email = payload.get("email");

            Optional<User> userOpt = userService.findById(id);
            if (userOpt.isPresent()) {
                User user = userOpt.get();

                if (!user.getUsername().equals(username) && userService.existsByUsername(username)) {
                    response.put("error", "Username already exists");
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }

                if (!user.getEmail().equals(email) && userService.existsByEmail(email)) {
                    response.put("error", "Email already exists");
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
                }

                user.setFullName(fullName);
                user.setUsername(username);
                user.setEmail(email);
                userService.updateUser(user);

                response.put("message", "Student updated successfully!");
                return ResponseEntity.ok(response);
            } else {
                response.put("error", "Student not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }
        } catch (Exception e) {
            response.put("error", "Failed to update student: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/delete-student")
    public ResponseEntity<?> deleteStudent(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            userService.deleteUser(payload.get("id"));
            response.put("message", "Student deleted successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to delete student: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // UPDATE / DELETE CLASS
    // ============================================================

    @PostMapping("/update-class")
    public ResponseEntity<?> updateClass(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String id = payload.get("id");
            String className = payload.get("className");
            String classCode = payload.get("classCode");
            String description = payload.get("description");

            Optional<ClassEntity> classOpt = classService.findByClassCode(classCode);
            if (classOpt.isPresent() && !classOpt.get().getId().equals(id)) {
                response.put("error", "Class code already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            ClassEntity classEntity = new ClassEntity();
            classEntity.setId(id);
            classEntity.setClassName(className);
            classEntity.setClassCode(classCode);
            classEntity.setDescription(description);
            classService.saveClass(classEntity);

            response.put("message", "Class updated successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to update class: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/delete-class")
    public ResponseEntity<?> deleteClass(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            classService.deleteClass(payload.get("id"));
            response.put("message", "Class deleted successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to delete class: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // UPDATE / DELETE SUBJECT
    // ============================================================

    @PostMapping("/update-subject")
    public ResponseEntity<?> updateSubject(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            String id = payload.get("id");
            String subjectName = payload.get("subjectName");
            String subjectCode = payload.get("subjectCode");
            String description = payload.get("description");

            Optional<Subject> subjectOpt = subjectService.findBySubjectCode(subjectCode);
            if (subjectOpt.isPresent() && !subjectOpt.get().getId().equals(id)) {
                response.put("error", "Subject code already exists");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            Optional<Subject> existingOpt = subjectService.findById(id);
            if (existingOpt.isPresent()) {
                Subject subject = existingOpt.get();
                subject.setSubjectName(subjectName);
                subject.setSubjectCode(subjectCode);
                subject.setDescription(description);
                subjectService.saveSubject(subject);

                response.put("message", "Subject updated successfully!");
                return ResponseEntity.ok(response);
            } else {
                response.put("error", "Subject not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }
        } catch (Exception e) {
            response.put("error", "Failed to update subject: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/delete-subject")
    public ResponseEntity<?> deleteSubject(@RequestBody Map<String, String> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            subjectService.deleteSubject(payload.get("id"));
            response.put("message", "Subject deleted successfully!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Failed to delete subject: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // SEND MONTHLY ATTENDANCE REPORT
    // ============================================================

    @PostMapping("/send-monthly-report")
    public ResponseEntity<?> sendMonthlyReport(@RequestBody Map<String, Integer> payload) {
        Map<String, Object> response = new HashMap<>();
        try {
            int month = payload.get("month");
            int year = payload.get("year");

            List<User> students = userService.findApprovedStudents();
            List<Attendance> allAttendance = attendanceService.findAll();
            List<Subject> allSubjects = subjectService.findAllSubjects();
            List<AttendanceToken> allTokens = firebaseAttendanceTokenService.findAll();

            Map<String, Subject> subjectMap = allSubjects.stream()
                    .collect(Collectors.toMap(Subject::getId, s -> s, (a, b) -> a));

            Map<String, List<String>> classDatesPerSubject = new LinkedHashMap<>();
            for (AttendanceToken token : allTokens) {
                if (token.getSubjectId() == null || token.getCreatedAt() == null) continue;
                LocalDate tokenDate = parseDateInIST(token.getCreatedAt());
                if (tokenDate == null || tokenDate.getMonthValue() != month || tokenDate.getYear() != year) continue;
                classDatesPerSubject.computeIfAbsent(token.getSubjectId(), k -> new ArrayList<>()).add(tokenDate.toString());
            }

            classDatesPerSubject.replaceAll((subjectId, dates) ->
                    dates.stream().distinct().sorted().collect(Collectors.toList())
            );

            List<Attendance> monthlyAttendance = allAttendance.stream()
                    .filter(a -> {
                        if (a.getAttendanceDate() == null) return false;
                        LocalDate attendanceDate = parseDateInIST(a.getAttendanceDate());
                        return attendanceDate != null
                                && attendanceDate.getMonthValue() == month
                                && attendanceDate.getYear() == year;
                    })
                    .collect(Collectors.toList());

            Map<String, Set<String>> studentEnrolledSubjects = new LinkedHashMap<>();
            for (Attendance attendance : allAttendance) {
                if (attendance.getStudentId() == null || attendance.getSubjectId() == null) continue;
                studentEnrolledSubjects
                        .computeIfAbsent(attendance.getStudentId(), k -> new LinkedHashSet<>())
                        .add(attendance.getSubjectId());
            }

            String monthYear = Month.of(month).getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + year;
            int sent = 0;
            int failed = 0;

            for (User student : students) {
                if (student.getEmail() == null || student.getEmail().isBlank()) continue;

                Set<String> enrolledSubjectIds = studentEnrolledSubjects.getOrDefault(student.getId(), new LinkedHashSet<>());
                Set<String> reportSubjectIds = new LinkedHashSet<>(classDatesPerSubject.keySet());

                if (!enrolledSubjectIds.isEmpty()) {
                    reportSubjectIds.retainAll(enrolledSubjectIds);
                }
                if (reportSubjectIds.isEmpty() && !classDatesPerSubject.isEmpty()) {
                    reportSubjectIds = new LinkedHashSet<>(classDatesPerSubject.keySet());
                }
                if (reportSubjectIds.isEmpty()) continue;

                Map<String, Set<String>> studentPresentDates = new LinkedHashMap<>();
                for (Attendance attendance : monthlyAttendance) {
                    if (!student.getId().equals(attendance.getStudentId())) continue;
                    if (!"PRESENT".equalsIgnoreCase(attendance.getStatus())) continue;
                    if (attendance.getSubjectId() == null) continue;

                    LocalDate presentDate = parseDateInIST(attendance.getAttendanceDate());
                    if (presentDate == null) continue;

                    studentPresentDates
                            .computeIfAbsent(attendance.getSubjectId(), k -> new LinkedHashSet<>())
                            .add(presentDate.toString());
                }

                List< Map<String, String> > rows = new ArrayList<>();
                for (String subjectId : reportSubjectIds) {
                    Subject subject = subjectMap.get(subjectId);
                    if (subject == null) continue;

                    List<String> classDates = classDatesPerSubject.getOrDefault(subjectId, new ArrayList<>());
                    if (classDates.isEmpty()) continue;

                    Set<String> presentDates = studentPresentDates.getOrDefault(subjectId, new LinkedHashSet<>());
                    long total = classDates.size();
                    long present = presentDates.stream().filter(classDates::contains).count();
                    long absent = total - present;
                    double percentage = total > 0 ? (present * 100.0 / total) : 0;

                    String dayWise = classDates.stream()
                            .map(date -> date + ":" + (presentDates.contains(date) ? "PRESENT" : "ABSENT"))
                            .collect(Collectors.joining(","));

                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("subject", subject.getSubjectName() + " (" + subject.getSubjectCode() + ")");
                    row.put("total", String.valueOf(total));
                    row.put("present", String.valueOf(present));
                    row.put("absent", String.valueOf(absent));
                    row.put("percent", String.valueOf(percentage));
                    row.put("dayWise", dayWise);
                    rows.add(row);
                }

                if (rows.isEmpty()) continue;

                List<String> recipients = new ArrayList<>();
                recipients.add(student.getEmail());
                if (student.getParentEmail() != null && !student.getParentEmail().isBlank()) {
                    recipients.add(student.getParentEmail());
                }

                boolean success = emailService.sendMonthlyAttendanceReport(
                        recipients, student.getFullName(), monthYear, rows
                );
                if (success) sent++;
                else failed++;
            }

            String msg = "Monthly report sent to " + sent + " student(s).";
            if (failed > 0) msg += " " + failed + " failed.";

            response.put("message", msg);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to send reports: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // ============================================================
    // SEND OVERALL ATTENDANCE REPORT
    // ============================================================

    @PostMapping("/send-overall-report")
    public ResponseEntity<?> sendOverallReport() {
        Map<String, Object> response = new HashMap<>();
        try {
            List<User> students = userService.findApprovedStudents();
            List<Attendance> allAttendance = attendanceService.findAll();
            List<Subject> allSubjects = subjectService.findAllSubjects();
            List<AttendanceToken> allTokens = firebaseAttendanceTokenService.findAll();

            Map<String, Subject> subjectMap = allSubjects.stream()
                    .collect(Collectors.toMap(Subject::getId, s -> s, (a, b) -> a));

            Map<String, List<String>> allClassDatesPerSubject = new LinkedHashMap<>();
            for (AttendanceToken token : allTokens) {
                if (token.getSubjectId() == null || token.getCreatedAt() == null) continue;
                LocalDate tokenDate = parseDateInIST(token.getCreatedAt());
                if (tokenDate == null) continue;
                allClassDatesPerSubject.computeIfAbsent(token.getSubjectId(), k -> new ArrayList<>()).add(tokenDate.toString());
            }

            allClassDatesPerSubject.replaceAll((subjectId, dates) ->
                    dates.stream().distinct().sorted().collect(Collectors.toList())
            );

            Map<String, Set<String>> studentEnrolledSubjects = new LinkedHashMap<>();
            for (Attendance attendance : allAttendance) {
                if (attendance.getStudentId() == null || attendance.getSubjectId() == null) continue;
                studentEnrolledSubjects
                        .computeIfAbsent(attendance.getStudentId(), k -> new LinkedHashSet<>())
                        .add(attendance.getSubjectId());
            }

            int sent = 0;
            int failed = 0;

            for (User student : students) {
                if (student.getEmail() == null || student.getEmail().isBlank()) continue;

                Set<String> enrolledSubjectIds = studentEnrolledSubjects.getOrDefault(student.getId(), new LinkedHashSet<>());
                Set<String> reportSubjectIds = new LinkedHashSet<>(allClassDatesPerSubject.keySet());

                if (!enrolledSubjectIds.isEmpty()) {
                    reportSubjectIds.retainAll(enrolledSubjectIds);
                }
                if (reportSubjectIds.isEmpty()) continue;

                Map<String, Set<String>> studentPresentDates = new LinkedHashMap<>();
                for (Attendance attendance : allAttendance) {
                    if (!student.getId().equals(attendance.getStudentId())) continue;
                    if (!"PRESENT".equalsIgnoreCase(attendance.getStatus())) continue;
                    if (attendance.getSubjectId() == null) continue;

                    LocalDate presentDate = parseDateInIST(attendance.getAttendanceDate());
                    if (presentDate == null) continue;

                    studentPresentDates
                            .computeIfAbsent(attendance.getSubjectId(), k -> new LinkedHashSet<>())
                            .add(presentDate.toString());
                }

                List< Map<String, String> > rows = new ArrayList<>();
                for (String subjectId : reportSubjectIds) {
                    Subject subject = subjectMap.get(subjectId);
                    if (subject == null) continue;

                    List<String> classDates = allClassDatesPerSubject.getOrDefault(subjectId, new ArrayList<>());
                    if (classDates.isEmpty()) continue;

                    Set<String> presentDates = studentPresentDates.getOrDefault(subjectId, new LinkedHashSet<>());
                    long total = classDates.size();
                    long present = presentDates.stream().filter(classDates::contains).count();
                    long absent = total - present;
                    double percentage = total > 0 ? (present * 100.0 / total) : 0;

                    String dayWise = classDates.stream()
                            .map(date -> date + ":" + (presentDates.contains(date) ? "PRESENT" : "ABSENT"))
                            .collect(Collectors.joining(","));

                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("subject", subject.getSubjectName() + " (" + subject.getSubjectCode() + ")");
                    row.put("total", String.valueOf(total));
                    row.put("present", String.valueOf(present));
                    row.put("absent", String.valueOf(absent));
                    row.put("percent", String.valueOf(percentage));
                    row.put("dayWise", dayWise);
                    rows.add(row);
                }

                if (rows.isEmpty()) continue;

                List<String> recipients = new ArrayList<>();
                recipients.add(student.getEmail());
                if (student.getParentEmail() != null && !student.getParentEmail().isBlank()) {
                    recipients.add(student.getParentEmail());
                }

                boolean success = emailService.sendMonthlyAttendanceReport(
                        recipients, student.getFullName(), "Overall (All Time)", rows
                );
                if (success) sent++;
                else failed++;
            }

            String msg = "Overall report sent to " + sent + " student(s).";
            if (failed > 0) msg += " " + failed + " failed.";

            response.put("message", msg);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to send overall reports: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    private LocalDate parseDateInIST(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDateTime.parse(value).toLocalDate();
        } catch (Exception ignored) {
        }
        try {
            return Instant.parse(value).atZone(IST).toLocalDate();
        } catch (Exception ignored) {
        }
        try {
            return OffsetDateTime.parse(value).atZoneSameInstant(IST).toLocalDate();
        } catch (Exception ignored) {
        }
        return null;
    }
}