/** Best to worst. Shared links store a grade by its place here, so the order must stay. */
export const GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];

export function gradeColor(grade: string): string {
  if (grade.startsWith("A")) return "#7fff00";
  if (grade.startsWith("B")) return "#00e5ff";
  if (grade.startsWith("C")) return "#ffd700";
  if (grade.startsWith("D")) return "#ff8c00";
  return "#ff3d57";
}
