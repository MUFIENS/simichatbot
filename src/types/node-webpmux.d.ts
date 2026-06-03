declare module 'node-webpmux' {
  export class Image {
    exif: Buffer;
    load(buffer: Buffer): Promise<void>;
    save(file: string | null): Promise<Buffer>;
  }
}
