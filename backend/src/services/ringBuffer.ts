/**
 * Lock-free ring buffer for signal ingestion.
 * Absorbs bursts up to CAPACITY before applying backpressure.
 * Consumer processes at its own pace - prevents DB from being overwhelmed.
 */

const CAPACITY = 50_000; // max buffered signals

export class RingBuffer<T> {
  private buffer: (T | undefined)[];
  private head = 0;
  private tail = 0;
  private _size = 0;

  constructor(private readonly capacity: number = CAPACITY) {
    this.buffer = new Array(capacity).fill(undefined);
  }

  push(item: T): boolean {
    if (this._size >= this.capacity) return false; // backpressure
    this.buffer[this.tail] = item;
    this.tail = (this.tail + 1) % this.capacity;
    this._size++;
    return true;
  }

  pop(): T | undefined {
    if (this._size === 0) return undefined;
    const item = this.buffer[this.head];
    this.buffer[this.head] = undefined;
    this.head = (this.head + 1) % this.capacity;
    this._size--;
    return item;
  }

  drain(count: number): T[] {
    const items: T[] = [];
    for (let i = 0; i < count && this._size > 0; i++) {
      const item = this.pop();
      if (item !== undefined) items.push(item);
    }
    return items;
  }

  get size(): number {
    return this._size;
  }

  get isFull(): boolean {
    return this._size >= this.capacity;
  }
}
