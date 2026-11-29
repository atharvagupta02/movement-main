import crypto from "crypto";

export const encryptPassword = (plainText) => {
  if (!plainText) return "";
  const secret = process.env.JWT_SECRET || "default_secret";
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash("sha256").update(secret).digest();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  let enc = cipher.update(plainText, "utf8", "hex");
  enc += cipher.final("hex");
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc}`;
};

export const decryptPassword = (encryptedText) => {
  if (!encryptedText) return "";
  try {
    const secret = process.env.JWT_SECRET || "default_secret";
    const parts = encryptedText.split(":");
    if (parts.length !== 3) return "";
    const [ivHex, tagHex, dataHex] = parts;
    const key = crypto.createHash("sha256").update(secret).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    let dec = decipher.update(dataHex, "hex", "utf8");
    dec += decipher.final("utf8");
    return dec;
  } catch (err) {
    console.error("Failed to decrypt password:", err.message);
    return "";
  }
};

