import { Router } from "express";
import { db, sharesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function nanoid(len = 10): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "";
  for (let i = 0; i < len; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

// POST /api/shares — create a shareable link
router.post("/shares", async (req, res) => {
  const { originalDataUrl, enhancedDataUrl, mode, model } = req.body ?? {};

  if (!originalDataUrl || !enhancedDataUrl || !mode || !model) {
    return res.status(400).json({ error: "缺少必要字段" });
  }

  // Limit image size to ~8MB base64
  if (enhancedDataUrl.length > 12_000_000) {
    return res.status(413).json({ error: "图片太大，无法生成分享链接（限制 8MB）" });
  }

  const id = nanoid(10);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.insert(sharesTable).values({
    id,
    originalDataUrl,
    enhancedDataUrl,
    mode,
    model,
    expiresAt,
  });

  res.status(201).json({ id, expiresAt });
});

// GET /api/shares/:id — retrieve a share
router.get("/shares/:id", async (req, res) => {
  const { id } = req.params;
  const rows = await db
    .select()
    .from(sharesTable)
    .where(eq(sharesTable.id, id))
    .limit(1);

  if (!rows.length) {
    return res.status(404).json({ error: "分享链接不存在或已过期" });
  }

  const share = rows[0];
  if (share.expiresAt && share.expiresAt < new Date()) {
    await db.delete(sharesTable).where(eq(sharesTable.id, id));
    return res.status(404).json({ error: "分享链接已过期" });
  }

  res.json(share);
});

export default router;
