export type Model = 'small' | 'medium' | 'large';

export type SensitiveType =
  | 'password'
  | 'otp'
  | 'key'
  | 'link'
  | 'person'
  | 'contact'
  | 'address'
  | 'number'
  | 'birthdate'
  | 'sensitive';

export interface Span {
  /** Inclusive UTF-16 code-unit index into the original text. */
  start: number;
  /** Exclusive UTF-16 code-unit index into the original text. */
  end: number;
  type: SensitiveType;
}

export interface DetectorInfo {
  readonly model: Model;
  readonly name: string;
  readonly version: '0.1.0-alpha';
}

export interface Detector {
  /** Returns ordered, non-overlapping spans. */
  detect(text: string): Span[];
  /** Blocks detected code units while preserving offsets and line breaks. */
  redact(text: string): string;
  readonly info: DetectorInfo;
}

export interface DetectorOptions {
  /** Defaults to medium. */
  model?: Model;
}

export function createDetector(options?: DetectorOptions): Promise<Detector>;
