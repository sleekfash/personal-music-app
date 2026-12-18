import UploadForm from "@/components/upload/UploadForm";

export const metadata = { title: "Upload", description: "Upload music to your library.", };
export const dynamic = "force-dynamic";

export default function UploadPage() {
  return (
    <div className="fade-up">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Upload</h1>
        <p className="mt-2 text-sm text-zinc-400">Add new music to your library.</p>
      </header>
      <UploadForm />
    </div>
  );
}
