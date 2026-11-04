/**
 * Supported integer bit sizes for buffer conversion.
 */
export type IntegerBitSize = 8 | 16 | 24 | 32 | 48 | 64
export type Endianness = 'little' | 'big'

export interface NumberToBufferOptions {
  /**
   * The target integer bit size. If `bits` is omitted, the smallest supported bit size capable of representing the value is selected automatically.
   */
  bits?: IntegerBitSize
  /**
   * Whether the integer is signed. If `signed` is omitted, positive values use unsigned integers, while negative values use signed integers.
   */
  signed?: boolean
  /**
   * The endianness of the resulted buffer. Default is `'little'`.
   */
  endianness?: Endianness
}

/**
 * A class with static methods related to Buffer manipulation and creation.
 */
export class BufferMethods {
  static length = {
    INT8_MIN: -0x80,
    INT8_MAX: 0x7f,
    UINT8_MIN: 0,
    UINT8_MAX: 0xff,
    INT16_MIN: -0x8000,
    INT16_MAX: 0x7fff,
    UINT16_MIN: 0,
    UINT16_MAX: 0xffff,
    INT24_MIN: -0x800000,
    INT24_MAX: 0x7fffff,
    UINT24_MIN: 0,
    UINT24_MAX: 0xffffff,
    INT32_MIN: -0x80000000,
    INT32_MAX: 0x7fffffff,
    UINT32_MIN: 0,
    UINT32_MAX: 0xffffffff,
    INT48_MIN: -0x800000000000,
    INT48_MAX: 0x7fffffffffff,
    UINT48_MIN: 0,
    UINT48_MAX: 0xffffffffffff,
    INT64_MIN: -0x8000000000000000n,
    INT64_MAX: 0x7fffffffffffffffn,
    UINT64_MIN: 0x7fffffffffffffffn,
    UINT64_MAX: 0xffffffffffffffffn,
  } as const

  /**
   * Converts an integer into a Buffer of the specified bit size.
   *
   * Supports signed and unsigned 8-bit, 16-bit, 24-bit, 32-bit, 48-bit, and 64-bit integers in both little-endian and big-endian byte order.
   *
   * `BigInt` values always use 64 bits when `bits` is omitted.
   * - - - -
   * @param {number | bigint} value The integer value to convert.
   * @param {NumberToBufferOptions} options `OPTIONAL` An object with values that tweaks the behavior of the returned buffer.
   * @returns {Buffer} A Buffer containing the integer's binary representation.
   * @throws {RangeError} If the value is not an integer or falls outside the supported range for the selected integer type.
   */
  static numberToBuffer(value: number | bigint, options?: NumberToBufferOptions): Buffer {
    const { bits, endianness, signed } = {
      bits: undefined,
      signed: undefined,
      endianness: 'little',
      ...options,
    } as NumberToBufferOptions
    const isBigInt = typeof value === 'bigint'
    const n = isBigInt ? value : Number.isSafeInteger(value) ? BigInt(value) : null

    if (n === null) {
      throw new RangeError('Value must be a safe integer. Use bigint for larger integers.')
    }

    const isSigned = signed ?? n < 0n

    const supportedBits: IntegerBitSize[] = [8, 16, 24, 32, 48, 64]

    const selectedBits =
      bits ??
      (isBigInt
        ? 64
        : supportedBits.find((size) => {
            const min = isSigned ? -(1n << BigInt(size - 1)) : 0n

            const max = isSigned ? (1n << BigInt(size - 1)) - 1n : (1n << BigInt(size)) - 1n

            return n >= min && n <= max
          }))

    if (selectedBits === undefined) {
      throw new RangeError('Value exceeds the supported integer range.')
    }

    const min = isSigned ? -(1n << BigInt(selectedBits - 1)) : 0n
    const max = isSigned ? (1n << BigInt(selectedBits - 1)) - 1n : (1n << BigInt(selectedBits)) - 1n

    if (n < min || n > max) {
      throw new RangeError(`Value ${value} is outside the ${isSigned ? 'int' : 'uint'}${selectedBits} range`)
    }

    const bytes = selectedBits / 8
    const buffer = Buffer.alloc(bytes)

    let remaining = n < 0n ? (1n << BigInt(selectedBits)) + n : n

    for (let i = 0; i < bytes; i++) {
      const index = endianness === 'little' ? i : bytes - 1 - i
      buffer[index] = Number(remaining & 0xffn)
      remaining >>= 8n
    }

    return buffer
  }
}
