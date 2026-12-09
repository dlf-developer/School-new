#!/usr/bin/env node
/**
 * WebP Image Conversion & Code Reference Updater
 *
 * Usage:
 *   node scripts/convert-to-webp.mjs --scope=school [--dry-run] [--keep-originals]
 *   node scripts/convert-to-webp.mjs --scope=all --unlock=dlf-master [--dry-run] [--keep-originals]
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const scopeArg = (
  args.find((a) => a.startsWith("--scope=")) ||
  "--scope=school"
).split("=")[1];
const unlockArg = (
  args.find((a) => a.startsWith("--unlock=")) || ""
).split("=")[1];
const dryRun = args.includes("--dry-run");
const keepOriginals = args.includes("--keep-originals");

if (scopeArg === "all" && unlockArg !== "dlf-master") {
  console.error(
    "[ERROR] Master Group Website is LOCKED. Pass --unlock=dlf-master to convert Master/shared assets.",
  );
  process.exit(1);
}

const CWEBP_BIN =
  process.env.CWEBP_BIN || "/opt/homebrew/bin/cwebp";
if (!fs.existsSync(CWEBP_BIN)) {
  console.error(
    `[ERROR] cwebp binary not found at ${CWEBP_BIN}.`,
  );
  process.exit(1);
}

const IMAGE_EXT_RE = /\.(jpe?g|png)$/i;
const REF_EXT_RE =
  /(["'`(])([^"'`()\n\r\\]+?\.(?:jpe?g|png))(?=["'`)\\])/gi;
const TEXT_FILE_RE =
  /\.(jsx?|mjs|cjs|json|html|css|ts|tsx)$/i;

const MASTER_OR_SHARED_PATHS = new Set([
  "index.html",
  "src/App.jsx",
  "src/data/siteData.js",
  "src/components/Hero.jsx",
  "src/components/Header.jsx",
  "src/components/Footer.jsx",
  "src/components/PortalHome.jsx",
  "src/components/MasterPedagogy.jsx",
  "src/components/WhatSetsUsApart.jsx",
  "src/components/Management.jsx",
  "src/components/Awards.jsx",
  "src/components/Pedagogy.jsx",
  "src/components/VisionMission.jsx",
  "src/components/ParentPartners.jsx",
  "src/components/Admissions.jsx",
  "src/components/AdmissionEnquiry.jsx",
  "src/components/CommonPages.jsx",
  "src/components/SchoolWinning.jsx",
  "src/components/UsefulLinks.jsx",
  "src/components/VirtualTour.jsx",
  "src/components/ContactHome.jsx",
  "src/components/MandatoryDisclosures.jsx",
  "src/components/Disclosures.jsx",
  "src/components/Alumni.jsx",
  "src/components/SchoolNews.jsx",
  "src/components/Holistic.jsx",
  "src/components/Curriculum.jsx",
  "src/components/Stats.jsx",
  "src/components/Ticker.jsx",
  "src/components/school/news/NewsHero.jsx",
  "src/data/schools/dlps/newsData.js",
  "src/utils/videoHelper.js",
  "dlf-next/src/data/siteData.js",
  "dlf-next/src/components/Hero.jsx",
  "dlf-next/src/components/Header.jsx",
  "dlf-next/src/components/Footer.jsx",
  "dlf-next/src/components/PortalHome.jsx",
  "dlf-next/src/components/MasterPedagogy.jsx",
  "dlf-next/src/components/WhatSetsUsApart.jsx",
  "dlf-next/src/components/Management.jsx",
  "dlf-next/src/components/Awards.jsx",
  "dlf-next/src/components/Pedagogy.jsx",
  "dlf-next/src/components/VisionMission.jsx",
  "dlf-next/src/components/ParentPartners.jsx",
  "dlf-next/src/components/Admissions.jsx",
  "dlf-next/src/components/AdmissionEnquiry.jsx",
  "dlf-next/src/components/CommonPages.jsx",
  "dlf-next/src/components/SchoolWinning.jsx",
  "dlf-next/src/components/UsefulLinks.jsx",
  "dlf-next/src/components/VirtualTour.jsx",
  "dlf-next/src/components/ContactHome.jsx",
  "dlf-next/src/components/MandatoryDisclosures.jsx",
  "dlf-next/src/components/Disclosures.jsx",
  "dlf-next/src/components/Alumni.jsx",
  "dlf-next/src/components/SchoolNews.jsx",
  "dlf-next/src/components/Holistic.jsx",
  "dlf-next/src/components/Curriculum.jsx",
  "dlf-next/src/components/Stats.jsx",
  "dlf-next/src/components/Ticker.jsx",
  "dlf-next/src/components/school/news/NewsHero.jsx",
  "dlf-next/src/data/schools/dlps/newsData.js",
  "dlf-next/src/utils/videoHelper.js",
]);

function isMasterOrSharedFile(relPath) {
  if (MASTER_OR_SHARED_PATHS.has(relPath)) return true;
  if (
    relPath.startsWith("src/admin/") ||
    relPath.startsWith("dlf-next/src/admin/")
  )
    return true;
  if (
    relPath.startsWith("dlf-next/src/app/") &&
    !relPath.startsWith("dlf-next/src/app/school/")
  )
    return true;
  if (relPath.endsWith(".css")) return true;
  return false;
}

function walkFiles(dir, followSymlinks = false) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, {
    withFileTypes: true,
  })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, followSymlinks));
    } else if (entry.isSymbolicLink() && followSymlinks) {
      const stat = fs.statSync(full);
      if (stat.isDirectory())
        results.push(...walkFiles(full, followSymlinks));
      else results.push(full);
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function collectSourceFiles() {
  const candidates = [
    path.join(ROOT, "index.html"),
    ...walkFiles(path.join(ROOT, "src")),
    ...walkFiles(path.join(ROOT, "dlf-next", "src")),
  ];
  return candidates
    .filter((f) => fs.existsSync(f) && TEXT_FILE_RE.test(f))
    .map((f) => ({
      abs: f,
      rel: path.relative(ROOT, f).replace(/\\/g, "/"),
    }));
}

function resolveTemplateVariants(ref) {
  // Expand known holistic student-life prefix templates
  if (ref.includes("${prefix}/")) {
    const suffix = ref.split("${prefix}/")[1];
    return [
      `images/dlps/student-life/${suffix}`,
      `images/dlws/student-life/${suffix}`,
    ];
  }
  return [ref.replace(/^\/+/, "")];
}

const sourceFiles = collectSourceFiles();

// Index image references across Master/Shared vs School-Only files
const masterReferencedPublicRel = new Set();
const schoolReferencedPublicRel = new Set();

for (const sf of sourceFiles) {
  const content = fs.readFileSync(sf.abs, "utf8");
  const isShared = isMasterOrSharedFile(sf.rel);
  let match;
  REF_EXT_RE.lastIndex = 0;
  while ((match = REF_EXT_RE.exec(content)) !== null) {
    const raw = match[2].trim();
    if (
      /^https?:\/\//i.test(raw) ||
      raw.startsWith("data:")
    )
      continue;
    for (const resolved of resolveTemplateVariants(raw)) {
      if (isShared)
        masterReferencedPublicRel.add(
          resolved.toLowerCase(),
        );
      else
        schoolReferencedPublicRel.add(
          resolved.toLowerCase(),
        );
    }
  }
}

// Collect physical image files on disk
const diskRoots = [
  {
    base: path.join(ROOT, "public"),
    prefix: "",
    isPublic: true,
  },
  {
    base: path.join(ROOT, "src", "assets"),
    prefix: "src/assets",
    isPublic: false,
  },
  {
    base: path.join(ROOT, "dlf-next", "src", "assets"),
    prefix: "dlf-next/src/assets",
    isPublic: false,
  },
];

const allImages = [];
const existingWebpLower = new Set();
for (const rootInfo of diskRoots) {
  for (const absPath of walkFiles(rootInfo.base)) {
    const relFromRoot = path
      .relative(ROOT, absPath)
      .replace(/\\/g, "/");
    if (/\.webp$/i.test(absPath)) {
      existingWebpLower.add(relFromRoot.toLowerCase());
      if (rootInfo.isPublic) {
        const relPub = path
          .relative(rootInfo.base, absPath)
          .replace(/\\/g, "/");
        existingWebpLower.add(relPub.toLowerCase());
      }
      continue;
    }
    if (!IMAGE_EXT_RE.test(absPath)) continue;
    const relFromBase = path
      .relative(rootInfo.base, absPath)
      .replace(/\\/g, "/");
    allImages.push({
      abs: absPath,
      relFromRoot,
      relFromPublic: rootInfo.isPublic ? relFromBase : null,
      isPublic: rootInfo.isPublic,
    });
  }
}

const imagesToConvert = allImages.filter((img) => {
  if (scopeArg === "all") return true;

  // School-only scope: must live in public/, must NOT be referenced in any Master/Shared file,
  // and must be either referenced in a school-only file OR located in an exclusively school path
  if (!img.isPublic || !img.relFromPublic) return false;
  const lowerRel = img.relFromPublic.toLowerCase();
  if (masterReferencedPublicRel.has(lowerRel)) return false;

  if (schoolReferencedPublicRel.has(lowerRel)) return true;

  const isSchoolDir =
    lowerRel.startsWith("images/dlps/") ||
    lowerRel.startsWith("images/dlws/") ||
    lowerRel.startsWith("dlps-campus/") ||
    lowerRel.startsWith("achievements/") ||
    lowerRel.startsWith("cambridge/") ||
    lowerRel.startsWith("holistic/");
  return isSchoolDir;
});

console.log(
  `[INFO] Scope: ${scopeArg}${dryRun ? " (DRY RUN)" : ""}`,
);
console.log(
  `[INFO] Total JPG/PNG files on disk: ${allImages.length}`,
);
console.log(
  `[INFO] Protected Master/Shared references: ${masterReferencedPublicRel.size}`,
);
console.log(
  `[INFO] Images selected for conversion: ${imagesToConvert.length}`,
);

let totalBeforeBytes = 0;
let totalAfterBytes = 0;
let convertedCount = 0;
const convertedPublicLowerSet = new Set();
const convertedExactMap = new Map();

for (const img of imagesToConvert) {
  const webpAbs = img.abs.replace(IMAGE_EXT_RE, ".webp");
  const beforeSize = fs.statSync(img.abs).size;
  totalBeforeBytes += beforeSize;

  const isPng = /\.png$/i.test(img.abs);
  const cwebpArgs = isPng
    ? [
        "-q",
        "88",
        "-alpha_q",
        "100",
        "-m",
        "6",
        "-quiet",
        img.abs,
        "-o",
        webpAbs,
      ]
    : [
        "-q",
        "82",
        "-m",
        "6",
        "-quiet",
        img.abs,
        "-o",
        webpAbs,
      ];

  if (!dryRun) {
    const headerBuf = fs.readFileSync(img.abs, {
      length: 12,
    });
    const isAlreadyWebp =
      headerBuf.length >= 12 &&
      headerBuf.subarray(0, 4).toString("ascii") ===
        "RIFF" &&
      headerBuf.subarray(8, 12).toString("ascii") ===
        "WEBP";

    try {
      if (isAlreadyWebp) {
        fs.copyFileSync(img.abs, webpAbs);
      } else {
        try {
          execFileSync(CWEBP_BIN, cwebpArgs, {
            stdio: "pipe",
          });
        } catch {
          // Fallback via macOS sips -> PNG -> cwebp for exotic JPEG color spaces (e.g. CMYK/gbrap)
          const tmpPng = `/tmp/cwebp_fallback_${process.pid}.png`;
          execFileSync(
            "/usr/bin/sips",
            [
              "-s",
              "format",
              "png",
              img.abs,
              "--out",
              tmpPng,
            ],
            { stdio: "pipe" },
          );
          execFileSync(
            CWEBP_BIN,
            [
              "-q",
              "85",
              "-alpha_q",
              "100",
              "-m",
              "6",
              "-quiet",
              tmpPng,
              "-o",
              webpAbs,
            ],
            { stdio: "pipe" },
          );
          if (fs.existsSync(tmpPng)) fs.unlinkSync(tmpPng);
        }
      }
    } catch (err) {
      console.warn(
        `[WARN] Skipping unreadable/corrupt image: ${img.relFromRoot}`,
      );
      continue;
    }

    if (
      !fs.existsSync(webpAbs) ||
      fs.statSync(webpAbs).size === 0
    ) {
      console.warn(
        `[WARN] Skipping empty output for: ${img.relFromRoot}`,
      );
      continue;
    }
    const afterSize = fs.statSync(webpAbs).size;
    totalAfterBytes += afterSize;
    if (!keepOriginals && webpAbs !== img.abs) {
      fs.unlinkSync(img.abs);
    }
  } else {
    totalAfterBytes += beforeSize;
  }

  convertedCount++;
  if (img.relFromPublic) {
    convertedPublicLowerSet.add(
      img.relFromPublic.toLowerCase(),
    );
  }
  convertedExactMap.set(
    img.relFromRoot.toLowerCase(),
    true,
  );
}

// Update source references safely within permitted scope
let updatedFilesCount = 0;
let updatedRefsCount = 0;

for (const sf of sourceFiles) {
  if (scopeArg !== "all" && isMasterOrSharedFile(sf.rel)) {
    continue;
  }

  const originalContent = fs.readFileSync(sf.abs, "utf8");
  let fileUpdates = 0;

  const nextContent = originalContent.replace(
    REF_EXT_RE,
    (fullMatch, quotePrefix, innerPath) => {
      const trimmed = innerPath.trim();
      if (
        /^https?:\/\//i.test(trimmed) ||
        trimmed.startsWith("data:")
      ) {
        return fullMatch;
      }

      const candidates = resolveTemplateVariants(trimmed);
      const allConverted = candidates.some((c) =>
        convertedPublicLowerSet.has(c.toLowerCase()),
      );
      const hasWebpCounterpart = candidates.some((c) => {
        const clean = c
          .replace(/^\.+\//, "")
          .replace(IMAGE_EXT_RE, ".webp")
          .toLowerCase();
        return (
          existingWebpLower.has(clean) ||
          existingWebpLower.has(`src/${clean}`) ||
          existingWebpLower.has(`dlf-next/src/${clean}`)
        );
      });
      const isLocalAsset =
        scopeArg === "all" &&
        (allConverted ||
          hasWebpCounterpart ||
          allImages.some((img) =>
            img.relFromRoot
              .toLowerCase()
              .endsWith(
                trimmed.replace(/^\.+\//, "").toLowerCase(),
              ),
          ));
      if (allConverted || isLocalAsset) {
        fileUpdates++;
        return (
          quotePrefix +
          innerPath.replace(IMAGE_EXT_RE, ".webp")
        );
      }
      return fullMatch;
    },
  );

  if (fileUpdates > 0 && nextContent !== originalContent) {
    updatedFilesCount++;
    updatedRefsCount += fileUpdates;
    if (!dryRun) {
      fs.writeFileSync(sf.abs, nextContent, "utf8");
    }
    console.log(
      `[UPDATED] ${sf.rel} (${fileUpdates} reference${fileUpdates === 1 ? "" : "s"})`,
    );
  }
}

const mb = (bytes) => (bytes / (1024 * 1024)).toFixed(2);
console.log("--- SUMMARY ---");
console.log(`[DONE] Images converted: ${convertedCount}`);
if (!dryRun) {
  const savedPct =
    totalBeforeBytes > 0
      ? (
          ((totalBeforeBytes - totalAfterBytes) /
            totalBeforeBytes) *
          100
        ).toFixed(1)
      : "0.0";
  console.log(
    `[DONE] Size reduced: ${mb(totalBeforeBytes)} MB -> ${mb(totalAfterBytes)} MB (-${savedPct}%)`,
  );
}
console.log(
  `[DONE] Source files updated: ${updatedFilesCount} (${updatedRefsCount} total references)`,
);
