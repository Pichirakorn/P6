import { redirect } from "next/navigation";

// Send the site root to the dashboard, which is the main landing page.
export default function Home() {
  redirect("/dashboard");
}
