export class RegistrationResponse {
  id: number;
  eventId: number;
  userId: number;
  createdAt: Date;
}

export class SeatsResponse {
  capacity: number;
  taken: number;
  free: number;
}
