// Muse 발행 경로(GitHub MCP)는 바이너리 파일을 올릴 수 없어, 이미지를 image-sources/ 아래 .b64 텍스트로 커밋하고 빌드 전에 public/으로 복원한다.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
for (const [srcDir, outDir] of [["image-sources/posts", "public/images/posts"], ["image-sources/og", "public/images/og"]]) {
  if (!existsSync(srcDir)) continue;
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(srcDir)) {
    if (!name.endsWith(".b64")) continue;
    const target = path.join(outDir, name.slice(0, -4));
    writeFileSync(target, Buffer.from(readFileSync(path.join(srcDir, name), "utf8").trim(), "base64"));
    console.log(`이미지 복원: ${target}`);
  }
}
