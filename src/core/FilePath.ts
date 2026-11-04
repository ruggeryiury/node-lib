import type { BinaryToTextEncoding } from 'node:crypto'
import { createWriteStream, ReadStream, type ReadStreamOptions, type Stats, type WriteStream, type WriteStreamOptions } from 'node:fs'
import type { FileHandle } from 'node:fs/promises'
import type { PipelineSource, Stream } from 'node:stream'
import { inspect, styleText } from 'node:util'
import { pipeline, type PipelineOptions } from 'node:stream/promises'
import { basename, copyFile, copyFileSync, createFileWriteStream, createFileWriteStreamSync, deleteFile, deleteFileSync, dirname, ensurePathExistence, ensurePathIsFile, exists, extname, isAbsolute, openFile, readFile, readFileOffset, readFileSync, readJSON, readJSONSync, readLines, readLinesSync, renameFile, renameFileSync, resolve, stat, statSync, writeFile, writeFileSync, writeFileWithBOM, writeFileWithBOMSync, createHashFromFile, type AllHashAlgorithms, type ReadLinesOptions, createFileReadStream } from '../lib.exports'
import { DirPath } from './DirPath'
import { BinaryReader } from './BinaryReader'
import { StreamWriter } from './StreamWriter'

export interface FilePathJSONRepresentation {
  /**
   * The working path of the class instance.
   */
  path: string
  /**
   * A boolean value that tells if the file exists.
   */
  exists: boolean
  /**
   * The root folder of the file where the path evaluates to.
   */
  root: string
  /**
   * The name of the file with extension (if any).
   */
  fullname: string
  /**
   * The name of the file (without the extension).
   */
  name: string
  /**
   * The extension of the file, returns an empty string if the
   * provided path accidentally evalutes to a directory.
   */
  ext: string
}

export type BufferEncodingOrNull = BufferEncoding | null | undefined
export type BufferEncodingBOM = 'utf8-bom' | 'utf-8-bom' | 'utf8bom' | 'utf16le-bom' | 'utf-16le-bom' | 'utf16bom' | undefined
export type BufferEncodingText = 'ascii' | 'latin1' | 'utf8' | 'utf-8' | undefined
export type StringOrBuffer = string | Buffer

export type ReadFileReturnType<T extends BufferEncodingOrNull> = T extends BufferEncoding ? string : T extends null | undefined ? Buffer : StringOrBuffer

export type FileAsyncWriteDataTypes = string | NodeJS.ArrayBufferView | Iterable<string | NodeJS.ArrayBufferView> | AsyncIterable<string | NodeJS.ArrayBufferView> | Stream
export type FileSyncWriteDataTypes = string | NodeJS.ArrayBufferView

/**
 * Types that can be converted using `FilePath.of()` static method.
 */
export type FilePathLikeTypes = string | FilePath | FilePathJSONRepresentation

/**
 * A path utility suite that gathers several functions
 * related to a specific file path.
 * - - - -
 */
export class FilePath {
  // #region Properties

  /**
   * The working path of this class instance.
   */
  private _path: string

  /**
   * The working path of this class instance.
   */
  get path(): string {
    return this._path
  }

  // #region Constructor

  /**
   * @param {string[]} paths A sequence of paths or path segments.
   * @returns {FilePath}
   */
  constructor(...paths: string[]) {
    this._path = resolve(...paths)
  }

  // #region Getters

  /**
   * The root directory of the file where the path evaluates to.
   * - - - -
   * @returns {string}
   */
  get root(): string {
    return dirname(this.path)
  }

  /**
   * The name of the file with extension (if any).
   * - - - -
   * @returns {string}
   */
  get fullname(): string {
    return basename(this.path)
  }

  /**
   * The name of the file (without the extension).
   * - - - -
   * @returns {string}
   */
  get name(): string {
    return basename(this.path, extname(this.path))
  }

  /**
   * The extension of the file (if any), returns an empty string if the
   * provided path evalutes to a directory.
   * @returns {string}
   */
  get ext(): string {
    return extname(this.path)
  }

  /**
   * Returns `true` if the instantiated path resolves to an existing file, otherwise `false`.
   * - - - -
   * @returns {boolean}
   */
  get exists(): boolean {
    return exists(this.path)
  }

  /**
   * Returns an instantiated `DirPath` pointing to the parent directory of this file.
   * - - - -
   * @returns {DirPath}
   */
  getRoot(): DirPath {
    return DirPath.of(this.root)
  }

  // #region Static Methods

  /**
   * Instantiate a `FilePath` class using a sequence of paths or path segments.
   * - - - -
   * @param {string[]} paths A sequence of paths or path segments.
   * @returns {FilePath}
   */
  static of(...paths: string[]): FilePath {
    return new FilePath(...paths)
  }

  // #region Main Methods

  /**
   * Asynchronously computes a cryptographic hash from the contents of the file.
   * - - - -
   * @param {AllHashAlgorithms} [algorithm] The hash algorithm to use. Default is `'sha256'`.
   * @param {BinaryToTextEncoding} [digest] The output encoding for the hash. Default is `'hex'`.
   * @returns {Promise<string>} A promise that resolves to the resulting hash string.
   */
  async generateHash(algorithm: AllHashAlgorithms = 'sha256', digest: BinaryToTextEncoding = 'hex'): Promise<string> {
    return await createHashFromFile(this.path, algorithm, digest)
  }

  /**
   * Returns a new instantiated `DirPath`, resolving the path to a new directory relative from this file root path.
   * - - - -
   * @param {string} directoryName The directory name.
   * @returns {DirPath}
   */
  gotoDir(directoryName: string): DirPath {
    if (isAbsolute(directoryName)) return DirPath.of(directoryName)
    return DirPath.of(this.root, directoryName)
  }

  /**
   * Returns a new instantiated `FilePath`, resolving the path to a new file relative from this file root path.
   * - - - -
   * @param {string} fileName The file name.
   * @returns {DirPath}
   */
  gotoFile(fileName: string): FilePath {
    if (isAbsolute(fileName)) return FilePath.of(fileName)
    return FilePath.of(this.root, fileName)
  }

  /**
   * Changes the file name of this `FilePath` and returns a new instantiated `FilePath` with the new file name.
   * - - - -
   * @param {string | null} fileName The new file name. You can provide `null` as argument to use
   * `fileExt` parameter to change only the file's extension without changing the base name of the file.
   * @param {string | undefined} [fileExt] `OPTIONAL` A new extension for the new file path.
   * @returns {FilePath}
   */
  changeFileName(fileName: string | null, fileExt?: string): FilePath {
    const fn = fileName ?? this.name
    const fext = fileExt?.startsWith('.') ? fileExt.slice(1) : (fileExt ?? this.ext.slice(1))
    return new FilePath(this.root, `${fn}.${fext}`)
  }

  /**
   * Changes the file name of this `FilePath` instance.
   * - - - -
   * @param {string | null} fileName The new file name. You can provide `null` as argument to use
   * `fileExt` parameter to change only the file's extension without changing the base name of the file.
   * @param {string | undefined} [fileExt] `OPTIONAL` A new extension for the new file path.
   */
  changeThisFileName(fileName: string | null, fileExt?: string): void {
    const fn = fileName ?? this.name
    const fext = fileExt?.startsWith('.') ? fileExt.slice(1) : (fileExt ?? this.ext.slice(1))
    this._path = resolve(this.root, `${fn}.${fext}`)
  }

  /**
   * Changes the file extension of this `FilePath` and returns a new instantiated `FilePath` with the new file extension.
   * - - - -
   * @param {string} fileExt The new file extension.
   * @returns {FilePath}
   */
  changeFileExt(fileExt: string): FilePath {
    const fext = fileExt.startsWith('.') ? fileExt.slice(1) : fileExt
    return new FilePath(this.root, `${this.name}.${fext}`)
  }

  /**
   * Changes the file extension of this `FilePath` instance.
   * - - - -
   * @param {string} fileExt The new file extension.
   */
  changeThisFileExt(fileExt: string): void {
    const fext = fileExt.startsWith('.') ? fileExt.slice(1) : fileExt
    this._path = resolve(this.root, `${this.name}.${fext}`)
  }

  /**
   * Returns an object with all properties from this `FilePath` instance.
   * - - - -
   * @returns {FilePathJSONRepresentation}
   */
  toJSON(): FilePathJSONRepresentation {
    return {
      path: this.path,
      exists: this.exists,
      root: this.root,
      name: this.name,
      fullname: this.fullname,
      ext: this.ext,
    }
  }

  /**
   * Returns the string of the path of this `FilePath` instance.
   * - - - -
   * @returns {string}
   */
  toString(): string {
    return this.path
  }

  /**
   * Asynchronously returns an object with the path stats.
   * - - - -
   * @returns {Promise<Stats>}
   */
  async stat(): Promise<Stats> {
    ensurePathIsFile(this.path, 'stat')
    ensurePathExistence(this.path, 'stat', 'file')
    return await stat(this.path)
  }
  /**
   * Synchronously returns an object with the path stats.
   * - - - -
   * @returns {Stats}
   */
  statSync(): Stats {
    ensurePathIsFile(this.path, 'statSync')
    ensurePathExistence(this.path, 'statSync', 'file')
    return statSync(this.path)
  }

  // #region Read Methods

  /**
   * Asynchronously opens a `FileHandle`.
   * - - - -
   * @param {string | number | undefined} [flags] `OPTIONAL` The file system flag. See the supported flags [here](https://nodejs.org/api/fs.html#file-system-flags). Default is `'r'` (Read).
   * @returns {Promise<FileHandle>} A promise resolving to a `FileHandle` object.
   */
  async open(flags?: string | number): Promise<FileHandle> {
    ensurePathIsFile(this.path, 'open')
    ensurePathExistence(this.path, 'open', 'file')
    return await openFile(this.path, flags)
  }

  /**
   * Asynchronously reads the entire contents of a file.
   *
   * Returns a `Buffer` or a string depending on the encoding provided.
   * - - - -
   * @template {BufferEncodingOrNull} T
   * @param {T} [encoding] `OPTIONAL` The encoding to use. If `undefined` or `null`, returns a `Buffer`.
   * @returns {Promise<ReadFileReturnType<T>>} A promise resolving to the file contents.
   */
  async read<T extends BufferEncodingOrNull = undefined>(encoding?: T): Promise<ReadFileReturnType<T>> {
    ensurePathIsFile(this.path, 'read')
    ensurePathExistence(this.path, 'read', 'file')
    return await readFile(this.path, encoding)
  }

  /**
   * Synchronously reads the entire contents of a file.
   *
   * Returns a `Buffer` or a string depending on the encoding provided.
   * - - - -
   * @template {BufferEncodingOrNull} T
   * @param {T} [encoding] `OPTIONAL` The encoding to use. If `undefined` or `null`, returns a `Buffer`.
   * @returns {ReadFileReturnType<T>} The file contents.
   */
  readSync<T extends BufferEncodingOrNull = undefined>(encoding?: T): ReadFileReturnType<T> {
    ensurePathIsFile(this.path, 'readSync')
    ensurePathExistence(this.path, 'readSync', 'file')
    return readFileSync(this.path, encoding)
  }

  /**
   * Asynchronously reads a file as a list of lines.
   * - - - -
   * @param {ReadLinesOptions | undefined} [options] `OPTIONAL` An object that changes the behavior of the reading and parsing process.
   * @returns {Promise<string[]>} A promise that resolves to an array of trimmed lines.
   */
  async readLines(options?: ReadLinesOptions): Promise<string[]> {
    ensurePathIsFile(this.path, 'readLines')
    ensurePathExistence(this.path, 'readLines', 'file')
    return await readLines(this.path, options)
  }

  /**
   * Synchronously reads a file as a list of lines.
   * - - - -
   * @param {ReadLinesOptions | undefined} [options] `OPTIONAL` An object that changes the behavior of the reading and parsing process.
   * @returns {string[]} An array of trimmed lines.
   */
  readLinesSync(options?: ReadLinesOptions): string[] {
    ensurePathIsFile(this.path, 'readLinesSync')
    ensurePathExistence(this.path, 'readLinesSync', 'file')
    return readLinesSync(this.path, options)
  }

  /**
   * Asynchronously reads a JSON file and parses it into an object.
   *
   * Attempts to decode the content using the provided encoding, then parses it using `JSON.parse`.
   * Throws a `Error` if the JSON is invalid.
   * - - - -
   * @param {BufferEncodingText} [encoding] `OPTIONAL` The encoding to use when reading the file. Defaults to `'utf8'`.
   * @returns {Promise<T>} A promise that resolves to the parsed JSON object.
   * @throws {Error} If the file contains invalid JSON.
   */
  async readJSON<T>(encoding?: BufferEncodingText): Promise<T> {
    ensurePathIsFile(this.path, 'readJSON')
    ensurePathExistence(this.path, 'readJSON', 'file')
    return await readJSON<T>(this.path, encoding)
  }

  /**
   * Synchronously reads a JSON file and parses it into an object.
   *
   * Attempts to decode the content using the provided encoding, then parses it using `JSON.parse`.
   * Throws a `Error` if the JSON is invalid.
   * - - - -
   * @param {BufferEncodingText} [encoding] `OPTIONAL` The encoding to use when reading the file. Defaults to `'utf8'`.
   * @returns {T} The parsed JSON object.
   * @throws {Error} If the file contains invalid JSON.
   */
  readJSONSync<T>(encoding?: BufferEncodingText): T {
    ensurePathIsFile(this.path, 'readJSONSync')
    ensurePathExistence(this.path, 'readJSONSync', 'file')
    return readJSONSync<T>(this.path, encoding)
  }

  /**
   * Asynchronously reads a portion of a file starting from a specific byte offset.
   *
   * If `byteLength` is provided, reads that many bytes using a file descriptor.
   * Otherwise, reads the whole file and returns a subarray starting at the offset.
   * - - - -
   * @param {number} byteOffset The byte offset from which to start reading.
   * @param {number} [byteLength] `OPTIONAL` The number of bytes to read. If not provided, reads to the end of the file.
   * @returns {Promise<Buffer>} A promise that resolves to the requested buffer segment.
   */
  async readOffset(byteOffset: number, byteLength?: number): Promise<Buffer> {
    ensurePathIsFile(this.path, 'readOffset')
    ensurePathExistence(this.path, 'readOffset', 'file')
    return await readFileOffset(this.path, byteOffset, byteLength)
  }

  // #region Write Methods

  /**
   * Asynchronously writes data to a file, optionally replacing it if it already exists.
   *
   * Supports writing strings or buffers to a file with optional encoding.
   * Throws an error if the file exists and `replace` is set to `false`.
   * - - - -
   * @param {FileAsyncWriteDataTypes} data The content to write. Can be a string or a `Buffer`.
   * @param {BufferEncodingOrNull} [encoding] `OPTIONAL` If `null`, writes as a `Buffer`.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file if it already exists. Default is `true`.
   * @returns {Promise<FilePath>} A promise that resolves to a `FilePath` instance representing the written file.
   * @throws {Error} If the file exists and `replace` is `false`.
   */
  async write(data: FileAsyncWriteDataTypes, encoding?: BufferEncodingOrNull, replace: boolean = true): Promise<FilePath> {
    return await writeFile(this.path, data, encoding, replace)
  }

  /**
   * Synchronously writes data to a file, optionally replacing it if it already exists.
   *
   * Supports writing strings or buffers to a file with optional encoding.
   * Throws an error if the file exists and `replace` is set to `false`.
   * - - - -
   * @param {FileAsyncWriteDataTypes} data The content to write. Can be a string or a `Buffer`.
   * @param {BufferEncodingOrNull} [encoding] `OPTIONAL` If `null`, writes as a `Buffer`.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file if it already exists. Default is `true`.
   * @returns {FilePath} A `FilePath` instance representing the written file.
   * @throws {Error} If the file exists and `replace` is `false`.
   */
  writeSync(data: FileSyncWriteDataTypes, encoding?: BufferEncodingOrNull, replace: boolean = true): FilePath {
    return writeFileSync(this.path, data, encoding, replace)
  }

  /**
   * Asynchronously writes a UTF-8 or UTF-16 encoded text file with a Byte Order Mark (BOM).
   *
   * Automatically prepends a BOM to the content. If encoding is not specified or is a variant of UTF-8,
   * it uses UTF-8 with BOM. If encoding is `'utf16le'`, it writes the content using UTF-16LE.
   *
   * Throws an error if the file exists and `replace` is set to `false`.
   * - - - -
   * @param {StringOrBuffer} data The text content to write.
   * @param {BufferEncodingBOM} [encoding] `OPTIONAL`Encoding to use, such as `'utf8-bom'`, `'utf16le'`, etc.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file if it already exists. Default is `true`.
   * @returns {Promise<FilePath>} A promise that resolves to a `FilePath` instance representing the written file.
   * @throws {Error} If the file exists and `replace` is `false`.
   */
  async writeWithBOM(data: StringOrBuffer, encoding?: BufferEncodingBOM, replace: boolean = true): Promise<FilePath> {
    return await writeFileWithBOM(this.path, data, encoding, replace)
  }

  /**
   * Synchronously writes a UTF-8 or UTF-16 encoded text file with a Byte Order Mark (BOM).
   *
   * Automatically prepends a BOM to the content. If encoding is not specified or is a variant of UTF-8,
   * it uses UTF-8 with BOM. If encoding is `'utf16le'`, it writes the content using UTF-16LE.
   *
   * Throws an error if the file exists and `replace` is set to `false`.
   * - - - -
   * @param {StringOrBuffer} data The text content to write.
   * @param {BufferEncodingBOM} [encoding] `OPTIONAL`Encoding to use, such as `'utf8-bom'`, `'utf16le'`, etc.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file if it already exists. Default is `true`.
   * @returns {FilePath} A `FilePath` instance representing the written file.
   * @throws {Error} If the file exists and `replace` is `false`.
   */
  writeWithBOMSync(data: StringOrBuffer, encoding?: BufferEncodingBOM, replace: boolean = true): FilePath {
    return writeFileWithBOMSync(this.path, data, encoding, replace)
  }

  /**
   * Asynchronously creates a writable file stream at the specified path.
   *
   * If a file already exists at the path, it will be deleted before creating the stream.
   * Optionally accepts an encoding; if `null` is passed, defaults to `utf8`.
   * - - - -
   * @param {BufferEncodingOrNull} [encodingOrOptions] `OPTIONAL` The character encoding to use or an `WriteStreamOptions` object. If `null`, the `utf8` encoding is used as parameter.
   * @returns {Promise<WriteStream>} An instance of `fs.WriteStream` that are created and returned using the `fs.createWriteStream` function.
   */
  async createWriteStream(encodingOrOptions?: BufferEncodingOrNull | WriteStreamOptions): Promise<WriteStream> {
    return await createFileWriteStream(this.path, encodingOrOptions)
  }

  /**
   * Synchronously creates a writable file stream at the specified path.
   *
   * If a file already exists at the path, it will be deleted before creating the stream.
   * Optionally accepts an encoding; if `null` is passed, defaults to `'utf8'`.
   * - - - -
   * @param {BufferEncodingOrNull} [encodingOrOptions] `OPTIONAL` The character encoding to use or an `WriteStreamOptions` object. If `null`, the `utf8` encoding is used as parameter.
   * @returns {WriteStream} An instance of `fs.WriteStream` that are created and returned using the `fs.createWriteStream` function.
   */
  createWriteStreamSync(encodingOrOptions?: BufferEncodingOrNull | WriteStreamOptions): WriteStream {
    return createFileWriteStreamSync(this.path, encodingOrOptions)
  }

  /**
   * Synchronously creates a readable file stream at the specified path.
   * - - - -
   * @param {BufferEncodingOrNull | ReadStreamOptions | undefined} [encodingOrOptions] `OPTIONAL` The character encoding to use or an `ReadStreamOptions` object. If `null`, the `utf8` encoding is used as parameter.
   * @returns {ReadStream}
   */
  createReadStream(encodingOrOptions?: BufferEncodingOrNull | ReadStreamOptions): ReadStream {
    return createFileReadStream(this.path, encodingOrOptions)
  }

  /**
   * Pipes the given source stream or iterable into an internal writable stream and
   * returns a promise that resolves when the piping is complete or rejects on error.
   * - - - -
   * @template T The type of data emitted by the source.
   * @param {PipelineSource<T>} source A readable stream, async iterable, or iterator to pipe from.
   * @param {PipelineOptions} [options] `OPTIONAL` pipeline options such as signal for aborting.
   * @returns {Promise<void>}
   */
  async pipe<T>(source: PipelineSource<T>, options?: PipelineOptions): Promise<void> {
    return await pipeline(source, createWriteStream(this.path), options)
  }

  // #region Copy Methods

  /**
   * Asynchronously copies a file from a source path to a destination path.
   *
   * If the destination path already exists:
   * - Throws an error unless `replace` is set to `true`.
   * - If `replace` is `true`, deletes the existing file before copying.
   *
   * Automatically resolves relative destination paths based on the source file's directory.
   * - - - -
   * @param {FilePathLikeTypes} destPath The destination file path to copy to. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to replace the destination file if it already exists.
   * @returns {Promise<FilePath>} A promise that resolves to a `FilePath` instance pointing to the newly copied file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  async copy(destPath: FilePathLikeTypes, replace: boolean = false): Promise<FilePath> {
    ensurePathIsFile(this.path, 'copy')
    ensurePathExistence(this.path, 'copy', 'file')
    return await copyFile(this.path, destPath, replace)
  }

  /**
   * Synchronously copies a file from a source path to a destination path.
   *
   * If the destination path already exists:
   * - Throws an error unless `replace` is set to `true`.
   * - If `replace` is `true`, deletes the existing file before copying.
   *
   * Automatically resolves relative destination paths based on the source file's directory.
   * - - - -
   * @param {FilePathLikeTypes} destPath The destination file path to copy to. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to replace the destination file if it already exists.
   * @returns {Promise<FilePath>} A `FilePath` instance pointing to the newly copied file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  copySync(destPath: FilePathLikeTypes, replace: boolean = false): FilePath {
    ensurePathIsFile(this.path, 'copySync')
    ensurePathExistence(this.path, 'copySync', 'file')
    return copyFileSync(this.path, destPath, replace)
  }

  // #region Rename Methods

  /**
   * Asynchronously renames (or moves) a file from an old path to a new path.
   *
   * If the new path already exists:
   * - Throws an error unless `replace` is `true`.
   * - If `replace` is `true`, deletes the destination file before renaming.
   *
   * Automatically resolves relative `newPath` values based on the directory of the `oldPath`.
   * - - - -
   * @param {FilePathLikeTypes} newPath The new file path. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file at the destination if it exists. Default is `false`.
   * @returns {Promise<FilePath>} A promise that resolves to a `FilePath` instance representing the new path of the renamed file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  async rename(newPath: FilePathLikeTypes, replace: boolean = false): Promise<FilePath> {
    ensurePathIsFile(this.path, 'rename')
    ensurePathExistence(this.path, 'rename', 'file')
    return await renameFile(this.path, newPath, replace)
  }

  /**
   * _Alias to `rename()`._
   *
   * Asynchronously renames (or moves) a file from an old path to a new path.
   *
   * If the new path already exists:
   * - Throws an error unless `replace` is `true`.
   * - If `replace` is `true`, deletes the destination file before renaming.
   *
   * Automatically resolves relative `newPath` values based on the directory of the `oldPath`.
   * - - - -
   * @param {FilePathLikeTypes} newPath The new file path. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file at the destination if it exists. Default is `false`.
   * @returns {Promise<FilePath>} A promise that resolves to a `FilePath` instance representing the new path of the renamed file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  async move(newPath: FilePathLikeTypes, replace: boolean = false): Promise<FilePath> {
    return await this.rename(newPath, replace)
  }

  /**
   * Synchronously renames (or moves) a file from an old path to a new path.
   *
   * If the new path already exists:
   * - Throws an error unless `replace` is `true`.
   * - If `replace` is `true`, deletes the destination file before renaming.
   *
   * Automatically resolves relative `newPath` values based on the directory of the `oldPath`.
   * - - - -
   * @param {FilePathLikeTypes} newPath The new file path. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file at the destination if it exists. Default is `false`.
   * @returns {Promise<FilePath>} A `FilePath` instance representing the new path of the renamed file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  renameSync(newPath: FilePathLikeTypes, replace: boolean = false): FilePath {
    ensurePathIsFile(this.path, 'renameSync')
    ensurePathExistence(this.path, 'renameSync', 'file')
    return renameFileSync(this.path, newPath, replace)
  }

  /**
   * _Alias to `renameSync()`._
   *
   * Synchronously renames (or moves) a file from an old path to a new path.
   *
   * If the new path already exists:
   * - Throws an error unless `replace` is `true`.
   * - If `replace` is `true`, deletes the destination file before renaming.
   *
   * Automatically resolves relative `newPath` values based on the directory of the `oldPath`.
   * - - - -
   * @param {FilePathLikeTypes} newPath The new file path. Can be relative or absolute.
   * @param {boolean} [replace] `OPTIONAL` Whether to overwrite the file at the destination if it exists. Default is `false`.
   * @returns {Promise<FilePath>} A `FilePath` instance representing the new path of the renamed file.
   * @throws {Error} If the destination file exists and `replace` is `false`.
   */
  moveSync(newPath: FilePathLikeTypes, replace: boolean = false): FilePath {
    return this.renameSync(newPath, replace)
  }

  // #region Delete Methods

  /**
   * Asynchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {Promise<void>}
   */
  async delete(): Promise<void> {
    if (this.exists) await deleteFile(this.path)
  }

  /**
   * _Alias to `delete()`._
   *
   * Asynchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {Promise<void>}
   */
  async remove(): Promise<void> {
    return await this.delete()
  }

  /**
   * _Alias to `delete()`._
   *
   * Asynchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {Promise<void>}
   */
  async unlink(): Promise<void> {
    return await this.delete()
  }

  /**
   * Synchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {void}
   */
  deleteSync(): void {
    if (this.exists) deleteFileSync(this.path)
  }

  /**
   * _Alias to `deleteSync()`._
   *
   * Synchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {void}
   */
  removeSync(): void {
    return this.deleteSync()
  }

  /**
   * _Alias to `deleteSync()`._
   *
   * Synchronously deletes a file at the specified path if it exists.
   *
   * Resolves the given path and performs a safe check before deletion to avoid errors.
   * - - - -
   * @returns {void}
   */
  unlinkSync(): void {
    return this.deleteSync()
  }
  // #region Others

  /**
   * Opens a `BinaryReader` class for the instantiated file path.
   * - - - -
   * @returns {Promise<BinaryReader>}
   */
  async openReader(): Promise<BinaryReader> {
    return await BinaryReader.fromFile(this.path)
  }

  /**
   * Opens a `StreamWriter` class for the instantiated file path.
   * - - - -
   * @param {boolean} [replace] `OPTIONAL` If `false`, the function will throw an Error. Default is `true`.
   * @throws {Error} When replace is set to `false` and the file already exists.
   * @returns {Promise<StreamWriter>}
   */
  async openStreamWriter(replace: boolean = true): Promise<StreamWriter> {
    return await StreamWriter.toFile(this.path, replace)
  }

  // #region Internal

  [inspect.custom]() {
    return `FilePath { ${styleText(['green'], `"${this._path}"`)} }`
  }
}
