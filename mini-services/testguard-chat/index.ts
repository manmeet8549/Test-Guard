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

    // Send current student list to teacher
    const students = Array.from(connectedStudents.values()).filter(
      (s) => s.testId === testId
    );
    socket.emit("student-list", { students });

    console.log(`[TestGuard] Teacher ${teacherId} joined room ${testId}`);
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
        isStreaming: false,
        isScreenSharing: false,
      };

      connectedStudents.set(socket.id, student);
      studentSockets.set(studentId, socket.id);

      // Notify teacher
      const students = Array.from(connectedStudents.values()).filter(
        (s) => s.testId === testId
      );
      io.to(testId).emit("student-list", { students });
      io.to(testId).emit("student-joined", {
        student: { id: studentId, name: studentName },
      });

      console.log(`[TestGuard] Student ${studentName} joined test ${testId}`);
    }
  );

  // ===== Student starts streaming camera =====
  socket.on("camera-start", (data: { studentId: string; testId: string }) => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      student.isStreaming = true;
      console.log(`[TestGuard] Student ${student.name} started camera streaming`);
      // Notify teacher that camera is now active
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
  socket.on("media-frame", (data: MediaFrame) => {
    // Relay the frame to all teachers in the same test room
    const teachers = Array.from(teacherSessions.values()).filter(
      (t) => t.testId === data.testId
    );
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
        const roomStudents = Array.from(connectedStudents.values()).filter(
          (s) => s.testId === student.testId
        );
        io.to(student.testId).emit("student-list", { students: roomStudents });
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
        const roomStudents = Array.from(connectedStudents.values()).filter(
          (s) => s.testId === data.testId
        );
        io.to(data.testId).emit("violation-alert", {
          ...data,
          timestamp: new Date().toISOString(),
          totalViolations: student.violations,
        });
        io.to(data.testId).emit("student-list", { students: roomStudents });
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
          // Student sending to teacher - find teachers in the test room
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
          // Also send to all teachers (for the teacher monitoring view)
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
      }
      connectedStudents.delete(socket.id);
      studentSockets.delete(data.studentId);
      const roomStudents = Array.from(connectedStudents.values()).filter(
        (s) => s.testId === data.testId
      );
      io.to(data.testId).emit("student-submitted", {
        studentId: data.studentId,
        studentName: data.studentName,
        students: roomStudents,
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
      const roomStudents = Array.from(connectedStudents.values()).filter(
        (s) => s.testId === student.testId
      );
      io.to(student.testId).emit("student-left", {
        studentId: student.id,
        studentName: student.name,
        students: roomStudents,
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
