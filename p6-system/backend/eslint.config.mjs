// ESLint ของ backend ทีม T08 (D09 รายวิชา ENGSE601)
// ชุดแนะนำของ ESLint และ typescript-eslint กับกฎที่ทีมตกลงเพิ่ม ชุดเดียวกับ frontend
// quality gate ใน .github/workflows/lint.yml: ต้องไม่มี error และไม่มี warning (--max-warnings 0)
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      "**/node_modules/**",
      "**/generated/**",
      "**/dist/**",
      "**/prisma/migrations/**",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    rules: {
      "@typescript-eslint/no-namespace": ["error", { allowDeclarations: true }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      eqeqeq: "error", // == แปลงชนิดให้เอง ทำให้เทียบผิดโดยไม่รู้ตัว
      "no-console": ["warn", { allow: ["info", "warn", "error"] }], // ห้าม console.log ที่หลงเหลือ อาจพิมพ์ข้อมูลผู้ตอบหรือค่าลับลง log (NFR-02, NFR-03)
      complexity: ["error", 10], // cyclomatic complexity ต่อฟังก์ชันไม่เกิน 10
      "max-depth": ["error", 3], // if/for ซ้อนไม่เกิน 3 ชั้น
    },
  },
);
