import { compactTimestamp } from "./timestamp";
import type { StudentCredentials } from "../config/types";

const FIRST_NAMES = [
  "Aarav",
  "Ananya",
  "Diya",
  "Ishaan",
  "Kabir",
  "Meera",
  "Neha",
  "Rohan",
  "Sara",
  "Vihaan",
];

const LAST_NAMES = [
  "Sharma",
  "Patel",
  "Singh",
  "Gupta",
  "Reddy",
  "Nair",
  "Khan",
  "Das",
  "Iyer",
  "Joshi",
];

const COLLEGES = [
  "Demo University",
  "National Institute of Technology",
  "State College of Engineering",
];

const COURSES = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical Engineering",
];

const YEARS = ["1", "2", "3", "4"];

/** In-memory set so one process never reuses an email. */
const usedEmails = new Set<string>();
const usedUsernames = new Set<string>();

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomDigits(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += Math.floor(Math.random() * 10).toString();
  }
  return out;
}

function randomAlpha(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/** Unique email: timestamp + random suffix. Never reused in-process. */
export function generateUniqueEmail(domain = "example.com"): string {
  let email: string;
  do {
    email = `student.${compactTimestamp()}.${randomAlpha(3)}${randomDigits(4)}@${domain}`;
  } while (usedEmails.has(email));
  usedEmails.add(email);
  return email;
}

/** Unique username (app login uses email; username is for test identity). */
export function generateUsername(prefix = "student"): string {
  let username: string;
  do {
    username = `${prefix}_${compactTimestamp()}_${randomAlpha(2)}${randomDigits(3)}`.toLowerCase();
  } while (usedUsernames.has(username));
  usedUsernames.add(username);
  return username;
}

export function generatePassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%";
  const all = upper + lower + digits + special;

  const required = [
    pick([...upper]),
    pick([...lower]),
    pick([...digits]),
    pick([...special]),
  ];

  while (required.length < length) {
    required.push(pick([...all]));
  }

  for (let i = required.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [required[i], required[j]] = [required[j], required[i]];
  }

  return required.join("");
}

export function generateFullName(): string {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

export type StudentOverrides = Partial<StudentCredentials>;

/**
 * Generates a unique student account for signup tests.
 * Every call produces a new email/username.
 */
export function generateRandomStudent(
  overrides: StudentOverrides = {}
): StudentCredentials {
  return {
    fullName: overrides.fullName ?? generateFullName(),
    email: overrides.email ?? generateUniqueEmail(),
    username: overrides.username ?? generateUsername(),
    password: overrides.password ?? generatePassword(),
    dateOfBirth: overrides.dateOfBirth ?? "2003-05-15",
    college: overrides.college ?? pick(COLLEGES),
    course: overrides.course ?? pick(COURSES),
    year: overrides.year ?? pick(YEARS),
  };
}

/** Batch of unique students (e.g. concurrent classroom). */
export function generateStudentBatch(count: number): StudentCredentials[] {
  return Array.from({ length: count }, () => generateRandomStudent());
}

export function resetGeneratedIdentityCache(): void {
  usedEmails.clear();
  usedUsernames.clear();
}
