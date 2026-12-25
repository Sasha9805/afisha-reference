// «it has happened»: the past tense, and only ids - who listens reads the rest
export class RegistrationCreated {
  static readonly event = 'registration.created';

  constructor(
    readonly registrationId: number,
    readonly eventId: number,
    readonly userId: number,
  ) {}
}

export class RegistrationCancelled {
  static readonly event = 'registration.cancelled';

  constructor(
    readonly eventId: number,
    readonly userId: number,
  ) {}
}
