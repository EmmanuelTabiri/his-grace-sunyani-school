import { classroomUrl, photoSet } from "@/lib/school-photos";

export const classroomPhoto = {
  src: classroomUrl,
  alt: "Pupils at their desks in a His Grace Academy classroom",
};
export const learningStages = [
  {
    title: "Early years",
    range: "Nursery & kindergarten",
    description:
      "Starting school for the first time? Talk with us about settling in, the daily routine and which class will suit your child.",
  },
  {
    title: "Primary",
    range: "Basic 1 – 6",
    description:
      "Ask about the subjects your child will study, what to bring on the first day and how to follow classwork at home.",
  },
  {
    title: "Junior high",
    range: "JHS 1 – 3",
    description:
      "Meet the school team to discuss the move to junior high, subject choices and how teachers share progress with families.",
  },
];
export const topics = [
  "General enquiry",
  "School visit",
  "Admissions",
  ...learningStages.map((s) => s.title),
  "Portal support",
];
export { photoSet };
