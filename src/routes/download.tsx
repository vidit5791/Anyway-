import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { DownloadGuide } from "@/components/site-sections";
import { pageHead } from "@/components/website-pages";

function DownloadRoute() {
  return (
    <>
      <SiteHeader />
      <main className="website-page">
        <DownloadGuide page />
      </main>
      <SiteFooter />
    </>
  );
}

export const Route = createFileRoute("/download")({
  head: () =>
    pageHead(
      "Install Gridline on Windows",
      "Install Gridline as a browser-managed app from Microsoft Edge. A standalone .exe is not published.",
    ),
  component: DownloadRoute,
});
