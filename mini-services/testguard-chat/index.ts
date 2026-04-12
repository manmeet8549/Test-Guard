import { createServer } from "http";
import { Server } from "socket.io";

const httpServer = createServer();
const io = new Server(httpServer, {
  path: "/",
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxPayload: 10 * 1024 * 1024, // 10MB for media frames
});

// ===== Types =====
interface ConnectedStudent {
  id: string;
  name: string;
  email: string;
  socketId: string;
  testId: string;
  currentQuestion: number;
  totalQuestions: number;
  violations: number;
  joinedAt: string;
  timeRemaining: number;
  status: "online" | "away" | "flagged" | "submitted";
  isStreaming: boolean;
  isScreenSharing: boolean;
}

interface TeacherSession {
  id: string;
  socketId: string;
  testId: string;
}

interface MediaFrame {
  studentId: string;
  studentName: string;
  testId: string;
  type: "camera" | "screen";
  data: string; // base64 JPEG
  timestamp: number;
}

// ===== State =====
const connectedStudents = new Map<string, ConnectedStudent>();
const teacherSessions = new Map<string, TeacherSession>();
const testRooms = new Map<string, Set<string>>(); // testId -> Set of socketIds
const studentSockets = new Map<string, string>(); // studentId -> socketId

const generateId = () => Math.random().toString(36).substr(2, 9);

// ===== Helper: Convert ConnectedStudent to StudentStatus (client format) =====
function toStudentStatus(s: ConnectedStudent) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    status: s.status,
    currentQuestion: s.currentQuestion,
    totalQuestions: s.totalQuestions,
    violations: s.violations,
    joinedAt: s.joinedAt,
    timeRemaining: s.timeRemaining,
  };
}

// ===== Helper: Get students for a test room as StudentStatus[] =====
function getStudentStatuses(testId: string) {
  return Array.from(connectedStudents.values())
    .filter((s) => s.testId === testId)
    .map(toStudentStatus);
}

io.on("connection", (socket) => {
  console.log(`[TestGuard] Connected: ${socket.id}`);

  // ===== Teacher joins a test monitoring room =====
  socket.on("teacher-join", (data: { testId: string; teacherId: string }) => {
    const { testId, teacherId } = data;

    // Leave previous rooms
    for (const [roomId, members] of testRooms.entries()) {
      members.delete(socket.id);
      if (members.size === 0) testRooms.delete(roomId);
    }

    socket.join(testId);
    if (!testRooms.has(testId)) testRooms.set(testId, new Set());
    testRooms.get(testId)!.add(socket.id);

    teacherSessions.set(socket.id, { id: teacherId, socketId: socket.id, testId });

    // Send current student list as flat array (StudentStatus format)
    const students = getStudentStatuses(testId);
    socket.emit("student-list", students);

    console.log(`[TestGuard] Teacher ${teacherId} joined room ${testId}. ${students.length} students online.`);
  });

  // ===== Student joins a test =====
  socket.on(
    "student-join",
    (data: {
      testId: string;
      studentId: string;
      studentName: string;
      studentEmail: string;
      totalQuestions: number;
    }) => {
      const { testId, studentId, studentName, studentEmail, totalQuestions } = data;

      socket.join(testId);
      if (!testRooms.has(testId)) testRooms.set(testId, new Set());
      testRooms.get(testId)!.add(socket.id);

      const student: ConnectedStudent = {
        id: studentId,
        name: studentName,
        email: studentEmail,
        socketId: socket.id,
        testId,
        currentQuestion: 0,
        totalQuestions,
        violations: 0,
        joinedAt: new Date().toISOString(),
        timeRemaining: 0,
        status: "online",
        isStreaming: false,
        isScreenSharing: false,
      };

      connectedStudents.set(socket.id, student);
      studentSockets.set(studentId, socket.id);

      // Get ALL students for this test and emit as flat array
      const allStudents = getStudentStatuses(testId);
      io.to(testId).emit("student-list", allStudents);

      // Emit student-joined with full StudentStatus (flat, not wrapped)
      io.to(testId).emit("student-joined", toStudentStatus(student));

      console.log(`[TestGuard] Student ${studentName} joined test ${testId}`);
    }
  );

  // ===== Student starts streaming camera =====
  socket.on("camera-start", (data: { studentId: string; testId: string }) => {
    console.log(`[TestGuard] camera-start from student ${data.studentId} for test ${data.testId}`);
    const student = connectedStudents.get(socket.id);
    if (student) {
      student.isStreaming = true;
      console.log(`[TestGuard] Student ${student.name} started camera streaming`);
      io.to(data.testId).emit("student-camera-status", {
        studentId: data.studentId,
        isStreaming: true,
      });
    }
  });

  // ===== Student stops streaming camera =====
  socket.on("camera-stop", (data: { studentId: string; testId: string }) => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      student.isStreaming = false;
      console.log(`[TestGuard] Student ${student.name} stopped camera streaming`);
      io.to(data.testId).emit("student-camera-status", {
        studentId: data.studentId,
        isStreaming: false,
      });
    }
  });

  // ===== Student starts screen sharing =====
  socket.on("screen-start", (data: { studentId: string; testId: string }) => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      student.isScreenSharing = true;
      console.log(`[TestGuard] Student ${student.name} started screen sharing`);
      io.to(data.testId).emit("student-screen-status", {
        studentId: data.studentId,
        isScreenSharing: true,
      });
    }
  });

  // ===== Student stops screen sharing =====
  socket.on("screen-stop", (data: { studentId: string; testId: string }) => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      student.isScreenSharing = false;
      console.log(`[TestGuard] Student ${student.name} stopped screen sharing`);
      io.to(data.testId).emit("student-screen-status", {
        studentId: data.studentId,
        isScreenSharing: false,
      });
    }
  });

  // ===== Media frame relay (camera or screen) =====
  let frameCount = 0;
  socket.on("media-frame", (data: MediaFrame) => {
    frameCount++;
    // Log first frame and every 50th frame per student to avoid log spam
    if (frameCount <= 2 || frameCount % 50 === 0) {
      const dataLen = typeof data.data === "string" ? data.data.length : 0;
      console.log(`[TestGuard] media-frame #${frameCount}: student=${data.studentId} type=${data.type} dataLen=${dataLen} testId=${data.testId}`);
    }
    // Relay the frame to all teachers in the same test room
    const teachers = Array.from(teacherSessions.values()).filter(
      (t) => t.testId === data.testId
    );
    if (teachers.length === 0 && frameCount <= 2) {
      console.log(`[TestGuard] WARNING: No teachers in room ${data.testId} to relay frame to`);
    }
    for (const teacher of teachers) {
      io.to(teacher.socketId).emit("media-frame", data);
    }
  });

  // ===== Teacher requests screen share from student =====
  socket.on(
    "screen-share-request",
    (data: { testId: string; studentId: string }) => {
      const targetSocketId = studentSockets.get(data.studentId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("screen-share-request", {
          testId: data.testId,
          requestedBy: "teacher",
        });
      }
    }
  );

  // ===== Student updates their progress =====
  socket.on(
    "student-progress",
    (data: { currentQuestion: number; timeRemaining: number }) => {
      const student = connectedStudents.get(socket.id);
      if (student) {
        student.currentQuestion = data.currentQuestion;
        student.timeRemaining = data.timeRemaining;
        const students = getStudentStatuses(student.testId);
        io.to(student.testId).emit("student-list", students);
      }
    }
  );

  // ===== Violation reported =====
  socket.on(
    "violation",
    (data: {
      testId: string;
      studentId: string;
      studentName: string;
      type: string;
      description: string;
    }) => {
      const student = connectedStudents.get(socket.id);
      if (student) {
        student.violations++;
        if (student.violations >= 3) {
          student.status = "flagged";
        }
        const students = getStudentStatuses(data.testId);
        io.to(data.testId).emit("violation-alert", {
          ...data,
          timestamp: new Date().toISOString(),
          totalViolations: student.violations,
        });
        io.to(data.testId).emit("student-list", students);
      }
    }
  );

  // ===== Chat message =====
  socket.on(
    "chat-message",
    (data: {
      testId: string;
      senderId: string;
      senderName: string;
      receiverId?: string | null;
      content: string;
      isBroadcast: boolean;
    }) => {
      const message = {
        id: generateId(),
        ...data,
        isRead: false,
        createdAt: new Date().toISOString(),
      };

      if (data.isBroadcast) {
        // Broadcast to all in the room
        io.to(data.testId).emit("chat-message", message);
      } else {
        // Send to specific receiver + echo to sender + broadcast to teachers
        socket.emit("chat-message", message); // echo to sender

        // If sender is a student, send to the teacher in that room
        const student = connectedStudents.get(socket.id);
        if (student) {
          const teachers = Array.from(teacherSessions.values()).filter(
            (t) => t.testId === data.testId
          );
          for (const teacher of teachers) {
            io.to(teacher.socketId).emit("chat-message", message);
          }
        }

        // If sender is a teacher, send to specific student
        const teacher = teacherSessions.get(socket.id);
        if (teacher && data.receiverId) {
          const targetSocketId = studentSockets.get(data.receiverId);
          if (targetSocketId) {
            io.to(targetSocketId).emit("chat-message", message);
          }
          // Also send to all teachers
          const otherTeachers = Array.from(teacherSessions.values()).filter(
            (t) => t.testId === data.testId && t.socketId !== socket.id
          );
          for (const ot of otherTeachers) {
            io.to(ot.socketId).emit("chat-message", message);
          }
        }
      }
    }
  );

  // ===== Student submits test =====
  socket.on(
    "student-submit",
    (data: { testId: string; studentId: string; studentName: string }) => {
      const student = connectedStudents.get(socket.id);
      if (student) {
        student.isStreaming = false;
        student.isScreenSharing = false;
        student.status = "submitted";
      }
      connectedStudents.delete(socket.id);
      studentSockets.delete(data.studentId);

      // Emit updated student list
      const students = getStudentStatuses(data.testId);
      io.to(data.testId).emit("student-list", students);
      io.to(data.testId).emit("student-submitted", {
        studentId: data.studentId,
        studentName: data.studentName,
      });
      // Notify about media stop
      io.to(data.testId).emit("student-camera-status", {
        studentId: data.studentId,
        isStreaming: false,
      });
      io.to(data.testId).emit("student-screen-status", {
        studentId: data.studentId,
        isScreenSharing: false,
      });
      console.log(`[TestGuard] Student ${data.studentName} submitted test ${data.testId}`);
    }
  );

  // ===== Disconnect =====
  socket.on("disconnect", () => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      connectedStudents.delete(socket.id);
      studentSockets.delete(student.id);
      const students = getStudentStatuses(student.testId);
      io.to(student.testId).emit("student-list", students);
      io.to(student.testId).emit("student-left", {
        studentId: student.id,
        studentName: student.name,
      });
      io.to(student.testId).emit("student-camera-status", {
        studentId: student.id,
        isStreaming: false,
      });
      io.to(student.testId).emit("student-screen-status", {
        studentId: student.id,
        isScreenSharing: false,
      });
      console.log(`[TestGuard] Student ${student.name} disconnected`);
    }

    teacherSessions.delete(socket.id);

    for (const [roomId, members] of testRooms.entries()) {
      members.delete(socket.id);
      if (members.size === 0) testRooms.delete(roomId);
    }

    console.log(`[TestGuard] Disconnected: ${socket.id}`);
  });

  socket.on("error", (error) => {
    console.error(`[TestGuard] Socket error:`, error);
  });
});

const PORT = 3004;
httpServer.listen(PORT, () => {
  console.log(`[TestGuard] Chat/Monitoring server running on port ${PORT}`);
});

process.on("SIGTERM", () => {
  console.log("[TestGuard] Shutting down...");
  httpServer.close(() => process.exit(0));
});

process.on("SIGINT", () => {
  console.log("[TestGuard] Shutting down...");
  httpServer.close(() => process.exit(0));
});
