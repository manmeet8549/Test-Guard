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
}

interface TeacherSession {
  id: string;
  socketId: string;
  testId: string;
}

// ===== State =====
const connectedStudents = new Map<string, ConnectedStudent>();
const teacherSessions = new Map<string, TeacherSession>();
const testRooms = new Map<string, Set<string>>(); // testId -> Set of socketIds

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
      };

      connectedStudents.set(socket.id, student);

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
      receiverId?: string;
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
        io.to(data.testId).emit("chat-message", message);
      } else if (data.receiverId) {
        // Send to specific teacher/student
        const targetSocket = Array.from(connectedStudents.entries()).find(
          ([, s]) => s.id === data.receiverId || s.socketId === data.receiverId
        );
        const teacherSocket = Array.from(teacherSessions.entries()).find(
          ([, t]) => t.id === data.receiverId
        );

        socket.emit("chat-message", message); // echo to sender
        if (targetSocket) {
          io.to(targetSocket[0]).emit("chat-message", message);
        }
        if (teacherSocket) {
          io.to(teacherSocket[0]).emit("chat-message", message);
        }
        // Also broadcast to all in the room for teacher view
        io.to(data.testId).emit("chat-message", message);
      }
    }
  );

  // ===== Screen share request =====
  socket.on(
    "screen-share-request",
    (data: { testId: string; studentId: string }) => {
      const targetSocket = Array.from(connectedStudents.entries()).find(
        ([, s]) => s.id === data.studentId
      );
      if (targetSocket) {
        io.to(targetSocket[0]).emit("screen-share-request", {
          testId: data.testId,
        });
      }
    }
  );

  // ===== Student submits test =====
  socket.on(
    "student-submit",
    (data: { testId: string; studentId: string; studentName: string }) => {
      connectedStudents.delete(socket.id);
      const roomStudents = Array.from(connectedStudents.values()).filter(
        (s) => s.testId === data.testId
      );
      io.to(data.testId).emit("student-submitted", {
        studentId: data.studentId,
        studentName: data.studentName,
        students: roomStudents,
      });
      console.log(`[TestGuard] Student ${data.studentName} submitted test ${data.testId}`);
    }
  );

  // ===== Disconnect =====
  socket.on("disconnect", () => {
    const student = connectedStudents.get(socket.id);
    if (student) {
      connectedStudents.delete(socket.id);
      const roomStudents = Array.from(connectedStudents.values()).filter(
        (s) => s.testId === student.testId
      );
      io.to(student.testId).emit("student-left", {
        studentId: student.id,
        studentName: student.name,
        students: roomStudents,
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
