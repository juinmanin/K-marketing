import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { mkdir, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_BYTES = 250 * 1024 * 1024;

function textField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function fileToBuffer(file: File, maxBytes: number) {
  if (file.size > maxBytes) {
    throw new Error(`File is too large. Max ${Math.round(maxBytes / 1024 / 1024)}MB.`);
  }
  return Buffer.from(await file.arrayBuffer());
}

async function downloadVideo(videoUrl: string) {
  const parsed = new URL(videoUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http and https video URLs are supported.");
  }

  const response = await fetch(parsed.toString(), {
    headers: { "User-Agent": "KExport shortform exporter" },
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) {
    throw new Error(`Video URL could not be downloaded. Status ${response.status}.`);
  }

  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_VIDEO_BYTES) {
    throw new Error("Video file is too large for local export.");
  }
  return Buffer.from(bytes);
}

function runFfmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn("ffmpeg", args, { windowsHide: true });
    let stderr = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") {
        reject(new Error("ffmpeg is not installed or is not available in PATH."));
        return;
      }
      reject(error);
    });
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(stderr.trim() || `ffmpeg exited with code ${code}.`));
      }
    });
  });
}

export async function POST(request: Request) {
  const workDir = path.join(os.tmpdir(), `kexport-shortform-${randomUUID()}`);

  try {
    const formData = await request.formData();
    const videoUrl = textField(formData, "videoUrl");
    const audioFile = formData.get("audioFile");
    const sceneTitle = textField(formData, "sceneTitle") || "shortform";

    if (!videoUrl) {
      return NextResponse.json({ message: "A video URL is required." }, { status: 400 });
    }
    if (!(audioFile instanceof File) || audioFile.size === 0) {
      return NextResponse.json({ message: "An audio file is required." }, { status: 400 });
    }

    await mkdir(workDir, { recursive: true });
    const videoPath = path.join(workDir, "source.mp4");
    const audioPath = path.join(workDir, "narration.mp3");
    const outputPath = path.join(workDir, "final.mp4");

    await Promise.all([
      writeFile(videoPath, await downloadVideo(videoUrl)),
      writeFile(audioPath, await fileToBuffer(audioFile, MAX_AUDIO_BYTES)),
    ]);

    await runFfmpeg([
      "-y",
      "-i",
      videoPath,
      "-i",
      audioPath,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-shortest",
      "-movflags",
      "+faststart",
      outputPath,
    ]);

    const output = await readFile(outputPath);
    return new NextResponse(output, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${sceneTitle.replace(/[^a-z0-9_-]+/gi, "-").slice(0, 48) || "shortform"}.mp4"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Shortform MP4 export failed unexpectedly.",
      },
      { status: 500 }
    );
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
