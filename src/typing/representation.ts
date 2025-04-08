import { Endianness } from "../config";
import {
  CHAR_SIZE,
  DOUBLE_SIZE,
  FLOAT_MAX,
  FLOAT_MIN,
  FLOAT_SIZE,
  INT_SIZE,
  LLONG_SIZE,
  LONG_SIZE,
  NEG_INF,
  POS_INF,
  SCHAR_SIZE,
  SHRT_SIZE,
  UCHAR_SIZE,
  UINT_SIZE,
  ULLONG_SIZE,
  ULONG_SIZE,
  USHRT_SIZE,
} from "../constants";
import { TemporaryObject } from "../interpreter/object";
import { checkValidByte, mod } from "../utils";
import { getNumericalLimitFromSpecifiers } from "./specifiers";
import { FloatDataType, isFloat, isIntegerType, ObjectTypeInfo, ScalarType, Type } from "./types";

const checkInputInRange = (i: bigint, s: string): void => {
  const [min, max] = getNumericalLimitFromSpecifiers(s);
  if (min <= i && i <= max) return;
  throw new Error(
    "undefined behaviour: " + i.toString() + " out of range for type " + s,
  );
};

const clamp = (i: bigint, s: string): bigint => {
  const [min, max] = getNumericalLimitFromSpecifiers(s);
  return mod(i, max + BigInt(1));
};

export const bytesToNumber = (
  typeInfo: ObjectTypeInfo,
  bytes: number[],
  signed: boolean,
  e: Endianness = "little",
): bigint | number => {
  if(isIntegerType(typeInfo)) {
    return bytesToBigint(bytes, signed, e);
  } else if (isFloat(typeInfo)) {
    return bytesToFloat(bytes, e);
  } 
  // console.log("bytesToNumber");
  // console.log(typeInfo);
  // console.log(bytes);
  return 0;
  // return bytesToBigint(bytes, signed, e);
}

const bigintToBytes = (
  b: bigint,
  n: number,
  e: Endianness = "little",
): number[] => {
  const res = [];
  for (let i = 0; i < n; i++) {
    const byte = b & BigInt(0xff);
    res.push(Number(BigInt.asUintN(8, byte)));
    b >>= BigInt(8);
  }
  if (e === "big") res.reverse();
  return res;
};

export const bytesToBigint = (
  bytes: number[],
  signed: boolean,
  e: Endianness = "little",
): bigint => {
  bytes = structuredClone(bytes);
  bytes.forEach(checkValidByte);
  if (e === "little") bytes.reverse();
  const isNegative = signed && bytes[0] & 0x80;
  let res = BigInt(0);
  for (const byte of bytes) {
    res <<= BigInt(8);
    res |= BigInt(isNegative ? 255 - byte : byte);
  }
  if (isNegative) res = -(res + BigInt(1));
  return res;
};

export const BIGINT_TO_BYTES: Record<
  ScalarType["type"],
  (i: bigint | number, e: Endianness) => number[]
> = {
  [Type._Bool]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    return bigintToBytes(value === BigInt(0) ? value : BigInt(1), UCHAR_SIZE, e);
  },
  [Type.Char]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "char");
    return bigintToBytes(value, CHAR_SIZE, e);
  },
  [Type.SignedChar]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "signed char");
    return bigintToBytes(value, SCHAR_SIZE, e);
  },
  [Type.UnsignedChar]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned char");
    return bigintToBytes(n, UCHAR_SIZE, e);
  },
  [Type.ShortInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "short");
    return bigintToBytes(value, SHRT_SIZE, e);
  },
  [Type.UnsignedShortInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned short");
    return bigintToBytes(n, USHRT_SIZE, e);
  },
  [Type.Int]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "int");
    return bigintToBytes(value, INT_SIZE, e);
  },
  [Type.UnsignedInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned int");
    return bigintToBytes(n, UINT_SIZE, e);
  },
  [Type.LongInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "long int");
    return bigintToBytes(value, LONG_SIZE, e);
  },
  [Type.UnsignedLongInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned long int");
    return bigintToBytes(n, ULONG_SIZE, e);
  },
  [Type.LongLongInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    checkInputInRange(value, "long long int");
    return bigintToBytes(value, LLONG_SIZE, e);
  },
  [Type.UnsignedLongLongInt]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned long long");
    return bigintToBytes(n, ULLONG_SIZE, e);
  },
  [Type.Pointer]: (i: number | bigint, e: Endianness = "little") => {
    const value = typeof i === "number" ? BigInt(i) : i;
    const n = clamp(value, "unsigned int");
    return bigintToBytes(n, INT_SIZE, e);
  },
  [Type.Float]: (i: bigint | number, e: Endianness = "little") => {
    // type cast to float
    // check if i is a number
    i = Number(i);

    const value = i < FLOAT_MIN ? NEG_INF : i > FLOAT_MAX ? POS_INF : i;
    return floatToBytes(value, FLOAT_SIZE, e);
  },
};

export const floatToBytes = (
  b: number,
  n: number,
  e: Endianness = "little"
): number[] => {
  const buffer = new ArrayBuffer(4); // 32-bit float = 4 bytes
  const view = new DataView(buffer);
  view.setFloat32(0, b, e === "little"); // write float at offset 0

  const res = Array.from(new Uint8Array(buffer)); // convert to byte array

  if (e === "big") res.reverse(); // reverse for big-endian
  return res;
};

export const bytesToFloat = (
  bytes: number[],
  e: Endianness = "little"
): number => {
  if (bytes.length !== 4) throw new Error("Expected 4 bytes for float32");

  const buffer = new ArrayBuffer(4);
  const view = new DataView(buffer);
  const u8 = new Uint8Array(buffer);

  // Fill in bytes
  const ordered = e === "little" ? bytes : [...bytes].reverse();
  for (let i = 0; i < 4; i++) {
    u8[i] = ordered[i];
  }

  return view.getFloat32(0, e === "little");
};

export const FLOAT_TO_BYTES : Record<FloatDataType["type"], (i: number, e: Endianness) => number[]> = {
  [Type.Float]: (i: number, e: Endianness = "little") => {
    const bytes = floatToBytes(i, FLOAT_SIZE, e);
    if (bytes.length !== FLOAT_SIZE) {
      throw new Error("Invalid float size");
    }
    return bytes;
  },
};