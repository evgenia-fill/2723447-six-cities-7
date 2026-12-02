export interface DocumentFinderInterface {
  findById(id: string): Promise<unknown | null>;
}
