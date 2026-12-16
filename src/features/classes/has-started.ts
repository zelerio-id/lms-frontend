/** An outcome can be recorded from the class's start time, the same rule the API enforces. */
export function hasStarted(startsAt: string, now: number): boolean {
  return new Date(startsAt).getTime() <= now;
}
