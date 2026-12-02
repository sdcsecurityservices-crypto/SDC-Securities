import { Suspense } from "react";
import Enquiries from "./enquiries";
export const metadata = { title: "Website enquiries | SDC Command", robots: { index: false, follow: false } };
export default function Page() {
  return (
    <Suspense>
      <Enquiries />
    </Suspense>
  );
}
