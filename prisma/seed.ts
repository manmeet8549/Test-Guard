import { db } from "@/lib/db";
import { hash } from "crypto";

async function seed() {
  console.log("Seeding database...");

  // Create teacher
  const teacher = await db.user.upsert({
    where: { email: "teacher@testguard.com" },
    update: {},
    create: {
      email: "teacher@testguard.com",
      name: "Dr. Sarah Mitchell",
      password: "teacher123",
      role: "teacher",
    },
  });

  // Create students
  const studentsData = [
    { email: "alice@university.edu", name: "Alice Johnson", password: "student123" },
    { email: "bob@university.edu", name: "Bob Martinez", password: "student123" },
    { email: "charlie@university.edu", name: "Charlie Kim", password: "student123" },
    { email: "diana@university.edu", name: "Diana Patel", password: "student123" },
    { email: "ethan@university.edu", name: "Ethan Wright", password: "student123" },
    { email: "fiona@university.edu", name: "Fiona Chen", password: "student123" },
    { email: "george@university.edu", name: "George Lee", password: "student123" },
    { email: "hannah@university.edu", name: "Hannah Brooks", password: "student123" },
  ];

  const students: any[] = [];
  for (const s of studentsData) {
    const student = await db.user.upsert({
      where: { email: s.email },
      update: {},
      create: { ...s, role: "student" },
    });
    students.push(student);
  }

  // Create a test
  const test1 = await db.test.upsert({
    where: { roomCode: "MATH101" },
    update: {},
    create: {
      title: "Introduction to Calculus - Midterm",
      description: "Mid-term examination covering derivatives, integrals, and limits.",
      subject: "Mathematics",
      duration: 60,
      roomCode: "MATH101",
      status: "published",
      randomize: false,
      maxAttempts: 1,
      showResults: true,
      showCorrect: true,
      tabLimit: 5,
      requireScreen: false,
      teacherId: teacher.id,
    },
  });

  // Create questions for test1
  const q1 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the derivative of f(x) = x²?",
      points: 5,
      order: 0,
      options: {
        create: [
          { text: "2x", isCorrect: true, order: 0 },
          { text: "x", isCorrect: false, order: 1 },
          { text: "2x²", isCorrect: false, order: 2 },
          { text: "x/2", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q2 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the integral of 1/x?",
      points: 5,
      order: 1,
      options: {
        create: [
          { text: "ln|x| + C", isCorrect: true, order: 0 },
          { text: "1/x² + C", isCorrect: false, order: 1 },
          { text: "x ln(x) + C", isCorrect: false, order: 2 },
          { text: "e^x + C", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q3 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the limit of sin(x)/x as x approaches 0?",
      points: 5,
      order: 2,
      options: {
        create: [
          { text: "0", isCorrect: false, order: 0 },
          { text: "1", isCorrect: true, order: 1 },
          { text: "Infinity", isCorrect: false, order: 2 },
          { text: "Undefined", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q4 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "If f(x) = e^(3x), what is f'(x)?",
      points: 5,
      order: 3,
      options: {
        create: [
          { text: "3e^(3x)", isCorrect: true, order: 0 },
          { text: "e^(3x)", isCorrect: false, order: 1 },
          { text: "3xe^(3x)", isCorrect: false, order: 2 },
          { text: "e^(3x) / 3", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q5 = await db.question.create({
    data: {
      testId: test1.id,
      type: "text",
      text: "Explain the chain rule in calculus and provide an example of its application.",
      points: 10,
      order: 4,
    },
  });

  const q6 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the second derivative of f(x) = 4x³?",
      points: 5,
      order: 5,
      options: {
        create: [
          { text: "12x", isCorrect: false, order: 0 },
          { text: "24x", isCorrect: true, order: 1 },
          { text: "12x²", isCorrect: false, order: 2 },
          { text: "24", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q7 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "Which of the following is the power rule for differentiation?",
      points: 5,
      order: 6,
      options: {
        create: [
          { text: "d/dx(xⁿ) = nx^(n-1)", isCorrect: true, order: 0 },
          { text: "d/dx(xⁿ) = (n-1)x^n", isCorrect: false, order: 1 },
          { text: "d/dx(xⁿ) = x^(n+1)", isCorrect: false, order: 2 },
          { text: "d/dx(xⁿ) = nx^n", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q8 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the derivative of sin(x)?",
      points: 5,
      order: 7,
      options: {
        create: [
          { text: "-cos(x)", isCorrect: false, order: 0 },
          { text: "cos(x)", isCorrect: true, order: 1 },
          { text: "-sin(x)", isCorrect: false, order: 2 },
          { text: "tan(x)", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  const q9 = await db.question.create({
    data: {
      testId: test1.id,
      type: "text",
      text: "Describe the relationship between differentiation and integration (Fundamental Theorem of Calculus).",
      points: 10,
      order: 8,
    },
  });

  const q10 = await db.question.create({
    data: {
      testId: test1.id,
      type: "mcq",
      text: "What is the derivative of ln(x)?",
      points: 5,
      order: 9,
      options: {
        create: [
          { text: "1/x", isCorrect: true, order: 0 },
          { text: "x", isCorrect: false, order: 1 },
          { text: "ln(x)/x", isCorrect: false, order: 2 },
          { text: "1/ln(x)", isCorrect: false, order: 3 },
        ],
      },
    },
  });

  // Create a second test
  const test2 = await db.test.upsert({
    where: { roomCode: "PHYS201" },
    update: {},
    create: {
      title: "Physics: Mechanics - Final Exam",
      description: "Comprehensive final covering Newton's laws, energy, momentum, and rotational motion.",
      subject: "Physics",
      duration: 90,
      roomCode: "PHYS201",
      status: "completed",
      randomize: true,
      maxAttempts: 1,
      showResults: true,
      showCorrect: true,
      tabLimit: 3,
      requireScreen: false,
      teacherId: teacher.id,
    },
  });

  // Questions for test2
  await db.question.createMany({
    data: [
      { testId: test2.id, type: "mcq", text: "What is Newton's second law?", points: 5, order: 0 },
      { testId: test2.id, type: "mcq", text: "What is the unit of force?", points: 3, order: 1 },
      { testId: test2.id, type: "mcq", text: "What is kinetic energy?", points: 5, order: 2 },
      { testId: test2.id, type: "text", text: "Explain conservation of momentum.", points: 10, order: 3 },
      { testId: test2.id, type: "mcq", text: "What is gravitational acceleration on Earth?", points: 3, order: 4 },
    ],
  });

  // Create a third draft test
  const test3 = await db.test.upsert({
    where: { roomCode: "CS301" },
    update: {},
    create: {
      title: "Data Structures & Algorithms",
      description: "Covering arrays, linked lists, trees, sorting, and searching algorithms.",
      subject: "Computer Science",
      duration: 45,
      roomCode: "CS301",
      status: "draft",
      randomize: false,
      maxAttempts: 2,
      showResults: true,
      showCorrect: false,
      tabLimit: 5,
      requireScreen: true,
      teacherId: teacher.id,
    },
  });

  // Create submissions for test2 (completed test) to show analytics
  const scores = [92, 78, 85, 65, 88, 95, 72, 81];
  for (let i = 0; i < Math.min(students.length, scores.length); i++) {
    await db.submission.create({
      data: {
        testId: test2.id,
        studentId: students[i].id,
        score: scores[i],
        totalPoints: Math.round(scores[i] * 0.26),
        maxPoints: 26,
        timeSpent: 3600 + Math.floor(Math.random() * 1800),
        status: i === 3 ? "flagged" : "submitted",
        submittedAt: new Date(Date.now() - (8 - i) * 86400000),
      },
    });
  }

  // Create some violations for the flagged student
  await db.violation.create({
    data: {
      testId: test2.id,
      studentId: students[3].id,
      type: "tab_switch",
      description: "Student switched tabs 3 times during the exam",
      timestamp: new Date(Date.now() - 5 * 86400000),
    },
  });

  await db.violation.create({
    data: {
      testId: test2.id,
      studentId: students[3].id,
      type: "face_not_detected",
      description: "No face detected for 15 seconds",
      timestamp: new Date(Date.now() - 5 * 86400000 + 120000),
    },
  });

  console.log("Database seeded successfully!");
  console.log("");
  console.log("=== TEST ACCOUNTS ===");
  console.log("");
  console.log("Teacher Account:");
  console.log("  Email: teacher@testguard.com");
  console.log("  Password: teacher123");
  console.log("");
  console.log("Student Accounts:");
  console.log("  Email: alice@university.edu | Password: student123");
  console.log("  Email: bob@university.edu | Password: student123");
  console.log("  (All students use password: student123)");
  console.log("");
  console.log("=== TEST ROOM CODES ===");
  console.log("  MATH101 - Introduction to Calculus (Published)");
  console.log("  PHYS201 - Physics Mechanics (Completed)");
  console.log("  CS301 - Data Structures (Draft)");
  console.log("");
}

seed()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
