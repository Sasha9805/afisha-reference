// The rest of the code knows only this class. Which one works is chosen by
// EventsModule: the disk, or S3 if COVERS_BUCKET is set
export abstract class CoversStorage {
  /** Keeps the picture and gives back its new name */
  abstract save(file: Express.Multer.File): Promise<string>;
  abstract remove(name: string): Promise<void>;
}
