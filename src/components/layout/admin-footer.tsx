import packageJson from "../../../package.json";

export function AdminFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
      © {year} Roihin Admin — v{packageJson.version}
    </footer>
  );
}
