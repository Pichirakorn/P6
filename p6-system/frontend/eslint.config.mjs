// ESLint ของ frontend ทีม T08 (D09 รายวิชา ENGSE601)
// ชุดกฎของ Next.js (core-web-vitals + typescript) และกฎที่ทีมตกลงเพิ่ม ชุดเดียวกับ backend (p6-system/backend/eslint.config.mjs)
// quality gate ใน .github/workflows/lint.yml: ต้องไม่มี error และไม่มี warning (--max-warnings 0)
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      eqeqeq: "error", // == แปลงชนิดให้เอง ทำให้เทียบผิดโดยไม่รู้ตัว
      "no-console": ["warn", { allow: ["info", "warn", "error"] }], // ห้าม console.log ที่หลงเหลือ อาจพิมพ์ข้อมูลผู้ตอบลง console (NFR-02)
      "max-depth": ["error", 3], // if/for ซ้อนไม่เกิน 3 ชั้น
    },
  },
  {
    // เพดานความซับซ้อนใช้กับโค้ด logic (.ts) เช่น src/lib src/services src/hooks
    // ไม่ใช้กับหน้าจอ .tsx เพราะเงื่อนไขแสดงผลใน JSX (&& ?: ??) ถูกนับเป็นทางแยกทุกจุด
    // ถ้าคอมโพเนนต์ยาวจนอ่านยาก ให้ผู้รีวิวขอแยกคอมโพเนนต์ใน pull request แทน
    files: ["**/*.ts"],
    rules: {
      complexity: ["error", 10], // cyclomatic complexity ต่อฟังก์ชันไม่เกิน 10
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
