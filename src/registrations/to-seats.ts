// the organizer can make the capacity smaller than the number of guests
export function toSeats(capacity: number, taken: number) {
  return { capacity, taken, free: Math.max(capacity - taken, 0) };
}
