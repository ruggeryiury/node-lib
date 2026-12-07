/* eslint-disable no-unused-vars */
type EnumEntry = string | readonly [key: string, value: unknown]

/**
 * Recursively builds an enum shape from an array of entries.
 * Standalone strings receive sequential numeric values, while
 * tuple entries preserve their explicitly assigned values.
 */
type BuildEnum<T extends readonly EnumEntry[], Index extends unknown[] = [], Result = {}> = T extends readonly [infer Head, ...infer Tail] ? (Tail extends readonly EnumEntry[] ? (Head extends string ? BuildEnum<Tail, [...Index, unknown], Result & { [K in Head]: Index['length'] }> : Head extends readonly [infer K extends string, infer V] ? BuildEnum<Tail, Index, Result & { [P in K]: V }> : Result) : Result) : Result

/**
 * Represents an immutable enumeration of keys and their associated values.
 */
export class Enum<T extends Record<string | number, unknown>> {
  readonly name?: Readonly<string>
  readonly shape: Readonly<T>

  /**
   * Represents an immutable enumeration of keys and their associated values.
   * - - - -
   * @param {T} shape The shape of the enum object.
   * @param {string | undefined} [name] `OPTIONAL` The name of the enum object.
   */
  constructor(shape: T, name?: string) {
    this.name = name
    this.shape = Object.freeze(shape)
  }

  /**
   * Creates an Enum instance from an array of entries.
   *
   * Standalone strings are automatically assigned sequential numeric values,
   * starting at zero. Tuple entries allow explicitly assigning a value to a key.
   * - - - -
   * @param {U} entries Enumeration entries.
   * @returns {Enum<BuildEnum<U>>} A new Enum instance with the inferred enumeration shape.
   */
  static fromArray<const U extends readonly EnumEntry[]>(entries: U): Enum<BuildEnum<U>> {
    let index = 0

    const shape = Object.fromEntries(entries.map((entry) => (typeof entry === 'string' ? [entry, index++] : entry))) as BuildEnum<U>

    return new Enum(shape)
  }

  /**
   * Retrieves the value associated with a given key.
   * - - - -
   * @param {K} key Enumeration key.
   * @returns {T[K]} The value associated with the key.
   */
  valueByKey<K extends keyof T>(key: K): T[K] {
    return this.shape[key]
  }
  /**
   * Retrieves the first key associated with a given value.
   * - - - -
   * @param {V} value Enumeration value.
   * @returns {{ [K in keyof T]: T[K] extends V ? K : never }[keyof T]} The matching key.
   */
  keyByValue<V extends T[keyof T]>(value: V): { [K in keyof T]: T[K] extends V ? K : never }[keyof T] {
    for (const key of Object.keys(this.shape) as (keyof T)[]) {
      if (this.shape[key] === value) return key as { [K in keyof T]: T[K] extends V ? K : never }[keyof T]
    }

    throw new Error(this.name ? `Provided value ${JSON.stringify(value)} not found on enum "${this.name}"` : `Provided value ${JSON.stringify(value)} not found on instantiated enum`)
  }

  /**
   * Checks whether a key exists in the enumeration.
   * - - - -
   * @param {PropertyKey} key Key to check.
   * @returns {key is keyof T} Whether the key exists.
   */
  hasKey(key: PropertyKey): key is keyof T {
    return Object.prototype.hasOwnProperty.call(this.shape, key)
  }

  /**
   * Checks whether a value exists in the enumeration.
   *
   * @param {unknown} value Value to check.
   * @returns {value is T[keyof T]} Whether the value exists.
   */
  hasValue(value: unknown): value is T[keyof T] {
    return Object.values(this.shape).includes(value)
  }

  /**
   * Gets all enumeration keys.
   * - - - -
   * @returns {(keyof T)[]} An array containing the enumeration keys.
   */
  get keys(): (keyof T)[] {
    return Object.keys(this.shape)
  }

  /**
   * Gets all enumeration values.
   * - - - -
   * @returns {T[keyof T][]} An array containing the enumeration values.
   */
  get values(): T[keyof T][] {
    return Object.values(this.shape) as T[keyof T][]
  }
}
