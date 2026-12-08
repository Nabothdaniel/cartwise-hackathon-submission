import { redirect } from "next/navigation";

// The dashboard moved to the home page; keep old links working.
export default function Scanner() {
  redirect("/");
}
