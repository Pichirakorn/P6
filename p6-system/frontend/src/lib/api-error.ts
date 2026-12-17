import axios from "axios";
import type { ApiErrorResponse } from "@/types/api";

// Convert API, network, and unexpected errors into a message suitable for the UI.
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return (
      error.response?.data.error?.message ??
      error.message ??
      "เกิดข้อผิดพลาดในการเชื่อมต่อ"
    );
  }
  if (error instanceof Error) return error.message;
  return "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
}
