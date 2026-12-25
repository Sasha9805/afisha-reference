// «it has happened»: the past tense, and only ids - who listens reads the rest
export class RegistrationCreated {
  static readonly event = 'registration.created';

  constructor(
    readonly registrationId: number,
    readonly eventId: number,
  ) {}
}
