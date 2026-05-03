import { RingBuffer } from '../services/ringBuffer';

describe('RingBuffer', () => {
  it('accepts and returns items in FIFO order', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1); buf.push(2); buf.push(3);
    expect(buf.pop()).toBe(1);
    expect(buf.pop()).toBe(2);
    expect(buf.pop()).toBe(3);
  });

  it('returns false when full (backpressure)', () => {
    const buf = new RingBuffer<number>(3);
    expect(buf.push(1)).toBe(true);
    expect(buf.push(2)).toBe(true);
    expect(buf.push(3)).toBe(true);
    expect(buf.push(4)).toBe(false); // full
    expect(buf.size).toBe(3);
  });

  it('drains up to N items', () => {
    const buf = new RingBuffer<number>(10);
    for (let i = 0; i < 7; i++) buf.push(i);
    const drained = buf.drain(5);
    expect(drained.length).toBe(5);
    expect(buf.size).toBe(2);
  });

  it('reports isFull correctly', () => {
    const buf = new RingBuffer<number>(2);
    buf.push(1); buf.push(2);
    expect(buf.isFull).toBe(true);
    buf.pop();
    expect(buf.isFull).toBe(false);
  });

  it('handles wrap-around correctly', () => {
    const buf = new RingBuffer<number>(3);
    buf.push(1); buf.push(2); buf.push(3);
    buf.pop(); buf.pop();
    buf.push(4); buf.push(5);
    const all = buf.drain(10);
    expect(all).toEqual([3, 4, 5]);
  });
});
