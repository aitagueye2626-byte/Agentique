export class ErreurMetier extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ErreurMetier';
    this.status = status;
  }
}
