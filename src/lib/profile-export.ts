import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import ExcelJS from "exceljs";
import fs from "node:fs/promises";
import path from "node:path";
import type { ParticipantProfile } from "./programme";
export async function profileExport(
  p: ParticipantProfile,
  format: "pdf" | "xlsx",
) {
  const labels: Record<string, string> = {
    first_name: "First name",
    last_name: "Family name",
    bio: "Bio",
    business: "Business / occupation",
    state: "State",
    lga: "Local government",
    skill_category: "Training track",
    phone: "Phone",
    email: "Email",
    address: "Address",
    next_of_kin_name: "Next of kin",
    next_of_kin_phone: "Next-of-kin phone",
    next_of_kin_relationship: "Relationship",
    graduation_status: "Graduation status",
    graduated_at: "Graduated on",
    progress_percent: "Course progress (%)",
    done_lessons: "Lessons completed",
    total_lessons: "Track lessons",
  };
  const rows = Object.entries(labels)
    .filter(([key]) => Object.hasOwn(p, key))
    .map(([key, label]) => [
      label,
      String(p[key as keyof ParticipantProfile] ?? "—"),
    ]);
  const photo =
    p.avatar_url && /^data:image\/(png|jpeg);base64,/.test(p.avatar_url)
      ? p.avatar_url
      : null;
  if (format === "xlsx") {
    const book = new ExcelJS.Workbook();
    book.creator = "SheRISE";
    const sheet = book.addWorksheet("Participant profile");
    sheet.columns = [{ width: 28 }, { width: 85 }];
    sheet.addRow(["SheRISE participant profile"]);
    sheet.getRow(1).font = { bold: true, size: 18 };
    sheet.addRow(["Exported", new Date().toISOString()]);
    for (const row of rows) {
      const r = sheet.addRow(row);
      r.alignment = { vertical: "top", wrapText: true };
      r.getCell(1).font = { bold: true };
      r.height = Math.max(24, Math.ceil(row[1].length / 70) * 16);
    }
    if (photo) {
      const id = book.addImage({
        base64: photo,
        extension: photo.startsWith("data:image/png") ? "png" : "jpeg",
      });
      sheet.addImage(id, {
        tl: { col: 3, row: 1 },
        ext: { width: 140, height: 140 },
      });
    }
    return new Uint8Array(await book.xlsx.writeBuffer());
  }
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(
    await fs.readFile(path.join(process.cwd(), "public/fonts/NotoSans.ttf")),
    { subset: true },
  );
  let page = doc.addPage([595, 842]),
    y = 795;
  const draw = (text: string, size = 11) => {
    if (y < 55) {
      page = doc.addPage([595, 842]);
      y = 790;
    }
    page.drawText(text, { x: 42, y, size, font, color: rgb(0.16, 0.05, 0.18) });
    y -= size + 7;
  };
  draw("SheRISE · Participant profile", 20);
  draw("Exported " + new Date().toISOString().slice(0, 10), 9);
  if (photo) {
    const image = photo.startsWith("data:image/png")
      ? await doc.embedPng(photo)
      : await doc.embedJpg(photo);
    page.drawImage(image, { x: 42, y: y - 90, width: 90, height: 90 });
    y -= 112;
  }
  for (const [label, value] of rows) {
    draw(label, 10);
    let line = "";
    for (const char of value.replace(/[\r\n]+/g, " ")) {
      if (font.widthOfTextAtSize(line + char, 11) > 500) {
        draw(line);
        line = "";
      }
      line += char;
    }
    draw(line || "—");
    y -= 7;
  }
  return doc.save();
}
