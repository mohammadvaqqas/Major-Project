import React, { useRef, useState } from "react";
import { Upload, FileText, ExternalLink, Trash2, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import UploadService from "@/service/uploadService";

const FileUploader = ({
  value,
  onChange,
  label = "Upload Supporting Document",
  accept = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg",
  folder = "naac_documents",
  disabled = false,
}) => {
  const inputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const res = await UploadService.uploadFile(file, folder);
      if (res?.data?.success && res?.data?.data) {
        onChange?.(res.data.data);
        toast.success(`Uploaded: ${res.data.data.name}`);
      } else {
        toast.error(res?.data?.message || "Upload failed");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to upload file");
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        disabled={disabled || isUploading}
        className="hidden"
      />

      {value ? (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-900 truncate">
                {value.name}
              </p>
              <p className="text-[11px] text-gray-500">{value.size}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {value.url && (
              <a
                href={value.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline px-2 py-1 rounded-lg hover:bg-blue-50"
              >
                View <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {!disabled && (
              <button
                type="button"
                onClick={() => onChange?.(null)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Remove file"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 text-gray-500" />
              <span>{label}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default FileUploader;
