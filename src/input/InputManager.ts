export class InputManager {
  private keys = new Set<string>();

  constructor() {
    window.addEventListener(
      "keydown",
      (event) => {
        this.keys.add(
          event.key.toLowerCase()
        );
      }
    );

    window.addEventListener(
      "keyup",
      (event) => {
        this.keys.delete(
          event.key.toLowerCase()
        );
      }
    );
  }

  getKeys() {
    return this.keys;
  }
}